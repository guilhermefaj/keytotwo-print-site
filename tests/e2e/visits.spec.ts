import { readFileSync } from 'node:fs'
import { expect, test, type Page } from './fixtures/test'

// Visitas do site (2026-12-04, src/lib/visits.ts): só o build live no domínio real mede; fora dele, a chave
// keytotwo:medir-teste liga a medição e os lotes do POST /collect são interceptados aqui (nada chega ao banco). O
// contrato da coleta está em supabase/functions/tests/visits-routes.test.ts e o banco em 32_visitas_site.
const withApi = () => readFileSync('build/client/index.html', 'utf8').includes('Ambiente de teste')
type Batch = { s: string; c: boolean; v: Record<string, unknown>; e: { t: string; p: string; a: number; x?: string; d?: string }[] }

async function api(page: Page) {
  const batches: Batch[] = []
  await page.route('**/functions/v1/api/**', route => {
    const url = route.request().url()
    if (url.endsWith('/collect')) {
      batches.push(JSON.parse(route.request().postData() ?? '{}'))
      return route.fulfill({ status: 204, body: '' })
    }
    if (url.endsWith('/app-waitlist')) return route.fulfill({ json: { community_url: 'https://chat.whatsapp.com/ConviteDeTeste123' } })
    return route.fulfill({ json: { products: [] } })
  })
  return batches
}

test('sem a chave de teste, fora do live, nada é medido', async ({ page }) => {
  test.skip(!withApi(), 'Precisa do build com a api (stage=test)')
  const batches = await api(page)
  await page.goto('/app')
  await page.getByRole('link', { name: 'Grupo no WhatsApp' }).click()
  await page.waitForTimeout(5_000)
  expect(batches).toEqual([])
})

test('visitas: a entrada sai logo; a navegação, os cliques e a lista de espera do app vão juntos na mesma visita; recarregar continua', async ({ page }) => {
  test.skip(!withApi(), 'Precisa do build com a api (stage=test)')
  const batches = await api(page)
  await page.addInitScript(() => localStorage.setItem('keytotwo:medir-teste', '1'))
  await page.goto('/?utm_source=instagram&utm_medium=bio&p=ana-souza')
  await expect.poll(() => batches.length, { timeout: 10_000 }).toBe(1)
  const [first] = batches
  expect(first.s).toMatch(/^[a-z0-9]{24}$/)
  expect(first).toMatchObject({ c: false, v: { utm_source: 'instagram', utm_medium: 'bio', partner: 'ana-souza', device: 'desktop' } })
  expect(first.e.map(event => [event.t, event.p])).toEqual([['pageview', '/']])

  // Pela navegação, sem recarregar: a mesma aba, a mesma visita.
  await page.locator('.desktop-nav').getByRole('link', { name: 'App', exact: true }).click()
  await expect(page).toHaveURL(/\/app$/)
  // Os dois botões de baixar contam separados, com o lugar na página (sem abrir a loja: a navegação é cancelada).
  for (const name of ['Baixar no iPhone', 'Baixar no Android']) {
    await page.locator('.app-hero').getByRole('link', { name }).evaluate(link => {
      link.addEventListener('click', event => event.preventDefault(), { once: true })
      ;(link as HTMLAnchorElement).click()
    })
  }
  await page.getByRole('link', { name: 'Grupo no WhatsApp' }).click()
  await page.getByLabel('Seu nome').fill('Ana')
  await page.getByLabel('Seu e-mail').fill('ana@example.com')
  await page.getByRole('checkbox', { name: /Aceito receber por e-mail/ }).check()
  await page.locator('#lista').getByRole('button', { name: 'Quero ser avisado do lançamento' }).click()
  await expect(page.getByRole('heading', { name: 'Você está na lista!' })).toBeVisible()
  // Entrar na lista manda o lote na hora.
  await expect.poll(() => batches.length).toBe(2)
  const second = batches[1]
  expect(second.s).toBe(first.s)
  const events = second.e.map(event => [event.t, event.p, event.x ?? null, event.d ?? null])
  expect(events).toContainEqual(['click', '/', 'App', '/app'])
  expect(events).toContainEqual(['pageview', '/app', null, null])
  expect(events).toContainEqual(['click', '/app', 'Baixar no iPhone (topo)', 'testflight.apple.com'])
  expect(events).toContainEqual(['click', '/app', 'Baixar no Android (topo)', 'play.google.com'])
  expect(events).toContainEqual(['click', '/app', 'Grupo no WhatsApp', '/app#grupo'])
  const order = events.map(([type]) => type).filter(type => type !== 'scroll' && type !== 'click')
  expect(order).toEqual(['pageview', 'waitlist_start', 'waitlist_join'])
  // Nada do formulário vai junto: nem o nome, nem o e-mail.
  expect(JSON.stringify(batches)).not.toMatch(/ana@example\.com|"Ana"/)

  // O convite do grupo (o link inteiro tem o código) vira só o domínio.
  // (sem abrir o WhatsApp de verdade: o clique é contado e a navegação, cancelada)
  await page.getByRole('link', { name: 'Entrar no grupo do WhatsApp' }).evaluate(link => {
    link.addEventListener('click', event => event.preventDefault(), { once: true })
    ;(link as HTMLAnchorElement).click()
  })
  // Esconder a aba (trocar de app, fechar) manda o que estava na fila.
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(() => batches.length).toBe(3)
  expect(batches[2].s).toBe(first.s)
  // Recarregar: uma aba nova (outro código) que diz continuar a visita.
  await page.reload()
  await expect.poll(() => batches.length, { timeout: 10_000 }).toBe(4)
  const group = batches.flatMap(batch => batch.e).find(event => event.x === 'Entrar no grupo do WhatsApp')
  expect(group?.d).toBe('chat.whatsapp.com')
  const reloaded = batches.at(-1)!
  expect(reloaded.s).not.toBe(first.s)
  expect(reloaded.c).toBe(true)
  expect(reloaded.e[0]).toMatchObject({ t: 'pageview', p: '/app' })
})
