import { IconMail } from '@tabler/icons-react'
import { Link } from 'react-router'
import { appAccountDeletion as text, company } from '../content/legal'
import { Icon } from '../components/ui/Icon'
import { BackLink } from '../components/ui/BackLink'

// Excluir a conta do app KeyToTwo (2026-12-01): pública, sem login. O Google Play pede um endereço na web para pedir a
// exclusão sem o app; o pedido é um e-mail para o atendimento com o assunto pronto.
const request = `mailto:${company.email}?subject=${encodeURIComponent(text.subject)}`

export default function ExcluirConta() {
  return <main id="conteudo" tabIndex={-1} className="reading-page content-width">
    <BackLink to="/">Voltar ao início</BackLink>
    <h1>{text.title}</h1>
    <section><h2 id="pelo-app" tabIndex={-1}>Pelo app (mais rápido)</h2>
      <p>{text.inApp}</p>
    </section>
    <section><h2 id="sem-o-app" tabIndex={-1}>Sem o app</h2>
      <p>Mande um e-mail para <a className="inline-link" href={request}>{company.email}</a>, do mesmo endereço da conta, com o assunto "{text.subject}". {text.answer}</p>
      <p className="delete-request"><a className="button button-primary" href={request}><Icon component={IconMail} />Pedir a exclusão por e-mail</a></p>
    </section>
    <section><h2 id="apagado" tabIndex={-1}>O que é apagado</h2>
      <ul className="legal-list">{text.deleted.map(item => <li key={item}>{item}</li>)}</ul>
    </section>
    <section><h2 id="fica" tabIndex={-1}>O que fica</h2>
      <ul className="legal-list">{text.kept.map(item => <li key={item}>{item}</li>)}</ul>
    </section>
    <section><h2 id="assinatura" tabIndex={-1}>Assinatura</h2>
      <p>{text.subscription}</p>
    </section>
    <p className="field-help delete-note">A conta da loja de jogos para imprimir é separada do app e se exclui em <Link className="inline-link" to="/conta">Minha conta</Link>. Mais detalhes na <Link className="inline-link" to="/privacidade#app">Política de privacidade</Link> e nos <Link className="inline-link" to="/termos#app">Termos de uso</Link>.</p>
  </main>
}
