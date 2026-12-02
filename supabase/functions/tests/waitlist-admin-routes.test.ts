// Lista de espera do app no admin (Usuários › Lista do app, 2026-12-01; docs/api-contract.md), sem rede e sem banco.
import { assert, assertEquals } from '@std/assert'
import { adminToken as admin, contractTest, onRpc, request, row, rpcCalls, send, sessionToken, userId } from './contract-helpers.ts'
import { handleRequest } from '../api/router.ts'

const ENTRY = '5c4b3a29-1807-4f6e-9d8c-7b6a59483726'

contractTest('lista do app no admin: sem sessão 401; sem o segundo fator 403 MFA_REQUIRED, antes do banco', async () => {
  onRpc(() => ({ status: 200, body: null }))
  const aal1 = await sessionToken({ aal: 'aal1' })
  const routes: [string, string][] = [['/admin/app-waitlist', 'GET'], ['/admin/app-waitlist/export', 'GET'], [`/admin/app-waitlist/${ENTRY}/remove`, 'POST']]
  for (const [path, method] of routes) {
    const body = method === 'GET' ? undefined : {}
    assertEquals((await send(path, { method, body })).body.error.code, 'UNAUTHENTICATED', `${method} ${path}`)
    const res = await send(path, { method, token: aal1, body })
    assertEquals([res.status, res.body.error.code], [403, 'MFA_REQUIRED'], `${method} ${path}`)
  }
  assertEquals(rpcCalls.length, 0)
})

contractTest('GET /admin/app-waitlist: busca e página viram o offset; inválidos 400 sem banco; não admin 403', async () => {
  const token = await admin()
  const result = { total: 3, last_7_days: 2, matching: 1, offset: 50, limit: 50, entries: [{ id: ENTRY, name: 'Ana', email: 'ana@example.com', created_at: '2026-12-01T12:00:00Z', origin: {} }] }
  onRpc(() => row({ outcome: 'ok', result }))
  const res = await send('/admin/app-waitlist?q=%20Ana%20&page=2', { token })
  assertEquals([res.status, res.body], [200, { ...result, page: 2 }])
  assertEquals(rpcCalls.map((c) => [c.fn, c.args]), [['admin_app_waitlist', { p_user_id: userId(token), p_query: 'Ana', p_offset: 50 }]])
  rpcCalls.length = 0
  await send('/admin/app-waitlist', { token })
  assertEquals(rpcCalls[0].args, { p_user_id: userId(token), p_query: null, p_offset: 0 })
  rpcCalls.length = 0
  for (const search of ['page=0', 'page=1.5', 'page=x', `q=${'a'.repeat(201)}`]) {
    assertEquals((await send(`/admin/app-waitlist?${search}`, { token })).status, 400, search)
  }
  assertEquals(rpcCalls.length, 0)
  onRpc(() => row({ outcome: 'forbidden', result: null }))
  const denied = await send('/admin/app-waitlist', { token })
  assertEquals([denied.status, denied.body.error.code], [403, 'NOT_ADMIN'])
})

contractTest('GET /admin/app-waitlist/export: CSV para o Excel, com a data de São Paulo, a origem e nome que não vira fórmula', async () => {
  const token = await admin()
  const entries = [
    { name: 'Ana; Souza', email: 'ana@example.com', created_at: '2026-12-01T12:43:59.123Z', consented_at: '2026-12-01T12:43:59.123Z', consent_version: 'lista-app-2026-11-30',
      origin: { utm_source: 'instagram', utm_medium: 'bio', partner: 'kito' } },
    { name: '=HYPERLINK("x")', email: 'bia@example.com', created_at: '2026-12-02T02:00:00Z', consented_at: '2026-12-02T02:00:00Z', consent_version: 'lista-app-2026-11-30', origin: {} },
  ]
  onRpc(() => row({ outcome: 'ok', entries }))
  const res = await handleRequest(request('/admin/app-waitlist/export', { token }))
  assertEquals(res.status, 200)
  assertEquals(res.headers.get('Content-Type'), 'text/csv; charset=utf-8')
  assertEquals(res.headers.get('Cache-Control'), 'no-store')
  assert(/^attachment; filename="lista-do-app-\d{4}-\d{2}-\d{2}\.csv"$/.test(res.headers.get('Content-Disposition') ?? ''), res.headers.get('Content-Disposition') ?? '')
  assertEquals(rpcCalls.map((c) => [c.fn, c.args]), [['admin_app_waitlist_export', { p_user_id: userId(token) }]])
  const text = await res.text()
  assertEquals(text.split('\r\n'), [
    '\ufeffNome;E-mail;Cadastro;Aceite;Versão do aceite;Origem (link);Parceiro',
    '"Ana; Souza";ana@example.com;01/12/2026 09:43;01/12/2026 09:43;lista-app-2026-11-30;instagram / bio;kito',
    `"'=HYPERLINK(""x"")";bia@example.com;01/12/2026 23:00;01/12/2026 23:00;lista-app-2026-11-30;;`,
    '',
  ])
  onRpc(() => row({ outcome: 'forbidden', entries: null }))
  assertEquals((await send('/admin/app-waitlist/export', { token })).body.error.code, 'NOT_ADMIN')
})

contractTest('POST /admin/app-waitlist/:id/remove: com motivo; já fora da lista 404; id inválido 404 sem banco', async () => {
  const token = await admin()
  onRpc(() => row({ outcome: 'ok' }))
  const res = await send(`/admin/app-waitlist/${ENTRY}/remove`, { method: 'POST', token, body: { reason: '  Pediu para sair  ' } })
  assertEquals([res.status, res.body], [200, { removed: true }])
  assertEquals(rpcCalls.map((c) => [c.fn, c.args]), [['admin_app_waitlist_remove', { p_user_id: userId(token), p_id: ENTRY, p_reason: 'Pediu para sair' }]])
  rpcCalls.length = 0
  const noReason = await send(`/admin/app-waitlist/${ENTRY}/remove`, { method: 'POST', token, body: { reason: 'x' } })
  assertEquals([noReason.status, noReason.body.error.code], [400, 'INVALID_REQUEST'])
  const badId = await send('/admin/app-waitlist/nao-e-uuid/remove', { method: 'POST', token, body: { reason: 'Pediu para sair' } })
  assertEquals([badId.status, badId.body.error.code], [404, 'NOT_FOUND'])
  assertEquals(rpcCalls.length, 0)
  onRpc(() => row({ outcome: 'not_found' }))
  const gone = await send(`/admin/app-waitlist/${ENTRY}/remove`, { method: 'POST', token, body: { reason: 'Pediu para sair' } })
  assertEquals([gone.status, gone.body.error.code, gone.body.error.message], [404, 'NOT_FOUND', 'Este cadastro não está mais na lista.'])
  onRpc(() => row({ outcome: 'forbidden' }))
  assertEquals((await send(`/admin/app-waitlist/${ENTRY}/remove`, { method: 'POST', token, body: { reason: 'Pediu para sair' } })).body.error.code, 'NOT_ADMIN')
})
