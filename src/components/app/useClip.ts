import { useEffect, useRef, useState } from 'react'

// Uma tela do app em movimento, recortada na parte que o cartão descreve (README do kit, "Telas em movimento",
// 2026-11-30). O vídeo começa no print (o pôster), sem som e sem controles; nada dele baixa antes de tocar
// (preload="none"). O pôster só entra quando o grupo de cartões chega perto da tela, como as imagens lazy de antes: no
// HTML, o navegador baixaria os 11 pôsteres de uma vez.
// - Computador (mouse): toca com o mouse em cima do cartão inteiro; ao sair, pausa e volta ao começo (igual ao pôster).
// - Celular: toca a tela que está pelo menos 60% à vista; fora disso, pausa e volta ao começo.
// - Um vídeo de cada vez, nos dois casos. Com "reduzir movimento", não toca: fica o print.
// Enquanto toca, o cartão ganha a classe is-live (a página de teste /app/telas usa para a tela crescer).

type Clip = { video: HTMLVideoElement; card: Element }
let current: Clip | null = null

function play(clip: Clip) {
  if (current && current !== clip) stop(current)
  current = clip
  clip.card.classList.add('is-live')
  clip.video.muted = true
  clip.video.preload = 'auto'
  clip.video.play().catch(() => undefined)
}

function stop(clip: Clip) {
  clip.video.pause()
  if (clip.video.currentTime) clip.video.currentTime = 0
  clip.card.classList.remove('is-live')
  if (current === clip) current = null
}

// Celular: um observador para todas as telas; toca a mais à vista (a partir de 60%) e, no empate, a mais perto do meio
// da tela. Observa a caixa do recorte (o vídeo inteiro é mais alto que ela), e o carrossel também corta pelos lados.
const seen = new Map<Element, { ratio: number; middle: number; clip: Clip }>()
let watcher: IntersectionObserver | null = null

function pick(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    const shot = seen.get(entry.target)
    if (!shot) continue
    shot.ratio = entry.isIntersecting ? entry.intersectionRatio : 0
    shot.middle = Math.abs(entry.boundingClientRect.top + entry.boundingClientRect.height / 2 - window.innerHeight / 2)
  }
  let best: { ratio: number; middle: number; clip: Clip } | null = null
  for (const shot of seen.values()) {
    if (shot.ratio < .6) continue
    if (!best || shot.ratio > best.ratio + .05 || (Math.abs(shot.ratio - best.ratio) <= .05 && shot.middle < best.middle)) best = shot
  }
  if (best) { if (best.clip !== current) play(best.clip) } else if (current) stop(current)
}

function watch(box: Element, clip: Clip) {
  watcher ??= new IntersectionObserver(pick, { threshold: [0, .2, .4, .6, .7, .8, .9, 1] })
  seen.set(box, { ratio: 0, middle: Infinity, clip })
  watcher.observe(box)
  return () => { watcher?.unobserve(box); seen.delete(box) }
}

// O comportamento acima para qualquer moldura: `box` é a caixa que aparece (o celular observa ela; não pode ter
// transform, para o quanto está à vista não mudar quando a tela cresce) e `video` é o vídeo dentro dela.
export function useClip<T extends HTMLElement>() {
  const box = useRef<T>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [near, setNear] = useState(false)

  useEffect(() => {
    const element = box.current
    if (!element) return
    // O grupo (as quatro casas ou o trilho do carrossel): o trilho corta os cartões de fora pelos lados.
    const group = element.closest('.app-features, .app-more-track') ?? element
    const nearby = new IntersectionObserver(([entry]) => { if (entry.isIntersecting) { setNear(true); nearby.disconnect() } }, { rootMargin: '800px 0px' })
    nearby.observe(group)
    return () => nearby.disconnect()
  }, [])

  useEffect(() => {
    const element = box.current, player = video.current
    if (!element || !player || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const clip = { video: player, card: element.closest('.app-feature, .app-more-card') ?? element }
    let release: () => void
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const enter = () => play(clip), leave = () => stop(clip)
      clip.card.addEventListener('mouseenter', enter)
      clip.card.addEventListener('mouseleave', leave)
      release = () => { clip.card.removeEventListener('mouseenter', enter); clip.card.removeEventListener('mouseleave', leave) }
    } else {
      release = watch(element, clip)
    }
    return () => { release(); stop(clip) }
  }, [])

  return { box, video, near }
}
