import { useEffect, useRef, useState, type CSSProperties } from 'react'

// Uma tela do app em movimento, recortada na parte que o cartão descreve (README do kit, "Telas em movimento",
// 2026-11-30). O vídeo começa no print (o pôster), sem som e sem controles; nada dele baixa antes de tocar
// (preload="none"). O pôster só entra quando o grupo de cartões chega perto da tela, como as imagens lazy de antes: no
// HTML, o navegador baixaria os 11 pôsteres de uma vez.
// - Computador (mouse): toca com o mouse em cima do cartão inteiro; ao sair, pausa e volta ao começo (igual ao pôster).
// - Celular: toca a tela que está pelo menos 60% à vista; fora disso, pausa e volta ao começo.
// - Um vídeo de cada vez, nos dois casos. Com "reduzir movimento", não toca: fica o print.
// O recorte: a janela começa na linha `top` do print (720 × 1566), escolhida em src/content/app-waitlist.ts; a altura
// vem do CSS (--shot-h, em src/app-waitlist.css) e a borda de baixo do cartão corta o resto.

let current: HTMLVideoElement | null = null

function play(video: HTMLVideoElement) {
  if (current && current !== video) stop(current)
  current = video
  video.muted = true
  video.preload = 'auto'
  video.play().catch(() => undefined)
}

function stop(video: HTMLVideoElement) {
  video.pause()
  if (video.currentTime) video.currentTime = 0
  if (current === video) current = null
}

// Celular: um observador para todas as telas; toca a mais à vista (a partir de 60%) e, no empate, a mais perto do meio
// da tela. Observa a caixa do recorte (o vídeo inteiro é mais alto que ela), e o carrossel também corta pelos lados.
const seen = new Map<Element, { ratio: number; middle: number; video: HTMLVideoElement }>()
let watcher: IntersectionObserver | null = null

function pick(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    const shot = seen.get(entry.target)
    if (!shot) continue
    shot.ratio = entry.isIntersecting ? entry.intersectionRatio : 0
    shot.middle = Math.abs(entry.boundingClientRect.top + entry.boundingClientRect.height / 2 - window.innerHeight / 2)
  }
  let best: { ratio: number; middle: number; video: HTMLVideoElement } | null = null
  for (const shot of seen.values()) {
    if (shot.ratio < .6) continue
    if (!best || shot.ratio > best.ratio + .05 || (Math.abs(shot.ratio - best.ratio) <= .05 && shot.middle < best.middle)) best = shot
  }
  if (best) { if (best.video !== current) play(best.video) } else if (current) stop(current)
}

function watch(box: Element, video: HTMLVideoElement) {
  watcher ??= new IntersectionObserver(pick, { threshold: [0, .2, .4, .6, .7, .8, .9, 1] })
  seen.set(box, { ratio: 0, middle: Infinity, video })
  watcher.observe(box)
  return () => { watcher?.unobserve(box); seen.delete(box) }
}

export function AppShot({ poster, clip, label, top = 0 }: { poster: string; clip: string; label: string; top?: number }) {
  const box = useRef<HTMLDivElement>(null)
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
    let release: () => void
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const card = element.closest('.app-feature, .app-more-card') ?? element
      const enter = () => play(player), leave = () => stop(player)
      card.addEventListener('mouseenter', enter)
      card.addEventListener('mouseleave', leave)
      release = () => { card.removeEventListener('mouseenter', enter); card.removeEventListener('mouseleave', leave) }
    } else {
      release = watch(element, player)
    }
    return () => { release(); stop(player) }
  }, [])

  return <div ref={box} className="app-shot" style={{ '--shot-top': top } as CSSProperties}>
    <video ref={video} src={clip} poster={near ? poster : undefined} width={540} height={1174} muted playsInline loop preload="none" aria-label={label} />
  </div>
}
