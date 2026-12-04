// Visitas do site (POST /collect e Visitas no admin, 2026-12-04; docs/api-contract.md), sem rede e sem banco.
import { assert, assertEquals } from '@std/assert'
import { adminToken as admin, contractTest, ok, onRpc, request, row, rpcCalls, send, sessionToken, usageCalls } from './contract-helpers.ts'
import { handleRequest } from '../api/router.ts'
import { resetRateLimit } from '../_shared/rate-limit.ts'
import { readCollect, visitDest, visitLabel, visitPath } from '../_shared/visit-rules.ts'
import { isBot, osOf, sourceOf, visitorKey } from '../_shared/visits.ts'

const SITE = 'http://127.0.0.1:5173'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1'
const INSTAGRAM = `${IPHONE} Instagram 360.0.0.0 (iPhone15,2; iOS 18_1; pt_BR)`
const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const VISIT = { s: 'abaDeTeste000001', e: [{ t: 'pageview', p: '/app', a: 1200 }] }

const post = (body: unknown, headers: Record<string, string> = {}) =>
  handleRequest(new Request('http://localhost/api/collect', {
    method: 'POST',
    headers: { Origin: SITE, 'User-Agent': CHROME, 'cf-connecting-ip': '200.1.2.3', 'Content-Type': 'text/plain;charset=UTF-8', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  }))

function setup() {
  resetRateLimit()
  rpcCalls.length = 0
  onRpc(() => ok('ok'))
}

contractTest('regras: caminho, rótulo e destino limpos; lote estranho é null; evento estranho sai do lote', () => {
  assertEquals(visitPath('/loja/kit-casal/?utm_source=x#topo'), '/loja/kit-casal')
  assertEquals(visitPath('/'), '/')
  for (const bad of ['loja', '//evil.com', '/com espaço', 5, null, `/${'a'.repeat(200)}`]) assertEquals(visitPath(bad), null, String(bad))
  assertEquals(visitLabel('  Entrar na\n lista  '), 'Entrar na lista')
  assertEquals(visitLabel('ana@example.com'), null)
  assertEquals(visitLabel('x'.repeat(100))?.length, 80)
  assertEquals(visitDest('/app#lista'), '/app#lista')
  assertEquals(visitDest('/app#um fragmento estranho'), '/app')
  assertEquals(visitDest('WWW.Instagram.com'), 'instagram.com')
  assertEquals(visitDest('https://chat.whatsapp.com/Convite'), null)

  assertEquals(readCollect({ ...VISIT, s: 'curta' }), null)
  assertEquals(readCollect({ ...VISIT, e: [] }), null)
  assertEquals(readCollect({ ...VISIT, e: Array.from({ length: 31 }, () => VISIT.e[0]) }), null)
  assertEquals(readCollect({ ...VISIT, e: [{ t: 'outro', p: '/' }] }), null)
  const read = readCollect({
    s: 'abaDeTeste000001', c: true,
    v: { r: 'L.Instagram.com', utm_source: ' Instagram ', utm_campaign: 'Lançamento', partner: 'Ana_Souza', device: 'mobile' },
    e: [
      { t: 'pageview', p: '/app/', a: 5000 },
      { t: 'click', p: '/app', x: 'Entrar na lista de espera', d: '/app#lista', a: -3 },
      { t: 'click', p: '/app', x: 'ana@example.com' },
      { t: 'scroll', p: '/app', x: 60 },
      { t: 'scroll', p: '/app', x: '75', a: 99999999 },
      { t: 'waitlist_join', p: '/app', a: 10 },
      { t: 'pageview', p: 'sem-barra' },
    ],
  })
  assertEquals(read, {
    client: 'abaDeTeste000001', cont: true,
    visit: { referrer: 'l.instagram.com', utm_source: 'instagram', utm_medium: null, utm_campaign: 'Lançamento', partner: null, device: 'mobile' },
    events: [
      { t: 'pageview', p: '/app', a: 5000 },
      { t: 'click', p: '/app', a: 0, x: 'Entrar na lista de espera', d: '/app#lista' },
      { t: 'scroll', p: '/app', a: 1800000, x: '75' },
      { t: 'waitlist_join', p: '/app', a: 10 },
    ],
  })
})

contractTest('origem, sistema e robô: parceiro e campanha primeiro, depois o app de onde abriu e o domínio', () => {
  const visit = { referrer: null, utm_source: null, utm_medium: null, utm_campaign: null, partner: null, device: 'desktop' as const }
  assertEquals(sourceOf({ ...visit, partner: 'ana', utm_source: 'ig' }, CHROME), 'parceiro')
  assertEquals(sourceOf({ ...visit, utm_source: 'ig' }, CHROME), 'instagram')
  assertEquals(sourceOf({ ...visit, utm_source: 'podcast-do-ze' }, CHROME), 'podcast-do-ze')
  assertEquals(sourceOf(visit, INSTAGRAM), 'instagram')
  assertEquals(sourceOf({ ...visit, referrer: 'google.com.br' }, CHROME), 'google')
  assertEquals(sourceOf({ ...visit, referrer: 'gemini.google.com' }, CHROME), 'gemini')
  assertEquals(sourceOf({ ...visit, referrer: 'chatgpt.com' }, CHROME), 'chatgpt')
  assertEquals(sourceOf({ ...visit, referrer: 'blog.qualquer.com' }, CHROME), 'blog.qualquer.com')
  assertEquals(sourceOf(visit, CHROME), 'direto')
  assertEquals(osOf(IPHONE, 'mobile'), 'ios')
  assertEquals(osOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', 'tablet'), 'ios')
  assertEquals(osOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15', 'desktop'), 'mac')
  assertEquals(osOf('Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36', 'mobile'), 'android')
  assertEquals(osOf(CHROME, 'desktop'), 'windows')
  for (const ua of ['', 'Mozilla/5.0 (compatible; Googlebot/2.1)', 'Mozilla/5.0 HeadlessChrome/131.0', 'Chrome-Lighthouse', 'facebookexternalhit/1.1', 'curl/8.0']) assert(isBot(ua), ua)
  for (const ua of [CHROME, IPHONE, INSTAGRAM, 'Mozilla/5.0 (Linux; Android 12; CUBOT X50) Chrome/120 Mobile Safari/537.36']) assert(!isBot(ua), ua)
})

contractTest('POST /collect: grava pelo banco com o resumo (sem o IP), a origem, o sistema e os eventos; responde 204', async () => {
  setup()
  const res = await post({ ...VISIT, c: false, v: { r: 'l.instagram.com', device: 'mobile' } }, { 'User-Agent': INSTAGRAM })
  assertEquals(res.status, 204)
  assertEquals(rpcCalls.map((call) => call.fn), ['record_site_visit'])
  const { args } = rpcCalls[0]
  assertEquals(args.p_key, await visitorKey('200.1.2.3', INSTAGRAM))
  assert(!JSON.stringify(args).includes('200.1.2.3'), 'o IP não vai para o banco')
  assertEquals(args, {
    p_key: args.p_key, p_client: 'abaDeTeste000001', p_continue: false,
    p_visit: { referrer: 'l.instagram.com', utm_source: null, utm_medium: null, utm_campaign: null, partner: null, device: 'mobile', source: 'instagram', os: 'ios' },
    p_events: [{ t: 'pageview', p: '/app', a: 1200 }],
  })
  assertEquals(rpcCalls[0].secretKeyOk && !rpcCalls[0].hasAuthorization, true)
  assertEquals(res.headers.get('Access-Control-Allow-Origin'), SITE)
})

contractTest('POST /collect: robô, sem Origin ou de outra origem não grava; lote inválido é 400; conta como "visits" no uso', async () => {
  setup()
  usageCalls.length = 0
  assertEquals((await post(VISIT, { 'User-Agent': 'Mozilla/5.0 (compatible; Googlebot/2.1)' })).status, 204)
  const noOrigin = await handleRequest(new Request('http://localhost/api/collect', { method: 'POST', headers: { 'User-Agent': CHROME }, body: JSON.stringify(VISIT) }))
  assertEquals(noOrigin.status, 204)
  assertEquals((await post(VISIT, { Origin: 'https://outro.site' })).status, 403)
  assertEquals(rpcCalls.length, 0)
  for (const body of ['não é json', { ...VISIT, s: '' }, { ...VISIT, e: [{ t: 'pageview', p: 'x' }] }]) {
    const res = await post(body)
    assertEquals(res.status, 400, JSON.stringify(body))
    assertEquals((await res.json()).error.code, 'INVALID_REQUEST')
  }
  assertEquals((await post('x'.repeat(17 * 1024))).status, 413)
  assertEquals(rpcCalls.length, 0)
  await new Promise((resolve) => setTimeout(resolve, 0))
  assert(usageCalls.length > 0 && usageCalls.every((area) => area === 'visits'), usageCalls.join(','))
})

contractTest('POST /collect: 60 lotes por minuto por endereço; o 61º é 429 sem ir ao banco', async () => {
  setup()
  for (let index = 0; index < 60; index += 1) assertEquals((await post(VISIT)).status, 204)
  assertEquals((await post(VISIT)).status, 429)
  assertEquals(rpcCalls.length, 60)
})

contractTest('Visitas no admin: sem sessão 401; sem o segundo fator 403 MFA_REQUIRED, antes do banco', async () => {
  setup()
  for (const path of ['/admin/visits', '/admin/visits/page?path=/app']) {
    assertEquals((await send(path, {})).status, 401, path)
    const res = await send(path, { token: await sessionToken({ aal: 'aal1' }) })
    assertEquals([res.status, res.body.error.code], [403, 'MFA_REQUIRED'], path)
  }
  assertEquals(rpcCalls.length, 0)
})

contractTest('GET /admin/visits e /admin/visits/page: período e página pelo banco; inválidos 400 sem banco; não admin 403', async () => {
  const token = await admin()
  setup()
  onRpc((fn) => row({ outcome: 'ok', result: { fn } }))
  const metrics = await send('/admin/visits?days=30', { token })
  assertEquals([metrics.status, metrics.body], [200, { fn: 'admin_visit_metrics' }])
  assertEquals(rpcCalls[0].args.p_days, 30)
  const page = await send('/admin/visits/page?days=7&path=%2Fapp%2F%3Futm_source%3Dx', { token })
  assertEquals([page.status, page.body], [200, { fn: 'admin_visit_page' }])
  assertEquals([rpcCalls[1].args.p_days, rpcCalls[1].args.p_path], [7, '/app'])
  rpcCalls.length = 0
  for (const path of ['/admin/visits?days=14', '/admin/visits/page?days=7', '/admin/visits/page?days=7&path=app', '/admin/visits/page?days=90&path=/app']) {
    assertEquals((await send(path, { token })).status, 400, path)
  }
  assertEquals(rpcCalls.length, 0)
  onRpc(() => row({ outcome: 'forbidden', result: null }))
  const denied = await send('/admin/visits', { token })
  assertEquals([denied.status, denied.body.error.code], [403, 'NOT_ADMIN'])
})

contractTest('a rota de visitas responde ao preflight do site (o navegador pergunta antes de algumas chamadas)', async () => {
  const res = await handleRequest(request('/collect', { method: 'OPTIONS', headers: { Origin: SITE, 'Access-Control-Request-Method': 'POST' } }))
  assertEquals([res.status, res.headers.get('Access-Control-Allow-Origin')], [204, SITE])
})
