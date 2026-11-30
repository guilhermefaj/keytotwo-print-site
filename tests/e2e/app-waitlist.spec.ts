import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from './fixtures/test'

// keytotwo.com.br/app (2026-11-30): a página do app KeyToTwo e a lista de espera. A api é simulada aqui; o contrato do
// POST /app-waitlist está em supabase/functions/tests/waitlist-routes.test.ts e o banco em 30_lista_espera_app.
// APP_WAITLIST_CAPTURE=1 grava as telas em .maestri/design-review/app-lista/ para a revisão visual.
const capture = process.env.APP_WAITLIST_CAPTURE === '1'
const shots = '.maestri/design-review/app-lista'
const INVITE = 'https://chat.whatsapp.com/ConviteDeTeste123'
const withApi = () => readFileSync('build/client/index.html', 'utf8').includes('Ambiente de teste')

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
}

async function fillValid(page: Page) {
  await page.getByLabel('Seu nome').fill('  Ana  ')
  await page.getByLabel('Seu e-mail').fill(' Ana@Example.com ')
  await page.getByRole('radio', { name: 'iPhone' }).check()
  await page.getByLabel(/Há quanto tempo/).selectOption('1to3')
  await page.getByRole('checkbox', { name: /Aceito receber por e-mail/ }).check()
}

test('a página tem os textos do kit, o título, a descrição e a imagem de compartilhamento', async ({ page }) => {
  await page.goto('/app')
  await expect(page).toHaveTitle('App KeyToTwo: lista de espera | KeyToTwo')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^O app que cuida da relação, um dia de cada vez\./)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/media\/app\/og_image\.png$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('O app que cuida da relação, um dia de cada vez.')
  await expect(page.locator('h1 mark')).toHaveText('um dia de cada vez.')
  for (const name of ['Um pouco por dia, a dois.', 'O que ajuda no dia a dia.', 'Cada encontro vira uma figurinha.', 'Esse é o Kito.', 'Seja dos primeiros a usar.']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
  }
  for (const name of ['A pergunta do dia', 'Uma jornada para sair da rotina', 'Falar sem virar briga', 'A história de vocês', 'Quando chega?', 'Como funciona a dois?', 'Quanto custa?']) {
    await expect(page.getByRole('heading', { level: 3, name })).toBeVisible()
  }
  // os dois botões do topo levam ao formulário: o grupo só vem depois do cadastro, e o link dele nunca está na página
  for (const name of ['Entrar na lista de espera', 'Grupo no WhatsApp']) await expect(page.getByRole('link', { name }).first()).toHaveAttribute('href', '#lista')
  expect(await page.content()).not.toContain('chat.whatsapp.com')
  await expect(page.locator('.app-stickers li')).toHaveCount(8)
  // E tem mais: logo depois de "O que tem no app", 7 cartões com os prints carregados sob demanda
  expect(await page.locator('main > section').evaluateAll(sections => sections.map(section => section.getAttribute('aria-labelledby')))).toEqual(['app-titulo', 'app-casas', 'app-mais', 'app-figurinhas', 'app-kito', 'app-lista', 'app-perguntas'])
  const cards = page.locator('#mais-cartoes > li')
  await expect(cards.locator('h3')).toHaveText(['Sobre o seu par', 'Lista de desejos', 'Notas', 'Check-in da semana', 'Relatório do amor', 'Conquistas', 'Pontos e chaves'])
  await expect(cards.locator('.app-more-tag')).toHaveText(['Conhecer o par', 'Conhecer o par', 'Conhecer o par', 'A rotina de vocês', 'A rotina de vocês', 'Jogar junto', 'Jogar junto'])
  expect(await cards.locator('img').evaluateAll(images => images.map(image => [image.getAttribute('src'), image.getAttribute('loading')]))).toEqual(
    ['about', 'wishlist', 'note', 'checkin', 'report', 'achievements', 'points'].map(name => [`/media/app/screens/screen_${name}.webp`, 'lazy']))
  await expect(page.locator('#lista').getByRole('link', { name: 'Privacidade' })).toHaveAttribute('href', '/privacidade#lista-de-espera')
})

// As imagens são carregadas de uma vez (sem o lazy) para ler o arquivo que o navegador escolheu em cada <picture>.
async function kitoImages(page: Page) {
  await page.evaluate(() => document.querySelectorAll<HTMLImageElement>('.app-page img').forEach(image => { image.loading = 'eager' }))
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('.app-page img.ktt-pixel')].every(image => image.complete && image.currentSrc))
  return page.locator('.app-page img.ktt-pixel').evaluateAll(images => images.map(image => ({
    file: (image as HTMLImageElement).currentSrc.split('/').slice(-2).join('/'),
    rendering: getComputedStyle(image).imageRendering,
  })))
}

test('o Kito é sempre nítido e, com "reduzir movimento", vira a pose parada', async ({ page }) => {
  await page.goto('/app')
  const animated = await kitoImages(page)
  expect(animated.every(image => image.rendering === 'pixelated')).toBe(true)
  expect(animated.map(image => image.file)).toEqual(expect.arrayContaining(['motion/kito_wave.webp', 'motion/kito_sparkle.webp', 'motion/kito_megaphone_talk.webp']))
  // nunca o Kito de frente com olhos de coração (kito_heart): ele nem está no kit
  expect(animated.some(image => image.file.includes('kito_heart'))).toBe(false)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  const still = (await kitoImages(page)).map(image => image.file)
  expect(still.filter(file => file.startsWith('motion/'))).toEqual([])
  expect(still).toEqual(expect.arrayContaining(['kito/kito_waving.webp', 'kito/kito_celebrating.webp', 'kito/kito_megaphone.webp']))
})

test('360 px e desktop sem rolagem lateral, e o campo isca fora da tela', async ({ page }) => {
  for (const width of [360, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/app')
    await noHorizontalScroll(page)
    await expect(page.locator('#lista-kito')).not.toBeInViewport()
    expect(await page.locator('#lista-kito').getAttribute('tabindex')).toBe('-1')
    if (capture) {
      await kitoImages(page)
      await page.evaluate(() => [...document.images].forEach(image => { image.loading = 'eager' }))
      await page.waitForFunction(() => [...document.images].every(image => image.complete))
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => undefined))))
      await page.screenshot({ path: `${shots}/app-${width}.png`, fullPage: true })
    }
  }
})

// "E tem mais": com "reduzir movimento" a rolagem é instantânea, então dá para conferir cada posição na hora.
const chip = (page: Page, name: string) => page.locator('#mais').getByRole('group', { name: 'Temas' }).getByRole('button', { name })
const track = (page: Page) => page.locator('#mais-cartoes')
const scrollLeft = (page: Page) => track(page).evaluate(element => element.scrollLeft)
const step = (page: Page) => page.locator('#mais-cartoes > li').evaluateAll(cards => (cards[1] as HTMLElement).offsetLeft - (cards[0] as HTMLElement).offsetLeft)

async function current(page: Page, name: string) {
  for (const other of ['Conhecer o par', 'A rotina de vocês', 'Jogar junto']) {
    if (other === name) await expect(chip(page, other)).toHaveAttribute('aria-current', 'true')
    else await expect(chip(page, other)).not.toHaveAttribute('aria-current')
  }
}

async function captureMore(page: Page, name: string) {
  if (!capture) return
  await page.evaluate(() => document.querySelectorAll<HTMLImageElement>('#mais img').forEach(image => { image.loading = 'eager' }))
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>('#mais img')].every(image => image.complete))
  await page.evaluate(() => Promise.all([...document.querySelectorAll<HTMLImageElement>('#mais img')].map(image => image.decode().catch(() => undefined))))
  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.locator('#mais').screenshot({ path: `${shots}/${name}.png` })
}

test('E tem mais no desktop: chips e setas pelo teclado, o chip acende conforme a rolagem', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/app')
  const previous = page.getByRole('button', { name: 'Cartão anterior' })
  const next = page.getByRole('button', { name: 'Próximo cartão' })
  await current(page, 'Conhecer o par')
  await expect(previous).toHaveAttribute('aria-disabled', 'true')

  // ordem do Tab: as duas setas, os três chips e o trilho
  await previous.focus()
  for (const name of ['Próximo cartão', 'Conhecer o par', 'A rotina de vocês', 'Jogar junto']) {
    await page.keyboard.press('Tab')
    await expect(page.locator('#mais').getByRole('button', { name })).toBeFocused()
  }
  await page.keyboard.press('Tab')
  await expect(track(page)).toBeFocused()

  // o primeiro cartão começa alinhado ao título; o trilho vai de uma borda à outra da tela
  const start = await page.locator('#app-mais').evaluate(title => title.getBoundingClientRect().left)
  const startOf = (title: string) => page.locator('#mais-cartoes > li').filter({ hasText: title }).evaluate(card => card.getBoundingClientRect().left)
  expect(Math.abs(await startOf('Sobre o seu par') - start)).toBeLessThanOrEqual(1)
  expect(await track(page).evaluate(element => [element.getBoundingClientRect().left, element.getBoundingClientRect().right])).toEqual([0, 1440])

  // o chip leva ao primeiro cartão do tema (Enter pelo teclado)
  await chip(page, 'A rotina de vocês').focus()
  await page.keyboard.press('Enter')
  await current(page, 'A rotina de vocês')
  await expect.poll(async () => Math.abs(await startOf('Check-in da semana') - start)).toBeLessThanOrEqual(1)
  await expect(previous).toHaveAttribute('aria-disabled', 'false')

  // o último tema: o primeiro cartão dele não chega ao início, o trilho para no fim e o chip acende
  await chip(page, 'Jogar junto').click()
  await current(page, 'Jogar junto')
  await expect(page.locator('#mais-cartoes > li').filter({ hasText: 'Pontos e chaves' })).toBeInViewport({ ratio: 1 })
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await captureMore(page, 'mais-1440-jogar')

  // as setas passam um cartão por vez: três cartões depois do início, acende o segundo tema
  await chip(page, 'Conhecer o par').click()
  await expect.poll(() => scrollLeft(page)).toBe(0)
  await current(page, 'Conhecer o par')
  const distance = await step(page)
  for (const [clicks, theme] of [[1, 'Conhecer o par'], [2, 'Conhecer o par'], [3, 'A rotina de vocês']] as const) {
    await next.click()
    await expect.poll(() => scrollLeft(page)).toBe(distance * clicks)
    await current(page, theme)
  }
  await previous.click()
  await expect.poll(() => scrollLeft(page)).toBe(distance * 2)
  await current(page, 'Conhecer o par')

  // no trilho focado, as setas do teclado também passam os cartões
  await track(page).focus()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => scrollLeft(page)).toBe(distance * 3)
  await page.keyboard.press('Home')
  await expect.poll(() => scrollLeft(page)).toBe(0)
  await noHorizontalScroll(page)
  await captureMore(page, 'mais-1440')
})

test('E tem mais no celular: só arrastar, sem setas, com o próximo cartão aparecendo na borda', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/app')
  await expect(page.getByRole('button', { name: 'Próximo cartão' })).toBeHidden()
  await expect(page.getByRole('button', { name: 'Cartão anterior' })).toBeHidden()
  const [first, second] = await page.locator('#mais-cartoes > li').evaluateAll(cards => cards.slice(0, 2).map(card => card.getBoundingClientRect()).map(box => ({ left: box.left, right: box.right })))
  expect(first.left).toBe(20)
  expect(second.left).toBeLessThan(360 - 40)
  expect(second.right).toBeGreaterThan(360)
  // arrastar até o 4º cartão acende "A rotina de vocês"; até o fim, "Jogar junto"
  await track(page).evaluate((element, left) => element.scrollTo({ left }), await step(page) * 3)
  await current(page, 'A rotina de vocês')
  await track(page).evaluate(element => element.scrollTo({ left: element.scrollWidth }))
  await current(page, 'Jogar junto')
  await chip(page, 'Conhecer o par').click()
  await expect.poll(() => scrollLeft(page)).toBe(0)
  await current(page, 'Conhecer o par')
  await noHorizontalScroll(page)
  await captureMore(page, 'mais-360')
})

for (const width of [360, 1440]) test(`a página passa no axe (WCAG 2.2 AA) em ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/app')
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map(v => ({ id: v.id, impact: v.impact, targets: v.nodes.map(n => n.target) }))).toEqual([])
})

test('o formulário confere os campos antes de enviar, com as mensagens do kit', async ({ page }) => {
  let posts = 0
  await page.route('**/functions/v1/api/app-waitlist', route => { posts++; return route.fulfill({ json: { community_url: INVITE } }) })
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/app')
  const submit = page.locator('#lista').getByRole('button', { name: 'Entrar na lista de espera' })

  await submit.click()
  await expect(page.getByText('Escreva seu nome.')).toBeVisible()
  await expect(page.getByLabel('Seu nome')).toBeFocused()
  await expect(page.getByLabel('Seu nome')).toHaveAttribute('aria-invalid', 'true')

  await page.getByLabel('Seu nome').fill('Ana')
  await expect(page.getByText('Escreva seu nome.')).toHaveCount(0)
  await page.getByLabel('Seu e-mail').fill('ana@exemplo')
  await submit.click()
  await expect(page.getByText('Confira o e-mail: falta algo nele.')).toBeVisible()
  await expect(page.getByLabel('Seu e-mail')).toBeFocused()
  if (capture) await page.locator('#lista').screenshot({ path: `${shots}/erro-email-360.png` })

  await page.getByLabel('Seu e-mail').fill('ana@exemplo.com')
  await submit.click()
  await expect(page.getByText('Escolha Android ou iPhone.')).toBeVisible()
  await page.getByRole('radio', { name: 'Android' }).check()
  await submit.click()
  await expect(page.getByText('Marque o aceite para entrar na lista.')).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Aceito receber por e-mail/ })).toBeFocused()
  expect(posts).toBe(0)
})

test('envio: grava pela api com a origem do link e mostra a confirmação com o grupo do WhatsApp', async ({ page }) => {
  test.skip(!withApi(), 'Precisa do build com a api (stage=test)')
  const bodies: Record<string, unknown>[] = []
  await page.route('**/functions/v1/api/app-waitlist', async route => {
    bodies.push(route.request().postDataJSON())
    await new Promise(resolve => setTimeout(resolve, 300))
    return route.fulfill({ json: { community_url: INVITE } })
  })
  await page.route('**/functions/v1/api/**', route => route.request().url().endsWith('/app-waitlist') ? route.fallback() : route.fulfill({ json: { products: [] } }))
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/app?utm_source=instagram&utm_medium=bio&utm_campaign=lista')
  await fillValid(page)
  if (capture) await page.locator('#lista').screenshot({ path: `${shots}/formulario-360.png` })
  const submit = page.locator('#lista').getByRole('button', { name: 'Entrar na lista de espera' })
  await submit.click()
  await expect(page.locator('#lista').getByRole('button', { name: 'Enviando…' })).toBeDisabled()
  await expect(page.getByRole('heading', { name: 'Você está na lista!' })).toBeFocused()
  await expect(page.getByText('Quer acompanhar os testes de perto?')).toBeVisible()
  await expect(page.getByRole('link', { name: 'Entrar no grupo do WhatsApp' })).toHaveAttribute('href', INVITE)
  await expect(page.locator('.app-waitlist-form')).toHaveCount(0)
  expect(bodies).toHaveLength(1)
  expect(bodies[0]).toMatchObject({
    name: 'Ana', email: 'ana@example.com', platform: 'ios', together: '1to3', consent: true, kito: '',
    origin: { utm_source: 'instagram', utm_medium: 'bio', utm_campaign: 'lista' },
  })
  await noHorizontalScroll(page)
  if (capture) await page.locator('#lista').screenshot({ path: `${shots}/confirmacao-360.png` })
})

test('envio que falha mostra o aviso do kit e deixa tentar de novo; sem o convite, só a confirmação', async ({ page }) => {
  test.skip(!withApi(), 'Precisa do build com a api (stage=test)')
  let fail = true
  await page.route('**/functions/v1/api/app-waitlist', route => fail
    ? route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: 'x' } } })
    : route.fulfill({ json: { community_url: null } }))
  await page.goto('/app')
  await fillValid(page)
  const submit = page.locator('#lista').getByRole('button', { name: 'Entrar na lista de espera' })
  await submit.click()
  await expect(page.getByRole('alert').filter({ hasText: 'Não deu para entrar na lista agora. Tente de novo em instantes.' })).toBeVisible()
  await expect(submit).toBeEnabled()
  if (capture) await page.locator('#lista').screenshot({ path: `${shots}/erro-envio-1440.png` })
  fail = false
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Você está na lista!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Entrar no grupo do WhatsApp' })).toHaveCount(0)
})

test('a privacidade explica a lista de espera', async ({ page }) => {
  await page.goto('/privacidade#lista-de-espera')
  await expect(page.getByRole('heading', { level: 2, name: 'Lista de espera do app' })).toBeVisible()
  await expect(page.getByText(/Não pedimos o e-mail nem outro dado do seu par/)).toBeVisible()
})
