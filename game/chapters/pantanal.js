// Capítulo 1 · Pantanal — cheia e vazante, onça, piranhas.
import * as THREE from 'three';
import { box, legs4 } from '../engine.js';

const LAKE = { x: 26, z: 24, r: 10 };
const PIRANHA = { x: LAKE.x - 4, z: LAKE.z + 4, r: 4 };
const riverZ = x => 52 + Math.sin(x / 13) * 9 + Math.sin(x / 5.3) * 2;
const C = { grass: '#6cbf3f', dirt: '#8a5a36', sand: '#e0c98a', mud: '#7d6a48', stone: '#a3a3a3', trunk: '#6b4426', leaf: '#3e9b3a', leaf2: '#58b043', ipe: '#ec8cbc', ipeA: '#f2c72e' };

// ---- modelos ----
function makeTuiuiu() {
  const g = new THREE.Group();
  box(g, .55, .55, .8, '#f4f1ea', 0, 1.15, 0);
  box(g, .5, .2, .6, '#222', 0, 1.3, -.25);
  box(g, .22, .22, .22, '#c8352b', 0, 1.5, .3);
  const head = new THREE.Group(); head.position.set(0, 1.65, .32); g.add(head);
  box(head, .2, .6, .2, '#1b1b1b', 0, .2, 0);
  box(head, .24, .24, .3, '#1b1b1b', 0, .55, .08);
  box(head, .1, .1, .6, '#222', 0, .5, .5);
  const legs = legs4(g, [[-.12, .88, 0], [.12, .88, 0]], .07, .88, '#2a2a2a');
  return { g, head, legs, h: 2.4 };
}
function makeJacare() {
  const g = new THREE.Group();
  box(g, .8, .38, 1.5, '#3f5e2e', 0, .32, 0);
  for (let i = 0; i < 4; i++) box(g, .12, .1, .12, '#2d4520', (i % 2 ? .2 : -.2), .55, -.5 + i * .3);
  const head = new THREE.Group(); head.position.set(0, .32, .75); g.add(head);
  box(head, .6, .3, .5, '#3f5e2e', 0, 0, .2); box(head, .4, .2, .6, '#4a6b35', 0, -.04, .7);
  for (const s of [-1, 1]) box(head, .1, .1, .1, '#e8d43a', s * .2, .2, .2);
  const tail = new THREE.Group(); tail.position.set(0, .3, -.75); g.add(tail);
  box(tail, .5, .26, .9, '#3f5e2e', 0, 0, -.45); box(tail, .3, .18, .8, '#3f5e2e', 0, 0, -1.2);
  const legs = legs4(g, [[-.45, .2, .5], [.45, .2, -.5], [.45, .2, .5], [-.45, .2, -.5]], .18, .2, '#2d4520');
  return { g, head, legs, tail, h: 1.2 };
}
function makeAriranha() {
  const g = new THREE.Group();
  box(g, .4, .38, 1.1, '#4a3020', 0, .4, 0);
  const head = new THREE.Group(); head.position.set(0, .55, .55); g.add(head);
  box(head, .36, .32, .36, '#4a3020', 0, .05, .12); box(head, .3, .16, .2, '#e8dcc0', 0, -.1, .2);
  box(head, .1, .06, .04, '#111', 0, .05, .32);
  for (const s of [-1, 1]) box(head, .06, .06, .05, '#111', s * .12, .14, .3);
  box(g, .2, .14, .8, '#4a3020', 0, .32, -.85);
  const legs = legs4(g, [[-.15, .22, .35], [.15, .22, -.35], [.15, .22, .35], [-.15, .22, -.35]], .12, .22, '#3a2416');
  return { g, head, legs, h: 1.3 };
}
export function makeOnca(rnd) {
  const g = new THREE.Group();
  const body = box(g, .62, .58, 1.5, '#d9962b', 0, .78, 0);
  for (let i = 0; i < 14; i++) {
    const side = rnd() < .5 ? -1 : 1, top = rnd() < .45;
    box(g, .14, .14, .14, '#3a2410', top ? (rnd() - .5) * .45 : side * .32, top ? 1.08 : .62 + rnd() * .3, (rnd() - .5) * 1.3, false);
  }
  const head = new THREE.Group(); head.position.set(0, .95, .8); g.add(head);
  box(head, .5, .44, .44, '#d9962b', 0, 0, .12); box(head, .3, .2, .16, '#f1d9a8', 0, -.1, .38);
  for (const s of [-1, 1]) { box(head, .12, .12, .08, '#3a2410', s * .17, .27, 0); box(head, .07, .07, .05, '#1c3a10', s * .14, .08, .35); }
  const tail = new THREE.Group(); tail.position.set(0, .95, -.75); g.add(tail);
  box(tail, .12, .12, .9, '#d9962b', 0, -.2, -.4);
  const legs = legs4(g, [[-.22, .5, .55], [.22, .5, -.55], [.22, .5, .55], [-.22, .5, -.55]], .18, .5, '#c9871f');
  return { g, head, legs, tail, body };
}

let trees = [], fish = [], warnPir = 0;

export default {
  id: 'pantanal', num: 1, nome: 'Pantanal', lema: 'o pulso das águas',
  seed: 1337, rndSeed: 12345, saveKey: 'capi-rpg-v2',
  sky: { day: '#9fd6ef', dusk: '#f4a76b', night: '#141c33', water: '#2a6f8a' },
  water: { base: 4.3, amp: .9, period: 180, color: 0x3a9ec4 },
  quests: { tui: 0, jac: 0, ari: 0 },
  intro: 'Separada do bando...<br><small>Fale com o tuiuiú ali perto (E)</small>',
  respawnText: 'e acordou perto do ninho do tuiuiú',
  winText: 'O cheiro do bando aponta para o norte, rumo ao Cerrado.',

  height(x, z, { fbm, clamp }) {
    let h = 3.6 + fbm(x / 30, z / 30) * 6 + (fbm(x / 9 + 40, z / 9) - .5) * 1.2;
    if (h > 6.5) h = 6.5 + (h - 6.5) * 1.6; // morros só no alto
    const dr = Math.abs(z - riverZ(x)); if (dr < 5) h = Math.min(h, 1.5 + dr * 0.7);
    const dl = Math.hypot(x - LAKE.x, z - LAKE.z); if (dl < LAKE.r) h = Math.min(h, 1 + dl / LAKE.r * 4);
    const de = Math.min(x, z, 95 - x, 95 - z); if (de < 8) h = Math.min(h, 1 + de * 0.6);
    return clamp(Math.round(h), 1, 12);
  },
  blockColor(x, y, z, h, top) {
    if (top) return h <= 2 ? C.mud : h === 3 ? C.sand : h >= 10 ? C.stone : C.grass;
    return y < h - 3 ? C.stone : (h <= 3 ? C.mud : C.dirt);
  },
  tuftColor: rnd => rnd() < .08 ? (rnd() < .5 ? '#f7e37a' : '#f29ac2') : '#8fd14f',

  places({ findLand }) {
    const SPAWN = findLand(62, 28, 5, 7);
    return {
      SPAWN,
      TUI: findLand(SPAWN.x + 3, SPAWN.z + 2, 5, 8),
      JAC: findLand(64, riverZ(64) - 6, 4, 5),
      ARI: findLand(LAKE.x + 12, LAKE.z + 2, 4, 5),
      ONCA: findLand(34, 78, 5, 9),
      PISTAS: [findLand(58, 80, 5, 9), findLand(86, 20, 6, 12), findLand(LAKE.x - 13, LAKE.z + 6, 4, 6)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, N, rnd, fbm, push, reserved, pl } = ctx;
    trees = [];
    const addTree = (x, z) => {
      const h = H[x][z], th = 3 + Math.floor(rnd() * 2), k = rnd();
      const lc = k < .15 ? C.ipe : k < .25 ? C.ipeA : (rnd() < .5 ? C.leaf : C.leaf2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.trunk);
      const cy = h + th;
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) {
        if (dx * dx + dz * dz + dy * dy * 1.6 <= 5.2 && rnd() > .1) push(x + dx, cy + dy, z + dz, lc);
      }
      SOLID[x][z] = h + th + 1; TREE[x][z] = true;
    };
    for (let i = 0; i < 2600 && trees.length < 150; i++) {
      const x = 2 + Math.floor(rnd() * (N - 4)), z = 2 + Math.floor(rnd() * (N - 4));
      if (H[x][z] < 5 || H[x][z] > 9) continue;
      const dens = z > 64 ? .55 : .13 + fbm(x / 9 + 50, z / 9) * .15;
      if (rnd() > dens) continue;
      if (trees.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3)) continue;
      if (reserved.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue;
      trees.push({ x, z }); addTree(x, z);
    }
    // ninho do tuiuiú
    for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
      const x = Math.floor(pl.TUI.x) + dx + 2, z = Math.floor(pl.TUI.z) + dz;
      if (ctx.inMap(x, z)) push(x, H[x][z] + 1, z, '#7a5a30');
    }
  },

  items: {
    capim: { n: 'Capim', e: '🌾', use: c => c.eat(18, 0) },
    aguape: { n: 'Aguapé', e: '🌸', use: c => c.eat(10, 5) },
    fruto: { n: 'Fruto', e: '🍈', use: c => c.eat(15, 12) },
    concha: { n: 'Concha da sorte', e: '🐚' },
  },
  itemMesh(type, g) {
    if (type === 'capim') for (let i = 0; i < 4; i++) { const b = box(g, .08, .55, .08, '#a6e35a', (i - 1.5) * .1, .27, (i % 2) * .1); b.rotation.z = (i - 1.5) * .25; }
    if (type === 'aguape') { box(g, .55, .06, .55, '#3f8f3a', 0, .03, 0); box(g, .16, .16, .16, '#b48be0', 0, .14, 0); box(g, .1, .1, .1, '#f2d94a', 0, .24, 0); }
    if (type === 'fruto') { box(g, .26, .26, .26, '#f2b134', 0, .13, 0); box(g, .08, .1, .08, '#4a8a2a', 0, .3, 0); }
    if (type === 'concha') { box(g, .4, .1, .32, '#f5cdbb', 0, .05, 0); box(g, .3, .08, .22, '#e8a990', 0, .12, 0); }
  },
  spawnItems({ rnd, N, H, okCell, spawnPickup, WL }) {
    for (let i = 0, k = 0; i < 3000 && k < 26; i++) { const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N); if (okCell(x, z, 5, 8)) { spawnPickup('capim', x + .5, H[x][z] + 1, z + .5); k++; } }
    for (let i = 0, k = 0; i < 3000 && k < 14; i++) { const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N); if (okCell(x, z, 1, 2) && Math.hypot(x - PIRANHA.x, z - PIRANHA.z) > PIRANHA.r + 2) { spawnPickup('aguape', x + .5, WL, z + .5, { float: true }); k++; } }
    for (let i = 0, k = 0; i < 400 && k < 16; i++) { const t = trees[Math.floor(rnd() * trees.length)]; const x = t.x + (rnd() < .5 ? -1 : 1), z = t.z + Math.floor(rnd() * 3) - 1; if (okCell(x, z, 4, 9)) { spawnPickup('fruto', x + .5, H[x][z] + 1, z + .5); k++; } }
    spawnPickup('concha', LAKE.x + 3.5, H[LAKE.x + 3][LAKE.z - 2] + 1, LAKE.z - 1.5, { quest: true });
  },
  pistas: { desc: ['pegadas frescas', 'tufo de pelo', 'capim mordido'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'tui', name: 'Seu Tuiuiú', model: makeTuiuiu(), pos: pl.TUI, yaw: -Math.PI / 2, ready: c => c.countItem('capim') >= 3, update: (m, c) => { m.head.rotation.x = Math.max(0, Math.sin(c.tWorld * .7)) * .3; } },
    { id: 'jac', name: 'Dona Jacaré', model: makeJacare(), pos: pl.JAC, yaw: 0, ready: c => c.countItem('concha') > 0 },
    { id: 'ari', name: 'Ari, a ariranha', model: makeAriranha(), pos: pl.ARI, yaw: Math.PI, ready: c => c.countItem('fruto') >= 3, update: (m, c, fy) => { m.g.position.y = Math.max(fy, c.WL - .3) + (c.WL > fy ? Math.sin(c.tWorld * 2) * .05 : 0); } },
  ],
  predator: ({ pl, rnd }) => ({ model: makeOnca(rnd), pos: pl.ONCA, warn: 'Uma onça! Corra para a água!' }),

  dialogs({ S, toast, countItem, removeItem, addXP, reveal, open }) {
    return {
      tui: () => {
        const q = S.q.tui;
        if (q === 0) return ['Uma filhote sozinha? Hum... vi um bando de capivaras passar quando a água ainda estava baixa. Mas a cheia está desmanchando meu ninho. Me traga 3 tufos de capim e eu conto para onde foram.', [['Aceitar', () => { S.q.tui = 1; toast('Missão: Ninho do Tuiuiú'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('capim') >= 3) return ['Perfeito, ficou firme! O bando atravessou o rio, rumo à mata do norte. Olhe lá, onde a luz bate no céu!', [['Obrigada!', () => { removeItem('capim', 3); S.q.tui = 2; addXP(60); reveal(0, 18); }]]];
        if (q === 1) return [`Ainda faltam capins: ${countItem('capim')}/3. Tem bastante no campo alto.`, [['Tá bom', null]]];
        return ['Cuidado com a onça da mata do norte. Na água ela não te pega.', [['Até mais', null]]];
      },
      jac: () => {
        const q = S.q.jac, mini = ['Minigame: Cheia e Vazante', () => open('minigames/cheia-vazante.html'), 1];
        if (q === 0) return ['Calma, não mordo capivaras... hoje. Perdi minha concha da sorte no fundo do lago a oeste. Mergulhe (segure C) e traga pra mim. E fuja do lado norte do lago: piranhas!', [['Aceitar', () => { S.q.jac = 1; toast('Missão: Fundo do lago'); }], mini, ['Sair', null, 1]]];
        if (q === 1 && countItem('concha')) return ['Minha concha! Em troca: vi um tufo de pelo de capivara no morro do leste, perto das pedras.', [['Valeu!', () => { removeItem('concha', 1); S.q.jac = 2; addXP(60); reveal(1, 18); }]]];
        if (q === 1) return ['A concha está no fundo do lago. Segure C para mergulhar e fique de olho no fôlego.', [['Tá bom', null], mini]];
        return ['A água sobe e desce, filhote. Na cheia, o campo vira rio.', [mini, ['Até mais', null, 1]]];
      },
      ari: () => {
        const q = S.q.ari, mini = ['Minigame: Teia do Pantanal', () => open('minigames/teia-pantanal.html'), 1];
        if (q === 0) return ['Ei, ei! Minha família tá com fome. Traz 3 frutos? Eles caem embaixo das árvores. Em troca te conto um segredo.', [['Aceitar', () => { S.q.ari = 1; toast('Missão: Frutos da Ari'); }], mini, ['Sair', null, 1]]];
        if (q === 1 && countItem('fruto') >= 3) return ['Valeu! O segredo: tem capim mordido por capivara na margem oeste do lago. Vai lá!', [['Oba!', () => { removeItem('fruto', 3); S.q.ari = 2; addXP(60); reveal(2, 18); }]]];
        if (q === 1) return [`Frutos: ${countItem('fruto')}/3. Procura embaixo das árvores!`, [['Tá bom', null], mini]];
        return ['Quando quiser nadar, chama! Nadar é com a gente.', [mini, ['Até mais', null, 1]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.tui, 'Ninho do Tuiuiú', `capim ${Math.min(3, countItem('capim'))}/3`],
    [S.q.jac, 'Fundo do lago', countItem('concha') ? 'leve à Dona Jacaré' : 'ache a concha'],
    [S.q.ari, 'Frutos da Ari', `frutos ${Math.min(3, countItem('fruto'))}/3`],
  ],
  topText: ({ WL, wlPrev }) => `${WL > wlPrev ? 'Cheia ↑' : 'Vazante ↓'} · água ${(WL - 3.4).toFixed(1)} m`,

  // piranhas no lado norte do lago
  init({ scene, rnd }) {
    fish = [];
    for (let i = 0; i < 7; i++) { const g = new THREE.Group(); box(g, .14, .22, .4, '#8e9aa6', 0, 0, 0, false); box(g, .15, .1, .2, '#d0452e', 0, -.08, .05, false); box(g, .04, .16, .14, '#8e9aa6', 0, 0, -.25, false); scene.add(g); fish.push({ g, a: i / 7 * Math.PI * 2, r: 1 + rnd() * 2.6, s: .7 + rnd() * .8 }); }
  },
  update({ P, WL, tWorld, hurt, toast }, dt) {
    const dp = Math.hypot(P.pos.x - PIRANHA.x, P.pos.z - PIRANHA.z), hunt = dp < PIRANHA.r + 1 && P.swim;
    fish.forEach(f => { f.a += dt * f.s * (hunt ? 2.5 : 1); const tx = hunt ? P.pos.x : PIRANHA.x, tz = hunt ? P.pos.z : PIRANHA.z; f.g.position.set(tx + Math.cos(f.a) * f.r * (hunt ? .4 : 1), WL - .5 + Math.sin(f.a * 3) * .15, tz + Math.sin(f.a) * f.r * (hunt ? .4 : 1)); f.g.rotation.y = -f.a; });
    if (P.swim && dp < PIRANHA.r) { hurt(dt * 12); if (tWorld > warnPir) { toast('Piranhas! Saia daí!', 1500); warnPir = tWorld + 5; } }
  },
  loadState({ S, countItem, pickups }) {
    if (S.q.jac === 2 || countItem('concha')) { const c = pickups.find(p => p.quest); c.alive = false; c.m.visible = false; }
  },
};
