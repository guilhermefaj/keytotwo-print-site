// Lista de espera do app (POST /app-waitlist, 2026-11-30), sem rede e sem banco.
import { assertEquals } from '@std/assert'
import { contractTest, ok, onRpc, request, rpcCalls } from './contract-helpers.ts'
import { handleRequest } from '../api/router.ts'
import { resetRateLimit } from '../_shared/rate-limit.ts'
import { readWaitlist, waitlistConsentVersion } from '../_shared/waitlist-rules.ts'

const INVITE = 'https://chat.whatsapp.com/ConviteDeTeste123'
const VALID = { name: '  Ana  Clara ', email: ' Ana@Example.COM ', consent: true, origin: { utm_source: 'instagram', utm_medium: 'bio', ref: 'fora', utm_campaign: '' } }
const post = (body: unknown, headers?: HeadersInit) => handleRequest(request('/app-waitlist', { method: 'POST', body, headers }))

function setup(invite: string | null = INVITE) {
  resetRateLimit()
  rpcCalls.length = 0
  if (invite) Deno.env.set('WHATSAPP_COMMUNITY_URL', invite)
  else Deno.env.delete('WHATSAPP_COMMUNITY_URL')
  onRpc(() => ok('created'))
}

contractTest('regras: normaliza nome e e-mail, guarda só as marcas de campanha e aponta o primeiro campo com problema', () => {
  const entry = { name: 'Ana Clara', email: 'ana@example.com', origin: { utm_source: 'instagram', utm_medium: 'bio' } }
  assertEquals(readWaitlist(VALID), { entry })
  // O celular e o tempo juntos saíram do formulário (2026-12-01): se uma página antiga ainda mandar, são ignorados.
  assertEquals(readWaitlist({ ...VALID, platform: 'windows', together: '5anos' }), { entry })
  const field = (patch: Record<string, unknown>) => { const read = readWaitlist({ ...VALID, ...patch }); return 'field' in read ? read.field : 'ok' }
  assertEquals(field({ name: '   ' }), 'name')
  assertEquals(field({ name: 'a'.repeat(81) }), 'name')
  for (const email of ['ana', 'ana@', 'ana@exemplo', '@exemplo.com', 'ana @exemplo.com', `${'a'.repeat(250)}@x.com`]) assertEquals(field({ email }), 'email', email)
  assertEquals(field({ consent: false }), 'consent')
  assertEquals(field({ consent: 'true' }), 'consent')
  assertEquals(field({ origin: 'instagram' }), 'ok')
})

contractTest('POST /app-waitlist: grava pelo banco, com a versão do aceite, e devolve o convite do grupo', async () => {
  setup()
  const res = await post(VALID)
  assertEquals(res.status, 200)
  assertEquals(await res.json(), { community_url: INVITE })
  assertEquals(rpcCalls.map((call) => call.fn), ['join_app_waitlist'])
  assertEquals(rpcCalls[0].args, {
    p_email: 'ana@example.com', p_name: 'Ana Clara',
    p_consent_version: waitlistConsentVersion, p_origin: { utm_source: 'instagram', utm_medium: 'bio' },
  })
  assertEquals(rpcCalls[0].secretKeyOk && !rpcCalls[0].hasAuthorization, true)
})

contractTest('POST /app-waitlist: a página antiga, que ainda manda o celular e o tempo juntos, continua entrando na lista', async () => {
  setup()
  const res = await post({ ...VALID, platform: 'ios', together: '1to3' })
  assertEquals([res.status, await res.json()], [200, { community_url: INVITE }])
  assertEquals(Object.keys(rpcCalls[0].args).sort(), ['p_consent_version', 'p_email', 'p_name', 'p_origin'])
})

contractTest('POST /app-waitlist: e-mail repetido recebe a mesma resposta (não revela quem já está na lista)', async () => {
  setup()
  onRpc(() => ok('existing'))
  const res = await post(VALID)
  assertEquals([res.status, await res.json()], [200, { community_url: INVITE }])
})

contractTest('POST /app-waitlist: sem o segredo (ou com um link que não é do WhatsApp), o convite é null', async () => {
  setup(null)
  assertEquals(await (await post(VALID)).json(), { community_url: null })
  setup('https://example.com/grupo')
  assertEquals(await (await post(VALID)).json(), { community_url: null })
  Deno.env.delete('WHATSAPP_COMMUNITY_URL')
})

contractTest('POST /app-waitlist: campo errado é 400 com o nome do campo, sem ir ao banco', async () => {
  setup()
  for (const [patch, name] of [[{ email: 'ana@' }, 'email'], [{ consent: false }, 'consent'], [{ name: '' }, 'name']] as const) {
    const res = await post({ ...VALID, ...patch })
    assertEquals(res.status, 400)
    const body = await res.json()
    assertEquals([body.error.code, body.error.details], ['INVALID_REQUEST', { field: name }])
  }
  assertEquals(rpcCalls.length, 0)
})

contractTest('POST /app-waitlist: o campo isca preenchido finge que deu certo, sem gravar e sem o convite', async () => {
  setup()
  const res = await post({ ...VALID, kito: 'https://spam.example' })
  assertEquals([res.status, await res.json()], [200, { community_url: null }])
  assertEquals(rpcCalls.length, 0)
  assertEquals((await post({ ...VALID, kito: '' })).status, 200)
  assertEquals(rpcCalls.length, 1)
})

contractTest('POST /app-waitlist: o limite por visitante barra o 21º envio em 10 minutos', async () => {
  setup()
  const from = { 'cf-connecting-ip': '203.0.113.50' }
  for (let i = 0; i < 20; i++) assertEquals((await post(VALID, from)).status, 200)
  const blocked = await post(VALID, from)
  assertEquals(blocked.status, 429)
  assertEquals((await post(VALID, { 'cf-connecting-ip': '203.0.113.51' })).status, 200)
  Deno.env.delete('WHATSAPP_COMMUNITY_URL')
})

contractTest('POST /app-waitlist: GET não existe', async () => {
  setup()
  assertEquals((await handleRequest(request('/app-waitlist'))).status, 405)
})
