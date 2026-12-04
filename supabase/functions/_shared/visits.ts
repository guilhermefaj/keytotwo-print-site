import type { CollectRead, VisitDevice } from './visit-rules.ts'

// Visitas do site (2026-12-04): o que a api decide antes do banco. Robô não conta; o IP e o navegador viram um resumo
// (sha256) que o banco mistura com o sal do dia (record_site_visit), e o IP não sai daqui; a origem e o sistema vêm
// do que o navegador já manda.

// Robôs que rodam JavaScript (o resto nem chega a mandar): buscadores, prévias de link, ferramentas e navegador sem tela.
const BOT = /bot\b|bot\/|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|preview|facebookexternalhit|embedly|whatsapp\/|python|curl\/|wget|node-fetch|axios|go-http|java\/|phantomjs|selenium|playwright|puppeteer/i

export function isBot(userAgent: string): boolean {
  // Cubot é marca de celular, não robô.
  return !userAgent.trim() || (BOT.test(userAgent) && !/cubot/i.test(userAgent))
}

// O sistema: iPhone e iPad (o iPad se diz Mac, então o aparelho de toque decide), Android, Windows, Mac e Linux.
export function osOf(userAgent: string, device: VisitDevice): 'ios' | 'android' | 'windows' | 'mac' | 'linux' | 'other' {
  if (/iPhone|iPad|iPod/.test(userAgent)) return 'ios'
  if (/Android/.test(userAgent)) return 'android'
  if (/Windows/.test(userAgent)) return 'windows'
  if (/Macintosh|Mac OS X/.test(userAgent)) return device === 'desktop' ? 'mac' : 'ios'
  if (/CrOS|Linux|X11/.test(userAgent)) return 'linux'
  return 'other'
}

// As marcas de campanha mais usadas com outro nome (ig, fb, wa, newsletter...).
const UTM_ALIASES: Record<string, string> = {
  ig: 'instagram', insta: 'instagram', instagram: 'instagram', fb: 'facebook', facebook: 'facebook', meta: 'facebook',
  wa: 'whatsapp', whatsapp: 'whatsapp', zap: 'whatsapp', email: 'email', 'e-mail': 'email', newsletter: 'email', plunk: 'email',
  tiktok: 'tiktok', tt: 'tiktok', youtube: 'youtube', yt: 'youtube', google: 'google', pinterest: 'pinterest',
}

// Os domínios de quem mandou, do mais específico ao mais geral.
const HOSTS: [RegExp, string][] = [
  [/(^|\.)gemini\.google\.com$/, 'gemini'],
  [/(^|\.)mail\.google\.com$/, 'email'],
  [/(^|\.)google\.[a-z.]+$/, 'google'],
  [/(^|\.)instagram\.com$/, 'instagram'],
  [/(^|\.)facebook\.com$|(^|\.)fb\.com$|(^|\.)fb\.me$/, 'facebook'],
  [/(^|\.)whatsapp\.com$|^wa\.me$/, 'whatsapp'],
  [/(^|\.)tiktok\.com$/, 'tiktok'],
  [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'],
  [/^t\.co$|(^|\.)x\.com$|(^|\.)twitter\.com$/, 'x'],
  [/(^|\.)threads\.net$|(^|\.)threads\.com$/, 'threads'],
  [/(^|\.)pinterest\.[a-z.]+$|^pin\.it$/, 'pinterest'],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'linkedin'],
  [/(^|\.)bing\.com$/, 'bing'],
  [/(^|\.)duckduckgo\.com$/, 'duckduckgo'],
  [/(^|\.)yahoo\.com$/, 'yahoo'],
  [/(^|\.)chatgpt\.com$|(^|\.)openai\.com$/, 'chatgpt'],
  [/(^|\.)perplexity\.ai$/, 'perplexity'],
  [/(^|\.)claude\.ai$/, 'claude'],
]

// De onde veio: o link de parceiro, a marca de campanha, o app de onde o link foi aberto (o navegador do Instagram e
// do Facebook se identificam), o domínio de quem mandou ou "direto" (digitou, favorito, WhatsApp, e-mail no app).
export function sourceOf(visit: CollectRead['visit'], userAgent: string): string {
  if (visit.partner) return 'parceiro'
  if (visit.utm_source) return UTM_ALIASES[visit.utm_source] ?? visit.utm_source.slice(0, 60)
  if (/Instagram/.test(userAgent)) return 'instagram'
  if (/FBAN|FBAV|FB_IAB|FBIOS/.test(userAgent)) return 'facebook'
  if (/musical_ly|BytedanceWebview|TikTok/i.test(userAgent)) return 'tiktok'
  if (visit.referrer) {
    for (const [pattern, name] of HOSTS) if (pattern.test(visit.referrer)) return name
    return visit.referrer.slice(0, 60)
  }
  return 'direto'
}

// O resumo do IP com o navegador (64 caracteres). O banco mistura com o sal do dia; sozinho, não fica guardado.
export async function visitorKey(ip: string, userAgent: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${ip}|${userAgent}`))
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
