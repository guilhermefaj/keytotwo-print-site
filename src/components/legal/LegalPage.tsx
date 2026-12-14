import { Fragment } from 'react'
import { Link } from 'react-router'
import type { LegalBlock, LegalContent } from '../../content/legal'
import { BackLink } from '../ui/BackLink'

// **negrito** e [link](/caminho) dentro do texto; o resto sai como está.
function Inline({ text }: { text: string }) {
  return text.split(/(\*\*.+?\*\*|\[[^\]]+\]\([^)]+\))/).map((piece, index) => {
    const link = piece.match(/^\[(.+)\]\((.+)\)$/)
    if (link) return <Link key={index} className="inline-link" to={link[2]}>{link[1]}</Link>
    return piece.startsWith('**') ? <strong key={index}>{piece.slice(2, -2)}</strong> : piece
  })
}

// Um bloco string é um parágrafo; uma lista de strings, uma lista com marcadores.
function Blocks({ blocks }: { blocks: readonly LegalBlock[] }) {
  return blocks.map(block => typeof block === 'string'
    ? <p key={block}><Inline text={block} /></p>
    : <ul key={block.join('|')} className="legal-list">{block.map(item => <li key={item}><Inline text={item} /></li>)}</ul>)
}

// Texto jurídico versionado: versão e data no topo, índice das seções e, no fim, os outros documentos.
export function LegalPage({ content }: { content: LegalContent }) {
  return <main id="conteudo" tabIndex={-1} className="reading-page content-width">
    <BackLink to="/">Voltar ao início</BackLink>
    <h1>{content.title}</h1>
    <p className="field-help"><time dateTime={content.version}>{content.versionLabel}</time></p>
    <p className="reading-intro">{content.intro}</p>
    <nav aria-label="Nesta página"><ol className="legal-index">{content.sections.map(section => <li key={section.id}><a className="inline-link" href={`#${section.id}`}>{section.title}</a></li>)}</ol></nav>
    {content.sections.map(section => <section key={section.id}><h2 id={section.id} tabIndex={-1}>{section.title}</h2>
      <Blocks blocks={section.paragraphs} />
      {/* As partes de uma seção (App KeyToTwo, 2026-12-01), cada uma com o subtítulo. */}
      {section.parts?.map(part => <Fragment key={part.title}><h3 className="legal-part">{part.title}</h3><Blocks blocks={part.paragraphs} /></Fragment>)}
    </section>)}
    <nav className="legal-links" aria-label="Outras informações"><Link to="/termos">Termos de uso</Link><Link to="/reembolsos">Política de reembolso</Link><Link to="/privacidade">Privacidade</Link><Link to="/excluir-conta">Excluir conta do app</Link><Link to="/ajuda#contato">Atendimento</Link></nav>
  </main>
}
