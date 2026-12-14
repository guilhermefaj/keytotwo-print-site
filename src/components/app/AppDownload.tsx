import { useEffect } from 'react'
import { IconBrandAppstore, IconBrandGooglePlay } from '@tabler/icons-react'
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
// lugar dele na página, sem dado pessoal. O símbolo de cada loja (responsável, 2026-12-14) é o ícone do Tabler, e não o
// selo oficial, que é só de app publicado na App Store. `steps` mostra como instalar no iPhone, em 3 passos.
const storeIcon = { ios: IconBrandAppstore, android: IconBrandGooglePlay }
export function AppDownload({ place, steps = false }: { place: string; steps?: boolean }) {
  const { iphone } = appDownload
  return <div className="app-download">
    <div className="app-download-buttons">
      {appDownload.options.map(option => <a key={option.os} className={`ktt-button app-download-${option.os}`} href={option.href} data-medir={`${option.label} (${place})`}>
        <Icon component={storeIcon[option.os]} size={24} stroke={2} />{option.label}
      </a>)}
    </div>
    <p className="app-note">{appDownload.note}{!steps && <span className="app-iphone-only"> {iphone.short[0]}<a href={iphone.steps[0].link.href} data-medir={`${iphone.steps[0].link.label} (${place})`}>{iphone.short[1]}</a>{iphone.short[2]}</span>}</p>
    {steps && <div className="app-install">
      <h2>{iphone.title}</h2>
      <ol>
        {iphone.steps.map((step, index) => <li key={step.text}>
          <span className="app-step-number" aria-hidden="true">{index + 1}</span>
          <p>{step.text}{'link' in step && <> <a href={step.link.href} data-medir={`${step.link.label} (${place})`}>{step.link.label}</a></>}</p>
        </li>)}
      </ol>
    </div>}
  </div>
}
