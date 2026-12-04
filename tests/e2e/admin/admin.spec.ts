import { expect, test, type Page, type Route } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { authStorageKey, session, user, verified } from './session'

// Admin (admin/, 2026-10-23): entrar com Google ou código, ser admin e confirmar o segundo fator (TOTP) antes das
// métricas. O Auth e a API são simulados; o build/admin lê o mesmo .env.local do site.
test.use({ trace: 'off', screenshot: 'off', video: 'off' })
test.skip(() => !existsSync('admin/dist/index.html'), 'Requires `npm run build:admin`')

function metrics(days: number) {
  const daily = Array.from({ length: days }, (_, i) => ({ date: new Date(Date.UTC(2026, 9, 23 - (days - 1) + i)).toISOString().slice(0, 10), orders: i === days - 1 ? 2 : 0, revenue: i === days - 1 ? 1980 : 0, accounts: i % 2 }))
  return { days, since: daily[0].date, until: daily.at(-1)!.date, livemode: true, sales: { orders: 2, revenue: 1980, currency: 'brl' }, accounts: 3, funnel: { cart: 10, checkout: 6, paid: 2 }, downloads: { paid: 4, free: 9 }, free_unlocks: 5, newsletter: { subscribed: 12 }, daily,
    marketing: { codes: [{ code: 'ANA10', orders: 1, revenue: 891, discount: 99 }], partners: [{ name: 'Ana Souza', slug: 'ana-souza', orders: 1, revenue: 891 }], campaigns: [] },
    usage: { month_start: '2026-10-01', calls_month: 412_345, by_area: { public: 300_000, account: 100_000, admin: 2_345, webhooks: 1_000, schedule: 9_000 },
      daily: daily.map((item, i) => ({ date: item.date, calls: 1000 + i })), peak_hour: { hour: '2026-10-23T17:00:00Z', calls: 1234 },
      database_bytes: 47_396_864, active_accounts_month: 37 },
    // Revisão de UX (2026-10-31): os mais vendidos e os mesmos dias logo antes do período.
    top_products: [{ code: 'P001', name: 'Coleção KeyToTwo: Fundadores', kind: 'bundle', orders: 2, amount: 3980 }, { code: 'J001', name: 'Rabisque e Adivinhe', kind: 'single', orders: 1, amount: 990 }],
    previous: { orders: 1, revenue: 990, accounts: 1 } }
}

// Visitas do site (2026-12-04): o período e o detalhe de uma página. VISITS_CAPTURE=1 grava as telas em
// .maestri/design-review/visitas/ para a revisão visual.
const visitsCapture = process.env.VISITS_CAPTURE === '1'
function visits(days: number) {
  const daily = Array.from({ length: days }, (_, i) => ({ date: new Date(Date.UTC(2026, 11, 4 - (days - 1) + i)).toISOString().slice(0, 10), visits: i === days - 1 ? 12 : i % 3, visitors: i === days - 1 ? 10 : i % 3, pageviews: i === days - 1 ? 30 : i % 3 }))
  return { days, since: daily[0].date, until: daily.at(-1)!.date, now: 2, daily,
    summary: { visits: 40, visitors: 31, pageviews: 96, single_page: 18, avg_seconds: 95 }, previous: { visits: 20, visitors: 31, pageviews: 0 },
    pages: [{ path: '/', pageviews: 50, visitors: 30, entries: 25, exits: 10 }, { path: '/app', pageviews: 30, visitors: 20, entries: 12, exits: 14 }, { path: '/loja/rabisque-e-adivinhe', pageviews: 16, visitors: 9, entries: 3, exits: 6 }],
    sources: [{ source: 'instagram', visits: 22, joins: 5 }, { source: 'direto', visits: 12, joins: 1 }, { source: 'blog.amigo.com', visits: 6, joins: 0 }],
    campaigns: [{ utm_source: 'instagram', utm_medium: 'bio', utm_campaign: null, partner: null, visits: 10, joins: 3 }, { utm_source: null, utm_medium: null, utm_campaign: null, partner: 'ana-souza', visits: 2, joins: 0 }],
    devices: { mobile: 30, desktop: 10 }, os: { ios: 18, android: 12, windows: 10 },
    paths: [{ steps: ['/', '/app'], visits: 9 }, { steps: ['/', '/loja/rabisque-e-adivinhe', '/carrinho'], visits: 1 }],
    waitlist: { viewed: 30, started: 12, joined: 6, list: 7 } }
}
function visitPage(path: string) {
  return { path, pageviews: 30, visits: 28,
    from: [{ path: null, source: 'instagram', count: 12 }, { path: '/', source: null, count: 9 }], to: [{ path: null, count: 14 }, { path: '/loja', count: 4 }],
    clicks: [{ target: 'Entrar na lista de espera', dest: '/app#lista', clicks: 15, visits: 13 }, { target: 'Entrar no grupo do WhatsApp', dest: 'chat.whatsapp.com', clicks: 4, visits: 4 }],
    depth: path === '/app' ? { measured: 20, d25: 18, d50: 12, d75: 8, d100: 5 } : { measured: 0, d25: 0, d50: 0, d75: 0, d100: 0 } }
}

// Auth e API simulados. `stored`: a sessão que já está no navegador; `factors`: os fatores do usuário no Auth.
async function fixture(page: Page, { stored, who = user() }: { stored?: ReturnType<typeof session>; who?: ReturnType<typeof user> } = {}) {
  const calls: { method: string; path: string; body: unknown; auth?: string }[] = []
  let factors = who.factors
  if (stored) await page.addInitScript(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [authStorageKey, stored] as const)
  await page.route('**/auth/v1/**', async (route: Route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.split('/auth/v1')[1]
    calls.push({ method: request.method(), path, body: request.postDataJSON() })
    if (path === '/user') return route.fulfill({ json: { ...who, factors } })
    if (path === '/otp') return route.fulfill({ json: {} })
    if (path === '/verify') return route.fulfill({ json: session('aal1', who) })
    if (path === '/factors' && request.method() === 'POST') {
      factors = [...factors, { ...verified, id: 'fator-novo', status: 'unverified' }]
      return route.fulfill({ json: { id: 'fator-novo', type: 'totp', friendly_name: 'Admin KeyToTwo', totp: { qr_code: '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>', secret: 'JBSWY3DPEHPK3PXP', uri: 'otpauth://totp/KeyToTwo' } } })
    }
    if (/^\/factors\/[^/]+\/challenge$/.test(path)) return route.fulfill({ json: { id: 'desafio-1', type: 'totp', expires_at: 4102444800 } })
    if (/^\/factors\/[^/]+\/verify$/.test(path)) {
      const body = request.postDataJSON() as { code: string }
      if (body.code !== '123456') return route.fulfill({ status: 422, json: { error_code: 'mfa_verification_failed', msg: 'Invalid TOTP code entered' } })
      return route.fulfill({ json: session('aal2', { ...who, factors: [verified] }) })
    }
    if (path === '/logout') return route.fulfill({ status: 204, body: '' })
    return route.fulfill({ status: 404, json: {} })
  })
  // A lista do blog confere a versão no site; aqui o site não responde.
  await page.route('**/blog/versao.json', route => route.fulfill({ status: 404, body: '' }))
  await page.route('**/functions/v1/api/**', route => {
    const url = new URL(route.request().url())
    calls.push({ method: route.request().method(), path: `api${url.pathname.split('/api')[1]}${url.search}`, body: null, auth: route.request().headers().authorization })
    if (url.pathname.includes('/admin/blog/')) return route.fulfill({ json: { version: '0'.repeat(32), posts: [], media_base: null } })
    if (url.pathname.endsWith('/admin/alerts')) return route.fulfill({ json: { open: [], resolved: [] } })
    if (url.pathname.endsWith('/admin/orders')) return route.fulfill({ json: { total: 1, offset: 0, limit: 50, page: 1, orders: [{ id: 'pedido-1', ref: 'A1B2C3D4', kind: 'purchase', status: 'paid', email: 'casal@example.com', created_at: '2026-10-23T12:00:00Z', items: ['Coleção KeyToTwo: Fundadores'], promotion_code: null, amount_total: 1980, currency: 'brl' }] } })
    if (url.pathname.endsWith('/catalog')) return route.fulfill({ json: { products: [], banner: null, sales_open_at: null } })
    if (url.pathname.endsWith('/admin/visits/page')) return route.fulfill({ json: visitPage(url.searchParams.get('path') ?? '/') })
    if (url.pathname.endsWith('/admin/visits')) return route.fulfill({ json: visits(Number(url.searchParams.get('days'))) })
    return route.fulfill({ json: metrics(Number(url.searchParams.get('days'))) })
  })
  return calls
}

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(n => n.target) }))).toEqual([])
}

test('sem sessão: entrar com Google volta para o admin', async ({ page }) => {
  await fixture(page)
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar no admin' })).toBeVisible()
  await axe(page)
  const origin = new URL(page.url()).origin
  const authorize = page.waitForRequest(request => request.url().includes('/auth/v1/authorize'))
  await page.getByRole('button', { name: 'Continuar com Google' }).click()
  const url = new URL((await authorize).url())
  expect(url.searchParams.get('provider')).toBe('google')
  expect(url.searchParams.get('redirect_to')).toBe(`${origin}/`)
})

test('código por e-mail: não cria conta e, com o fator cadastrado, pede o código do app', async ({ page }) => {
  const calls = await fixture(page)
  await page.goto('/')
  await page.getByLabel('E-mail').fill('Admin@Example.test')
  await page.getByRole('button', { name: 'Receber código por e-mail' }).click()
  await expect(page.getByLabel('Código enviado para admin@example.test')).toBeVisible()
  expect(calls.find(call => call.path === '/otp')?.body).toMatchObject({ email: 'admin@example.test', create_user: false })
  await page.getByLabel(/Código enviado/).fill('654321')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Código do app autenticador' })).toBeVisible()
  expect(calls.some(call => call.path.startsWith('api'))).toBe(false)
})

test('conta que não é admin: acesso negado, sem fator e sem API', async ({ page }) => {
  const who = user({ admin: false, factors: [] })
  const calls = await fixture(page, { stored: session('aal1', who), who })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Esta área é só para a equipe' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ir para a loja' })).toHaveAttribute('href', /^https?:\/\//)
  await axe(page)
  expect(calls.filter(call => call.path.startsWith('/factors') || call.path.startsWith('api'))).toEqual([])
})

test('primeiro acesso de admin: cadastra o app autenticador pelo QR code e entra nas métricas', async ({ page }) => {
  const who = user({ factors: [] })
  const calls = await fixture(page, { stored: session('aal1', who), who })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Proteja o admin' })).toBeVisible()
  await expect(page.getByRole('img', { name: /QR code/ })).toHaveAttribute('src', /^data:image\/svg\+xml/)
  await page.getByText('Não consegue escanear?').click()
  await expect(page.locator('.gate-secret code')).toHaveText('JBSWY3DPEHPK3PXP')
  await axe(page)
  await page.getByLabel('Código de 6 números').fill('123456')
  await page.getByRole('button', { name: 'Confirmar e entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vendas' })).toBeVisible()
  expect(calls.filter(call => call.method === 'POST' && call.path === '/factors')).toHaveLength(1)
  // A tela aparece antes da resposta: espera a chamada das métricas.
  await expect.poll(() => calls.find(call => call.path.startsWith('api/admin/metrics'))?.path).toBe('api/admin/metrics?days=7')
  const api = calls.find(call => call.path.startsWith('api'))!
  expect(JSON.parse(Buffer.from(api.auth!.split('.')[1], 'base64url').toString()).aal).toBe('aal2')
})

test('sessão nova de admin: código errado mostra o erro, o certo abre o admin', async ({ page }) => {
  const calls = await fixture(page, { stored: session('aal1') })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Código do app autenticador' })).toBeVisible()
  await page.getByLabel('Código de 6 números').fill('000000')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('alert')).toHaveText('Código incorreto ou vencido. Use o código que está no app agora.')
  await page.getByLabel('Código de 6 números').fill('123456')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vendas' })).toBeVisible()
  expect(calls.some(call => call.method === 'POST' && call.path === '/factors')).toBe(false)
})

test('código do app confirmado há mais de 12 horas: o admin pede de novo antes de abrir', async ({ page }) => {
  const calls = await fixture(page, { stored: session('aal2', user(), 12 * 3600 + 60) })
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Código do app autenticador' })).toBeVisible()
  await expect(page.getByText('Por segurança, o admin pede o código de novo a cada 12 horas.')).toBeVisible()
  expect(calls.some(call => call.path.startsWith('api'))).toBe(false)
  await page.getByLabel('Código de 6 números').fill('123456')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vendas' })).toBeVisible()
})

test('a API diz que o código venceu: o admin pede de novo', async ({ page }) => {
  const calls = await fixture(page, { stored: session('aal2') })
  await page.route('**/functions/v1/api/admin/metrics**', route => route.fulfill({ status: 403, json: { error: { code: 'MFA_REQUIRED', message: 'Confirme o código do app autenticador para continuar.' } } }))
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Código do app autenticador' })).toBeVisible()
  await page.unroute('**/functions/v1/api/admin/metrics**')
  await page.getByLabel('Código de 6 números').fill('123456')
  await page.getByRole('button', { name: 'Entrar' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Vendas' })).toBeVisible()
  expect(calls.some(call => /^\/factors\/[^/]+\/verify$/.test(call.path))).toBe(true)
})

test('visitas: à parte das vendas, com o resumo, o funil do app, as páginas, o detalhe de uma página, os caminhos, as origens e os aparelhos', async ({ page }) => {
  const calls = await fixture(page, { stored: session('aal2') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Seções do admin' })
  await expect(page.getByRole('heading', { level: 1, name: 'Vendas' })).toBeVisible()
  await nav.getByRole('link', { name: 'Visitas' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Visitas' })).toBeVisible()
  await expect(page).toHaveTitle('Visitas — Admin KeyToTwo')
  await expect(nav.getByRole('link', { name: 'Visitas' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.range')).toContainText('2 visitas agora')
  const summary = page.getByRole('region', { name: 'Resumo' })
  await expect(summary.locator('.cards > div > dd:first-of-type')).toHaveText(['40', '31', '96', '45%', '1 min 35 s'])
  await expect(summary.locator('.card-delta')).toHaveText(['+100% sobre os 7 dias antes', 'Igual aos 7 dias antes', 'Nos 7 dias antes: nada'])
  await expect(summary.locator('.bars span')).toHaveCount(7)
  const waitlist = page.getByRole('region', { name: 'Lista de espera do app' })
  await expect(waitlist.locator('.funnel strong')).toHaveText(['30', '12', '6'])
  await expect(waitlist.locator('.funnel-share')).toHaveText(['40% de quem abriu', '20% de quem abriu'])
  await expect(waitlist.getByText(/a lista ganhou 7 cadastros/)).toBeVisible()
  await expect(waitlist.getByRole('link', { name: 'Ver a lista' })).toHaveAttribute('href', '/usuarios/lista-do-app')
  const pages = page.getByRole('table', { name: 'Páginas mais abertas' })
  await expect(pages.locator('tbody th button')).toHaveText(['Início', 'App KeyToTwo', 'Loja › rabisque-e-adivinhe'])

  // O detalhe começa pelo app; escolher outra página na tabela troca e leva até ele.
  const detail = page.getByRole('region', { name: 'Página em detalhe' })
  await expect(detail.getByLabel('Página', { exact: true })).toHaveValue('/app')
  await expect(detail.getByRole('list', { name: 'De onde vêm' }).locator('.ranking-name')).toHaveText(['Chegaram de fora: Instagram', 'Início'])
  await expect(detail.getByRole('list', { name: 'Para onde vão' }).locator('.ranking-name')).toHaveText(['Saíram do site', 'Loja'])
  await expect(detail.getByRole('table', { name: 'Cliques na página' })).toContainText(/Entrar na lista de espera\s*App KeyToTwo › #lista\s*15\s*13/)
  await expect(detail.getByRole('table', { name: 'Cliques na página' })).toContainText(/Entrar no grupo do WhatsApp\s*chat\.whatsapp\.com\s*4/)
  await expect(detail.getByRole('list', { name: 'Até onde rolam' }).locator('.ranking-value')).toHaveText(['90% · 18 de 20 aberturas', '60% · 12 de 20 aberturas', '40% · 8 de 20 aberturas', '25% · 5 de 20 aberturas'])
  await axe(page)
  await pages.getByRole('button', { name: 'Início' }).click()
  await expect(detail.getByLabel('Página', { exact: true })).toHaveValue('/')
  await expect(page.getByRole('heading', { name: 'Página em detalhe' })).toBeFocused()
  await expect(detail.getByText('Ainda sem rolagem medida nesta página.')).toBeVisible()
  expect(calls.filter(call => call.path.startsWith('api/admin/visits/page')).map(call => call.path)).toEqual(['api/admin/visits/page?days=7&path=%2Fapp', 'api/admin/visits/page?days=7&path=%2F'])

  await expect(page.getByRole('region', { name: 'Caminhos mais comuns' }).locator('.ranking-name')).toHaveText(['Início → App KeyToTwo', 'Início → Loja › rabisque-e-adivinhe → Sacola'])
  await expect(page.getByRole('region', { name: 'Caminhos mais comuns' }).locator('.ranking-value')).toHaveText(['9 visitas', '1 visita'])
  const sources = page.getByRole('region', { name: 'Origens' })
  await expect(sources.getByRole('table', { name: 'Visitas por origem' }).locator('tbody th')).toHaveText(['Instagram', 'Direto ou sem origem', 'blog.amigo.com'])
  await expect(sources.getByRole('table', { name: 'Visitas por campanha' }).locator('tbody th')).toHaveText(['instagram · bio', 'Parceiro: ana-souza'])
  const devices = page.getByRole('region', { name: 'Aparelhos' })
  await expect(devices.getByRole('table', { name: 'Visitas por aparelho' })).toContainText(/Celular\s*30\s*75%/)
  await expect(devices.getByRole('table', { name: 'Visitas por sistema' }).locator('tbody th')).toHaveText(['iPhone e iPad', 'Android', 'Windows'])

  await page.getByRole('button', { name: '30 dias' }).click()
  await expect(summary.locator('.bars span')).toHaveCount(30)
  if (visitsCapture) await page.screenshot({ path: '.maestri/design-review/visitas/visitas-1440.png', fullPage: true })
  expect(calls.filter(call => call.path.startsWith('api/admin/visits?')).map(call => call.path)).toEqual(['api/admin/visits?days=7', 'api/admin/visits?days=30'])
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    if (visitsCapture) await page.screenshot({ path: `.maestri/design-review/visitas/visitas-${width}.png`, fullPage: true })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  }
  await axe(page)
})

test('métricas: barra lateral com as seções, 7 e 30 dias, celular sem rolagem lateral; sair volta ao início', async ({ page }) => {
  const calls = await fixture(page, { stored: session('aal2') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/')
  const nav = page.getByRole('navigation', { name: 'Seções do admin' })
  // Desde a Fase 3 (2026-10-24) todas as seções existem: sem o grupo "Em breve".
  await expect(nav.getByRole('link')).toHaveText(['Vendas', 'Visitas', 'Atenção', 'Pedidos e reembolsos', 'Catálogo', 'Cupons e parceiros', 'Usuários', 'Blog'])
  await expect(nav.getByRole('link', { name: 'Vendas' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('region', { name: 'Receita' }).locator('.cards dd:not(.card-delta)')).toHaveText(['R$ 19,80', '2', 'R$ 9,90'])
  await expect(page.getByRole('region', { name: 'Receita' }).locator('.bars span')).toHaveCount(7)
  await expect(page.locator('.funnel-share')).toHaveText(['60% da sacola', '20% da sacola'])
  const marketing = page.getByRole('region', { name: 'Cupons e parceiros' })
  await expect(marketing.getByRole('table', { name: 'Vendas por cupom' })).toContainText(/ANA10\s*1\s*R\$\s8,91\s*R\$\s0,99/)
  await expect(marketing.getByRole('table', { name: 'Vendas por parceiro' })).toContainText('Ana Souza')
  await expect(marketing.getByRole('table', { name: 'Vendas por campanha' })).toHaveCount(0)
  // Revisão de UX (2026-10-31): os mais vendidos e os últimos pedidos pagos, com o link para a ficha.
  await expect(page.getByRole('region', { name: 'Mais vendidos' }).getByRole('link')).toHaveText(['Coleção KeyToTwo: Fundadores', 'Rabisque e Adivinhe'])
  await expect(page.getByRole('region', { name: 'Últimos pedidos pagos' }).getByRole('link', { name: 'Pedido A1B2C3D4' })).toHaveAttribute('href', '/pedidos/pedido-1')
  await expect(page.getByRole('region', { name: 'Receita' }).locator('.card-delta').first()).toHaveText('+100% sobre os 7 dias antes')
  await axe(page)
  // Uso da infraestrutura (2026-10-25): o mês contra o plano grátis, por dia e por tipo; 80% ou mais avisa.
  const usage = page.getByRole('region', { name: 'Uso da infraestrutura' })
  await expect(usage.locator('.meters li strong')).toHaveText(['412.345 de 500 mil', '45,2 MB de 500 MB', '37 de 50 mil'])
  await expect(usage.locator('.meter-share')).toHaveText(['82% do limite: perto de acabar', '9% do limite', '0% do limite'])
  await expect(usage.locator('.bars span')).toHaveCount(7)
  await expect(usage.getByRole('table', { name: 'Chamadas neste mês, por tipo' })).toContainText(/Admin\s*2\.345/)
  await expect(usage.getByText('Hora mais movimentada nas últimas 24 horas: 1.234 chamadas, às 14h.')).toBeVisible()
  await page.getByRole('button', { name: '30 dias' }).click()
  await expect(page.getByRole('region', { name: 'Receita' }).locator('.bars span')).toHaveCount(30)
  await expect(usage.locator('.bars span')).toHaveCount(30)
  expect(calls.filter(call => call.path.startsWith('api/admin/metrics')).map(call => call.path)).toEqual(['api/admin/metrics?days=7', 'api/admin/metrics?days=30'])
  // os alertas da barra lateral: uma busca só, não uma por troca de período
  expect(calls.filter(call => call.path === 'api/admin/alerts')).toHaveLength(1)

  await nav.getByRole('link', { name: /Blog/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Blog' })).toBeVisible()
  await expect(page).toHaveTitle('Blog — Admin KeyToTwo')

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  }
  await axe(page)
  // No celular, a conta e o Sair ficam no menu Seções (revisão de UX, 2026-10-31).
  await page.getByRole('button', { name: /^Seções/ }).click()
  await page.getByRole('button', { name: 'Sair' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Entrar no admin' })).toBeVisible()
})
