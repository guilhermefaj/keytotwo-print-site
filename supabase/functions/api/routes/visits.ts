import { rpc, rpcRow } from '../../_shared/admin.ts'
import { requireAdminSession } from '../../_shared/auth.ts'
import { allowedOrigin } from '../../_shared/cors.ts'
import { HttpError, json, readText } from '../../_shared/http.ts'
import { clientIp } from '../../_shared/rate-limit.ts'
import { readCollect, visitPath } from '../../_shared/visit-rules.ts'
import { isBot, osOf, sourceOf, visitorKey } from '../../_shared/visits.ts'
import { settle } from './outcome.ts'

// Visitas do site (responsável, 2026-12-04; docs/api-contract.md): a coleta pública e o que o admin vê em Visitas.

const PERIODS = [7, 30]
const noContent = () => new Response(null, { status: 204 })
const invalid = (message: string) => new HttpError(400, 'INVALID_REQUEST', message)

// POST /collect (pública, texto JSON: o site manda com fetch keepalive, sem cabeçalho que peça preflight) → 204.
// Só conta o que vem do próprio site (Origin da lista) e de navegador de gente: sem Origin ou de robô, 204 sem gravar.
export async function collect(req: Request): Promise<Response> {
  const userAgent = req.headers.get('User-Agent') ?? ''
  if (!allowedOrigin(req) || isBot(userAgent)) return noContent()
  let body: unknown
  try {
    body = JSON.parse(await readText(req, 16 * 1024))
  } catch (error) {
    if (error instanceof HttpError) throw error
    throw invalid('O corpo precisa ser JSON.')
  }
  const read = readCollect(body)
  if (!read) throw invalid('Lote de visita inválido.')
  const { visit } = read
  await rpc('record_site_visit', {
    p_key: await visitorKey(clientIp(req) ?? '', userAgent),
    p_client: read.client,
    p_continue: read.cont,
    p_visit: { ...visit, source: sourceOf(visit, userAgent), os: osOf(userAgent, visit.device) },
    p_events: read.events,
  })
  return noContent()
}

function period(url: URL): number {
  const days = Number(url.searchParams.get('days') ?? '7')
  if (!PERIODS.includes(days)) throw invalid('Período inválido: use 7 ou 30 dias.')
  return days
}

// GET /admin/visits?days=7|30 (sessão de admin com segundo fator): o período inteiro (admin_visit_metrics).
export async function adminVisits(req: Request, url: URL): Promise<Response> {
  const user = await requireAdminSession(req)
  const days = period(url)
  const result = await rpcRow<{ outcome: string; result: unknown }>('admin_visit_metrics', { p_user_id: user.id, p_days: days })
  settle(result.outcome)
  return json(result.result)
}

// GET /admin/visits/page?days=7|30&path=/app: uma página (de onde vêm, para onde vão, cliques e rolagem).
export async function adminVisitPage(req: Request, url: URL): Promise<Response> {
  const user = await requireAdminSession(req)
  const days = period(url)
  const path = visitPath(url.searchParams.get('path'))
  if (!path) throw invalid('Escolha uma página do site, como /app.')
  const result = await rpcRow<{ outcome: string; result: unknown }>('admin_visit_page', { p_user_id: user.id, p_days: days, p_path: path })
  settle(result.outcome)
  return json(result.result)
}
