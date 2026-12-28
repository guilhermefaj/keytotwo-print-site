import { supportEmail } from './help.ts'

// Termos, Política de reembolso e Política de privacidade (responsável, 2026-10-19). Fatos conferidos no código:
// tabelas do banco (docs/data-contract.md), funções (docs/api-contract.md) e o que o navegador guarda.
// Um bloco string é um parágrafo; uma lista de strings vira uma lista com marcadores. Uma seção pode ter partes, cada
// uma com o próprio subtítulo (a seção App KeyToTwo, 2026-12-01). Dentro do texto, **negrito** e [link](/caminho), como
// nos arquivos do app (2026-12-14): nos Termos, o negrito é o destaque que a lei pede (CDC, art. 54, § 4º).
export type LegalBlock = string | readonly string[]
type LegalPart = { title: string; paragraphs: readonly LegalBlock[] }
type LegalSection = { title: string; id: string; paragraphs: readonly LegalBlock[]; parts?: readonly LegalPart[] }
export type LegalContent = { title: string; intro: string; version: string; versionLabel: string; sections: readonly LegalSection[] }

/** Quem fornece e quem controla os dados. Sem endereço físico publicado (decisão do responsável). */
export const company = {
  legalName: 'CHALK LABS CONSULTORIA EM TI LTDA',
  name: 'Chalk Labs',
  cnpj: '66.782.936/0001-20',
  email: supportEmail,
}

// Validação jurídica dos Termos, da Política de reembolso e da Privacidade: aprovada em 2026-10-22, na versão
// termos-2026-10-22 (responsável). Mudou o texto, muda a versão e o jurídico revê de novo.
// Privacidade 2026-11-01: o perfil de Minha conta (nome, data de nascimento e WhatsApp, opcionais), para a revisão.
// Privacidade 2026-11-09: o serviço de segurança (Cloudflare: proteção do site e captcha na entrada), para a revisão.
// Privacidade 2026-11-30: a lista de espera do app KeyToTwo (keytotwo.com.br/app), para a revisão.
// Privacidade 2026-12-01: a lista de espera não pede mais o celular nem o tempo juntos, para a revisão.
// Termos e Privacidade 2026-12-01: a seção App KeyToTwo, dos rascunhos do repositório do app (keytotwo-app/docs/legal,
// exigidos pela App Store e pelo Google Play para a v1.0.0), aprovados pelo jurídico (responsável, 2026-12-01). Os
// trechos marcados [conferir] ficaram de fora até o responsável confirmar: transferência internacional dos dados do
// app, prazo de resposta da exclusão por e-mail e limitação de responsabilidade. A tabela de operadores virou lista
// (cabe no celular). A página de exclusão da conta do app é /excluir-conta (routes/excluir-conta.tsx).
// Privacidade 2026-12-04: a contagem de visitas própria, sem cookie (Visitas no admin, legítimo interesse), nos dados,
// nas finalidades, nos prazos e em Cookies e armazenamento no navegador.
// Privacidade 2026-12-02: o responsável confirmou os [conferir]; entram a transferência internacional do app e o prazo
// de 15 dias da exclusão por e-mail, como nos rascunhos. A limitação de responsabilidade era só uma nota, sem texto:
// os Termos não mudam (termos-2026-12-01).
// Privacidade 2026-12-10: no app, os check-ins da semana viraram check-ups da semana (kit 1.1.0 do app, mesmo nome
// da página /app; responsável). Só o nome muda, os dados são os mesmos.
// Termos e Privacidade 2026-12-14: a seção App KeyToTwo inteira e, na Privacidade, Alterações desta política, copiadas
// de keytotwo-app/docs/legal (termos_app.md e privacidade_app.md, commit 6a2a9be; responsável). O app grava
// o aceite deste texto: para mudar uma palavra, muda primeiro lá. Única diferença, pedida pelo responsável: "Nada do que
// você escreve vai para ela antes de você aceitar no app" (o arquivo dizia "Nada vai para ela…", mas a análise de uso leva o
// primeiro nome e números de uso). A Política de reembolso não mudou e fica com a data dela.
// Privacidade 2026-12-14, segunda mudança do dia: "Perfil" (gênero opcional, sem a pergunta de como conheceu o app) e
// "Sobre mim", do cadastro novo da 1.2.0, com as alergias em "Dados sensíveis" (privacidade_app.md, commit 6270abb).
// Os Termos não mudam.
// Termos e Privacidade 2026-12-28: a seção App KeyToTwo das duas, copiada de keytotwo-app/docs/legal. Termos: uma
// assinatura do Pro por casal e a IA só no Pro. Privacidade: contatos no perfil, opinião sobre o conteúdo, "Fé" fora da
// IA, registros de acesso por 6 meses, avisos vistos por até 3 dias e a cópia dos combinados por até 60 dias. Os
// caminhos são os da 1.4.0, com os da 1.3.0 no começo da seção. Aprovados pelo jurídico (responsável, 2026-12-27).
// Termos, Política de reembolso e Privacidade 2026-12-29: a desistência em 7 dias dita como direito, com o jeito de
// pedir (CDC, art. 49; Decreto 7.962/2013, art. 5º), também no aviso da compra e na Ajuda. Privacidade: as cópias de
// segurança e os prazos delas (docs/deploy.md, Backup do banco), a transferência do Google Analytics separada da do
// contrato e, no app, o WhatsApp e o Instagram entre os fornecedores. Para a revisão do jurídico.

// Revisão jurídica de 2026-10-22: atualizações, versões, licença x acesso, suspensão, responsabilidade, arrependimento,
// gratuitos e fotos. Fatos conferidos no código: Pix (Stripe, reembolso em até 90 dias para a conta de origem),
// exclusão em Minha conta (bloqueada com pagamento em andamento ou contestação aberta; pedidos anonimizados), links do
// e-mail de 30 dias (DELIVERY_TTL_SECONDS), arquivo novo no lugar do anterior (files.status) e contestação suspendendo
// e devolvendo o acesso (orders.status disputed/paid/dispute_lost).
const termsDate = '2026-12-29'

/** Versão aceita no pagamento. O servidor confere a mesma (TERMS_VERSION); mudou o texto, muda a versão. */
export const termsVersion = `termos-${termsDate}`

/** Aviso antes da compra (produto e sacola), sempre com o link para /reembolsos. */
export const refundNotice = 'Produto digital: o acesso é liberado assim que o pagamento é confirmado. Você pode desistir em até 7 dias. Depois disso, só há reembolso nos casos da Política de reembolso e da lei.'

const termos: LegalContent = {
  title: 'Termos de uso',
  version: termsDate,
  versionLabel: 'Versão de 29 de dezembro de 2026',
  intro: 'Estes termos valem para o site keytotwo.com.br, para a conta e para os jogos KeyToTwo, pagos e gratuitos. Ao criar uma conta, liberar um jogo gratuito ou fazer uma compra, você declara que leu e aceita estes termos, a Política de reembolso e a Política de privacidade. O app KeyToTwo tem regras próprias, na seção App KeyToTwo.',
  sections: [
    { title: 'Quem fornece', id: 'fornecedor', paragraphs: [
      `KeyToTwo é uma marca da ${company.legalName}, inscrita no CNPJ sob o nº ${company.cnpj} ("Chalk Labs"), fornecedora dos jogos vendidos neste site.`,
      `Atendimento, inclusive sobre pedidos e dados pessoais: ${company.email}.`,
    ] },
    { title: 'O que vendemos', id: 'produto', paragraphs: [
      'Os jogos KeyToTwo são arquivos digitais em PDF, para imprimir e montar em casa. Nada é enviado pelo correio: impressão, papel e materiais ficam por sua conta, conforme a lista de cada jogo na loja.',
      'Cada jogo pode ser vendido sozinho ou dentro de um pacote. A página de cada produto informa o que está incluído antes da compra.',
      'Alguns jogos são gratuitos e são liberados nas condições informadas na página Gratuitos. Eles seguem as mesmas regras de licença e de propriedade intelectual destes termos.',
    ] },
    { title: 'Conta', id: 'conta', paragraphs: [
      'Para comprar, liberar jogos gratuitos e acessar os jogos, é preciso ter uma conta. A conta é pessoal e só pode ser criada por pessoas maiores de 18 anos e capazes de assumir obrigações.',
      'Você é responsável por manter o acesso ao seu e-mail e à sua senha sob seu controle, por não compartilhar a conta e pelo que for feito com ela. Se perceber uso indevido, avise o atendimento.',
      'Você pode excluir a conta quando quiser, em Minha conta. A exclusão é definitiva: encerra o acesso à conta e aos downloads, e as compras não podem ser recuperadas em outra conta. A licença das cópias que você já baixou continua valendo, nas condições destes termos, por isso guarde os PDFs antes de excluir. Com um pagamento em andamento ou uma contestação aberta, a exclusão só é possível depois que eles terminarem.',
    ] },
    { title: 'Suspensão e encerramento da conta', id: 'suspensao', paragraphs: [
      'Diante de suspeita fundamentada de fraude, de acesso indevido à conta ou de distribuição indevida dos arquivos, a Chalk Labs pode suspender a conta ou os downloads de imediato, como medida preventiva, enquanto apura o caso. Você é avisado por e-mail e pode apresentar esclarecimentos ao atendimento.',
      'A suspensão é provisória. Se a suspeita não se confirmar, o acesso é restabelecido.',
      'Se uma infração a estes termos for comprovada, a conta pode ser encerrada em definitivo. As licenças dos jogos ligados à infração terminam, sem reembolso desses jogos. O encerramento não implica, por si só, a perda das demais compras: a licença das cópias já baixadas dos outros jogos continua valendo, salvo se elas também estiverem envolvidas na infração.',
      'Contestar um pagamento é um direito seu e não é, por si só, uma infração. Só a contestação feita de má-fé, de uma compra recebida e reconhecida, pode levar às medidas desta seção.',
      'Tudo isso sem prejuízo das medidas legais cabíveis contra quem copia, distribui ou vende os jogos sem autorização.',
    ] },
    { title: 'Licença de uso', id: 'licenca', paragraphs: [
      'Com a compra, ou com a liberação de um jogo gratuito, a Chalk Labs concede a você uma licença pessoal, não exclusiva e intransferível para baixar, imprimir e jogar o jogo, em casa, com quem convive com você, sem fins comerciais. Você pode imprimir quantas cópias precisar para esse uso.',
      'A licença vale por prazo indeterminado para as cópias que você baixou, mesmo depois da exclusão da conta ou do encerramento do serviço. Ela termina se a compra for desfeita (reembolso ou contestação encerrada a seu favor) ou se você descumprir estes termos. Nesses casos, as cópias devem ser apagadas.',
      'A licença não transfere a propriedade dos arquivos nem do conteúdo. Sem autorização por escrito, não é permitido:',
      [
        'revender, alugar, sublicenciar ou dar os jogos, impressos ou em arquivo;',
        'compartilhar o PDF ou o link de download, inclusive em grupos de mensagens, redes sociais, pastas de nuvem com acesso público ou sites de arquivos;',
        'publicar os jogos, no todo ou em parte, ou criar versões derivadas para distribuir;',
        'imprimir para vender ou usar os jogos em evento pago, aula, oficina, festa contratada ou outra atividade comercial;',
        'remover ou alterar marcas e avisos de autoria ou de licença dos arquivos;',
        'usar os arquivos para treinar ou alimentar sistemas de inteligência artificial.',
      ],
      'Fotos e vídeos de vocês jogando e do que vocês criaram no jogo, como um desenho ou a mesa montada, podem ser publicados nas suas redes, como registro pessoal. A publicação não pode ter fins comerciais nem mostrar o jogo de um jeito que permita reproduzi-lo ou jogá-lo sem a licença, como páginas inteiras, conjuntos de cartas ou o próprio arquivo.',
      'Para usos fora desta licença, como eventos e uso comercial, escreva para o atendimento. O descumprimento da licença a encerra e pode levar às medidas da seção Suspensão e encerramento da conta, sem prejuízo das medidas legais cabíveis.',
    ] },
    { title: 'Propriedade intelectual', id: 'propriedade-intelectual', paragraphs: [
      'A marca KeyToTwo, o personagem Kito, os jogos, as ilustrações, os textos e o design dos arquivos e do site pertencem à Chalk Labs ou são usados com autorização. Eles estão protegidos pela Lei de Direitos Autorais (Lei nº 9.610/1998) e pela Lei de Propriedade Industrial (Lei nº 9.279/1996).',
      'Estes termos não dão direito de usar a marca ou os personagens além do previsto na licença.',
    ] },
    { title: 'Preços, pagamento e cupons', id: 'precos', paragraphs: [
      'Os preços aparecem na loja, em moeda brasileira, e são confirmados na sacola e no pagamento, antes de você pagar. O valor cobrado é o exibido no pagamento.',
      'O pagamento é feito por Pix ou cartão e processado pela Stripe. A KeyToTwo não recebe nem guarda os dados completos do cartão.',
      'Cupons seguem as condições informadas na divulgação (valor, validade e limite de uso), não podem ser trocados por dinheiro e podem ser encerrados quando a validade terminar ou em caso de uso indevido.',
      'Se um preço for publicado com erro evidente, muito diferente do valor praticado (por falha técnica ou de digitação, por exemplo), a Chalk Labs pode cancelar o pedido antes da liberação e devolver todo o valor pago, ou oferecer a compra pelo preço correto.',
      'O pedido só é concluído quando a Stripe confirma o pagamento. Pagamento recusado, não concluído ou expirado não gera cobrança nem acesso.',
    ] },
    { title: 'Entrega e acesso', id: 'entrega', paragraphs: [
      'A entrega é digital. Assim que o pagamento é confirmado, os jogos aparecem em Meus jogos, na sua conta, e um e-mail com botões de download é enviado para o endereço da conta. A confirmação costuma ser imediata, mas pode levar alguns minutos.',
      'Os botões de download do e-mail valem por 30 dias. Depois disso, os jogos continuam em Meus jogos.',
      'Os downloads em Meus jogos ficam disponíveis enquanto a conta existir e o serviço KeyToTwo estiver em funcionamento, sem obrigação de hospedagem permanente dos arquivos. Se o serviço for encerrado, você será avisado por e-mail com pelo menos 30 dias de antecedência, para baixar os arquivos; a licença das cópias baixadas continua valendo. Recomendamos guardar uma cópia dos PDFs.',
      'O site e os downloads podem ficar fora do ar por manutenção ou falha. Nesses casos, o acesso é restabelecido assim que possível. Se um problema impedir o acesso a um jogo comprado, fale com o atendimento.',
    ] },
    { title: 'Atualizações dos jogos', id: 'atualizacoes', paragraphs: [
      'A Chalk Labs pode corrigir erros, atualizar, melhorar ou substituir os arquivos dos jogos. A versão nova fica em Meus jogos sem custo adicional e pode ocupar o lugar da anterior, que não precisa continuar disponível para download.',
      'Uma atualização não retira as características essenciais do jogo informadas na página do produto no momento da compra.',
      'Não há obrigação de produzir atualizações, conteúdos extras ou jogos novos. Atualizar um jogo comprado é diferente de lançar outro produto, como um jogo novo, uma expansão ou outra edição, que pode ser vendido separadamente.',
    ] },
    { title: 'Reembolso e contestações', id: 'reembolso', paragraphs: [
      'Os jogos são conteúdo digital entregue logo depois da confirmação do pagamento, a seu pedido. Antes de pagar, você é informado de que, a partir da liberação, o arquivo fica disponível para download e cópia.',
      'Você pode desistir da compra em até 7 dias depois de receber os jogos, sem explicar o motivo (Código de Defesa do Consumidor, art. 49). Depois desse prazo, só há reembolso nos casos da Política de reembolso e da lei. As regras completas estão na Política de reembolso (keytotwo.com.br/reembolsos), que faz parte destes termos.',
      'Se você contestar o pagamento no banco ou na operadora do cartão (chargeback), o acesso aos jogos do pedido fica suspenso enquanto a contestação estiver aberta. Se ela for encerrada a favor da Chalk Labs, o acesso volta. Se for encerrada a seu favor, ou se o valor for devolvido, a compra é desfeita e a licença dos jogos do pedido termina.',
    ] },
    { title: 'Responsabilidades', id: 'responsabilidade', paragraphs: [
      'Os jogos são produtos de entretenimento. Não prometemos nenhum resultado no relacionamento, e eles não substituem orientação ou acompanhamento profissional.',
      'O resultado da impressão depende da impressora, do papel, da tinta e das configurações usadas. O guia da Ajuda traz recomendações, mas a impressão e os materiais são de sua responsabilidade.',
      'Alguns jogos pedem tesoura, estilete ou outros materiais cortantes. Use-os com cuidado, sobre uma base adequada, e mantenha-os longe de crianças. Peças pequenas não são indicadas para crianças pequenas.',
      'A Chalk Labs não responde por danos causados por uso em desacordo com estes termos ou com as instruções dos jogos, por culpa exclusiva de quem usa ou de terceiros, nem por problemas no seu próprio aparelho, impressora ou conexão com a internet (Código de Defesa do Consumidor, art. 14, § 3º).',
      'Nada nestes termos afasta direitos que a lei garante ao consumidor e que não podem ser limitados por contrato.',
    ] },
    { title: 'Dados pessoais', id: 'dados', paragraphs: [
      'O tratamento de dados pessoais segue a Política de privacidade (keytotwo.com.br/privacidade).',
    ] },
    { title: 'Alterações destes termos', id: 'alteracoes', paragraphs: [
      'Estes termos têm versão e data, indicadas no topo da página. A versão aceita no pagamento rege aquela compra.',
      'A Chalk Labs pode atualizar os termos para refletir mudanças no serviço ou na lei. A versão nova vale para as compras feitas depois da publicação.',
      'Ajustes no funcionamento do serviço, como canais de atendimento, meios de pagamento ou recursos do site, valem a partir da publicação, sem reduzir os direitos de compras anteriores.',
      'Mudanças que afetem o acesso a jogos já comprados serão avisadas por e-mail com antecedência. O aviso informa a mudança; ele não reduz, por si só, os direitos garantidos pela versão aceita na compra.',
    ] },
    { title: 'Lei aplicável e foro', id: 'foro', paragraphs: [
      'Estes termos seguem a lei brasileira, em especial o Código de Defesa do Consumidor (Lei nº 8.078/1990) e o Marco Civil da Internet (Lei nº 12.965/2014).',
      `Antes de qualquer medida, fale com o atendimento em ${company.email}: a maioria dos problemas se resolve por e-mail. Se houver disputa judicial, ela pode ser proposta no foro do domicílio do consumidor.`,
    ] },
    { title: 'App KeyToTwo', id: 'app', paragraphs: [
      'Estas regras valem para o app. As regras dos jogos e da loja estão nas seções acima. Onde as duas falarem da mesma coisa, no app vale esta seção.',
      'Os caminhos citados aqui são os da versão 1.4.0. Até a 1.3.0, Ajustes se chama Meu perfil, e Sair do casal fica em Perfil do casal.',
    ], parts: [
      { title: '1. O serviço', paragraphs: [
        'O KeyToTwo é um app de lazer e convivência para casais, oferecido pela CHALK LABS CONSULTORIA EM TI LTDA (CNPJ 66.782.936/0001-20). Atendimento: contato@keytotwo.com.br.',
        'Para usar, é preciso ter 18 anos ou mais e informar a data de nascimento verdadeira. Se soubermos que uma conta é de menor de idade, ela será encerrada.',
      ] },
      { title: '2. Sua conta', paragraphs: [
        [
          'A conta é pessoal. Cuide da sua senha e do seu aparelho: você responde pelo que for feito com a sua conta, salvo se o uso indevido vier de uma falha nossa.',
          'Informe dados verdadeiros e não crie conta em nome de outra pessoa.',
          'Se perceber um acesso que não é seu, troque a senha e avise o atendimento.',
        ],
      ] },
      { title: '3. O espaço do casal', paragraphs: [
        [
          'O espaço é dividido entre duas contas. O que uma pessoa cria nele, a outra vê, menos o que o app diz ser só seu, como a conversa com o Kito.',
          'As duas pessoas podem mudar ou apagar memórias, fotos e notas do casal.',
          'Convide só quem tem uma relação com você e concorda em participar.',
          '**Não controlamos o que o seu par faz com o que vê no app, como tirar uma captura de tela ou contar a outra pessoa.**',
          '**Não somos parte da relação de vocês.** Não decidimos quem tem razão nem com quem fica uma lembrança, e não entregamos a uma pessoa o conteúdo privado da outra, salvo por ordem judicial ou obrigação legal.',
          'Se uma das contas for excluída, o que é do casal fica com quem continuou, como explica a [Política de privacidade](/privacidade#app).',
        ],
      ] },
      { title: '4. O Kito e a inteligência artificial', paragraphs: [
        [
          'O Kito é um personagem. As respostas dele são geradas por inteligência artificial, podem conter erros e podem não servir para o seu caso.',
          '**O Kito não é psicólogo, médico nem advogado. O que ele diz não é diagnóstico, terapia nem aconselhamento profissional. As decisões sobre a sua vida e a sua relação são suas.**',
          '**O Kito não é um serviço de emergência, e ninguém acompanha as conversas em tempo real.** Em risco, procure ajuda: CVV 188, SAMU 192, Polícia 190, Central de Atendimento à Mulher 180.',
          'Conversar com a inteligência artificial faz parte do Pro. O uso tem limites por dia ou por mês. O app avisa quando um limite é atingido.',
          'A empresa que fornece a inteligência artificial pode mudar, como explica a Política de privacidade.',
          'Se uma resposta for ofensiva ou inadequada, avise no app, quando houver essa opção, ou pelo atendimento.',
        ],
      ] },
      { title: '5. Planos e assinatura', paragraphs: [
        [
          'O app tem uma parte grátis e recursos pagos, o **Pro**. **O Pro é uma assinatura por casal:** uma pessoa assina, e ele vale para as duas contas enquanto o casal estiver ativo no app. Até a versão 1.3.0, o app também chama esse plano de Pro a dois.',
          'Quem cobra é a App Store ou o Google Play, na conta da loja de quem assina. O preço, o período e o que está incluído aparecem antes da compra.',
          '**A assinatura renova sozinha ao fim de cada período, mensal ou anual, até você cancelar.** O cancelamento é feito na loja: na App Store, até 24 horas antes da renovação; no Google Play, antes da data da renovação. Você continua com o Pro até o fim do período pago.',
          '**O teste grátis, quando houver, vale uma vez e vira assinatura paga se você não cancelar antes do fim.** O app manda um lembrete perto do fim, mas ele pode não chegar, por exemplo se você estiver sem internet. Vale a data mostrada pela loja.',
          '**Excluir a conta ou apagar o app não cancela a assinatura.** Cancele na loja.',
          'O pagamento fica com a loja, e é ela que recebe e analisa o pedido de reembolso. Se precisar de ajuda, fale com o atendimento. Isso não tira os seus direitos, como o de arrependimento em 7 dias (Código de Defesa do Consumidor, art. 49).',
          'Se o preço mudar, a loja avisa antes e, quando for preciso, pede o seu aceite. O preço novo não vale para o período já pago.',
          'Se quem assina o Pro sair do casal ou excluir a conta, o par mantém o Pro por 30 dias.',
        ],
      ] },
      { title: '6. Pontos, chaves e conquistas', paragraphs: [
        'Pontos, chaves, figurinhas e conquistas fazem parte da brincadeira. **Eles não valem dinheiro, não podem ser vendidos nem trocados fora do app e não são devolvidos quando a conta é excluída.** Podemos ajustar as regras deles, corrigir erros e desfazer ganhos obtidos por falha ou fraude.',
      ] },
      { title: '7. O que você cria', paragraphs: [
        [
          'O que você escreve e envia continua sendo seu.',
          'Você nos autoriza, sem custo, a guardar, copiar, adaptar o formato e mostrar esse conteúdo a você e ao seu par, e a passá-lo aos fornecedores do app, só para o app funcionar e enquanto ele precisar estar guardado. Não usamos o seu conteúdo em propaganda nem o vendemos.',
          'Você garante que pode usar o que envia. Se uma foto mostra outra pessoa, peça a autorização dela.',
          'Se você nos mandar uma sugestão sobre o app, podemos usá-la sem pagamento e sem dizer que veio de você.',
        ],
      ] },
      { title: '8. O que não é permitido', paragraphs: [
        [
          'Enviar conteúdo ilegal, ameaças, ofensas, discriminação ou qualquer conteúdo sexual com menores de idade.',
          'Enviar imagem íntima de alguém sem autorização.',
          'Usar o app para vigiar, pressionar, perseguir ou ameaçar o par ou outra pessoa.',
          'Tentar fazer o Kito agir fora das regras, revelar as instruções dele ou gerar conteúdo proibido.',
          'Entrar na conta de outra pessoa, burlar limites ou pagamentos, sobrecarregar o serviço ou usar robôs para coletar dados.',
          'Copiar, vender ou alugar o app ou partes dele, ou desmontar o código, salvo quando a lei permitir.',
          'Usar as perguntas, os baralhos, as ideias, os textos ou as ilustrações para criar outro produto ou treinar sistemas de inteligência artificial.',
        ],
        'O uso é pessoal. Para uso comercial ou profissional, peça autorização por escrito.',
        '**Conteúdo contra você.** Se alguém enviou uma imagem íntima sua sem autorização, ou usa o app contra você, escreva para contato@keytotwo.com.br com o assunto "Conteúdo contra mim" e diga o que é e onde está. Analisamos e, quando for o caso, removemos o conteúdo e tomamos as medidas da seção 10.',
      ] },
      { title: '9. A nossa marca', paragraphs: [
        'O app, o nome KeyToTwo, o personagem Kito, as perguntas, os baralhos, os textos, as ilustrações e o código pertencem à Chalk Labs ou são usados com autorização. Você recebe uma licença pessoal, limitada e intransferível para usar o app enquanto estes termos valerem. Compartilhar telas do app nas suas redes, sem fim comercial e sem expor outra pessoa, é permitido.',
      ] },
      { title: '10. Suspensão e encerramento', paragraphs: [
        [
          'Você pode parar de usar e excluir a conta quando quiser, em Ajustes › Excluir conta.',
          'A partir da versão 1.2.0 do app, você também pode sair do casal sem excluir a conta, em Ajustes › Vocês dois › Sair do casal. Não precisa do acordo do seu par e não tem volta: o espaço do casal fica só com ele, para ver.',
          'Se houver indício de violação destes termos, fraude ou risco a alguém, podemos remover o conteúdo, limitar recursos, suspender ou encerrar a conta. A medida será proporcional ao caso.',
          'Avisamos o motivo por e-mail, e você pode responder pelo atendimento. Em caso grave, ou quando o aviso puder causar dano ou atrapalhar uma apuração, agimos antes e avisamos depois, se a lei permitir.',
          '**Se a conta for encerrada por uma violação comprovada, não há devolução do período já pago, salvo quando a lei ou a loja garantir. Para parar as próximas cobranças, cancele a assinatura na loja.**',
        ],
      ] },
      { title: '11. Funcionamento e mudanças no app', paragraphs: [
        [
          'Cuidamos para o app funcionar bem, mas ele pode ficar fora do ar por manutenção, falha ou problema de fornecedores, como internet, hospedagem, inteligência artificial e lojas. Voltamos assim que possível.',
          '**Guarde uma cópia das fotos e dos textos importantes para você. O app não é um serviço de backup.**',
          'Podemos melhorar, trocar ou encerrar recursos, e algumas versões antigas podem deixar de funcionar. Se uma mudança retirar algo essencial do plano que você já pagou, avisaremos antes, e você poderá cancelar. Quando couber devolução do período não usado, ela será feita conforme a lei e as regras da loja.',
          'Se o app for encerrado, avisaremos com pelo menos 30 dias de antecedência, salvo se a lei, a segurança ou a loja exigir um prazo menor.',
        ],
      ] },
      { title: '12. Até onde vai a nossa responsabilidade', paragraphs: [
        'Respondemos pelos danos que causarmos, na forma da lei. Com essa base:',
        [
          '**O app é uma ajuda para a convivência. Não prometemos nenhum resultado na sua relação.**',
          '**Não respondemos por decisões tomadas a partir do app, nem por brigas, separações ou combinados entre vocês, quando o dano não vier de um defeito do app.**',
          '**Não respondemos por dano causado só por você ou por outra pessoa, como o conteúdo que o par enviou ou o uso de uma senha que você compartilhou** (Código de Defesa do Consumidor, art. 14, § 3º).',
          '**Não respondemos por problemas do seu aparelho, da sua internet ou das lojas, nem por eventos fora do nosso controle que não façam parte do risco do serviço.**',
          '**Como o uso é só pessoal, não respondemos por prejuízo de negócio ou de uso comercial.**',
          'As ideias de encontro são sugestões. Confira antes preço, horário, segurança e restrições de saúde ou de alimentação.',
        ],
        'Nada nestes termos tira direitos que a lei garante ao consumidor.',
        'Quem usar o app de forma ilegal ou contra estes termos responde pelos danos que causar a outras pessoas e à Chalk Labs, na forma da lei.',
      ] },
      { title: '13. App Store e Google Play', paragraphs: [
        'Estes termos são entre você e a Chalk Labs, não com a Apple nem com o Google. O suporte, o conteúdo e as reclamações sobre o app são responsabilidade nossa, dentro destes termos e da lei. Você também precisa seguir as regras da loja em que baixou o app. No iPhone, vale junto o contrato de licença padrão da Apple; se os dois discordarem, vale o que for mais favorável a você, quando a lei brasileira assim determinar.',
      ] },
      { title: '14. Mudanças nestes termos', paragraphs: [
        'Podemos atualizar estes termos. A versão e a data ficam no topo da página. Se a mudança afetar os seus direitos ou a sua assinatura, avisaremos antes, por e-mail ou no app. Se você não concordar, pode cancelar a assinatura e excluir a conta. A mudança não vale para trás.',
      ] },
      { title: '15. Regras gerais', paragraphs: [
        [
          'Se uma parte destes termos for considerada inválida, o resto continua valendo.',
          'Se deixarmos de cobrar uma regra em um caso, isso não significa que abrimos mão dela.',
          'Se o KeyToTwo passar para outra empresa, ela assume estes termos e a Política de privacidade, e você será avisado.',
          'Vale a lei brasileira. Antes de ir à Justiça, fale com o atendimento: quase tudo se resolve por e-mail. Se não resolver, a ação pode ser proposta no foro do seu domicílio.',
        ],
      ] },
    ] },
  ],
}

const reembolso: LegalContent = {
  title: 'Política de reembolso',
  version: '2026-12-29',
  versionLabel: 'Versão de 29 de dezembro de 2026',
  intro: 'Os jogos KeyToTwo são arquivos digitais liberados logo depois da confirmação do pagamento. Esta política explica quando há reembolso e o que fazer se algo der errado. Ela faz parte dos Termos de uso.',
  sections: [
    { title: 'Entrega imediata e reembolso', id: 'regra', paragraphs: [
      'Ao pagar, você pede a entrega imediata do conteúdo digital e declara estar ciente de que, a partir da liberação, o arquivo fica disponível para download e cópia. Esse aceite fica registrado no pedido, com a versão dos termos e o momento em que foi dado.',
      'A liberação acontece quando o pagamento é confirmado: os jogos aparecem em Meus jogos e o e-mail de entrega é enviado.',
      `Você pode desistir da compra em até 7 dias depois de receber os jogos, sem explicar o motivo (Código de Defesa do Consumidor, art. 49). Escreva para ${company.email}, a partir do e-mail da sua conta, com o número do pedido. Confirmamos o recebimento por e-mail e devolvemos todo o valor pago.`,
      'Com a desistência, a compra é desfeita: a licença e o acesso aos jogos do pedido terminam, e as cópias baixadas devem ser apagadas.',
      'Depois dos 7 dias, só há reembolso nos casos desta política e da lei.',
      'Antes da liberação, a compra não está concluída: se o pagamento não for confirmado, não há cobrança. Se você pagou e o acesso não foi liberado, escreva para o atendimento.',
    ] },
    { title: 'Quando corrigimos, reenviamos ou devolvemos', id: 'excecoes', paragraphs: [
      'Mesmo depois dos 7 dias, você tem solução nestes casos, como garante o Código de Defesa do Consumidor:',
      [
        'Arquivo com defeito: o PDF não abre, está corrompido, incompleto ou diferente do anunciado. Corrigimos e reenviamos o arquivo. Se não for resolvido em até 30 dias, você pode escolher a devolução do valor pago pelo jogo com defeito.',
        'Jogo não entregue: o pagamento foi confirmado, mas os jogos não apareceram em Meus jogos. Liberamos o acesso; se não for possível, devolvemos o valor.',
        'Cobrança em duplicidade ou com erro: você foi cobrado duas vezes pelo mesmo pedido ou por um valor diferente do exibido no pagamento. Estornamos o valor cobrado a mais.',
      ],
      'Dificuldade de impressão, falta de materiais ou o jogo não agradar não são defeito do arquivo, mas você pode desistir da compra nos primeiros 7 dias. Para imprimir melhor, veja o guia na Ajuda.',
    ] },
    { title: 'Como pedir', id: 'como-pedir', paragraphs: [
      `Escreva para ${company.email}, a partir do e-mail da sua conta, com o número do pedido (ele aparece em Pedidos, no Portal). Se for um problema, conte o que aconteceu e, se puder, mande uma captura de tela. Para desistir em até 7 dias, basta dizer que quer desistir.`,
      'Respondemos em até 5 dias.',
      'A devolução, quando houver, é feita pela Stripe, no mesmo meio de pagamento. No cartão, o prazo para aparecer na fatura depende do banco emissor. No Pix, o valor volta para a conta de origem quando a devolução é feita em até 90 dias do pagamento; depois disso, combinamos com você outra forma de devolução.',
      'Quando um pedido é reembolsado, a compra é desfeita: a licença e o acesso aos jogos dele terminam.',
    ] },
    { title: 'Contestações (chargeback)', id: 'contestacoes', paragraphs: [
      'Contestar um pagamento direto no banco ou na operadora do cartão é um direito seu. Enquanto a contestação estiver aberta, o acesso aos jogos do pedido fica suspenso.',
      'Se a contestação for encerrada a favor da Chalk Labs, o acesso volta. Se for encerrada a seu favor, a compra é desfeita e o acesso aos jogos do pedido termina em definitivo.',
      'Só a contestação feita de má-fé, de uma compra recebida e reconhecida, pode levar às medidas da seção Suspensão e encerramento da conta, nos Termos de uso.',
    ] },
  ],
}

const privacidade: LegalContent = {
  title: 'Política de privacidade',
  version: '2026-12-29',
  versionLabel: 'Versão de 29 de dezembro de 2026',
  intro: 'Esta política explica quais dados pessoais a KeyToTwo trata, para quê, com quem compartilha, por quanto tempo guarda e como você exerce seus direitos, conforme a Lei Geral de Proteção de Dados (LGPD, Lei nº 13.709/2018).',
  sections: [
    { title: 'Quem cuida dos seus dados', id: 'controladora', paragraphs: [
      `A controladora dos dados é a ${company.legalName}, CNPJ ${company.cnpj}, dona da marca KeyToTwo.`,
      `Por ser agente de tratamento de pequeno porte (Resolução CD/ANPD nº 2/2022), a Chalk Labs não indicou encarregado de dados. O canal para qualquer assunto sobre dados pessoais é ${company.email}.`,
    ] },
    { title: 'Quais dados tratamos', id: 'dados', paragraphs: [
      [
        'Conta: e-mail, data de criação, confirmação do e-mail e data do último acesso. Se você entra com o Google, também o nome e a foto do perfil que o Google compartilha. Se você cria uma senha, ela é guardada só de forma cifrada (hash).',
        'Perfil, se você preencher em Minha conta: nome, data de nascimento e WhatsApp, todos opcionais. Se você entra com o Google, o nome vem preenchido com o do Google, e você pode trocar ou apagar.',
        'Compras: itens da sacola, pedidos, produtos, valores, cupom usado, datas, a versão dos termos aceita e o momento do aceite, e as referências do pagamento na Stripe.',
        'Acesso aos jogos: a sua biblioteca em Meus jogos e o registro de cada download, inclusive dos gratuitos (qual arquivo e quando).',
        'Preferência de e-mail: se você aceita receber novidades, com o histórico de quando aceitou ou retirou o aceite, por onde e qual versão do texto viu.',
        'E-mails enviados: tipo da mensagem (entrega, lembrete ou novidade), endereço, situação do envio (entregue, devolvido, marcado como spam ou descadastrado), se a mensagem foi aberta e quais links foram clicados.',
        'Uso da loja: eventos como conta confirmada, item colocado ou tirado da sacola, pagamento iniciado e pedido pago, ligados à sua conta.',
        'Lista de espera do app: os dados de quem entra na lista, explicados na seção "Lista de espera do app", abaixo.',
        'Indicação: quando você chega pelo link de um parceiro ou de uma campanha e compra em até 30 dias, o pedido guarda qual foi o parceiro, a data da chegada, a página de entrada e as marcas de campanha do link (como utm_source).',
        'Registros de acesso: o serviço de login e a hospedagem registram endereço IP, data e hora dos acessos e dados do navegador.',
        'Visitas ao site, sem cookie: as páginas abertas e a ordem entre elas, os botões e links clicados (o texto do botão e, num link para outro site, só o domínio), até onde você rola cada página, se começou e se terminou o formulário da lista de espera, de onde você chegou (o domínio do site anterior e as marcas de campanha do link) e o tipo de aparelho e de sistema. Não guardamos o seu endereço IP e não ligamos as visitas à sua conta nem ao seu e-mail.',
        'Navegação, só se você aceitar os cookies: páginas visitadas, de onde você chegou, tipo de aparelho e de navegador, cidade aproximada e ações como ver um jogo, colocar na sacola e comprar, medidas pelo Google Analytics sem o seu e-mail nem ligação com a sua conta.',
        'Pagamento: os dados do cartão ou do Pix (como número do cartão, nome e documento, quando pedidos) são informados direto à Stripe. A KeyToTwo não recebe nem guarda o número do cartão.',
      ],
      'No site e na loja, não pedimos dados pessoais sensíveis. Os dados do app KeyToTwo estão na seção App KeyToTwo, abaixo.',
    ] },
    { title: 'Para que usamos e com qual base legal', id: 'finalidades', paragraphs: [
      [
        'Criar e manter a conta, processar compras, entregar os jogos, enviar os e-mails de acesso e de pedido e prestar atendimento: execução do contrato (LGPD, art. 7º, V).',
        'Chamar você pelo nome no site e nos e-mails e, quando precisar, falar com você pelo WhatsApp sobre a conta ou um pedido: execução do contrato (art. 7º, V). Não mandamos propaganda pelo WhatsApp.',
        'Usar a data de nascimento para conhecer a faixa de idade de quem joga e confirmar que a conta é de maior de idade: legítimo interesse (art. 7º, IX).',
        'Guardar pedidos e registros de pagamento e cumprir obrigações fiscais e contábeis: cumprimento de obrigação legal (art. 7º, II).',
        'Guardar registros de acesso pelo prazo do Marco Civil da Internet: cumprimento de obrigação legal (art. 7º, II).',
        'Prevenir fraude e abuso, proteger a conta, os arquivos e o serviço, tratar contestações e defender direitos: legítimo interesse (art. 7º, IX) e exercício regular de direitos (art. 7º, VI).',
        'Entender o uso da loja para melhorar o site e os jogos, com eventos ligados à conta: legítimo interesse (art. 7º, IX).',
        'Saber se os e-mails chegam, são abertos e quais links são clicados, para garantir a entrega e melhorar as mensagens: legítimo interesse (art. 7º, IX).',
        'Saber de onde vêm as compras e calcular a comissão dos parceiros que divulgam a loja, ligando o pedido ao link ou ao cupom do parceiro: legítimo interesse (art. 7º, IX).',
        'Contar as visitas ao site sem cookie, para saber quais páginas funcionam, por onde as pessoas chegam e onde desistem: legítimo interesse (art. 7º, IX). Para separar uma pessoa da outra no mesmo dia, o servidor mistura o endereço IP e o navegador com um valor sorteado a cada dia e apagado no dia seguinte. O IP não é guardado, e o código que sai dessa mistura não reconhece você em outro dia. Se o seu navegador envia o sinal de privacidade global (GPC), a sua visita não é contada.',
        'Medir as visitas ao site com o Google Analytics, para saber o que funciona e de onde as pessoas chegam: consentimento (art. 7º, I), que você dá ou recusa no aviso de cookies e muda a qualquer momento em "Cookies", no rodapé.',
        'Enviar novidades, ofertas, lembrete da sacola e dicas depois da compra: consentimento (art. 7º, I), que você dá e retira em Minha conta ou pelo link de cada e-mail. Para escolher o que enviar, usamos o que está na sua conta, como se você já comprou e quais jogos tem; assim não oferecemos um jogo que você já tem.',
      ],
      'Comprar não depende de aceitar e-mails de novidades. Retirar o consentimento não afeta os e-mails de acesso e de pedido. Não vendemos dados pessoais.',
      'Para saber se um e-mail foi aberto, ele leva uma imagem invisível; para saber dos cliques, os links passam pelo serviço de envio antes de chegar ao site.',
      'Os jogos gratuitos são a exceção: para baixá-los, é preciso ter conta e aceitar os e-mails de novidades (LGPD, art. 9º, § 3º). Quem retira o aceite depois continua baixando os gratuitos.',
    ] },
    { title: 'Com quem compartilhamos', id: 'compartilhamento', paragraphs: [
      'Usamos fornecedores que tratam dados em nosso nome (operadores), só para as finalidades acima. São eles, pelo que fazem:',
      [
        'Banco de dados, login e funções do site: os dados ficam em servidores em São Paulo.',
        'Pagamentos: a Stripe processa o Pix e o cartão e previne fraude. Ela também trata dados de pagamento como controladora, para cumprir obrigações próprias, conforme a política dela.',
        'Envio dos e-mails: entrega as mensagens e avisa se cada uma chegou, voltou, foi aberta, teve um link clicado ou foi marcada como spam.',
        'Armazenamento dos arquivos dos jogos: o download sai direto desse serviço, que registra o acesso técnico. Ele guarda também as cópias de segurança do banco de dados, cifradas.',
        'Google: login com a conta Google, quando você escolhe essa opção, e o Google Analytics, que mede as visitas só se você aceitar os cookies.',
        'WhatsApp: quando falamos com você por lá, a conversa passa pelo WhatsApp, da Meta, que segue a política dele.',
        'Hospedagem: os servidores no Brasil que publicam o site e organizam o envio dos e-mails.',
        'Segurança: um serviço que protege o site contra ataques e confere, na tela de entrada, se o acesso vem de uma pessoa ou de um robô. Ele trata o endereço IP e dados técnicos do navegador.',
      ],
      `O nome de cada fornecedor é informado a quem pedir, por ${company.email}.`,
      'Os parceiros que divulgam a loja, com link ou cupom próprio, não recebem dados pessoais: só o total de visitas, de vendas e de valores do link e do cupom deles.',
      'Também podemos compartilhar dados quando a lei exigir, por ordem judicial ou de autoridade competente, ou para defender direitos.',
      'Os fornecedores de pagamento, de envio dos e-mails, de armazenamento dos arquivos e de segurança e o Google podem tratar dados fora do Brasil, em países como os Estados Unidos e os da União Europeia. As transferências ligadas à conta, à compra e à entrega são necessárias para executar o contrato com você (LGPD, art. 33, IX). A do Google Analytics só acontece se você aceitar os cookies. Todas seguem as garantias contratuais desses fornecedores (art. 33, II).',
    ] },
    { title: 'Por quanto tempo guardamos', id: 'retencao', paragraphs: [
      [
        'Conta, perfil, sacola, biblioteca, preferência de e-mail e histórico de consentimento: enquanto a conta existir. O perfil sai na hora em que você apaga um campo ou exclui a conta.',
        'Pedidos e registros de pagamento: pelo prazo exigido pela legislação fiscal e para defesa em eventual processo (em regra, 5 anos). Se você excluir a conta, os pedidos ficam sem o seu e-mail e sem ligação com você, só com produtos, valores, datas e a referência do pagamento na Stripe.',
        'E-mails enviados: o registro de cada mensagem é apagado 90 dias depois do envio.',
        'Cópias de segurança: o banco de dados tem cópias cifradas, usadas só para recuperar o serviço depois de uma falha. O que você apaga ou exclui sai delas quando cada cópia vence: em até 30 dias nas diárias e em até 12 meses nas mensais.',
        'Registros de acesso: 6 meses, como exige o Marco Civil da Internet (Lei nº 12.965/2014, art. 15).',
        'Lista de supressão: e-mails que voltaram, reclamaram de spam ou pediram descadastro continuam numa lista para não receberem novidades, mesmo depois da exclusão da conta. É ela que garante essa escolha.',
        'Eventos de uso e de download: enquanto a conta existir. Depois da exclusão, ficam sem ligação com você, só como estatística.',
        'Indicação: no navegador, 30 dias desde a chegada pelo link; no pedido, pelo mesmo prazo do pedido.',
        'Visitas ao site: o detalhe de cada visita fica 62 dias; depois, ficam só os totais por dia e por página.',
        'Google Analytics: 14 meses, o prazo configurado na ferramenta. A sua escolha sobre os cookies fica guardada no navegador por 12 meses; depois, o aviso pergunta de novo.',
      ],
    ] },
    { title: 'Lista de espera do app', id: 'lista-de-espera', paragraphs: [
      'Na página do app KeyToTwo (keytotwo.com.br/app), quem quer saber do lançamento entra na lista de espera, sem precisar de conta na loja.',
      [
        'Dados: nome, e-mail, a data do cadastro e do aceite, a versão do texto aceito e de onde você chegou (as marcas de campanha do link, como utm_source). Não pedimos o e-mail nem outro dado do seu par.',
        'Para quê: avisar por e-mail quando o app sair e mandar novidades do KeyToTwo. Base legal: consentimento (LGPD, art. 7º, I), que você dá ao marcar o aceite no formulário.',
        'Por quanto tempo: até você pedir para sair ou até 12 meses depois do lançamento do app, o que vier primeiro.',
        `Para sair: use o link de descadastro de qualquer e-mail ou escreva para ${company.email} a partir do e-mail cadastrado.`,
        'Depois do cadastro, aparece o convite do grupo da comunidade no WhatsApp. Entrar é opcional; no grupo, quem participa vê o seu número, e vale a política do WhatsApp.',
      ],
      'Para frear robôs, o formulário tem um campo escondido e um limite de envios por endereço IP. O IP fica só na memória do servidor por alguns minutos e não é guardado com o cadastro.',
    ] },
    { title: 'Seus direitos', id: 'direitos', paragraphs: [
      'A LGPD (art. 18) garante a você, a qualquer momento:',
      [
        'confirmar se tratamos seus dados e ter acesso a eles;',
        'corrigir dados incompletos, inexatos ou desatualizados;',
        'pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários, excessivos ou tratados em desacordo com a lei;',
        'receber seus dados num formato estruturado (portabilidade);',
        'pedir a eliminação dos dados tratados com o seu consentimento e retirar o consentimento;',
        'saber com quem compartilhamos seus dados e as consequências de não dar o consentimento;',
        'se opor a um tratamento feito em desacordo com a lei.',
      ],
      'Sem precisar escrever, em Minha conta você corrige o nome, a data de nascimento e o WhatsApp, baixa uma cópia dos seus dados (arquivo JSON com conta, perfil, pedidos, biblioteca, consentimentos, downloads e e-mails), muda a preferência de e-mail e exclui a conta. A exclusão é imediata e encerra o acesso à conta e aos downloads (a licença das cópias já baixadas continua valendo, como dizem os Termos de uso); os pedidos ficam guardados sem identificação, como explicado acima.',
      `Para os demais pedidos, escreva para ${company.email} a partir do e-mail da conta. Podemos pedir uma confirmação de identidade antes de atender. Respondemos em até 15 dias.`,
      'Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).',
    ] },
    { title: 'Cookies e armazenamento no navegador', id: 'navegador', paragraphs: [
      'Cookies de análise (Google Analytics): só com o seu aceite no aviso de cookies. Eles contam as visitas e as ações na loja, sem ligação com a sua conta. Não usamos cookies de publicidade, e os sinais do Google para anúncios ficam desligados.',
      'Você muda a escolha a qualquer momento em "Cookies", no rodapé. Recusar não muda nada no uso do site e apaga os cookies do Google Analytics deste navegador.',
      'A contagem de visitas do próprio site não usa cookie e não grava nada no seu navegador.',
      'Quando você entra na conta, o navegador guarda a sessão no armazenamento local (localStorage), para você continuar conectado. Ela é apagada quando você sai da conta. A sacola de quem ainda não entrou e a sua escolha sobre os cookies também ficam no armazenamento local do navegador.',
      'Quem chega pelo link de um parceiro ou de uma campanha tem a indicação guardada no armazenamento local por 30 dias: o apelido do parceiro, a data, a página de entrada e as marcas do link. Ela serve para o cupom do parceiro entrar sozinho no pagamento e para o pedido saber de onde você veio. A visita conta só como número, sem dado seu, e um link novo toma o lugar do anterior.',
      'Na página de pagamento, o formulário da Stripe é carregado e pode gravar cookies próprios, usados para segurança e prevenção de fraude. Ao entrar com o Google, você passa pela página do Google, que segue a política dele.',
    ] },
    { title: 'Segurança', id: 'seguranca', paragraphs: [
      'Usamos conexão cifrada (HTTPS), senhas guardadas como hash, códigos de acesso de uso único, links de download assinados e temporários e acesso ao banco só pelos sistemas da loja, com o mínimo de permissões.',
      'Nenhum sistema é totalmente seguro. Se houver um incidente que possa causar risco ou dano relevante, avisaremos você e a ANPD, como manda a lei.',
    ] },
    { title: 'Menores de idade', id: 'menores', paragraphs: [
      'O site e a conta são para maiores de 18 anos. Não tratamos de propósito dados de crianças e adolescentes. Se soubermos de uma conta de menor de idade, ela será excluída.',
    ] },
    { title: 'App KeyToTwo', id: 'app', paragraphs: [
      'O app KeyToTwo é um espaço privado para um casal: perguntas do dia, encontros, memórias com fotos, notas, lista de desejos e conversas com a ajuda do Kito. Esta seção explica os dados que o app trata, além do que já está descrito para o site.',
      'Os caminhos citados aqui são os da versão 1.4.0. Até a 1.3.0, Ajustes se chama Meu perfil, Sair do casal fica em Perfil do casal, e Seus dados e a IA fica no fim da aba Cuidar.',
    ], parts: [
      { title: 'Quais dados o app trata', paragraphs: [
        [
          '**Conta:** e-mail, senha (só cifrada, nunca em texto), datas de criação e de último acesso. Se você entra com o Google ou a Apple, também o nome e, no Google, a foto que eles compartilham.',
          '**Perfil:** nome, data de nascimento e, se você quiser, apelido, gênero e foto de perfil. Quem criou a conta antes da versão 1.2.0 também informou como conheceu o app.',
          '**Seus contatos** (opcional, a partir da versão 1.4.0): o seu WhatsApp e o seu usuário do Instagram, se você escrever em Editar perfil, e a data em que você aceitou receber novidades no WhatsApp, se aceitar.',
          '**Sobre mim** (tudo opcional): medidas, gostos, o que você não gosta, alergias e cuidados, e o que ajuda num dia ruim. Só você e seu par veem.',
          '**Casal:** a ligação entre as duas contas, a data de início, o tipo e a moradia da relação.',
          '**O que vocês criam:** respostas das perguntas do dia, reações e comentários, memórias e fotos, encontros vividos com notas e comentários, notas, lista de desejos, check-ups da semana, pedidos e conversas de casal, pontos, chaves e conquistas.',
          '**Conversas com o Kito (IA):** o que você escreve na conversa com o Kito e na "Conversa difícil", as respostas dele e as "Descobertas do Kito" (antes, "Carta do Kito").',
          '**O que o Kito lembra** (só no Pro, a partir da versão 1.2.0): trechos curtos que o Kito escreve a partir do que você conta a ele. Veja "O que o Kito lembra", abaixo.',
          '**Sua opinião sobre o Kito:** se você diz que uma resposta ajudou ou não, guardamos o voto. Se não ajudou, também o motivo, o comentário que você escrever e, só se você marcar, a resposta do Kito. No fim da "Conversa difícil", guardamos o comentário nos dois casos.',
          '**Sua opinião sobre o conteúdo do app:** se você diz que gostou ou não de uma pergunta do dia, de uma ideia de encontro, de uma carta dos baralhos ou de uma cena do Papo maluco, guardamos o voto. Se não gostou, também o motivo e o comentário que você escrever. Seu par não vê.',
          '**Aparelho:** identificador para notificações, plataforma e preferências de aviso.',
          '**Registros de acesso:** endereço IP, data e hora de quando você entra na conta e de quando abre o app, e dados técnicos do aparelho.',
          '**Uso do app:** a versão instalada, quanto tempo por dia o app fica aberto na tela, quais ofertas do Pro você viu, se tentou assinar, em quais avisos tocou e quantas vezes usou o Kito.',
          '**Falhas do app** (a partir da versão 1.2.0): quando o app fecha sozinho ou dá erro, um relatório técnico com o tipo do erro, o ponto do código, a tela aberta, o modelo do aparelho, a versão do sistema e do app e um identificador da instalação. O app não põe nele o que vocês escrevem, as fotos, o nome nem o e-mail.',
          '**Assinatura:** plano, período, datas de início, renovação e fim, e se há falha de cobrança. Não recebemos dados do cartão: o pagamento é feito na App Store ou no Google Play.',
        ],
      ] },
      { title: 'A inteligência artificial do Kito', paragraphs: [
        'O Kito usa a inteligência artificial de uma empresa especializada. **Hoje, é a Anthropic**, dos Estados Unidos. Nada do que você escreve vai para ela antes de você aceitar no app.',
        '**O que vai para a IA:**',
        [
          'Na conversa com o Kito, em "Antes de falar" e na "Conversa difícil": o que você escreve, as mensagens anteriores daquela conversa, o gênero das duas pessoas (para o Kito escrever certo) e, no Pro, o que o Kito lembra.',
          'Nas "Descobertas do Kito", que pedem o aceite das duas pessoas: respostas já reveladas, comentários, encontros, memórias escritas, agradecimentos e pedidos aceitos do mês, a média do casal no check-up (sem "Vida íntima" e sem "Fé") e um resumo das edições anteriores.',
        ],
        '**O que não vai:** seu e-mail, suas fotos e a identificação da sua conta. O seu nome e o do seu par são trocados por uma marca antes do envio. Outros nomes e detalhes que você escrever no texto vão como você escreveu.',
        '**O que a Anthropic faz com isso:** pelas regras dela para empresas, ela não usa esses textos para treinar modelos e os apaga em até 30 dias. Há uma exceção: um texto que os sistemas dela marcam como violação das regras de uso pode ficar guardado por até 2 anos (e o registro dessa marcação, por até 7), ou pelo prazo que a lei exigir.',
        '**A empresa de IA pode mudar.** Podemos trocar a Anthropic por outra, ou usar mais de uma, para melhorar o Kito ou manter o serviço no ar. Se isso acontecer:',
        [
          'escolheremos uma empresa que, pelas regras contratadas, não use os seus textos para treinar modelos e tenha prazo para apagá-los;',
          'antes de qualquer texto seu ir para ela, esta página dirá quem é, em que país fica e qual é o prazo;',
          'o app avisará você e pedirá um novo aceite. Se você não aceitar, o Kito com IA para, e o resto do app continua funcionando.',
        ],
        'As respostas do Kito são geradas por IA e podem errar. Elas não substituem terapia nem atendimento médico. Evite escrever dados que o Kito não precisa saber, como documentos, senhas, endereços e o nome completo de outras pessoas.',
      ] },
      { title: 'O que o Kito lembra', paragraphs: [
        'No Pro, a partir da versão 1.2.0, o Kito guarda trechos curtos do que você conta, para você não precisar explicar tudo de novo: sobre você, sobre o seu par (só pelo que você contou), sobre vocês dois, o que ajuda e assuntos em aberto. Os trechos são escritos pela IA e podem juntar o que você disse em momentos diferentes.',
        [
          '**Só você vê**, em "O que eu lembro". O seu par não vê nem é avisado.',
          '**Você manda:** pode apagar um trecho, apagar todos ou desligar a lembrança, e continuar conversando com o Kito.',
          '**O que ele é instruído a não guardar:** violência, risco à vida, detalhes da vida sexual, diagnóstico, remédio, traição, senha, endereço e documento. Se algo assim aparecer na lista, você pode apagar na hora.',
        ],
      ] },
      { title: 'Dados sensíveis', paragraphs: [
        'Alguns assuntos do app podem tocar em saúde, vida sexual ou religião, que a LGPD trata como dados sensíveis (art. 11).',
        [
          '**Conversas com o Kito e o que ele lembra:** só são tratados porque você escreve e envia, com o seu consentimento específico, dado no app antes de usar o Kito com IA. Você pode retirá-lo quando quiser em Ajustes › Seus dados e a IA. Ao retirar, o que o Kito lembra é apagado.',
          '**"Descobertas do Kito":** têm um aceite próprio, das duas pessoas, que cada uma retira na tela delas.',
          '**Check-up da semana:** o item "Vida íntima" só entra se as duas pessoas aceitarem, e não vai para a IA. O item "Fé" só entra se um de vocês ligar, e também não vai para a IA. Vocês podem desligar os dois quando quiserem.',
          '**Alergias e cuidados, em "Sobre mim":** só existem se você escrever. Só você e seu par veem, não vão para a IA, e você pode apagar quando quiser.',
        ],
        'Sem esses consentimentos, o resto do app continua funcionando.',
      ] },
      { title: 'Para que usamos', paragraphs: [
        [
          'Fazer o app funcionar para vocês dois: execução do contrato (LGPD, art. 7º, V).',
          'Mandar avisos, que você pode desligar em Ajustes › Notificações: consentimento e legítimo interesse (art. 7º, I e IX).',
          'Conversar com você sobre o app, pelo WhatsApp ou pelo Instagram que você deixou, e mandar novidades no WhatsApp, só se você marcar essa opção: consentimento (art. 7º, I). Para retirar, apague o contato ou desmarque a opção em Editar perfil.',
          'Gerar as respostas do Kito com IA e lembrar do que você contou: consentimento (art. 11, I).',
          'Cobrar e liberar a assinatura: execução do contrato (art. 7º, V).',
          'Entender como o app é usado e melhorar o app e o Kito: legítimo interesse (art. 7º, IX). Nessa análise, podemos usar ferramentas de IA, que recebem o primeiro nome e números de uso (como dias e minutos de uso e quantas ações), nunca o que vocês escrevem nem as fotos.',
          'Descobrir e corrigir falhas: legítimo interesse (art. 7º, IX).',
          'Segurança, prevenção de abuso e cumprimento de obrigação legal (art. 7º, II e IX).',
          'Defender direitos em processo judicial, administrativo ou arbitral (art. 7º, VI, e art. 11, II, "d").',
        ],
        'Não vendemos dados, não mostramos anúncios e não usamos os dados para rastrear você em outros apps ou sites.',
      ] },
      { title: 'Com quem compartilhamos', paragraphs: [
        'Só com os fornecedores necessários para o app funcionar:',
        [
          '**Supabase:** banco de dados, login e funções do servidor. Onde: Brasil (São Paulo).',
          '**Backblaze B2:** guardar as fotos (privadas, abertas só por link assinado e temporário). Onde: EUA.',
          '**Anthropic** (a empresa de IA de hoje): gerar as respostas do Kito e escolher o que ele lembra, só se você aceitou; e nos ajudar a analisar os números de uso. Onde: os dados ficam guardados nos EUA e podem ser processados em outros países.',
          '**Google Firebase:** entregar as notificações e receber os relatórios de falhas. Onde: EUA e outros países onde o Google tem servidores. No iPhone, a entrega das notificações também passa pela Apple.',
          '**RevenueCat, Apple e Google:** assinatura e pagamento. Onde: EUA.',
          '**Amazon SES:** e-mails de cadastro e de senha. Onde: EUA.',
          '**WhatsApp e Instagram (Meta):** a conversa com você sobre o app, só se você deixou o contato. Vale também a política da Meta.',
        ],
        '**Transferência internacional:** com exceção do Supabase, esses fornecedores tratam dados fora do Brasil, conforme o art. 33 da LGPD, só para a finalidade indicada na lista e pelos prazos da seção seguinte. A Chalk Labs escolhe os fornecedores e responde a você; cada um cuida da segurança do serviço que presta. Usamos conexão cifrada, acesso restrito e só os dados necessários. Para saber mais, escreva para contato@keytotwo.com.br.',
        '**Autoridades:** podemos entregar dados quando a lei ou uma ordem judicial exigir, ou para defender direitos.',
        '**Seu par:** o que você cria no espaço do casal (memórias, fotos, encontros, notas, respostas reveladas) é visto pelas duas contas. A conversa com o Kito e o que ele lembra são só seus. Na "Conversa difícil", o seu par vê o cartão que você aprovar e o que você escrever para ele, não o que você escreveu ao Kito. Não controlamos o que o seu par faz com o que vê, como uma captura de tela.',
        '**Outras pessoas:** se você enviar a foto ou falar de alguém, tenha a autorização dessa pessoa quando ela for necessária. Quem aparece no app e quer a retirada pode escrever para contato@keytotwo.com.br.',
      ] },
      { title: 'Por quanto tempo guardamos', paragraphs: [
        [
          '**Conta, perfil, o que vocês criam e uso do app:** enquanto a conta existir.',
          '**Conversa com o Kito:** até você começar uma conversa nova, ficar 30 dias sem usar, mudar ou encerrar o casal ou excluir a conta.',
          '**O que o Kito lembra:** até você apagar, retirar o aceite da IA, mudar ou encerrar o casal ou excluir a conta. Começar uma conversa nova não apaga. Com a lembrança desligada ou sem o Pro, o Kito para de usar e de guardar, e os trechos ficam na lista para você ver e apagar.',
          '**"Conversa difícil":** o que cada um escreveu e os cartões, só enquanto a conversa está aberta. Depois, ficam o tema, as datas, as avaliações e os combinados que vocês salvaram na nota do casal. Para vocês poderem ajustar um combinado, o app guarda uma cópia deles, com quem propôs e a mudança sugerida, por até 60 dias.',
          '**"Descobertas do Kito":** enquanto o casal estiver ativo no app.',
          '**Sua opinião sobre o Kito e sobre o conteúdo do app:** enquanto a conta existir.',
          '**Notificações dentro do app:** até 3 dias depois de vistas; as não vistas, 30 dias.',
          '**Relatórios de falhas:** 90 dias; depois disso, o Google começa a apagá-los.',
          '**Registros de acesso:** o IP, a data e a hora em que você abre o app, por 6 meses, como exige o Marco Civil da Internet (Lei nº 12.965/2014, art. 15), mesmo que você exclua a conta antes. Os dados do aparelho, enquanto você estiver conectado nele.',
          '**Registros de cobrança:** pelo prazo exigido por lei.',
          '**Cópias de segurança:** o banco de dados tem cópias protegidas, usadas só para recuperar o app depois de uma falha. O que você apaga sai delas em até 7 dias.',
          '**Exceção:** mesmo depois da exclusão, podemos guardar o mínimo necessário para cumprir a lei ou nos defender em um processo, e só por esse tempo (LGPD, art. 16, I, e art. 7º, VI).',
        ],
      ] },
      { title: 'Sair do casal', paragraphs: [
        'Em Ajustes › Vocês dois › Sair do casal, sem excluir a conta (a partir da versão 1.2.0 do app). As memórias, fotos, encontros e notas do casal ficam só com o seu par, inclusive as fotos que você enviou, e o seu primeiro nome ou apelido continua aparecendo para ele. São apagados as suas respostas, os check-ups, os pedidos entre vocês, as suas conquistas, as suas conversas com o Kito, o que ele lembra, a sua foto de perfil e as fotos dos seus desejos. A sua conta e o que é só seu continuam. O seu par não recebe notificação, mas vê que você saiu quando abre o app.',
      ] },
      { title: 'Excluir a conta', paragraphs: [
        'Pelo app, em Ajustes › Excluir conta, ou pela página keytotwo.com.br/excluir-conta. São apagados a sua conta, o seu perfil, a sua foto, as suas respostas, as suas conversas com o Kito e o que ele lembra. Se o seu par continuar no app, as memórias, fotos e encontros do casal ficam com ele, inclusive as fotos que você enviou, e o seu primeiro nome ou apelido continua aparecendo para ele. Se não houver par, o espaço do casal inteiro é apagado. Excluir a conta não cancela a assinatura: cancele nos ajustes da App Store ou do Google Play.',
      ] },
      { title: 'Segurança', paragraphs: [
        'Vale o que está na seção Segurança, acima. Cuidamos dos seus dados, mas nenhum sistema é totalmente seguro. Proteja a sua senha e o seu aparelho: quem os usa pode ver o que está no app.',
      ] },
      { title: 'Idade', paragraphs: [
        'O app é para maiores de 18 anos. Pedimos a data de nascimento para conferir. Se soubermos que uma conta é de menor de idade, ela será encerrada.',
      ] },
      { title: 'Seus direitos', paragraphs: [
        'Os mesmos da seção Seus direitos, acima (acesso, correção, portabilidade, exclusão, revogação do consentimento e informação sobre compartilhamento), pelo contato@keytotwo.com.br. Podemos confirmar a sua identidade antes de atender. Não entregamos a você o que é só do seu par, e um pedido pode ser recusado quando a lei permitir; nesse caso, explicamos o motivo.',
      ] },
    ] },
    { title: 'Alterações desta política', id: 'alteracoes', paragraphs: [
      'Esta política tem versão e data, indicadas no topo da página. Se ela mudar de forma relevante, avisaremos no site e, quando for o caso, por e-mail ou no app. Quando a mudança afetar algo que depende do seu consentimento, como a empresa que fornece a IA do Kito, o app pedirá um novo aceite antes.',
    ] },
    { title: 'Contato', id: 'contato', paragraphs: [
      `Dúvidas e pedidos sobre dados pessoais: ${company.email}.`,
    ] },
  ],
}

export const legal: Record<'termos' | 'reembolso' | 'privacidade', LegalContent> = { termos, reembolso, privacidade }

// Excluir a conta do app (keytotwo.com.br/excluir-conta, 2026-12-01): o Google Play pede um endereço na web onde a pessoa
// pede a exclusão da conta e dos dados sem o app. Texto do rascunho do app (keytotwo-app/docs/legal/excluir_conta.md),
// com o prazo de resposta confirmado em 2026-12-02. O pedido sem o app é um e-mail com o assunto pronto.
export const appAccountDeletion = {
  title: 'Excluir sua conta do KeyToTwo',
  subject: 'Excluir minha conta',
  answer: 'Respondemos em até 15 dias.',
  inApp: 'Abra o KeyToTwo › Ajustes › Excluir conta (até a versão 1.3.0, Meu perfil › Excluir conta) e confirme com a sua senha ou, se você entra com o Google ou a Apple, entrando de novo com essa conta. A exclusão é na hora.',
  deleted: [
    'Sua conta, seu e-mail e sua senha.',
    'Seu perfil e sua foto.',
    'Suas respostas das perguntas do dia e as suas conversas com o Kito, com o que ele lembra.',
    'Se você não tem par no app: o espaço do casal inteiro (memórias, fotos, encontros, notas).',
  ],
  kept: [
    'Se o seu par continua no app: as memórias, fotos e encontros do casal ficam com ele, inclusive as fotos que você enviou. Ninguém mais entra no espaço do casal pela sua conta.',
    'Registros de cobrança que a lei manda guardar.',
  ],
  subscription: 'Excluir a conta não cancela a assinatura. Cancele antes nos ajustes da App Store ou do Google Play.',
} as const
