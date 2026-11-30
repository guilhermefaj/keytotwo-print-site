// Página do app KeyToTwo e lista de espera (keytotwo.com.br/app, responsável, 2026-11-30). Textos e arquivos do kit
// site/waitlist/ do repositório keytotwo-app (README e preview.html), com os mesmos nomes em /media/app. Textos curtos,
// uma ideia por linha. Em janeiro de 2027 a mesma página vira a de download do app.
const media = (path: string) => `/media/app/${path}`

// O Kito animado: a tira de 9 quadros do kit (kito/motion/*_strip.png, 100 ms por quadro), animada por CSS em
// src/app-waitlist.css (.kito-*), e a pose parada que entra no lugar com "reduzir movimento". O responsável não quis o
// loop infinito (2026-11-30): ele anima 3 vezes quando aparece na tela e para na pose de descanso. O kit não tem pose
// parada do brilho (kito_sparkle): no lugar dele entra a de comemorar, que é o que o texto da seção diz.
export const appKito = {
  wave: { id: 'wave', strip: media('kito/motion/kito_wave_strip.png'), still: media('kito/kito_waving.webp') },
  sparkle: { id: 'sparkle', strip: media('kito/motion/kito_sparkle_strip.png'), still: media('kito/kito_celebrating.webp') },
  megaphone: { id: 'megaphone', strip: media('kito/motion/kito_megaphone_talk_strip.png'), still: media('kito/kito_megaphone.webp') },
} as const
export type KitoArt = typeof appKito[keyof typeof appKito]

export const appHero = {
  badge: 'Chega em janeiro de 2027',
  title: 'O app que cuida da relação,',
  highlight: 'um dia de cada vez.',
  lead: 'Perguntas, encontros e conversas para vocês dois, com o Kito ajudando no caminho.',
  primary: 'Entrar na lista de espera',
  // O grupo só vem depois do cadastro (README do kit): este botão também leva ao formulário.
  group: 'Grupo no WhatsApp',
  note: 'Avisamos por e-mail quando o app sair.',
  // O botão do grupo leva ao aviso do formulário (#grupo): o convite só aparece depois do cadastro (README do kit).
  groupNote: 'O grupo no WhatsApp é liberado depois do cadastro.',
  screen: { src: media('screens/screen_home.webp'), alt: 'Tela Início do app KeyToTwo, com a pergunta do dia' },
  star: media('kito/peach_star.png'),
}

// Telas em movimento (README do kit, "Telas em movimento", 2026-11-30): cada print das seções "O que tem no app" e
// "E tem mais" tem um vídeo curto (clips/, mesmo nome) com a funcionalidade acontecendo; o print é o primeiro quadro
// (o pôster). `label` diz o que acontece no vídeo (textos do preview.html do kit). `top` é a linha do print (720 de
// largura) onde começa o recorte do cartão: num espaço vazio do pôster, onde o vídeo mais se mexe.
const clip = (file: string) => media(`clips/${file}.mp4`)

export const appFeatures = {
  eyebrow: 'O que tem no app',
  title: 'Um pouco por dia, a dois.',
  text: 'Quatro casas, cada uma com um jeito de cuidar da relação.',
  items: [
    { id: 'inicio', tag: 'Início', title: 'A pergunta do dia', text: 'Cada um responde. Depois vocês veem a resposta do par.', src: media('screens/screen_home.webp'), clip: clip('screen_home'), label: 'Luana responde a pergunta do dia e vê a resposta do Guilherme', top: 565 },
    { id: 'encontros', tag: 'Encontros', title: 'Uma jornada para sair da rotina', text: 'Ideias de encontro em etapas, com figurinha a cada um vivido.', src: media('screens/screen_journey.webp'), clip: clip('screen_journey'), label: 'O casal vira as cartas da semana e escolhe um encontro', top: 423 },
    { id: 'conversas', tag: 'Conversas', title: 'Falar sem virar briga', text: 'O Kito ajuda a dizer o que você sente e a fazer pedidos claros.', src: media('screens/screen_talks.webp'), clip: clip('screen_talks'), label: 'O Kito transforma uma frase dura num pedido em CNV', top: 230 },
    { id: 'nos', tag: 'Nós', title: 'A história de vocês', text: 'Momentos, desejos e notas num lugar só.', src: media('screens/screen_moments.webp'), clip: clip('screen_moments'), label: 'A linha do tempo com os momentos do casal', top: 277 },
  ],
} as const

// E tem mais (README do kit, item 3, 2026-11-30): 7 cartões em 3 temas, num carrossel logo depois de "O que tem no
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
    { theme: 'par', title: 'Sobre o seu par', text: 'Medidas, gostos, o que não curte e alergias. Acerte no presente e na cozinha.', file: 'screen_about', label: 'Sobre o Guilherme: medidas, gostos, o que não curte e alergias' },
    { theme: 'par', title: 'Lista de desejos', text: 'Saiba o que seu par quer ganhar.', file: 'screen_wishlist', label: 'Luana risca um presente da lista de desejos do Guilherme', top: 423 },
    { theme: 'par', title: 'Notas', text: 'Listas do casal ou só suas.', file: 'screen_note', label: 'Uma lista do casal: itens marcados e um item novo' },
    { theme: 'rotina', title: 'Check-in da semana', text: 'Cinco notas rápidas e uma gratidão. Vocês escolhem o que acompanhar.', file: 'screen_checkin', label: 'Check-in da semana: notas de 1 a 5 e uma gratidão' },
    { theme: 'rotina', title: 'Relatório do amor', text: 'Todo mês, o que vocês viveram no app.', file: 'screen_report', label: 'Relatório do amor: os cartões do mês do casal', top: 104 },
    { theme: 'jogar', title: 'Conquistas', text: 'Um álbum de figurinhas para completar a dois.', file: 'screen_achievements', label: 'O álbum de figurinhas de conquistas', top: 230 },
    { theme: 'jogar', title: 'Pontos e chaves', text: 'Pontos de conexão para o casal. Chaves de iniciativa para cada um.', file: 'screen_points', label: 'Pegar figurinhas e ver os pontos de conexão subirem' },
  ] satisfies { theme: AppMoreTheme; title: string; text: string; file: string; label: string; top?: number }[]).map(item => ({ ...item, src: media(`screens/${item.file}.webp`), clip: clip(item.file) })),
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
  text: 'Ele sorteia encontros, lembra das datas e ajuda nas conversas difíceis. E comemora cada passo de vocês.',
  alt: 'O Kito, pinguim do KeyToTwo',
  poses: ['kito_idea', 'kito_camera', 'kito_thinking', 'kito_trophy', 'kito_key'].map(name => media(`kito/${name}.webp`)),
}

export const appWaitlist = {
  title: 'Seja dos primeiros a usar.',
  text: 'Entre na lista e receba o aviso do lançamento.',
  name: { label: 'Seu nome', placeholder: 'Ex.: Ana' },
  email: { label: 'Seu e-mail', placeholder: 'voce@email.com' },
  platform: { legend: 'Seu celular', options: [{ value: 'android', label: 'Android' }, { value: 'ios', label: 'iPhone' }] },
  together: {
    label: 'Há quanto tempo vocês estão juntos?',
    optional: '(opcional)',
    placeholder: 'Escolha',
    options: [
      { value: 'lt1', label: 'Menos de 1 ano' },
      { value: '1to3', label: '1 a 3 anos' },
      { value: '3to10', label: '3 a 10 anos' },
      { value: 'gt10', label: 'Mais de 10 anos' },
    ],
  },
  // Mudou este texto, muda waitlistConsentVersion (supabase/functions/_shared/waitlist-rules.ts).
  consent: 'Aceito receber por e-mail o aviso de lançamento e novidades do KeyToTwo.',
  submit: 'Entrar na lista de espera',
  submitting: 'Enviando…',
  note: 'Só usamos seu e-mail para isso.',
  privacy: { label: 'Privacidade', href: '/privacidade#lista-de-espera' },
  errors: {
    // Do README do kit:
    email: 'Confira o e-mail: falta algo nele.',
    send: 'Não deu para entrar na lista agora. Tente de novo em instantes.',
    // Os demais campos (o README não traz texto para eles):
    name: 'Escreva seu nome.',
    platform: 'Escolha Android ou iPhone.',
    together: 'Escolha uma das opções.',
    consent: 'Marque o aceite para entrar na lista.',
  },
  // O aviso no topo do formulário: o acesso ao grupo do WhatsApp vem com o cadastro (responsável, 2026-11-30).
  perk: { title: 'Acesso ao grupo no WhatsApp', text: 'Liberado assim que você entrar na lista.' },
  done: { title: 'Você está na lista!', unlocked: 'Grupo no WhatsApp liberado', text: 'Quer acompanhar os testes de perto?', group: 'Entrar no grupo do WhatsApp' },
  // O campo isca, escondido de quem usa o site (leitor de tela e teclado também passam reto).
  honeypot: 'Não preencha este campo',
}

export const appFaq = {
  title: 'Perguntas',
  items: [
    { question: 'Quando chega?', answer: 'Em janeiro de 2027. Agora estamos em testes e melhorias.' },
    { question: 'Como funciona a dois?', answer: 'Cada um usa no seu celular. Vocês se conectam com um código.' },
    { question: 'Quanto custa?', answer: 'Baixar é grátis. Há um plano Pro opcional, com mais recursos.' },
  ],
}
