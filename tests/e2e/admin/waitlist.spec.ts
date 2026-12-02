import { expect, test, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import { existsSync } from 'node:fs'
import { authStorageKey, session } from './session'

// Usuários › Lista do app (responsável, 2026-12-01): quem entrou na lista de espera do app, com busca, páginas, a
// planilha e tirar da lista com o motivo. A API é simulada (formatos de docs/api-contract.md).
test.use({ trace: 'off', screenshot: 'off', video: 'off' })
test.skip(() => !existsSync('admin/dist/index.html'), 'Requires `npm run build:admin`')

const ZELIA = 'a0a0a0a0-0000-4000-8000-000000000000'
const entry = (index: number) => index === 0
  ? { id: ZELIA, name: 'Zélia Souza', email: 'zelia@example.test', created_at: '2026-12-01T12:43:00Z', origin: { utm_source: 'instagram', utm_medium: 'bio', partner: 'kito' } }
  : { id: `b0b0b0b0-0000-4000-8000-${String(index).padStart(12, '0')}`, name: `Pessoa ${index}`, email: `pessoa${index}@example.test`, created_at: '2026-11-30T15:00:00Z', origin: {} }

type Call = { method: string; path: string; body: unknown }
async function waitlistApi(page: Page, { empty = false } = {}) {
  const calls: Call[] = []
  let all = empty ? [] : Array.from({ length: 53 }, (_, index) => entry(index))
  await page.addInitScript(([key, value]) => localStorage.setItem(key, JSON.stringify(value)), [authStorageKey, session('aal2')] as const)
  await page.route('**/auth/v1/**', route => route.fulfill({ json: session('aal2').user }))
  await page.route('**/functions/v1/api/admin/users**', route => route.fulfill({ json: { total: 0, offset: 0, limit: 50, page: 1, users: [] } }))
  await page.route('**/functions/v1/api/admin/app-waitlist**', route => {
    const request = route.request()
    const url = new URL(request.url())
    const path = url.pathname.split('/api')[1]
    const method = request.method()
    calls.push({ method, path: `${path}${url.search}`, body: method === 'POST' ? request.postDataJSON() : null })
    if (path === '/admin/app-waitlist/export') {
      return route.fulfill({ body: '\ufeffNome;E-mail\r\n', headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="lista-do-app.csv"' } })
    }
    if (path.endsWith('/remove')) {
      all = all.filter(item => !path.includes(item.id))
      return route.fulfill({ json: { removed: true } })
    }
    const q = (url.searchParams.get('q') ?? '').toLowerCase()
    const pageNumber = Number(url.searchParams.get('page') ?? '1')
    const matching = all.filter(item => !q || item.name.toLowerCase().includes(q) || item.email.includes(q))
    return route.fulfill({ json: { total: all.length, last_7_days: Math.min(all.length, 12), matching: matching.length, offset: (pageNumber - 1) * 50, limit: 50, page: pageNumber,
      entries: matching.slice((pageNumber - 1) * 50, pageNumber * 50) } })
  })
  return calls
}

async function axe(page: Page) {
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(n => n.target) }))).toEqual([])
}
const lists = (calls: Call[]) => calls.filter(call => call.method === 'GET' && call.path.startsWith('/admin/app-waitlist?')).map(call => call.path)

test('a aba Lista do app: total, os mais novos primeiro, origem, busca pelo nome no endereço e páginas', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  const calls = await waitlistApi(page)
  await page.goto('/usuarios')
  await page.getByRole('navigation', { name: 'Usuários' }).getByRole('link', { name: 'Lista do app' }).click()
  await expect(page).toHaveURL(/\/usuarios\/lista-do-app$/)
  await expect(page).toHaveTitle('Lista do app — Admin KeyToTwo')
  await expect(page.getByRole('link', { name: 'Lista do app' })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.waitlist-summary')).toHaveText('53 pessoas na lista · 12 nos últimos 7 dias')
  await expect(page.locator('.range')).toHaveText('1–50 de 53 cadastros')
  const rows = page.getByRole('list', { name: 'Cadastros' }).getByRole('listitem')
  await expect(rows).toHaveCount(50)
  await expect(rows.first()).toContainText('Zélia Souza')
  await expect(rows.first()).toContainText('zelia@example.test')
  await expect(rows.first()).toContainText('link: instagram / bio · parceiro: kito')
  await expect(rows.nth(1)).toContainText('sem marca de campanha')
  await expect(rows.first().getByRole('button', { name: 'Copiar o e-mail zelia@example.test' })).toBeVisible()
  await axe(page)

  await page.getByRole('button', { name: 'Próxima' }).click()
  await expect(page).toHaveURL(/page=2/)
  await expect(rows).toHaveCount(3)
  await expect(page.getByText('Página 2 de 2')).toBeVisible()

  await page.getByRole('searchbox', { name: 'Buscar pelo nome ou pelo e-mail' }).fill('zélia')
  await expect(page).toHaveURL(/\?q=z%C3%A9lia$/)
  await expect(rows).toHaveCount(1)
  await expect(page.locator('.range')).toHaveText('1–1 de 1 cadastro encontrado')
  await page.getByRole('searchbox', { name: 'Buscar pelo nome ou pelo e-mail' }).fill('ninguem')
  await expect(page.getByText('Ninguém com esse nome ou e-mail.')).toBeVisible()
  expect(lists(calls)).toEqual(['/admin/app-waitlist?page=1', '/admin/app-waitlist?page=2', '/admin/app-waitlist?q=z%C3%A9lia&page=1', '/admin/app-waitlist?q=ninguem&page=1'])
})

test('baixar a planilha e tirar da lista com o motivo; no celular, sem rolagem de lado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const calls = await waitlistApi(page)
  await page.goto('/usuarios/lista-do-app')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar planilha' }).click()
  expect((await download).suggestedFilename()).toMatch(/^lista-do-app-\d{4}-\d{2}-\d{2}\.csv$/)
  expect(calls.some(call => call.path === '/admin/app-waitlist/export')).toBe(true)

  const first = page.getByRole('list', { name: 'Cadastros' }).getByRole('listitem').first()
  await first.getByRole('button', { name: 'Tirar Zélia Souza da lista' }).click()
  const form = page.getByRole('form', { name: 'Tirar Zélia Souza da lista' })
  await expect(form).toContainText('Zélia Souza (zelia@example.test) sai da lista de espera e não recebe o aviso do lançamento.')
  await expect(form.getByLabel('Motivo')).toBeFocused()
  await form.getByRole('button', { name: 'Tirar da lista' }).click()
  await expect(form.getByRole('alert')).toHaveText('Escreva o motivo, de 3 a 300 caracteres. Ele fica no histórico.')
  await form.getByLabel('Motivo').fill('Pediu para sair por e-mail')
  await form.getByRole('button', { name: 'Tirar da lista' }).click()
  await expect(page.getByRole('status').filter({ hasText: 'Zélia Souza (zelia@example.test) saiu da lista.' })).toBeVisible()
  await expect(page.locator('.waitlist-summary')).toContainText('52 pessoas na lista')
  await expect(page.getByRole('list', { name: 'Cadastros' })).not.toContainText('zelia@example.test')
  expect(calls.filter(call => call.method === 'POST')).toEqual([{ method: 'POST', path: `/admin/app-waitlist/${ZELIA}/remove`, body: { reason: 'Pediu para sair por e-mail' } }])
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true)
  await axe(page)
})

test('lista vazia: o aviso e a planilha desligada', async ({ page }) => {
  await waitlistApi(page, { empty: true })
  await page.goto('/usuarios/lista-do-app')
  await expect(page.getByText('Ninguém entrou na lista ainda.')).toBeVisible()
  await expect(page.locator('.waitlist-summary')).toHaveText('0 pessoas na lista · 0 nos últimos 7 dias')
  await expect(page.getByRole('button', { name: 'Baixar planilha' })).toBeDisabled()
})
