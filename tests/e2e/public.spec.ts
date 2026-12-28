import { mkdir, readFile } from 'node:fs/promises'
import { readdirSync } from 'node:fs'
import { expect, test, type Page } from './fixtures/test'
import { publicPages } from '../../src/content/site'
import { faq } from '../../src/content/faq'
import { appFaq } from '../../src/content/app-waitlist'

// Com "reduzir movimento": o vídeo do topo da /app toca sozinho e baixa aos poucos, e a rede nunca ficaria ociosa
// (networkidle). O vídeo é testado em app-waitlist.spec.ts.
test.use({ contextOptions: { reducedMotion: 'reduce' } })

// Checks for the public sales pages, run against the prerendered build (build/client).
// Stage-specific assertions follow the stage the build was made for (robots.txt tells which).
const routes = ['/', '/entrar', '/carrinho', '/pagamento', '/meus-jogos', '/pedidos', '/conta', '/pedido/confirmacao', '/gratuitos', '/email/preferencias', '/auth/callback', '/auth/recover', '/ajuda', '/app', '/termos', '/reembolsos', '/privacidade', '/excluir-conta', '/loja', '/loja/colecao-fundadores', '/loja/rabisque-e-adivinhe', '/404']
const redirectRoutes: string[] = []
const blogRoutes = readdirSync('build/client/blog', { withFileTypes: true }).filter(file => file.isDirectory()).map(file => `/blog/${file.name}`)
routes.push('/blog', ...blogRoutes)
const shopRoutes = readdirSync('build/client/loja', { withFileTypes: true }).filter(file => file.isDirectory()).map(file => `/loja/${file.name}`)
routes.push(...shopRoutes.filter(route => !routes.includes(route)))
const privateRoutes = ['/entrar', '/carrinho', '/pagamento', '/meus-jogos', '/pedidos', '/conta', '/pedido/confirmacao', '/email/preferencias', '/auth/callback', '/auth/recover', '/404']
const protectedRoutes = ['/carrinho', '/pagamento', '/meus-jogos', '/pedidos', '/conta', '/pedido/confirmacao']
const refundNotice = /Você pode desistir em até 7 dias\. Depois disso, só há reembolso nos casos da Política de reembolso e da lei/i

async function builtFile(name: string) {
  return readFile(new URL(`../../build/client/${name}`, import.meta.url), 'utf8')
}
const isLive = async () => /^Sitemap:/m.test(await builtFile('robots.txt'))
const isPreview = async () => !(await isLive()) && !(await builtFile('index.html')).includes('Ambiente de teste')

// Sem a barrinha do cupom: ela é a única promoção do site, pedida pelo responsável (2026-10-23), e tem teste próprio.
async function visibleText(page: Page) {
  return page.evaluate(() => {
    const body = document.body.cloneNode(true) as HTMLElement
    body.querySelector('.promo-bar')?.remove()
    document.body.append(body)
    body.style.cssText = 'position:absolute;left:-99999px;top:0;width:100%'
    const text = body.innerText
    body.remove()
    return text
  })
}

test.describe('links e botões', () => {
  test('todo link interno resolve para uma rota pré-renderizada e para um id existente', async ({ page }) => {
    const known = new Set([...routes, ...redirectRoutes])
    const ids = new Map<string, Set<string>>()
    const links: { from: string; href: string }[] = []

    for (const route of routes) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      ids.set(route, new Set(await page.locator('[id]').evaluateAll(els => els.map(el => el.id))))
      const hrefs = await page.locator('a[href]').evaluateAll(els => els.map(el => el.getAttribute('href') ?? ''))
      for (const href of hrefs) links.push({ from: route, href })
    }

    // The mobile menu is only mounted when open.
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    const sheetHrefs = await page.locator('[role="dialog"] a[href]').evaluateAll(els => els.map(el => el.getAttribute('href') ?? ''))
    for (const href of sheetHrefs) links.push({ from: '/', href })
    expect(sheetHrefs.length, 'menu mobile sem links').toBeGreaterThan(0)

    const problems: string[] = []
    for (const { from, href } of links) {
      if (href === '' || href === '#' || /^javascript:/i.test(href)) { problems.push(`${from}: href inválido "${href}"`); continue }
      if (/^(https?:|mailto:|tel:)/i.test(href)) continue
      if (href === '/blog/rss.xml') continue // Static XML checked by blog.spec.ts.
      // Âncora antiga da oferta: os links que sobram (nav, cabeçalho e rodapé) são do I6, que os troca por /loja.
      if (href === '/#comprar') continue
      const url = new URL(href, `http://x${from}`)
      const target = url.pathname.replace(/\/$/, '') || '/'
      if (!known.has(target)) { problems.push(`${from}: ${href} aponta para rota inexistente`); continue }
      const id = decodeURIComponent(url.hash.slice(1))
      if (id && !ids.get(target)?.has(id)) problems.push(`${from}: ${href} aponta para id inexistente`)
    }
    expect(problems).toEqual([])
  })

  test('botões têm nome acessível e agem', async ({ page }) => {
    for (const route of routes) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const unnamed = await page.locator('button').evaluateAll(els =>
        els.filter(el => !(el.getAttribute('aria-label') || el.textContent?.trim())).map(el => el.outerHTML.slice(0, 80)))
      expect(unnamed, `botões sem nome em ${route}`).toEqual([])
    }
    await page.setViewportSize({ width: 390, height: 800 })
    await page.goto('/')
    await page.getByRole('button', { name: 'Abrir menu' }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
  })
})

test.describe('conteúdo', () => {
  test('nenhum preço, valor em R$, depoimento ou número de clientes', async ({ page }) => {
    const preview = await isPreview()
    for (const route of routes) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const text = await visibleText(page)
      const html = await page.content()
      // I2b: test/live prices can come from the API. Preview still invents none.
      if (preview) {
        expect(text, `R$ em ${route}`).not.toMatch(/R\$|\bBRL\b|\breais\b|US\$|€/i)
        expect(text, `valor monetário em ${route}`).not.toMatch(/\b\d+[.,]\d{2}\b/)
      }
      expect(text, `promoção/parcelamento em ${route}`).not.toMatch(/por apenas|desconto|promo[çc][ãa]o|parcel|\d+\s?x\s?de/i)
      // Na Privacidade, "avaliações" são as da "Conversa difícil" do app, guardadas com os combinados (2026-12-14): só essa frase.
      const reviews = text.replace('as avaliações e os combinados que vocês salvaram', '')
      expect(reviews, `depoimento/avaliação em ${route}`).not.toMatch(/depoimento|avalia[çc][õo]es|estrelas|★|⭐/i)
      expect(text, `número de clientes em ${route}`).not.toMatch(/\d[\d.]*\+?\s*(clientes|casais|compradores|vendas|downloads)/i)
      // Produto com preço só na página do produto (preço aprovado, SEO 2026-10-22); avaliação nunca, sem relatos reais.
      if (!route.startsWith('/loja/')) expect(html, `JSON-LD de produto em ${route}`).not.toMatch(/"@type"\s*:\s*"(Product|Offer)"/)
      expect(html, `JSON-LD de avaliação em ${route}`).not.toMatch(/"@type"\s*:\s*"(Review|AggregateRating)"/)
    }
  })

  test('experiência, um CTA na hero e prova social explicitamente reservada', async ({ page }) => {
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    await expect(page.locator('.hero-copy a')).toHaveText(['Ver os jogos', 'Conheça o nosso app'])
    await expect(page.locator('.hero-copy a').nth(1)).toHaveAttribute('href', '/app')
    await expect(page.locator('.hero-copy mark')).toHaveText('encontro.')
    await expect(page.locator('.hero-benefits')).toHaveCount(0)
    await expect(page.locator('.steps-list li')).toHaveCount(3)
    await expect(page.locator('.faq-item')).toHaveCount(4)
    if (await isPreview() || await isLive()) {
      // Sem relato real autorizado a seção de relatos não renderiza (P0-1).
      await expect(page.locator('.social-section')).toHaveCount(0)
      await expect(page.locator('.social-card')).toHaveCount(0)
    } else {
      const own = page.locator('.social-track > li:not([aria-hidden])')
      await expect(own.locator('.social-card[data-placeholder="true"]')).toHaveCount(8)
      await expect(own.locator('.social-card blockquote')).toHaveCount(8)
    }
    await expect(page.locator('.social-metrics')).toHaveCount(0)
    // Vitrine curta (decisão 9): o pacote e até 3 jogos, sem a oferta antiga nem a folha completa.
    await expect(page.locator('.shop-showcase')).toHaveCount(1)
    await expect(page.locator('.shop-showcase [data-shop-product]')).toHaveCount(1)
    await expect(page.locator('.shop-showcase [data-shop-product]')).toHaveAttribute('data-shop-product', 'P001')
    await expect(page.locator('.shop-showcase .cover-tile')).toHaveCount(5)
    expect(await visibleText(page)).not.toMatch(/PENDENTE/)
    expect((await visibleText(page)).match(/\bP\d{3}\b/g) ?? [], 'códigos de produto além de P001').toEqual([])
  })

  test('condição de reembolso: avisada antes da compra e detalhada na política', async ({ page }) => {
    // Responsável, 2026-10-19: aviso claro no produto, na sacola e no pagamento; a home continua sem a linha.
    // Desde 2026-10-24 fica no fim da descrição, em Entrega e reembolso, e não no card de compra.
    for (const route of ['/loja/colecao-fundadores', '/loja/rabisque-e-adivinhe']) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const delivery = page.getByRole('region', { name: 'Entrega e reembolso' })
      await expect(delivery).toContainText(refundNotice)
      await expect(delivery).toContainText('Dá para baixar de novo quando precisar, sem prazo.')
      await expect(delivery.getByRole('link', { name: 'Política de reembolso' })).toHaveAttribute('href', '/reembolsos')
      await expect(page.locator('.shop-purchase')).not.toContainText(refundNotice)
      await expect(page.locator('.shop-purchase')).not.toContainText('sem prazo')
      const sections = await page.locator('main .product-section > h2').allTextContents()
      expect(sections.indexOf('Entrega e reembolso'), `Entrega e reembolso depois de O que vocês precisam em ${route}`).toBe(sections.indexOf('O que vocês precisam') + 1)
    }
    await page.goto('/reembolsos')
    await page.waitForLoadState('networkidle')
    await expect(page.getByRole('heading', { level: 1, name: 'Política de reembolso' })).toBeVisible()
    for (const id of ['regra', 'excecoes', 'como-pedir', 'contestacoes']) await expect(page.locator(`#${id}`)).toHaveCount(1)
    expect(await visibleText(page)).toMatch(/Arquivo com defeito/)
    expect(await visibleText(page)).toMatch(/Cobrança em duplicidade ou com erro/)
  })

  // The refund condition must not appear on the home; it moved to the terms.
  test('home: sem linha de reembolso', async ({ page }) => {
    await page.goto('/')
    expect(await visibleText(page)).not.toMatch(refundNotice)
  })

  test('carrinho abre sem login (a sacola fica no navegador) e o pagamento exige login', async ({ page }) => {
    await page.goto('/carrinho')
    await expect(page).toHaveURL(/\/carrinho$/)
    await expect(page.getByRole('heading', { name: 'Sacola', exact: true })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/)
    await page.goto('/pagamento')
    await expect(page).toHaveURL(/\/entrar\?next=%2Fpagamento$/)
    await expect(page.getByRole('heading', { name: 'Entrar', exact: true })).toBeVisible()
    // Authenticated checkout content is checked by the D3 suite.
  })
})

test.describe('stage', () => {
  test('preview: sem Adicionar à sacola e sem acesso ao carrinho', async ({ page }) => {
    test.skip(!(await isPreview()), 'build test/live has an authenticated cart')
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 })
      // As páginas de conta do app (/auth/*) não têm menu nem nada da loja: o app-auth.spec.ts confere isso lá.
      for (const route of routes.filter(r => r !== '/carrinho' && !r.startsWith('/auth/'))) {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        if (width === 390) await page.getByRole('button', { name: 'Abrir menu' }).click()
        expect(await page.locator('a[href^="/carrinho"]').count(), `link de carrinho em ${route} @${width}`).toBe(0)
        expect(await page.getByRole('link', { name: /carrinho/i }).count(), `link "carrinho" em ${route} @${width}`).toBe(0)
        expect(await page.getByRole('button', { name: /adicionar|carrinho|comprar/i }).count(), `botão de compra em ${route} @${width}`).toBe(0)
        expect(await visibleText(page), `texto Adicionar à sacola em ${route}`).not.toMatch(/Adicionar à sacola/i)
      }
    }
  })

  test('robots e sitemap coerentes com o stage', async () => {
    const robots = await builtFile('robots.txt')
    const sitemap = await builtFile('sitemap.xml')
    const locs = sitemap.match(/<loc>[^<]+<\/loc>/g) ?? []
    if (!(await isLive())) {
      expect(robots).toMatch(/^User-agent: \*\s+Disallow: \/\s*$/m)
      expect(robots).not.toMatch(/Sitemap:/)
      expect(locs).toEqual([])
    } else {
      expect(locs.length).toBe(Object.keys(publicPages).length + blogRoutes.length)
      for (const route of privateRoutes) expect(sitemap).not.toContain(`${route}</loc>`)
      // Toda página privada cai numa regra do robots (/pedido/ e /email/ valem pelo prefixo).
      const disallowed = [...robots.matchAll(/^Disallow: (\S+)$/gm)].map(match => match[1])
      for (const route of privateRoutes) expect(disallowed.some(rule => route.startsWith(rule)), route).toBe(true)
      // Google e robôs de IA com nome, no mesmo grupo do * (um grupo só: as mesmas regras para todos).
      const agents = robots.split(/\n(?=Allow:)/)[0].match(/^User-agent: (\S+)$/gm)?.map(line => line.slice(12)) ?? []
      expect(agents).toEqual(expect.arrayContaining(['Googlebot', 'Google-Extended', 'GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'Claude-SearchBot', 'PerplexityBot', '*']))
      expect(robots.match(/^User-agent:/gm)?.length).toBe(agents.length)
      expect(robots).not.toMatch(/^Disallow: \/\s*$/m)
    }
  })

  // O HTML que o servidor entrega, sem rodar JS (o que robôs de busca e de IA leem primeiro).
  test('páginas públicas no HTML do build: um h1, imagens com alt em WebP, JSON-LD e index só em live', async () => {
    const live = await isLive()
    for (const route of [...Object.keys(publicPages), ...blogRoutes]) {
      const source = await builtFile(route === '/' ? 'index.html' : `${route.slice(1)}/index.html`)
      expect(source.match(/<h1[\s>]/g)?.length, `h1 em ${route}`).toBe(1)
      for (const tag of source.match(/<img\b[^>]*>/g) ?? []) {
        expect(tag, `alt em ${route}`).toMatch(/\balt="/)
        expect(tag.match(/\bsrc="([^"]*)"/)?.[1], `formato da imagem em ${route}`).toMatch(/\.(webp|svg)(\?|$)/)
      }
      const robotsMeta = source.match(/<meta name="robots" content="([^"]*)"/)?.[1]
      if (live && !route.startsWith('/blog/')) expect(robotsMeta, `robots em ${route}`).toBe('index, follow, max-image-preview:large')
      const canonical = source.match(/<link rel="canonical" href="([^"]*)"/)?.[1]
      const blocks = [...source.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(match => JSON.parse(match[1]))
      expect(blocks, `um JSON-LD em ${route}`).toHaveLength(1)
      type Question = { name: string; acceptedAnswer: { text: string } }
      type Node = { '@type': string; sameAs?: string[]; mainEntity?: Question[]; itemListElement?: Array<{ item: string }> }
      const nodes = blocks[0]['@graph'] as Node[]
      const types = nodes.map(node => node['@type'])
      if (route === '/') {
        expect(types).toEqual(['OnlineStore', 'WebSite', 'FAQPage'])
        expect(nodes[0].sameAs!.join(' ')).toMatch(/instagram\.com.*tiktok\.com/)
        // as mesmas perguntas e respostas da seção "Antes de imprimir", visível na página
        expect(nodes[2].mainEntity!.map(question => [question.name, question.acceptedAnswer.text])).toEqual(faq.map(item => [item.question, item.answer]))
        continue
      }
      const trail = nodes.find(node => node['@type'] === 'BreadcrumbList')
      expect(trail, `BreadcrumbList em ${route}`).toBeTruthy()
      expect(trail!.itemListElement![0].item, `trilha começa no Início em ${route}`).toBe(new URL('/', canonical).href)
      expect(trail!.itemListElement!.at(-1)!.item, `trilha termina na própria página em ${route}`).toBe(canonical)
      if (route.startsWith('/loja/')) expect(types).toEqual(['Product', 'BreadcrumbList', 'OnlineStore'])
      if (route.startsWith('/blog/')) expect(types).toEqual(['BlogPosting', 'BreadcrumbList'])
      if (route === '/app') expect(nodes.find(node => node['@type'] === 'FAQPage')!.mainEntity!.map(question => question.name)).toEqual(appFaq.items.map(item => item.question))
    }
  })

  test('rotas privadas têm noindex', async ({ page }) => {
    for (const route of privateRoutes) {
      await page.goto(route)
      await expect(page.locator('meta[name="robots"]'), route).toHaveAttribute('content', /noindex/)
    }
  })

  test('title, description e canonical por rota', async ({ page }) => {
    const titles = new Map<string, string>()
    for (const route of routes) {
      await page.goto(route)
      await page.waitForLoadState('networkidle')
      const title = await page.title()
      expect(title, `title de ${route}`).not.toBe('')
      expect(await page.locator('meta[name="description"]').getAttribute('content'), `description de ${route}`).toBeTruthy()
      expect(await page.locator('link[rel="canonical"]').getAttribute('href'), `canonical de ${route}`).toBeTruthy()
      if (!protectedRoutes.includes(route)) {
        expect(titles.get(title), `title repetido em ${route} e ${titles.get(title)}`).toBeUndefined()
        titles.set(title, route)
      }
    }
  })
})

test.describe('rolagem horizontal', () => {
  for (const width of [320, 390, 1440]) {
    test(`sem rolagem horizontal em ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 })
      for (const route of routes) {
        await page.goto(route)
        await page.waitForLoadState('networkidle')
        const { scrollWidth, clientWidth } = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          clientWidth: document.documentElement.clientWidth,
        }))
        expect(scrollWidth, `${route} @${width}: scrollWidth ${scrollWidth} > ${clientWidth}`).toBeLessThanOrEqual(clientWidth)
      }
    })
  }
})

test('home: matriz responsiva, texto 200%, cena preservada e capturas', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const captureDir = process.env.REDESIGN_QA_DIR
  if (captureDir) await mkdir(captureDir, { recursive: true })
  for (const [width, height] of [[320, 800], [390, 844], [768, 1024], [1280, 720], [1440, 900]]) {
    await page.setViewportSize({ width, height })
    await page.goto('/')
    await page.evaluate(() => document.fonts.ready)
    const scene = page.locator('.hero-scene-region')
    await expect(scene).toHaveAttribute('data-running', 'false')
    expect(await page.locator('.kito-sprite').evaluate(el => getComputedStyle(el).backgroundImage)).toContain('kito-pixel-pose.webp')
    for (const zoom of [100, 200]) {
      if (zoom === 200) await page.evaluate(() => {
        // O logotipo em texto (2026-10-24) tem tamanho fixo, como tinha a imagem do logo: fica fora da ampliação.
        const sizes = [...document.querySelectorAll<HTMLElement>('body *')].filter(el => !el.closest('.wordmark')).map(el => [el, parseFloat(getComputedStyle(el).fontSize)] as const)
        for (const [el, size] of sizes) el.style.fontSize = `${size * 2}px`
      })
      const overflow = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('body *')].filter(el => {
        // Texto só para leitor de tela (sr-only) fica recortado em 1 px de propósito, como o "De … por" do preço riscado.
        if (!el.checkVisibility() || el.closest('[aria-hidden="true"]') || el.classList.contains('skip-link') || el.classList.contains('sr-only')) return false
        const rect = el.getBoundingClientRect()
        // Cards outside a scroll-snap viewport (carousels, testimonial row) are intentional; text must still fit each card.
        // Folha de recortar: a carta inclinada passa alguns px da coluna de propósito; o texto é conferido na própria carta.
        if (el.matches('.steps-list > li')) return rect.left < -1 || rect.right > innerWidth + 1
        // Capa de arte: a imagem vem aproximada de propósito (scale) e a capa a recorta; vale o retângulo da capa.
        const cover = el.closest('.game-cover-art')
        if (cover) {
          const box = cover.getBoundingClientRect()
          return !el.closest('.snap-track, .social-marquee') && (box.left < -1 || box.right > innerWidth + 1)
        }
        const track = el.closest('.snap-track, .social-marquee')
        if (track && getComputedStyle(track).overflowX === 'auto') {
          return el === track ? rect.left < -1 || rect.right > innerWidth + 1 : el.scrollWidth > el.clientWidth + 2
        }
        return rect.left < -1 || rect.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 2
      }).map(el => ({ tag: el.tagName, class: el.className, width: el.clientWidth, scroll: el.scrollWidth })))
      expect(overflow, `home ${width}px, text ${zoom}%`).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      const copy = await page.locator('.hero-copy').boundingBox()
      const stage = await page.locator('.hero-scene').boundingBox()
      expect(copy!.y + copy!.height).toBeLessThan(stage!.y)
      if (captureDir && zoom === 100 && [390, 1440].includes(width)) {
        await page.screenshot({ path: `${captureDir}/home-${width}.png`, fullPage: true })
        await page.screenshot({ path: `${captureDir}/hero-${width}.png` })
      }
    }
  }
})

test('favicon do Kito: os ícones declarados no head existem e são imagens', async ({ page, request }) => {
  await page.goto('/')
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll(links => links.map(link => link.getAttribute('href') ?? ''))
  expect(icons).toEqual(['/favicon.ico', '/media/icons/kito-192.png', '/media/icons/apple-touch-icon.png'])
  // Pela assinatura dos bytes: o sirv dos testes não manda Content-Type para .ico (o nginx manda image/x-icon).
  const signatures: Record<string, string> = { '.ico': '00000100', '.png': '89504e47' }
  for (const href of icons) {
    const response = await request.get(href)
    expect(response.status(), href).toBe(200)
    const body = await response.body()
    expect(body.subarray(0, 4).toString('hex'), href).toBe(signatures[href.slice(href.lastIndexOf('.'))])
  }
})
