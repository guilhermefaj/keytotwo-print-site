import { useEffect, useRef } from 'react'
import { useClip } from './useClip'

// Uma tela do app em movimento num iPhone pequeno, desenhado em CSS (useClip: quando toca e quando para). Escolha do
// responsável na página de teste (2026-11-30): nas quatro casas, o celular inclinado em 3D, que fica de frente e
// cresce enquanto toca (`tilt`: no computador, com o mouse em cima, ele inclina para o lado do mouse); no "E tem mais",
// o celular saindo de baixo de um palco na cor do tema, que sobe e cresce enquanto toca (src/app-waitlist.css).
export function AppShot({ poster, clip, label, tilt = false }: { poster: string; clip: string; label: string; tilt?: boolean }) {
  const { box, video, near } = useClip<HTMLDivElement>()
  const phone = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const element = phone.current, card = element?.closest('.app-feature')
    if (!tilt || !element || !card) return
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
  }, [tilt])

  return <div ref={box} className="app-shot">
    <div ref={phone} className="app-phone">
      <div className="app-phone-screen">
        <video ref={video} src={clip} poster={near ? poster : undefined} width={540} height={1174} muted playsInline preload="none" aria-label={label} />
      </div>
    </div>
  </div>
}
