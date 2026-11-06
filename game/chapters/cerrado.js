// Capítulo 2 · Cerrado — campo seco, veredas de buriti, cupinzeiros e queimadas.
// Mecânicas: sede (beber na vereda) e fogo que se espalha pelo capim seco.
// Capi molhada (saiu da água há pouco) atravessa e apaga o fogo.
import * as THREE from 'three';
import { box, legs4, sstep } from '../engine.js';

const N = 96;
const veredaX = z => 48 + Math.sin(z / 12) * 10 + Math.sin(z / 5) * 2;
const LAGOA = { x: 26, z: 72, r: 7 };
const dVer = (x, z) => Math.abs(x - veredaX(z));
const dLag = (x, z) => Math.hypot(x - LAGOA.x, z - LAGOA.z);
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
const C = {
  campo: '#c9b04f', sujo: '#a8a845', vereda: '#5fa83e', lama: '#6b5a3e', arenito: '#c98f5a',
  terra: '#b0532f', terraFunda: '#8a3a22', paredao: '#b8794a', queimado: '#3a2e26', brasa: '#6b3a1c',
  tronco: '#5a3f26', copa: '#6f8a34', copa2: '#86a03a', pequi: '#4f7a2a', ipe: '#f2c72e', buriti: '#4f8f2e', estipe: '#8a7a5a', cupim: '#a0623a',
};
const FIRE_TICK = .4, FIRE_CAP = 320;

// ---- modelos ----
function makeLobo() {
  const g = new THREE.Group();
  box(g, .42, .42, 1.0, '#c8642a', 0, 1.05, 0);
  box(g, .3, .18, .55, '#2a1a10', 0, 1.32, .15); // crina
  const head = new THREE.Group(); head.position.set(0, 1.32, .55); g.add(head);
  box(head, .34, .32, .36, '#c8642a', 0, 0, .1);
  box(head, .16, .14, .3, '#2a1a10', 0, -.06, .4);
  box(head, .2, .12, .12, '#f1e6d0', 0, -.18, .16);
  for (const s of [-1, 1]) { box(head, .1, .28, .06, '#c8642a', s * .12, .28, 0); box(head, .06, .06, .04, '#111', s * .11, .06, .28); }
  const tail = new THREE.Group(); tail.position.set(0, 1.08, -.5); g.add(tail);
  box(tail, .16, .16, .6, '#c8642a', 0, -.12, -.3); box(tail, .18, .18, .16, '#f1e6d0', 0, -.14, -.66);
  const legs = legs4(g, [[-.13, .84, .35], [.13, .84, -.35], [.13, .84, .35], [-.13, .84, -.35]], .1, .84, '#1a120c');
  return { g, head, legs, tail, h: 2.0 };
}
function makeTamandua() {
  const g = new THREE.Group();
  box(g, .55, .6, 1.2, '#6e6457', 0, .75, 0);
  box(g, .58, .12, .62, '#1a1a1a', 0, .74, .22); // faixa da bandeira
  box(g, .58, .06, .62, '#e8e2d0', 0, .83, .22);
  const head = new THREE.Group(); head.position.set(0, .85, .6); g.add(head);
  box(head, .22, .24, .4, '#8a7f6e', 0, 0, .15); box(head, .12, .12, .55, '#4a443a', 0, -.05, .6);
  for (const s of [-1, 1]) box(head, .05, .05, .04, '#111', s * .1, .06, .2);
  const tail = new THREE.Group(); tail.position.set(0, .95, -.6); g.add(tail);
  box(tail, .18, .7, .9, '#4a443a', 0, -.05, -.45);
  const legs = legs4(g, [[-.2, .45, .4], [.2, .45, -.4], [.2, .45, .4], [-.2, .45, -.4]], .16, .45, '#3a352e');
  return { g, head, legs, tail, h: 1.6 };
}
function makeSeriema() {
  const g = new THREE.Group();
  box(g, .4, .42, .6, '#b8a68a', 0, 1.0, 0);
  box(g, .44, .3, .5, '#8a7a60', 0, 1.04, -.05);
  box(g, .2, .14, .45, '#8a7a60', 0, 1.0, -.48);
  const head = new THREE.Group(); head.position.set(0, 1.25, .25); g.add(head);
  box(head, .14, .4, .14, '#cfc2a8', 0, .1, 0);
  box(head, .2, .2, .24, '#cfc2a8', 0, .36, .06);
  box(head, .06, .07, .24, '#d23a2a', 0, .34, .3);
  box(head, .04, .2, .06, '#5a4a38', 0, .55, .06); // topete
  for (const s of [-1, 1]) box(head, .04, .04, .04, '#111', s * .1, .4, .14);
  const legs = legs4(g, [[-.1, .8, 0], [.1, .8, 0]], .06, .8, '#d84a30');
  return { g, head, legs, h: 2.0 };
}

// ---- estado do capítulo ----
let F, DRY, burning, burnt, tick = 0, cupins = [], trees = [], palms = [], flames, smoke, warnFire = 0, molhada = 0, CS;
const idx = (x, z) => x * N + z;
const topColor = (x, z, h) => {
  if (h >= 12) return C.arenito;
  if (dVer(x, z) < 5 || dLag(x, z) < LAGOA.r) return h <= 2 ? C.lama : C.vereda;
  return C.campo;
};

function ignite(ctx, i, dur) {
  if (!DRY[i] || F[i] !== 0) return;
  F[i] = dur ?? 5 + ctx.rnd() * 4; burning.add(i);
  ctx.setTop(Math.floor(i / N), i % N, C.brasa);
}
function extinguish(ctx, i) {
  if (!burning.has(i)) return;
  burning.delete(i); F[i] = -(120 + ctx.rnd() * 60); burnt.add(i);
  ctx.setTop(Math.floor(i / N), i % N, C.queimado);
}
function burningNear(x, z, r) { let n = 0; for (const i of burning) if (Math.hypot(Math.floor(i / N) + .5 - x, i % N + .5 - z) < r) n++; return n; }
function igniteAround(ctx, cx, cz, rMin, rMax, n, dur) {
  for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
    const a = ctx.rnd() * Math.PI * 2, r = rMin + ctx.rnd() * (rMax - rMin);
    const x = Math.floor(cx + Math.cos(a) * r), z = Math.floor(cz + Math.sin(a) * r);
    if (!ctx.inMap(x, z) || !DRY[idx(x, z)] || F[idx(x, z)] !== 0) continue;
    ignite(ctx, idx(x, z), dur); k++;
  }
}
function wildfire(ctx) {
  const { P, rnd } = ctx;
  for (let t = 0; t < 200; t++) {
    const a = rnd() * Math.PI * 2, r = 18 + rnd() * 18;
    const x = Math.floor(P.pos.x + Math.cos(a) * r), z = Math.floor(P.pos.z + Math.sin(a) * r);
    if (!ctx.inMap(x, z) || !DRY[idx(x, z)] || F[idx(x, z)] !== 0) continue;
    igniteAround(ctx, x + .5, z + .5, 0, 2, 4);
    ctx.toast('Fumaça no horizonte... <b>queimada!</b><br><small>Fuja do fogo ou molhe-se na vereda para atravessar</small>', 3200);
    return;
  }
}

export default {
  id: 'cerrado', num: 2, nome: 'Cerrado', lema: 'fogo e veredas',
  seed: 4242, rndSeed: 777, saveKey: 'capi-cerrado',
  sky: { day: '#a9d3ea', dusk: '#f39a5b', night: '#151a2e', water: '#2f6a66', smoke: '#9a7a5e' },
  water: { base: 3.5, amp: .1, period: 50, color: 0x4aa3a0 },
  floorColor: '#6b3a24',
  sede: true,
  sedeRate: () => burning?.size > 40 ? .9 : .55,
  quests: { lobo: 0, tam: 0, ser: 0 },
  intro: 'A correnteza deixou Capi numa vereda do Cerrado.<br><small>O ar é seco: beba na água quando tiver sede. Fale com o lobo-guará (E)</small>',
  respawnText: 'e acordou na vereda, perto do Guará',
  winText: 'As pegadas do bando seguem o rio, rumo ao norte: a floresta sem fim.',

  height(x, z, { fbm }) {
    let h = 5 + fbm(x / 28, z / 28) * 3 + (fbm(x / 8 + 30, z / 8) - .5);
    const f = fbm(x / 40 + 100, z / 40 + 7); // chapada (planalto) com rampa suave
    h += 4 * sstep(.5, .68, f);
    if (f > .68) h = Math.min(h, 12.4);
    const dv = dVer(x, z);
    if (dv < 1.5) h = 1; else if (dv < 3) h = Math.min(h, 2); else if (dv < 5) h = Math.min(h, 3); else if (dv < 7) h = Math.min(h, 4);
    const dl = dLag(x, z);
    if (dl < 4) h = 1; else if (dl < 5.5) h = Math.min(h, 2); else if (dl < LAGOA.r) h = Math.min(h, 3);
    if (dEdge(x, z) < 3) h = 14; // paredões da chapada fecham o mapa
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    if (top) { const c = topColor(x, z, h); return c === C.campo && fbm(x / 7, z / 7) > .58 ? C.sujo : c; }
    if (h >= 12) return C.paredao;
    return y < h - 3 ? C.terraFunda : C.terra;
  },
  tuftColor: (rnd, x, z) => dVer(x, z) < 7 || dLag(x, z) < 9 ? '#8fd14f' : rnd() < .08 ? (rnd() < .5 ? '#f2c72e' : '#e86a9a') : '#cdbb63',

  places({ findLand }) {
    const SPAWN = findLand(58, 76, 4, 5);
    return {
      SPAWN,
      LOBO: findLand(63, 72, 5, 8),
      TAM: findLand(20, 30, 5, 9),
      SER: findLand(72, 50, 5, 9),
      PISTAS: [findLand(16, 14, 5, 9), findLand(LAGOA.x + 6, LAGOA.z - 7, 3, 5), findLand(84, 30, 5, 10)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, fbm, push, reserved, pl, inMap } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    trees = []; palms = []; cupins = [];
    // árvores tortas do cerrado: tronco curto e torto, copa achatada
    for (let i = 0; i < 4000 && trees.length < 85; i++) {
      const x = 4 + Math.floor(rnd() * (N - 8)), z = 4 + Math.floor(rnd() * (N - 8));
      const h = H[x][z]; if (h < 5 || h > 12 || dVer(x, z) < 7 || dLag(x, z) < 9) continue;
      if (rnd() > .25 + fbm(x / 10 + 9, z / 10) * .5) continue;
      if (trees.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4) || !free(x, z, 4)) continue;
      const th = 2 + Math.floor(rnd() * 2), k = rnd(), pequi = k > .7;
      const lc = k < .14 ? C.ipe : pequi ? C.pequi : rnd() < .5 ? C.copa : C.copa2;
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.tronco);
      const ox = rnd() < .5 ? 1 : -1; push(x + ox, h + th, z, C.tronco); // galho torto
      const cy = h + th + 1;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 1; dy++) {
        if (dx * dx + dz * dz + dy * dy * 3 <= 5.5 && rnd() > .15) push(x + dx + (dy ? 0 : ox), cy + dy, z + dz, lc);
      }
      SOLID[x][z] = h + th + 1; TREE[x][z] = true; trees.push({ x, z, pequi });
    }
    // buritis na beira da vereda e da lagoa
    for (let i = 0; i < 3000 && palms.length < 24; i++) {
      const x = 3 + Math.floor(rnd() * (N - 6)), z = 3 + Math.floor(rnd() * (N - 6));
      const dv = dVer(x, z), dl = dLag(x, z);
      if (!((dv > 3 && dv < 6.5) || (dl > 5.5 && dl < 8.5)) || H[x][z] < 3 || H[x][z] > 4) continue;
      if (palms.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4) || !free(x, z, 3)) continue;
      const h = H[x][z], th = 6 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.estipe);
      const ty = h + th + 1; push(x, ty, z, C.buriti);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) {
        const diag = dx && dz; push(x + dx, ty, z + dz, C.buriti);
        if (!diag) { push(x + dx * 2, ty - 1, z + dz * 2, C.buriti); push(x + dx * 3, ty - 2, z + dz * 3, C.buriti); }
      }
      SOLID[x][z] = h + th + 1; TREE[x][z] = true; palms.push({ x, z });
    }
    // cupinzeiros: torres de terra no campo
    for (let i = 0; i < 3000 && cupins.length < 16; i++) {
      const x = 4 + Math.floor(rnd() * (N - 8)), z = 4 + Math.floor(rnd() * (N - 8));
      const h = H[x][z]; if (h < 5 || h > 11 || TREE[x][z] || dVer(x, z) < 8) continue;
      if (cupins.some(c => Math.hypot(c.x - x, c.z - z) < 7) || !free(x, z, 4)) continue;
      const ch = 2 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + ch; y++) push(x, y, z, y === h + ch ? '#b5774a' : C.cupim);
      SOLID[x][z] = h + ch + 1; TREE[x][z] = true; cupins.push({ x, z });
    }
    // ninho da seriema
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      const x = Math.floor(pl.SER.x) + dx + 2, z = Math.floor(pl.SER.z) + dz;
      if (inMap(x, z)) push(x, H[x][z] + 1, z, '#7a5a30');
    }
    // capim seco que pega fogo
    F = new Float32Array(N * N); DRY = new Uint8Array(N * N); burning = new Set(); burnt = new Set();
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const h = H[x][z];
      DRY[idx(x, z)] = h >= 4 && h <= 12 && !TREE[x][z] && dVer(x, z) >= 7 && dLag(x, z) >= 8 && dEdge(x, z) >= 3 ? 1 : 0;
    }
  },

  items: {
    lobeira: { n: 'Fruta-do-lobo', e: '🍏', use: c => c.eat(12, 4, 6) },
    pequi: { n: 'Pequi', e: '🟡', use: c => c.eat(22, 8) },
    buriti: { n: 'Buriti', e: '🌰', use: c => c.eat(8, 4, 30) },
    cupim: { n: 'Torrão de cupinzeiro', e: '🟤' },
  },
  itemMesh(type, g) {
    if (type === 'lobeira') { box(g, .34, .2, .34, '#6f8a34', 0, .1, 0); box(g, .26, .26, .26, '#9cc24a', .05, .3, 0); box(g, .05, .1, .05, '#4a3020', .05, .47, 0); }
    if (type === 'pequi') { box(g, .3, .28, .3, '#b9c23a', 0, .14, 0); box(g, .16, .1, .16, '#f2b81a', 0, .3, 0); }
    if (type === 'buriti') for (let i = 0; i < 3; i++) box(g, .2, .24, .2, i ? '#8a3a1c' : '#a4502a', (i - 1) * .18, .12, (i % 2) * .12);
    if (type === 'cupim') { box(g, .32, .22, .28, C.cupim, 0, .11, 0); box(g, .14, .12, .14, '#b5774a', .06, .26, 0); }
  },
  spawnItems({ rnd, N: n, H, okCell, spawnPickup }) {
    for (let i = 0, k = 0; i < 3000 && k < 16; i++) { const x = Math.floor(rnd() * n), z = Math.floor(rnd() * n); if (okCell(x, z, 5, 10) && DRY[idx(x, z)]) { spawnPickup('lobeira', x + .5, H[x][z] + 1, z + .5); k++; } }
    const near = (list, k, type, filter = () => true) => {
      const src = list.filter(filter);
      for (let i = 0, c = 0; i < 600 && c < k && src.length; i++) {
        const t = src[Math.floor(rnd() * src.length)], x = t.x + (rnd() < .5 ? -1 : 1), z = t.z + Math.floor(rnd() * 3) - 1;
        if (okCell(x, z, 3, 12) && !(H[x][z] <= 2)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; }
      }
    };
    near(trees, 12, 'pequi', t => t.pequi);
    near(palms, 14, 'buriti');
    near(cupins, 16, 'cupim');
  },
  pistas: { desc: ['pelo chamuscado num toco', 'pegadas na lama da lagoa', 'capim mordido perto do cupinzeiro'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'lobo', name: 'Guará, o lobo-guará', model: makeLobo(), pos: pl.LOBO, yaw: Math.PI, ready: c => c.countItem('lobeira') >= 3 },
    { id: 'tam', name: 'Dona Bandeira', model: makeTamandua(), pos: pl.TAM, yaw: 0, ready: c => c.countItem('cupim') >= 3, update: (m, c) => { m.head.rotation.x = Math.sin(c.tWorld * 1.7) * .15 + .1; } },
    { id: 'ser', name: 'Seu Seriema', model: makeSeriema(), pos: pl.SER, yaw: -Math.PI / 2, ready: c => CS.serFogo && burningNear(c.pl.SER.x + 2, c.pl.SER.z, 8) === 0, update: (m, c) => { m.head.rotation.x = Math.max(0, Math.sin(c.tWorld * 3)) * -.4; } },
  ],

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal, pl } = ctx;
    return {
      lobo: () => {
        const q = S.q.lobo;
        if (q === 0) return ['Capivara aqui no Cerrado? Você veio de longe, com a enchente. Eu sou o Guará. Ando muito, vejo muito... e como muita fruta-do-lobo. Me traga 3 dessas frutas verdes do campo que eu te conto o que vi.', [['Aceitar', () => { S.q.lobo = 1; toast('Missão: Fruta-do-lobo'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('lobeira') >= 3) return ['Hmm, perfeitas! Vi um bando de capivaras na época da chuva, passando pelo campo do noroeste. Um deles deixou pelo num toco queimado. E escuta: se o fogo vier, corra pra água. Bicho molhado atravessa queimada.', [['Obrigada!', () => { removeItem('lobeira', 3); S.q.lobo = 2; addXP(70); reveal(0, 18); }]]];
        if (q === 1) return [`Frutas-do-lobo: ${countItem('lobeira')}/3. São bolinhas verdes no capim seco.`, [['Tá bom', null]]];
        return ['No Cerrado tem fogo todo ano. O capim queima e depois rebrota. A vereda é onde a vida se esconde.', [['Até mais', null]]];
      },
      tam: () => {
        const q = S.q.tam;
        if (q === 0) return ['Snif, snif... A fumaça das queimadas espantou meus cupins. Traga 3 torrões dos cupinzeiros, aquelas torres de terra vermelha, e eu farejo o caminho do seu bando com você.', [['Aceitar', () => { S.q.tam = 1; toast('Missão: Torrões de cupim'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('cupim') >= 3) return ['Que delícia! Snif... sinto cheiro de capivara molhada. Vem da lagoa do sudoeste. Pegadas na lama, aposto.', [['Valeu!', () => { removeItem('cupim', 3); S.q.tam = 2; addXP(70); reveal(1, 18); }]]];
        if (q === 1) return [`Torrões: ${countItem('cupim')}/3. Ficam ao pé dos cupinzeiros.`, [['Tá bom', null]]];
        return ['Um tamanduá come 30 mil cupins por dia. Mas nunca acaba com um cupinzeiro inteiro: sempre deixo pra depois.', [['Até mais', null]]];
      },
      ser: () => {
        const q = S.q.ser;
        if (q === 0) return ['KIÊ-KIÊ-KIÊ! Fogo! O capim em volta do meu ninho está pegando fogo! Você é capivara, sabe nadar: molhe-se na vereda e venha correndo apagar as chamas!', [['Vou ajudar!', () => {
          S.q.ser = 1; CS.serFogo = true; igniteAround(ctx, pl.SER.x + 2, pl.SER.z, 2, 6, 12, 30);
          toast('Missão: Fogo no ninho<br><small>Entre na água, depois corra pelo fogo para apagá-lo</small>', 3600);
        }], ['Sair', null, 1]]];
        const left = burningNear(pl.SER.x + 2, pl.SER.z, 8);
        if (q === 1 && left === 0) return ['Ufa! O ninho está salvo! Em troca: do alto do meu poleiro vi capivaras pastando no campo do leste, perto de um cupinzeiro.', [['De nada!', () => { S.q.ser = 2; addXP(70); reveal(2, 18); }]]];
        if (q === 1) return [`Ainda tem fogo perto do ninho: ${left} focos! Molhe-se na vereda e passe por cima das chamas.`, [['Já vou!', null]]];
        return ['Meu canto se ouve a um quilômetro. Se precisar, é só gritar KIÊ!', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem, pl }) => [
    [S.q.lobo, 'Fruta-do-lobo', `frutas ${Math.min(3, countItem('lobeira'))}/3`],
    [S.q.tam, 'Torrões de cupim', `torrões ${Math.min(3, countItem('cupim'))}/3`],
    [S.q.ser, 'Fogo no ninho', S.q.ser === 1 ? (burningNear(pl.SER.x + 2, pl.SER.z, 8) ? `${burningNear(pl.SER.x + 2, pl.SER.z, 8)} focos` : 'volte à seriema') : ''],
  ],
  topText: () => `🔥 ${burning.size} focos · ${molhada > 0 ? `💧 molhada ${Math.ceil(molhada)}s` : 'pelo seco'}`,

  init(ctx) {
    CS = { serFogo: false, nextFire: 90 };
    ctx.fogo = { get F() { return F; }, get DRY() { return DRY; }, get burning() { return burning; }, ignite: (x, z) => ignite(ctx, idx(x, z)) }; // depuração
    const geo = new THREE.BoxGeometry(.7, 1, .7);
    flames = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .88, depthWrite: false }), FIRE_CAP);
    flames.count = 0; flames.frustumCulled = false; ctx.scene.add(flames);
    smoke = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: '#7d746c', transparent: true, opacity: .45, depthWrite: false }), 120);
    smoke.count = 0; smoke.frustumCulled = false; ctx.scene.add(smoke);
    const col = new THREE.Color();
    for (let i = 0; i < FIRE_CAP; i++) flames.setColorAt(i, col.set(i % 3 ? '#ff7a1a' : '#ffd23a'));
  },
  update(ctx, dt) {
    const { P, rnd, tWorld, H, hurt, toast, addXP } = ctx;
    // molhada: dura 30 s depois de sair da água
    if (P.wet) molhada = 30; else molhada = Math.max(0, molhada - dt);
    // queimadas espontâneas
    if (tWorld > CS.nextFire) { CS.nextFire = tWorld + 80 + rnd() * 50; if (burning.size < FIRE_CAP * .6) wildfire(ctx); }
    // espalhar / apagar / rebrotar
    tick += dt;
    if (tick >= FIRE_TICK) {
      tick -= FIRE_TICK;
      for (const i of [...burning]) {
        F[i] -= FIRE_TICK;
        if (F[i] <= 0) { extinguish(ctx, i); continue; }
        if (burning.size >= FIRE_CAP) continue;
        const x = Math.floor(i / N), z = i % N;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, nz = z + dz;
          if (ctx.inMap(nx, nz) && Math.abs(H[nx][nz] - H[x][z]) <= 1 && rnd() < .03) ignite(ctx, idx(nx, nz));
        }
      }
      for (const i of [...burnt]) {
        F[i] += FIRE_TICK;
        if (F[i] >= 0) { F[i] = 0; burnt.delete(i); const x = Math.floor(i / N), z = i % N; ctx.setTop(x, z, topColor(x, z, H[x][z])); }
      }
    }
    // contato com o fogo
    const px = Math.floor(P.pos.x), pz = Math.floor(P.pos.z);
    let touching = false;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const x = px + dx, z = pz + dz; if (!ctx.inMap(x, z)) continue;
      const i = idx(x, z); if (F[i] <= 0) continue;
      const d = Math.hypot(x + .5 - P.pos.x, z + .5 - P.pos.z);
      if (molhada > 0 && d < 1.6) { extinguish(ctx, i); if (rnd() < .3) addXP(1); }
      else if (d < .95 && P.pos.y < H[x][z] + 2.2) touching = true;
    }
    if (touching) { hurt(dt * 16); if (tWorld > warnFire) { toast('Fogo! Fuja, ou molhe-se na vereda para atravessar!', 1800); warnFire = tWorld + 6; } }
    // fumaça deixa o céu pardo
    ctx.haze = Math.min(.45, burning.size / 260);
    // chamas e fumaça
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
    let n = 0, ns = 0;
    for (const i of burning) {
      const x = Math.floor(i / N), z = i % N, sy = .5 + Math.abs(Math.sin(tWorld * 9 + i)) * .7;
      const fade = Math.min(1, F[i] / 2);
      m4.compose(v.set(x + .5, H[x][z] + 1 + sy * fade / 2, z + .5), q, s.set(fade, sy * fade, fade)); flames.setMatrixAt(n++, m4);
      if (i % 5 === 0 && ns < 120) {
        const t = (tWorld * 1.2 + i * .37) % 4;
        m4.compose(v.set(x + .5 + Math.sin(i + t) * .4, H[x][z] + 2 + t * 1.6, z + .5), q, s.setScalar(.6 + t * .45)); smoke.setMatrixAt(ns++, m4);
      }
    }
    flames.count = n; smoke.count = ns;
    flames.instanceMatrix.needsUpdate = true; smoke.instanceMatrix.needsUpdate = true;
  },
  onRespawn() { molhada = 0; },
  saveState: () => ({ serFogo: CS.serFogo }),
  loadState(ctx, cs) {
    if (!cs) return;
    CS.serFogo = cs.serFogo;
    if (cs.serFogo && ctx.S.q.ser === 1) igniteAround(ctx, ctx.pl.SER.x + 2, ctx.pl.SER.z, 2, 6, 12, 30);
  },
};
