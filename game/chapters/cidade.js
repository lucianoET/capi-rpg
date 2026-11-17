// Capítulo 9 · Cidade — o rio que passa na cidade.
// Mecânicas: avenida com carros e semáforo (atravessar na faixa quando o sinal fecha para eles);
// trecho de rio com esgoto, que machuca quem nada ali; mudas plantadas na margem viram mata ciliar.
// Em vez de pistas do bando, a Capi descobre as três causas da sujeira do rio.
import * as THREE from 'three';
import { box, legs4 } from '../engine.js';

const rioZ = x => 52 + Math.sin(x / 16) * 4;
const LAGO = { x: 28, z: 80, r: 7 };
const AV = 36, FAIXA = 47.5, SUJO = 64; // avenida (z), faixa de pedestres (x), começo do esgoto (x)
const CHAO = 10; // a cidade fica num platô, acima do canal
const C = { grass: '#6cbf3f', dirt: '#7a5a3a', mud: '#5f5a48', brita: '#8f8c80', concreto: '#9c9a92', calcada: '#aeaba2', asfalto: '#4a4d52', faixa: '#ececec', linha: '#e6c94a', sub: '#6b6b6b', trunk: '#6b4426', leaf: '#3e9b3a', leaf2: '#58b043', ipe: '#f2c72e', ipeR: '#ec8cbc' };
const naCidade = (x, z) => z < rioZ(x) - 7.8;
const naRua = x => (x - 6 + 130) % 13 >= 9;

// ---- modelos ----
function makeGarca() {
  const g = new THREE.Group();
  box(g, .4, .4, .7, '#f6f4ee', 0, 1.0, 0); box(g, .32, .16, .4, '#e6e2d8', 0, 1.02, -.42);
  const head = new THREE.Group(); head.position.set(0, 1.2, .3); g.add(head);
  box(head, .13, .6, .13, '#f6f4ee', 0, .28, 0); box(head, .2, .2, .26, '#f6f4ee', 0, .62, .05);
  box(head, .07, .07, .42, '#e8b62e', 0, .6, .36);
  for (const s of [-1, 1]) box(head, .05, .05, .04, '#111', s * .1, .66, .12);
  const legs = legs4(g, [[-.1, .8, 0], [.1, .8, 0]], .05, .8, '#2a2a2a');
  return { g, head, legs, h: 2.2 };
}
function makeCoruja() {
  const g = new THREE.Group();
  box(g, .36, .44, .32, '#8a6a48', 0, .56, 0); box(g, .26, .3, .06, '#d9c6a0', 0, .52, .17);
  const head = new THREE.Group(); head.position.set(0, .9, 0); g.add(head);
  box(head, .42, .32, .34, '#8a6a48', 0, 0, 0); box(head, .34, .08, .04, '#f2ead6', 0, .1, .18, false);
  for (const s of [-1, 1]) { box(head, .12, .12, .04, '#f2d23a', s * .1, 0, .18, false); box(head, .05, .06, .03, '#111', s * .1, 0, .2, false); }
  box(head, .06, .07, .08, '#c9a23a', 0, -.08, .2, false);
  const legs = legs4(g, [[-.08, .34, 0], [.08, .34, 0]], .05, .34, '#c9b48a');
  return { g, head, legs, h: 1.4 };
}
function makeCaramelo() {
  const g = new THREE.Group();
  box(g, .44, .44, .9, '#d39a4a', 0, .62, 0); box(g, .36, .1, .6, '#f0d6a0', 0, .4, .05, false);
  const head = new THREE.Group(); head.position.set(0, .86, .5); g.add(head);
  box(head, .38, .36, .36, '#d39a4a', 0, 0, .08); box(head, .22, .18, .22, '#e6b870', 0, -.07, .34); box(head, .09, .07, .04, '#2a1a12', 0, -.01, .46, false);
  for (const s of [-1, 1]) { box(head, .06, .06, .05, '#111', s * .11, .07, .26); box(head, .1, .16, .06, '#a8742c', s * .17, .12, -.02).rotation.z = s * .5; }
  const tail = new THREE.Group(); tail.position.set(0, .8, -.45); g.add(tail); box(tail, .08, .08, .4, '#d39a4a', 0, .12, -.16).rotation.x = -.7;
  const legs = legs4(g, [[-.15, .4, .3], [.15, .4, -.3], [.15, .4, .3], [-.15, .4, -.3]], .12, .4, '#b8823a');
  return { g, head, legs, tail, h: 1.5 };
}
function makeCarro(rnd) {
  const g = new THREE.Group(), cor = ['#c8352b', '#f4f1ea', '#2a5fc8', '#e8c23a', '#3a3a3a', '#4f8a4a'][Math.floor(rnd() * 6)];
  const onibus = rnd() < .25, L = onibus ? 5 : 3.2;
  box(g, 1.6, onibus ? 1.5 : .6, L, onibus ? '#e07b2a' : cor, 0, onibus ? 1 : .55, 0);
  if (onibus) box(g, 1.62, .5, L - .6, '#9ab8c8', 0, 1.3, 0, false); else box(g, 1.4, .5, 1.6, '#9ab8c8', 0, 1.1, -.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, .2, .5, .5, '#151515', sx * .8, .25, sz * (L / 2 - .6));
  const farol = new THREE.MeshBasicMaterial({ color: '#fff4c0' });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.3, .18, .05), farol); f.position.set(s * .55, .6, L / 2 + .02); g.add(f); }
  return { g, L };
}
function makeMuda() {
  const g = new THREE.Group();
  box(g, .1, .7, .1, C.trunk, 0, .35, 0, false); box(g, .6, .5, .6, C.leaf2, 0, .9, 0, false); box(g, .36, .3, .36, C.leaf, 0, 1.2, 0, false);
  return g;
}

let trees = [], carros = [], mudas = [], luz, warnCarro = 0, warnSujo = 0, sceneRef;
const sinal = t => { const f = t % 24; return f < 14 ? 'verde' : f < 16 ? 'amarelo' : 'vermelho'; }; // para os carros
function plantar(ctx) {
  if (mudas.length) return;
  for (let i = 0; i < 6; i++) { const x = 58 + i * 4.5, z = rioZ(x) + 5.2 + (i % 2) * .8; const g = makeMuda(); g.position.set(x, ctx.groundAt(x, z), z); sceneRef.add(g); mudas.push(g); }
}

export default {
  id: 'cidade', num: 9, nome: 'Cidade', lema: 'o rio que passa na cidade',
  seed: 9090, rndSeed: 3131, saveKey: 'capi-cidade',
  sky: { day: '#b4cfe0', dusk: '#f0a878', night: '#161a2a', water: '#3a4f48' },
  water: { base: 3.4, amp: .12, period: 80, color: 0x6f8f6a },
  fog: [30, 100],
  floorColor: '#4a463c',
  quests: { garca: 0, coruja: 0, cara: 0 },
  intro: 'O rio desce a serra e atravessa a cidade. É aqui que a água fica suja.<br><small>As capivaras da cidade vivem no parque. Fale com a garça na beira do rio (E)</small>',
  respawnText: 'e acordou no gramado do parque',
  winText: 'Agora os bichos da cidade sabem o que suja o rio: lixo no bueiro, margem sem mata e esgoto sem tratamento. Limpar um rio demora, mas começa assim. Rio abaixo, a lagoa do bando agradece.',

  height(x, z, { fbm, clamp }) {
    const dr = Math.abs(z - rioZ(x));
    let h = z < rioZ(x) ? CHAO : 5.6 + fbm(x / 22, z / 22) * 3 + (fbm(x / 7 + 20, z / 7) - .5);
    h = Math.min(h, 1.5 + dr * 1.1); // canal do rio
    const dl = Math.hypot(x - LAGO.x, z - LAGO.z); if (dl < LAGO.r) h = Math.min(h, 1.4 + dl / LAGO.r * 3.6);
    const de = Math.min(x, z, 95 - x, 95 - z); if (de < 4) h = Math.min(h, 1 + de * 1.2);
    return clamp(Math.round(h), 1, 12);
  },
  blockColor(x, y, z, h, top) {
    const norte = z < rioZ(x);
    if (!top) return y < h - 3 ? '#77777a' : norte ? C.sub : (h <= 3 ? C.mud : C.dirt);
    if (h <= 2) return C.mud;
    if (h === 3) return C.brita;
    if (!norte) return C.grass;
    if (h < CHAO) return C.concreto; // talude do canal
    if (Math.abs(z - AV) <= 2) {
      if (Math.abs(x - FAIXA) < 2) return x % 2 ? C.faixa : C.asfalto;
      return z === AV && x % 4 < 2 ? C.linha : C.asfalto;
    }
    return z < AV - 2 && naRua(x) ? C.asfalto : C.calcada;
  },
  tuftColor: (rnd, x, z) => z < rioZ(x) ? C.concreto : rnd() < .06 ? '#f7e37a' : '#8fd14f', // no talude de concreto o capim some

  places({ findLand }) {
    const SPAWN = findLand(44, 70, 5, 8);
    return {
      SPAWN,
      GARCA: findLand(24, rioZ(24) + 7, 4, 7),
      CORUJA: findLand(72, 74, 5, 8),
      CARA: findLand(53, 31, CHAO, CHAO),
      VIVEIRO: findLand(12, 88, 5, 8),
      PISTAS: [findLand(62, 41, CHAO, CHAO), findLand(80, rioZ(80) + 6, 4, 7), findLand(84, rioZ(84) - 5, 5, 8)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, N, rnd, push, reserved, inMap } = ctx;
    trees = [];
    // prédios: só a casca, com janelas acesas alternadas
    const cores = ['#c9b8a0', '#a8b4c0', '#d8c8b0', '#b0a090', '#9aa6b0', '#c0a898'];
    for (const bz of [7, 20]) for (let bx = 6; bx <= 84; bx += 13) {
      if (reserved.some(p => p.x >= bx - 2 && p.x <= bx + 10 && p.z >= bz - 2 && p.z <= bz + 10)) continue;
      const alt = 4 + Math.floor(rnd() * 6), cor = cores[Math.floor(rnd() * cores.length)];
      for (let x = bx; x < bx + 9; x++) for (let z = bz; z < bz + 8; z++) {
        if (!inMap(x, z) || H[x][z] !== CHAO) continue;
        const borda = x === bx || x === bx + 8 || z === bz || z === bz + 7;
        for (let y = 1; y <= alt; y++) if (borda || y === alt) push(x, CHAO + y, z, borda && y < alt && y % 2 === 0 && (x + z) % 2 === 0 ? (rnd() < .5 ? '#f2d98a' : '#6f8aa0') : cor);
        SOLID[x][z] = CHAO + alt + 1; TREE[x][z] = true;
      }
    }
    // semáforo na faixa
    for (let y = 1; y <= 4; y++) push(45, CHAO + y, AV - 3, '#3a3a3a');
    SOLID[45][AV - 3] = CHAO + 5; TREE[45][AV - 3] = true;
    // árvores do parque
    const addTree = (x, z) => {
      const h = H[x][z], th = 3 + Math.floor(rnd() * 2), k = rnd(), lc = k < .2 ? C.ipe : k < .3 ? C.ipeR : (rnd() < .5 ? C.leaf : C.leaf2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.trunk);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) if (dx * dx + dz * dz + dy * dy * 1.6 <= 5.2 && rnd() > .1) push(x + dx, h + th + dy, z + dz, lc);
      SOLID[x][z] = h + th + 1; TREE[x][z] = true;
    };
    for (let i = 0; i < 2600 && trees.length < 60; i++) {
      const x = 3 + Math.floor(rnd() * (N - 6)), z = 60 + Math.floor(rnd() * 32);
      if (H[x][z] < 5 || H[x][z] > 9 || rnd() > .3) continue;
      if (x > 56 && x < 84 && z < rioZ(x) + 9) continue; // margem pelada no leste: é o que a coruja mostra
      if (trees.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4) || reserved.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue;
      trees.push({ x, z }); addTree(x, z);
    }
  },

  items: {
    grama: { n: 'Grama do parque', e: '🌱', use: c => c.eat(16, 0) },
    pitanga: { n: 'Pitanga', e: '🍒', use: c => c.eat(12, 10) },
    lixo: { n: 'Lixo do rio', e: '🥤', verbo: 'recolher o lixo' },
    muda: { n: 'Muda de árvore', e: '🌳' },
    bola: { n: 'Bola do Caramelo', e: '⚽' },
  },
  itemMesh(type, g) {
    if (type === 'grama') for (let i = 0; i < 4; i++) { const b = box(g, .08, .45, .08, '#a6e35a', (i - 1.5) * .1, .22, (i % 2) * .1); b.rotation.z = (i - 1.5) * .25; }
    if (type === 'pitanga') { box(g, .2, .18, .2, '#d8322a', 0, .12, 0); box(g, .06, .08, .06, '#4a8a2a', 0, .25, 0); }
    if (type === 'lixo') { box(g, .2, .42, .2, '#d8ecf2', 0, .08, 0).rotation.z = 1.2; box(g, .21, .12, .21, '#e0452e', .1, .1, 0).rotation.z = 1.2; box(g, .4, .04, .34, '#f2f2f2', -.2, .02, .1, false); }
    if (type === 'muda') { box(g, .3, .22, .3, '#3a3a3a', 0, .11, 0); box(g, .07, .4, .07, C.trunk, 0, .4, 0); box(g, .34, .22, .34, C.leaf2, 0, .66, 0); }
    if (type === 'bola') { box(g, .4, .4, .4, '#f2f2f2', 0, .2, 0); box(g, .16, .16, .42, '#222', 0, .2, 0, false); box(g, .42, .16, .16, '#222', 0, .2, 0, false); }
  },
  spawnItems({ rnd, N, H, okCell, spawnPickup, WL, pl }) {
    for (let i = 0, k = 0; i < 3000 && k < 22; i++) { const x = Math.floor(rnd() * N), z = 58 + Math.floor(rnd() * 34); if (okCell(x, z, 5, 8)) { spawnPickup('grama', x + .5, H[x][z] + 1, z + .5); k++; } }
    for (let i = 0, k = 0; i < 400 && k < 12; i++) { const t = trees[Math.floor(rnd() * trees.length)]; const x = t.x + (rnd() < .5 ? -1 : 1), z = t.z + Math.floor(rnd() * 3) - 1; if (okCell(x, z, 4, 9)) { spawnPickup('pitanga', x + .5, H[x][z] + 1, z + .5); k++; } }
    for (let i = 0; i < 9; i++) { const x = 8 + i * 6 + rnd() * 3; spawnPickup('lixo', x, WL, rioZ(x) + (rnd() - .5) * 2.4, { float: true }); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, x = Math.floor(pl.VIVEIRO.x + Math.cos(a) * 2.6), z = Math.floor(pl.VIVEIRO.z + Math.sin(a) * 2.6); spawnPickup('muda', x + .5, H[x][z] + 1, z + .5); }
    spawnPickup('bola', LAGO.x + .5, WL, LAGO.z + .5, { quest: true, float: true });
  },
  pistas: { titulo: 'Descubra o que suja o rio', rotulo: 'Causa da sujeira', verbo: 'investigar', desc: ['bueiro entupido de lixo na avenida', 'margem sem mata, desbarrancando', 'cano de esgoto despejando no rio'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'garca', name: 'Dona Garça', model: makeGarca(), pos: pl.GARCA, yaw: Math.PI, ready: c => c.countItem('lixo') >= 5, update: (m, c) => { m.head.rotation.x = Math.max(0, Math.sin(c.tWorld * .8)) * .35; } },
    { id: 'coruja', name: 'Corujinha-buraqueira', model: makeCoruja(), pos: pl.CORUJA, yaw: Math.PI, ready: c => c.countItem('muda') >= 3, update: (m, c) => { m.head.rotation.y = Math.sin(c.tWorld * .9) * 1.2; } },
    { id: 'cara', name: 'Caramelo', model: makeCaramelo(), pos: pl.CARA, yaw: 0, ready: c => c.countItem('bola') > 0, update: (m, c) => { m.tail.rotation.y = Math.sin(c.tWorld * 9) * .5; } },
  ],

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal } = ctx;
    return {
      garca: () => {
        const q = S.q.garca;
        if (q === 0) return ['Capivara nova no parque? Bem-vinda. Eu pescava aqui todo dia, mas olhe o rio: garrafa, sacola, copo. Peixe nenhum aguenta. Recolha 5 lixos que estão boiando e eu mostro de onde eles vêm. Só não nade rio abaixo, depois da curva: ali tem esgoto.', [['Aceitar', () => { S.q.garca = 1; toast('Missão: Lixo no rio'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('lixo') >= 5) return ['Obrigada! Sabe o caminho desse lixo? Alguém joga na calçada, a chuva leva para o bueiro, o bueiro despeja no rio, e o rio leva até o mar. Tem um bueiro entupido lá na avenida. Vá ver, mas atravesse na faixa!', [['Vou lá!', () => { removeItem('lixo', 5); S.q.garca = 2; addXP(60); reveal(0, 18); }]]];
        if (q === 1) return [`Lixo recolhido: ${countItem('lixo')}/5. Nade no trecho de cá, onde a água ainda é só turva.`, [['Tá bom', null]]];
        return ['Quando o lixo vai para a lixeira, o rio agradece. E eu também.', [['Até mais', null]]];
      },
      coruja: () => {
        const q = S.q.coruja;
        if (q === 0) return ['Psiu! Cuidado onde pisa: minha toca é no chão, aqui no gramado. Está vendo a margem do rio ali? Sem árvore nenhuma. Quando chove, a terra desce toda para a água. Traga 3 mudas do viveiro do parque, lá no canto sudoeste, e a gente planta.', [['Aceitar', () => { S.q.coruja = 1; toast('Missão: Mata ciliar'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('muda') >= 3) return ['Plantadas! Isso se chama mata ciliar: protege o rio como os cílios protegem os olhos. As raízes seguram o barranco e a sombra refresca a água. Veja como a margem pelada desbarrancou logo ali.', [['Vou ver', () => { removeItem('muda', 3); S.q.coruja = 2; addXP(60); reveal(1, 18); plantar(ctx); }]]];
        if (q === 1) return [`Mudas: ${countItem('muda')}/3. O viveiro fica no canto sudoeste do parque.`, [['Tá bom', null]]];
        return ['De noite eu caço ratos e baratas. Coruja na cidade é sinal de sorte, não de azar.', [['Até mais', null]]];
      },
      cara: () => {
        const q = S.q.cara;
        if (q === 0) return ['Au! Uma capivara do lado de cá da avenida! Você atravessou na faixa, né? Eu sei onde o esgoto cai no rio, sigo o cheiro todo dia. Mas me ajuda primeiro: minha bola caiu no lago do parque e eu não nado tão bem quanto você.', [['Aceitar', () => { S.q.cara = 1; toast('Missão: A bola do Caramelo'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('bola')) return ['Minha bola! Você é demais. Olha: rio abaixo, na margem de cá, tem um cano grande. É esgoto das casas, jogado no rio sem tratamento. Por isso a água ali fede e não tem peixe. Não entre na água perto dele!', [['Valeu!', () => { removeItem('bola', 1); S.q.cara = 2; addXP(60); reveal(2, 18); }]]];
        if (q === 1) return ['A bola está boiando no lago do parque, do outro lado do rio. Espere o sinal fechar para os carros antes de atravessar.', [['Tá bom', null]]];
        return ['Dizem que vão construir uma estação para tratar o esgoto. Aí o rio volta a ter peixe!', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.garca, 'Lixo no rio', `lixo ${Math.min(5, countItem('lixo'))}/5`],
    [S.q.coruja, 'Mata ciliar', `mudas ${Math.min(3, countItem('muda'))}/3`],
    [S.q.cara, 'A bola do Caramelo', countItem('bola') ? 'leve ao Caramelo' : 'está no lago do parque'],
  ],
  topText: ({ tWorld, P }) => P.pos.z < rioZ(P.pos.x) - 6 ? (sinal(tWorld) === 'vermelho' ? '🚦 carros parados: atravesse na faixa' : '🚦 carros passando: espere') : P.pos.x > SUJO && Math.abs(P.pos.z - rioZ(P.pos.x)) < 6 ? '☣ trecho com esgoto' : '🌳 parque',

  init(ctx) {
    const { scene, rnd, pl } = ctx;
    sceneRef = scene; mudas = []; carros = [];
    for (let i = 0; i < 6; i++) { const c = makeCarro(rnd); scene.add(c.g); carros.push({ ...c, sentido: i % 2 ? -1 : 1, x: 4 + Math.floor(i / 2) * 31 + (i % 2) * 14 }); }
    luz = new THREE.Mesh(new THREE.BoxGeometry(.5, .5, .5), new THREE.MeshBasicMaterial({ color: '#3ad04a' })); luz.position.set(45.5, CHAO + 5.6, AV - 2.5); scene.add(luz);
    // bueiro entupido
    const b = new THREE.Group(), p0 = pl.PISTAS[0]; b.position.set(p0.x + 1.2, p0.y, p0.z);
    box(b, 1, .06, .8, '#26282b', 0, .03, 0, false); for (let i = 0; i < 4; i++) box(b, .9, .07, .06, '#5a5d62', 0, .07, -.3 + i * .2, false);
    box(b, .2, .3, .2, '#d8ecf2', .3, .2, .1).rotation.z = 1.1; box(b, .34, .05, .3, '#f2f2f2', -.25, .1, -.1, false); scene.add(b);
    // cano de esgoto
    const e = new THREE.Group(), p2 = pl.PISTAS[2]; e.position.set(p2.x + 1.5, ctx.WL + .9, p2.z + 2.2);
    box(e, 1.3, 1.3, 2.6, '#8a8a86', 0, 0, 0); box(e, .9, .9, .1, '#1d1d1d', 0, 0, 1.31, false);
    const mancha = new THREE.Mesh(new THREE.BoxGeometry(2.4, .05, 3.4), new THREE.MeshBasicMaterial({ color: '#5a4a32', transparent: true, opacity: .75 })); mancha.position.set(0, -.86, 3); e.add(mancha); scene.add(e);
  },
  update(ctx, dt) {
    const { P, WL, tWorld, hurt, toast } = ctx, s = sinal(tWorld);
    luz.material.color.set(s === 'verde' ? '#3ad04a' : s === 'amarelo' ? '#f2c72e' : '#e03a2a');
    for (const c of carros) {
      const ate = c.sentido > 0 ? FAIXA - 2.5 - c.L / 2 - c.x : c.x - (FAIXA + 2.5 + c.L / 2); // distância até a linha de parada
      if (!(s === 'vermelho' && ate >= 0 && ate < 7)) c.x += c.sentido * 9 * dt;
      if (c.x > 97) c.x = -2; if (c.x < -2) c.x = 97;
      const z = AV + (c.sentido > 0 ? -1.1 : 1.1);
      c.g.visible = c.x > 2 && c.x < 93; c.g.position.set(c.x, CHAO + 1, z); c.g.rotation.y = c.sentido > 0 ? Math.PI / 2 : -Math.PI / 2;
      if (c.g.visible && Math.abs(P.pos.x - c.x) < c.L / 2 + .5 && Math.abs(P.pos.z - z) < 1.25 && P.pos.y < CHAO + 2.6 && tWorld > warnCarro) {
        hurt(22); P.pos.z += P.pos.z < AV ? -2 : 2; warnCarro = tWorld + 1.5;
        toast('Cuidado com os carros!<br><small>Atravesse na faixa, com o sinal fechado para eles</small>', 2600);
      }
    }
    // esgoto: nadar no trecho sujo faz mal
    if (P.swim && P.pos.x > SUJO && Math.abs(P.pos.z - rioZ(P.pos.x)) < 7) { hurt(dt * 6); if (tWorld > warnSujo) { toast('Água com esgoto! Saia daí', 1600); warnSujo = tWorld + 5; } }
    mudas.forEach((g, i) => { g.rotation.z = Math.sin(tWorld * 1.5 + i) * .04; });
  },
  loadState(ctx) {
    const { S, countItem, pickups } = ctx;
    if (S.q.cara === 2 || countItem('bola')) { const c = pickups.find(p => p.quest); c.alive = false; c.m.visible = false; }
    if (S.q.coruja === 2) plantar(ctx);
  },
};
