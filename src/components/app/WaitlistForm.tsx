import { useEffect, useRef, useState, type FormEvent } from 'react'
import { appWaitlist } from '../../content/app-waitlist'
import { api } from '../../lib/api'
import { readReferral } from '../../lib/referral'
import { readWaitlist, waitlistHoneypot, waitlistOrigin, waitlistOriginKeys, type WaitlistField } from '../../../supabase/functions/_shared/waitlist-rules'

// Formulário da lista de espera do app (keytotwo.com.br/app#lista, 2026-11-30). Confere os campos com as mesmas regras
// da api (waitlist-rules.ts) antes de enviar e grava pelo POST /app-waitlist. Depois do cadastro, dá lugar à
// confirmação e ao convite do grupo do WhatsApp, que só a api conhece (segredo da função).
type Values = { name: string; email: string; platform: string; together: string; consent: boolean; [waitlistHoneypot]: string }
const empty: Values = { name: '', email: '', platform: '', together: '', consent: false, [waitlistHoneypot]: '' }

// De onde a pessoa chegou: a URL desta página vence o que o site guardou da chegada (src/lib/referral.ts, 30 dias).
function origin() {
  const url = new URL(window.location.href)
  const fromUrl = Object.fromEntries(waitlistOriginKeys.flatMap(key => {
    const value = url.searchParams.get(key === 'partner' ? 'p' : key)
    return value ? [[key, value]] : []
  }))
  return waitlistOrigin({ ...(readReferral() ?? {}), ...fromUrl })
}

const fieldId = (field: WaitlistField) => `lista-${field}`
const errorId = (field: WaitlistField) => `lista-${field}-erro`

export function WaitlistForm() {
  const [values, setValues] = useState<Values>(empty)
  const [invalid, setInvalid] = useState<WaitlistField | null>(null)
  const [sending, setSending] = useState(false)
  const [failed, setFailed] = useState(false)
  const [done, setDone] = useState<{ communityUrl: string | null } | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const doneTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (done) doneTitle.current?.focus() }, [done])

  const set = <K extends keyof Values>(key: K, value: Values[K]) => {
    setValues(current => ({ ...current, [key]: value }))
    if (invalid === key) setInvalid(null)
    setFailed(false)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (sending) return
    const read = readWaitlist({ ...values })
    if ('field' in read) {
      setInvalid(read.field)
      const target = read.field === 'platform' ? form.current?.querySelector<HTMLInputElement>('input[name="platform"]') : document.getElementById(fieldId(read.field))
      target?.focus()
      return
    }
    setInvalid(null)
    setFailed(false)
    setSending(true)
    try {
      const result = await api<{ community_url: string | null }>('/app-waitlist', {
        method: 'POST',
        public: true,
        body: { ...read.entry, consent: true, origin: origin(), [waitlistHoneypot]: values[waitlistHoneypot] },
      })
      setDone({ communityUrl: result.community_url })
    } catch {
      setFailed(true)
    } finally {
      setSending(false)
    }
  }

  const copy = appWaitlist
  if (done) return <div className="app-waitlist-done" role="status">
    <h3 ref={doneTitle} tabIndex={-1}>{copy.done.title}</h3>
    {done.communityUrl && <>
      <p>{copy.done.text}</p>
      <a className="ktt-button" href={done.communityUrl} target="_blank" rel="noopener noreferrer">{copy.done.group}</a>
    </>}
  </div>

  const describe = (field: WaitlistField) => (invalid === field ? errorId(field) : undefined)
  const error = (field: WaitlistField) => <p id={errorId(field)} className="form-error app-waitlist-error">{invalid === field ? copy.errors[field] : ''}</p>
  return <form ref={form} className="app-waitlist-form" noValidate onSubmit={submit} aria-busy={sending}>
    <div className="app-field">
      <label htmlFor={fieldId('name')}>{copy.name.label}</label>
      <input id={fieldId('name')} name="name" autoComplete="given-name" maxLength={80} placeholder={copy.name.placeholder}
        value={values.name} onChange={event => set('name', event.target.value)} aria-invalid={invalid === 'name' || undefined} aria-describedby={describe('name')} />
      {error('name')}
    </div>
    <div className="app-field">
      <label htmlFor={fieldId('email')}>{copy.email.label}</label>
      <input id={fieldId('email')} name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} maxLength={254}
        placeholder={copy.email.placeholder} value={values.email} onChange={event => set('email', event.target.value)}
        aria-invalid={invalid === 'email' || undefined} aria-describedby={describe('email')} />
      {error('email')}
    </div>
    <fieldset className="app-field" aria-describedby={describe('platform')} aria-invalid={invalid === 'platform' || undefined}>
      <legend>{copy.platform.legend}</legend>
      <div className="app-chips">
        {copy.platform.options.map(option => <label key={option.value} className="app-chip">
          <input type="radio" name="platform" value={option.value} checked={values.platform === option.value} onChange={() => set('platform', option.value)} />
          {option.label}
        </label>)}
      </div>
      {error('platform')}
    </fieldset>
    <div className="app-field">
      <label htmlFor={fieldId('together')}>{copy.together.label} <span className="app-optional">{copy.together.optional}</span></label>
      <select id={fieldId('together')} name="together" value={values.together} onChange={event => set('together', event.target.value)}
        aria-invalid={invalid === 'together' || undefined} aria-describedby={describe('together')}>
        <option value="">{copy.together.placeholder}</option>
        {copy.together.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
      </select>
      {error('together')}
    </div>
    <div className="app-field">
      <label className="app-consent">
        <input id={fieldId('consent')} type="checkbox" name="consent" checked={values.consent} onChange={event => set('consent', event.target.checked)}
          aria-invalid={invalid === 'consent' || undefined} aria-describedby={describe('consent')} />
        <span>{copy.consent}</span>
      </label>
      {error('consent')}
    </div>
    {/* Isca para robô: fora da tela, fora do teclado e do leitor de tela. Quem preenche não entra na lista. */}
    <div className="app-honeypot" aria-hidden="true">
      <label htmlFor="lista-kito">{copy.honeypot}</label>
      <input id="lista-kito" name={waitlistHoneypot} type="text" tabIndex={-1} autoComplete="off" value={values[waitlistHoneypot]} onChange={event => set(waitlistHoneypot, event.target.value)} />
    </div>
    <p className="form-error app-waitlist-error" role="alert">{failed ? copy.errors.send : ''}</p>
    <button className="ktt-button" type="submit" disabled={sending}>{sending ? copy.submitting : copy.submit}</button>
    <p className="app-waitlist-note">{copy.note} <a href={copy.privacy.href}>{copy.privacy.label}</a></p>
  </form>
}
