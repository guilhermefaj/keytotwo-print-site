// Página do app KeyToTwo (keytotwo.com.br/app, responsável, 2026-11-30). Textos e arquivos do kit site/waitlist/ do
// repositório keytotwo-app (README e preview.html), com os mesmos nomes em /media/app. Textos curtos, uma ideia por
// linha. Desde 2026-12-14 o app está em beta aberto: a página é a de baixar o app e o destino do convite que uma pessoa
// manda ao par; a lista de espera virou o aviso do lançamento, no fim da página.
const media = (path: string) => `/media/app/${path}`
// Kit 1.3.0 do app (2026-12-20, keytotwo-app b5fe2be7): os arquivos têm os mesmos nomes de antes e /media fica 1 hora em
// cache (nginx.conf), então o ?v= faz o navegador buscar o vídeo e o pôster novos juntos, sem o vídeo novo começar no
// pôster antigo. Kit novo: trocar a data aqui.
const version = '?v=20261220'
const screen = (file: string) => media(`screens/${file}.webp${version}`)
const clip = (file: string) => media(`clips/${file}.mp4${version}`)

// O Kito animado: a tira de 9 quadros do kit (kito/motion/*_strip.webp, convertidas do PNG do kit sem perda em 2026-12-03, 100 ms por quadro), animada por CSS em
// src/app-waitlist.css (.kito-*), e a pose parada que entra no lugar com "reduzir movimento". O responsável não quis o
// loop infinito (2026-11-30): ele anima 3 vezes quando aparece na tela e para na pose de descanso. O kit não tem pose
// parada do brilho (kito_sparkle): no lugar dele entra a de comemorar, que é o que o texto da seção diz.
export const appKito = {
  wave: { id: 'wave', strip: media('kito/motion/kito_wave_strip.webp'), still: media('kito/kito_waving.webp') },
  sparkle: { id: 'sparkle', strip: media('kito/motion/kito_sparkle_strip.webp'), still: media('kito/kito_celebrating.webp') },
  megaphone: { id: 'megaphone', strip: media('kito/motion/kito_megaphone_talk_strip.webp'), still: media('kito/kito_megaphone.webp') },
  // Sem tira no kit: só a pose parada, que pula com o toque e com o cadastro (formulário do lançamento, 2026-12-14).
  thinking: { id: 'thinking', strip: media('kito/kito_thinking.webp'), still: media('kito/kito_thinking.webp') },
} as const
export type KitoArt = typeof appKito[keyof typeof appKito]

// Beta aberto (responsável, 2026-12-14): no iPhone, pelo TestFlight (o app ainda não está na App Store, então nada de
// selo oficial); no Android, pelo teste aberto da Play Store. `medir` é o rótulo do clique nas Visitas (src/lib/visits.ts).
export const appDownload = {
  options: [
    { os: 'ios', label: 'Baixar no iPhone', href: 'https://testflight.apple.com/join/rVUXVQfQ' },
    { os: 'android', label: 'Baixar no Android', href: 'https://play.google.com/store/apps/details?id=br.com.keytotwo.app' },
  ],
  note: 'Grátis para baixar.',
  // O TestFlight é um app à parte, que a pessoa instala antes, e a página do convite dele é em inglês: o passo a passo
  // fica logo abaixo dos botões do topo (responsável, 2026-12-14), em todo aparelho, no Android também (2026-12-15).
  iphone: {
    // Onde o passo a passo não aparece (o cartão do fim), uma linha só, com o link.
    short: ['No iPhone, instale antes o ', 'TestFlight', ', o app de testes da Apple.'],
    title: 'No iPhone, são 3 passos',
    steps: [
      { text: 'Instale o TestFlight, o app de testes da Apple.', link: { label: 'Abrir o TestFlight na App Store', href: 'https://apps.apple.com/br/app/testflight/id899247664' } },
      { text: 'Volte aqui e toque em Baixar no iPhone.' },
      { text: 'No TestFlight, toque em Aceitar e em Instalar.' },
    ],
  },
  // No lugar do antigo "Use antes de todo mundo.", os dois botões de novo.
  again: { title: 'Baixe o app.' },
} as const

export const appHero = {
  badge: 'Beta aberto',
  title: 'O app que cuida da relação,',
  highlight: 'um dia de cada vez.',
  lead: 'Perguntas, encontros e conversas para vocês dois, com o Kito ajudando no caminho.',
  // O link do grupo leva ao aviso do formulário (#grupo), no fim da página: o convite só aparece depois do cadastro.
  group: 'Grupo no WhatsApp',
  groupNote: 'liberado depois do cadastro, no fim da página.',
  // O vídeo de lançamento (responsável, 2026-12-15; trocado em 2026-12-20 pelo "Quiz do casal"): 720×1280, 60 s, com trilha (src/components/app/LaunchVideo.tsx).
  video: {
    src: clip('app_launch'),
    poster: screen('app_launch'),
    label: 'Vídeo de apresentação do KeyToTwo: um quiz do casal com as respostas no app, as funcionalidades e a frase Nunca pare de conhecer quem você ama.',
  },
  star: media('kito/peach_star.webp'),
}

// Quem chega pelo convite do par (responsável, 2026-12-14).
export const appInvite = {
  title: 'Recebeu um convite?',
  steps: ['Baixe o app no seu celular.', 'Crie a sua conta.', 'Digite o código que o seu par mandou.'],
}

// Telas em movimento (README do kit, "Telas em movimento", 2026-11-30): cada print das seções "O que tem no app" e
// "E tem mais" tem um vídeo curto (clips/, mesmo nome) com a funcionalidade acontecendo; o print é o primeiro quadro
// (o pôster). `label` diz o que acontece no vídeo (textos do preview.html do kit). A tela aparece inteira, num iPhone
// (src/components/app/AppShot.tsx). O casal das telas, Bia e Léo, é inventado; só o screen_talks ainda é o da 1.1.0.
export const appFeatures = {
  eyebrow: 'O que tem no app',
  title: 'Um pouco por dia, a dois.',
  text: 'Quatro casas, cada uma com um jeito de cuidar da relação.',
  items: [
    { id: 'inicio', tag: 'Início', title: 'A pergunta do dia', text: 'Cada um responde. Depois vocês veem a resposta do par.', src: screen('screen_home'), clip: clip('screen_home'), label: 'Léo responde a pergunta do dia e vê a resposta da Bia' },
    { id: 'encontros', tag: 'Encontros', title: 'Uma jornada para sair da rotina', text: 'Toda semana, ideias de encontro. Vocês escolhem e vivem juntos.', src: screen('screen_journey'), clip: clip('screen_journey'), label: 'O Kito anda no mapa da jornada até a etapa nova' },
    { id: 'conversas', tag: 'Cuidar', title: 'Papo maluco', text: 'Um apocalipse no shopping: qual loja vocês escolhem? São 110 cenas para imaginar a dois.', src: screen('screen_crazy'), clip: clip('screen_crazy'), label: 'Uma cena do Papo maluco, as perguntas e o carimbo Conversamos' },
    { id: 'nos', tag: 'Nós', title: 'A história de vocês', text: 'Momentos, desejos e notas num lugar só.', src: screen('screen_moments'), clip: clip('screen_moments'), label: 'A linha do tempo com os momentos do casal' },
  ],
} as const

// E tem mais (README do kit, item 3, 2026-11-30; kit 1.3.0, 2026-12-20): 13 cartões em 3 temas, num carrossel logo depois de "O que tem no
// app". Os chips levam ao primeiro cartão do tema e acendem conforme a pessoa rola; as setas passam um cartão.
export const appMoreThemes = [
  { id: 'par', name: 'Conhecer o par' },
  { id: 'rotina', name: 'A rotina de vocês' },
  { id: 'jogar', name: 'Jogar junto' },
] as const
export type AppMoreTheme = typeof appMoreThemes[number]['id']

export const appMore = {
  eyebrow: 'E tem mais',
  title: 'O que ajuda no dia a dia.',
  themesLabel: 'Temas',
  trackLabel: 'O que ajuda no dia a dia: use as setas do teclado para passar os cartões',
  previous: 'Cartão anterior',
  next: 'Próximo cartão',
  items: ([
    { theme: 'par', title: 'Você sabe de cabeça?', text: 'O Kito pergunta, você chuta: a camiseta, o aro, o que faz bem.', file: 'screen_quiz', label: 'O Kito pergunta a camiseta do Léo e a Bia chuta errado' },
    { theme: 'par', title: 'Sobre o seu par', text: 'Medidas, gostos, o que não curte e alergias. Acerte no presente e na cozinha.', file: 'screen_about', label: 'Sobre o Léo: medidas, gostos e o aro do anel' },
    { theme: 'par', title: 'Lista de desejos', text: 'Saiba o que seu par quer ganhar. Riscar é segredo.', file: 'screen_wishlist', label: 'Bia risca um presente da lista do Léo, sem ele saber' },
    { theme: 'rotina', title: 'Datas de vocês', text: 'Aniversários, viagens e shows. A gente avisa antes.', file: 'screen_dates', label: 'As próximas datas do casal e a lista completa' },
    { theme: 'rotina', title: 'Notas', text: 'Listas do casal ou só suas.', file: 'screen_note', label: 'Uma lista do casal: itens marcados e um item novo' },
    { theme: 'rotina', title: 'Check-up da semana', text: 'Cinco notas rápidas e uma gratidão. Vocês escolhem o que acompanhar.', file: 'screen_checkin', label: 'Check-up da semana: notas de 1 a 5 e uma gratidão' },
    { theme: 'rotina', title: 'Retrospectiva do mês', text: 'Todo mês, o que vocês viveram no app.', file: 'screen_report', label: 'Retrospectiva do mês: os cartões do mês do casal' },
    { theme: 'rotina', title: 'Conversa com o Kito', text: 'Conte o que sente. Ele ajuda a dizer isso ao seu par.', file: 'screen_talks', label: 'Luana conta ao Kito o que sente e recebe uma frase para dizer ao Guilherme' },
    { theme: 'jogar', title: 'Carta do dia', text: 'Puxe a corda contra o Kito e leve a carta.', file: 'screen_card', label: 'Bia ganha do Kito no cabo de guerra e leva a carta do dia' },
    { theme: 'jogar', title: 'Jornada de longe', text: 'Encontros para quando a distância aperta.', file: 'screen_far', label: 'A jornada muda para encontros de longe' },
    { theme: 'jogar', title: 'Conquistas', text: 'Cole as figurinhas e completem o álbum a dois.', file: 'screen_achievements', label: 'Uma figurinha arrastada da cartela para o álbum' },
    { theme: 'jogar', title: 'Cartões de vocês', text: 'A história do casal em cartões para postar.', file: 'screen_share', label: 'Cartões do casal prontos para o Instagram' },
    { theme: 'jogar', title: 'Pontos e chaves', text: 'Pontos de conexão para o casal. Chaves de iniciativa para cada um.', file: 'screen_points', label: 'Os pontos de conexão do casal e de onde veio cada um' },
  ] satisfies { theme: AppMoreTheme; title: string; text: string; file: string; label: string }[]).map(item => ({ ...item, src: screen(item.file), clip: clip(item.file) })),
}

// Cada figurinha num quadrado na cor pastel da categoria (--ktt-cat-*); o prefixo do arquivo diz a categoria. São
// enfeite (alt vazio, como na prévia do kit): o título da seção já diz o que elas são.
export const appStickers = {
  title: 'Cada encontro vira uma figurinha.',
  text: 'Aventura, comida, cultura, jogos: tem ideia para todo tipo de casal.',
  items: [
    { file: 'aventura_cachoeira', category: 'adventure' },
    { file: 'gastronomia_prato_infancia', category: 'food' },
    { file: 'cultura_passeio_virtual', category: 'culture' },
    { file: 'jogos_caca_tesouro', category: 'games' },
    { file: 'comemoracoes_festa_duas_pessoas', category: 'celebrations' },
    { file: 'criatividade_danca_tutorial', category: 'creativity' },
    { file: 'conversas_historias_risada', category: 'talks' },
    { file: 'lazer_passeio_sem_destino', category: 'leisure' },
  ].map(item => ({ ...item, src: media(`stickers/${item.file}.webp`) })),
}

export const appKitoBand = {
  eyebrow: 'Quem acompanha vocês',
  title: 'Esse é o Kito.',
  text: 'Ele sorteia encontros, lembra das datas e testa se você conhece o seu par. E comemora cada passo de vocês.',
  alt: 'O Kito, pinguim do KeyToTwo',
  poses: ['kito_idea', 'kito_camera', 'kito_thinking', 'kito_trophy', 'kito_key'].map(name => media(`kito/${name}.webp`)),
}

export const appWaitlist = {
  // Deixou de ser a ação principal com o beta aberto (responsável, 2026-12-14; antes, "Use antes de todo mundo.").
  title: 'Prefere esperar o lançamento?',
  text: 'Deixe seu e-mail e avisamos quando o app sair do beta.',
  name: { label: 'Seu nome', placeholder: 'Ex.: Ana' },
  email: { label: 'Seu e-mail', placeholder: 'voce@email.com' },
  // Mudou este texto, muda waitlistConsentVersion (supabase/functions/_shared/waitlist-rules.ts).
  consent: 'Aceito receber por e-mail o aviso de lançamento e novidades do KeyToTwo.',
  submit: 'Quero ser avisado do lançamento',
  submitting: 'Enviando…',
  note: 'Só usamos seu e-mail para isso.',
  privacy: { label: 'Privacidade', href: '/privacidade#lista-de-espera' },
  errors: {
    // Do README do kit:
    email: 'Confira o e-mail: falta algo nele.',
    send: 'Não deu para entrar na lista agora. Tente de novo em instantes.',
    // Os demais campos (o README não traz texto para eles):
    name: 'Escreva seu nome.',
    consent: 'Marque o aceite para entrar na lista.',
  },
  // O aviso no topo do formulário: o acesso ao grupo do WhatsApp vem com o cadastro (responsável, 2026-11-30).
  perk: { title: 'Acesso ao grupo no WhatsApp', text: 'Liberado assim que você entrar na lista.' },
  // Com o grupo liberado, o convite para o par (responsável, 2026-12-01), como o do Portal (foundersCommunity): wa.me sem
  // número, com a mensagem pronta; a pessoa escolhe o contato no WhatsApp.
  done: {
    title: 'Você está na lista!', unlocked: 'Grupo no WhatsApp liberado', text: 'Quer acompanhar os testes de perto?', group: 'Entrar no grupo do WhatsApp',
    share: 'Mandar o convite para o seu par',
    shareMessage: (url: string) => `Entra comigo no grupo da KeyToTwo no WhatsApp para acompanhar os testes do app: ${url}`,
  },
  // O campo isca, escondido de quem usa o site (leitor de tela e teclado também passam reto).
  honeypot: 'Não preencha este campo',
}

export const appFaq = {
  title: 'Perguntas',
  items: [
    { question: 'Já posso usar?', answer: 'Sim. O app está em beta aberto, no iPhone e no Android, no Brasil.' },
    { question: 'O que é o beta?', answer: 'O app já funciona, mas ainda estamos melhorando. Se algo travar, conte para a gente.' },
    { question: 'Como instalo no iPhone?', answer: 'Instale o TestFlight, o app de testes da Apple. Volte aqui e toque em Baixar no iPhone. No TestFlight, toque em Aceitar e em Instalar.' },
    { question: 'Como funciona a dois?', answer: 'Cada um usa no seu celular. Vocês se conectam com um código.' },
    { question: 'Quanto custa?', answer: 'Baixar é grátis. Há um plano Pro opcional, com mais recursos.' },
  ],
}
