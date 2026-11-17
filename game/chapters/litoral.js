// Capítulo 7 · Litoral — depois do reencontro: a Capi guia o bando até um novo lar entre a restinga e o mar.
// Mecânicas: o bando segue a Capi (F chama); maré que sobe e desce; arrebentação empurra quem nada no mar;
// banco de areia até a ilha só dá pé na maré baixa; limpar o mangue; escoltar filhotes de tartaruga até o mar.
import * as THREE from 'three';
import { box, legs4, animLegs, clamp, lerp, makeCapi } from '../engine.js';

const N = 96;
const ILHA = { x: 86, z: 48, r: 5 };
const LAGOA = { x: 24, z: 24, r: 9 };
const MANGUE = { x: 22, z: 70, r: 13 };
const BANCO = 4; // altura do topo do banco de areia
const seaX = z => 70 + Math.sin(z / 11) * 3; // linha da praia
const canalZ = x => 84 + Math.sin(x / 9) * 2.2;
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
const dIlha = (x, z) => Math.hypot(x - ILHA.x, z - ILHA.z);
const dLagoa = (x, z) => Math.hypot(x - LAGOA.x, z - LAGOA.z);
const noMangue = (x, z) => Math.hypot(x - MANGUE.x, z - MANGUE.z) < MANGUE.r;
const noMar = (x, z) => x - seaX(z) > 1.5 && dIlha(x, z) > ILHA.r + .5; // onde a arrebentação empurra
const C = {
  grama: '#7ed04a', grama2: '#a2dc5c', mata: '#3f9a3e', areia: '#f4e4aa', areiaMolhada: '#dccb92', areia2: '#d8c486', areiaFunda: '#b8a268',
  lama: '#6a5a48', lamaSeca: '#8c7858', lodo: '#7a8450', junco: '#6fb44a', pedra: '#9a9a94',
  raiz: '#6b4a34', tronco: '#6a4a30', mangue: ['#3f8f4a', '#4fa052', '#357a40'], copa: ['#3f9a3e', '#55b048', '#2f8436'],
  coqueiro: '#9a7a52', palha: '#5fb84a', pitanga: ['#4f9a3a', '#5fae44'],
};

// ---- modelos ----
function makeCaranguejo(cor = '#8a3a5a', garra = '#d8503a') {
  const g = new THREE.Group();
  box(g, .5, .22, .38, cor, 0, .3, 0); box(g, .4, .08, .3, '#5a2440', 0, .43, 0);
  const head = new THREE.Group(); head.position.set(0, .36, .16); g.add(head);
  for (const s of [-1, 1]) {
    box(head, .04, .14, .04, cor, s * .1, .14, 0); box(head, .06, .06, .06, '#111', s * .1, .24, 0);
    box(head, .12, .1, .2, garra, s * .3, -.04, .12); box(head, .1, .06, .12, '#f2e6d8', s * .3, .04, .24);
  }
  const legs = legs4(g, [[-.3, .2, .08], [.3, .2, -.08], [.3, .2, .08], [-.3, .2, -.08]], .06, .2, '#5a2440');
  return { g, head, legs, h: .9 };
}
function makeTartaruga() {
  const g = new THREE.Group();
  box(g, .9, .3, 1.1, '#4a7a5a', 0, .32, 0); box(g, .7, .16, .86, '#6a9a6a', 0, .55, 0); box(g, .4, .08, .5, '#86b47c', 0, .66, 0);
  const head = new THREE.Group(); head.position.set(0, .34, .6); g.add(head);
  box(head, .3, .24, .36, '#9ac08a', 0, 0, .14);
  for (const s of [-1, 1]) box(head, .05, .06, .05, '#111', s * .13, .05, .26);
  const legs = legs4(g, [[-.5, .2, .4], [.5, .2, -.4], [.5, .2, .4], [-.5, .2, -.4]], .24, .14, '#9ac08a');
  return { g, head, legs, h: 1.1 };
}
function makeGuara() {
  const g = new THREE.Group();
  box(g, .36, .36, .6, '#ee3528', 0, .98, 0); box(g, .3, .14, .3, '#c8241c', 0, 1.0, -.34);
  const head = new THREE.Group(); head.position.set(0, 1.1, .26); g.add(head);
  box(head, .1, .5, .1, '#ee3528', 0, .22, 0); box(head, .17, .16, .2, '#ee3528', 0, .5, .04);
  box(head, .05, .05, .3, '#3a2a2a', 0, .47, .26); box(head, .05, .05, .16, '#3a2a2a', 0, .41, .46); // bico curvo
  for (const s of [-1, 1]) box(head, .03, .03, .03, '#111', s * .08, .53, .1);
  const legs = legs4(g, [[-.09, .8, 0], [.09, .8, 0]], .05, .8, '#e88a78');
  return { g, head, legs, h: 2.0 };
}
function makeFilhote() {
  const g = new THREE.Group();
  box(g, .22, .09, .28, '#3a4a4a', 0, .07, 0, false); box(g, .1, .07, .1, '#55685f', 0, .07, .18, false);
  for (const s of [-1, 1]) box(g, .12, .03, .08, '#55685f', s * .15, .04, .08, false);
  return g;
}
function makeFragata() {
  const g = new THREE.Group();
  box(g, .2, .16, .6, '#1a1a1e', 0, 0, 0); box(g, .12, .12, .14, '#d8263a', 0, -.06, .26); box(g, .06, .05, .26, '#8a8a8a', 0, .02, .42);
  box(g, .08, .05, .3, '#1a1a1e', -.08, 0, -.42); box(g, .08, .05, .3, '#1a1a1e', .08, 0, -.42); // cauda em tesoura
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .1, .04, 0); g.add(w); box(w, .9, .04, .26, '#1a1a1e', s * .45, 0, 0); box(w, .5, .04, .16, '#2a2a30', s * 1.1, 0, -.08); return w; });
  return { g, wings };
}

// ---- estado ----
let CS, bando = [], filhotes = [], fragatas = [], siris = [], farol, pitangueiras = [], warnMar = 0, warnSiri = 0;
const perto = (p, r) => bando.filter(b => Math.hypot(b.x - p.x, b.z - p.z) < r).length;
const bancoAberto = WL => WL - BANCO < .55;

function soltarFilhotes(ctx) {
  CS.tartAtiva = true;
  filhotes.forEach((f, i) => { if (!f.done) { f.x = ctx.pl.NINHO.x; f.z = ctx.pl.NINHO.z; f.exp = 0; f.g.visible = true; } });
}
// um passo do bicho do bando em direção ao alvo; devolve 1 se andou
function andar(b, tx, tz, spd, ctx, dt) {
  const vx = tx - b.x, vz = tz - b.z, l = Math.hypot(vx, vz); if (l < .45) return 0;
  const g0 = Math.max(ctx.groundAt(b.x, b.z), b.y);
  const sobe = b.dv ? 2.05 : 1.05; // desviando de obstáculo, escala um degrau a mais
  const ok = (x, z) => { const g = ctx.groundAt(x, z); return g < 50 && g - g0 <= sobe && !(noMar(x, z) && ctx.WL - g > .55); };
  const s = Math.min(spd, l * 3) * dt, nx = b.x + vx / l * s, nz = b.z + vz / l * s; let m = 0;
  if (ok(nx, b.z)) { b.x = nx; m = 1; } if (ok(b.x, nz)) { b.z = nz; m = 1; }
  b.yaw = Math.atan2(vx, vz); return m;
}

export default {
  id: 'litoral', num: 7, nome: 'Litoral', lema: 'a maré e o novo lar',
  seed: 7117, rndSeed: 9090, saveKey: 'capi-litoral',
  sky: { day: '#8fd4f2', dusk: '#f6a878', night: '#0f1830', water: '#1f7f9a', smoke: '#cfe0e6' },
  water: { base: 4.4, amp: 1.2, period: 80, color: 0x2fb4c6 },
  fog: [50, 150],
  floorColor: '#b8a268',
  barra: { nome: 'Bando junto', cor: '#c98a4a', get: ({ P }) => perto({ x: P.pos.x, z: P.pos.z }, 14) / bando.length * 100 },
  quests: { uca: 0, tart: 0, guara: 0 },
  intro: 'O inverno no Pampa foi duro. O bando seguiu a Capi até o mar, atrás de um novo lar.<br><small>Agora o bando segue você: F chama. Fale com os bichos do litoral (E)</small>',
  respawnText: 'e acordou na sombra de uma pitangueira',
  winText: 'O bando tem um novo lar: uma lagoa abrigada entre a restinga e o mar. A jornada da Capi virou a história do bando inteiro. Mas a água do rio anda chegando turva... de onde ela vem?',

  height(x, z, { fbm }) {
    let h = 6 + fbm(x / 22, z / 22) * 3.2 + (fbm(x / 7 + 9, z / 7) - .5) * 1.2; // restinga e dunas
    // as baixadas sobem em rampa (1 bloco por vez) para o bando conseguir andar atrás da Capi
    const dl = dLagoa(x, z); h = Math.min(h, dl < LAGOA.r * .6 ? 2 : dl < LAGOA.r ? 3 : 5 + Math.max(0, dl - LAGOA.r - 2) * .7);
    const dm = Math.hypot(x - MANGUE.x, z - MANGUE.z);
    h = Math.min(h, dm < MANGUE.r ? 3 + (fbm(x / 4 + 3, z / 4) > .5 ? 1 : 0) + (dm > MANGUE.r - 2 ? 1 : 0) : 5 + (dm - MANGUE.r) * .7);
    if (x > 14) { const dc = Math.abs(z - canalZ(x)); h = Math.min(h, dc < 1.6 ? 2 : 3 + (dc - 1.6) * .8); } // canal do mangue até o mar
    const d = x - seaX(z);
    h = Math.min(h, d < -7 ? 5 + (-7 - d) * .7 : d < -3 ? 5 : d < 0 ? 4 : d < 2 ? 3 : d < 4 ? 2 : 1); // restinga → praia → mar
    if (d > 1 && Math.abs(z - ILHA.z) < 1.6 && x < ILHA.x) h = Math.max(h, BANCO - 1); // banco de areia
    const di = dIlha(x, z); if (di < ILHA.r) h = Math.max(h, di < ILHA.r - 1.5 ? 6 + (di < 2 ? 1 : 0) : 5);
    const de = dEdge(x, z); if (de < 5 && d < -9 && Math.abs(z - canalZ(x)) > 4) h = Math.max(h, 7 + (5 - de) * 1.5); // mata fecha o mapa
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    if (!top) return y < h - 2 ? C.areiaFunda : noMangue(x, z) ? C.lama : C.areia2;
    if (noMangue(x, z) && h <= 5) return h <= 3 ? C.lama : C.lamaSeca;
    if (dIlha(x, z) < ILHA.r) return h >= 6 ? C.grama : C.areia;
    if (dLagoa(x, z) < LAGOA.r + 2) return h <= 3 ? C.lodo : C.junco;
    if (h <= 3) return C.areiaMolhada;
    if (x - seaX(z) > -7) return C.areia;
    if (dEdge(x, z) < 5) return C.mata;
    return fbm(x / 6 + 2, z / 6) > .5 ? C.grama : fbm(x / 3, z / 3 + 7) > .62 ? C.areia : C.grama2;
  },
  tuftColor: (rnd, x, z) => noMangue(x, z) ? '#4f8a4a' : x - seaX(z) > -7 ? '#cfd88a' : rnd() < .08 ? (rnd() < .5 ? '#f2a0c8' : '#fff2a0') : rnd() < .5 ? '#8fd456' : '#a8e060',

  places({ findLand }) {
    const SPAWN = findLand(52, 60, 6, 9);
    return {
      SPAWN,
      UCA: findLand(MANGUE.x + MANGUE.r + 1, MANGUE.z - 3, 5, 8),
      TART: findLand(seaX(30) - 5, 30, 5, 5),
      NINHO: findLand(seaX(40) - 6, 40, 5, 5),
      GUARA: findLand(ILHA.x - 1, ILHA.z + 2, 6, 7),
      LAR: findLand(LAGOA.x + LAGOA.r + 2, LAGOA.z + 2, 5, 8),
      PISTAS: [findLand(MANGUE.x + 2, MANGUE.z - MANGUE.r + 1, 5, 6), findLand(LAGOA.x, LAGOA.z - LAGOA.r - 2, 5, 8), findLand(ILHA.x + 1, ILHA.z - 2, 6, 7)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, push, reserved, inMap } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const all = [], longe = (x, z, d = 3) => !all.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d);
    const mark = (x, z, top) => { SOLID[x][z] = top + 1; TREE[x][z] = true; all.push({ x, z }); };
    // mangue: raízes-escora em volta, tronco começa no ar
    for (let i = 0, k = 0; i < 900 && k < 26; i++) {
      const x = Math.round(MANGUE.x + (rnd() - .5) * 2 * MANGUE.r), z = Math.round(MANGUE.z + (rnd() - .5) * 2 * MANGUE.r);
      if (!inMap(x, z) || !noMangue(x, z) || H[x][z] < 3 || H[x][z] > 5 || !longe(x, z, 4) || !free(x, z, 3) || Math.abs(z - canalZ(x)) < 3) continue;
      const h = H[x][z];
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rx = x + dx, rz = z + dz; if (!inMap(rx, rz)) continue; for (let y = H[rx][rz] + 1; y <= h + 1; y++) push(rx, y, rz, C.raiz); SOLID[rx][rz] = Math.max(SOLID[rx][rz], h + 2); }
      for (let y = h + 2; y <= h + 4; y++) push(x, y, z, C.raiz);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 1; dy++) if (dx * dx + dz * dz + dy * dy * 3 <= 5.5 && rnd() > .1) push(x + dx, h + 5 + dy, z + dz, C.mangue[Math.floor(rnd() * 3)]);
      mark(x, z, h + 4); k++;
    }
    // coqueiros atrás da praia e na ilha
    const coqueiro = (x, z) => {
      const h = H[x][z], th = 5 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + th; y++) push(x + (y > h + th - 2 ? 1 : 0), y, z, C.coqueiro);
      const cx = x + 1, ty = h + th + 1; push(cx, ty, z, C.palha);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { push(cx + dx, ty, z + dz, C.palha); if (!(dx && dz)) { push(cx + dx * 2, ty - 1, z + dz * 2, C.palha); push(cx + dx * 3, ty - 2, z + dz * 3, C.palha); } }
      push(cx, ty - 1, z + 1, '#6a4a2a'); push(cx - 1, ty - 1, z, '#6a4a2a'); // cocos
      mark(x, z, h + th - 2);
    };
    for (let z = 5; z < 92; z += 5 + Math.floor(rnd() * 4)) {
      const x = Math.round(seaX(z) - 5 - rnd() * 3);
      if (inMap(x, z) && H[x][z] >= 5 && longe(x, z) && free(x, z, 3) && Math.abs(z - canalZ(x)) > 4) coqueiro(x, z);
    }
    for (const [dx, dz] of [[2, 3], [-2, -3]]) { const x = ILHA.x + dx, z = ILHA.z + dz; if (free(x, z, 2)) coqueiro(x, z); }
    // pitangueiras baixas na restinga
    pitangueiras = [];
    for (let i = 0; i < 2500 && pitangueiras.length < 14; i++) {
      const x = 8 + Math.floor(rnd() * 56), z = 8 + Math.floor(rnd() * 80);
      if (H[x][z] < 6 || H[x][z] > 9 || x - seaX(z) > -10 || dLagoa(x, z) < LAGOA.r + 4 || noMangue(x, z) || !longe(x, z, 5) || !free(x, z, 3)) continue;
      const h = H[x][z]; push(x, h + 1, z, C.tronco);
      for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) if (rnd() > .12) push(x + dx, h + 2, z + dz, rnd() < .05 ? '#e0283a' : C.pitanga[Math.floor(rnd() * 2)]);
      push(x, h + 3, z, C.pitanga[0]); mark(x, z, h + 2); pitangueiras.push({ x, z });
    }
    // mata da borda
    for (let i = 0, k = 0; i < 2500 && k < 46; i++) {
      const x = 1 + Math.floor(rnd() * 94), z = 1 + Math.floor(rnd() * 94);
      if (dEdge(x, z) > 5 || x - seaX(z) > -10 || H[x][z] < 7 || !longe(x, z)) continue;
      const h = H[x][z], th = 3 + Math.floor(rnd() * 2);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.tronco);
      for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy <= 2; dy++) if (dx * dx + dz * dz + dy * dy * 1.6 <= 5.2 && rnd() > .1) push(x + dx, h + th + dy, z + dz, C.copa[Math.floor(rnd() * 3)]);
      mark(x, z, h + th); k++;
    }
    // pedras na praia e na ilha
    for (let i = 0, k = 0; i < 600 && k < 12; i++) {
      const z = 4 + Math.floor(rnd() * 88), x = Math.round(seaX(z) - 1 - rnd() * 3);
      if (!inMap(x, z) || TREE[x][z] || !free(x, z, 3) || Math.abs(z - ILHA.z) < 4 || Math.abs(z - canalZ(x)) < 3) continue;
      push(x, H[x][z] + 1, z, C.pedra); if (rnd() < .4) push(x, H[x][z] + 2, z, C.pedra); SOLID[x][z] = H[x][z] + 2 + 1; TREE[x][z] = true; k++;
    }
  },

  items: {
    capim: { n: 'Capim', e: '🌾', use: c => c.eat(18, 2) },
    pitanga: { n: 'Pitanga', e: '🍒', use: c => c.eat(12, 8) },
    lixo: { n: 'Lixo', e: '🧴', verbo: 'recolher o lixo' },
  },
  itemMesh(type, g) {
    if (type === 'capim') for (let i = 0; i < 4; i++) { const b = box(g, .08, .55, .08, '#a6e35a', (i - 1.5) * .1, .27, (i % 2) * .1); b.rotation.z = (i - 1.5) * .25; }
    if (type === 'pitanga') for (let i = 0; i < 4; i++) box(g, .12, .12, .12, i % 2 ? '#e0283a' : '#f2642a', (i % 2 - .5) * .16, .07 + (i > 1 ? .1 : 0), (i > 1 ? .08 : -.06));
    if (type === 'lixo') { const b = box(g, .16, .36, .16, '#e8f4f8', 0, .2, 0); b.rotation.z = .5; box(g, .1, .08, .1, '#e0283a', -.14, .36, 0); box(g, .3, .04, .24, '#f2c84a', .16, .04, .1); }
  },
  spawnItems({ rnd, H, okCell, spawnPickup, TREE }) {
    for (let i = 0, c = 0; i < 4000 && c < 20; i++) { const x = 6 + Math.floor(rnd() * 58), z = 6 + Math.floor(rnd() * 84); if (okCell(x, z, 6, 10) && x - seaX(z) < -8) { spawnPickup('capim', x + .5, H[x][z] + 1, z + .5); c++; } }
    for (let i = 0, c = 0; i < 800 && c < 12 && pitangueiras.length; i++) { const t = pitangueiras[Math.floor(rnd() * pitangueiras.length)], x = t.x + Math.floor(rnd() * 5) - 2, z = t.z + Math.floor(rnd() * 5) - 2; if (okCell(x, z, 5, 10)) { spawnPickup('pitanga', x + .5, H[x][z] + 1, z + .5); c++; } }
    const usados = [];
    for (let i = 0, c = 0; i < 3000 && c < 6; i++) {
      const x = Math.round(MANGUE.x + (rnd() - .5) * 2 * (MANGUE.r - 2)), z = Math.round(MANGUE.z + (rnd() - .5) * 2 * (MANGUE.r - 2));
      if (!noMangue(x, z) || TREE[x][z] || H[x][z] > 4 || usados.some(u => Math.hypot(u.x - x, u.z - z) < 5)) continue;
      spawnPickup('lixo', x + .5, H[x][z] + 1, z + .5, { quest: true, float: true }); usados.push({ x, z }); c++;
    }
  },
  pistas: {
    titulo: 'Sinais de um bom lar', rotulo: 'Sinal', verbo: 'farejar o sinal',
    desc: ['raízes do mangue que dão abrigo', 'capim macio na beira da lagoa', 'do alto da ilha: a lagoa brilha no noroeste'], pos: c => c.pl.PISTAS,
  },

  npcs: ({ pl }) => [
    { id: 'uca', name: 'Seu Uçá, o caranguejo', model: (m => (m.g.scale.setScalar(1.8), m))(makeCaranguejo()), pos: pl.UCA, yaw: Math.PI / 2, ready: c => c.countItem('lixo') >= 4,
      update: (m, c) => { m.head.position.y = .36 + Math.max(0, Math.sin(c.tWorld * 3)) * .05; } },
    { id: 'tart', name: 'Dona Tartaruga', model: makeTartaruga(), pos: pl.TART, yaw: Math.PI / 2, ready: () => CS.tartFeita },
    { id: 'guara', name: 'Dona Guará', model: makeGuara(), pos: pl.GUARA, yaw: -Math.PI / 2, ready: c => perto(c.pl.GUARA, 9) >= 4 },
  ],

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal, pl } = ctx;
    return {
      uca: () => {
        const q = S.q.uca;
        if (q === 0) return ['Tec-tec! Sou o Seu Uçá, caranguejo deste mangue. Procurando um lar? O mangue é berçário de meio mundo... mas a maré trouxe lixo. Recolha 4 lixos presos entre as raízes e eu conto onde o mangue dá abrigo.', [['Vou limpar', () => { S.q.uca = 1; toast('Missão: Mangue limpo'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('lixo') >= 4) return ['Agora sim, dá para respirar! Um bom lar precisa de abrigo: olhe as raízes na beira norte do mangue. Ali nenhum predador alcança.', [['Valeu!', () => { removeItem('lixo', 4); S.q.uca = 2; addXP(110); reveal(0, 18); }]]];
        if (q === 1) return [`Lixo recolhido: ${countItem('lixo')}/4. Fica boiando entre as raízes: sobe e desce com a maré.`, [['Tá bom', null]]];
        return ['No mangue, a raiz respira fora da lama. E caranguejo anda de lado porque quer!', [['Até mais', null]]];
      },
      tart: () => {
        const q = S.q.tart;
        if (q === 0) return ['Devagar se vai ao longe... Sou a Dona Tartaruga. Meus filhotes vão nascer agora, e as fragatas estão de olho. Fique pertinho deles até chegarem ao mar: com você por perto, as aves não descem.', [['Eu protejo', () => { S.q.tart = 1; soltarFilhotes(ctx); toast('Proteja os filhotes até o mar!<br><small>O ninho fica na areia, ao sul. Não deixe nenhum sozinho</small>', 3600); }], ['Agora não', null, 1]]];
        if (q === 1 && CS.tartFeita) return ['Todos no mar! Obrigada, capivara. Do mar a gente vê longe: atrás das dunas do norte tem uma lagoa de água doce, com capim macio na beira.', [['Obrigada!', () => { S.q.tart = 2; addXP(110); reveal(1, 18); }]]];
        if (q === 1) return [`Filhotes no mar: ${CS.noMar}/5. Não deixe nenhum sozinho: a fragata assusta e ele volta para o ninho.`, [['Tá bom', null]]];
        return ['Daqui a muitos anos, minhas filhas voltam para esta mesma praia. Tartaruga não esquece onde nasceu.', [['Até mais', null]]];
      },
      guara: () => {
        const q = S.q.guara, n = perto(pl.GUARA, 9);
        if (q !== 2 && n >= 4) return ['Vieram juntos! Olhem daqui do alto: a noroeste, atrás das dunas, uma lagoa brilha. Abrigada do vento e longe da arrebentação.', [['Que vista!', () => { S.q.guara = 2; addXP(110); reveal(2, 18); }]]];
        if (q === 0) return ['Uma capivara na minha ilha! Sou a Dona Guará, vermelha de tanto comer caranguejo. Daqui se vê o litoral inteiro. Mas lar é para o bando todo: traga pelo menos 4 dos seus pelo banco de areia. Só dá pé na maré baixa!', [['Vou buscar', () => { S.q.guara = 1; toast('Missão: O bando na ilha<br><small>F chama o bando · atravesse na maré baixa</small>', 3400); }], ['Agora não', null, 1]]];
        if (q === 1) return [`Bando na ilha: ${n}/4. Espere a maré baixar e chame com F.`, [['Tá bom', null]]];
        return ['Guará nasce cinzento e vai ficando vermelho. Cada um tem o seu tempo.', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem, pl }) => [
    [S.q.uca, 'Mangue limpo', `lixo ${Math.min(4, countItem('lixo'))}/4`],
    [S.q.tart, 'Filhotes ao mar', CS.tartFeita ? 'fale com a tartaruga' : `no mar ${CS.noMar}/5`],
    [S.q.guara, 'O bando na ilha', `na ilha ${Math.min(4, perto(pl.GUARA, 9))}/4 · maré baixa`],
    [CS.lar ? (CS.fim ? 2 : 1) : 0, 'Levar o bando ao novo lar', `na lagoa ${perto(pl.LAR, 10)}/${bando.length} (noroeste)`],
  ],
  topText({ tWorld, WL }) {
    const a = tWorld * Math.PI * 2 / 80, s = Math.sin(a);
    return `${s > .6 ? '🌊 maré alta' : s < -.6 ? '🏖 maré baixa' : Math.cos(a) > 0 ? '🌊 maré enchendo' : '🌊 maré vazando'} · banco de areia ${bancoAberto(WL) ? 'aberto' : 'coberto'}`;
  },
  speedMul: ({ P, WL, groundAt }) => noMar(P.pos.x, P.pos.z) && WL - groundAt(P.pos.x, P.pos.z) > .55 ? .45 : 1,

  onChamado(ctx) {
    if (CS.chamaCd > 0) { ctx.toast(`Chamado recarregando: ${Math.ceil(CS.chamaCd)}s`, 1200); return true; }
    CS.chamaT = 12; CS.chamaCd = 8; ctx.toast('Iiih-iih! O bando vem correndo', 1800); return true;
  },
  onPistasCompletas(ctx) {
    CS.lar = true; farol.visible = true;
    ctx.toast('Os três sinais apontam para a lagoa!<br><small>Leve o bando até a margem da lagoa, no noroeste</small>', 4500);
    return true;
  },

  init(ctx) {
    const { scene, rnd, pl, H } = ctx;
    CS = { chamaT: 0, chamaCd: 0, tartAtiva: false, tartFeita: false, noMar: 0, lar: false, fim: false };
    // o bando: segue a Capi em fila dupla
    bando = [];
    for (let i = 0; i < 6; i++) {
      const b = makeCapi(), s = i < 2 ? .8 : i === 5 ? 1.5 : 1.2 + rnd() * .2; b.g.scale.setScalar(s);
      const a = i / 6 * Math.PI * 2;
      Object.assign(b, { x: pl.SPAWN.x + Math.cos(a) * 2.2, z: pl.SPAWN.z + Math.sin(a) * 2.2, y: pl.SPAWN.y, yaw: a, ph: rnd() * 6, preso: 0, dv: null, row: 1 + (i >> 1), side: (i & 1 ? 1 : -1) * (.75 + rnd() * .3) });
      scene.add(b.g); bando.push(b);
    }
    // filhotes de tartaruga: cada um sai num rumo
    filhotes = [];
    for (let i = 0; i < 5; i++) { const g = makeFilhote(); g.visible = false; scene.add(g); filhotes.push({ g, x: pl.NINHO.x, z: pl.NINHO.z, ang: (i - 2) * .38, v: .9 + rnd() * .6, exp: 0, done: false }); }
    { const ninho = new THREE.Group(); for (let k = 0; k < 5; k++) box(ninho, .16, .12, .16, '#f4f1ea', Math.cos(k * 1.26) * .22, .05, Math.sin(k * 1.26) * .22, false); box(ninho, .9, .04, .9, '#d8c486', 0, .01, 0, false); ninho.position.set(pl.NINHO.x, pl.NINHO.y, pl.NINHO.z); scene.add(ninho); }
    fragatas = [0, 1].map(i => { const f = makeFragata(); scene.add(f.g); return { ...f, a: i * Math.PI, dive: null }; });
    // siris no mangue: beliscam quem pisa perto
    siris = [];
    for (let t = 0; siris.length < 7 && t < 2000; t++) {
      const x = MANGUE.x + (rnd() - .5) * 2 * (MANGUE.r - 2), z = MANGUE.z + (rnd() - .5) * 2 * (MANGUE.r - 2);
      if (!noMangue(x, z) || !ctx.okCell(Math.floor(x), Math.floor(z), 3, 5) || Math.hypot(x - pl.UCA.x, z - pl.UCA.z) < 6) continue;
      const m = makeCaranguejo('#3f6a8a', '#e8a03a'); scene.add(m.g); siris.push({ m, x, z, tx: x, tz: z, t: 0, cd: 0 });
    }
    // facho sobre o novo lar
    farol = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: .28, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    farol.position.set(pl.LAR.x, pl.LAR.y + 30, pl.LAR.z); farol.visible = false; scene.add(farol);
    // estacas marcando o banco de areia
    for (const dz of [-2.2, 2.2]) for (let x = Math.round(seaX(ILHA.z)) + 2; x < ILHA.x - ILHA.r; x += 4) { const p = new THREE.Group(); box(p, .14, 2.6, .14, '#7a5a3a', 0, 1.3, 0); box(p, .2, .2, .2, '#f2e04a', 0, 2.7, 0); p.position.set(x + .5, H[x][ILHA.z] + 1 - .3, ILHA.z + .5 + dz); scene.add(p); }
    ctx.litoral = { bando, filhotes, siris, CS: () => CS, perto }; // depuração
  },

  update(ctx, dt) {
    const { P, S, rnd, tWorld, WL, hurt, toast, groundAt, canStand, pl } = ctx;
    CS.chamaT = Math.max(0, CS.chamaT - dt); CS.chamaCd = Math.max(0, CS.chamaCd - dt);
    // arrebentação: empurra de volta para a praia quem está em água funda no mar
    if (noMar(P.pos.x, P.pos.z) && WL - groundAt(P.pos.x, P.pos.z) > .55 && P.pos.y < WL + 1.3) {
      const nx = P.pos.x - 3.8 * dt; if (canStand(nx, P.pos.z)) P.pos.x = nx;
      if (tWorld > warnMar) { toast('A arrebentação empurra de volta!<br><small>Para a ilha: banco de areia, na maré baixa</small>', 2600); warnMar = tWorld + 9; }
    }
    // o bando
    const back = [-Math.sin(P.yaw), -Math.cos(P.yaw)], right = [Math.cos(P.yaw), -Math.sin(P.yaw)];
    const capiMar = P.pos.x - seaX(P.pos.z) > 2; // Capi no banco de areia ou na ilha
    for (const b of bando) {
      const dP = Math.hypot(P.pos.x - b.x, P.pos.z - b.z), segue = dP < 16 || CS.chamaT > 0;
      let mov = 0;
      if (b.dv) { // desvio de obstáculo
        b.dv.t -= dt; mov = andar(b, b.x + Math.sin(b.dv.a) * 3, b.z + Math.cos(b.dv.a) * 3, 4, ctx, dt); if (b.dv.t <= 0 || !mov) b.dv = null;
      } else if (segue) {
        let tx = P.pos.x + back[0] * b.row * 1.3 + right[0] * b.side, tz = P.pos.z + back[1] * b.row * 1.3 + right[1] * b.side;
        // entre a praia e a ilha só existe o banco de areia: quem está do outro lado vai primeiro até ele
        const bMar = b.x - seaX(b.z) > 2, zb = ILHA.z + .5 + clamp(b.side, -.9, .9);
        if (capiMar !== bMar) { tx = bMar ? seaX(ILHA.z) : seaX(ILHA.z) + 3; tz = zb; }
        else if (bMar && dIlha(b.x, b.z) > ILHA.r) tz = zb;
        const l = Math.hypot(tx - b.x, tz - b.z);
        if (l > .7) {
          mov = andar(b, tx, tz, l > 5 || P.correndo ? 6.6 : 4, ctx, dt);
          if (!mov && l > 2) { b.preso += dt; if (b.preso > .8) { b.preso = 0; b.dv = { a: b.yaw + (rnd() < .5 ? 1 : -1) * (1.1 + rnd() * .6), t: 1 + rnd() }; } } else b.preso = 0;
        } else if (dP < 4) b.yaw = lerp(b.yaw, P.yaw, dt * 2);
      }
      const g = groundAt(b.x, b.z), fundo = WL - g > .55;
      if (fundo && noMar(b.x, b.z) && groundAt(b.x - .4, b.z) < 50) b.x -= 2.6 * dt; // a maré subiu no meio da travessia
      b.y = lerp(b.y, fundo ? WL - .55 : g, Math.min(1, dt * 10));
      b.ph += dt * (mov ? 12 : fundo ? 4 : 0);
      b.g.position.set(b.x, b.y, b.z); b.g.rotation.y = b.yaw;
      animLegs(b.legs, b.ph, mov ? 1 : fundo ? .5 : 0);
      b.head.rotation.x = mov || fundo ? 0 : segue && dP < 6 ? -.1 : .35 + Math.sin(tWorld * 1.5 + b.side * 9) * .1; // parado e longe: pasta
    }
    // filhotes de tartaruga
    if (CS.tartAtiva && !CS.tartFeita) {
      for (const f of filhotes) {
        if (f.done) continue;
        const d = Math.hypot(P.pos.x - f.x, P.pos.z - f.z), guard = d < 3.6;
        if (guard) { f.x += Math.cos(f.ang) * f.v * dt; f.z += Math.sin(f.ang) * f.v * dt; f.exp = 0; }
        else if (Math.hypot(f.x - pl.NINHO.x, f.z - pl.NINHO.z) > 1) f.exp += dt;
        const g = groundAt(f.x, f.z);
        f.g.position.set(f.x, g, f.z); f.g.rotation.y = Math.PI / 2 - f.ang + (guard ? Math.sin(tWorld * 14 + f.ang * 9) * .3 : 0);
        if (g < WL - .05 || f.x - seaX(f.z) > 1) { f.done = true; f.g.visible = false; CS.noMar++; toast(`Filhote no mar! ${CS.noMar}/5`, 1400); if (CS.noMar >= 5) { CS.tartFeita = true; toast('Todos os filhotes chegaram ao mar!<br><small>Fale com a Dona Tartaruga</small>', 3200); } }
        else if (f.exp > 3) { // fragata desce: o filhote volta para o ninho
          const fr = fragatas.find(x => !x.dive); if (fr) fr.dive = { t: 0, x: f.x, z: f.z };
          f.exp = 0; f.x = pl.NINHO.x; f.z = pl.NINHO.z; toast('Uma fragata desceu! O filhote voltou para o ninho', 2000);
        }
      }
    }
    for (const fr of fragatas) {
      fr.a += dt * .5;
      const cx = pl.NINHO.x + 3 + Math.cos(fr.a) * 9, cz = pl.NINHO.z + Math.sin(fr.a) * 12, cy = pl.NINHO.y + 9;
      if (fr.dive) { fr.dive.t += dt * 1.1; const k = Math.sin(Math.min(1, fr.dive.t) * Math.PI); fr.g.position.set(lerp(cx, fr.dive.x, k), lerp(cy, groundAt(fr.dive.x, fr.dive.z) + .6, k), lerp(cz, fr.dive.z, k)); if (fr.dive.t >= 1) fr.dive = null; }
      else fr.g.position.set(cx, cy + Math.sin(fr.a * 3) * .6, cz);
      fr.g.rotation.y = Math.atan2(-Math.sin(fr.a) * 9, Math.cos(fr.a) * 12);
      fr.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(tWorld * 3 + fr.a) * .25; });
    }
    // siris
    for (const s of siris) {
      s.t -= dt; s.cd -= dt;
      if (s.t <= 0) { s.t = 2 + rnd() * 4; s.tx = s.x + (rnd() - .5) * 6; s.tz = s.z + (rnd() - .5) * 6; }
      const vx = s.tx - s.x, vz = s.tz - s.z, l = Math.hypot(vx, vz); let mov = 0;
      if (l > .2) { const nx = s.x + vx / l * 1.2 * dt, nz = s.z + vz / l * 1.2 * dt, g = groundAt(nx, nz); if (noMangue(nx, nz) && g < 8 && Math.abs(g - groundAt(s.x, s.z)) <= 1) { s.x = nx; s.z = nz; mov = 1; s.m.g.rotation.y = Math.atan2(vx, vz) + Math.PI / 2; } else s.t = 0; }
      const g = groundAt(s.x, s.z); s.m.g.position.set(s.x, g, s.z); s.m.g.visible = WL - g < .4; // some debaixo d'água na maré alta
      animLegs(s.m.legs, tWorld * 14, mov);
      const d = Math.hypot(P.pos.x - s.x, P.pos.z - s.z);
      if (s.m.g.visible && d < 1.0 && Math.abs(P.pos.y - g) < 1 && s.cd <= 0) { s.cd = 1.6; hurt(4); if (tWorld > warnSiri) { toast('Ai! Um siri beliscou<br><small>Desvie deles na lama do mangue</small>', 1800); warnSiri = tWorld + 8; } }
    }
    // chegada ao novo lar
    if (CS.lar && !CS.fim) {
      farol.material.opacity = .22 + Math.sin(tWorld * 3) * .08;
      const n = perto(pl.LAR, 10);
      if (Math.hypot(P.pos.x - pl.LAR.x, P.pos.z - pl.LAR.z) < 5) {
        if (n >= 5) { CS.fim = true; farol.visible = false; toast('O bando chegou. Este é o novo lar.', 3200); setTimeout(() => ctx.win(), 2800); }
        else if (tWorld > (CS.avisoLar || 0)) { toast(`Falta o bando: ${n}/${bando.length} na lagoa<br><small>F chama quem ficou para trás</small>`, 2600); CS.avisoLar = tWorld + 8; }
      }
    }
  },
  onRespawn() { CS.chamaT = 12; },
  saveState: () => ({ tartAtiva: CS.tartAtiva, tartFeita: CS.tartFeita, feitos: filhotes.map(f => f.done), fim: CS.fim, bando: bando.map(b => [b.x, b.z]) }),
  loadState(ctx, cs) {
    if (!cs) return;
    CS.tartFeita = !!cs.tartFeita; CS.fim = !!cs.fim;
    cs.feitos?.forEach((d, i) => { if (filhotes[i]) filhotes[i].done = d; }); CS.noMar = filhotes.filter(f => f.done).length;
    if (cs.tartAtiva && !CS.tartFeita) soltarFilhotes(ctx);
    cs.bando?.forEach(([x, z], i) => { const b = bando[i]; if (b) { b.x = x; b.z = z; b.y = ctx.groundAt(x, z); } });
    if (ctx.S.pistas.every(Boolean) && !CS.fim) { CS.lar = true; farol.visible = true; }
  },
};
