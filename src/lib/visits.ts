import { apiBase } from './supabase'
import { siteConfig } from './site-config'
import { privateRoutes } from '../content/site'
import { visitDest, visitLabel, visitMaxEvents, visitPath, type CollectEvent, type CollectVisit, type VisitDevice } from '../../supabase/functions/_shared/visit-rules'

// Visitas do site (responsável, 2026-12-04; Política de privacidade › Visitas ao site): medição própria, sem cookie e
// sem nada gravado no navegador. Anota as páginas abertas, os cliques em links e botões, até onde a pessoa rola e o
// formulário da lista de espera, e manda em lotes para a api (POST /collect), que conta pelo banco. O código da aba é
// sorteado ao abrir e só existe na memória dela: as páginas seguintes, sem recarregar, entram na mesma visita.
// Só no domínio real do build live; quem está com a conta de admin aberta e quem manda o sinal de privacidade global
// (GPC) não contam. Fora do live, os e2e ligam com keytotwo:medir-teste = 1 e interceptam o envio.
const TEST_FLAG = 'keytotwo:medir-teste'
// O primeiro lote sai logo (a entrada conta mesmo se a pessoa sair rápido); depois, ao esconder a aba, a cada minuto
// com algo na fila ou quando a fila enche.
const FIRST_DELAY_MS = 4_000
const LATER_DELAY_MS = 60_000
// Nas páginas da conta e do pagamento conta só a página aberta, sem os cliques.
const NO_CLICKS = [...privateRoutes, '/pagamento', '/pedido']

type Queued = Omit<CollectEvent, 'a'> & { at: number }

let started = false
// null: a sessão ainda não foi lida (segura a fila); true: admin (não conta); false: pode mandar.
let blocked: boolean | null = null
let sentOnce = false
let timer: ReturnType<typeof setTimeout> | undefined
let client = ''
let cont = false
let visit: CollectVisit = {}
let page: { path: string; depth: number; sentDepth: number } | null = null
const queue: Queued[] = []

export function visitsEnabled(): boolean {
  if (typeof window === 'undefined' || !apiBase) return false
  if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return false
  if (siteConfig.stage === 'live') return location.hostname === new URL(siteConfig.origin).hostname
  try { return localStorage.getItem(TEST_FLAG) === '1' } catch { return false }
}

function randomKey() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, byte => byte.toString(36).padStart(2, '0')).join('').slice(0, 24)
}

// Celular, tablet ou computador, pelo toque e pelo tamanho da tela (o iPad se diz Mac no navegador).
function deviceOf(): VisitDevice {
  const touch = window.matchMedia('(pointer: coarse)').matches
  if (!touch) return 'desktop'
  return Math.min(screen.width, screen.height) < 600 ? 'mobile' : 'tablet'
}

// Recarregou, voltou pelo histórico, voltou da Stripe ou abriu outra aba do próprio site: continua a visita.
function continues(): boolean {
  const navigation = performance.getEntriesByType?.('navigation')?.[0] as PerformanceNavigationTiming | undefined
  if (navigation?.type === 'reload' || navigation?.type === 'back_forward') return true
  try {
    const from = new URL(document.referrer)
    return from.origin === location.origin || from.hostname === 'checkout.stripe.com'
  } catch { return false }
}

function arrival(): CollectVisit {
  const url = new URL(location.href)
  const read = (name: string) => url.searchParams.get(name)?.slice(0, 100) || undefined
  let referrer: string | undefined
  try {
    const from = new URL(document.referrer)
    if (from.origin !== location.origin && from.protocol.startsWith('http')) referrer = from.hostname
  } catch { /* sem referrer */ }
  return { r: referrer, utm_source: read('utm_source'), utm_medium: read('utm_medium'), utm_campaign: read('utm_campaign'), partner: read('p'), device: deviceOf() }
}

export function startVisits() {
  if (started || !visitsEnabled()) return
  started = true
  client = randomKey()
  cont = continues()
  visit = arrival()
  document.addEventListener('click', onClick, true)
  window.addEventListener('scroll', onScroll, { passive: true })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave() })
  window.addEventListener('pagehide', leave)
}

// A sessão foi lida: admin não conta (a fila some); os outros liberam o envio.
export function setVisitsBlocked(value: boolean) {
  if (!started || blocked === value) return
  blocked = value
  if (value) {
    queue.length = 0
    clearTimeout(timer)
    timer = undefined
  } else if (queue.length) schedule()
}

// Uma página aberta (o caminho mudou): fecha a rolagem da anterior e anota a nova.
export function measurePage(pathname: string) {
  const path = visitPath(pathname)
  if (!started || !path || page?.path === path) return
  closeDepth()
  page = { path, depth: 0, sentDepth: 0 }
  push({ t: 'pageview', p: path })
  // Página que cabe na tela já foi vista inteira, sem rolar.
  setTimeout(measureDepth, 1_500)
}

// O formulário da lista de espera: começou a preencher e entrou na lista (este sai na hora).
export function measure(type: 'waitlist_start' | 'waitlist_join') {
  if (!started || !page) return
  push({ t: type, p: page.path })
  if (type === 'waitlist_join') flush()
}

function push(event: Omit<Queued, 'at'>) {
  if (blocked === true) return
  queue.push({ ...event, at: Date.now() } as Queued)
  if (queue.length >= visitMaxEvents) flush()
  else schedule()
}

function schedule() {
  if (timer || blocked !== false) return
  timer = setTimeout(() => { timer = undefined; flush() }, sentOnce ? LATER_DELAY_MS : FIRST_DELAY_MS)
}

function flush() {
  clearTimeout(timer)
  timer = undefined
  if (blocked !== false) return
  while (queue.length) {
    const now = Date.now()
    const events = queue.splice(0, visitMaxEvents).map(({ at, ...event }) => ({ ...event, a: now - at }))
    send(JSON.stringify({ s: client, c: cont, v: visit, e: events }))
    sentOnce = true
  }
}

// Texto simples, sem cabeçalho: o navegador não pergunta antes (preflight) e o envio sobrevive ao fechar a aba.
function send(body: string) {
  const url = `${apiBase}/collect`
  try {
    void fetch(url, { method: 'POST', body, keepalive: true, credentials: 'omit' }).catch(() => {})
  } catch {
    try { navigator.sendBeacon?.(url, body) } catch { /* fica sem este lote */ }
  }
}

function leave() {
  closeDepth()
  flush()
}

let scrollFrame = 0
function onScroll() {
  if (scrollFrame) return
  scrollFrame = requestAnimationFrame(() => { scrollFrame = 0; measureDepth() })
}

function measureDepth() {
  if (!page) return
  const height = document.documentElement.scrollHeight
  const ratio = height > 0 ? (window.scrollY + window.innerHeight) / height : 1
  const depth = ratio >= 0.98 ? 100 : ratio >= 0.75 ? 75 : ratio >= 0.5 ? 50 : ratio >= 0.25 ? 25 : 0
  if (depth > page.depth) page.depth = depth
}

function closeDepth() {
  if (!page || page.depth <= page.sentDepth) return
  page.sentDepth = page.depth
  push({ t: 'scroll', p: page.path, x: String(page.depth) })
}

// Cliques em links, botões e perguntas que abrem (summary). O rótulo é o data-medir, o aria-label ou o texto; o
// destino de um link é o caminho no site ou só o domínio de fora (nunca o endereço inteiro, que pode ter um convite).
function onClick(event: MouseEvent) {
  if (!page || NO_CLICKS.some(route => page!.path === route || page!.path.startsWith(`${route}/`))) return
  const target = event.target instanceof Element ? event.target.closest('[data-medir], a[href], button, summary') : null
  if (!target) return
  const label = visitLabel(target.getAttribute('data-medir') || target.getAttribute('aria-label') || target.textContent || '')
  let dest: string | null = null
  if (target instanceof HTMLAnchorElement) {
    try {
      const url = new URL(target.href, location.href)
      dest = visitDest(url.origin === location.origin ? `${url.pathname}${url.hash}` : url.protocol.startsWith('http') ? url.hostname : '')
    } catch { /* link estranho: fica só o rótulo */ }
  }
  if (!label && !dest) return
  push({ t: 'click', p: page.path, ...(label ? { x: label } : {}), ...(dest ? { d: dest } : {}) })
}
