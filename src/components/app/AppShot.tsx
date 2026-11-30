import type { CSSProperties } from 'react'

// Um print do app recortado na parte que o cartão descreve (responsável, 2026-11-30: o recorte pelo topo da tela não
// mostrava a pergunta do dia nem a jornada). A janela começa na linha `top` do arquivo (720 × 1565), escolhida em
// src/content/app-waitlist.ts num espaço vazio entre dois blocos da tela, para o corte de cima ficar limpo; a altura
// da janela vem do CSS (--shot-h, em src/app-waitlist.css) e a borda de baixo do cartão corta o resto.
export function AppShot({ src, alt, top = 0 }: { src: string; alt: string; top?: number }) {
  return <div className="app-shot" style={{ '--shot-top': top } as CSSProperties}>
    <img src={src} width={720} height={1565} alt={alt} loading="lazy" decoding="async" />
  </div>
}
