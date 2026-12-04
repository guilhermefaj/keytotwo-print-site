import { useEffect, useState, type ReactNode } from 'react'
import { isRouteErrorResponse, Link, Links, Outlet, Scripts, ScrollRestoration, useLocation, useMatches, useRouteError } from 'react-router'
import { SiteHeader } from './components/layout/SiteHeader'
import { PromoBar } from './components/layout/PromoBar'
import { SiteFooter } from './components/layout/SiteFooter'
import { pageJsonLd, pageSeo, serializeJsonLd, shareImage, shareImageSize } from './lib/seo'
import { siteConfig } from './lib/site-config'
import type { BlogPostSummary } from './lib/blog'
import { readBlogPosts } from './lib/blog.server'
import { buildSiteConfig } from './lib/site-build.server'
import { AuthProvider } from './components/auth/AuthProvider'
import { CookieNotice } from './components/layout/CookieNotice'
import { ShopProvider } from './components/account/ShopProvider'
import { isAdmin, useAuth } from './lib/auth-context'
import { api, ApiError } from './lib/api'
import { captureReferral } from './lib/referral'
import { measurePage, setVisitsBlocked, startVisits } from './lib/visits'
import { authConfigured } from './lib/supabase'
import NotFound from './routes/not-found'
import { AppAuthShell } from './components/app/AppAuthShell'
import { appSupabase } from './content/app-auth'
// Fase 4 (desempenho): o título da hero é o LCP e espera a Bricolage; o preload a busca junto com o CSS.
// As URLs são os mesmos arquivos (com hash) que o CSS do @fontsource referencia.
import bricolage700 from '@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-700-normal.woff2?url'
import dmSans400 from '@fontsource/dm-sans/files/dm-sans-latin-400-normal.woff2?url'

const supabaseOrigin = (() => { try { return new URL(import.meta.env.VITE_SUPABASE_URL).origin } catch { return '' } })()
// Páginas de conta do app (2026-11-18): moldura própria, sem nada da loja (components/app/AppAuthShell.tsx).
const isAppAuthPath = (pathname: string) => /^\/auth\/(callback|recover)\/?$/.test(pathname)
// Um só CSS para o site inteiro (app.css), com `precedence` para vir antes dos scripts no <head>.
import appCss from './app.css?url'

// eslint-disable-next-line react-refresh/only-export-components -- React Router removes this prerender-only loader from the client.
export async function loader() {
  return { hasBlogPosts: (await readBlogPosts({ stage: buildSiteConfig().stage })).length > 0 }
}

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const post = (useMatches().find(match => match.id === 'routes/blog.post')?.loaderData as { post?: BlogPostSummary } | undefined)?.post
  const seo = pageSeo(pathname, post)
  const image = shareImage(pathname)
  const jsonLd = pageJsonLd(pathname, post)
  // Imagem do post ao compartilhar: a versão 1200×630 do build, ou a capa.
  const postImage = post?.shareImage ?? post?.cover
  return (
    <html lang="pt-BR">
      <head>
        <meta charSet="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{seo.title}</title>
        <meta name="description" content={seo.description} />
        <link rel="canonical" href={seo.canonical} />
        <meta name="robots" content={seo.robots} />
        {(pathname === '/email/preferencias' || isAppAuthPath(pathname)) && <meta name="referrer" content="no-referrer" />}
        <meta property="og:title" content={seo.title} />
        <meta property="og:description" content={seo.description} />
        <meta property="og:url" content={seo.canonical} />
        <meta property="og:type" content={post ? 'article' : 'website'} />
        {post?.shareImage ? <><meta property="og:image" content={new URL(post.shareImage, siteConfig.origin).href} /><meta property="og:image:width" content={String(shareImageSize.width)} /><meta property="og:image:height" content={String(shareImageSize.height)} /><meta property="og:image:alt" content={post.coverAlt} /></>
          : post?.cover ? <><meta property="og:image" content={new URL(post.cover, siteConfig.origin).href} /><meta property="og:image:alt" content={post.coverAlt} /></>
          : <><meta property="og:image" content={image.url} /><meta property="og:image:width" content={String(shareImageSize.width)} /><meta property="og:image:height" content={String(shareImageSize.height)} /><meta property="og:image:alt" content={image.alt} /></>}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={seo.title} />
        <meta name="twitter:description" content={seo.description} />
        <meta name="twitter:image" content={postImage ? new URL(postImage, siteConfig.origin).href : image.url} />
        {jsonLd && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(jsonLd) }} />}
        {post && <meta property="article:published_time" content={post.date} />}
        {pathname.startsWith('/blog') && <link rel="alternate" type="application/rss+xml" title="Blog KeyToTwo" href="/blog/rss.xml" />}
        <meta property="og:locale" content="pt_BR" />
        <meta property="og:site_name" content="KeyToTwo" />
        <meta name="theme-color" content="#ECFAF7" />
        <link rel="stylesheet" href={appCss} precedence="default" />
        {/* A sessão e o catálogo vêm do Supabase em toda página: a conexão já começa aberta. */}
        {supabaseOrigin && !isAppAuthPath(pathname) && <link rel="preconnect" href={supabaseOrigin} crossOrigin="anonymous" />}
        {/^\/auth\/recover\/?$/.test(pathname) && <link rel="preconnect" href={appSupabase.url} crossOrigin="anonymous" />}
        <link rel="preload" href={bricolage700} as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href={dmSans400} as="font" type="font/woff2" crossOrigin="anonymous" />
        <Links />
        {/* Kito em pixel art, gerado por scripts/prepare-favicon.mjs. */}
        <link rel="icon" href="/favicon.ico" sizes="16x16 32x32 48x48" />
        <link rel="icon" href="/media/icons/kito-192.png" type="image/png" sizes="192x192" />
        <link rel="apple-touch-icon" href="/media/icons/apple-touch-icon.png" />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  )
}

// O JS só começa depois da primeira pintura (scripts/html-priorities.mjs). Este marcador diz que a página já
// responde: hidratada e com a sessão lida. Os e2e esperam por ele (tests/e2e/fixtures/test.ts).
// Quem chega pelo link de um parceiro ou de uma campanha (lib/referral.ts): guarda no navegador e conta a visita.
function ReferralCapture() {
  const { search } = useLocation()
  useEffect(() => {
    if (!authConfigured || !search) return
    void captureReferral(new URL(window.location.href), partner => api<{ name: string; code: string | null; percent_off: number | null; token: string }>('/referral/visit', { method: 'POST', body: { partner }, public: true })
      .catch(error => { if (error instanceof ApiError && error.code === 'NOT_FOUND') return null; throw error }))
  }, [search])
  return null
}

// Visitas do site (2026-12-04, lib/visits.ts): cada página aberta; a conta de admin não conta.
function VisitTracker() {
  const { pathname } = useLocation()
  const { session, ready } = useAuth()
  useEffect(() => { startVisits() }, [])
  useEffect(() => { measurePage(pathname) }, [pathname])
  useEffect(() => { if (ready) setVisitsBlocked(isAdmin(session)) }, [ready, session])
  return null
}

function InteractiveMarker() {
  const { ready } = useAuth()
  useEffect(() => { if (ready) document.documentElement.dataset.interactive = 'true' }, [ready])
  return null
}

// A moldura de toda página: cabeçalho, avisos e rodapé em volta do conteúdo (que recebe se o menu está aberto).
function Shell({ children }: { children: (menuOpen: boolean) => ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false)
  return <AuthProvider><ShopProvider><InteractiveMarker /><ReferralCapture /><VisitTracker />
    <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
    {siteConfig.stage === 'test' && <aside aria-label="Aviso de ambiente"><p className="stage-banner">Ambiente de teste — sem cobranças reais.</p></aside>}
    <CookieNotice />
    <PromoBar />
    <SiteHeader onMenuOpenChange={setMenuOpen} />
    {children(menuOpen)}
    <SiteFooter />
  </ShopProvider></AuthProvider>
}

export default function Root() {
  const { pathname } = useLocation()
  if (isAppAuthPath(pathname)) return <AppAuthShell><Outlet /></AppAuthShell>
  return <Shell>{menuOpen => <Outlet context={{ menuOpen }} />}</Shell>
}

// Temporary shared I0 shell. Individual journeys/content arrive in later increments.
// Apresentação (DESIGN.md › Estados): título com token, sem rótulo; no erro, Kito em pose neutra,
// mensagem anunciada e "Tentar novamente" como botão secundário ao lado do caminho de volta.
export function PendingPage({ title, children, error = false, retry = false }: { title: string; children: ReactNode; error?: boolean; retry?: boolean }) {
  return (
    <main id="conteudo" tabIndex={-1} className="pending-page">
      {error && <span className="kito-dizzy" aria-hidden="true" />}
      <h1>{title}</h1>
      <p role={error ? 'alert' : undefined}>{children}</p>
      <div className="form-actions"><Link to="/" className="button button-primary">Voltar ao início</Link>{retry && <button type="button" className="button button-secondary" onClick={() => window.location.reload()}>Tentar novamente</button>}</div>
    </main>
  )
}

// Enquanto a rota do endereço não carregou. Na prática, só num endereço que não existe: o nginx entrega a página 404
// pronta (error_page), mas a rota que o navegador acha ali (o coringa, um produto ou post que não existe) ainda não
// está carregada. Hidratar a tela de carregamento por cima daquele HTML divergia (erro #418 do React, 2026-10-25); por
// isso, se o HTML é a 404, desenha a mesma página até a rota assumir. O documento ainda não foi tocado pelo React aqui.
export function HydrateFallback() {
  if (typeof document !== 'undefined' && document.querySelector('main.not-found-page')) return <Shell>{() => <NotFound />}</Shell>
  return <PendingPage title="Carregando">Embaralhando as cartas…</PendingPage>
}

export function ErrorBoundary() {
  const error = useRouteError()
  const notFound = isRouteErrorResponse(error) && error.status === 404
  return <PendingPage title={notFound ? 'Página não encontrada' : 'Não foi possível abrir esta página'} error retry={!notFound}>
    {notFound ? 'O Kito procurou por todo canto e não achou nada neste endereço.' : 'Tente voltar ao início e abrir a página novamente.'}
  </PendingPage>
}
