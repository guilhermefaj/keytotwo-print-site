import type { CSSProperties } from 'react'
import { useClip } from './useClip'

// Uma tela do app em movimento (useClip: quando toca e quando para). O recorte: a janela começa na linha `top` do print
// (720 × 1566), escolhida em src/content/app-waitlist.ts; a altura vem do CSS (--shot-h, em src/app-waitlist.css) e a
// borda de baixo do cartão corta o resto.
export function AppShot({ poster, clip, label, top = 0 }: { poster: string; clip: string; label: string; top?: number }) {
  const { box, video, near } = useClip<HTMLDivElement>()
  return <div ref={box} className="app-shot" style={{ '--shot-top': top } as CSSProperties}>
    <video ref={video} src={clip} poster={near ? poster : undefined} width={540} height={1174} muted playsInline loop preload="none" aria-label={label} />
  </div>
}
