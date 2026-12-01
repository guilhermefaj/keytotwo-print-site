import { useEffect, useRef, type CSSProperties } from 'react'
import { useClip } from '../components/app/useClip'
import { appFeatures } from '../content/app-waitlist'

// Página de teste (responsável, 2026-11-30): cinco jeitos de mostrar as telas do app nos cartões de /app, para ele
// escolher um. Fora da busca (não está em publicPages). Todas tocam como em /app (mouse em cima no computador; a mais à
// vista no celular; uma de cada vez) e, enquanto tocam, a tela cresce (.is-live, em src/app-telas.css). Depois da
// escolha, a opção vai para /app e para o carrossel "E tem mais", e esta página sai.

type Item = typeof appFeatures.items[number]

const options = [
  { name: 'Celular inteiro', text: 'A tela toda num iPhone pequeno, como no topo da página. Mostra tudo, mas as letras ficam miúdas.' },
  { name: 'Celular espiando', text: 'Um iPhone maior, do topo da tela para baixo, cortado pela borda do cartão. Ao tocar, sobe e mostra mais.' },
  { name: 'Celular inclinado', text: 'O iPhone de lado, em 3D. No computador ele acompanha o mouse; ao tocar, fica de frente e cresce.' },
  { name: 'Janela inteira', text: 'Só o trecho da tela, numa janela de cantos redondos inteira dentro do cartão, sem corte na borda.' },
  { name: 'Palco colorido', text: 'A tela vem primeiro, sobre a cor da casa, e o texto embaixo. Ao tocar, a tela sobe e cresce.' },
] as const

function Tela({ variant, item }: { variant: number; item: Item }) {
  const { box, video, near } = useClip<HTMLDivElement>()
  const phone = useRef<HTMLDivElement>(null)

  // Opção 3: no computador, o celular inclina para o lado do mouse.
  useEffect(() => {
    const element = phone.current, card = element?.closest('.tela-card')
    if (variant !== 3 || !element || !card) return
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const move = (event: Event) => {
      const { clientX, clientY } = event as PointerEvent, rect = card.getBoundingClientRect()
      element.style.setProperty('--tilt-x', `${((clientY - rect.top) / rect.height - .5) * -16}deg`)
      element.style.setProperty('--tilt-y', `${((clientX - rect.left) / rect.width - .5) * 22}deg`)
    }
    const leave = () => { element.style.removeProperty('--tilt-x'); element.style.removeProperty('--tilt-y') }
    card.addEventListener('pointermove', move)
    card.addEventListener('pointerleave', leave)
    return () => { card.removeEventListener('pointermove', move); card.removeEventListener('pointerleave', leave) }
  }, [variant])

  const clip = <video ref={video} src={item.clip} poster={near ? item.src : undefined} width={540} height={1174} muted playsInline loop preload="none" aria-label={item.label} />
  const style = { '--shot-top': item.top } as CSSProperties
  if (variant <= 3) {
    return <div ref={box} className="tela-stage" style={style}>
      <div ref={phone} className="tela-grow tela-phone"><div className="tela-phone-screen">{clip}</div></div>
    </div>
  }
  return <div ref={box} className="tela-stage" style={style}>
    <div className="tela-grow tela-window">{clip}</div>
  </div>
}

export default function AppTelasPage() {
  return <main id="conteudo" tabIndex={-1} className="app-page app-telas">
    <section className="app-section tela-intro">
      <div className="content-width">
        <p className="app-eyebrow">Página de teste</p>
        <h1>Cinco jeitos de mostrar as telas</h1>
        <p className="tela-lead">No computador, passe o mouse num cartão. No celular, role a página: o cartão mais à vista toca. Nos dois, a tela cresce enquanto o vídeo toca.</p>
        <nav className="tela-jump" aria-label="Opções">
          {options.map((option, index) => <a key={option.name} href={`#opcao-${index + 1}`}>{index + 1}. {option.name}</a>)}
        </nav>
      </div>
    </section>
    {options.map((option, index) => <section key={option.name} id={`opcao-${index + 1}`} className="app-section tela-option" aria-labelledby={`opcao-${index + 1}-titulo`}>
      <div className="content-width">
        <div className="section-heading">
          <p className="app-eyebrow">Opção {index + 1}</p>
          <h2 id={`opcao-${index + 1}-titulo`}>{option.name}</h2>
          <p>{option.text}</p>
        </div>
        <div className="app-features">
          {appFeatures.items.map(item => <article key={item.id} className={`app-feature app-feature-${item.id} tela-card tela-${index + 1}`}>
            {index === 4 && <Tela variant={5} item={item} />}
            <p className="app-tag">{item.tag}</p>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
            {index < 4 && <Tela variant={index + 1} item={item} />}
          </article>)}
        </div>
      </div>
    </section>)}
  </main>
}
