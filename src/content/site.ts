import { productPages } from './products.ts'

// Sources: Site — Estrutura e taxonomia; Site — Direção visual (draft copy).
export const navigation = [
  { label: 'Início', href: '/' },
  { label: 'Loja', href: '/loja' },
  { label: 'Gratuitos', href: '/gratuitos' },
  // A página do app KeyToTwo e a lista de espera (responsável, 2026-11-30).
  { label: 'App', href: '/app' },
  { label: 'Blog', href: '/blog' },
] as const

export const emptyCart = { title: 'Sua sacola está vazia', text: 'Por enquanto só tem o Kito aqui dentro. Ele aceita companhia.' }

export const site = {
  description: 'Jogos para casais imprimirem e jogarem juntos em casa.',
  closing: 'Da tela para a mesa.',
}

// As páginas do Portal (Meus jogos, Pedidos e Minha conta): sem barrinha de cupom e com o cabeçalho enxuto.
export const privateRoutes = ['/meus-jogos', '/pedidos', '/conta']

// Only these routes may enter the sitemap in live. Private/preview shells never do.
export const publicPages = {
  ...Object.fromEntries(productPages.map(product => [`/loja/${product.slug}`, { title: `${product.seo.title} — KeyToTwo`, description: product.seo.description }])),
  '/loja': { title: 'Loja de jogos para casais imprimirem — KeyToTwo', description: 'Jogos em PDF para casais, avulsos ou no pacote: desenho, tabuleiro e mistério para imprimir e jogar em casa.' },
  '/gratuitos': { title: 'Jogos gratuitos para casais imprimirem — KeyToTwo', description: 'Hora dos Artistas e Pote de Planos, de graça: crie a conta, aceite nossos e-mails e baixe os PDFs. E entrem para a comunidade no Instagram e no TikTok.' },
  '/blog': { title: 'Blog sobre vida a dois e passatempos para casais — KeyToTwo', description: 'Textos do Kito sobre vida a dois: conversa no dia a dia, passatempos para casais e ideias para trocar a tela por um jogo na mesa.' },
  '/': { title: 'Jogos para casais imprimirem em casa — KeyToTwo', description: 'Jogos em PDF para casais imprimirem e jogarem juntos em casa. Comprem um jogo ou o pacote e baixem na conta, sem prazo para acessar.' },
  // Título e descrição do kit da lista de espera (keytotwo-app, site/waitlist/README.md), como vieram.
  '/app': { title: 'App KeyToTwo: lista de espera | KeyToTwo', description: 'O app que cuida da relação, um dia de cada vez. Perguntas, encontros e conversas para casais. Chega em janeiro de 2027: entre na lista de espera.' },
  '/ajuda': { title: 'Ajuda com jogos, impressão e acesso — KeyToTwo', description: 'Como comprar, baixar e imprimir os jogos da KeyToTwo, o que cada jogo pede e como falar com o atendimento.' },
  '/termos': { title: 'Termos de uso — KeyToTwo', description: 'Termos de uso da KeyToTwo, marca da Chalk Labs: conta, licença dos jogos em PDF, pagamento, entrega digital, reembolso e responsabilidades.' },
  '/reembolsos': { title: 'Política de reembolso — KeyToTwo', description: 'Quando há reembolso na KeyToTwo: jogos digitais liberados na hora, arquivo com defeito, jogo não entregue, cobrança indevida e contestações.' },
  '/excluir-conta': { title: 'Excluir conta do app — KeyToTwo', description: 'Como excluir a sua conta do app KeyToTwo e os seus dados: pelo app, em Meu perfil, ou por e-mail, sem o app. O que é apagado e o que fica.' },
  '/privacidade': { title: 'Política de privacidade — KeyToTwo', description: 'Como a KeyToTwo trata seus dados pessoais: o que guarda, para quê, com quem compartilha, por quanto tempo e como exercer seus direitos.' },
} as const

export const otherPages = {
  '/entrar': { title: 'Entrar — KeyToTwo', description: 'Página de entrada para acessar sua conta KeyToTwo.' },
  '/meus-jogos': { title: 'Meus jogos — KeyToTwo', description: 'Área reservada aos jogos adquiridos na KeyToTwo.' },
  '/conta': { title: 'Minha conta — KeyToTwo', description: 'Área reservada às informações da sua conta KeyToTwo.' },
  '/pedidos': { title: 'Meus pedidos — KeyToTwo', description: 'Consulte os pedidos e acompanhe suas compras na KeyToTwo.' },
  '/pagamento': { title: 'Pagamento — KeyToTwo', description: 'Confira seu pedido e finalize o pagamento com segurança.' },
  '/email/preferencias': { title: 'Preferências de e-mail — KeyToTwo', description: 'Escolha se deseja receber novidades da KeyToTwo por e-mail.' },
  '/pedido/confirmacao': { title: 'Status da compra — KeyToTwo', description: 'Acompanhe a confirmação do seu pedido KeyToTwo.' },
  '/carrinho': { title: 'Sacola de compras — KeyToTwo', description: 'Confira os itens da sua sacola KeyToTwo. É preciso criar uma conta e entrar para finalizar a compra.' },
  '/auth/callback': { title: 'Confirmação do app — KeyToTwo', description: 'Confirmação de cadastro e de troca de e-mail do app KeyToTwo.' },
  '/auth/recover': { title: 'Nova senha do app — KeyToTwo', description: 'Crie uma nova senha para entrar no app KeyToTwo.' },
  '/404': { title: 'Página não encontrada — KeyToTwo', description: 'Este endereço não está disponível. Volte à página inicial da KeyToTwo.' },
} as const
