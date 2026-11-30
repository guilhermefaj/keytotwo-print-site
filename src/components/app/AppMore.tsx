import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { IconArrowLeft, IconArrowRight } from '@tabler/icons-react'
import { Icon } from '../ui/Icon'
import { AppShot } from './AppShot'
import { appMore, appMoreThemes, type AppMoreTheme } from '../../content/app-waitlist'

// "E tem mais" na página do app (keytotwo.com.br/app, 2026-11-30): 7 cartões em 3 temas, num trilho com scroll-snap,
// sem biblioteca. Os chips levam ao primeiro cartão do tema e acendem conforme a pessoa rola; as setas passam um cartão
// (no celular, só arrastar). O trilho também aceita as setas do teclado, Home e End, como o SnapCarousel da home.
// Posições pelo offsetLeft dos cartões (o trilho é position: relative): o primeiro cartão marca a linha de início.
interface Position { theme: AppMoreTheme; start: boolean; end: boolean }

const scrollBehavior = (): ScrollBehavior => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'

export function AppMore() {
  const track = useRef<HTMLUListElement>(null)
  const chips = useRef<HTMLDivElement>(null)
  const frame = useRef(0)
  const [position, setPosition] = useState<Position>({ theme: appMoreThemes[0].id, start: true, end: false })

  const cards = () => Array.from(track.current?.children ?? []) as HTMLElement[]

  // Só lê o trilho e grava a posição: as duas coisas não mudam entre renderizações.
  const measure = useCallback(() => {
    const element = track.current
    const list = Array.from(element?.children ?? []) as HTMLElement[]
    if (!element || !list.length) return
    const origin = list[0].offsetLeft
    const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 4
    // O tema do último cartão que já passou da linha de início; no fim do trilho, o último tema, que já está à vista
    // (o primeiro cartão dele não chega à linha de início).
    let theme = list[0].dataset.theme
    for (const card of list) if (card.offsetLeft - origin - element.scrollLeft <= 10) theme = card.dataset.theme
    if (end) theme = list.at(-1)?.dataset.theme
    const next = { theme: theme as AppMoreTheme, start: element.scrollLeft <= 4, end }
    setPosition(previous => previous.theme === next.theme && previous.start === next.start && previous.end === next.end ? previous : next)
  }, [])

  useEffect(() => {
    const element = track.current
    if (!element) return
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    const pending = frame
    return () => { observer.disconnect(); cancelAnimationFrame(pending.current) }
  }, [measure])

  // No celular, a linha de chips rola para o lado: o chip ativo vem para o meio dela. Rola só a linha, nunca a página
  // (por isso scrollTo na linha, e não scrollIntoView).
  useEffect(() => {
    const row = chips.current
    const chip = row?.querySelector<HTMLElement>('[aria-current="true"]')
    if (!row || !chip || row.scrollWidth <= row.clientWidth) return
    const offset = chip.getBoundingClientRect().left - row.getBoundingClientRect().left
    row.scrollTo({ left: Math.max(0, row.scrollLeft + offset - (row.clientWidth - chip.offsetWidth) / 2), behavior: scrollBehavior() })
  }, [position.theme])

  function onScroll() {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(measure)
  }

  function move(direction: number) {
    const [first, second] = cards()
    if (!track.current || !first || !second) return
    track.current.scrollBy({ left: direction * (second.offsetLeft - first.offsetLeft), behavior: scrollBehavior() })
  }

  function go(theme: AppMoreTheme) {
    const list = cards()
    const card = list.find(item => item.dataset.theme === theme)
    if (!track.current || !card) return
    track.current.scrollTo({ left: card.offsetLeft - list[0].offsetLeft, behavior: scrollBehavior() })
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') { event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1) }
    if (event.key === 'Home' || event.key === 'End') { event.preventDefault(); event.currentTarget.scrollTo({ left: event.key === 'Home' ? 0 : event.currentTarget.scrollWidth, behavior: 'instant' }) }
  }

  const themeName = (id: AppMoreTheme) => appMoreThemes.find(theme => theme.id === id)?.name

  return <section className="page-section app-section app-more" id="mais" aria-labelledby="app-mais">
    <div className="content-width app-more-head" data-reveal="">
      <div className="section-heading">
        <p className="app-eyebrow">{appMore.eyebrow}</p>
        <h2 id="app-mais">{appMore.title}</h2>
      </div>
      <div className="app-more-arrows">
        <button type="button" className="app-more-arrow" aria-label={appMore.previous} aria-controls="mais-cartoes" aria-disabled={position.start} onClick={() => move(-1)}><Icon component={IconArrowLeft} size={24} stroke={2.25} /></button>
        <button type="button" className="app-more-arrow" aria-label={appMore.next} aria-controls="mais-cartoes" aria-disabled={position.end} onClick={() => move(1)}><Icon component={IconArrowRight} size={24} stroke={2.25} /></button>
      </div>
    </div>
    <div ref={chips} className="content-width app-more-chips" role="group" aria-label={appMore.themesLabel} data-reveal="">
      {appMoreThemes.map(theme => <button key={theme.id} type="button" className="app-more-chip" aria-controls="mais-cartoes" aria-current={position.theme === theme.id ? 'true' : undefined} onClick={() => go(theme.id)}>{theme.name}</button>)}
    </div>
    <ul className="app-more-track" id="mais-cartoes" ref={track} tabIndex={0} aria-label={appMore.trackLabel} onScroll={onScroll} onKeyDown={onKeyDown}>
      {appMore.items.map(item => <li key={item.file} className={`app-more-card app-more-${item.theme}`} data-theme={item.theme} data-reveal="fade">
        <p className="app-more-tag"><span>{themeName(item.theme)}</span></p>
        <h3>{item.title}</h3>
        <p>{item.text}</p>
        <AppShot poster={item.src} clip={item.clip} label={item.label} top={item.top} />
      </li>)}
    </ul>
  </section>
}
