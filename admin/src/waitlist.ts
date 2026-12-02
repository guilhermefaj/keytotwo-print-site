// Lista de espera do app (Usuários › Lista do app, 2026-12-01): os formatos de GET /admin/app-waitlist.
export type WaitlistEntry = { id: string; name: string; email: string; created_at: string; origin: Record<string, string> }
export type WaitlistList = { total: number; last_7_days: number; matching: number; offset: number; limit: number; page: number; entries: WaitlistEntry[] }

// De onde a pessoa chegou: as marcas do link (fonte / mídia / campanha / conteúdo / termo) e o parceiro, se veio pelo
// link de um. Sem nenhuma, chegou direto (ou por um link sem marca).
export function originLabel(origin: Record<string, string>) {
  const campaign = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map(key => origin[key]).filter(Boolean).join(' / ')
  const parts = [campaign && `link: ${campaign}`, origin.partner && `parceiro: ${origin.partner}`].filter(Boolean)
  return parts.length ? parts.join(' · ') : 'sem marca de campanha'
}
