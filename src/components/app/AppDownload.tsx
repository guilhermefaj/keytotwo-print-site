import { useEffect } from 'react'
import { IconDownload } from '@tabler/icons-react'
import { appDownload } from '../../content/app-waitlist'
import { Icon } from '../ui/Icon'

// Qual é o celular da pessoa (2026-12-14): marca <html data-os="ios|android"> e o CSS põe o botão desse sistema
// primeiro e em destaque. O script vem no HTML e roda antes da primeira pintura, para os botões não trocarem de lugar
// debaixo do dedo; quem chega navegando pelo site não roda o script do HTML, e a mesma marca entra pelo efeito. Sem dar
// para saber (ou no computador), fica sem marca e os dois têm o mesmo peso. O iPad se diz Mac: também fica sem.
const markDevice = `(function(){var a=navigator.userAgent,o=/iPhone|iPod/.test(a)?'ios':/Android/.test(a)?'android':'';if(o)document.documentElement.dataset.os=o})()`
export function DeviceMark() {
  useEffect(() => {
    const agent = navigator.userAgent
    const os = /iPhone|iPod/.test(agent) ? 'ios' : /Android/.test(agent) ? 'android' : ''
    if (os) document.documentElement.dataset.os = os
  }, [])
  return <script dangerouslySetInnerHTML={{ __html: markDevice }} />
}

// Os dois botões de baixar o app (beta aberto, 2026-12-14): links comuns, que funcionam sem JavaScript e no navegador
// de dentro do WhatsApp e do Instagram. Cada clique entra nas Visitas (src/lib/visits.ts) com o rótulo do botão e o
// lugar dele na página, sem dado pessoal.
export function AppDownload({ place }: { place: string }) {
  return <div className="app-download">
    <div className="app-download-buttons">
      {appDownload.options.map(option => <a key={option.os} className={`ktt-button app-download-${option.os}`} href={option.href} data-medir={`${option.label} (${place})`}>
        <Icon component={IconDownload} size={20} stroke={2.25} />{option.label}
      </a>)}
    </div>
    <p className="app-note">{appDownload.note}</p>
  </div>
}
