// Capítulo 4 · Caatinga — sertão na seca: não há rio, só cacimbas no leito seco e um açude baixo.
// Mecânicas: sede forte (pior ao meio-dia, menor na sombra e à noite); cacimbas secam quando a Capi
// bebe e voltam devagar; mandacaru e umbu também matam a sede; cascavéis nas pedras; redemoinhos de poeira.
import * as THREE from 'three';
import { box, legs4, clamp } from '../engine.js';

const N = 96;
const leitoX = z => 34 + Math.sin(z / 14) * 8;
const dLeito = (x, z) => Math.abs(x - leitoX(z));
const SERRA = { x: 72, z: 24, r: 12 };
const dSerra = (x, z) => Math.hypot(x - SERRA.x, z - SERRA.z);
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
const POCAS = [ // açude perto do início + cacimbas cavadas no leito seco
  { nome: 'açude', x: 60, z: 68, r: 6, max: 3.6 },
  { nome: 'cacimba', x: leitoX(20), z: 20, r: 2.6, max: 3.4 },
  { nome: 'cacimba', x: leitoX(46), z: 46, r: 2.6, max: 3.4 },
  { nome: 'cacimba', x: leitoX(76), z: 76, r: 2.6, max: 3.4 },
];
const FUNDO = 2.0; // abaixo disso a poça está seca
const C = {
  chao: '#c9a46a', chao2: '#a88a56', leito: '#e0c98a', rachado: '#c9a86a', terra: '#9a5a34', funda: '#7a4428', pedra: '#9e9a94', pedra2: '#b8aea4', lama: '#7a6a4e',
  galho: '#8a7f70', galho2: '#a89e90', juazeiro: '#4f7a2a', umbuzeiro: '#7a9a4a', mandacaru: '#4f8a4a', xique: '#6f9a5a', tronco: '#6b5a44',
};

// ---- modelos ----
function makeCarcara() {
  const g = new THREE.Group();
  box(g, .36, .42, .5, '#5a4632', 0, .55, 0);
  box(g, .38, .26, .4, '#e8dcc0', 0, .62, .1); // peito claro listrado
  for (let i = 0; i < 3; i++) box(g, .39, .03, .4, '#6b5a44', 0, .52 + i * .07, .1);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .2, .7, 0); g.add(w); box(w, .08, .32, .5, '#3f3022', s * .02, -.1, -.05); return w; });
  box(g, .2, .1, .4, '#3f3022', 0, .45, -.38);
  const head = new THREE.Group(); head.position.set(0, .88, .12); g.add(head);
  box(head, .26, .24, .26, '#e8dcc0', 0, 0, 0); box(head, .27, .1, .2, '#222', 0, .12, -.02); // boné preto
  box(head, .12, .1, .14, '#e86a2a', 0, -.02, .16); box(head, .07, .08, .08, '#ddd', 0, -.05, .25); // face e bico
  for (const s of [-1, 1]) box(head, .04, .04, .04, '#111', s * .12, .03, .08);
  const legs = legs4(g, [[-.08, .34, 0], [.08, .34, 0]], .06, .34, '#e8c23a');
  return { g, head, legs, wings, h: 1.3 };
}
function makeTatu() {
  const g = new THREE.Group();
  const casco = new THREE.Group(); casco.position.y = .38; g.add(casco);
  box(casco, .5, .36, .7, '#8a7a5a', 0, 0, 0);
  for (let i = 0; i < 3; i++) box(casco, .52, .38, .06, '#6b5c40', 0, 0, -.1 + i * .12); // as três cintas
  box(casco, .46, .1, .62, '#a8987a', 0, .2, 0);
  const head = new THREE.Group(); head.position.set(0, .3, .38); g.add(head);
  box(head, .2, .18, .26, '#8a7a5a', 0, 0, .08); box(head, .1, .1, .1, '#c9b48a', 0, -.03, .24);
  for (const s of [-1, 1]) { box(head, .06, .1, .04, '#8a7a5a', s * .08, .12, 0); box(head, .03, .03, .03, '#111', s * .08, .03, .16); }
  const legs = legs4(g, [[-.16, .2, .2], [.16, .2, -.2], [.16, .2, .2], [-.16, .2, -.2]], .1, .2, '#6b5c40');
  return { g, head, legs, casco, h: .9 };
}
function makeAsaBranca() {
  const g = new THREE.Group();
  box(g, .26, .24, .4, '#b8b2aa', 0, .32, 0);
  for (const s of [-1, 1]) { box(g, .06, .16, .32, '#f4f1ea', s * .15, .34, -.02); box(g, .06, .06, .3, '#8a847a', s * .15, .42, -.02); }
  box(g, .14, .06, .26, '#8a847a', 0, .3, -.3);
  const head = new THREE.Group(); head.position.set(0, .5, .16); g.add(head);
  box(head, .18, .16, .18, '#9a8f8a', 0, 0, 0); box(head, .05, .04, .08, '#222', 0, -.02, .12);
  for (const s of [-1, 1]) box(head, .03, .03, .03, '#c8352b', s * .08, .03, .06);
  const legs = legs4(g, [[-.05, .2, 0], [.05, .2, 0]], .04, .2, '#c86a6a');
  return { g, head, legs, h: .9 };
}
function makeCascavel(scene) {
  const g = new THREE.Group();
  for (let i = 0; i < 3; i++) box(g, .7 - i * .18, .14, .7 - i * .18, i % 2 ? '#8a6a3a' : '#a88a56', 0, .07 + i * .14, 0, false); // enrolada
  const head = new THREE.Group(); head.position.set(.1, .5, .15); g.add(head);
  box(head, .14, .22, .14, '#a88a56', 0, 0, 0, false); box(head, .2, .1, .24, '#8a6a3a', 0, .12, .06, false);
  for (const s of [-1, 1]) box(head, .03, .03, .03, '#111', s * .08, .15, .16, false);
  const chocalho = new THREE.Group(); chocalho.position.set(-.25, .45, -.2); g.add(chocalho);
  for (let i = 0; i < 3; i++) box(chocalho, .08, .07, .08, '#d8c8a0', 0, i * .07, 0, false);
  scene.add(g); return { g, head, chocalho };
}

// ---- estado ----
let CS, pocas = [], cobras = [], redemoinhos = [], umbuzeiros = [], mandacarus = [], warnCobra = 0, warnSede = 0, warnRede = 0, sombra = false;
const pocaEm = (x, z) => pocas.find(p => Math.hypot(x - p.x, z - p.z) < p.r);

export default {
  id: 'caatinga', num: 4, nome: 'Caatinga', lema: 'a sede do sertão',
  seed: 5150, rndSeed: 2024, saveKey: 'capi-caatinga',
  sky: { day: '#d6e6ee', dusk: '#f2925a', night: '#151a2e', water: '#5a7a8a', smoke: '#d8b88a' },
  water: { base: .2, amp: 0, period: 1, color: 0x6a9aa8, none: true },
  fog: [40, 125],
  floorColor: '#8a5a34',
  sede: true,
  sedeRate: ({ dayT, P }) => {
    const meioDia = dayT > .08 && dayT < .4, noite = dayT > .55 && dayT < .95;
    return (noite ? .45 : meioDia ? 1.25 : .8) * (sombra ? .5 : 1);
  },
  quests: { carc: 0, tatu: 0, asa: 0 },
  intro: 'A correnteza ficou para trás. No sertão, a água acabou.<br><small>Beba no açude, nas cacimbas do leito seco ou coma mandacaru e umbu. Fale com a asa-branca (E)</small>',
  respawnText: 'e acordou na beira do açude',
  winText: 'O vento do sertão traz cheiro de mata úmida, lá do litoral. O bando foi para o sul.',

  height(x, z, { fbm }) {
    let h = 5 + fbm(x / 24, z / 24) * 3.5 + (fbm(x / 7 + 21, z / 7) - .5);
    if (fbm(x / 9 + 60, z / 9 + 3) > .68) h += 1; // lajedos de pedra
    const dl = dLeito(x, z); if (dl < 3.5) h = Math.min(h, 4); else if (dl < 5) h = Math.min(h, 5);
    for (const p of POCAS) { const d = Math.hypot(x - p.x, z - p.z); if (d < p.r) h = Math.min(h, d < p.r * .45 ? 1 : d < p.r * .75 ? 2 : 3); }
    const ds = dSerra(x, z); if (ds < SERRA.r) h = Math.max(h, 5 + (SERRA.r - ds) * .9); // serra: rampa de 1 bloco por passo
    if (dEdge(x, z) < 3) h = 13;
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    const rocha = dSerra(x, z) < SERRA.r - 1 || dEdge(x, z) < 3 || (fbm(x / 9 + 60, z / 9 + 3) > .68 && h > 4);
    if (top) {
      if (rocha) return fbm(x / 3, z / 3) > .5 ? C.pedra : C.pedra2;
      if (POCAS.some(p => Math.hypot(x - p.x, z - p.z) < p.r)) return C.lama;
      if (dLeito(x, z) < 3.5) return fbm(x / 2, z / 2) > .6 ? C.rachado : C.leito;
      return fbm(x / 6 + 5, z / 6) > .58 ? C.chao2 : C.chao;
    }
    if (rocha) return C.pedra;
    return y < h - 3 ? C.funda : C.terra;
  },
  tuftColor: rnd => rnd() < .05 ? '#f2c72e' : rnd() < .5 ? '#b8a37a' : '#a89a72',

  places({ findLand, H }) {
    const SPAWN = findLand(66, 76, 4, 6);
    // cume da serra (o ponto mais alto)
    let top = { x: SERRA.x, z: SERRA.z, h: 0 };
    for (let x = SERRA.x - 2; x <= SERRA.x + 2; x++) for (let z = SERRA.z - 2; z <= SERRA.z + 2; z++) if (H[x][z] > top.h) top = { x, z, h: H[x][z] };
    return {
      SPAWN,
      ASA: findLand(54, 74, 4, 7),
      CARC: findLand(70, 60, 5, 8),
      TATU: findLand(22, 56, 5, 8),
      CUME: { x: top.x + .5, z: top.z + .5, y: top.h + 1 },
      PISTAS: [findLand(88, 76, 5, 9), findLand(leitoX(60), 60, 4, 4), findLand(14, 84, 5, 9)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, push, reserved, pl } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const all = []; umbuzeiros = []; mandacarus = [];
    const ok = (x, z, d) => H[x][z] >= 4 && H[x][z] <= 9 && dSerra(x, z) > SERRA.r && dLeito(x, z) > 4 && !POCAS.some(p => Math.hypot(x - p.x, z - p.z) < p.r + 1) && !all.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d) && free(x, z, 3);
    const mark = (x, z, top) => { SOLID[x][z] = top + 1; TREE[x][z] = true; all.push({ x, z }); };
    const pick = () => [4 + Math.floor(rnd() * (N - 8)), 4 + Math.floor(rnd() * (N - 8))];
    // juazeiros: as únicas árvores verdes na seca
    for (let i = 0, k = 0; i < 2000 && k < 12; i++) {
      const [x, z] = pick(); if (!ok(x, z, 5)) continue;
      const h = H[x][z]; for (let y = h + 1; y <= h + 3; y++) push(x, y, z, C.tronco);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) if (dx * dx + dz * dz + dy * dy * 1.5 <= 5 && rnd() > .1) push(x + dx, h + 4 + dy, z + dz, C.juazeiro);
      mark(x, z, h + 3); k++;
    }
    // umbuzeiros: copa baixa e larga
    for (let i = 0; i < 2000 && umbuzeiros.length < 8; i++) {
      const [x, z] = pick(); if (!ok(x, z, 6)) continue;
      const h = H[x][z]; push(x, h + 1, z, C.tronco); push(x, h + 2, z, C.tronco);
      for (let dx = -3; dx <= 3; dx++) for (let dz = -3; dz <= 3; dz++) for (let dy = 0; dy <= 1; dy++) if (dx * dx + dz * dz + dy * dy * 4 <= 10 && rnd() > .12) push(x + dx, h + 3 + dy, z + dz, C.umbuzeiro);
      mark(x, z, h + 2); umbuzeiros.push({ x, z });
    }
    // caatinga seca: galhos cinzentos sem folha
    for (let i = 0, k = 0; i < 4000 && k < 90; i++) {
      const [x, z] = pick(); if (!ok(x, z, 3)) continue;
      const h = H[x][z], th = 2 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.galho);
      for (let b = 0; b < 3; b++) { const dx = Math.floor(rnd() * 3) - 1, dz = Math.floor(rnd() * 3) - 1; push(x + dx, h + th + 1, z + dz, C.galho2); if (rnd() < .5) push(x + dx * 2, h + th + 2, z + dz * 2, C.galho2); }
      mark(x, z, h + th); k++;
    }
    // mandacarus: colunas com braços
    for (let i = 0; i < 3000 && mandacarus.length < 26; i++) {
      const [x, z] = pick(); if (!ok(x, z, 3)) continue;
      const h = H[x][z], th = 3 + Math.floor(rnd() * 3);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.mandacaru);
      for (const s of rnd() < .5 ? [1] : [1, -1]) { const ax = rnd() < .5, by = h + 2 + Math.floor(rnd() * 2); const bx = x + (ax ? s : 0), bz = z + (ax ? 0 : s); push(bx, by, bz, C.mandacaru); push(bx, by + 1, bz, C.mandacaru); push(bx, by + 2, bz, C.mandacaru); }
      push(x, h + th + 1, z, '#f4f1ea'); // flor
      mark(x, z, h + th); mandacarus.push({ x, z });
    }
    // xique-xique: cactos baixos que barram o caminho
    for (let i = 0, k = 0; i < 2000 && k < 40; i++) {
      const [x, z] = pick(); if (!ok(x, z, 2)) continue;
      push(x, H[x][z] + 1, z, C.xique); mark(x, z, H[x][z] + 1); k++;
    }
    // galho seco do carcará
    { const x = Math.floor(pl.CARC.x), z = Math.floor(pl.CARC.z); push(x, H[x][z] + 1, z, C.galho); push(x, H[x][z] + 2, z, C.galho); push(x + 1, H[x][z] + 3, z, C.galho2); SOLID[x][z] = H[x][z] + 3; TREE[x][z] = true; }
  },

  items: {
    umbu: { n: 'Umbu', e: '🟢', use: c => c.eat(12, 6, 15) },
    mandacaru: { n: 'Pedaço de mandacaru', e: '🌵', use: c => { if (!c.eat(6, 0, 25)) return false; c.hurt(2); c.toast('Ai, espinho! Mas matou a sede.', 1200); } },
    filhote: { n: 'Tatuzinho', e: '🐾', verbo: 'ajudar o tatuzinho' },
  },
  itemMesh(type, g) {
    if (type === 'umbu') { box(g, .22, .22, .22, '#9cc24a', 0, .11, 0); box(g, .18, .18, .18, '#b8d25a', .18, .09, .08); }
    if (type === 'mandacaru') { box(g, .22, .5, .22, C.mandacaru, 0, .25, 0); for (const y of [.15, .35]) box(g, .26, .02, .02, '#f4f1ea', 0, y, 0); }
    if (type === 'filhote') { box(g, .34, .26, .4, '#8a7a5a', 0, .14, 0); box(g, .36, .28, .05, '#6b5c40', 0, .14, 0); box(g, .3, .06, .34, '#a8987a', 0, .28, 0); }
  },
  spawnItems({ rnd, H, okCell, spawnPickup, inMap }) {
    const near = (list, k, type, r = 2) => {
      for (let i = 0, c = 0; i < 800 && c < k && list.length; i++) {
        const t = list[Math.floor(rnd() * list.length)], x = t.x + Math.floor(rnd() * (2 * r + 1)) - r, z = t.z + Math.floor(rnd() * (2 * r + 1)) - r;
        if (okCell(x, z, 4, 10)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; }
      }
    };
    near(umbuzeiros, 14, 'umbu', 3);
    near(mandacarus, 18, 'mandacaru', 1);
    // tatuzinhos perdidos: escondidos entre pedras e galhos, longe da mãe
    const spots = [[14, 22], [50, 12], [86, 46], [44, 88], [80, 90]];
    let k = 0;
    for (const [sx, sz] of spots.sort(() => rnd() - .5)) {
      for (let r = 0; r < 8 && k < 3; r++) {
        const x = sx + Math.floor(rnd() * 5) - 2, z = sz + Math.floor(rnd() * 5) - 2;
        if (inMap(x, z) && okCell(x, z, 4, 10)) { spawnPickup('filhote', x + .5, H[x][z] + 1, z + .5, { quest: true }); k++; break; }
      }
    }
  },
  pistas: { desc: ['pelo preso num espinho de mandacaru', 'pegadas na areia do leito seco', 'capim mordido perto do açude velho'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'asa', name: 'Dona Asa-Branca', model: makeAsaBranca(), pos: pl.ASA, yaw: Math.PI, ready: c => c.countItem('umbu') >= 3,
      update: (m, c) => { m.head.rotation.x = Math.max(0, Math.sin(c.tWorld * 2.4)) * .3; } },
    { id: 'carc', name: 'Seu Carcará', model: makeCarcara(), pos: pl.CARC, yaw: -Math.PI / 2,
      ready: c => CS.carcCume && Math.hypot(c.P.pos.x - c.pl.CUME.x, c.P.pos.z - c.pl.CUME.z) < 4,
      update: (m, c, fy) => {
        if (CS.carcCume) { m.g.position.set(c.pl.CUME.x + 1, 0, c.pl.CUME.z); m.g.position.y = c.groundAt(c.pl.CUME.x + 1, c.pl.CUME.z); }
        m.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(c.tWorld * 1.1)) * .5; });
      } },
    { id: 'tatu', name: 'Seu Bolinha, o tatu-bola', model: makeTatu(), pos: pl.TATU, yaw: Math.PI / 2, ready: () => CS.filhotes >= 3,
      update: (m, c) => {
        // a Capi chegando correndo assusta: ele vira bola
        const d = Math.hypot(c.P.pos.x - m.g.position.x, c.P.pos.z - m.g.position.z);
        const run = c.P.correndo && d < 5;
        if (run && !CS.bola && c.tWorld > warnRede) { c.toast('O tatu virou bola!<br><small>Chegue devagar, sem correr</small>', 2000); warnRede = c.tWorld + 8; }
        CS.bola = run || (CS.bola && d < 2.2 && c.P.correndo);
        m.head.visible = !CS.bola; m.legs.forEach(l => l.visible = !CS.bola);
        m.casco.scale.set(CS.bola ? .9 : 1, CS.bola ? 1.25 : 1, CS.bola ? .75 : 1); m.casco.position.y = CS.bola ? .3 : .38;
      } },
  ],

  dialogs({ S, P, toast, countItem, removeItem, addXP, reveal, pl }) {
    return {
      asa: () => {
        const q = S.q.asa;
        if (q === 0) return ['Tu é de onde, menina? Do Pantanal?! Pois aqui a seca levou tudo. Meus parentes bateram asas pra longe... Eu fiquei. Me traz 3 umbus? O umbuzeiro guarda água na raiz, por isso o fruto é suculento.', [['Aceitar', () => { S.q.asa = 1; toast('Missão: Umbus da asa-branca'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('umbu') >= 3) return ['Ô, que bom! Vi capivara sim, perto do açude velho, lá no sudoeste. Tinha capim mordido por lá.', [['Obrigada!', () => { removeItem('umbu', 3); S.q.asa = 2; addXP(90); reveal(2, 18); }]]];
        if (q === 1) return [`Umbus: ${countItem('umbu')}/3. Ficam debaixo dos umbuzeiros, as árvores baixas e largas.`, [['Tá bom', null]]];
        return ['Quando a chuva voltar, a caatinga fica verdinha em uma semana. É o milagre do sertão.', [['Até mais', null]]];
      },
      carc: () => {
        const q = S.q.carc;
        if (q === 0) return ['Carcará! Quer saber do teu bando? Eu vejo tudo lá de cima. Mas só conto pra quem tiver coragem de subir a serra de pedra até o topo. Te espero lá!', [['Vou subir!', () => { S.q.carc = 1; CS.carcCume = true; toast('Missão: Topo da serra<br><small>Suba a serra de pedra do nordeste pulando (Espaço)</small>', 3200); }], ['Agora não', null, 1]]];
        const perto = Math.hypot(P.pos.x - pl.CUME.x, P.pos.z - pl.CUME.z) < 4;
        if (q === 1 && perto) return ['Subiu! Olha só daqui: dá pra ver o sertão inteiro. Ali no leste, num mandacaru, tem pelo de capivara preso nos espinhos.', [['Valeu!', () => { S.q.carc = 2; addXP(90); reveal(0, 18); }]]];
        if (q === 1) return ['Tô te esperando no topo da serra!', [['Já vou', null]]];
        return ['Carcará pega, mata e come... mas capivara é grande demais pra mim. Pode ficar tranquila.', [['Até mais', null]]];
      },
      tatu: () => {
        const q = S.q.tatu;
        if (CS.bola) return ['(O tatu está enroladinho feito uma bola. Afaste-se e chegue devagar, sem correr.)', [['Tá bom', null]]];
        if (q === 0) return ['Ah... uma capivara. Desculpa o susto, tatu-bola se enrola quando tem medo. Meus 3 filhotes se perderam procurando água. Acha eles pra mim? Eles se escondem entre as pedras e os galhos secos.', [['Aceitar', () => { S.q.tatu = 1; toast('Missão: Tatuzinhos perdidos'); }], ['Sair', null, 1]]];
        if (q === 1 && CS.filhotes >= 3) return ['Os três estão em casa! Obrigado, capivara. Quando fui buscar água, vi pegadas de capivara na areia do leito seco, no meio do caminho entre as cacimbas.', [['De nada!', () => { S.q.tatu = 2; addXP(90); reveal(1, 18); }]]];
        if (q === 1) return [`Filhotes em casa: ${CS.filhotes}/3.`, [['Vou procurar', null]]];
        return ['Somos o único tatu que vira bola completinha. Ninguém consegue abrir!', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.asa, 'Umbus da asa-branca', `umbus ${Math.min(3, countItem('umbu'))}/3`],
    [S.q.carc, 'Topo da serra', 'suba até o carcará'],
    [S.q.tatu, 'Tatuzinhos perdidos', `filhotes ${CS.filhotes}/3`],
  ],
  topText: ({ dayT, P }) => {
    const meioDia = dayT > .08 && dayT < .4, p = pocaEm(P.pos.x, P.pos.z);
    const noite = dayT > .55 && dayT < .95;
    return [meioDia ? '🔥 sol forte' : noite ? '🌙 fresco' : '☀ seco', sombra ? '🌳 sombra' : '', p ? `💧 ${p.nome} ${Math.round(clamp((p.level - FUNDO) / (p.max - FUNDO), 0, 1) * 100)}%` : '', CS.veneno > 0 ? '🐍 envenenada' : ''].filter(Boolean).join(' · ');
  },

  waterAt(x, z) { const p = pocaEm(x, z); return p ? p.level : -99; },
  onPick(p, ctx) {
    if (p.type !== 'filhote') return false;
    if (ctx.S.q.tatu !== 1) { ctx.toast('Um tatuzinho perdido, enroladinho...<br><small>Fale com o tatu-bola para levá-lo pra casa</small>', 2400); return true; }
    p.alive = false; p.m.visible = false; CS.filhotes++;
    ctx.toast(`Tatuzinho achado! Ele rolou de volta pra toca (${CS.filhotes}/3)`, 2200); ctx.addXP(10);
    return true;
  },

  init(ctx) {
    const { scene, rnd, H, findLand, P } = ctx;
    CS = { carcCume: false, filhotes: 0, bola: false, veneno: 0, pocas: null };
    pocas = POCAS.map((p, i) => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r, .08, 16), new THREE.MeshPhongMaterial({ color: 0x6a9aa8, transparent: true, opacity: .8, shininess: 70, specular: 0x99ddff, depthWrite: false }));
      m.position.set(p.x, 0, p.z); m.renderOrder = 2; scene.add(m);
      return { ...p, m, level: i === 0 ? 3.0 : 3.2 }; // o açude começa baixo
    });
    // cascavéis enroladas perto das pedras
    cobras = [];
    for (let i = 0, t = 0; cobras.length < 6 && t < 2000; t++) {
      const x = 6 + Math.floor(rnd() * 84), z = 6 + Math.floor(rnd() * 84);
      if (H[x][z] < 5 || H[x][z] > 9 || ctx.TREE[x][z] || dSerra(x, z) < SERRA.r + 1 || Math.hypot(x - ctx.pl.SPAWN.x, z - ctx.pl.SPAWN.z) < 14) continue;
      if (ctx.reserved.some(r => Math.hypot(r.x - x, r.z - z) < 6) || cobras.some(c => Math.hypot(c.x - x, c.z - z) < 12)) continue;
      const m = makeCascavel(scene); m.g.position.set(x + .5, H[x][z] + 1, z + .5); m.g.rotation.y = rnd() * 6.28;
      cobras.push({ x: x + .5, z: z + .5, m, cd: 0 });
    }
    // redemoinhos de poeira
    redemoinhos = [0, 1].map(() => {
      const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.3, .3, .3), new THREE.MeshLambertMaterial({ color: '#d8b88a', transparent: true, opacity: .55, depthWrite: false }), 36);
      im.frustumCulled = false; scene.add(im);
      return { im, x: 20 + rnd() * 56, z: 20 + rnd() * 56, tx: 48, tz: 48, t: 0 };
    });
    ctx.caatinga = { pocas, cobras, redemoinhos, CS: () => CS }; // depuração
  },
  update(ctx, dt) {
    const { P, rnd, tWorld, hurt, toast, groundAt, canStand, TREE, inMap } = ctx;
    // sombra: tem copa por perto
    const px = Math.floor(P.pos.x), pz = Math.floor(P.pos.z);
    sombra = false;
    for (let dx = -1; dx <= 1 && !sombra; dx++) for (let dz = -1; dz <= 1; dz++) if (inMap(px + dx, pz + dz) && TREE[px + dx][pz + dz]) { sombra = true; break; }
    // poças: a Capi bebendo esvazia; o lençol devolve devagar
    for (const p of pocas) {
      const bebendo = P.wet && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < p.r && ctx.S.sede < 100;
      p.level = clamp(p.level + (bebendo ? -.05 : .008) * dt, FUNDO - .3, p.max);
      p.m.position.y = p.level; p.m.visible = p.level > FUNDO;
      if (bebendo && p.level <= FUNDO + .05 && tWorld > warnSede) { toast(`O ${p.nome} secou...<br><small>Procure outra água ou espere a água voltar</small>`, 2400); warnSede = tWorld + 10; }
    }
    if (ctx.S.sede < 20 && tWorld > warnSede) { toast('Sede! Procure água: cacimbas no leito seco, mandacaru ou umbu', 2200); warnSede = tWorld + 15; }
    // cascavéis: chocalho avisa, bote se chegar muito perto
    CS.veneno = Math.max(0, CS.veneno - dt);
    if (CS.veneno > 0) hurt(dt * 1.5);
    for (const c of cobras) {
      const d = Math.hypot(P.pos.x - c.x, P.pos.z - c.z); c.cd -= dt;
      const alerta = d < 4;
      c.m.chocalho.rotation.z = alerta ? Math.sin(tWorld * 40) * .3 : 0;
      c.m.head.position.y = .5 + (alerta ? .15 : 0);
      if (alerta) { c.m.g.rotation.y = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); if (tWorld > warnCobra) { toast('Tsss-tsss-tsss... uma cascavel! Afaste-se', 1600); warnCobra = tWorld + 6; } }
      if (d < 1.4 && c.cd <= 0 && Math.abs(P.pos.y - c.m.g.position.y) < 1.5) {
        c.cd = 2.5; hurt(10); CS.veneno = 8; toast('A cascavel deu o bote!<br><small>Veneno: a vida vai cair por alguns segundos</small>', 2200);
        P.pos.x += (P.pos.x - c.x) / (d || 1) * 1.2; P.pos.z += (P.pos.z - c.z) / (d || 1) * 1.2;
      }
    }
    // redemoinhos: vagam pelo campo e empurram quem chega perto
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    for (const r of redemoinhos) {
      r.t -= dt; if (r.t <= 0 || Math.hypot(r.tx - r.x, r.tz - r.z) < 1) { r.t = 6 + rnd() * 6; r.tx = 10 + rnd() * 76; r.tz = 10 + rnd() * 76; }
      const vx = r.tx - r.x, vz = r.tz - r.z, l = Math.hypot(vx, vz) || 1; r.x += vx / l * 2.2 * dt; r.z += vz / l * 2.2 * dt;
      const gy = groundAt(r.x, r.z);
      for (let i = 0; i < 36; i++) {
        const hgt = i / 36 * 7, a = tWorld * 6 + i * .9, rad = .3 + hgt * .22;
        m4.compose(v.set(r.x + Math.cos(a) * rad, gy + hgt, r.z + Math.sin(a) * rad), q, s.setScalar(.6 + hgt * .12)); r.im.setMatrixAt(i, m4);
      }
      r.im.instanceMatrix.needsUpdate = true;
      const d = Math.hypot(P.pos.x - r.x, P.pos.z - r.z);
      if (d < 1.8) {
        const ax = (P.pos.x - r.x) / (d || 1), az = (P.pos.z - r.z) / (d || 1), nx = P.pos.x + (ax * 3 - az * 4) * dt, nz = P.pos.z + (az * 3 + ax * 4) * dt;
        if (canStand(nx, P.pos.z)) P.pos.x = nx; if (canStand(P.pos.x, nz)) P.pos.z = nz;
        P.yaw += dt * 8;
        if (tWorld > (r.warn || 0)) { toast('Redemoinho!', 1000); r.warn = tWorld + 5; }
      }
    }
    // poeira no ar ao meio-dia
    ctx.haze = ctx.dayT > .08 && ctx.dayT < .4 ? .18 : 0;
  },
  saveState: () => ({ carcCume: CS.carcCume, filhotes: CS.filhotes, pocas: pocas.map(p => +p.level.toFixed(2)) }),
  loadState(ctx, cs) {
    if (!cs) return;
    CS.carcCume = cs.carcCume; CS.filhotes = cs.filhotes || 0;
    cs.pocas?.forEach((l, i) => { if (pocas[i]) pocas[i].level = l; });
  },
  onRespawn() { CS.veneno = 0; },
};
