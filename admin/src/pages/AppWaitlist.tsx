import { IconDownload, IconSearch } from '@tabler/icons-react'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import { api, apiDownload, apiMessage, useResource } from '../api'
import { CopyButton } from '../CopyButton'
import { count, formatMoment } from '../format'
import { LoadError } from '../LoadError'
import { ReasonAction } from '../ReasonAction'
import { originLabel, type WaitlistEntry, type WaitlistList } from '../waitlist'
import { UsersHeader } from './UsersHeader'

// Lista do app (responsável, 2026-12-01): quem entrou na lista de espera do app KeyToTwo em keytotwo.com.br/app, a mais
// nova primeiro, 50 por página. Busca pelo nome ou pelo e-mail no endereço (?q=&page=). Baixar a planilha e tirar
// alguém da lista (com o motivo) ficam no histórico do admin.
export function AppWaitlistPage() {
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const [draft, setDraft] = useState(query)
  const [seenQuery, setSeenQuery] = useState(query)
  if (seenQuery !== query) {
    setSeenQuery(query)
    setDraft(query)
  }
  const search = new URLSearchParams({ ...(query ? { q: query } : {}), page: String(page) })
  const { data, previous, error, loading, reload } = useResource<WaitlistList>(`/admin/app-waitlist?${search}`)
  const list = data ?? (loading ? previous : undefined)
  const [notice, setNotice] = useState('')
  const [download, setDownload] = useState<{ busy: boolean; error?: string }>({ busy: false })

  // A busca vai para o endereço meio segundo depois da última tecla, e a lista volta à primeira página.
  useEffect(() => {
    if (draft.trim() === query) return
    const timer = setTimeout(() => update({ q: draft.trim(), page: '1' }), 500)
    return () => clearTimeout(timer)
  })
  function update(next: Record<string, string>) {
    const merged = new URLSearchParams(params)
    for (const [key, value] of Object.entries(next)) {
      if (value && !(key === 'page' && value === '1')) merged.set(key, value)
      else merged.delete(key)
    }
    setParams(merged, { replace: true })
  }

  async function exportCsv() {
    setDownload({ busy: true })
    try {
      const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' })
      await apiDownload('/admin/app-waitlist/export', `lista-do-app-${day}.csv`)
      setDownload({ busy: false })
    } catch (cause) {
      setDownload({ busy: false, error: apiMessage(cause) })
    }
  }
  async function remove(entry: WaitlistEntry, reason: string) {
    await api(`/admin/app-waitlist/${entry.id}/remove`, { method: 'POST', body: { reason } })
    setNotice(`${entry.name} (${entry.email}) saiu da lista.`)
    reload()
  }

  const pages = list ? Math.max(1, Math.ceil(list.matching / list.limit)) : 1
  const first = list && list.entries.length ? list.offset + 1 : 0
  const last = list ? list.offset + list.entries.length : 0
  return <>
    <title>Lista do app — Admin KeyToTwo</title>
    <UsersHeader text="Quem entrou na lista de espera do app KeyToTwo, em keytotwo.com.br/app. Não precisa ter conta na loja." />
    <div className="toolbar users-toolbar">
      <form role="search" className="search-field" onSubmit={event => { event.preventDefault(); update({ q: draft.trim(), page: '1' }) }}>
        <IconSearch aria-hidden="true" size={18} stroke={1.75} />
        <label className="sr-only" htmlFor="busca-lista">Buscar pelo nome ou pelo e-mail</label>
        <input id="busca-lista" type="search" value={draft} onChange={event => setDraft(event.target.value)} placeholder="Buscar pelo nome ou pelo e-mail" autoComplete="off" spellCheck={false} />
      </form>
      <button className="button button-secondary" type="button" disabled={download.busy || !list?.total} onClick={() => void exportCsv()} aria-describedby="planilha-ajuda">
        <IconDownload aria-hidden="true" size={18} stroke={1.75} />{download.busy ? 'Baixando…' : 'Baixar planilha'}
      </button>
    </div>
    <p className="field-help waitlist-help" id="planilha-ajuda">A planilha traz a lista toda, com a data do aceite, e fica no histórico do admin.</p>
    {download.error && <p className="field-error" role="alert">{download.error}</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {loading && !list && <p className="status" role="status">Carregando a lista…</p>}
    {!loading && error !== undefined && <LoadError error={error} retry={reload} />}
    {list && <>
      <p className="waitlist-summary"><strong>{count(list.total)}</strong> {list.total === 1 ? 'pessoa' : 'pessoas'} na lista · <strong>{count(list.last_7_days)}</strong> nos últimos 7 dias</p>
      {list.entries.length === 0
        ? <p className="status" role="status">{query ? 'Ninguém com esse nome ou e-mail.' : 'Ninguém entrou na lista ainda.'}</p>
        : <>
          <p className="range" role="status">{loading ? 'Atualizando…' : `${count(first)}–${count(last)} de ${count(list.matching)} ${query ? (list.matching === 1 ? 'cadastro encontrado' : 'cadastros encontrados') : (list.matching === 1 ? 'cadastro' : 'cadastros')}`}</p>
          <ul className="plain-list" aria-label="Cadastros" aria-busy={loading}>
            {list.entries.map(entry => <WaitlistRow key={entry.id} entry={entry} onRemove={reason => remove(entry, reason)} />)}
          </ul>
          {pages > 1 && <nav className="pager" aria-label="Páginas">
            <button className="button button-secondary" type="button" disabled={page <= 1 || loading} onClick={() => update({ page: String(page - 1) })}>Anterior</button>
            <span>Página {page} de {pages}</span>
            <button className="button button-secondary" type="button" disabled={page >= pages || loading} onClick={() => update({ page: String(page + 1) })}>Próxima</button>
          </nav>}
        </>}
    </>}
  </>
}

function WaitlistRow({ entry, onRemove }: { entry: WaitlistEntry; onRemove: (reason: string) => Promise<unknown> }) {
  return <li className="plain-row waitlist-row">
    <div className="plain-row-main">
      <strong className="waitlist-name">{entry.name}</strong>
      <span className="waitlist-email">{entry.email}<CopyButton value={entry.email} label="Copiar o e-mail" /></span>
      <span className="plain-row-sub">Entrou em <time dateTime={entry.created_at}>{formatMoment(entry.created_at)}</time> · {originLabel(entry.origin)}</span>
    </div>
    <ReasonAction label={`Tirar ${entry.name} da lista`} short="Tirar da lista" confirm="Tirar da lista" danger onConfirm={onRemove}
      intro={`${entry.name} (${entry.email}) sai da lista de espera e não recebe o aviso do lançamento. O cadastro é apagado de vez. Use quando a pessoa pedir para sair.`} />
  </li>
}
