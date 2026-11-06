// Capítulo 5 · Mata Atlântica — fragmentos de mata, pastos e uma estrada cortando tudo.
// Mecânicas: carros na estrada (atravessar na hora certa ou usar a passagem de fauna sob a ponte do riacho);
// plantar mudas no pasto para ligar os fragmentos (corredor de mata); ponte de cordas para os micos.
import * as THREE from 'three';
import { box, legs4, clamp, lerp } from '../engine.js';

const N = 96, ROAD = 6, DECK = ROAD + 1;
const riachoX = z => 50 + Math.sin(z / 13) * 8;
const estradaZ = x => 62 + Math.sin(x / 18) * 5;
const estradaDir = x => { const d = estradaZ(x + .5) - estradaZ(x - .5), l = Math.hypot(1, d); return [1 / l, d / l]; };
const dRiacho = (x, z) => Math.abs(x - riachoX(z));
const dEstrada = (x, z) => Math.abs(z - estradaZ(x));
const POCO = { x: 50, z: 9, r: 6 }; // poço da cachoeira
const dPoco = (x, z) => Math.hypot(x - POCO.x, z - POCO.z);
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
// onde a estrada cruza o riacho: ponte (e passagem de fauna por baixo)
const PONTE = (() => { let best = { x: 0, d: 99 }; for (let x = 10; x < 86; x += .25) { const d = Math.abs(x - riachoX(estradaZ(x))); if (d < best.d) best = { x, d }; } return { x: best.x, z: estradaZ(best.x) }; })();
const C = {
  mato: '#3f8f3a', pasto: '#9fcf5a', pasto2: '#8fbf4a', asfalto: '#4a4a4e', faixa: '#e8c23a', borda: '#e8e8e8', aterro: '#7a6a5a', terra: '#7a4a2a', funda: '#5a3a22', lama: '#5e4e36', pedra: '#8a8a84', paredao: '#6f7a6a',
  tronco: '#5a4030', copa: ['#2f7d32', '#357a2c', '#2a6b2e', '#3f8f3a'], ipe: '#a05ab4', quaresmeira: '#8f4fc1', jabuticabeira: '#8a7a6a', jucara: '#6b5a3a', palha: '#3f7a2a',
};
const isPasto = (x, z, fbm) => fbm(x / 16 + 70, z / 16) > .55 && dRiacho(x, z) > 7 && dPoco(x, z) > 10;

// ---- modelos ----
function makeMico() {
  const g = new THREE.Group();
  box(g, .26, .3, .34, '#f29a1a', 0, .25, 0);
  const head = new THREE.Group(); head.position.set(0, .5, .1); g.add(head);
  box(head, .4, .36, .3, '#f2a52a', 0, 0, -.02); // juba dourada
  box(head, .2, .2, .08, '#4a2e1c', 0, -.02, .14); // rosto escuro
  for (const s of [-1, 1]) box(head, .04, .04, .03, '#111', s * .05, .02, .19);
  const tail = new THREE.Group(); tail.position.set(0, .2, -.17); g.add(tail);
  box(tail, .06, .06, .6, '#e8901a', 0, -.15, -.3);
  const legs = legs4(g, [[-.08, .1, .08], [.08, .1, -.08], [.08, .1, .08], [-.08, .1, -.08]], .06, .1, '#d8861a');
  return { g, head, tail, legs, h: .9 };
}
function makeBugio() {
  const g = new THREE.Group();
  box(g, .42, .5, .4, '#3a2418', 0, .35, 0);
  for (const s of [-1, 1]) box(g, .12, .45, .12, '#2e1c12', s * .26, .3, .08);
  const head = new THREE.Group(); head.position.set(0, .72, .08); g.add(head);
  box(head, .3, .28, .26, '#3a2418', 0, 0, 0); box(head, .2, .16, .06, '#1a100a', 0, -.02, .14);
  box(head, .26, .14, .12, '#4a3020', 0, -.16, .08); // barba (o papo que ronca)
  for (const s of [-1, 1]) box(head, .04, .04, .03, '#d8a23a', s * .06, .03, .18);
  const tail = new THREE.Group(); tail.position.set(0, .2, -.2); g.add(tail);
  box(tail, .08, .08, .5, '#2e1c12', 0, -.1, -.25); box(tail, .08, .25, .08, '#2e1c12', 0, -.05, -.5);
  return { g, head, tail, legs: [], h: 1.1 };
}
function makeTucano() {
  const g = new THREE.Group();
  box(g, .3, .42, .32, '#141414', 0, .3, 0);
  box(g, .26, .2, .06, '#f4f1ea', 0, .42, .16); // papo branco
  box(g, .14, .08, .4, '#141414', 0, .14, -.3);
  const head = new THREE.Group(); head.position.set(0, .6, .06); g.add(head);
  box(head, .24, .22, .22, '#141414', 0, .02, 0);
  box(head, .18, .2, .5, '#f28a1a', 0, -.02, .34); box(head, .14, .14, .12, '#141414', 0, -.03, .62); // bicão laranja de ponta preta
  for (const s of [-1, 1]) { box(head, .06, .08, .06, '#4a9ad8', s * .12, .06, .04); box(head, .03, .03, .03, '#111', s * .13, .06, .05); }
  const legs = legs4(g, [[-.06, .1, 0], [.06, .1, 0]], .05, .1, '#4a8ad8');
  return { g, head, legs, h: 1.0 };
}
function makeCarro(rnd) {
  const g = new THREE.Group(), cor = ['#c8352b', '#f4f1ea', '#2a5fc8', '#e8c23a', '#3a3a3a', '#4f8a4a'][Math.floor(rnd() * 6)];
  const caminhao = rnd() < .2, L = caminhao ? 4.6 : 3.2;
  box(g, 1.6, .6, L, cor, 0, .55, 0);
  if (caminhao) box(g, 1.7, 1.4, 3, '#d8d0bc', 0, 1.3, -.7); else box(g, 1.4, .5, 1.6, '#9ab8c8', 0, 1.1, -.2);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(g, .2, .5, .5, '#151515', sx * .8, .25, sz * (L / 2 - .6));
  const farol = new THREE.MeshBasicMaterial({ color: '#fff4c0' });
  for (const s of [-1, 1]) { const f = new THREE.Mesh(new THREE.BoxGeometry(.3, .18, .05), farol); f.position.set(s * .55, .6, L / 2 + .02); g.add(f); }
  return { g, L };
}
function makeMuda() { const g = new THREE.Group(); box(g, .1, .9, .1, '#6b4a2e', 0, .45, 0); box(g, .6, .5, .6, '#4f9a3a', 0, 1.0, 0); box(g, .4, .3, .4, '#5fb04a', 0, 1.35, 0); return g; }

// ---- estado ----
let CS, carros = [], cachoeira, pontePlat, ponteCordas, micosPonte = [], mudasPlantadas = [], jabuticabeiras = [], warnCarro = 0, warnRonco = 0, sceneRef;

function plantar(ctx, p) {
  const g = makeMuda(); g.position.set(p.x, p.y, p.z); g.scale.setScalar(.3); ctx.scene.add(g); mudasPlantadas.push({ g, t0: ctx.tWorld });
}
function ponteDeCordas(ctx) {
  if (ponteCordas) return;
  const x = CS.ponteX, z0 = estradaZ(x) - 6, z1 = estradaZ(x) + 6, y = ROAD + 6;
  ponteCordas = new THREE.Group();
  for (let z = z0; z <= z1; z += .5) box(ponteCordas, .9, .06, .3, '#8a6a3a', x, y, z, false);
  for (const s of [-1, 1]) box(ponteCordas, .04, .04, z1 - z0, '#c8b48a', x + s * .45, y + .4, (z0 + z1) / 2, false);
  ctx.scene.add(ponteCordas);
  micosPonte = [0, 1].map(i => { const m = makeMico(); m.g.scale.setScalar(.8); ctx.scene.add(m.g); return { m, f: i * .5 }; });
}

export default {
  id: 'mata', num: 5, nome: 'Mata Atlântica', lema: 'a mata e a estrada',
  seed: 7373, rndSeed: 5555, saveKey: 'capi-mata',
  sky: { day: '#a8d4ec', dusk: '#f2a070', night: '#121a2c', water: '#2f5a6a' },
  water: { base: 3.4, amp: .12, period: 70, color: 0x3f8fa8 },
  fog: [30, 105],
  floorColor: '#4a3a24',
  quests: { mico: 0, bugio: 0, tuc: 0 },
  intro: 'Capi desceu a serra pela cachoeira. Aqui a mata é verde... mas cortada por uma estrada.<br><small>Cuidado ao atravessar. Fale com o mico-leão-dourado (E)</small>',
  respawnText: 'e acordou perto da cachoeira',
  winText: 'O bando está perto: as pegadas seguem para o sul, para os campos do Pampa.',

  height(x, z, { fbm }) {
    let h = 5.5 + fbm(x / 20, z / 20) * 5 + (fbm(x / 6 + 9, z / 6) - .5) * 1.2;
    const ds = dRiacho(x, z);
    if (ds < 9) h = Math.min(h, 3 + Math.max(0, ds - 4) * 1.2);
    if (ds < 1.5) h = 1; else if (ds < 2.5) h = 2; else if (ds < 4) h = Math.min(h, 3);
    const dp = dPoco(x, z); if (dp < POCO.r) h = dp < 3.5 ? 1 : dp < 5 ? 2 : 3;
    const de = dEstrada(x, z);
    if (Math.abs(x - PONTE.x) > 4.5 || ds > 4) { // a estrada passa por cima de tudo, menos do vão da ponte
      if (de < 3) h = ROAD; else if (de < 6) h = ROAD + (h - ROAD) * (de - 3) / 3;
    }
    if (dEdge(x, z) < 3) h = 14;
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    if (dEdge(x, z) < 3) return top ? '#2f6a2e' : C.paredao;
    const de = dEstrada(x, z), naEstrada = h === ROAD && de < 3;
    if (top) {
      if (naEstrada) return de < .35 && (x % 4) < 2 ? C.faixa : de > 2.55 ? C.borda : C.asfalto;
      if (h <= 2) return C.lama;
      if (h === 3 && (dRiacho(x, z) < 4.5 || dPoco(x, z) < POCO.r)) return C.pedra;
      return isPasto(x, z, fbm) ? (fbm(x / 4, z / 4) > .5 ? C.pasto : C.pasto2) : C.mato;
    }
    if (de < 6 && h === ROAD) return C.aterro;
    return y < h - 3 ? C.funda : C.terra;
  },
  tuftColor: (rnd, x, z, { fbm }) => isPasto(x, z, fbm) ? '#b8d86a' : rnd() < .07 ? (rnd() < .5 ? '#d8263a' : '#f2c72e') : rnd() < .5 ? '#4f9a3a' : '#3a7a30', // bromélias vermelhas

  places({ findLand, fbm, H, reserved }) {
    // cova no pasto mais próximo do alvo (fora da estrada e longe de outras marcas)
    const pasto = (tx, tz) => {
      for (let r = 0; r < 24; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const x = tx + dx, z = tz + dz; if (x < 4 || z < 4 || x > 91 || z > 91) continue;
        if (!isPasto(x, z, fbm) || H[x][z] < 5 || H[x][z] > 10 || dEstrada(x, z) < 6 || reserved.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue;
        reserved.push({ x, z }); return { x: x + .5, z: z + .5, y: H[x][z] + 1 };
      }
      return findLand(tx, tz, 5, 10);
    };
    const SPAWN = findLand(POCO.x + 4, POCO.z + 9, 4, 7);
    return {
      SPAWN,
      MICO: findLand(28, estradaZ(28) - 9, 5, 10),
      BUGIO: findLand(76, 34, 5, 11),
      TUC: findLand(20, 82, 5, 10),
      COVAS: [pasto(36, 82), pasto(54, 84), pasto(70, 82)],
      PISTAS: [findLand(12, 70, 5, 10), findLand(86, 86, 5, 10), findLand(PONTE.x - 2.5, PONTE.z + 1, 2, 3)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, fbm, push, reserved, pl, inMap } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const all = []; jabuticabeiras = [];
    const ok = (x, z, d) => H[x][z] >= 4 && H[x][z] <= 12 && dEstrada(x, z) > 5 && dRiacho(x, z) > 4 && dPoco(x, z) > POCO.r && !isPasto(x, z, fbm) && !all.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d) && free(x, z, 3);
    const mark = (x, z, top) => { SOLID[x][z] = top + 1; TREE[x][z] = true; all.push({ x, z }); };
    const pick = () => [4 + Math.floor(rnd() * (N - 8)), 4 + Math.floor(rnd() * (N - 8))];
    // jabuticabeiras: frutos grudados no tronco
    for (let i = 0; i < 2000 && jabuticabeiras.length < 10; i++) {
      const [x, z] = pick(); if (!ok(x, z, 4)) continue;
      const h = H[x][z];
      for (let y = h + 1; y <= h + 3; y++) { push(x, y, z, C.jabuticabeira); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (rnd() < .35) push(x + dx, y, z + dz, '#1a1020'); }
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 1; dy++) if (dx * dx + dz * dz + dy * dy * 2 <= 5 && rnd() > .1) push(x + dx, h + 4 + dy, z + dz, '#3f7a2a');
      mark(x, z, h + 3); jabuticabeiras.push({ x, z });
    }
    // palmeiras juçara
    for (let i = 0, k = 0; i < 2000 && k < 18; i++) {
      const [x, z] = pick(); if (!ok(x, z, 3)) continue;
      const h = H[x][z], th = 7 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.jucara);
      push(x, h + th + 1, z, C.palha); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { push(x + dx, h + th + 1, z + dz, C.palha); push(x + dx * 2, h + th, z + dz * 2, C.palha); }
      mark(x, z, h + th); k++;
    }
    // mata densa, com ipês-roxos e quaresmeiras floridas
    for (let i = 0, k = 0; i < 7000 && k < 210; i++) {
      const [x, z] = pick(); if (!ok(x, z, 4)) continue;
      const h = H[x][z], th = 4 + Math.floor(rnd() * 3), r = 2 + (rnd() < .35 ? 1 : 0), kk = rnd();
      const cols = kk < .08 ? [C.ipe] : kk < .16 ? [C.quaresmeira, '#3a8a32'] : C.copa;
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.tronco);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let dy = 0; dy <= 2; dy++) if ((dx * dx + dz * dz) / (r * r + .5) + (dy / 2.5) ** 2 * 1.4 <= 1.1 && rnd() > .12) push(x + dx, h + th + dy, z + dz, cols[Math.floor(rnd() * cols.length)]);
      mark(x, z, h + th); k++;
    }
    // poleiros (troncos baixos) do mico, do bugio e do tucano
    for (const p of [pl.MICO, pl.BUGIO, pl.TUC]) { const x = Math.floor(p.x), z = Math.floor(p.z); push(x, H[x][z] + 1, z, C.tronco); push(x, H[x][z] + 2, z, C.tronco); SOLID[x][z] = H[x][z] + 3; TREE[x][z] = true; }
    // placa da passagem de fauna, na beira da ponte
    { const x = Math.floor(PONTE.x + 5), z = Math.floor(PONTE.z - 4); if (inMap(x, z)) { push(x, H[x][z] + 1, z, '#6b4a2e'); push(x, H[x][z] + 2, z, '#e8c23a'); } }
  },

  items: {
    jabuticaba: { n: 'Jabuticaba', e: '⚫', use: c => c.eat(14, 6) },
    pitanga: { n: 'Pitanga', e: '🍒', use: c => c.eat(10, 8) },
    cipo: { n: 'Cipó', e: '🌿' },
    muda: { n: 'Muda de árvore', e: '🌱' },
    cova: { n: 'Cova', e: '🕳️', verbo: 'plantar uma muda' },
  },
  itemMesh(type, g) {
    if (type === 'jabuticaba') for (let i = 0; i < 4; i++) box(g, .14, .14, .14, '#1a1020', (i % 2) * .16 - .08, .08 + (i > 1 ? .12 : 0), 0);
    if (type === 'pitanga') { box(g, .18, .16, .18, '#e8261a', 0, .08, 0); box(g, .16, .14, .16, '#f2401a', .18, .07, .06); }
    if (type === 'cipo') for (let i = 0; i < 5; i++) { const b = box(g, .06, .06, .6, '#4f7a2a', 0, .04 + i * .03, 0); b.rotation.y = i * .7; }
    if (type === 'muda') { box(g, .3, .25, .3, '#6b4a2e', 0, .12, 0); box(g, .05, .3, .05, '#4f7a2a', 0, .4, 0); box(g, .25, .15, .25, '#5fb04a', 0, .6, 0); }
    if (type === 'cova') { box(g, .9, .06, .9, '#5a3a22', 0, .03, 0); box(g, .06, .9, .06, '#c8a878', .45, .45, .45); box(g, .3, .2, .03, '#f4f1ea', .45, .85, .47); }
  },
  spawnItems({ rnd, H, okCell, spawnPickup, pl }) {
    const near = (list, k, type, r = 2) => {
      for (let i = 0, c = 0; i < 800 && c < k && list.length; i++) {
        const t = list[Math.floor(rnd() * list.length)], x = t.x + Math.floor(rnd() * (2 * r + 1)) - r, z = t.z + Math.floor(rnd() * (2 * r + 1)) - r;
        if (okCell(x, z, 4, 12)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; }
      }
    };
    near(jabuticabeiras, 14, 'jabuticaba', 1);
    const anyCell = (k, type, f) => { for (let i = 0, c = 0; i < 4000 && c < k; i++) { const x = 4 + Math.floor(rnd() * 88), z = 4 + Math.floor(rnd() * 88); if (okCell(x, z, 4, 12) && f(x, z)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; } } };
    anyCell(14, 'pitanga', (x, z) => dEstrada(x, z) > 6);
    anyCell(8, 'cipo', (x, z) => dEstrada(x, z) > 6 && z < estradaZ(x)); // cipós na mata do norte
    // viveiro de mudas perto do bugio
    { // viveiro: um canteiro de mudas a 3–4 passos do bugio
      const bx = Math.floor(pl.BUGIO.x), bz = Math.floor(pl.BUGIO.z);
      for (let i = 0, c = 0; i < 400 && c < 5; i++) { const x = bx + Math.floor(rnd() * 9) - 4, z = bz + Math.floor(rnd() * 9) - 4; if (Math.hypot(x - bx, z - bz) >= 3 && okCell(x, z, 4, 12)) { spawnPickup('muda', x + .5, H[x][z] + 1, z + .5); c++; } }
    }
    pl.COVAS.forEach(p => spawnPickup('cova', p.x, p.y, p.z, { quest: true }));
  },
  pistas: { desc: ['pelo preso na cerca do pasto', 'pegadas no barro da trilha', 'pegadas na lama da passagem de fauna'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'mico', name: 'Dourada, a mico-leão', model: makeMico(), pos: pl.MICO, yaw: Math.PI, ready: c => c.countItem('cipo') >= 3,
      update: (m, c) => { m.tail.rotation.x = Math.sin(c.tWorld * 2) * .3; m.head.rotation.z = Math.sin(c.tWorld * 3.1) * .15; } },
    { id: 'bugio', name: 'Seu Ronco, o bugio', model: makeBugio(), pos: pl.BUGIO, yaw: Math.PI, ready: () => CS.plantadas >= 3,
      update: (m, c) => { m.head.rotation.x = CS.ronco > 0 ? -.4 : 0; } },
    { id: 'tuc', name: 'Bico, o tucano', model: makeTucano(), pos: pl.TUC, yaw: Math.PI / 2, ready: c => c.countItem('jabuticaba') >= 3,
      update: (m, c) => { m.head.rotation.y += Math.sin(c.tWorld * 1.7) * .01; } },
  ],

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal } = ctx;
    return {
      mico: () => {
        const q = S.q.mico;
        if (q === 0) return ['Psiu! Aqui em cima! Sou a Dourada. Minha família ficou do outro lado da estrada, e mico não atravessa asfalto: os carros são rápidos demais. Me traz 3 cipós da mata do norte? A gente faz uma ponte de cordas por cima da pista.', [['Aceitar', () => { S.q.mico = 1; toast('Missão: Ponte dos micos'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('cipo') >= 3) return ['Que cipós fortes! Pronto: ponte de cordas lá no alto, sobre a estrada. Minha família já está vindo! Ah: vi pelo de capivara preso na cerca do pasto, a oeste, do outro lado da pista.', [['Que bom!', () => { removeItem('cipo', 3); S.q.mico = 2; addXP(100); reveal(0, 18); CS.ponteX = Math.floor(ctx.pl.MICO.x) + .5; ponteDeCordas(ctx); }]]];
        if (q === 1) return [`Cipós: ${countItem('cipo')}/3. Eles ficam no chão da mata, ao norte da estrada.`, [['Tá bom', null]]];
        return ['Somos poucos no mundo, sabia? Cada pedacinho de mata que se liga ajuda a gente a voltar.', [['Até mais', null]]];
      },
      bugio: () => {
        const q = S.q.bugio;
        if (q === 0) { CS.ronco = 2; return ['UÔÔÔÔÔ! ...Ah, desculpa, é assim que o bugio fala bom dia. Olha o pasto lá embaixo: ele separa a nossa mata da mata do sul. Pegue as mudas do meu viveiro e plante nas 3 covas marcadas do pasto. Árvore plantada vira corredor!', [['Vou plantar!', () => { S.q.bugio = 1; toast('Missão: Corredor de mata<br><small>Pegue mudas no viveiro e plante nas covas (E)</small>', 3000); }], ['Agora não', null, 1]]]; }
        if (q === 1 && CS.plantadas >= 3) return ['UÔÔÔ! As três mudas plantadas! Daqui a uns anos a gente passa de galho em galho. Vi pegadas de capivara no barro da trilha, lá no sudeste.', [['Oba!', () => { S.q.bugio = 2; addXP(100); reveal(1, 18); }]]];
        if (q === 1) return [`Mudas plantadas: ${CS.plantadas}/3. O viveiro fica aqui do lado; as covas têm uma plaquinha branca.`, [['Tá bom', null]]];
        return ['Meu ronco se ouve a dois quilômetros! UÔÔÔ!', [['Até mais', null]]];
      },
      tuc: () => {
        const q = S.q.tuc;
        if (q === 0) return ['Opa! Sou o Bico. Esse bicão aqui é leve, viu? É oco por dentro. Tô com vontade de jabuticaba: elas crescem grudadas no tronco das jabuticabeiras. Me traz 3?', [['Aceitar', () => { S.q.tuc = 1; toast('Missão: Jabuticabas do tucano'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('jabuticaba') >= 3) return ['Hum! Agora a dica: o jeito seguro de cruzar a estrada é por baixo da ponte do riacho, a passagem de fauna. Vi pegadas de capivara bem na lama de lá.', [['Valeu!', () => { removeItem('jabuticaba', 3); S.q.tuc = 2; addXP(100); reveal(2, 18); }]]];
        if (q === 1) return [`Jabuticabas: ${countItem('jabuticaba')}/3. Procure as árvores de tronco pintadinho de preto.`, [['Tá bom', null]]];
        return ['Eu espalho sementes por toda a mata. Sou um jardineiro voador!', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.mico, 'Ponte dos micos', `cipós ${Math.min(3, countItem('cipo'))}/3`],
    [S.q.bugio, 'Corredor de mata', `mudas plantadas ${CS.plantadas}/3`],
    [S.q.tuc, 'Jabuticabas do tucano', `jabuticabas ${Math.min(3, countItem('jabuticaba'))}/3`],
  ],
  topText: ({ P }) => {
    const de = dEstrada(P.pos.x, P.pos.z), sob = Math.abs(P.pos.x - PONTE.x) < 4.5 && de < 3.5 && P.pos.y < ROAD;
    return sob ? '🦦 passagem de fauna: aqui é seguro' : de < 3 && P.pos.y >= ROAD ? '🚗 na estrada! atravesse rápido' : de < 8 ? '🚗 estrada perto' : '🌳 mata';
  },

  // ponte: chão para quem está em cima; quem passa por baixo, nada embaixo do deque
  platformAt(x, z, { P }) {
    if (Math.abs(x - PONTE.x) < 4.6 && dEstrada(x, z) < 3 && P.pos.y > DECK - .8) return DECK;
    return -99;
  },
  onPick(p, ctx) {
    if (p.type !== 'cova') return false;
    if (ctx.S.q.bugio !== 1) { ctx.toast('Uma cova marcada no pasto.<br><small>Fale com o bugio para saber o que plantar</small>', 2200); return true; }
    if (!ctx.countItem('muda')) { ctx.toast('Precisa de uma muda: pegue no viveiro, perto do bugio', 2200); return true; }
    ctx.removeItem('muda', 1); p.alive = false; p.m.visible = false; CS.plantadas++; plantar(ctx, p);
    ctx.toast(`Muda plantada! (${CS.plantadas}/3)`, 1800); ctx.addXP(15);
    return true;
  },

  init(ctx) {
    const { scene, rnd } = ctx; sceneRef = scene;
    CS = { plantadas: 0, ronco: 0, ponteX: 0 }; ponteCordas = null; micosPonte = []; mudasPlantadas = [];
    // deque da ponte (os carros passam por cima; a Capi pode passar por baixo, nadando no riacho)
    pontePlat = new THREE.Group();
    const [fx, fz] = estradaDir(PONTE.x), ang = Math.atan2(fx, fz);
    const deck = new THREE.Group(); deck.position.set(PONTE.x, DECK - .25, PONTE.z); deck.rotation.y = ang; pontePlat.add(deck);
    box(deck, 6, .5, 9.6, '#7a7a7a', 0, 0, 0); box(deck, .25, .52, 9.6, '#e8c23a', 0, .01, 0);
    for (const s of [-1, 1]) box(deck, .2, .6, 9.6, '#b8b8b8', s * 2.9, .55, 0); // guarda-corpo
    for (const s of [-1, 1]) for (const t of [-1, 1]) box(deck, .6, 3.4, .6, '#8a8a84', t * 2.4, -1.9, s * 4.4); // pilares nas margens
    scene.add(pontePlat);
    // cachoeira caindo do paredão norte no poço
    cachoeira = new THREE.Group();
    const lamina = new THREE.Mesh(new THREE.BoxGeometry(3, 11, .5), new THREE.MeshLambertMaterial({ color: '#cfe8f2', transparent: true, opacity: .7, emissive: '#3a5a6a' }));
    lamina.position.set(POCO.x, 9, 3.2); cachoeira.add(lamina);
    cachoeira.gotas = new THREE.InstancedMesh(new THREE.BoxGeometry(.25, .6, .25), new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: .8 }), 60);
    cachoeira.gotas.frustumCulled = false; cachoeira.add(cachoeira.gotas);
    cachoeira.d = Array.from({ length: 60 }, () => ({ x: (rnd() - .5) * 2.8, y: 3.5 + rnd() * 11, s: 6 + rnd() * 4 }));
    scene.add(cachoeira);
    // carros: duas faixas, mãos opostas
    carros = [];
    for (let i = 0; i < 6; i++) { const c = makeCarro(rnd); scene.add(c.g); carros.push({ ...c, lane: i % 2 ? 1.2 : -1.2, sentido: i % 2 ? -1 : 1, x: 4 + i * 15 + rnd() * 6, v: 8 + rnd() * 3 }); }
    ctx.mata = { carros, PONTE, CS: () => CS }; // depuração
  },
  update(ctx, dt) {
    const { P, rnd, tWorld, hurt, toast } = ctx;
    // carros
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    let perigo = 99;
    for (const c of carros) {
      c.x += c.sentido * c.v * dt;
      if (c.sentido > 0 && c.x > 93) c.x = 3 - rnd() * 20; // some no túnel do paredão e volta depois
      if (c.sentido < 0 && c.x < 3) c.x = 93 + rnd() * 20;
      c.g.visible = c.x >= 3 && c.x <= 93; if (!c.g.visible) continue;
      const [fx, fz] = estradaDir(c.x), z = estradaZ(c.x) + c.lane;
      c.g.position.set(c.x, DECK, z); c.g.rotation.y = Math.atan2(fx * c.sentido, fz * c.sentido);
      // colisão com a Capi (só na altura da pista)
      const dx = P.pos.x - c.x, dz = P.pos.z - z, along = dx * fx + dz * fz, across = -dx * fz + dz * fx;
      if (Math.abs(P.pos.y - DECK) < 1.3) {
        if (Math.abs(along) < c.L / 2 + .3 && Math.abs(across) < 1.1) {
          hurt(35); toast('Atropelada! A estrada é perigosa.<br><small>Olhe os dois lados ou use a passagem de fauna sob a ponte</small>', 2600);
          const side = across >= 0 ? 1 : -1; P.pos.x += -fz * side * 3; P.pos.z += fx * side * 3; P.vy = 5;
        } else if (along * c.sentido < 0 && Math.abs(along) < 18 && Math.abs(across) < 4) perigo = Math.min(perigo, Math.abs(along));
      }
    }
    if (perigo < 18 && dEstrada(P.pos.x, P.pos.z) < 3.2 && tWorld > warnCarro) { toast('BIIIII! Carro vindo!', 1200); warnCarro = tWorld + 3; }
    // cachoeira
    const g = cachoeira.gotas;
    cachoeira.d.forEach((d, i) => { d.y -= d.s * dt; if (d.y < 3.4) d.y = 14.5; m4.compose(v.set(POCO.x + d.x, d.y, 3.3), q, s); g.setMatrixAt(i, m4); });
    g.instanceMatrix.needsUpdate = true;
    // bugio ronca de vez em quando, se a Capi estiver por perto
    CS.ronco = Math.max(0, CS.ronco - dt);
    const bg = ctx.pl.BUGIO;
    if (Math.hypot(P.pos.x - bg.x, P.pos.z - bg.z) < 25 && tWorld > warnRonco) { CS.ronco = 2; warnRonco = tWorld + 40 + rnd() * 30; toast('UÔÔÔÔÔÔ! <small>(um bugio ronca na mata)</small>', 1600); }
    // mudas crescendo
    for (const m of mudasPlantadas) m.g.scale.setScalar(clamp(.3 + (tWorld - m.t0) / 40, .3, 1));
    // micos atravessando a ponte de cordas
    if (ponteCordas) {
      const x = CS.ponteX, z0 = estradaZ(x) - 6, z1 = estradaZ(x) + 6;
      for (const m of micosPonte) {
        const t = (tWorld * .08 + m.f) % 1, ida = t < .5, k = ida ? t * 2 : 2 - t * 2;
        m.m.g.position.set(x, ROAD + 6.05, lerp(z0, z1, k)); m.m.g.rotation.y = ida ? 0 : Math.PI;
        m.m.legs.forEach((l, i) => { l.rotation.x = Math.sin(tWorld * 14 + i * Math.PI) * .6; });
      }
    }
  },
  saveState: () => ({ plantadas: CS.plantadas, ponteX: CS.ponteX }),
  loadState(ctx, cs) {
    if (!cs) return;
    CS.plantadas = cs.plantadas || 0; CS.ponteX = cs.ponteX || 0;
    ctx.pickups.filter(p => p.type === 'cova' && !p.alive).forEach(p => { plantar(ctx, p); mudasPlantadas.at(-1).t0 = -999; });
    if (ctx.S.q.mico === 2 && CS.ponteX) ponteDeCordas(ctx);
  },
};
