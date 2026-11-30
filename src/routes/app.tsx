import { AppMore } from '../components/app/AppMore'
import { WaitlistForm } from '../components/app/WaitlistForm'
import { appFaq, appFeatures, appHero, appKito, appKitoBand, appStickers, appWaitlist } from '../content/app-waitlist'

// keytotwo.com.br/app (responsável, 2026-11-30): apresenta o app KeyToTwo, que chega em janeiro de 2027, e leva à lista
// de espera (#lista). Kit site/waitlist/ do repositório keytotwo-app. Regras da marca: o Kito sempre sobre branco, sem
// forma colorida atrás; cortado só pela borda de um cartão; sempre nítido (.ktt-pixel); nunca de frente com olhos de
// coração. Com "reduzir movimento", o Kito animado vira a pose parada (o <source> com a media query, sem JavaScript).
function Kito({ kito, className, alt = '', eager = false }: { kito: { motion: string; still: string }; className: string; alt?: string; eager?: boolean }) {
  return <picture>
    <source srcSet={kito.still} media="(prefers-reduced-motion: reduce)" />
    <img className={`ktt-pixel ${className}`} src={kito.motion} width={512} height={512} alt={alt} loading={eager ? undefined : 'lazy'} decoding="async" />
  </picture>
}

export default function AppPage() {
  return <main id="conteudo" tabIndex={-1} className="app-page">
    <section className="app-hero" aria-labelledby="app-titulo">
      <div className="content-width app-hero-grid">
        <div className="app-hero-copy">
          <p className="app-badge">{appHero.badge}</p>
          <h1 id="app-titulo">{appHero.title} <mark>{appHero.highlight}</mark></h1>
          <p className="app-lead">{appHero.lead}</p>
          <div className="app-actions">
            <a className="ktt-button" href="#lista">{appHero.primary}</a>
            <a className="ktt-button ktt-button--light" href="#lista">{appHero.group}</a>
          </div>
          <p className="app-note">{appHero.note}</p>
        </div>
        <div className="app-hero-art" aria-hidden="true">
          <img className="app-phone" src={appHero.screen.src} width={720} height={1565} alt="" fetchPriority="high" decoding="async" />
          <img className="ktt-pixel app-star" src={appHero.star} width={192} height={192} alt="" decoding="async" />
          <Kito kito={appKito.wave} className="app-hero-kito" eager />
        </div>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-casas">
      <div className="content-width">
        <div className="section-heading">
          <p className="app-eyebrow">{appFeatures.eyebrow}</p>
          <h2 id="app-casas">{appFeatures.title}</h2>
          <p>{appFeatures.text}</p>
        </div>
        <div className="app-features">
          {appFeatures.items.map(item => <article key={item.id} className={`app-feature app-feature-${item.id}`}>
            <p className="app-tag">{item.tag}</p>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <img src={item.src} width={720} height={1565} alt={item.alt} loading="lazy" decoding="async" />
          </article>)}
        </div>
      </div>
    </section>

    <AppMore />

    <section className="page-section app-section app-stickers-section" aria-labelledby="app-figurinhas">
      <div className="content-width">
        <div className="section-heading app-centered">
          <h2 id="app-figurinhas">{appStickers.title}</h2>
          <p>{appStickers.text}</p>
        </div>
        <ul className="app-stickers">
          {appStickers.items.map(item => <li key={item.file} className={`app-sticker app-cat-${item.category}`}>
            <img src={item.src} width={512} height={512} alt="" loading="lazy" decoding="async" />
          </li>)}
        </ul>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-kito">
      <div className="content-width app-kito-band">
        <Kito kito={appKito.sparkle} className="app-kito-big" alt={appKitoBand.alt} />
        <div>
          <p className="app-eyebrow">{appKitoBand.eyebrow}</p>
          <h2 id="app-kito">{appKitoBand.title}</h2>
          <p className="app-kito-text">{appKitoBand.text}</p>
          <div className="app-poses" aria-hidden="true">
            {appKitoBand.poses.map(src => <img key={src} className="ktt-pixel" src={src} width={512} height={512} alt="" loading="lazy" decoding="async" />)}
          </div>
        </div>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-lista">
      <div className="content-width">
        <div className="app-cta" id="lista">
          <Kito kito={appKito.megaphone} className="app-cta-kito" />
          <div className="app-cta-body">
            <h2 id="app-lista">{appWaitlist.title}</h2>
            <p className="app-cta-text">{appWaitlist.text}</p>
            <WaitlistForm />
          </div>
        </div>
      </div>
    </section>

    <section className="page-section app-section app-faq-section" aria-labelledby="app-perguntas">
      <div className="content-width">
        <h2 id="app-perguntas" className="sr-only">{appFaq.title}</h2>
        <div className="app-faq">
          {appFaq.items.map(item => <div key={item.question}><h3>{item.question}</h3><p>{item.answer}</p></div>)}
        </div>
      </div>
    </section>
  </main>
}
