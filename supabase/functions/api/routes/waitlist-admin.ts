import { rpcRow } from '../../_shared/admin.ts'
import { requireAdminSession } from '../../_shared/auth.ts'
import { HttpError, isUuid, json, readJsonObject } from '../../_shared/http.ts'
import { reasonOf, settle } from './outcome.ts'

// Lista de espera do app no admin (responsável, 2026-12-01): Usuários › Lista do app. Quem entrou na lista de
// keytotwo.com.br/app (routes/waitlist.ts), com busca e páginas; a planilha; e tirar alguém da lista (o pedido para sair
// da Política de privacidade). O banco confere o admin em cada chamada e guarda a planilha e a saída no histórico.

const PAGE_SIZE = 50
const notFound = () => new HttpError(404, 'NOT_FOUND', 'Este cadastro não está mais na lista.')

type Origin = Record<string, string>
type Entry = { name: string; email: string; created_at: string; consented_at: string; consent_version: string; origin: Origin }

// GET /admin/app-waitlist?q=&page=1: 50 cadastros por página, o mais novo primeiro; a busca vale para o nome e o e-mail.
export async function adminAppWaitlist(req: Request, url: URL): Promise<Response> {
  const user = await requireAdminSession(req)
  const query = (url.searchParams.get('q') ?? '').trim()
  const page = Number(url.searchParams.get('page') ?? '1')
  if (query.length > 200 || !Number.isInteger(page) || page < 1 || page > 20_000) throw new HttpError(400, 'INVALID_REQUEST', 'Busca inválida.')
  const result = await rpcRow<{ outcome: string; result: Record<string, unknown> | null }>('admin_app_waitlist', {
    p_user_id: user.id, p_query: query || null, p_offset: (page - 1) * PAGE_SIZE,
  })
  settle(result.outcome)
  return json({ ...result.result, page })
}

// Célula da planilha (ponto e vírgula, para o Excel em português). O nome vem de quem preencheu o formulário: começando
// com = + - @ (ou tab e retorno), o Excel leria como fórmula; o apóstrofo na frente faz virar texto.
const csvCell = (value: unknown) => {
  let text = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[";\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}
const moment = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' })
const brMoment = (iso: string) => moment.format(new Date(iso)).replace(',', '')
// De onde a pessoa chegou: as marcas do link (fonte / mídia / campanha / conteúdo / termo) e o parceiro, à parte.
const campaign = (origin: Origin) => ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'].map((key) => origin[key]).filter(Boolean).join(' / ')

// GET /admin/app-waitlist/export: a lista toda em CSV, do primeiro cadastro ao último.
export async function adminAppWaitlistExport(req: Request): Promise<Response> {
  const user = await requireAdminSession(req)
  const result = await rpcRow<{ outcome: string; entries: Entry[] | null }>('admin_app_waitlist_export', { p_user_id: user.id })
  settle(result.outcome)
  const lines = [['Nome', 'E-mail', 'Cadastro', 'Aceite', 'Versão do aceite', 'Origem (link)', 'Parceiro'].join(';')]
  for (const entry of result.entries ?? []) {
    lines.push([entry.name, entry.email, brMoment(entry.created_at), brMoment(entry.consented_at), entry.consent_version, campaign(entry.origin ?? {}), entry.origin?.partner ?? '']
      .map(csvCell).join(';'))
  }
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
  return new Response(`\ufeff${lines.join('\r\n')}\r\n`, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="lista-do-app-${day}.csv"`,
      'Cache-Control': 'no-store',
    },
  })
}

// POST /admin/app-waitlist/:id/remove { reason }: o cadastro sai de vez; o motivo fica no histórico do admin.
export async function adminAppWaitlistRemove(req: Request, _url: URL, params: Record<string, string>): Promise<Response> {
  const user = await requireAdminSession(req)
  if (!isUuid(params.id)) throw notFound()
  const reason = reasonOf(await readJsonObject(req))
  const result = await rpcRow<{ outcome: string }>('admin_app_waitlist_remove', { p_user_id: user.id, p_id: params.id, p_reason: reason })
  settle(result.outcome, { not_found: notFound })
  return json({ removed: true })
}
