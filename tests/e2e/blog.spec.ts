import { existsSync, readFileSync } from 'node:fs'
import { expect, test } from './fixtures/test'
import AxeBuilder from '@axe-core/playwright'

const slug = 'exemplo-como-publicar'
const exampleExists = existsSync(`build/client/blog/${slug}/index.html`)
const live = readFileSync('build/client/robots.txt', 'utf8').includes('Sitemap:')

for (const width of [320, 390, 768, 1280]) {
  for (const route of ['/blog', `/blog/${slug}`]) {
    test(`${route}: renderiza, axe AA e sem rolagem lateral em ${width}px`, async ({ page }, testInfo) => {
      test.skip(route !== '/blog' && !exampleExists, 'O rascunho não é publicado em live')
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const errors: string[] = []
      page.on('pageerror', error => errors.push(error.message))
      const response = await page.goto(route)
      expect(response?.status()).toBe(200)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator('main h1')).toHaveCount(1)
      await expect(page.locator('main h1')).toBeVisible()
      if (route !== '/blog') {
        await expect(page.locator('.blog-draft')).toHaveText('Rascunho')
        await expect(page.locator('.blog-author')).toHaveText('Por Equipe KeyToTwo · @keytotwo')
        await expect(page.locator('.blog-author').getByRole('link', { name: '@keytotwo no Instagram (abre em nova aba)' })).toHaveAttribute('href', 'https://www.instagram.com/keytotwo/')
        await expect(page.locator('.blog-prose h2')).toHaveCount(3)
        await expect(page.locator('.blog-prose blockquote')).toBeVisible()
        await expect(page.locator('.blog-package a')).toHaveAttribute('href', '/loja')
      }
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
      expect(result.violations).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(errors).toEqual([])
      await page.screenshot({ path: testInfo.outputPath(`blog-${route === '/blog' ? 'list' : 'post'}-${width}.png`), fullPage: true })
      // Exercise text scaling, including long code tokens and nested lists.
      await page.evaluate(() => { document.documentElement.style.fontSize = '200%' })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    })
  }
}

// Sem o compartilhar do sistema (o Chrome do Windows tem; o do Linux, não): o teste vale igual nos dois.
const withoutNativeShare = () => { delete (Navigator.prototype as { share?: unknown }).share }

test('lista: atalho de compartilhar em cada post, com o link do próprio post', async ({ page, context }) => {
  test.skip(!exampleExists, 'Rascunho excluído do live')
  await page.addInitScript(withoutNativeShare)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/blog')
  const share = page.getByRole('group', { name: 'Compartilhar Como publicar pelo painel do blog' })
  const url = new URL(`/blog/${slug}`, (await page.locator('link[rel="canonical"]').getAttribute('href'))!).href
  await expect(share.getByRole('link', { name: 'WhatsApp (abre em nova aba)' })).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(`Como publicar pelo painel do blog ${url}`)}`)
  await expect(share.getByRole('button', { name: 'Mais opções' })).toHaveCount(0)
  await share.getByRole('button', { name: 'Copiar o link' }).click()
  await expect(share.getByRole('button', { name: 'Link copiado' })).toBeFocused()
  await expect(share.getByRole('status')).toHaveText('Link copiado.')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)
  await expect(page.getByRole('group', { name: /^Compartilhar / })).toHaveCount(await page.locator('.blog-entry').count())
})

test('post: compartilhar no topo, botão flutuante durante a leitura, Leia também e o título do Google', async ({ page, context }) => {
  test.skip(!exampleExists, 'Rascunho excluído do live')
  await page.addInitScript(withoutNativeShare)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto(`/blog/${slug}`)
  const canonical = (await page.locator('link[rel="canonical"]').getAttribute('href'))!
  const share = page.getByRole('group', { name: 'Compartilhar', exact: true })
  await expect(share.getByRole('link', { name: 'WhatsApp (abre em nova aba)' })).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(`Como publicar pelo painel do blog ${canonical}`)}`)
  await share.getByRole('button', { name: 'Copiar o link' }).click()
  await expect(share.getByRole('status')).toHaveText('Link copiado.')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(canonical)

  // No começo o atalho do topo basta; o flutuante só aparece depois que ele sai da tela, e some quando o texto acaba.
  const floating = page.getByRole('button', { name: 'Compartilhar este post' })
  await expect(floating).toBeHidden()
  await page.locator('.blog-prose h2').nth(1).scrollIntoViewIfNeeded()
  await expect(floating).toBeVisible()
  await expect(floating).toHaveAttribute('aria-expanded', 'false')
  // Fundo opaco no hover (que no celular fica preso depois do toque): o texto de trás não aparece através do botão.
  await floating.hover()
  expect(await floating.evaluate(el => getComputedStyle(el).backgroundColor)).not.toMatch(/rgba|\/\s*0?\.\d/)
  await floating.click()
  const panel = page.getByRole('group', { name: 'Opções para compartilhar' })
  await expect(floating).toHaveAttribute('aria-expanded', 'true')
  await expect(panel.getByRole('link', { name: 'WhatsApp (abre em nova aba)' })).toHaveAttribute('href', `https://wa.me/?text=${encodeURIComponent(`Como publicar pelo painel do blog ${canonical}`)}`)
  await panel.getByRole('button', { name: 'Copiar o link' }).click()
  await expect(panel.getByRole('button', { name: 'Link copiado' })).toBeVisible()
  await expect(new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).include('.blog-share-float').analyze().then(r => r.violations)).resolves.toEqual([])
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(floating).toBeFocused()
  await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
  await expect(floating).toBeHidden()
  await page.evaluate(() => scrollTo(0, 0))
  await expect(floating).toBeHidden()
  const related = page.getByRole('region', { name: 'Leia também' })
  await expect(related.getByRole('link')).toHaveText(['Segundo exemplo de post'])
  await related.getByRole('link').click()
  // Os campos do Google do post valem no <title>, na descrição e no compartilhamento; o H1 continua o título.
  await expect(page).toHaveTitle('Título curto do segundo exemplo — KeyToTwo')
  await expect(page.locator('main h1')).toHaveText('Segundo exemplo de post')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', 'Descrição para o Google do segundo exemplo.')
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'Título curto do segundo exemplo — KeyToTwo')
  await expect(page.getByRole('region', { name: 'Leia também' }).getByRole('link')).toHaveText(['Como publicar pelo painel do blog'])
})

test('post: no aparelho com o compartilhar do sistema, o flutuante abre direto o do sistema', async ({ page }) => {
  test.skip(!exampleExists, 'Rascunho excluído do live')
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'share', { configurable: true, value(data: ShareData) { (window as { shared?: ShareData }).shared = data; return Promise.resolve() } })
  })
  await page.setViewportSize({ width: 390, height: 700 })
  await page.goto(`/blog/${slug}`)
  const canonical = (await page.locator('link[rel="canonical"]').getAttribute('href'))!
  await expect(page.getByRole('group', { name: 'Compartilhar', exact: true }).getByRole('button', { name: 'Mais opções' })).toBeVisible()
  await page.locator('.blog-prose h2').nth(1).scrollIntoViewIfNeeded()
  const floating = page.getByRole('button', { name: 'Compartilhar este post' })
  await expect(floating).not.toHaveAttribute('aria-expanded')
  await floating.click()
  await expect(page.getByRole('group', { name: 'Opções para compartilhar' })).toHaveCount(0)
  expect(await page.evaluate(() => (window as { shared?: ShareData }).shared)).toEqual({ title: 'Como publicar pelo painel do blog', url: canonical })
})

test('navega da lista ao post e volta com metadados próprios e foco visível', async ({ page }) => {
  test.skip(!exampleExists, 'Rascunho excluído do live')
  await page.goto('/blog')
  const link = page.getByRole('link', { name: 'Como publicar pelo painel do blog', exact: true })
  await link.focus()
  expect(await link.evaluate(el => getComputedStyle(el).outlineStyle)).not.toBe('none')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(new RegExp(`/blog/${slug}$`))
  await expect(page).toHaveTitle('Como publicar pelo painel do blog — KeyToTwo')
  await expect(page.locator('meta[name="description"]')).toHaveCount(1)
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/blog/${slug}$`))
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow')
  const [json, trail] = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}')['@graph']
  expect(json['@type']).toBe('BlogPosting')
  expect(json.headline).toBe('Como publicar pelo painel do blog')
  expect(json.datePublished).toBe('2026-10-09')
  expect(json.author).toEqual({ '@type': 'Person', name: 'Equipe KeyToTwo', sameAs: ['https://www.instagram.com/keytotwo/'] })
  expect(trail.itemListElement.map((item: { name: string }) => item.name)).toEqual(['Início', 'Blog', 'Como publicar pelo painel do blog'])
  await page.getByRole('link', { name: 'Voltar ao blog' }).first().click()
  await expect(page).toHaveTitle('Blog sobre vida a dois e passatempos para casais — KeyToTwo')
  // de volta à lista, só a trilha Início › Blog, sem o post
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(1)
  const list = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '{}')['@graph']
  expect(list.map((node: { '@type': string }) => node['@type'])).toEqual(['BreadcrumbList'])
})

test('slug inexistente mostra "Artigo não encontrado" com o link de volta ao blog', async ({ page }) => {
  // Live sem artigos publicados nem registra a rota dinâmica; o catch-all responde.
  test.skip(live && !exampleExists, 'Somente quando a rota dinâmica do blog existe')
  await page.goto('/blog/slug-que-nao-existe')
  await expect(page.getByRole('heading', { name: 'Artigo não encontrado', exact: true })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Voltar ao blog', exact: true })).toHaveAttribute('href', '/blog')
  await page.getByRole('link', { name: 'Voltar ao blog', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Blog', exact: true })).toBeVisible()
})

test('link Blog está no cabeçalho, menu mobile e rodapé', async ({ page }) => {
  await page.goto('/blog')
  await expect(page.getByRole('navigation', { name: 'Navegação principal', exact: true }).getByRole('link', { name: 'Blog', exact: true })).toBeVisible()
  await expect(page.getByRole('contentinfo').getByRole('link', { name: 'Blog', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 800 })
  await page.getByRole('button', { name: 'Abrir menu' }).click()
  await expect(page.getByRole('dialog').getByRole('link', { name: 'Blog', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Abrir menu' })).toBeFocused()
})

test('RSS e sitemap respeitam stage; o CMS antigo saiu de /admin', async ({ request }) => {
  const rss = await request.get('/blog/rss.xml')
  expect(rss.ok()).toBe(true)
  expect(rss.headers()['content-type']).toMatch(/xml/)
  expect(await rss.text()).toContain('<rss version="2.0"')
  const sitemap = readFileSync('build/client/sitemap.xml', 'utf8')
  expect(sitemap).not.toContain('/admin')
  if (live) {
    expect(await rss.text()).not.toContain(slug)
    expect(sitemap).not.toContain(slug)
    expect(exampleExists).toBe(false)
    expect(existsSync(`build/client/blog/${slug}.data`)).toBe(false)
  } else {
    expect(await rss.text()).toContain(`Rascunho: Como publicar pelo painel`)
    expect(await rss.text()).toContain(slug)
  }
  // O blog é escrito no admin (admin.keytotwo.com.br); o nginx manda /admin para lá (2026-10-23).
  expect(existsSync('build/client/admin')).toBe(false)
  expect(readFileSync('nginx.conf', 'utf8')).toContain('location ~ ^/admin(/.*)?$ { return 302 https://admin.keytotwo.com.br/blog; }')
})

test('live sem artigos mostra estado vazio e mantém CTA útil', async ({ page }) => {
  test.skip(!live || exampleExists, 'Somente para build live sem artigos publicados')
  await page.goto('/blog')
  await expect(page.getByRole('heading', { name: 'Nenhum texto publicado ainda.' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Ver os jogos' })).toHaveAttribute('href', '/loja')
  await expect(page.locator('.blog-draft')).toHaveCount(0)
})
