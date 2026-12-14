import { otherPages, publicPages } from '../content/site.ts'
import { productPages, type Product } from '../content/products.ts'
import { supportEmail } from '../content/help.ts'
import { instagram, tiktok } from '../content/gratuitos.ts'
import { blogPageTitle, instagramProfile, type BlogPostSummary } from './blog.ts'
import { company } from '../content/legal.ts'
import { catalogEntry } from '../content/catalog.ts'
import { faq } from '../content/faq.ts'
import { appFaq } from '../content/app-waitlist.ts'
import { siteConfig } from './site-config.ts'

// Página indexável: a imagem pode aparecer grande na busca e no Discover (Google, meta robots).
const indexable = 'index, follow, max-image-preview:large'

export function pageSeo(pathname: string, post?: BlogPostSummary) {
  const path = pathname.replace(/\/+$/, '') || '/'
  if (post && path === `/blog/${post.slug}`) {
    return {
      // Os campos do Google, quando preenchidos no admin, valem mais que o título e o resumo do post.
      title: blogPageTitle(post.seoTitle || post.title), description: post.seoDescription || post.description,
      canonical: new URL(path, siteConfig.origin).href,
      robots: siteConfig.stage === 'live' && !post.draft ? indexable : 'noindex, nofollow',
    }
  }
  const pages: Record<string, { title: string; description: string }> = { ...publicPages, ...otherPages }
  const page = pages[path] ?? otherPages['/404']
  return {
    ...page,
    canonical: new URL(pages[path] ? path : '/404', siteConfig.origin).href,
    robots: siteConfig.stage === 'live' && Object.hasOwn(publicPages, path) ? indexable : 'noindex, nofollow',
  }
}

// Imagem de compartilhamento (og:image, 1200×630, scripts/prepare-og-images.mjs): a capa do produto na página dele,
// a dos gratuitos em /gratuitos, a do kit do app em /app (og_image.png, já em 1200×630) e a da Coleção nas demais.
export const shareImageSize = { width: 1200, height: 630 }
export function productForPath(pathname: string): Product | undefined {
  const path = pathname.replace(/\/+$/, '')
  return productPages.find(product => path === `/loja/${product.slug}`)
}
export function shareImage(pathname: string) {
  const path = pathname.replace(/\/+$/, '') || '/'
  // O ?v= faz o WhatsApp e as redes buscarem a imagem nova (beta aberto, 2026-12-14), não a guardada da lista de espera.
  if (path === '/app') return { url: new URL('/media/app/og_image.png?v=20261214', siteConfig.origin).href, alt: 'O app que cuida da relação, um dia de cada vez: beta aberto do app KeyToTwo, no iPhone e no Android' }
  const product = productForPath(path)
  const code = product ? product.code.toLowerCase() : path === '/gratuitos' ? 'g001' : 'p001'
  return {
    url: new URL(`/media/og/${code}.jpg`, siteConfig.origin).href,
    alt: product ? `Capa de ${product.title}` : path === '/gratuitos' ? 'Capa de Hora dos Artistas, jogo gratuito da KeyToTwo' : 'Capa da Coleção KeyToTwo: Fundadores',
  }
}

// Quem vende: loja on-line (OnlineStore, no Google), com a razão social e o CNPJ do rodapé e dos Termos e a política de
// reembolso valendo para a loja toda (o link, sem resumir a política em categorias).
const organization = () => ({
  '@type': 'OnlineStore', '@id': `${siteConfig.origin}/#organizacao`, name: 'KeyToTwo', legalName: company.legalName, taxID: company.cnpj,
  url: siteConfig.origin, logo: new URL('/media/brand/keytotwo-wordmark.png', siteConfig.origin).href, email: supportEmail,
  sameAs: [instagram.href, tiktok.href],
  hasMerchantReturnPolicy: { '@type': 'MerchantReturnPolicy', applicableCountry: 'BR', merchantReturnLink: new URL('/reembolsos', siteConfig.origin).href },
})

// Trilha de navegação (BreadcrumbList, 2026-12-03): Início › página, com o nome curto do menu e do rodapé. Toda página
// de publicPages fora a inicial e os produtos tem nome aqui (tests/e2e/public.spec.ts confere).
const crumbNames: Record<string, string> = {
  '/loja': 'Loja', '/gratuitos': 'Gratuitos', '/blog': 'Blog', '/app': 'App', '/ajuda': 'Ajuda',
  '/termos': 'Termos de uso', '/reembolsos': 'Política de reembolso', '/privacidade': 'Política de privacidade', '/excluir-conta': 'Excluir conta do app',
}
const breadcrumb = (trail: ReadonlyArray<readonly [string, string]>) => ({
  '@type': 'BreadcrumbList',
  itemListElement: [['Início', '/'] as const, ...trail].map(([name, path], index) => ({
    '@type': 'ListItem', position: index + 1, name, item: new URL(path, siteConfig.origin).href,
  })),
})

// Perguntas e respostas visíveis na página (as da inicial e as do app), com o mesmo texto. O Google não mostra mais o
// resultado de FAQ na busca (2026-05-07), mas o FAQPage continua válido no schema.org e outros buscadores e assistentes
// o leem.
const faqPage = (items: ReadonlyArray<{ question: string; answer: string }>) => ({
  '@type': 'FAQPage',
  mainEntity: items.map(item => ({ '@type': 'Question', name: item.question, acceptedAnswer: { '@type': 'Answer', text: item.answer } })),
})

const product = (product: Product) => {
  const url = new URL(`/loja/${product.slug}`, siteConfig.origin).href
  const listed = catalogEntry(product.code)?.price
  const price = listed && product.availability === 'sale' ? (listed.unit_amount / 100).toFixed(2) : null
  return {
    '@type': 'Product', name: product.title, description: product.seo.description, sku: product.code, url,
    image: shareImage(`/loja/${product.slug}`).url, brand: { '@type': 'Brand', name: 'KeyToTwo' },
    ...(price ? { offers: { '@type': 'Offer', price, priceCurrency: listed!.currency.toUpperCase(), availability: 'https://schema.org/InStock', url, seller: { '@id': `${siteConfig.origin}/#organizacao` } } } : {}),
  }
}

// O JSON-LD de cada página, num @graph só:
// - inicial: a loja (OnlineStore, com sameAs), o site e as perguntas da seção "Antes de imprimir";
// - produto: o produto com o preço do catálogo no build (o Price da Stripe; fora do catálogo, sem oferta), a trilha
//   Início › Loja › produto e a loja;
// - post do blog: o BlogPosting e a trilha Início › Blog › post;
// - as outras páginas públicas: a trilha, e no /app também as perguntas.
// Páginas fora de publicPages (conta, pagamento, 404) ficam sem.
export function pageJsonLd(pathname: string, post?: BlogPostSummary) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const graph = (nodes: object[]) => ({ '@context': 'https://schema.org', '@graph': nodes })
  if (post && path === `/blog/${post.slug}`) return graph([blogPostingJsonLd(post), breadcrumb([['Blog', '/blog'], [post.title, path]])])
  const item = productForPath(path)
  if (item) return graph([product(item), breadcrumb([['Loja', '/loja'], [item.title, path]]), organization()])
  if (path === '/') {
    return graph([
      organization(),
      { '@type': 'WebSite', '@id': `${siteConfig.origin}/#site`, name: 'KeyToTwo', url: siteConfig.origin, inLanguage: 'pt-BR', publisher: { '@id': `${siteConfig.origin}/#organizacao` } },
      faqPage(faq),
    ])
  }
  if (!Object.hasOwn(publicPages, path) || !crumbNames[path]) return null
  return graph([breadcrumb([[crumbNames[path], path]]), ...(path === '/app' ? [faqPage(appFaq.items)] : [])])
}

// O nó do post, sem @context: entra no @graph de pageJsonLd.
export function blogPostingJsonLd(post: BlogPostSummary) {
  const canonical = new URL(`/blog/${post.slug}`, siteConfig.origin).href
  return {
    '@type': 'BlogPosting',
    headline: post.title, description: post.seoDescription || post.description,
    datePublished: post.date, inLanguage: 'pt-BR',
    url: canonical, mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
    author: post.author
      ? { '@type': 'Person', name: post.author, ...(post.authorInstagram ? { sameAs: [instagramProfile(post.authorInstagram)] } : {}) }
      : { '@type': 'Organization', name: 'KeyToTwo', url: siteConfig.origin },
    publisher: organization(),
    ...(post.cover ? { image: new URL(post.cover, siteConfig.origin).href } : {}),
    ...(post.tags.length ? { keywords: post.tags.join(', ') } : {}),
  }
}

export function serializeJsonLd(value: unknown) {
  return JSON.stringify(value).replaceAll('<', '\\u003c')
}
