import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { cookieChoiceKey, expect, test, type Page } from './fixtures/test'

// keytotwo.com.br/app (2026-11-30): a página do app KeyToTwo, em beta aberto desde 2026-12-14 (os botões de baixar e os
// passos de quem recebeu o convite), e o aviso do lançamento no fim. A api é simulada aqui; o contrato do
// POST /app-waitlist está em supabase/functions/tests/waitlist-routes.test.ts e o banco em 30_lista_espera_app.
// APP_WAITLIST_CAPTURE=1 grava as telas em .maestri/design-review/app-lista/ para a revisão visual.
const capture = process.env.APP_WAITLIST_CAPTURE === '1'
const shots = '.maestri/design-review/app-lista'
const INVITE = 'https://chat.whatsapp.com/ConviteDeTeste123'
const withApi = () => readFileSync('build/client/index.html', 'utf8').includes('Ambiente de teste')
// Kit 1.3.0 (2026-12-20): vídeos e pôsteres levam ?v= (src/content/app-waitlist.ts).
const version = '?v=20261220'
// Os 13 cartões do "E tem mais", na ordem.
const more = ['quiz', 'about', 'wishlist', 'dates', 'note', 'checkin', 'report', 'talks', 'card', 'far', 'achievements', 'share', 'points']

async function noHorizontalScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
}

async function fillValid(page: Page) {
  await page.getByLabel('Seu nome').fill('  Ana  ')
  await page.getByLabel('Seu e-mail').fill(' Ana@Example.com ')
  await page.getByRole('checkbox', { name: /Aceito receber por e-mail/ }).check()
}

test('a página tem os textos do kit, o título, a descrição e a imagem de compartilhamento', async ({ page }) => {
  await page.goto('/app')
  await expect(page).toHaveTitle('App KeyToTwo para casais: beta aberto | KeyToTwo')
  const description = 'O app que cuida da relação, um dia de cada vez. Perguntas, encontros e conversas para casais. Baixe o beta aberto no iPhone e no Android.'
  for (const meta of ['meta[name="description"]', 'meta[property="og:description"]']) await expect(page.locator(meta)).toHaveAttribute('content', description)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/media\/app\/og_image\.png\?v=20261220$/)
  await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute('content', /beta aberto/)
  await expect(page.locator('.app-badge')).toHaveText('Beta aberto')
  // nada do tempo da lista de espera sobrou, nem no código-fonte (a política continua com a seção dela)
  expect(await (await page.request.get('/app')).text()).not.toMatch(/janeiro de 2027|lista de espera/i)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('O app que cuida da relação, um dia de cada vez.')
  await expect(page.locator('h1 mark')).toHaveText('um dia de cada vez.')
  for (const name of ['Um pouco por dia, a dois.', 'O que ajuda no dia a dia.', 'Cada encontro vira uma figurinha.', 'Esse é o Kito.', 'No iPhone, são 3 passos', 'Recebeu um convite?', 'Baixe o app.', 'Prefere esperar o lançamento?']) {
    await expect(page.getByRole('heading', { level: 2, name })).toBeVisible()
  }
  for (const name of ['A pergunta do dia', 'Uma jornada para sair da rotina', 'Papo maluco', 'A história de vocês', 'Já posso usar?', 'O que é o beta?', 'Como instalo no iPhone?', 'Como funciona a dois?', 'Quanto custa?']) {
    await expect(page.getByRole('heading', { level: 3, name })).toBeVisible()
  }
  await expect(page.locator('.app-steps li')).toHaveText(['1Baixe o app no seu celular.', '2Crie a sua conta.', '3Digite o código que o seu par mandou.'])
  await expect(page.locator('.app-feature .app-tag')).toHaveText(['Início', 'Encontros', 'Cuidar', 'Nós'])
  await expect(page.getByText('Toda semana, ideias de encontro. Vocês escolhem e vivem juntos.')).toBeVisible()
  // o grupo só vem depois do cadastro, e o link dele nunca está na página: o do topo leva ao aviso #grupo, que diz isso
  await expect(page.getByRole('link', { name: 'Grupo no WhatsApp' })).toHaveAttribute('href', '#grupo')
  await expect(page.locator('.app-hero')).toContainText('Grupo no WhatsApp: liberado depois do cadastro, no fim da página.')
  await expect(page.locator('#lista #grupo')).toContainText('Acesso ao grupo no WhatsApp')
  await expect(page.locator('#lista #grupo')).toContainText('Liberado assim que você entrar na lista.')
  expect(await page.content()).not.toContain('chat.whatsapp.com')
  // o link para esta página na navegação principal
  await expect(page.locator('.desktop-nav').getByRole('link', { name: 'App', exact: true })).toHaveAttribute('aria-current', 'page')
  await expect(page.locator('.app-stickers li')).toHaveCount(8)
  // E tem mais: logo depois de "O que tem no app", 13 cartões com os prints carregados sob demanda
  expect(await page.locator('main > section').evaluateAll(sections => sections.map(section => section.getAttribute('aria-labelledby')))).toEqual(['app-titulo', 'app-convite', 'app-casas', 'app-mais', 'app-figurinhas', 'app-kito', 'app-baixar', 'app-perguntas', 'app-lista'])
  const cards = page.locator('#mais-cartoes > li')
  await expect(cards.locator('h3')).toHaveText(['Você sabe de cabeça?', 'Sobre o seu par', 'Lista de desejos', 'Datas de vocês', 'Notas', 'Check-up da semana', 'Retrospectiva do mês', 'Conversa com o Kito', 'Carta do dia', 'Jornada de longe', 'Conquistas', 'Cartões de vocês', 'Pontos e chaves'])
  await expect(cards.locator('.app-more-tag')).toHaveText(['Conhecer o par', 'Conhecer o par', 'Conhecer o par', 'A rotina de vocês', 'A rotina de vocês', 'A rotina de vocês', 'A rotina de vocês', 'A rotina de vocês', 'Jogar junto', 'Jogar junto', 'Jogar junto', 'Jogar junto', 'Jogar junto'])
  expect(await cards.locator('video').evaluateAll(videos => videos.map(video => video.getAttribute('src')))).toEqual(
    more.map(name => `/media/app/clips/screen_${name}.mp4${version}`))
  await expect(page.locator('#lista').getByRole('link', { name: 'Privacidade' })).toHaveAttribute('href', '/privacidade#lista-de-espera')
})

// Beta aberto (2026-12-14): quem chega pelo convite do par instala na hora, no celular.
const testFlight = 'https://testflight.apple.com/join/rVUXVQfQ'
const playStore = 'https://play.google.com/store/apps/details?id=br.com.keytotwo.app'
const agents = {
  ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
  android: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36',
}
const background = (page: Page, os: 'ios' | 'android') => page.locator(`.app-hero .app-download-${os}`).evaluate(button => getComputedStyle(button).backgroundColor)

for (const [os, width, height, first] of [['ios', 375, 553, 'Baixar no iPhone'], ['android', 360, 640, 'Baixar no Android']] as const) {
  test.describe(`baixar no celular: ${os}`, () => {
    test.use({ viewport: { width, height }, isMobile: true, hasTouch: true, userAgent: agents[os] })
    test('o botão do sistema da pessoa vem primeiro e em destaque, os dois aparecem sem rolar e o aviso de cookies não cobre', async ({ page }) => {
      // primeira visita: sem a escolha que os testes já trazem feita
      await page.addInitScript(key => localStorage.removeItem(key), cookieChoiceKey)
      await page.goto('/app')
      const buttons = page.locator('.app-hero .app-download-buttons a')
      await expect(buttons).toHaveCount(2)
      const boxes = await buttons.evaluateAll(links => links.map(link => ({ text: link.textContent!.trim(), top: link.getBoundingClientRect().top, bottom: link.getBoundingClientRect().bottom })))
      expect(boxes.sort((a, b) => a.top - b.top)[0].text).toBe(first)
      expect(Math.max(...boxes.map(box => box.bottom))).toBeLessThanOrEqual(height)
      const other = os === 'ios' ? 'android' : 'ios'
      expect(await background(page, os)).toBe('rgb(16, 44, 53)')
      expect(await background(page, other)).toBe('rgb(255, 255, 255)')
      // cada botão com o símbolo da loja dele; o passo a passo do iPhone vem logo abaixo, no Android também
      await expect(page.locator('.app-hero .app-download-ios svg.tabler-icon-brand-appstore')).toBeVisible()
      await expect(page.locator('.app-hero .app-download-android svg.tabler-icon-brand-google-play')).toBeVisible()
      const install = page.locator('.app-hero .app-install')
      await expect(install).toBeVisible()
      await expect(install.locator('li p')).toHaveText(['Instale o TestFlight, o app de testes da Apple. Abrir o TestFlight na App Store', 'Volte aqui e toque em Baixar no iPhone.', 'No TestFlight, toque em Aceitar e em Instalar.'])
      await expect(install.getByRole('link', { name: 'Abrir o TestFlight na App Store' })).toHaveAttribute('href', 'https://apps.apple.com/br/app/testflight/id899247664')
      await expect(page.locator('.app-cta .app-note')).toHaveText('Grátis para baixar. No iPhone, instale antes o TestFlight, o app de testes da Apple.')
      // o aviso de cookies espera enquanto os botões e os passos estão na tela, e entra quando a pessoa passa deles
      if (withApi()) {
        await page.waitForTimeout(600)
        await expect(page.locator('.cookie-notice')).toHaveCount(0)
        await page.locator('#app-convite').evaluate(title => title.scrollIntoView({ block: 'start' }))
        await expect(page.locator('.cookie-notice')).toBeVisible()
        await page.evaluate(() => window.scrollTo(0, 0))
        await expect(page.locator('.cookie-notice')).toHaveCount(0)
      }
      await noHorizontalScroll(page)
    })
  })
}

test('baixar no computador: os dois botões com o mesmo peso e links comuns sem JavaScript', async ({ page, browser, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/app')
  for (const place of ['.app-hero', '.app-cta']) {
    const links = page.locator(`${place} .app-download-buttons a`)
    await expect(links).toHaveText(['Baixar no iPhone', 'Baixar no Android'])
    expect(await links.evaluateAll(list => list.map(link => link.getAttribute('href')))).toEqual([testFlight, playStore])
    // sem abrir outra aba: o navegador de dentro do WhatsApp e do Instagram segue o link comum
    expect(await links.evaluateAll(list => list.map(link => link.getAttribute('target')))).toEqual([null, null])
  }
  expect(await background(page, 'ios')).toBe(await background(page, 'android'))
  await expect(page.locator('.app-cta .app-note')).toHaveText('Grátis para baixar. No iPhone, instale antes o TestFlight, o app de testes da Apple.')
  // cada botão conta separado nas Visitas, com o lugar dele na página
  expect(await page.locator('.app-download-buttons a').evaluateAll(list => list.map(link => link.getAttribute('data-medir')))).toEqual(['Baixar no iPhone (topo)', 'Baixar no Android (topo)', 'Baixar no iPhone (fim)', 'Baixar no Android (fim)'])
  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 640 } })
  const still = await plain.newPage()
  await still.goto(`${baseURL}/app`)
  await expect(still.locator('.app-hero').getByRole('link', { name: 'Baixar no iPhone' })).toHaveAttribute('href', testFlight)
  await expect(still.locator('.app-hero').getByRole('link', { name: 'Baixar no Android' })).toBeInViewport({ ratio: 1 })
  await plain.close()
})

// As telas aparecem inteiras, num iPhone (AppShot): o vídeo cobre a tela do celular. Nas quatro casas, o celular fica
// de lado em 3D; no "E tem mais", fica inteiro (com a borda de baixo) num palco na cor do tema.
for (const width of [360, 1440]) test(`as telas ficam num iPhone: de lado nas casas e inteiro num palco no carrossel, em ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/app')
  const covered = await page.locator('.app-shot').evaluateAll(boxes => boxes.map(box => {
    const screen = box.querySelector<HTMLElement>('.app-phone-screen')!, video = screen.querySelector('video')!
    return video.offsetWidth === screen.clientWidth && video.offsetHeight >= screen.clientHeight - 1
  }))
  expect(covered).toEqual(Array(17).fill(true))
  expect(await page.locator('.app-feature .app-phone').evaluateAll(phones => phones.map(phone => getComputedStyle(phone).transform !== 'none'))).toEqual(Array(4).fill(true))
  const stages = await page.locator('.app-more-card .app-shot').evaluateAll(boxes => boxes.map(box => {
    const stage = box.getBoundingClientRect(), phone = box.querySelector('.app-phone')!.getBoundingClientRect()
    return { color: getComputedStyle(box).backgroundColor, inside: phone.top >= stage.top + 20 && phone.bottom <= stage.bottom - 20 && phone.left > stage.left && phone.right < stage.right }
  }))
  const peach = 'rgb(255, 235, 210)', green = 'rgb(232, 246, 246)', lilac = 'rgb(241, 238, 252)'
  expect(stages.map(stage => stage.color)).toEqual([...Array(3).fill(peach), ...Array(5).fill(green), ...Array(5).fill(lilac)])
  expect(stages.every(stage => stage.inside)).toBe(true)
  if (capture) {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await scrollThrough(page)
    await posters(page, '.app-shot video')
    for (const [index, card] of (await page.locator('.app-feature, .app-more-card').all()).entries()) {
      await card.scrollIntoViewIfNeeded()
      await card.screenshot({ path: `${shots}/cartao-${width}-${index + 1}.png` })
    }
  }
})

// Os pôsteres dos vídeos entram quando o grupo de cartões chega perto da tela; espera todos e a decodificação deles.
async function posters(page: Page, selector: string) {
  await page.waitForFunction(query => [...document.querySelectorAll<HTMLVideoElement>(query)].every(video => video.poster), selector)
  await page.evaluate(query => Promise.all([...document.querySelectorAll<HTMLVideoElement>(query)].map(video => {
    const image = new Image()
    image.src = video.poster
    return image.decode().catch(() => undefined)
  })), selector)
  await page.waitForTimeout(300)
}

// O que cada vídeo está fazendo, na ordem da página (as quatro casas e os 13 cartões do carrossel).
const clipState = (page: Page) => page.locator('.app-shot video').evaluateAll(videos => (videos as HTMLVideoElement[]).map(video => ({ playing: !video.paused, start: video.currentTime === 0 })))
const playingNow = async (page: Page) => (await clipState(page)).flatMap((clip, index) => clip.playing ? [index] : [])
const clipFiles = (urls: string[]) => [...new Set(urls.map(url => url.split('/').pop()!.split('?')[0]))].sort()
const liveCards = (page: Page) => page.locator('.is-live').evaluateAll(cards => cards.map(card => card.querySelector('h3')!.textContent))
// Os vídeos que começaram a tocar (o evento play, anotado desde o carregamento da página).
const trackPlays = (page: Page) => page.addInitScript(() => document.addEventListener('play', event => {
  const plays = (window as unknown as { plays?: string[] }).plays ??= []
  plays.push((event.target as HTMLVideoElement).src.split('/').pop()!.split('?')[0])
}, true))
const played = (page: Page) => page.evaluate(() => [...new Set((window as unknown as { plays?: string[] }).plays ?? [])].sort())
// Leva o vídeo para perto do fim: quando acaba, a vez passa para a próxima tela à vista (ou ele repete).
async function finish(page: Page, index: number) {
  const video = page.locator('.app-shot video').nth(index)
  await expect.poll(() => video.evaluate(element => (element as HTMLVideoElement).readyState)).toBeGreaterThanOrEqual(1)
  await video.evaluate(element => { const clip = element as HTMLVideoElement; clip.currentTime = clip.duration - .15 })
}

test('as telas em movimento: 17 vídeos com o print de pôster, sem som, sem controles e sem baixar nada antes de tocar', async ({ page }) => {
  const clips: string[] = []
  page.on('request', request => { if (request.url().includes('/media/app/clips/')) clips.push(request.url()) })
  await trackPlays(page)
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/app')
  const videos = page.locator('.app-shot video')
  await expect(videos).toHaveCount(17)
  // antes de chegar perto, nem o pôster (no HTML, o navegador baixaria os 17 de uma vez); no topo, só o vídeo de lançamento toca e baixa
  expect(await page.locator('#mais video').evaluateAll(list => list.map(video => video.getAttribute('poster')))).toEqual(Array(13).fill(null))
  await expect.poll(() => played(page)).toEqual(['app_launch.mp4'])
  await page.waitForTimeout(400)
  expect(clipFiles(clips)).toEqual(['app_launch.mp4'])
  await scrollThrough(page)
  await expect.poll(() => playingNow(page)).toEqual([])
  // quem chegou a tocar na rolagem passou a baixar (preload auto); os outros seguem sem baixar nada
  const started = await played(page)
  expect(await videos.evaluateAll(list => (list as HTMLVideoElement[]).map(video => ({
    clip: video.getAttribute('src')!.split('/').pop(), poster: video.getAttribute('poster')!.split('/').pop(), size: [video.width, video.height],
    muted: video.muted, inline: video.playsInline, loop: video.loop, preload: video.getAttribute('preload'), controls: video.controls, autoplay: video.autoplay,
  })))).toEqual(['home', 'journey', 'crazy', 'moments', ...more].map(name => ({
    clip: `screen_${name}.mp4${version}`, poster: `screen_${name}.webp${version}`, size: [540, 1174], muted: true, inline: true, loop: false, preload: started.includes(`screen_${name}.mp4`) ? 'auto' : 'none', controls: false, autoplay: false,
  })))
  expect(await videos.evaluateAll(list => list.map(video => video.getAttribute('aria-label')))).toEqual([
    'Léo responde a pergunta do dia e vê a resposta da Bia',
    'O Kito anda no mapa da jornada até a etapa nova',
    'Uma cena do Papo maluco, as perguntas e o carimbo Conversamos',
    'A linha do tempo com os momentos do casal',
    'O Kito pergunta a camiseta do Léo e a Bia chuta errado',
    'Sobre o Léo: medidas, gostos e o aro do anel',
    'Bia risca um presente da lista do Léo, sem ele saber',
    'As próximas datas do casal e a lista completa',
    'Uma lista do casal: itens marcados e um item novo',
    'Check-up da semana: notas de 1 a 5 e uma gratidão',
    'Retrospectiva do mês: os cartões do mês do casal',
    'Luana conta ao Kito o que sente e recebe uma frase para dizer ao Guilherme',
    'Bia ganha do Kito no cabo de guerra e leva a carta do dia',
    'A jornada muda para encontros de longe',
    'Uma figurinha arrastada da cartela para o álbum',
    'Cartões do casal prontos para o Instagram',
    'Os pontos de conexão do casal e de onde veio cada um',
  ])
  // só baixou o vídeo que chegou a tocar
  expect(clipFiles(clips).every(file => started.includes(file!))).toBe(true)
})

test('no computador, as telas à vista tocam sozinhas, uma de cada vez e se revezando; o mouse toca a do cartão na hora', async ({ page }) => {
  const clips: string[] = []
  page.on('request', request => { if (request.url().includes('/media/app/clips/')) clips.push(request.url()) })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto('/app')
  await page.mouse.move(8, 8)
  // as quatro casas à vista: a primeira toca sozinha e o cartão dela cresce
  await page.locator('.app-features').evaluate(element => element.scrollIntoView({ block: 'center' }))
  await expect.poll(() => playingNow(page)).toEqual([0])
  expect(await liveCards(page)).toEqual(['A pergunta do dia'])
  // o vídeo acaba: a vez passa para a próxima casa, e a primeira volta ao começo (o pôster)
  await finish(page, 0)
  await expect.poll(() => playingNow(page)).toEqual([1])
  expect((await clipState(page))[0]).toEqual({ playing: false, start: true })
  expect(await liveCards(page)).toEqual(['Uma jornada para sair da rotina'])
  // o mouse num cartão toca a tela dele na hora, inclina o celular para o lado do mouse e repete enquanto ele estiver lá
  await page.locator('.app-feature-conversas h3').hover()
  await expect.poll(() => playingNow(page)).toEqual([2])
  expect((await clipState(page))[1]).toEqual({ playing: false, start: true })
  expect(await page.locator('.app-feature-conversas .app-phone').evaluate(phone => (phone as HTMLElement).style.getPropertyValue('--tilt-y'))).not.toBe('')
  await finish(page, 2)
  await expect.poll(() => page.locator('.app-feature-conversas video').evaluate(video => (video as HTMLVideoElement).currentTime)).toBeLessThan(2)
  // (entre o fim e o recomeço o navegador pausa o vídeo por um instante: espera em vez de conferir um instante só)
  await expect.poll(() => playingNow(page)).toEqual([2])
  // o mouse sai: a tela termina o vídeo e o revezamento segue para a próxima
  await page.mouse.move(8, 8)
  await expect.poll(() => playingNow(page)).toEqual([2])
  await finish(page, 2)
  await expect.poll(() => playingNow(page)).toEqual([3])
  // o carrossel à vista (as casas saem): o primeiro cartão toca sozinho
  await page.locator('#mais-cartoes').evaluate(element => element.scrollIntoView({ block: 'center' }))
  await expect.poll(() => playingNow(page)).toEqual([4])
  expect(await liveCards(page)).toEqual(['Você sabe de cabeça?'])
  expect(clipFiles(clips)).toEqual(['app_launch.mp4', 'screen_crazy.mp4', 'screen_home.mp4', 'screen_journey.mp4', 'screen_moments.mp4', 'screen_quiz.mp4'])

  // com "reduzir movimento", não toca: fica o print
  clips.length = 0
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await page.locator('.app-features').evaluate(element => element.scrollIntoView({ block: 'center' }))
  await page.locator('.app-feature-inicio').hover()
  await page.waitForTimeout(600)
  expect(await playingNow(page)).toEqual([])
  expect(clips).toEqual([])
})

test.describe('no celular', () => {
  test.use({ viewport: { width: 360, height: 760 }, isMobile: true, hasTouch: true })

  test('a tela toca quando está pelo menos 60% à vista, uma de cada vez, e volta ao começo fora disso', async ({ page }) => {
    const clips: string[] = []
    page.on('request', request => { if (request.url().includes('/media/app/clips/')) clips.push(request.url()) })
    await trackPlays(page)
    await page.goto('/app')
    expect(await page.evaluate(() => matchMedia('(hover: hover) and (pointer: fine)').matches)).toBe(false)
    await page.waitForTimeout(400)
    expect(clips).toEqual([])
    // a página toda, de 150 em 150 px: nunca mais de uma tela tocando
    const seen = new Set<number>()
    const height = await page.evaluate(() => document.documentElement.scrollHeight)
    for (let top = 0; top < height; top += 150) {
      await page.evaluate(y => window.scrollTo(0, y), top)
      await page.waitForTimeout(120)
      const playing = await playingNow(page)
      expect(playing.length).toBeLessThanOrEqual(1)
      playing.forEach(index => seen.add(index))
    }
    // as quatro casas e o primeiro cartão do carrossel (os outros esperam o arraste); só baixou o que tocou
    expect([...seen].sort((a, b) => a - b)).toEqual([0, 1, 2, 3, 4])
    expect(clipFiles(clips)).toEqual(await played(page))
    // no fim da página, nada toca
    expect(await playingNow(page)).toEqual([])

    // a tela no meio da tela toca e cresce; sozinha à vista, repete ao acabar; fora da tela, pausa e volta ao começo
    const journey = page.locator('.app-feature-encontros .app-shot')
    await journey.evaluate(element => element.scrollIntoView({ block: 'center' }))
    await expect.poll(() => playingNow(page)).toEqual([1])
    expect(await liveCards(page)).toEqual(['Uma jornada para sair da rotina'])
    await finish(page, 1)
    await expect.poll(() => journey.locator('video').evaluate(video => (video as HTMLVideoElement).currentTime)).toBeLessThan(2)
    expect(await playingNow(page)).toEqual([1])
    await page.evaluate(() => window.scrollTo(0, 0))
    await expect.poll(async () => (await clipState(page))[1]).toEqual({ playing: false, start: true })
    expect(await liveCards(page)).toEqual([])

    // carrossel: arrastar para o 2º cartão troca a tela que toca (a do 1º sai da vista)
    await page.locator('#mais-cartoes').evaluate(element => element.scrollIntoView({ block: 'center' }))
    await expect.poll(() => playingNow(page)).toEqual([4])
    await page.locator('#mais-cartoes').evaluate(element => {
      const [first, second] = element.children as unknown as HTMLElement[]
      element.scrollTo({ left: second.offsetLeft - first.offsetLeft, behavior: 'instant' })
    })
    await expect.poll(() => playingNow(page)).toEqual([5])
    expect((await clipState(page))[4]).toEqual({ playing: false, start: true })
    await noHorizontalScroll(page)

    // com "reduzir movimento", não toca
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.reload()
    await page.locator('.app-feature-encontros .app-shot').evaluate(element => element.scrollIntoView({ block: 'center' }))
    await page.waitForTimeout(600)
    expect(await playingNow(page)).toEqual([])
  })
})

// O vídeo de lançamento, no topo (LaunchVideo, 2026-12-15).
const launch = (page: Page) => page.locator('.app-launch-video video')
const launchState = (page: Page) => launch(page).evaluate(element => { const video = element as HTMLVideoElement; return { playing: !video.paused, muted: video.muted } })
const launchTime = (page: Page) => launch(page).evaluate(element => (element as HTMLVideoElement).currentTime)
const launchButton = (page: Page, name: string) => page.locator('.app-launch-video').getByRole('button', { name, exact: true })

test('o vídeo do topo toca sozinho e sem som, pausa fora da tela e continua de onde parou', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app')
  await expect.poll(() => launchState(page)).toEqual({ playing: true, muted: true })
  const video = launch(page)
  expect(await video.evaluate(element => { const { width, height, loop, playsInline, controls } = element as HTMLVideoElement; return { width, height, loop, playsInline, controls, preload: element.getAttribute('preload') } }))
    .toEqual({ width: 720, height: 1280, loop: true, playsInline: true, controls: false, preload: 'none' })
  await expect(video).toHaveAttribute('aria-label', 'Vídeo de apresentação do KeyToTwo: um quiz do casal com as respostas no app, as funcionalidades e a frase Nunca pare de conhecer quem você ama.')
  // o vídeo e os botões chegam ao leitor de tela; a estrela e o Kito, não. A capa carrega com prioridade
  expect(await video.evaluate(element => element.closest('[aria-hidden]'))).toBeNull()
  for (const art of ['.app-star', '.app-hero-kito']) await expect(page.locator(art)).toHaveAttribute('aria-hidden', 'true')
  await expect(page.locator('link[rel="preload"][as="image"][href="/media/app/screens/app_launch.webp?v=20261220"]')).toHaveAttribute('fetchpriority', 'high')
  // o cartão não corta o vídeo: ele aparece inteiro, em 9:16
  const box = (await video.boundingBox())!, card = (await page.locator('.app-launch-video').boundingBox())!
  expect(box.width / box.height).toBeCloseTo(720 / 1280, 2)
  expect(card.height).toBeCloseTo(box.height + 4, 0)
  // nem a borda da tela o corta, em nenhuma largura
  for (const width of [360, 390, 768, 901, 1000, 1101, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    const { x, width: wide } = (await page.locator('.app-launch-video').boundingBox())!
    expect(x, `${width} px`).toBeGreaterThanOrEqual(0)
    expect(x + wide, `${width} px`).toBeLessThanOrEqual(width)
  }

  await video.evaluate(element => { (element as HTMLVideoElement).currentTime = 20 })
  await page.locator('.app-features').evaluate(element => element.scrollIntoView({ block: 'center' }))
  await expect.poll(async () => (await launchState(page)).playing).toBe(false)
  expect(await launchTime(page)).toBeGreaterThanOrEqual(20)
  await page.evaluate(() => window.scrollTo(0, 0))
  await expect.poll(async () => (await launchState(page)).playing).toBe(true)
  expect(await launchTime(page)).toBeGreaterThanOrEqual(20)
})

test('o vídeo do topo: som e pausa pelo teclado; o som recomeça só na primeira vez e a pausa vale depois de rolar', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app')
  await expect.poll(async () => (await launchState(page)).playing).toBe(true)
  const seek = () => launch(page).evaluate(element => { (element as HTMLVideoElement).currentTime = 30 })
  await seek()
  await launchButton(page, 'Ativar som').focus()
  await page.keyboard.press('Enter')
  await expect(launchButton(page, 'Desativar som')).toBeFocused()
  expect(await launchState(page)).toEqual({ playing: true, muted: false })
  expect(await launchTime(page)).toBeLessThan(5)
  await seek()
  await page.keyboard.press('Enter')
  await expect(launchButton(page, 'Ativar som')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(launchButton(page, 'Desativar som')).toBeFocused()
  expect(await launchTime(page)).toBeGreaterThanOrEqual(30)
  // com o som do topo ligado, as telas dos cartões continuam podendo tocar (são mudas)
  await page.setViewportSize({ width: 1280, height: 2000 })
  await expect.poll(async () => (await playingNow(page)).length).toBe(1)
  expect(await launchState(page)).toEqual({ playing: true, muted: false })
  await page.setViewportSize({ width: 1280, height: 800 })

  await page.keyboard.press('Tab')
  await expect(launchButton(page, 'Pausar')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(launchButton(page, 'Tocar')).toBeFocused()
  expect((await launchState(page)).playing).toBe(false)
  // quem pausou não é contrariado ao voltar para o topo
  await page.locator('.app-features').evaluate(element => element.scrollIntoView({ block: 'center' }))
  await page.waitForTimeout(300)
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  expect((await launchState(page)).playing).toBe(false)
  await launchButton(page, 'Tocar').click()
  await expect(launchButton(page, 'Pausar')).toBeVisible()
  expect(await launchTime(page)).toBeGreaterThanOrEqual(30)
})

for (const reason of ['reduzir movimento', 'início automático bloqueado']) test(`o vídeo do topo fica na capa, com o botão Tocar, sem baixar: ${reason}`, async ({ page }) => {
  const clips: string[] = []
  page.on('request', request => { if (request.url().includes('/media/app/clips/')) clips.push(request.url()) })
  const blocked = reason !== 'reduzir movimento'
  if (blocked) await page.addInitScript(() => {
    const original = HTMLMediaElement.prototype.play
    let touched = false
    document.addEventListener('pointerdown', () => { touched = true }, true)
    HTMLMediaElement.prototype.play = function () { return touched ? original.call(this) : Promise.reject(new DOMException('bloqueado', 'NotAllowedError')) }
  })
  else await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/app')
  await page.waitForTimeout(600)
  expect((await launchState(page)).playing).toBe(false)
  expect(clips).toEqual([])
  await expect(launch(page)).toHaveAttribute('poster', '/media/app/screens/app_launch.webp?v=20261220')
  await launchButton(page, 'Tocar').click()
  await expect(launchButton(page, 'Pausar')).toBeVisible()
  expect(await launchState(page)).toEqual({ playing: true, muted: true })
})

// Rola a página toda, devagar, para cada Kito chegar perto da tela (a tira carrega) e entrar nela (a animação começa);
// e espera as imagens que ainda estão para carregar.
async function scrollThrough(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight)
  for (let top = 0; top < height; top += 400) {
    await page.evaluate(y => window.scrollTo(0, y), top)
    await page.waitForTimeout(60)
  }
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.evaluate(() => [...document.images].forEach(image => { image.loading = 'eager' }))
  await page.waitForFunction(() => [...document.images].every(image => image.complete))
}

// Cada Kito animado: a imagem de fundo (tira ou pose parada), se está nítido e a animação dos quadros.
const kitos = (page: Page) => page.locator('.kito').evaluateAll(elements => elements.map(element => {
  const frames = element.getAnimations().find(animation => animation instanceof CSSAnimation && animation.animationName === 'kito-frames')
  const style = getComputedStyle(element)
  return {
    file: style.backgroundImage.replace(/^url\("?.*\/media\/app\/(.*?)"?\)$/, '$1'),
    rendering: style.imageRendering,
    iterations: frames?.effect?.getComputedTiming().iterations ?? null,
    duration: frames?.effect?.getComputedTiming().duration ?? null,
  }
}))

test('o Kito é nítido, anima 3 vezes quando aparece e para; com "reduzir movimento", fica na pose parada', async ({ page }) => {
  await page.goto('/app')
  await scrollThrough(page)
  await expect.poll(async () => (await kitos(page)).map(kito => kito.iterations)).toEqual([3, 3, 3, null])
  // o do aviso do lançamento é só a pose parada (o kit não tem tira dele)
  const [waiting, ...rest] = (await kitos(page)).reverse()
  expect(waiting).toMatchObject({ file: 'kito/kito_thinking.webp', rendering: 'pixelated' })
  const animated = rest.reverse()
  expect(animated.map(kito => kito.file)).toEqual(['kito/motion/kito_wave_strip.webp', 'kito/motion/kito_sparkle_strip.webp', 'kito/motion/kito_megaphone_talk_strip.webp'])
  expect(animated.every(kito => kito.rendering === 'pixelated' && kito.duration === 900)).toBe(true)
  // nunca o Kito de frente com olhos de coração (kito_heart): ele nem está no kit
  expect(await page.content()).not.toContain('kito_heart')
  // o do topo termina as 3 voltas (2,7 s depois de começar) e fica parado no último quadro, o de descanso
  const hero = page.locator('.app-hero-kito')
  await expect.poll(() => hero.evaluate(element => element.getAnimations().filter(animation => animation instanceof CSSAnimation && animation.animationName === 'kito-frames').map(animation => animation.playState)), { timeout: 6_000 }).toEqual(['finished'])
  expect(await hero.evaluate(element => getComputedStyle(element).backgroundPosition)).toBe('100% 0px')
  // tocar nele faz acenar de novo
  await hero.dispatchEvent('pointerdown')
  await expect.poll(() => hero.evaluate(element => element.getAnimations().filter(animation => animation instanceof CSSAnimation).map(animation => animation.playState))).toContain('running')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.reload()
  await scrollThrough(page)
  const still = await kitos(page)
  expect(still.map(kito => kito.file)).toEqual(['kito/kito_waving.webp', 'kito/kito_celebrating.webp', 'kito/kito_megaphone.webp', 'kito/kito_thinking.webp'])
  expect(still.every(kito => kito.iterations === null && kito.rendering === 'pixelated')).toBe(true)
  expect(await page.locator('.is-waiting').count()).toBe(0)
})

test('360 e 375 px e desktop sem rolagem lateral, e o campo isca fora da tela', async ({ page }) => {
  for (const width of [360, 375, 1440]) {
    await page.setViewportSize({ width, height: 800 })
    await page.goto('/app')
    await noHorizontalScroll(page)
    await expect(page.locator('#lista-kito')).not.toBeInViewport()
    expect(await page.locator('#lista-kito').getAttribute('tabindex')).toBe('-1')
    if (capture) {
      await scrollThrough(page)
      await page.evaluate(() => Promise.all([...document.images].map(image => image.decode().catch(() => undefined))))
      await page.waitForTimeout(3_500)
      await page.screenshot({ path: `${shots}/app-${width}.png`, fullPage: true })
      await page.locator('.app-hero').screenshot({ path: `${shots}/topo-${width}.png` })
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
  await page.locator('#mais').scrollIntoViewIfNeeded()
  await posters(page, '#mais video')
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
  expect(Math.abs(await startOf('Você sabe de cabeça?') - start)).toBeLessThanOrEqual(1)
  expect(await track(page).evaluate(element => [element.getBoundingClientRect().left, element.getBoundingClientRect().right])).toEqual([0, 1440])

  // o chip leva ao primeiro cartão do tema (Enter pelo teclado)
  await chip(page, 'A rotina de vocês').focus()
  await page.keyboard.press('Enter')
  await current(page, 'A rotina de vocês')
  await expect.poll(async () => Math.abs(await startOf('Datas de vocês') - start)).toBeLessThanOrEqual(1)
  await expect(previous).toHaveAttribute('aria-disabled', 'false')

  // o último tema também começa no alinhamento do título; no fim do trilho, o último cartão inteiro e a seta parada
  await chip(page, 'Jogar junto').click()
  await current(page, 'Jogar junto')
  await expect.poll(async () => Math.abs(await startOf('Carta do dia') - start)).toBeLessThanOrEqual(1)
  await expect(next).toHaveAttribute('aria-disabled', 'false')
  await track(page).focus()
  await page.keyboard.press('End')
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
  // os chips numa linha só, que rola para o lado (sem quebrar)
  const chipTops = await page.locator('.app-more-chip').evaluateAll(chips => chips.map(item => Math.round(item.getBoundingClientRect().top)))
  expect(new Set(chipTops).size).toBe(1)
  expect(await page.locator('.app-more-chips').evaluate(row => row.scrollWidth > row.clientWidth)).toBe(true)
  const inView = (name: string) => chip(page, name).evaluate(element => { const box = element.getBoundingClientRect(); return box.left >= 0 && box.right <= window.innerWidth })
  expect(await inView('Jogar junto')).toBe(false)
  const pageTop = await page.evaluate(() => window.scrollY)
  // arrastar até o 4º cartão acende "A rotina de vocês"; até o fim, "Jogar junto", que a linha traz à vista
  await track(page).evaluate((element, left) => element.scrollTo({ left }), await step(page) * 3)
  await current(page, 'A rotina de vocês')
  await expect.poll(() => inView('A rotina de vocês')).toBe(true)
  await track(page).evaluate(element => element.scrollTo({ left: element.scrollWidth }))
  await current(page, 'Jogar junto')
  await expect.poll(() => inView('Jogar junto')).toBe(true)
  // só a linha rolou: a página continua no mesmo lugar e sem rolagem lateral
  expect(await page.evaluate(() => [window.scrollX, window.scrollY])).toEqual([0, pageTop])
  await chip(page, 'Conhecer o par').click()
  await expect.poll(() => scrollLeft(page)).toBe(0)
  await current(page, 'Conhecer o par')
  await noHorizontalScroll(page)
  await captureMore(page, 'mais-360')
})

for (const width of [360, 1440]) test(`a página passa no axe (WCAG 2.2 AA) em ${width} px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 900 })
  await page.goto('/app')
  // o que surge ao rolar entra transparente: o axe confere a página como a pessoa vê, depois de tudo aparecer
  await scrollThrough(page)
  // (só os cartões do carrossel fora da tela, na horizontal, esperam a pessoa passar até eles)
  await expect(page.locator('.is-waiting:not(.app-more-card)')).toHaveCount(0)
  await page.waitForTimeout(1_200)
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
  expect(result.violations.map(v => ({ id: v.id, impact: v.impact, targets: v.nodes.map(n => n.target) }))).toEqual([])
})

test('o formulário confere os campos antes de enviar, com as mensagens do kit', async ({ page }) => {
  let posts = 0
  await page.route('**/functions/v1/api/app-waitlist', route => { posts++; return route.fulfill({ json: { community_url: INVITE } }) })
  await page.setViewportSize({ width: 360, height: 760 })
  await page.goto('/app')
  const submit = page.locator('#lista').getByRole('button', { name: 'Quero ser avisado do lançamento' })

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
  const submit = page.locator('#lista').getByRole('button', { name: 'Quero ser avisado do lançamento' })
  await submit.click()
  await expect(page.locator('#lista').getByRole('button', { name: 'Enviando…' })).toBeDisabled()
  await expect(page.getByRole('heading', { name: 'Você está na lista!' })).toBeFocused()
  await expect(page.getByText('Quer acompanhar os testes de perto?')).toBeVisible()
  await expect(page.locator('#grupo')).toContainText('Grupo no WhatsApp liberado')
  await expect(page.getByRole('link', { name: 'Entrar no grupo do WhatsApp' })).toHaveAttribute('href', INVITE)
  // Embaixo, o convite para o par: o WhatsApp abre com a mensagem pronta e o link do grupo; a pessoa escolhe o contato.
  const share = page.getByRole('link', { name: 'Mandar o convite para o seu par pelo WhatsApp (abre em nova aba)' })
  await expect(share).toHaveAttribute('target', '_blank')
  const shareUrl = new URL((await share.getAttribute('href'))!)
  expect(shareUrl.origin + shareUrl.pathname).toBe('https://wa.me/')
  expect(shareUrl.searchParams.get('text')).toBe(`Entra comigo no grupo da KeyToTwo no WhatsApp para acompanhar os testes do app: ${INVITE}`)
  // Logo embaixo do botão do grupo e com a mesma largura (medidas do layout, sem a animação de entrada).
  const [group, invite] = await page.locator('.app-group-actions > a').evaluateAll(links => links.map(link => {
    const element = link as HTMLElement
    return { top: element.offsetTop, bottom: element.offsetTop + element.offsetHeight, width: element.offsetWidth }
  }))
  expect(invite.top).toBeGreaterThan(group.bottom)
  expect(invite.width).toBe(group.width)
  await expect(page.locator('.app-waitlist-form')).toHaveCount(0)
  expect(bodies).toHaveLength(1)
  expect(bodies[0]).toMatchObject({
    name: 'Ana', email: 'ana@example.com', consent: true, kito: '',
    origin: { utm_source: 'instagram', utm_medium: 'bio', utm_campaign: 'lista' },
  })
  // Só nome, e-mail e o aceite (responsável, 2026-12-01): o formulário não pergunta o celular nem o tempo juntos.
  expect(Object.keys(bodies[0]).sort()).toEqual(['consent', 'email', 'kito', 'name', 'origin'])
  expect(await page.getByRole('radio').count()).toBe(0)
  await noHorizontalScroll(page)
  if (capture) {
    await page.locator('#lista').screenshot({ path: `${shots}/confete-360.png` })
    await page.waitForTimeout(1_500)
    await page.locator('#lista').screenshot({ path: `${shots}/confirmacao-360.png` })
  }
})

test('envio que falha mostra o aviso do kit e deixa tentar de novo; sem o convite, só a confirmação', async ({ page }) => {
  test.skip(!withApi(), 'Precisa do build com a api (stage=test)')
  let fail = true
  await page.route('**/functions/v1/api/app-waitlist', route => fail
    ? route.fulfill({ status: 500, json: { error: { code: 'INTERNAL_ERROR', message: 'x' } } })
    : route.fulfill({ json: { community_url: null } }))
  await page.goto('/app')
  await fillValid(page)
  const submit = page.locator('#lista').getByRole('button', { name: 'Quero ser avisado do lançamento' })
  await submit.click()
  await expect(page.getByRole('alert').filter({ hasText: 'Não deu para entrar na lista agora. Tente de novo em instantes.' })).toBeVisible()
  await expect(submit).toBeEnabled()
  if (capture) await page.locator('#lista').screenshot({ path: `${shots}/erro-envio-1440.png` })
  fail = false
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Você está na lista!' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Entrar no grupo do WhatsApp' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: /Mandar o convite/ })).toHaveCount(0)
})

test('a privacidade explica a lista de espera', async ({ page }) => {
  await page.goto('/privacidade#lista-de-espera')
  await expect(page.getByRole('heading', { level: 2, name: 'Lista de espera do app' })).toBeVisible()
  await expect(page.getByText(/Não pedimos o e-mail nem outro dado do seu par/)).toBeVisible()
})
