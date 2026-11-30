// Lista de espera do app KeyToTwo (responsável, 2026-11-30): as regras do formulário de keytotwo.com.br/app, as mesmas
// no site (src/components/app/WaitlistForm.tsx, antes de enviar) e na api (POST /app-waitlist, antes de gravar).
// Sem import: o site (Vite) usa este arquivo também.

export const waitlistPlatforms = ['android', 'ios'] as const
export const waitlistTogether = ['lt1', '1to3', '3to10', 'gt10'] as const
// De onde a pessoa chegou: as marcas de campanha do link (e o apelido do parceiro, se veio pelo link de um), sem dado
// pessoal. O site manda o que guardou da chegada (src/lib/referral.ts) ou o que está na própria URL.
export const waitlistOriginKeys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'partner'] as const
// A versão do texto do aceite que o formulário mostra. Mudou o texto (src/content/app-waitlist.ts), muda a versão.
export const waitlistConsentVersion = 'lista-app-2026-11-30'
// O campo isca: escondido de quem usa o site, só robô preenche.
export const waitlistHoneypot = 'kito'

export type WaitlistPlatform = (typeof waitlistPlatforms)[number]
export type WaitlistTogether = (typeof waitlistTogether)[number]
export type WaitlistOrigin = Partial<Record<(typeof waitlistOriginKeys)[number], string>>
export type WaitlistField = 'name' | 'email' | 'platform' | 'together' | 'consent'

export interface WaitlistEntry {
  name: string
  email: string
  platform: WaitlistPlatform
  together: WaitlistTogether | null
  origin: WaitlistOrigin
}

const EMAIL = /^[^\s@<>()[\],;:"\\]+@[^\s@<>()[\],;:"\\]+\.[^\s@<>()[\],;:"\\.]{2,}$/
export const isWaitlistEmail = (value: string) => value.length <= 254 && EMAIL.test(value)

const oneOf = <T extends string>(list: readonly T[], value: unknown): value is T => typeof value === 'string' && (list as readonly string[]).includes(value)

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
  const platform = input.platform
  if (!oneOf(waitlistPlatforms, platform)) return { field: 'platform' }
  let together: WaitlistTogether | null = null
  if (input.together !== undefined && input.together !== null && input.together !== '') {
    if (!oneOf(waitlistTogether, input.together)) return { field: 'together' }
    together = input.together
  }
  if (input.consent !== true) return { field: 'consent' }
  return { entry: { name, email, platform, together, origin: waitlistOrigin(input.origin) } }
}
