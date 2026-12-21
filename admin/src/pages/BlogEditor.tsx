import { IconArrowLeft, IconExternalLink, IconLibraryPhoto, IconPhoto } from '@tabler/icons-react'
import { useDeferredValue, useEffect, useRef, useState, type ChangeEvent } from 'react'
import { Link, useBlocker, useNavigate, useParams } from 'react-router'
import { api, ApiError, apiMessage, useResource } from '../api'
import { acceptedImages, BLOG_LIMITS, deletedNotice, imagePathsIn, instagramHandle, isInstagramHandle, mediaUrl, SEO_IDEAL, slugify, today, uploadImage, type BlogList, type BlogPost, type BlogPostInput, type BlogProblem } from '../blog'
import { PostHeader } from '../../../src/components/blog/PostHeader'
import { blogPageTitle } from '../../../src/lib/blog'
import { problemsOf, readingMinutesOf, renderMarkdown } from '../blog-markdown'
import { SiteStatus } from '../SiteStatus'
import { siteUrl } from '../supabase'
import { ImageGallery } from './ImageGallery'
import { TextEditor } from './TextEditor'
import { LoadError } from '../LoadError'

// Editor do blog (2026-10-23): /blog/novo cria, /blog/:id edita. Rascunho guarda o que estiver pronto; publicar confere
// o post inteiro com as regras do build do site. O endereço sai do título até a primeira publicação e depois fica fixo.

type Status = BlogPostInput['status']
type Form = Omit<BlogPostInput, 'status' | 'tags'> & { tags: string }
type Field = BlogProblem['field']

const formOf = (post: BlogPost | null, author = '', authorInstagram = ''): Form => post
  ? { slug: post.slug, title: post.title, description: post.description, author: post.author, author_instagram: post.author_instagram ?? '', date: post.date, cover: post.cover, cover_alt: post.cover_alt, tags: post.tags.join(', '), body: post.body,
      seo_title: post.seo_title ?? '', seo_description: post.seo_description ?? '' }
  : { slug: '', title: '', description: '', author, author_instagram: authorInstagram, date: today(), cover: null, cover_alt: '', tags: '', body: '', seo_title: '', seo_description: '' }
const inputOf = (form: Form, status: Status): BlogPostInput =>
  ({ ...form, author_instagram: instagramHandle(form.author_instagram), tags: form.tags.split(',').map(tag => tag.trim()).filter(Boolean), status })
const sameForm = (a: Form, b: Form) => JSON.stringify(a) === JSON.stringify(b)

// Logo depois de criar, o post passa direto para o editor do endereço novo, uma vez só (recarregar busca na API).
const handoff = new Map<string, { post: BlogPost; notice: string; site: Site | null }>()

// Um editor por endereço: trocar de post (ou de /blog/novo para o post criado) monta tudo de novo.
export function BlogEditorRoute() {
  const { id } = useParams()
  return <BlogEditorPage key={id ?? 'novo'} id={id} />
}

function BlogEditorPage({ id }: { id?: string }) {
  // Apagar só depois de montar: o React pode descartar e refazer a montagem, e o aviso se perderia.
  const [fresh] = useState(() => id ? handoff.get(id) : undefined)
  useEffect(() => { if (id) handoff.delete(id) }, [id])
  if (!id) return <NewPost />
  if (fresh) return <Editor initial={fresh.post} mediaBase={null} notice={fresh.notice} site={fresh.site} />
  return <ExistingPost id={id} />
}

function NewPost() {
  const { data, error, loading, reload } = useResource<BlogList>('/admin/blog/posts')
  if (loading) return <Loading />
  if (error !== undefined) return <PostLoadError error={error} reload={reload} />
  // O autor do último post editado já vem preenchido, com o Instagram dele.
  const last = data!.posts.find(post => post.author)
  return <Editor initial={null} mediaBase={data!.media_base} defaultAuthor={last?.author ?? ''} defaultInstagram={last?.author_instagram ?? ''} />
}

function ExistingPost({ id }: { id: string }) {
  const { data, error, loading, reload } = useResource<{ post: BlogPost; media_base: string | null }>(`/admin/blog/posts/${id}`)
  if (loading) return <Loading />
  if (error !== undefined) return <PostLoadError error={error} reload={reload} />
  return <Editor key={data!.post.id} initial={data!.post} mediaBase={data!.media_base} />
}

const Loading = () => <><title>Blog — Admin KeyToTwo</title><BackToList /><p className="status" role="status">Abrindo o post…</p></>

function PostLoadError({ error, reload }: { error: unknown; reload: () => void }) {
  return <>
    <title>Blog — Admin KeyToTwo</title>
    <BackToList />
    <LoadError error={error} retry={reload} missing="Este post não existe mais. Ele pode ter sido excluído." />
  </>
}

const BackToList = () => <Link className="back-link" to="/blog"><IconArrowLeft aria-hidden="true" size={18} stroke={1.75} />Todos os posts</Link>

type Busy = null | 'save' | 'publish' | 'unpublish' | 'delete'
type Message = { kind: 'ok' | 'error'; text: string; conflict?: BlogPost }
// Depois de salvar algo que muda o site: a versão do blog que o site precisa ter e o aviso de quando tiver.
type Site = { version: string; synced: string }

function Editor({ initial, mediaBase: initialMedia, defaultAuthor = '', defaultInstagram = '', notice, site: initialSite = null }: { initial: BlogPost | null; mediaBase: string | null; defaultAuthor?: string; defaultInstagram?: string; notice?: string; site?: Site | null }) {
  const navigate = useNavigate()
  const [saved, setSaved] = useState(initial)
  const [form, setForm] = useState(() => formOf(initial, defaultAuthor, defaultInstagram))
  const [mediaBase, setMediaBase] = useState(initialMedia)
  const [slugTouched, setSlugTouched] = useState(Boolean(initial))
  const [attempt, setAttempt] = useState<Status | null>(null)
  const [serverProblems, setServerProblems] = useState<BlogProblem[]>([])
  const [busy, setBusy] = useState<Busy>(null)
  const [message, setMessage] = useState<Message | null>(notice ? { kind: 'ok', text: notice } : null)
  const [panes, setPanes] = useState(() => ({ editor: true, preview: typeof matchMedia !== 'function' || matchMedia('(min-width: 1200px)').matches }))
  const togglePane = (pane: 'editor' | 'preview') => setPanes(current => {
    const next = { ...current, [pane]: !current[pane] }
    return next.editor || next.preview ? next : current
  })
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [site, setSite] = useState(initialSite)
  const summary = useRef<HTMLDivElement>(null)
  const leaving = useRef(false)

  const status: Status = saved?.status ?? 'draft'
  const published = status === 'published'
  const slugLocked = Boolean(saved?.published_at)
  const dirty = !sameForm(form, saved ? formOf(saved) : formOf(null, defaultAuthor, defaultInstagram))
  const problems = attempt ? mergeProblems(problemsOf(inputOf(form, attempt)), serverProblems) : []
  const problem = (field: Field) => problems.find(item => item.field === field)?.message

  // A primeira vista do post salvo traz a base das imagens quando veio pela navegação (sem buscar de novo).
  useEffect(() => {
    if (mediaBase !== null) return
    const controller = new AbortController()
    api<BlogList>('/admin/blog/posts', { signal: controller.signal }).then(list => setMediaBase(list.media_base), () => {})
    return () => controller.abort()
  }, [mediaBase])

  // Sair com mudanças sem salvar: o navegador pergunta (fechar a aba) e o admin também (links da barra).
  const dirtyRef = useRef(dirty)
  useEffect(() => { dirtyRef.current = dirty })
  useEffect(() => {
    const warn = (event: BeforeUnloadEvent) => { if (dirtyRef.current && !leaving.current) event.preventDefault() }
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [])
  const blocker = useBlocker(({ currentLocation, nextLocation }) => dirtyRef.current && !leaving.current && currentLocation.pathname !== nextLocation.pathname)

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm(current => {
    const next = { ...current, [key]: value }
    // Enquanto ninguém mexeu no endereço e o post nunca foi publicado, ele acompanha o título.
    if (key === 'title' && !slugTouched && !slugLocked) next.slug = slugify(String(value))
    return next
  })
  const field = (key: Exclude<keyof Form, 'cover'>) => ({
    id: `campo-${key}`, value: form[key] ?? '',
    onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(key, event.target.value),
    'aria-invalid': problem(key as Field) ? true : undefined,
    'aria-describedby': [problem(key as Field) && `erro-${key}`, `ajuda-${key}`].filter(Boolean).join(' ') || undefined,
  })

  async function save(next: Status) {
    const post = inputOf(form, next)
    setAttempt(next)
    setServerProblems([])
    setMessage(null)
    if (problemsOf(post).length) {
      requestAnimationFrame(() => summary.current?.focus())
      return
    }
    setBusy(next === status ? 'save' : next === 'published' ? 'publish' : 'unpublish')
    try {
      const result = saved
        ? await api<{ post: BlogPost; version: string }>(`/admin/blog/posts/${saved.id}`, { method: 'PUT', body: { post, expected_updated_at: saved.updated_at } })
        : await api<{ post: BlogPost; version: string }>('/admin/blog/posts', { method: 'POST', body: { post } })
      const text = next === 'draft'
        ? (published ? 'O post voltou para rascunho.' : 'Rascunho salvo.')
        : (published ? 'Alterações salvas.' : 'Publicado.')
      // Publicar, mudar um publicado ou tirá-lo do ar muda o site: o aviso acompanha até o site ficar com a versão nova.
      const nextSite = published || next === 'published'
        ? { version: result.version, synced: next === 'published' ? 'O post já está no ar no site, com esta versão.' : 'O post já saiu do site.' }
        : null
      setAttempt(null)
      if (!saved) {
        leaving.current = true
        handoff.set(result.post.id, { post: result.post, notice: text, site: nextSite })
        navigate(`/blog/${result.post.id}`, { replace: true })
        return
      }
      setSaved(result.post)
      setForm(formOf(result.post))
      setMessage({ kind: 'ok', text })
      setSite(nextSite)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'INVALID_REQUEST' && Array.isArray(error.details?.problems)) {
        setServerProblems(error.details.problems as BlogProblem[])
        requestAnimationFrame(() => summary.current?.focus())
      } else {
        const conflict = error instanceof ApiError && error.code === 'EDIT_CONFLICT' ? error.details?.post as BlogPost | undefined : undefined
        setMessage({ kind: 'error', text: apiMessage(error), conflict })
      }
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    if (!saved) return
    setBusy('delete')
    try {
      await api(`/admin/blog/posts/${saved.id}`, { method: 'DELETE' })
      leaving.current = true
      navigate('/blog', { state: { notice: deletedNotice(saved.title, published) } })
    } catch (error) {
      setMessage({ kind: 'error', text: apiMessage(error) })
      setBusy(null)
      setConfirmDelete(false)
    }
  }

  // Ctrl+S (ou ⌘S) salva sem mudar o status.
  const saveRef = useRef(save)
  useEffect(() => { saveRef.current = save })
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
        event.preventDefault()
        if (!busy) void saveRef.current(status)
      }
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [busy, status])

  const verb = attempt === 'published' ? 'publicar' : 'salvar'
  return <>
    <title>{`${saved ? saved.title : 'Novo post'} — Admin KeyToTwo`}</title>
    <BackToList />
    <header className="page-heading page-heading-actions editor-heading">
      <div>
        <p className={`badge${published ? ' badge-published' : ''}`}>{published ? 'Publicado' : 'Rascunho'}</p>
        <h1>{saved ? 'Editar post' : 'Novo post'}</h1>
      </div>
      {published && saved && <a className="text-link" href={`${siteUrl}/blog/${saved.slug}`} target="_blank" rel="noopener">Ver no site<IconExternalLink aria-hidden="true" size={16} stroke={1.75} /><span className="sr-only"> (abre em nova aba)</span></a>}
    </header>

    {message && <div className={message.kind === 'ok' ? 'notice' : 'status-error'} role={message.kind === 'ok' ? 'status' : 'alert'}>
      <p>{message.text}</p>
      {message.conflict && <button className="button button-secondary" type="button" onClick={() => { setSaved(message.conflict!); setForm(formOf(message.conflict!)); setMessage(null) }}>Carregar a versão salva (descarta o que mudou aqui)</button>}
    </div>}
    {site && <SiteStatus version={site.version} synced={site.synced} />}
    {problems.length > 0 && <div className="error-summary" ref={summary} tabIndex={-1} role="alert" aria-labelledby="erros-titulo">
      <h2 id="erros-titulo">Antes de {verb}, corrija:</h2>
      <ul>{problems.map(item => <li key={item.field}><a href={`#campo-${item.field === 'cover' ? 'capa' : item.field}`}>{item.message}</a></li>)}</ul>
    </div>}

    <form className="editor" onSubmit={event => { event.preventDefault(); void save(status) }} noValidate>
      <div className="field field-title">
        <label htmlFor="campo-title">Título</label>
        <input {...field('title')} maxLength={160} autoComplete="off" />
        <FieldError field="title" text={problem('title')} />
      </div>

      <section className="editor-details" aria-label="Dados do post">
        <div className="field">
          <label htmlFor="campo-slug">Endereço</label>
          <div className="slug-input"><span aria-hidden="true">/blog/</span><input {...field('slug')} onChange={event => { setSlugTouched(true); set('slug', event.target.value) }} readOnly={slugLocked} autoComplete="off" spellCheck={false} /></div>
          <p className="field-help" id="ajuda-slug">{slugLocked ? 'Fixo depois da primeira publicação, para não quebrar links.' : 'Sai do título. Pode mudar até a primeira publicação.'}</p>
          <FieldError field="slug" text={problem('slug')} />
        </div>
        <div className="field">
          <label htmlFor="campo-author">Autor</label>
          <input {...field('author')} autoComplete="off" />
          <p className="field-help" id="ajuda-author">Aparece como “Por …” no post.</p>
          <FieldError field="author" text={problem('author')} />
        </div>
        <div className="field">
          <label htmlFor="campo-author_instagram">Instagram de quem escreveu <span className="field-optional">(opcional)</span></label>
          <div className="slug-input"><span aria-hidden="true">@</span><input {...field('author_instagram')} autoComplete="off" spellCheck={false} /></div>
          <p className="field-help" id="ajuda-author_instagram">Aparece ao lado do nome, com link para o perfil. Pode colar o link.</p>
          <FieldError field="author_instagram" text={problem('author_instagram')} />
        </div>
        <div className="field field-wide">
          <label htmlFor="campo-description">Resumo</label>
          <textarea {...field('description')} rows={2} />
          <p className="field-help" id="ajuda-description">Aparece na lista do blog e no Google. {form.description.length}/300</p>
          <FieldError field="description" text={problem('description')} />
        </div>
        <div className="field">
          <label htmlFor="campo-date">Data</label>
          <input {...field('date')} type="date" />
          <p className="field-help" id="ajuda-date">A data mostrada no post e na ordem da lista.</p>
          <FieldError field="date" text={problem('date')} />
        </div>
        <div className="field">
          <label htmlFor="campo-tags">Temas</label>
          <input {...field('tags')} autoComplete="off" />
          <p className="field-help" id="ajuda-tags">Separe com vírgula. Até 10.</p>
          <FieldError field="tags" text={problem('tags')} />
        </div>
        <Cover form={form} postId={saved?.id} mediaBase={mediaBase} problem={problem('cover')} altProblem={problem('cover_alt')} onChange={(cover, alt) => setForm(current => ({ ...current, cover, cover_alt: alt ?? current.cover_alt }))} altField={field('cover_alt')} />
        <SeoFields form={form} field={field} problem={problem} />
      </section>

      <section className="editor-body" aria-labelledby="texto-titulo">
        <div className="editor-body-head">
          <h2 id="texto-titulo">Texto</h2>
          <div className="periods editor-tabs" role="group" aria-label="Mostrar">
            <button type="button" aria-pressed={panes.editor} disabled={panes.editor && !panes.preview} title={panes.editor && !panes.preview ? 'Pelo menos um fica aberto' : undefined} onClick={() => togglePane('editor')}>Editor</button>
            <button type="button" aria-pressed={panes.preview} disabled={panes.preview && !panes.editor} title={panes.preview && !panes.editor ? 'Pelo menos um fica aberto' : undefined} onClick={() => togglePane('preview')}>Prévia</button>
          </div>
        </div>
        {/* Os dois ficam montados (o editor guarda o desfazer); fechar só esconde. */}
        <div className={`editor-panes${panes.editor && panes.preview ? ' editor-panes-both' : ''}`}>
          <div className="editor-pane" hidden={!panes.editor}>
            {/* O endereço do bucket chegou depois (post recém-criado): o editor nasce de novo, com o texto atual. */}
            <TextEditor key={mediaBase ?? 'sem-bucket'} value={form.body} cover={form.cover} postId={saved?.id} mediaBase={mediaBase} onChange={value => set('body', value)} problem={problem('body')} />
          </div>
          <div className="editor-pane" hidden={!panes.preview}>
            <Preview form={form} status={status} mediaBase={mediaBase} />
          </div>
        </div>
      </section>

      <div className="editor-actions">
        <p className="editor-state" role="status">{busy ? (busy === 'delete' ? 'Excluindo…' : 'Salvando…') : dirty ? 'Mudanças sem salvar' : saved ? 'Tudo salvo' : ''}</p>
        {published
          ? <>
            <button className="button button-secondary" type="button" disabled={busy !== null} onClick={() => void save('draft')}>{busy === 'unpublish' ? 'Voltando…' : 'Voltar para rascunho'}</button>
            <button className="button button-primary" type="submit" disabled={busy !== null}>{busy === 'save' ? 'Salvando…' : 'Salvar e atualizar o site'}</button>
          </>
          : <>
            <button className="button button-secondary" type="submit" disabled={busy !== null}>{busy === 'save' ? 'Salvando…' : 'Salvar rascunho'}</button>
            <button className="button button-primary" type="button" disabled={busy !== null} onClick={() => void save('published')}>{busy === 'publish' ? 'Publicando…' : 'Publicar'}</button>
          </>}
      </div>
    </form>

    {saved && <section className="danger-zone" aria-labelledby="excluir-titulo">
      <h2 id="excluir-titulo">Excluir post</h2>
      {confirmDelete
        ? <div className="danger-confirm" role="group" aria-label="Confirmar exclusão">
          <p>{published ? 'O post sai do admin e do site. Não dá para desfazer.' : 'O rascunho sai do admin. Não dá para desfazer.'}</p>
          <button className="button button-danger" type="button" disabled={busy !== null} onClick={() => void remove()}>{busy === 'delete' ? 'Excluindo…' : 'Excluir de vez'}</button>
          <button className="button button-secondary" type="button" disabled={busy !== null} onClick={() => setConfirmDelete(false)}>Cancelar</button>
        </div>
        : <button className="button button-small button-danger-outline" type="button" onClick={() => setConfirmDelete(true)}>Excluir este post</button>}
    </section>}

    {blocker.state === 'blocked' && <div className="leave-prompt" role="alertdialog" aria-modal="false" aria-labelledby="sair-titulo">
      <p id="sair-titulo">Sair sem salvar? As mudanças deste post se perdem.</p>
      <button className="button button-secondary" type="button" onClick={() => blocker.reset()} autoFocus>Continuar editando</button>
      <button className="button button-danger" type="button" onClick={() => blocker.proceed()}>Sair sem salvar</button>
    </div>}
  </>
}

// Problemas do navegador e os que a API devolveu, um por campo (a API pode saber de algo a mais).
function mergeProblems(local: BlogProblem[], server: BlogProblem[]): BlogProblem[] {
  return [...local, ...server.filter(item => !local.some(other => other.field === item.field))]
}

function FieldError({ field, text }: { field: string; text?: string }) {
  return text ? <p className="field-error" id={`erro-${field}`}>{text}</p> : null
}

type AltField = { id: string; value: string; onChange: (event: ChangeEvent<HTMLInputElement>) => void; 'aria-invalid'?: boolean; 'aria-describedby'?: string }

function Cover({ form, postId, mediaBase, problem, altProblem, onChange, altField }: { form: Form; postId?: string; mediaBase: string | null; problem?: string; altProblem?: string; onChange: (cover: string | null, alt?: string) => void; altField: AltField }) {
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false })
  const [gallery, setGallery] = useState(false)
  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setState({ busy: true })
    try {
      const { path } = await uploadImage(file)
      onChange(path)
      setState({ busy: false })
    } catch (error) {
      setState({ busy: false, error: apiMessage(error) })
    }
  }
  return <div className="field field-wide cover-field">
    <span className="field-label" id="capa-rotulo">Capa <span className="field-optional">(opcional)</span></span>
    <div className="cover-row">
      {form.cover && <img className="cover-thumb" src={mediaUrl(form.cover, mediaBase)} alt="" width="160" height="107" />}
      <div className="cover-actions">
        <label className="button button-secondary file-button" aria-describedby="capa-rotulo">
          <IconPhoto aria-hidden="true" size={18} stroke={1.75} />{state.busy ? 'Enviando…' : form.cover ? 'Trocar capa' : 'Enviar capa'}
          <input id="campo-capa" className="sr-only" type="file" accept={acceptedImages} disabled={state.busy} onChange={event => void pick(event)} />
        </label>
        <button className="button button-secondary" type="button" disabled={state.busy} onClick={() => setGallery(true)}><IconLibraryPhoto aria-hidden="true" size={18} stroke={1.75} />Escolher da galeria</button>
        {form.cover && <button className="text-button" type="button" onClick={() => onChange(null, '')}>Remover capa</button>}
      </div>
    </div>
    {gallery && <ImageGallery purpose="cover" postId={postId} current={imagePathsIn(form.body, form.cover)} onPick={image => onChange(image.path)} onClose={() => setGallery(false)} />}
    <p className="field-help" role="status">{state.error ?? (state.busy ? 'Reduzindo e enviando a imagem…' : 'Ela é reduzida e convertida para WebP antes de subir.')}</p>
    {problem && <p className="field-error">{problem}</p>}
    {form.cover && <div className="field">
      <label htmlFor="campo-cover_alt">Descrição da capa</label>
      <input {...altField} autoComplete="off" />
      <p className="field-help" id="ajuda-cover_alt">Para quem não vê a imagem: o que ela mostra.</p>
      {altProblem && <p className="field-error" id="erro-cover_alt">{altProblem}</p>}
    </div>}
  </div>
}

// Google e compartilhamento (2026-10-23): opcionais; em branco, valem o título e o resumo. A prévia mostra o resultado
// da busca como o Google costuma cortar (cerca de 60 caracteres no título, com " — KeyToTwo", e 155 na descrição).
type FieldAttrs = { id: string; onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void; 'aria-invalid'?: boolean; 'aria-describedby'?: string }
const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1).trimEnd()}…` : text)

function SeoFields({ form, field, problem }: { form: Form; field: (key: 'seo_title' | 'seo_description') => FieldAttrs; problem: (key: Field) => string | undefined }) {
  const [open, setOpen] = useState(() => Boolean(form.seo_title || form.seo_description))
  const shown = open || Boolean(problem('seo_title') || problem('seo_description'))
  const title = blogPageTitle(form.seo_title || form.title || 'Sem título')
  const description = form.seo_description || form.description
  const long = (count: number, ideal: number) => (count > ideal ? ` Passou de ${ideal}: o Google deve cortar o fim.` : '')
  return <details className="field-wide seo-box" open={shown} onToggle={event => setOpen(event.currentTarget.open)}>
    <summary>Google e compartilhamento <span className="field-optional">(opcional)</span></summary>
    <div className="seo-grid">
      <div className="field">
        <label htmlFor="campo-seo_title">Título no Google</label>
        <input {...field('seo_title')} value={form.seo_title} placeholder={form.title} maxLength={BLOG_LIMITS.seoTitle} autoComplete="off" />
        <p className="field-help" id="ajuda-seo_title">Em branco, usa o título do post. O Google mostra {title.length}/{SEO_IDEAL.title} caracteres.{long(title.length, SEO_IDEAL.title)}</p>
        <FieldError field="seo_title" text={problem('seo_title')} />
      </div>
      <div className="field">
        <label htmlFor="campo-seo_description">Descrição no Google</label>
        <textarea {...field('seo_description')} value={form.seo_description} placeholder={form.description} rows={3} maxLength={BLOG_LIMITS.seoDescription} />
        <p className="field-help" id="ajuda-seo_description">Em branco, usa o resumo. {description.length}/{SEO_IDEAL.description} caracteres.{long(description.length, SEO_IDEAL.description)}</p>
        <FieldError field="seo_description" text={problem('seo_description')} />
      </div>
      <div className="google-preview" role="group" aria-label="Prévia no Google">
        <p className="google-url">keytotwo.com.br › blog › {form.slug || 'endereco-do-post'}</p>
        <p className="google-title">{cut(title, SEO_IDEAL.title)}</p>
        <p className="google-description">{description ? cut(description, SEO_IDEAL.description) : 'O resumo do post aparece aqui.'}</p>
        <p className="field-help">Ao compartilhar (WhatsApp, redes), vão este título, esta descrição e a capa.</p>
      </div>
    </div>
  </details>
}

// Prévia com as classes do blog do site (src/blog.css): o post como vai aparecer, imagens vindas do bucket.
function Preview({ form, status, mediaBase }: { form: Form; status: Status; mediaBase: string | null }) {
  const body = useDeferredValue(form.body)
  const tags = form.tags.split(',').map(tag => tag.trim()).filter(Boolean)
  const instagram = instagramHandle(form.author_instagram)
  // tabIndex: a prévia rola sozinha, então precisa receber foco para rolar pelo teclado.
  return <section className="preview" aria-label="Prévia do post" tabIndex={0}>
    <article className="blog-post">
      <PostHeader draft={status === 'draft'} date={/^\d{4}-\d{2}-\d{2}$/.test(form.date) ? form.date : undefined} readingMinutes={readingMinutesOf(body)}
        author={form.author.trim()} authorInstagram={isInstagramHandle(instagram) ? instagram : ''} title={<p className="preview-title">{form.title || 'Sem título'}</p>} description={form.description} tags={tags} />
      {form.cover && <img className="blog-post-cover" src={mediaUrl(form.cover, mediaBase)} alt={form.cover_alt} width="1200" height="800" />}
      {/* Só o HTML do markdown-it com HTML cru desligado, como no site. */}
      {body.trim() ? <div className="blog-prose" dangerouslySetInnerHTML={{ __html: renderMarkdown(body, mediaBase) }} /> : <p className="preview-empty">O texto aparece aqui enquanto você escreve.</p>}
    </article>
  </section>
}
