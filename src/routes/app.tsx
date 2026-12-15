import { useEffect, useRef, useState } from 'react'
import { AppDownload, DeviceMark } from '../components/app/AppDownload'
import { AppMore } from '../components/app/AppMore'
import { AppShot } from '../components/app/AppShot'
import { Kito } from '../components/app/Kito'
import { WaitlistForm } from '../components/app/WaitlistForm'
import { appDownload, appFaq, appFeatures, appHero, appInvite, appKito, appKitoBand, appStickers, appWaitlist } from '../content/app-waitlist'

// keytotwo.com.br/app (responsável, 2026-11-30): apresenta o app KeyToTwo, em beta aberto desde 2026-12-14, com os
// botões de baixar no iPhone e no Android. É também o endereço do convite que uma pessoa manda ao par: logo abaixo do
// topo, os três passos de quem recebeu. O aviso do lançamento (#lista) fica no fim. Kit site/waitlist/ do repositório keytotwo-app. Regras da marca: o Kito sempre sobre branco, sem
// forma colorida atrás; cortado só pela borda de um cartão ou por um elemento por cima (o iPhone do topo); sempre
// nítido (.ktt-pixel); nunca de frente com olhos de coração. Com "reduzir movimento", nada se mexe.

// Movimento ao rolar: o que ainda está fora da tela entra subindo (data-reveal), em cascata com o que entra junto (os
// cartões do carrossel também, quando a pessoa passa até eles); o que já está na tela fica como está (sem piscar). Sem JavaScript ou com "reduzir movimento", tudo aparece
// direto. O estado escondido é só uma classe que o efeito põe e tira.
function useReveal() {
  const root = useRef<HTMLElement>(null)
  useEffect(() => {
    const page = root.current
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach((entry, order) => {
        const element = entry.target as HTMLElement
        element.style.transitionDelay = `${Math.min(order, 7) * 70}ms`
        element.classList.remove('is-waiting')
        observer.unobserve(element)
      })
    }, { rootMargin: '0px 0px -8% 0px' })
    for (const element of page.querySelectorAll<HTMLElement>('[data-reveal]')) {
      const box = element.getBoundingClientRect()
      if (box.top < window.innerHeight && box.left < window.innerWidth) continue
      element.classList.add('is-waiting')
      observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])
  return root
}

export default function AppPage() {
  const root = useReveal()
  // O cadastro no aviso do lançamento faz o Kito pular.
  const [cheer, setCheer] = useState(0)
  return <main ref={root} id="conteudo" tabIndex={-1} className="app-page">
    <DeviceMark />
    <section className="app-hero" aria-labelledby="app-titulo">
      <div className="content-width app-hero-grid">
        <div className="app-hero-copy">
          <p className="app-badge">{appHero.badge}</p>
          <h1 id="app-titulo">{appHero.title} <mark>{appHero.highlight}</mark></h1>
          <p className="app-lead">{appHero.lead}</p>
          <AppDownload place="topo" steps />
          <p className="app-note"><a href="#grupo">{appHero.group}</a>: {appHero.groupNote}</p>
        </div>
        {/* O Kito espia por trás do iPhone: a moldura escura nunca fica atrás dele. */}
        <div className="app-hero-art" aria-hidden="true">
          <img className="ktt-pixel app-star" src={appHero.star} width={192} height={192} alt="" decoding="async" />
          <Kito art={appKito.wave} className="app-hero-kito" eager />
          <div className="app-iphone">
            <img className="app-iphone-screen" src={appHero.screen.src} width={720} height={1565} alt="" fetchPriority="high" decoding="async" />
          </div>
        </div>
      </div>
    </section>

    <section className="page-section app-section app-invite" aria-labelledby="app-convite">
      <div className="content-width">
        <h2 id="app-convite">{appInvite.title}</h2>
        <ol className="app-steps">
          {appInvite.steps.map((step, index) => <li key={step}><span className="app-step-number" aria-hidden="true">{index + 1}</span>{step}</li>)}
        </ol>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-casas">
      <div className="content-width">
        <div className="section-heading" data-reveal="">
          <p className="app-eyebrow">{appFeatures.eyebrow}</p>
          <h2 id="app-casas">{appFeatures.title}</h2>
          <p>{appFeatures.text}</p>
        </div>
        <div className="app-features">
          {appFeatures.items.map(item => <article key={item.id} className={`app-feature app-feature-${item.id}`} data-reveal="">
            <p className="app-tag">{item.tag}</p>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            <AppShot poster={item.src} clip={item.clip} label={item.label} tilt />
          </article>)}
        </div>
      </div>
    </section>

    <AppMore />

    <section className="page-section app-section app-stickers-section" aria-labelledby="app-figurinhas">
      <div className="content-width">
        <div className="section-heading app-centered" data-reveal="">
          <h2 id="app-figurinhas">{appStickers.title}</h2>
          <p>{appStickers.text}</p>
        </div>
        <ul className="app-stickers">
          {appStickers.items.map(item => <li key={item.file} className={`app-sticker app-cat-${item.category}`} data-reveal="pop">
            <img src={item.src} width={512} height={512} alt="" loading="lazy" decoding="async" />
          </li>)}
        </ul>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-kito">
      <div className="content-width app-kito-band">
        <Kito art={appKito.sparkle} className="app-kito-big" label={appKitoBand.alt} />
        <div data-reveal="">
          <p className="app-eyebrow">{appKitoBand.eyebrow}</p>
          <h2 id="app-kito">{appKitoBand.title}</h2>
          <p className="app-kito-text">{appKitoBand.text}</p>
          <div className="app-poses" aria-hidden="true">
            {appKitoBand.poses.map(src => <img key={src} className="ktt-pixel" src={src} width={512} height={512} alt="" loading="lazy" decoding="async" />)}
          </div>
        </div>
      </div>
    </section>

    <section className="page-section app-section" aria-labelledby="app-baixar">
      <div className="content-width">
        <div className="app-cta app-cta-download" data-reveal="">
          <Kito art={appKito.megaphone} className="app-cta-kito" />
          <div className="app-cta-body">
            <h2 id="app-baixar">{appDownload.again.title}</h2>
            <AppDownload place="fim" />
          </div>
        </div>
      </div>
    </section>

    <section className="page-section app-section app-faq-section" aria-labelledby="app-perguntas">
      <div className="content-width">
        <h2 id="app-perguntas" className="sr-only">{appFaq.title}</h2>
        <div className="app-faq">
          {appFaq.items.map(item => <div key={item.question} data-reveal=""><h3>{item.question}</h3><p>{item.answer}</p></div>)}
        </div>
      </div>
    </section>

    <section className="page-section app-section app-launch" aria-labelledby="app-lista">
      <div className="content-width app-launch-grid" id="lista">
        <div>
          <h2 id="app-lista">{appWaitlist.title}</h2>
          <p className="app-cta-text">{appWaitlist.text}</p>
          <Kito art={appKito.thinking} className="app-launch-kito" cheer={cheer} />
        </div>
        <WaitlistForm onDone={() => setCheer(count => count + 1)} />
      </div>
    </section>
  </main>
}
