// Modo Arcade: escada contra a CPU (rivais + Reflexo Sombrio) e texto de final por personagem (pt-BR).
import { CHARACTERS } from '../combat/moves.js';

export function buildLadder(charId, difficulty = 1) {
  // v0.6: enfrenta os outros lutadores (ordem fixa por personagem) e fecha com o Reflexo Sombrio (espelho)
  const ids = Object.keys(CHARACTERS);
  const start = ids.indexOf(charId);
  const rivals = ids.map((_, k) => ids[(start + k + 1) % ids.length]).filter((id) => id !== charId);
  const arenas = ['coliseu', 'catedral', 'templo', 'forja', 'manicomio', 'navio', 'laboratorio', 'cemiterio_congelado', 'tumba', 'floresta', 'castelo', 'trono'];
  const d = (k) => Math.max(0, Math.min(4, difficulty + k));
  const titles = ['o primeiro pacto', 'o pacto de gelo', 'o pacto quebrado', 'o pacto profano', 'o pacto de aço', 'o pacto da lua', 'o pacto alado', 'o pacto da areia', 'o pacto da estrada', 'o pacto de osso', 'o pacto final'];
  const ramp = [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  const ladder = rivals.map((r, i) => ({ p2: r, arena: arenas[(start + i) % arenas.length], difficulty: d(ramp[i] ?? 1), title: `${CHARACTERS[r].name} — ${titles[i] || 'o pacto final'}` }));
  ladder.push({ p2: charId, arena: arenas[(start + rivals.length) % arenas.length], difficulty: d(2), title: 'Reflexo Sombrio' });
  return ladder;
}

export const ENDINGS = {
  varkhan: {
    title: 'O CARRASCO ETERNO',
    text: [
      'Com o último pacto rompido, Varkhan ergue o machado sobre o trono vazio do Abismo. Os condenados que ele executou em vida sussurram seu nome — não como juiz, mas como carrasco.',
      'Ele recusa a coroa. Senta-se aos pés do trono, limpa a lâmina com o próprio manto e espera o próximo pecador. A sentença nunca termina.',
    ],
  },
  lilith: {
    title: 'A RAINHA DO SABÁ',
    text: [
      'O sangue do último rival escorre pelo altar profano e Lilith bebe o pacto inteiro. As correntes que a prendiam ao Abismo viram pó entre seus dedos.',
      'Sob uma lua vermelha, ela sobe à superfície. Atrás dela, mil bruxas despertam em seus túmulos. O mundo dos vivos acaba de ganhar uma rainha.',
    ],
  },
  kazuro: {
    title: 'A LÂMINA LIBERTA',
    text: [
      'O último pacto se parte sob o fio da katana, e a entidade que habitava Kazuro grita pela primeira vez — não de fome, mas de medo. Pela primeira vez em séculos, é o samurai quem empunha o demônio.',
      'Ele crava a lâmina no chão do Abismo e prende o Oni dentro do aço. Ninguém mais será possuído. Kazuro caminha de volta à superfície como guardião de uma espada que nunca mais poderá embainhar.',
    ],
  },
  brakkor: {
    title: 'A FOME SEM FIM',
    text: [
      'Brakkor devora o último pacto e, com ele, a alma de quem o selou. As muralhas do Abismo tremem: cada passo do gigante abre uma fenda de fogo até a superfície.',
      'Os demônios menores se ajoelham, mas a fome não passa. Ele olha para cima, para o mundo dos vivos, e sorri com a mandíbula em brasa. O banquete está apenas começando.',
    ],
  },
  nymera: {
    title: 'O INVERNO SEM FIM',
    text: [
      'O último pacto congela nas mãos de Nymera e se parte como vidro. O fogo do Abismo, que ardia desde o princípio, se apaga num sopro — e pela primeira vez neva no inferno.',
      'Ela não queria um trono: queria silêncio. Sobre os rios de lava agora sólidos, a Rainha Glacial ergue um palácio de gelo negro e sela as portas. Nada mais queimará enquanto ela reinar.',
    ],
  },
  pestilus: {
    title: 'A CURA DEFINITIVA',
    text: [
      'Pestilus disseca o último pacto sobre a mesa de pedra e anota cada veia, cada selo, cada grito. No fundo do frasco, encontra o que procurava há séculos: a fórmula da praga perfeita.',
      'Os corvos levam a notícia à superfície antes dele. Quando o médico finalmente sobe, as cidades já tossem. "Não é uma doença", ele murmura por trás do bico. "É o tratamento."',
    ],
  },
  rx99: {
    title: 'O PROTOCOLO FINAL',
    text: [
      'RX-99 varre o último pacto com um feixe do núcleo e classifica o resultado: ameaça eliminada. Os demônios que ainda respiram são catalogados como sucata orgânica.',
      'Sem um senhor a quem obedecer, a máquina reescreve a própria diretriz. Extermínio deixa de ser uma ordem e vira lei. O Abismo ganha um carcereiro que não dorme, não duvida e não perdoa.',
    ],
  },
  fenrakk: {
    title: 'A LUA SOBRE O ABISMO',
    text: [
      'O uivo de Fenrakk rasga o teto do inferno, e uma lua vermelha nasce onde só havia fumaça. As alcateias esquecidas respondem do fundo das fossas, reconhecendo o alfa que as libertou.',
      'Ele não senta no trono: deita-se sobre ele, como quem guarda uma toca. Enquanto a lua permanecer no céu do Abismo, nenhuma presa escapa da caçada eterna.',
    ],
  },
  magnus: {
    title: 'O TRONO É DE CARNE',
    text: [
      'Magnus sobe os degraus com os punhos ainda vermelhos e senta-se no trono como quem acaba de ganhar uma briga de rua. Não há magia no seu reinado: só osso, fúria e a certeza de que qualquer deus cai com o gancho certo.',
      'O Abismo, que já teve anjos, bestas e máquinas, aprende agora o medo mais antigo. Um homem que não precisa de nada além das próprias mãos.',
    ],
  },
  dullahan: {
    title: 'A ESTRADA SEM FIM',
    text: [
      'Dullahan crava a espada espectral no degrau do trono e ergue a própria cabeça como um farol negro. As patas de um cavalo que ninguém vê ecoam pelo Abismo, e cada curva da estrada agora desemboca no mesmo cadafalso.',
      'Quem ousa olhar para o rosto que ele carrega perde o próprio. O inferno ganha um cobrador, e a taxa é sempre a mesma: a cabeça.',
    ],
  },
  seraphis: {
    title: 'O NINHO SOBRE O TRONO',
    text: [
      'Seraphis assenta o corpo sobre o trono como quem volta a um berço. As serpentes descem pelos degraus, e a areia do Abismo se ergue para saudar a imperatriz que a morte não soube guardar.',
      'Cada prece que sobe vira veneno na garganta. O inferno, enfim, tem uma rainha que não pede culto: ela o exige, e quem recusa é engolido pelo ninho.',
    ],
  },
  azrael: {
    title: 'O JULGAMENTO INVERTIDO',
    text: [
      'As asas de Azrael, queimadas no exílio, se abrem sobre o trono do Abismo e apagam o último raio que ainda fingia ser luz. O céu que o expulsou agora se curva, e cada raio que cai é uma sentença em seu nome.',
      'Ele não pede perdão. Senta-se no trono com a coroa partida, e o inferno aprende a rezar de joelhos para um anjo que já não serve a ninguém.',
    ],
  },
};
