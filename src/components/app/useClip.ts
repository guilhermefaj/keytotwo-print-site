import { useEffect, useRef, useState } from 'react'

// Uma tela do app em movimento (README do kit, "Telas em movimento", 2026-11-30). O vídeo começa no print (o pôster),
// sem som e sem controles; nada dele baixa antes de tocar (preload="none"). O pôster só entra quando o grupo de cartões
// chega perto da tela, como as imagens lazy de antes: no HTML, o navegador baixaria os 11 pôsteres de uma vez.
// - Toca sozinho, no celular e no computador (responsável, 2026-11-30): as telas pelo menos 60% à vista se revezam, na
//   ordem da página, cada uma até o fim do vídeo; se só uma está à vista, ela repete. Rolando, a que está tocando segue
//   até sair da vista; aí entra a mais à vista (no empate, a mais perto do meio da tela).
// - No computador, o mouse em cima de um cartão toca a tela dele na hora (e repete enquanto o mouse estiver lá); ao
//   sair, ela termina o vídeo e o revezamento continua.
// - Um vídeo de cada vez. Ao parar, volta ao começo (igual ao pôster). Com "reduzir movimento", não toca: fica o print.
// Enquanto toca, o cartão tem a classe is-live: a tela cresce (src/app-waitlist.css).

type Clip = { video: HTMLVideoElement; card: Element; box: Element }
type Shot = { ratio: number; middle: number; clip: Clip }

let current: Clip | null = null
let hovered: Clip | null = null

function play(clip: Clip) {
  if (current && current !== clip) stop(current)
  current = clip
  clip.card.classList.add('is-live')
  clip.video.muted = true
  clip.video.preload = 'auto'
  if (clip.video.ended) clip.video.currentTime = 0
  clip.video.play().catch(() => undefined)
}

function stop(clip: Clip) {
  clip.video.pause()
  if (clip.video.currentTime) clip.video.currentTime = 0
  clip.card.classList.remove('is-live')
  if (current === clip) current = null
}

// Um observador para todas as telas. Observa a caixa da tela (que não cresce: quem cresce é o celular dentro dela),
// e o carrossel também corta pelos lados.
const seen = new Map<Element, Shot>()
let watcher: IntersectionObserver | null = null

function inView() {
  return [...seen.values()].filter(shot => shot.ratio >= .6)
    .sort((a, b) => a.clip.box.compareDocumentPosition(b.clip.box) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1)
}

function mostInView(shots: Shot[]) {
  let best: Shot | null = null
  for (const shot of shots) {
    if (!best || shot.ratio > best.ratio + .05 || (Math.abs(shot.ratio - best.ratio) <= .05 && shot.middle < best.middle)) best = shot
  }
  return best
}

// A que está tocando segue enquanto estiver à vista (ou com o mouse em cima); senão, entra a mais à vista.
function settle() {
  const shots = inView()
  if (current && (current === hovered || shots.some(shot => shot.clip === current))) return
  const best = mostInView(shots)
  if (best) play(best.clip)
  else if (current) stop(current)
}

function pick(entries: IntersectionObserverEntry[]) {
  for (const entry of entries) {
    const shot = seen.get(entry.target)
    if (!shot) continue
    shot.ratio = entry.isIntersecting ? entry.intersectionRatio : 0
    shot.middle = Math.abs(entry.boundingClientRect.top + entry.boundingClientRect.height / 2 - window.innerHeight / 2)
  }
  settle()
}

// O vídeo acabou: a vez passa para a próxima tela à vista, na ordem da página.
function next(clip: Clip) {
  if (clip !== current) return
  const shots = inView()
  const index = shots.findIndex(shot => shot.clip === clip)
  const following = clip === hovered ? null : index < 0 ? mostInView(shots) : shots[(index + 1) % shots.length]
  if (following && following.clip !== clip) play(following.clip)
  else if (clip === hovered || following) { clip.video.currentTime = 0; clip.video.play().catch(() => undefined) }
  else stop(clip)
}

function watch(clip: Clip) {
  watcher ??= new IntersectionObserver(pick, { threshold: [0, .2, .4, .6, .7, .8, .9, 1] })
  seen.set(clip.box, { ratio: 0, middle: Infinity, clip })
  watcher.observe(clip.box)
  return () => { watcher?.unobserve(clip.box); seen.delete(clip.box) }
}

// `box` é a caixa da tela (sem transform, para o quanto está à vista não mudar quando a tela cresce) e `video` é o
// vídeo dentro dela; o cartão é o .app-feature ou o .app-more-card em volta.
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
    const clip: Clip = { video: player, box: element, card: element.closest('.app-feature, .app-more-card') ?? element }
    const ended = () => next(clip)
    player.addEventListener('ended', ended)
    const unwatch = watch(clip)
    let unhover = () => {}
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const enter = () => { hovered = clip; if (current !== clip) play(clip) }
      const leave = () => { if (hovered === clip) hovered = null; settle() }
      clip.card.addEventListener('mouseenter', enter)
      clip.card.addEventListener('mouseleave', leave)
      unhover = () => { clip.card.removeEventListener('mouseenter', enter); clip.card.removeEventListener('mouseleave', leave) }
    }
    return () => {
      player.removeEventListener('ended', ended)
      unwatch()
      unhover()
      if (hovered === clip) hovered = null
      stop(clip)
    }
  }, [])

  return { box, video, near }
}
