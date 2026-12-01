// Lista de espera do app KeyToTwo (responsável, 2026-11-30): as regras do formulário de keytotwo.com.br/app, as mesmas
// no site (src/components/app/WaitlistForm.tsx, antes de enviar) e na api (POST /app-waitlist, antes de gravar).
// Sem import: o site (Vite) usa este arquivo também.
// Desde 2026-12-01 (responsável), o formulário não pergunta o celular (Android ou iPhone) nem há quanto tempo o casal
// está junto. Se esses campos chegarem (uma página antiga aberta no navegador), são ignorados.

// De onde a pessoa chegou: as marcas de campanha do link (e o apelido do parceiro, se veio pelo link de um), sem dado
// pessoal. O site manda o que guardou da chegada (src/lib/referral.ts) ou o que está na própria URL.
export const waitlistOriginKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'partner'] as const
// A versão do texto do aceite que o formulário mostra. Mudou o texto (src/content/app-waitlist.ts), muda a versão.
export const waitlistConsentVersion = 'lista-app-2026-11-30'
// O campo isca: escondido de quem usa o site, só robô preenche.
export const waitlistHoneypot = 'kito'

export type WaitlistOrigin = Partial<Record<(typeof waitlistOriginKeys)[number], string>>
export type WaitlistField = 'name' | 'email' | 'consent'

export interface WaitlistEntry {
  name: string
  email: string
  origin: WaitlistOrigin
}

const EMAIL = /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\.]{2,}$/
export const isWaitlistEmail = (value: string) => value.length <= 254 && EMAIL.test(value)

export function waitlistOrigin(value: unknown): WaitlistOrigin {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  const source = value as Record<string, unknown>
  return Object.fromEntries(waitlistOriginKeys.flatMap((key) => {
    const item = typeof source[key] === 'string' ? (source[key] as string).trim().slice(0, 100) : ''
    return item ? [[key, item]] : []
  }))
}

// O primeiro campo com problema, na ordem do formulário, ou o cadastro pronto para gravar (e-mail em minúsculas).
export function readWaitlist(input: Record<string, unknown>): { entry: WaitlistEntry } | { field: WaitlistField } {
  const name = typeof input.name === 'string' ? input.name.trim().replace(/\s+/g, ' ') : ''
  if (!name || name.length > 80) return { field: 'name' }
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  if (!isWaitlistEmail(email)) return { field: 'email' }
  if (input.consent !== true) return { field: 'consent' }
  return { entry: { name, email, origin: waitlistOrigin(input.origin) } }
}
