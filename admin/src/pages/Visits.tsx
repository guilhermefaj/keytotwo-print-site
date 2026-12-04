import { useId, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useResource } from '../api'
import { count } from '../format'
import { LoadError } from '../LoadError'

// Visitas do site (responsável, 2026-12-04; GET /admin/visits e /admin/visits/page, migração 20261204120000): quem
// visita o site, por onde entra, o caminho entre as páginas, o funil da lista de espera do app e, numa página, de onde
// as pessoas vêm, para onde vão, onde clicam e até onde rolam. Medição própria, sem cookie (lib/visits.ts do site):
// a pessoa tem um código que muda todo dia, então quem volta em outro dia conta de novo.
type Daily = { date: string; visits: number; visitors: number; pageviews: number }
type Visits = {
  days: number
  since: string
  until: string
  summary: { visits: number; visitors: number; pageviews: number; single_page: number; avg_seconds: number }
  previous: { visits: number; visitors: number; pageviews: number }
  now: number
  daily: Daily[]
  pages: { path: string; pageviews: number; visitors: number; entries: number; exits: number }[]
  sources: { source: string; visits: number; joins: number }[]
  campaigns: { utm_source: string | null; utm_medium: string | null; utm_campaign: string | null; partner: string | null; visits: number; joins: number }[]
  devices: Partial<Record<'mobile' | 'tablet' | 'desktop', number>>
  os: Partial<Record<'ios' | 'android' | 'windows' | 'mac' | 'linux' | 'other', number>>
  paths: { steps: string[]; visits: number }[]
  waitlist: { viewed: number; started: number; joined: number; list: number }
}
type PageDetail = {
  path: string
  pageviews: number
  visits: number
  from: { path: string | null; source: string | null; count: number }[]
  to: { path: string | null; count: number }[]
  clicks: { target: string | null; dest: string | null; clicks: number; visits: number }[]
  depth: { measured: number; d25: number; d50: number; d75: number; d100: number }
}

const periods = [7, 30] as const
const day = (value: string, month: 'short' | '2-digit' = 'short') => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month, timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`))
const share = (part: number, whole: number) => (whole > 0 ? Math.min(100, Math.round(part / whole * 100)) : 0)
const percent = (part: number, whole: number) => (whole > 0 ? `${share(part, whole)}%` : '—')
const duration = (seconds: number) => (seconds >= 60 ? `${Math.floor(seconds / 60)} min ${String(Math.round(seconds % 60)).padStart(2, '0')} s` : `${Math.round(seconds)} s`)

// Os nomes das páginas do site (src/routes.ts); o resto aparece pelo caminho.
const PAGE_NAMES: Record<string, string> = {
  '/': 'Início', '/loja': 'Loja', '/gratuitos': 'Gratuitos', '/app': 'App KeyToTwo', '/blog': 'Blog', '/ajuda': 'Ajuda',
  '/entrar': 'Entrar', '/carrinho': 'Sacola', '/pagamento': 'Pagamento', '/pedido/confirmacao': 'Pedido confirmado',
  '/meus-jogos': 'Meus jogos', '/pedidos': 'Pedidos', '/conta': 'Minha conta', '/termos': 'Termos de uso',
  '/privacidade': 'Privacidade', '/reembolsos': 'Reembolsos', '/excluir-conta': 'Excluir conta do app', '/email/preferencias': 'Preferências de e-mail',
}
function pageName(path: string) {
  const [route, hash] = path.split('#')
  const name = PAGE_NAMES[route] ?? (route.startsWith('/loja/') ? `Loja › ${route.slice(6)}` : route.startsWith('/blog/') ? `Blog › ${route.slice(6)}` : route)
  return hash ? `${name} › #${hash}` : name
}

// De onde veio a visita (_shared/visits.ts da api): o que não está aqui é o domínio de quem mandou ou a marca utm_source.
const SOURCES: Record<string, string> = {
  direto: 'Direto ou sem origem', parceiro: 'Link de parceiro', email: 'E-mail', google: 'Google', instagram: 'Instagram',
  facebook: 'Facebook', whatsapp: 'WhatsApp', tiktok: 'TikTok', youtube: 'YouTube', x: 'X (Twitter)', threads: 'Threads',
  pinterest: 'Pinterest', linkedin: 'LinkedIn', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo', chatgpt: 'ChatGPT',
  perplexity: 'Perplexity', claude: 'Claude', gemini: 'Gemini',
}
const sourceName = (source: string) => SOURCES[source] ?? source
const DEVICES: [keyof Visits['devices'], string][] = [['mobile', 'Celular'], ['tablet', 'Tablet'], ['desktop', 'Computador']]
const SYSTEMS: [keyof Visits['os'], string][] = [['ios', 'iPhone e iPad'], ['android', 'Android'], ['windows', 'Windows'], ['mac', 'Mac'], ['linux', 'Linux'], ['other', 'Outro']]

export function VisitsPage() {
  const [days, setDays] = useState<typeof periods[number]>(7)
  const visits = useResource<Visits>(`/admin/visits?days=${days}`)
  const data = visits.data
  return <>
    <title>Visitas — Admin KeyToTwo</title>
    <header className="page-heading"><h1>Visitas</h1><p>Quem visita o site, por onde entra e o que faz em cada página. Sem cookie: quem volta em outro dia conta de novo.</p></header>
    <div className="toolbar">
      <div className="periods" role="group" aria-label="Período">{periods.map(value => <button key={value} type="button" aria-pressed={days === value} onClick={() => setDays(value)}>{value} dias</button>)}</div>
      {data && <p className="range">{day(data.since)} a {day(data.until)}, contando hoje · <strong>{data.now === 1 ? '1 visita' : `${count(data.now)} visitas`} agora</strong> (últimos 5 minutos)</p>}
    </div>
    {visits.loading && <p className="status" role="status">Carregando…</p>}
    {Boolean(visits.error) && <LoadError error={visits.error} retry={visits.reload} />}
    {data && <Report data={data} />}
  </>
}

function Change({ now, before, days }: { now: number; before: number; days: number }) {
  const span = `os ${days} dias antes`
  if (before === 0) return <dd className="card-delta">{now > 0 ? `Nos ${days} dias antes: nada` : `Igual aos ${days} dias antes`}</dd>
  const change = Math.round((now - before) / before * 100)
  if (change === 0) return <dd className="card-delta">Igual aos {days} dias antes</dd>
  return <dd className={`card-delta ${change > 0 ? 'card-delta-up' : 'card-delta-down'}`}>{change > 0 ? '+' : '−'}{Math.abs(change)}% sobre {span}</dd>
}

function Report({ data }: { data: Visits }) {
  const { summary, previous } = data
  const peak = Math.max(...data.daily.map(item => item.visits), 0)
  return <>
    <section className="section" aria-labelledby="visitas-resumo">
      <h2 id="visitas-resumo">Resumo</h2>
      <dl className="cards">
        <div><dt>Visitas</dt><dd>{count(summary.visits)}</dd><Change now={summary.visits} before={previous.visits} days={data.days} /></div>
        <div><dt>Pessoas</dt><dd>{count(summary.visitors)}</dd><Change now={summary.visitors} before={previous.visitors} days={data.days} /></div>
        <div><dt>Páginas vistas</dt><dd>{count(summary.pageviews)}</dd><Change now={summary.pageviews} before={previous.pageviews} days={data.days} /></div>
        <div><dt>Saíram na primeira página</dt><dd>{percent(summary.single_page, summary.visits)}</dd><dd className="card-note">{count(summary.single_page)} de {count(summary.visits)} visitas</dd></div>
        <div><dt>Tempo médio</dt><dd>{summary.avg_seconds > 0 ? duration(summary.avg_seconds) : '—'}</dd><dd className="card-note">De quem abriu mais de uma página ou clicou</dd></div>
      </dl>
      <figure className="chart">
        <figcaption>Visitas por dia{peak > 0 && <span className="chart-peak"> · maior dia: {count(peak)}</span>}</figcaption>
        <div className="bars" aria-hidden="true">{data.daily.map(item => <span key={item.date} title={`${day(item.date)}: ${count(item.visits)} ${item.visits === 1 ? 'visita' : 'visitas'}`} style={{ '--bar': `${share(item.visits, peak)}%` } as CSSProperties} />)}</div>
        <div className="chart-axis" aria-hidden="true"><span>{day(data.since)}</span><span>{day(data.until)}</span></div>
      </figure>
      <details className="daily"><summary>Ver dia a dia</summary>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Visitas dia a dia"><table>
          <thead><tr><th scope="col">Dia</th><th scope="col">Visitas</th><th scope="col">Pessoas</th><th scope="col">Páginas vistas</th></tr></thead>
          <tbody>{[...data.daily].reverse().map(item => <tr key={item.date}><th scope="row">{day(item.date, '2-digit')}</th><td>{count(item.visits)}</td><td>{count(item.visitors)}</td><td>{count(item.pageviews)}</td></tr>)}</tbody>
        </table></div>
      </details>
    </section>
    <Waitlist data={data} />
    <Pages data={data} />
    <Paths paths={data.paths} />
    <Sources data={data} />
    <Devices data={data} />
  </>
}

// O funil da lista de espera do app (keytotwo.com.br/app): visitas que abriram a página, começaram o formulário e
// entraram na lista. A lista de verdade pode ter mais gente: quem bloqueia a medição (GPC) também entra.
function Waitlist({ data }: { data: Visits }) {
  const { waitlist } = data
  const steps = [
    { label: 'Abriram a página do app', value: waitlist.viewed },
    { label: 'Começaram a preencher', value: waitlist.started },
    { label: 'Entraram na lista', value: waitlist.joined },
  ]
  return <section className="section" aria-labelledby="visitas-lista">
    <h2 id="visitas-lista">Lista de espera do app</h2>
    <p className="note">Visitas em cada etapa, no período.</p>
    <ol className="funnel">{steps.map((step, index) => <li key={step.label} style={{ '--bar': `${index === 0 ? (step.value ? 100 : 0) : share(step.value, waitlist.viewed)}%` } as CSSProperties}>
      <span className="funnel-label">{step.label}</span>
      <strong>{count(step.value)}</strong>
      {index > 0 && <span className="funnel-share">{waitlist.viewed ? `${share(step.value, waitlist.viewed)}% de quem abriu` : '—'}</span>}
      <span className="funnel-bar" aria-hidden="true" />
    </li>)}</ol>
    <p className="note visits-after">No período, a lista ganhou {waitlist.list === 1 ? '1 cadastro' : `${count(waitlist.list)} cadastros`}, contando quem não aparece na medição. <Link className="text-link" to="/usuarios/lista-do-app">Ver a lista</Link></p>
  </section>
}

// As páginas mais abertas; escolher uma mostra o detalhe dela logo abaixo. As tabelas rolam de lado no celular: a
// moldura recebe o foco (e o nome) para quem usa o teclado conseguir rolar.
function Pages({ data }: { data: Visits }) {
  const id = useId()
  const [chosen, setChosen] = useState<string | null>(null)
  const options = data.pages.map(page => page.path)
  const selected = chosen && options.includes(chosen) ? chosen : options.includes('/app') ? '/app' : options[0]
  function pick(path: string) {
    setChosen(path)
    const heading = document.getElementById('visitas-pagina')
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }
  return <>
    <section className="section" aria-labelledby="visitas-paginas">
      <h2 id="visitas-paginas">Páginas</h2>
      {data.pages.length === 0 ? <p className="note">Nenhuma visita no período.</p> : <>
        <p className="note">Entradas: a primeira página da visita. Saídas: a última.</p>
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Páginas mais abertas"><table className="data-table" aria-label="Páginas mais abertas">
          <thead><tr><th scope="col">Página</th><th scope="col">Aberturas</th><th scope="col">Pessoas</th><th scope="col">Entradas</th><th scope="col">Saídas</th></tr></thead>
          <tbody>{data.pages.map(page => <tr key={page.path}>
            <th scope="row"><button type="button" className="text-button visits-page-button" onClick={() => pick(page.path)}>{pageName(page.path)}</button>{pageName(page.path) !== page.path && <span className="visits-path">{page.path}</span>}</th>
            <td>{count(page.pageviews)}</td><td>{count(page.visitors)}</td><td>{count(page.entries)}</td><td>{count(page.exits)}</td>
          </tr>)}</tbody>
        </table></div>
      </>}
    </section>
    {selected && <section className="section" aria-labelledby="visitas-pagina">
      <h2 id="visitas-pagina" tabIndex={-1}>Página em detalhe</h2>
      <div className="field visits-picker"><label htmlFor={`${id}-pagina`}>Página</label>
        <select id={`${id}-pagina`} value={selected} onChange={event => setChosen(event.target.value)}>
          {options.map(path => <option key={path} value={path}>{pageName(path)}{pageName(path) !== path ? ` (${path})` : ''}</option>)}
        </select></div>
      <PageDetailView days={data.days} path={selected} />
    </section>}
  </>
}

function Ranking({ label, rows }: { label: string; rows: { key: string; name: string; value: number; extra?: string }[] }) {
  const top = Math.max(...rows.map(row => row.value), 0)
  return <ol className="ranking" aria-label={label}>{rows.map(row => <li key={row.key} style={{ '--bar': `${share(row.value, top)}%` } as CSSProperties}>
    <span className="ranking-name">{row.name}</span>
    <span className="ranking-value">{count(row.value)}{row.extra ? ` ${row.extra}` : ''}</span>
    <span className="ranking-bar" aria-hidden="true" />
  </li>)}</ol>
}

function PageDetailView({ days, path }: { days: number; path: string }) {
  const detail = useResource<PageDetail>(`/admin/visits/page?days=${days}&path=${encodeURIComponent(path)}`)
  const data = detail.data ?? (detail.previous?.path === path ? detail.previous : undefined)
  if (detail.error) return <LoadError error={detail.error} retry={detail.reload} />
  if (!data) return <p className="status" role="status">Carregando…</p>
  const { depth } = data
  const from = data.from.map(row => ({ key: `${row.path}:${row.source}`, name: row.path ? pageName(row.path) : `Chegaram de fora: ${sourceName(row.source ?? 'direto')}`, value: row.count }))
  const to = data.to.map(row => ({ key: `${row.path}`, name: row.path ? pageName(row.path) : 'Saíram do site', value: row.count }))
  const reach = [
    { label: 'Passaram de 25%', value: depth.d25 },
    { label: 'Passaram da metade', value: depth.d50 },
    { label: 'Passaram de 75%', value: depth.d75 },
    { label: 'Chegaram ao fim', value: depth.d100 },
  ]
  return <div className="visits-detail">
    <p className="note">{count(data.pageviews)} {data.pageviews === 1 ? 'abertura' : 'aberturas'} em {count(data.visits)} {data.visits === 1 ? 'visita' : 'visitas'}.</p>
    <div className="visits-columns">
      <div><h3>De onde vêm</h3>{from.length ? <Ranking label="De onde vêm" rows={from} /> : <p className="note">Nada no período.</p>}</div>
      <div><h3>Para onde vão</h3>{to.length ? <Ranking label="Para onde vão" rows={to} /> : <p className="note">Nada no período.</p>}</div>
    </div>
    <h3>Onde clicam</h3>
    {data.clicks.length === 0 ? <p className="note">Nenhum clique em link ou botão nesta página no período.</p>
      : <div className="table-wrap" tabIndex={0} role="region" aria-label="Cliques na página"><table className="data-table" aria-label="Cliques na página">
        <thead><tr><th scope="col">Clique</th><th scope="col">Leva a</th><th scope="col">Cliques</th><th scope="col">Visitas</th></tr></thead>
        <tbody>{data.clicks.map(row => <tr key={`${row.target}:${row.dest}`}><th scope="row">{row.target ?? '—'}</th><td>{row.dest ? pageName(row.dest) : '—'}</td><td>{count(row.clicks)}</td><td>{count(row.visits)}</td></tr>)}</tbody>
      </table></div>}
    <h3>Até onde rolam</h3>
    {depth.measured === 0 ? <p className="note">Ainda sem rolagem medida nesta página.</p>
      : <ol className="ranking" aria-label="Até onde rolam">{reach.map(item => <li key={item.label} style={{ '--bar': `${share(item.value, depth.measured)}%` } as CSSProperties}>
        <span className="ranking-name">{item.label}</span>
        <span className="ranking-value"><strong>{percent(item.value, depth.measured)}</strong> · {count(item.value)} de {count(depth.measured)} aberturas</span>
        <span className="ranking-bar" aria-hidden="true" />
      </li>)}</ol>}
  </div>
}

function Paths({ paths }: { paths: Visits['paths'] }) {
  return <section className="section" aria-labelledby="visitas-caminhos">
    <h2 id="visitas-caminhos">Caminhos mais comuns</h2>
    <p className="note">As primeiras páginas de quem abriu mais de uma, na ordem.</p>
    {paths.length === 0 ? <p className="note">Ninguém passou por mais de uma página no período.</p>
      : <Ranking label="Caminhos mais comuns" rows={paths.map(row => ({ key: row.steps.join('>'), name: row.steps.map(pageName).join(' → '), value: row.visits, extra: row.visits === 1 ? 'visita' : 'visitas' }))} />}
  </section>
}

function Sources({ data }: { data: Visits }) {
  const campaign = (row: Visits['campaigns'][number]) => row.partner ? `Parceiro: ${row.partner}` : [row.utm_source, row.utm_medium, row.utm_campaign].filter(Boolean).join(' · ')
  return <section className="section" aria-labelledby="visitas-origens">
    <h2 id="visitas-origens">Origens</h2>
    {data.sources.length === 0 ? <p className="note">Nenhuma visita no período.</p> : <>
      <p className="note">Direto: digitou o endereço, usou um favorito ou abriu o link num app que não diz de onde veio (WhatsApp, e-mail).</p>
      <div className="table-wrap" tabIndex={0} role="region" aria-label="Visitas por origem"><table className="data-table" aria-label="Visitas por origem">
        <thead><tr><th scope="col">Origem</th><th scope="col">Visitas</th><th scope="col">Entraram na lista do app</th></tr></thead>
        <tbody>{data.sources.map(row => <tr key={row.source}><th scope="row">{sourceName(row.source)}</th><td>{count(row.visits)}</td><td>{count(row.joins)}</td></tr>)}</tbody>
      </table></div>
      {data.campaigns.length > 0 && <div className="table-wrap visits-after" tabIndex={0} role="region" aria-label="Visitas por campanha"><table className="data-table" aria-label="Visitas por campanha">
        <thead><tr><th scope="col">Campanha</th><th scope="col">Visitas</th><th scope="col">Entraram na lista do app</th></tr></thead>
        <tbody>{data.campaigns.map(row => <tr key={campaign(row)}><th scope="row">{campaign(row)}</th><td>{count(row.visits)}</td><td>{count(row.joins)}</td></tr>)}</tbody>
      </table></div>}
    </>}
  </section>
}

function Devices({ data }: { data: Visits }) {
  const total = data.summary.visits
  const table = (label: string, head: string, rows: [string, string][], values: Record<string, number | undefined>) => <div className="table-wrap" tabIndex={0} role="region" aria-label={label}><table className="data-table" aria-label={label}>
    <thead><tr><th scope="col">{head}</th><th scope="col">Visitas</th><th scope="col">Parte</th></tr></thead>
    <tbody>{rows.filter(([key]) => values[key]).map(([key, name]) => <tr key={key}><th scope="row">{name}</th><td>{count(values[key] ?? 0)}</td><td>{percent(values[key] ?? 0, total)}</td></tr>)}</tbody>
  </table></div>
  return <section className="section" aria-labelledby="visitas-aparelhos">
    <h2 id="visitas-aparelhos">Aparelhos</h2>
    {total === 0 ? <p className="note">Nenhuma visita no período.</p> : <div className="visits-columns">
      {table('Visitas por aparelho', 'Aparelho', DEVICES, data.devices)}
      {table('Visitas por sistema', 'Sistema', SYSTEMS, data.os)}
    </div>}
  </section>
}
