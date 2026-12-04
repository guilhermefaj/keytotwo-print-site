// Visitas do site (2026-12-04, Política de privacidade › Visitas ao site): o que o site manda no POST /collect e o que a
// api aceita. O site usa as mesmas regras (src/lib/visits.ts). Sem dado pessoal e sem nada gravado no navegador: o
// código da aba (sorteado ao abrir, só na memória), o caminho da página sem a consulta, o rótulo e o destino dos
// cliques (num link de fora, só o domínio), a rolagem e o formulário da lista de espera; na visita, o domínio de quem
// mandou, as marcas de campanha, o apelido do parceiro e o tipo de aparelho.

export const visitEventTypes = ['pageview', 'click', 'scroll', 'waitlist_start', 'waitlist_join'] as const
export type VisitEventType = (typeof visitEventTypes)[number]
export const visitDepths = [0, 25, 50, 75, 100] as const
export const visitDevices = ['mobile', 'tablet', 'desktop'] as const
export type VisitDevice = (typeof visitDevices)[number]
// Um lote tem até 30 eventos; o site manda antes de encher.
export const visitMaxEvents = 30
// "a": há quantos milissegundos o evento aconteceu (até 30 minutos).
const MAX_AGE_MS = 30 * 60 * 1000

// t: tipo; p: caminho; a: idade em ms; x: rótulo do clique ou a rolagem (0, 25, 50, 75, 100); d: destino do link.
export type CollectEvent = { t: VisitEventType; p: string; a: number; x?: string; d?: string }
// s: o código da aba; c: continua a visita (recarregou, voltou da Stripe, abriu outra aba do site); v: de onde veio e o
// aparelho (vai em todo lote; a api só usa no primeiro); e: os eventos, na ordem.
export type CollectVisit = { r?: string; utm_source?: string; utm_medium?: string; utm_campaign?: string; partner?: string; device?: VisitDevice }
export type CollectBody = { s: string; c?: boolean; v?: CollectVisit; e: CollectEvent[] }

export type CollectRead = {
  client: string
  cont: boolean
  visit: { referrer: string | null; utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; partner: string | null; device: VisitDevice }
  events: CollectEvent[]
}

const CLIENT = /^[A-Za-z0-9_-]{16,40}$/
const HOST = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/
const PARTNER = /^[a-z0-9]+(-[a-z0-9]+)*$/
const CONTROL = /\p{Cc}/u

// O caminho da página: começa com /, sem a consulta nem o fragmento, sem a barra do fim (o site redireciona), até 200.
export function visitPath(value: unknown): string | null {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return null
  const path = value.split(/[?#]/)[0].replace(/\/+$/, '') || '/'
  return path.length <= 200 && !/\s/.test(path) && !CONTROL.test(path) ? path : null
}

// O rótulo de um clique: o texto do botão ou do link, uma linha só, até 80. Com @ não entra (pode ser um e-mail).
export function visitLabel(value: unknown): string | null {
  if (typeof value !== 'string') return null
  const label = value.replace(/\s+/g, ' ').trim()
  if (!label || label.includes('@') || CONTROL.test(label)) return null
  return label.length > 80 ? `${label.slice(0, 79)}…` : label
}

// O destino de um link: no site, o caminho com o fragmento (/app#lista); fora dele, só o domínio.
export function visitDest(value: unknown): string | null {
  if (typeof value !== 'string' || !value) return null
  if (value.startsWith('/')) {
    const [rawPath, hash] = value.split('#')
    const path = visitPath(rawPath)
    if (!path) return null
    const fragment = hash && /^[A-Za-z0-9_-]{1,40}$/.test(hash) ? `#${hash}` : ''
    return `${path}${fragment}`
  }
  const host = value.toLowerCase().replace(/^www\./, '')
  return host.length <= 100 && HOST.test(host) ? host : null
}

const text = (value: unknown, max: number, lower = false) => {
  if (typeof value !== 'string') return null
  const clean = value.replace(/\s+/g, ' ').trim()
  if (!clean || CONTROL.test(clean)) return null
  return (lower ? clean.toLowerCase() : clean).slice(0, max)
}

// O corpo do POST /collect, já limpo; null quando não dá para aproveitar. Evento estranho sai do lote sem derrubar o resto.
export function readCollect(body: unknown): CollectRead | null {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null
  const input = body as Record<string, unknown>
  if (typeof input.s !== 'string' || !CLIENT.test(input.s) || !Array.isArray(input.e) || input.e.length < 1 || input.e.length > visitMaxEvents) return null
  const events: CollectEvent[] = []
  for (const raw of input.e) {
    if (!raw || typeof raw !== 'object') continue
    const item = raw as Record<string, unknown>
    const type = visitEventTypes.find((value) => value === item.t)
    const path = visitPath(item.p)
    if (!type || !path) continue
    const age = typeof item.a === 'number' && Number.isFinite(item.a) ? Math.round(Math.min(Math.max(item.a, 0), MAX_AGE_MS)) : 0
    if (type === 'scroll') {
      const depth = Number(item.x)
      if (visitDepths.includes(depth as (typeof visitDepths)[number])) events.push({ t: type, p: path, a: age, x: String(depth) })
      continue
    }
    if (type === 'click') {
      const label = visitLabel(item.x)
      const dest = visitDest(item.d)
      if (!label && !dest) continue
      events.push({ t: type, p: path, a: age, ...(label ? { x: label } : {}), ...(dest ? { d: dest } : {}) })
      continue
    }
    events.push({ t: type, p: path, a: age })
  }
  if (!events.length) return null
  const visit = input.v && typeof input.v === 'object' && !Array.isArray(input.v) ? input.v as Record<string, unknown> : {}
  const referrer = typeof visit.r === 'string' ? visitDest(visit.r) : null
  const partner = typeof visit.partner === 'string' && visit.partner.length <= 30 && PARTNER.test(visit.partner) ? visit.partner : null
  return {
    client: input.s,
    cont: input.c === true,
    visit: {
      referrer: referrer && !referrer.startsWith('/') ? referrer : null,
      utm_source: text(visit.utm_source, 100, true),
      utm_medium: text(visit.utm_medium, 100, true),
      utm_campaign: text(visit.utm_campaign, 100),
      partner,
      device: visitDevices.find((value) => value === visit.device) ?? 'desktop',
    },
    events,
  }
}
