// Uma lenda por capítulo, contada à noite por um dos bichos (npc = id do NPC no capítulo).
// Cada lenda termina ligando a história a um fato de verdade: a lenda não é tratada como mentira,
// e sim como o jeito que um povo encontrou de explicar e cuidar do lugar onde vive.
// Textos recontados com palavras próprias; as lendas são de domínio público e têm muitas versões.

export const LENDAS = {
  pantanal: {
    id: 'lenda-minhocao', npc: 'jac', titulo: 'O Minhocão', origem: 'ribeirinhos do Pantanal e do rio Paraguai', e: '🪱',
    paginas: [
      'Chegue mais perto, filhote, que a noite é boa para histórias. Os pescadores daqui falam do Minhocão: um bicho comprido como um rio, de couro grosso, que vive cavando debaixo da terra e da água.',
      'Dizem que, quando ele passa, o barranco desaba de uma vez, árvores inteiras caem no rio e canoas viram sem ninguém ver por quê. Tem rio que mudou de lugar de um ano para o outro, e a culpa, contam, foi dele.',
    ],
    ciencia: 'Ninguém nunca achou um Minhocão. Mas os barrancos caem de verdade: a correnteza da cheia escava a terra por baixo da margem até ela desabar. Isso se chama erosão. No Pantanal, o rio Taquari carregou tanta areia que abriu caminhos novos e mudou de curso, alagando fazendas inteiras.',
  },
  cerrado: {
    id: 'lenda-tainakan', npc: 'ser', titulo: 'Tainá-Kan, a estrela', origem: 'povo Karajá, do rio Araguaia', e: '⭐',
    paginas: [
      'Olhe ali, perto do horizonte: aquela luz que brilha mais que todas. Os Karajá contam que uma moça olhava para ela toda noite e desejou casar com a estrela.',
      'A estrela desceu do céu como um homem, Tainá-Kan. Ele trouxe sementes que ninguém conhecia, como milho e mandioca, e ensinou o povo a plantar. Há várias versões da história, mas em todas foi a estrela que trouxe a roça para a aldeia.',
    ],
    ciencia: 'Essa luz forte que aparece no fim da tarde ou antes do amanhecer não é uma estrela: é o planeta Vênus. Ele não tem luz própria, brilha refletindo a luz do Sol. Como fica entre a Terra e o Sol, só aparece perto do horizonte, logo depois do pôr do sol ou pouco antes de o Sol nascer. Por isso também é chamado de estrela-d\'alva.',
  },
  amazonia: {
    id: 'lenda-boto', npc: 'boto', titulo: 'O Boto', origem: 'ribeirinhos da Amazônia', e: '🎩',
    paginas: [
      'Hehe... à noite me perguntam se é verdade o que falam de nós. Contam nas comunidades do rio que, em noite de festa, o boto sai da água transformado num moço elegante, de roupa branca e chapéu.',
      'Ele dança a noite toda e encanta todo mundo. O chapéu nunca sai da cabeça, porque esconderia o furo de respirar que boto tem no alto da cabeça. Antes de o dia clarear, ele volta correndo para o rio e vira boto de novo.',
    ],
    ciencia: 'Boto não vira gente, mas é um bicho surpreendente: enxerga com sons (ecolocalização) e respira mesmo por um furo no alto da cabeça. Por causa da lenda, muitos ribeirinhos tinham medo de fazer mal ao boto, e isso o protegeu por muito tempo. Hoje ele está ameaçado pela pesca predatória e pelo mercúrio do garimpo.',
  },
  caatinga: {
    id: 'lenda-saci', npc: 'carc', titulo: 'O Saci do redemoinho', origem: 'folclore de todo o Brasil', e: '🧢',
    paginas: [
      'Viu aqueles redemoinhos que passam de dia, levantando poeira? Os mais velhos dizem que dentro de cada um tem um Saci: um menino de uma perna só, gorro vermelho e cachimbo.',
      'Ele esconde coisas, embaraça o rabo dos cavalos e queima o feijão. Para pegar o Saci, diz a história, basta jogar uma peneira em cima do redemoinho e tomar o gorro dele. Sem o gorro, ele perde o poder.',
    ],
    ciencia: 'O redemoinho de poeira tem explicação: o chão muito quente esquenta o ar que está em cima dele. Esse ar quente sobe depressa, o ar em volta corre para ocupar o lugar e tudo começa a girar. Por isso aparecem nas horas mais quentes, em terreno seco e aberto como a Caatinga.',
  },
  mata: {
    id: 'lenda-curupira', npc: 'bugio', titulo: 'O Curupira', origem: 'povos tupi; registrado pelo padre Anchieta em 1560', e: '👣',
    paginas: [
      'Escute bem, que daqui do alto eu vejo tudo. A mata tem um guardião: o Curupira, um menino de cabelo vermelho como fogo e com os pés virados para trás.',
      'Quem segue as pegadas dele acha que vai para um lado e vai para o outro. Assim ele faz se perder quem caça mais do que precisa ou derruba árvore à toa. Já em 1560, o padre José de Anchieta escreveu que os indígenas da costa tinham medo do Curupira.',
    ],
    ciencia: 'Pegadas contam histórias de verdade. Pesquisadores identificam bichos pelo rastro: tamanho, número de dedos, marca de unha. Hoje também usam armadilhas fotográficas, câmeras que disparam sozinhas quando um bicho passa. A lenda e a ciência dizem a mesma coisa: a mata está cheia de olhos, e caçar ou desmatar tem consequência.',
  },
  pampa: {
    id: 'lenda-boitata', npc: 'grax', titulo: 'O Boitatá', origem: 'folclore do Sul e de todo o Brasil; contado desde o século XVI', e: '🐍',
    paginas: [
      'Está escuro, mas fique de olho no banhado. Os gaúchos contam do Boitatá, uma cobra de fogo com olhos enormes, que corre pelos campos à noite.',
      'Dizem que ele protege o campo: quem põe fogo no pasto à toa leva um susto com o Boitatá. Quem vê aquela luz deve ficar parado, de olhos fechados, até ela ir embora.',
    ],
    ciencia: 'Há quem veja mesmo luzes azuladas sobre banhados e brejos. É o fogo-fátuo: plantas e bichos mortos apodrecem debaixo da água e soltam gases, como o metano, que às vezes se acendem no ar e brilham por alguns instantes. Banhados guardam muita matéria orgânica, e por isso o Boitatá "mora" neles.',
  },
  litoral: {
    id: 'lenda-sereia', npc: 'tart', titulo: 'A Sereia dos pescadores', origem: 'pescadores do litoral brasileiro', e: '🧜',
    paginas: [
      'Sente aqui na areia, filhote. Os pescadores contam de sereias: metade mulher, metade peixe, que cantam no mar ao anoitecer.',
      'Quem escuta o canto esquece o caminho de volta. Por isso, dizem, pescador esperto volta para a praia antes de a noite cair.',
    ],
    ciencia: 'Muitos navegantes antigos juraram ter visto sereias. Em 1493, Cristóvão Colombo escreveu que viu três, "não tão bonitas como pintam". Provavelmente eram peixes-bois, mamíferos grandes e mansos que boiam com a cabeça para fora d\'água. O peixe-boi-marinho vive no litoral do Nordeste e é o mamífero aquático mais ameaçado do Brasil.',
  },
  araucarias: {
    id: 'lenda-gralha', npc: 'cutia', titulo: 'A gralha que pediu para plantar', origem: 'folclore do Paraná', e: '💙',
    paginas: [
      'Shh, a Dona Gralha está dormindo, então eu conto. Dizem que, antigamente, a gralha era uma ave escura e triste, que não sabia para que servia.',
      'Ela pediu para ter uma missão. Então ganhou penas azuis como o céu e o trabalho de plantar pinheiros: enterrar pinhões pela serra para nascerem novas araucárias. Desde então, dizem que quem mata uma gralha-azul leva azar.',
    ],
    ciencia: 'A gralha não planta de propósito, mas planta. Ela e eu enterramos pinhões para comer no inverno e esquecemos parte dos esconderijos. Os pinhões esquecidos germinam. Biólogos chamam isso de dispersão de sementes por animais. Sem gralhas e cutias, a araucária teria muito mais dificuldade para se espalhar.',
  },
  cidade: {
    id: 'lenda-cobragrande', npc: 'coruja', titulo: 'A Cobra Grande debaixo da cidade', origem: 'Belém do Pará e outras cidades da Amazônia', e: '🐉',
    paginas: [
      'Corujas não dormem cedo. Já ouviu falar da Cobra Grande? Em Belém, contam que uma cobra gigante dorme debaixo da cidade, com a cabeça num canto e o rabo no outro.',
      'Dizem que, se um dia ela acordar e se mexer, as ruas racham e a água sobe por todo lado.',
    ],
    ciencia: 'Debaixo de muitas cidades corre mesmo algo comprido e escondido: rios e córregos que foram canalizados e cobertos por ruas. Em São Paulo, o rio Anhangabaú passa por baixo do vale que tem o nome dele. Quando chove forte, a água não cabe nos canais e não entra no asfalto: é a enchente. A Cobra Grande, de certo modo, ainda acorda.',
  },
};
