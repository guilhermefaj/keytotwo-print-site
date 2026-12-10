import { expect, test, type Page } from './fixtures/test'

// The routes pre-rendered into build/client/<route>/index.html.
const routes = [
  '/',
  '/entrar',
  '/carrinho', '/pagamento',
  '/meus-jogos', '/pedidos',
  '/conta',
  '/pedido/confirmacao',
  '/gratuitos',
  '/email/preferencias',
  // Páginas de conta do app (2026-11-18), sem nada no fragmento.
  '/auth/callback', '/auth/recover',
  '/ajuda',
  // O app KeyToTwo e a lista de espera (2026-11-30).
  '/app',
  '/termos',
  '/reembolsos',
  '/privacidade',
  // Excluir a conta do app sem o app (2026-12-01).
  '/excluir-conta',
  '/404',
  // Recarregar o Entrar no meio da compra: o aviso da compra vem da URL, que o HTML pré-renderizado não conhece.
  '/entrar?next=%2Fpagamento',
]

const viewports = [
  { name: '320', width: 320, height: 640 },
  { name: '1440', width: 1440, height: 900 },
]
// A sacola abre sem login (fica no navegador); o login vem no pagamento.
const protectedRoutes = ['/pagamento', '/meus-jogos', '/pedidos', '/conta', '/pedido/confirmacao']

// Collects anything that signals a runtime or hydration failure.
function trackErrors(page: Page) {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(`console.error: ${message.text()}`)
  })
  page.on('requestfailed', request => errors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`))
  page.on('response', response => {
    if (response.status() >= 400) errors.push(`http ${response.status()}: ${response.url()}`)
  })
  return errors
}

// Hydration is done once React has attached its internal fiber key to the root content.
async function waitForHydration(page: Page) {
  await page.waitForLoadState('networkidle')
  await page.waitForFunction(() => {
    const root = document.body.firstElementChild
    return [document.body, root, ...document.body.querySelectorAll('*')].some(
      el => el && Object.keys(el).some(key => key.startsWith('__reactFiber') || key.startsWith('__reactProps')),
    )
  })
}

for (const route of routes) {
  test.describe(`rota ${route}`, () => {
    test('carrega direto com 200, sem erro de console nem de hidratação, e é noindex', async ({ page }) => {
      const errors = trackErrors(page)
      const response = await page.goto(route)
      // /404 is a static document for the host; it is still served directly here.
      expect(response?.status(), `status de ${route}`).toBe(200)
      await waitForHydration(page)

      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
      await expect(page.locator('h1').first()).toBeVisible()
      if (protectedRoutes.includes(route)) {
        await expect(page).toHaveURL(new RegExp(`/entrar\\?next=${encodeURIComponent(route)}$`))
        await expect(page.getByRole('heading', { name: 'Entrar', exact: true })).toBeVisible()
      }
      expect(errors, `erros em ${route}`).toEqual([])
    })

    for (const viewport of viewports) {
      test(`sem rolagem horizontal em ${viewport.name}px`, async ({ page }) => {
        await page.setViewportSize({ width: viewport.width, height: viewport.height })
        await page.goto(route)
        await waitForHydration(page)
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }))
        expect(scrollWidth, `scrollWidth ${scrollWidth} > clientWidth ${clientWidth}`).toBeLessThanOrEqual(clientWidth)
      })
    }
  })
}

test('textos jurídicos: versão no topo, índice das seções e identificação do fornecedor no rodapé', async ({ page }) => {
  for (const [route, title] of [['/termos', 'Termos de uso'], ['/reembolsos', 'Política de reembolso'], ['/privacidade', 'Política de privacidade']]) {
    await page.goto(route)
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
    // O dia 1 se escreve "1º" (Privacidade de 1º de novembro de 2026).
    await expect(page.locator('main time')).toHaveText(/^Versão de \d+º? de \w+ de \d{4}$/)
    const index = page.getByRole('navigation', { name: 'Nesta página' }).getByRole('link')
    expect(await index.count(), `índice de ${route}`).toBeGreaterThan(2)
    for (const href of await index.evaluateAll(links => links.map(link => link.getAttribute('href')))) await expect(page.locator(href!)).toHaveCount(1)
    await expect(page.locator('main')).not.toContainText(/PENDENTE|em preparação/i)
    // Rodapé com o nome curto e o CNPJ; o e-mail de atendimento fica na Ajuda e nos próprios textos.
    await expect(page.locator('footer .footer-legal')).toHaveText(/^© \d{4} KeyToTwo, uma marca da CHALK LABS CONSULTORIA EM TI LTDA CNPJ 66\.782\.936\/0001-20$/)
    await expect(page.locator('footer')).not.toContainText('contato@keytotwo.com.br')
    await expect(page.getByRole('navigation', { name: 'Informações legais' }).getByRole('link', { name: 'Reembolsos', exact: true })).toHaveAttribute('href', '/reembolsos')
  }
  await page.goto('/termos')
  await expect(page.locator('#fornecedor + p')).toContainText('CHALK LABS CONSULTORIA EM TI LTDA, inscrita no CNPJ sob o nº 66.782.936/0001-20')
  await expect(page.locator('#reembolso')).toHaveText('Reembolso e contestações')
})

// Textos do app KeyToTwo (2026-12-01), exigidos pela App Store e pelo Google Play: a seção App KeyToTwo nos Termos e na
// Privacidade, nos mesmos endereços que o app abre, e a página pública de exclusão da conta, lidos no celular (360 px).
// Os trechos [conferir] dos rascunhos entraram em 2026-12-02, depois da confirmação do responsável (a limitação de
// responsabilidade era só uma nota, sem texto). Nenhuma nota de rascunho vai para a página.
test('app KeyToTwo: seção nos Termos e na Privacidade e a página de excluir a conta', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  const noOverflow = () => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)
  for (const [route, version, parts] of [
    ['/termos', 'Versão de 1º de dezembro de 2026', ['1. O serviço', '2. Sua conta e o casal', '3. O Kito com IA', '4. Assinatura (Pro e Duo)', '5. O que você publica', '6. Disponibilidade e mudanças', '7. Encerramento', '8. Lei e foro']],
    ['/privacidade', 'Versão de 10 de dezembro de 2026', ['Quais dados o app trata', 'Dados sensíveis', 'Para que usamos', 'Com quem compartilhamos', 'Por quanto tempo guardamos', 'Excluir a conta', 'Idade', 'Seus direitos']],
  ] as const) {
    await page.goto(route)
    await expect(page.locator('main time')).toHaveText(version)
    await page.getByRole('navigation', { name: 'Nesta página' }).getByRole('link', { name: 'App KeyToTwo', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`${route}#app$`))
    const section = page.locator('section').filter({ has: page.locator('h2#app') })
    await expect(section.getByRole('heading', { level: 3 })).toHaveText([...parts])
    await expect(page.locator('main')).not.toContainText(/conferir|rascunho|cláusulas-padrão/i)
    expect(await noOverflow(), `sem rolagem de lado em ${route}`).toBe(true)
  }
  await expect(page.locator('#app ~ ul').first()).toContainText('Conta: e-mail, senha (só cifrada, nunca em texto)')
  // Kit 1.1.0 do app (2026-12-10): o check-in da semana virou check-up da semana, como na página /app.
  await expect(page.locator('#app ~ ul').first()).toContainText('lista de desejos, check-ups da semana, pedidos')
  await expect(page.locator('main')).not.toContainText(/check-ins?\b/i)
  await expect(page.locator('main')).toContainText('No site e na loja, não pedimos dados pessoais sensíveis.')
  await expect(page.locator('main')).toContainText('Transferência internacional: esses operadores guardam dados fora do Brasil, com as garantias do art. 33 da LGPD.')

  await page.locator('footer').getByRole('link', { name: 'Excluir conta do app' }).click()
  await expect(page).toHaveURL(/\/excluir-conta$/)
  await expect(page).toHaveTitle('Excluir conta do app — KeyToTwo')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Excluir sua conta do KeyToTwo')
  await expect(page.locator('main').getByRole('heading', { level: 2 })).toHaveText(['Pelo app (mais rápido)', 'Sem o app', 'O que é apagado', 'O que fica', 'Assinatura'])
  const mail = 'mailto:contato@keytotwo.com.br?subject=Excluir%20minha%20conta'
  await expect(page.getByRole('link', { name: 'contato@keytotwo.com.br' })).toHaveAttribute('href', mail)
  await expect(page.getByRole('link', { name: 'Pedir a exclusão por e-mail' })).toHaveAttribute('href', mail)
  await expect(page.locator('main')).toContainText('com o assunto "Excluir minha conta". Respondemos em até 15 dias.')
  await expect(page.locator('main')).not.toContainText(/conferir/i)
  expect(await noOverflow(), 'sem rolagem de lado em /excluir-conta').toBe(true)
})

test('H1 da hero em /', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('h1#hero-title')).toContainText('A rotina pode esperar.')
  await expect(page.locator('h1#hero-title')).toContainText('Vocês têm um encontro.')
  await expect(page.locator('h1')).toHaveCount(1)
})
