// Página do app KeyToTwo e lista de espera (keytotwo.com.br/app, responsável, 2026-11-30). Textos e arquivos do kit
// site/waitlist/ do repositório keytotwo-app (README e preview.html), com os mesmos nomes em /media/app. Textos curtos,
// uma ideia por linha. Em janeiro de 2027 a mesma página vira a de download do app.
const media = (path: string) => `/media/app/${path}`
// Kit 1.1.0 do app (prints e vídeos de 2026-12-10, keytotwo-app daf8c50): os arquivos têm os mesmos nomes de antes e
// /media fica 1 hora em cache (nginx.conf), então o ?v= faz o navegador buscar o vídeo e o pôster novos juntos, sem o
// vídeo novo começar no pôster antigo. O screen_note não mudou e segue sem versão. Kit novo: trocar a data aqui.
const kit = (file: string) => file === 'screen_note' ? '' : '?v=20261210'
const screen = (file: string) => media(`screens/${file}.webp${kit(file)}`)

// O Kito animado: a tira de 9 quadros do kit (kito/motion/*_strip.webp, convertidas do PNG do kit sem perda em 2026-12-03, 100 ms por quadro), animada por CSS em
// src/app-waitlist.css (.kito-*), e a pose parada que entra no lugar com "reduzir movimento". O responsável não quis o
// loop infinito (2026-11-30): ele anima 3 vezes quando aparece na tela e para na pose de descanso. O kit não tem pose
// parada do brilho (kito_sparkle): no lugar dele entra a de comemorar, que é o que o texto da seção diz.
export const appKito = {
  wave: { id: 'wave', strip: media('kito/motion/kito_wave_strip.webp'), still: media('kito/kito_waving.webp') },
  sparkle: { id: 'sparkle', strip: media('kito/motion/kito_sparkle_strip.webp'), still: media('kito/kito_celebrating.webp') },
  megaphone: { id: 'megaphone', strip: media('kito/motion/kito_megaphone_talk_strip.webp'), still: media('kito/kito_megaphone.webp') },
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
  screen: { src: screen('screen_home'), alt: 'Tela Início do app KeyToTwo, com a pergunta do dia' },
  star: media('kito/peach_star.webp'),
}

// Telas em movimento (README do kit, "Telas em movimento", 2026-11-30): cada print das seções "O que tem no app" e
// "E tem mais" tem um vídeo curto (clips/, mesmo nome) com a funcionalidade acontecendo; o print é o primeiro quadro
// (o pôster). `label` diz o que acontece no vídeo (textos do preview.html do kit). A tela aparece inteira, num iPhone
// (src/components/app/AppShot.tsx).
const clip = (file: string) => media(`clips/${file}.mp4${kit(file)}`)

export const appFeatures = {
  eyebrow: 'O que tem no app',
  title: 'Um pouco por dia, a dois.',
  text: 'Quatro casas, cada uma com um jeito de cuidar da relação.',
  items: [
    { id: 'inicio', tag: 'Início', title: 'A pergunta do dia', text: 'Cada um responde. Depois vocês veem a resposta do par.', src: screen('screen_home'), clip: clip('screen_home'), label: 'Luana responde a pergunta do dia e vê a resposta do Guilherme' },
    { id: 'encontros', tag: 'Encontros', title: 'Uma jornada para sair da rotina', text: 'Toda semana, cartas com encontros. Vocês escolhem e vivem juntos.', src: screen('screen_journey'), clip: clip('screen_journey'), label: 'Luana vira as cartas da semana e vota num encontro' },
    { id: 'conversas', tag: 'Conversas', title: 'Falar sem virar briga', text: 'Conte ao Kito o que pesa. Ele ajuda a dizer isso ao seu par.', src: screen('screen_talks'), clip: clip('screen_talks'), label: 'Luana conta ao Kito o que sente e recebe uma frase para dizer ao Guilherme' },
    { id: 'nos', tag: 'Nós', title: 'A história de vocês', text: 'Momentos, desejos e notas num lugar só.', src: screen('screen_moments'), clip: clip('screen_moments'), label: 'A linha do tempo com os momentos do casal' },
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
    { theme: 'par', title: 'Lista de desejos', text: 'Saiba o que seu par quer ganhar. Riscar é segredo.', file: 'screen_wishlist', label: 'Luana risca um presente da lista do Guilherme, sem ele saber' },
    { theme: 'par', title: 'Notas', text: 'Listas do casal ou só suas.', file: 'screen_note', label: 'Uma lista do casal: itens marcados e um item novo' },
    { theme: 'rotina', title: 'Check-up da semana', text: 'Cinco notas rápidas e uma gratidão. Vocês escolhem o que acompanhar.', file: 'screen_checkin', label: 'Check-up da semana: notas de 1 a 5 e uma gratidão' },
    { theme: 'rotina', title: 'Retrospectiva do mês', text: 'Todo mês, o que vocês viveram no app.', file: 'screen_report', label: 'Retrospectiva do mês: os cartões do mês do casal' },
    { theme: 'jogar', title: 'Conquistas', text: 'Um álbum de figurinhas para completar a dois.', file: 'screen_achievements', label: 'O álbum de figurinhas de conquistas' },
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
  text: 'Ele sorteia encontros, lembra das datas e ajuda nas conversas difíceis. E comemora cada passo de vocês.',
  alt: 'O Kito, pinguim do KeyToTwo',
  poses: ['kito_idea', 'kito_camera', 'kito_thinking', 'kito_trophy', 'kito_key'].map(name => media(`kito/${name}.webp`)),
}

export const appWaitlist = {
  // Sem gênero (responsável, 2026-12-01; antes, "Seja dos primeiros a usar.").
  title: 'Use antes de todo mundo.',
  text: 'Entre na lista e receba o aviso do lançamento.',
  name: { label: 'Seu nome', placeholder: 'Ex.: Ana' },
  email: { label: 'Seu e-mail', placeholder: 'voce@email.com' },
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
    { question: 'Quando chega?', answer: 'Em janeiro de 2027. Agora estamos em testes e melhorias.' },
    { question: 'Como funciona a dois?', answer: 'Cada um usa no seu celular. Vocês se conectam com um código.' },
    { question: 'Quanto custa?', answer: 'Baixar é grátis. Há um plano Pro opcional, com mais recursos.' },
  ],
}
