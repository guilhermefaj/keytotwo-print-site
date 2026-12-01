import { useEffect, useRef, useState } from 'react'
import type { KitoArt } from '../../content/app-waitlist'

// O Kito animado da página do app (keytotwo.com.br/app). A tira de 9 quadros do kit anima por CSS (.kito-* em
// src/app-waitlist.css): 3 vezes quando ele aparece na tela, e para na pose de descanso (o responsável não quis o loop
// infinito, 2026-11-30). Passar o mouse ou tocar nele faz o Kito pular e acenar de novo; `cheer` faz o mesmo de fora
// (o cadastro na lista). Com "reduzir movimento", só a pose parada, sem pulo. Regras da marca: sempre sobre branco e
// nítido (.ktt-pixel também vale para a imagem de fundo).
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// Pulinho com achatar e esticar, a partir dos pés.
const hop: Keyframe[] = [
  { transform: 'translateY(0) scale(1, 1)' },
  { transform: 'translateY(0) scale(1.08, .9)', offset: .18 },
  { transform: 'translateY(-10%) scale(.94, 1.08)', offset: .5 },
  { transform: 'translateY(0) scale(1.05, .95)', offset: .82 },
  { transform: 'translateY(0) scale(1, 1)' },
]

function jump(element: HTMLElement) {
  element.animate(hop, { duration: 460, easing: 'ease-out' })
}

// Recomeça a animação dos quadros; false se ela ainda não começou (o Kito não apareceu na tela).
function restart(element: HTMLElement, onlyIfStopped: boolean) {
  const frames = element.getAnimations().filter(animation => animation instanceof CSSAnimation && animation.animationName === 'kito-frames')
  if (!frames.length) return false
  if (onlyIfStopped && frames.some(animation => animation.playState === 'running')) return true
  for (const animation of frames) { animation.cancel(); animation.play() }
  return true
}

export function Kito({ art, className, label, eager = false, cheer = 0 }: { art: KitoArt; className: string; label?: string; eager?: boolean; cheer?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  // `near` carrega a tira (perto da tela); `playing` liga a animação (na tela, com a tira já decodificada).
  const [near, setNear] = useState(eager)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (!element) return
    let active = true
    const nearby = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); nearby.disconnect() } }, { rootMargin: '600px 0px' })
    const inView = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      inView.disconnect()
      if (reduced()) return
      const image = new Image()
      image.src = art.strip
      image.decode().catch(() => undefined).then(() => {
        if (!active) return
        setPlaying(true)
        jump(element)
      })
    }, { threshold: .5 })
    nearby.observe(element)
    inView.observe(element)
    return () => { active = false; nearby.disconnect(); inView.disconnect() }
  }, [art.strip])

  useEffect(() => {
    const element = ref.current
    if (!cheer || !element || reduced()) return
    if (!restart(element, false)) setPlaying(true)
    jump(element)
  }, [cheer])

  function poke(onlyIfStopped: boolean) {
    const element = ref.current
    if (!element || reduced()) return
    const wasRunning = element.getAnimations().some(animation => animation instanceof CSSAnimation && animation.playState === 'running')
    if (onlyIfStopped && wasRunning) return
    if (!restart(element, onlyIfStopped)) setPlaying(true)
    jump(element)
  }

  return <span ref={ref} className={['ktt-pixel', 'kito', `kito-${art.id}`, near && 'is-near', playing && 'is-playing', className].filter(Boolean).join(' ')}
    role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
    onPointerEnter={event => { if (event.pointerType === 'mouse') poke(true) }}
    onPointerDown={() => poke(false)} />
}
