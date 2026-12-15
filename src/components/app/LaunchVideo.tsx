import { useEffect, useRef, useState } from 'react'
import { IconPlayerPauseFilled, IconPlayerPlayFilled, IconVolume, IconVolumeOff } from '@tabler/icons-react'
import { Icon } from '../ui/Icon'

// O vídeo de lançamento do app, no topo da página (responsável, 2026-12-15). Começa sozinho, sem som e em loop, quando
// pelo menos metade dele está à vista; pausa ao sair da tela (ou ao trocar de aba) e continua de onde parou. Nada do
// vídeo baixa antes de tocar (preload="none"): até lá fica a capa, que carrega com prioridade. Com "reduzir movimento",
// ou se o navegador bloquear o início, fica a capa com o botão Tocar. Não usa o useClip, que reveza as telas pequenas,
// volta ao começo ao parar e força o mudo: os dois podem tocar juntos, porque só este tem som.
export function LaunchVideo({ src, poster, label }: { src: string; poster: string; label: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  // O que a pessoa quer: tocar (o padrão, menos com "reduzir movimento") ou não, se pausou ou se o navegador bloqueou.
  const wanted = useRef(false)
  const heard = useRef(false)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(true)

  function play(video: HTMLVideoElement) {
    wanted.current = true
    // AbortError é só a pausa de quem saiu da tela antes de o vídeo carregar: ao voltar, ele toca.
    video.play().catch((error: DOMException) => { if (error.name !== 'AbortError') wanted.current = false })
  }

  useEffect(() => {
    const video = ref.current
    if (!video) return
    // O React não escreve o atributo muted no HTML; sem ele, o navegador bloqueia o início automático.
    video.muted = true
    wanted.current = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let visible = false
    const settle = () => {
      if (!visible || document.hidden) video.pause()
      else if (wanted.current && video.paused) play(video)
    }
    const observer = new IntersectionObserver(entries => {
      const { isIntersecting, intersectionRatio } = entries[entries.length - 1]
      if (!isIntersecting) visible = false
      else if (intersectionRatio >= .5) visible = true
      settle()
    }, { threshold: [0, .5] })
    observer.observe(video)
    document.addEventListener('visibilitychange', settle)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', settle); video.pause() }
  }, [])

  function togglePlay() {
    const video = ref.current
    if (!video) return
    if (video.paused) play(video)
    else { wanted.current = false; video.pause() }
  }

  function toggleSound() {
    const video = ref.current
    if (!video) return
    video.muted = !video.muted
    if (video.muted) return
    // Na primeira vez com som, do começo. Quem liga o som quer ouvir: se estava parado, toca.
    if (!heard.current) { heard.current = true; video.currentTime = 0 }
    if (video.paused) play(video)
  }

  return <div className="app-launch-video">
    <link rel="preload" as="image" href={poster} fetchPriority="high" />
    <video ref={ref} src={src} poster={poster} width={720} height={1280} muted playsInline loop preload="none" aria-label={label}
      onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onVolumeChange={event => setMuted(event.currentTarget.muted)} />
    <div className="app-launch-controls">
      <button type="button" aria-label={muted ? 'Ativar som' : 'Desativar som'} onClick={toggleSound}><Icon component={muted ? IconVolumeOff : IconVolume} size={24} /></button>
      <button type="button" aria-label={playing ? 'Pausar' : 'Tocar'} onClick={togglePlay}><Icon component={playing ? IconPlayerPauseFilled : IconPlayerPlayFilled} size={20} /></button>
    </div>
  </div>
}
