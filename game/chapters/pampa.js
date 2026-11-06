// Capítulo 6 · Pampa — o final: campos abertos, coxilhas, banhados, capões de mato e o reencontro com o bando.
// Mecânicas: calor do corpo (cai à noite, no vento e molhada; volta ao sol e no abrigo dos capões);
// geada pinta o campo de branco à noite; minuano empurra; quero-queros defendem os ninhos;
// corrida contra a ema; vigia noturna no alto da coxilha; o bando aparece no banhado grande.
import * as THREE from 'three';
import { box, legs4, animLegs, clamp, lerp, makeCapi } from '../engine.js';

const N = 96;
const COXILHA = { x: 28, z: 30, r: 15 };
const BANHADO = { x: 70, z: 70, r: 9 };
const UMBU = { x: 80, z: 20 };
const CAPOES = [{ x: 14, z: 62, r: 5 }, { x: 46, z: 46, r: 4 }, { x: 84, z: 46, r: 4 }, { x: 52, z: 14, r: 4 }, { x: 30, z: 86, r: 4 }];
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
const dBanhado = (x, z) => Math.hypot(x - BANHADO.x, z - BANHADO.z);
const noCapao = (x, z, m = 0) => CAPOES.some(c => Math.hypot(x - c.x, z - c.z) < c.r + m);
const C = { campo: '#8fbf4a', campo2: '#a8c85a', geada: '#dbe8e4', terra: '#6b4a2e', funda: '#4f3622', junco: '#6f9a4a', lama: '#5e4e36', pedra: '#8a8a84', tronco: '#5a4030', copa: ['#2f6b2e', '#3a7a32', '#2a5f2a'], umbu: '#3f7a32', butia: '#6b8a5a' };

// ---- modelos ----
function makeEma() {
  const g = new THREE.Group();
  box(g, .6, .55, .8, '#8a8478', 0, 1.15, 0); box(g, .64, .3, .6, '#6b665c', 0, 1.25, -.15); // plumagem
  const head = new THREE.Group(); head.position.set(0, 1.4, .35); g.add(head);
  box(head, .14, .7, .14, '#a8a298', 0, .3, 0); box(head, .18, .16, .24, '#a8a298', 0, .7, .06); box(head, .08, .06, .16, '#d8c8a0', 0, .68, .24);
  box(head, .15, .12, .15, '#2a2a2a', 0, .48, 0); // colar escuro
  for (const s of [-1, 1]) box(head, .03, .03, .03, '#111', s * .08, .74, .12);
  const legs = legs4(g, [[-.14, .9, 0], [.14, .9, 0]], .08, .9, '#a89a7a');
  return { g, head, legs, h: 2.3 };
}
function makeGraxaim() {
  const g = new THREE.Group();
  box(g, .34, .34, .8, '#8a8a80', 0, .55, 0); box(g, .36, .14, .7, '#b8a07a', 0, .4, 0);
  const head = new THREE.Group(); head.position.set(0, .7, .45); g.add(head);
  box(head, .3, .26, .28, '#8a8a80', 0, 0, .05); box(head, .14, .12, .24, '#b8a07a', 0, -.05, .26); box(head, .05, .05, .04, '#111', 0, -.02, .39);
  for (const s of [-1, 1]) { box(head, .08, .16, .05, '#7a7a70', s * .1, .2, -.02); box(head, .03, .03, .03, '#e8c23a', s * .08, .05, .19); }
  const tail = new THREE.Group(); tail.position.set(0, .55, -.4); g.add(tail);
  box(tail, .16, .16, .55, '#8a8a80', 0, -.08, -.28); box(tail, .16, .16, .12, '#2a2a2a', 0, -.08, -.6);
  const legs = legs4(g, [[-.12, .38, .28], [.12, .38, -.28], [.12, .38, .28], [-.12, .38, -.28]], .08, .38, '#6b6b62');
  return { g, head, legs, tail, h: 1.3 };
}
function makeQueroQuero() {
  const g = new THREE.Group();
  box(g, .22, .2, .34, '#8a8f8a', 0, .4, 0); box(g, .22, .14, .1, '#1a1a1a', 0, .42, .15); box(g, .24, .08, .3, '#f4f1ea', 0, .3, 0);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .12, .45, 0); g.add(w); box(w, .3, .04, .26, '#5a6a5a', s * .15, 0, 0); return w; });
  const head = new THREE.Group(); head.position.set(0, .56, .12); g.add(head);
  box(head, .14, .14, .14, '#9a9f9a', 0, 0, 0); box(head, .04, .04, .1, '#d8263a', 0, -.02, .1); box(head, .03, .12, .03, '#1a1a1a', 0, .12, -.04); // topete
  for (const s of [-1, 1]) box(head, .03, .03, .03, '#d8263a', s * .07, .02, .04);
  const legs = legs4(g, [[-.04, .2, 0], [.04, .2, 0]], .03, .2, '#d88a8a');
  return { g, head, legs, wings, h: 1.0 };
}
function makeVaca(rnd) {
  const g = new THREE.Group(), malhada = rnd() < .5, cor = malhada ? '#f4f1ea' : '#7a4a2a';
  box(g, .9, .8, 1.7, cor, 0, 1.0, 0);
  if (malhada) for (let i = 0; i < 4; i++) box(g, .92, .4, .4, '#1a1a1a', 0, .95 + (i % 2) * .2, -.6 + i * .4, false);
  const head = new THREE.Group(); head.position.set(0, 1.2, .9); g.add(head);
  box(head, .5, .5, .5, cor, 0, 0, .1); box(head, .4, .26, .2, '#d8a0a0', 0, -.12, .38);
  for (const s of [-1, 1]) box(head, .3, .06, .06, '#e8e2d0', s * .3, .26, 0);
  const legs = legs4(g, [[-.3, .6, .6], [.3, .6, -.6], [.3, .6, .6], [-.3, .6, -.6]], .18, .6, cor);
  return { g, head, legs };
}

// ---- estado ----
const CS_butias = [];
let emaModel, CS, ninhos = [], vacas = [], bando = [], frost = { alvo: false, idx: 0, ativo: false }, warnQQ = 0, warnFrio = 0, abrigo = false;
const noite = dayT => dayT > .55 && dayT < .95;

export default {
  id: 'pampa', num: 6, nome: 'Pampa', lema: 'o reencontro',
  seed: 6060, rndSeed: 4040, saveKey: 'capi-pampa',
  sky: { day: '#9fcbeb', dusk: '#f2a070', night: '#0f1628', water: '#2f5a6a', smoke: '#b8c8d8' },
  water: { base: 4.2, amp: .1, period: 90, color: 0x4a8aa8 },
  fog: [45, 140],
  floorColor: '#4f3622',
  barra: { nome: 'Calor', cor: '#f2a03a', get: ({ S }) => S.calor ?? 100 },
  quests: { ema: 0, grax: 0, quero: 0 },
  intro: 'O Pampa: campo aberto até onde a vista alcança. O ar está frio...<br><small>À noite cai geada: fique perto dos capões de mato para se aquecer. Fale com a ema (E)</small>',
  respawnText: 'e acordou aquecida num capão de mato',
  winText: 'Capi reencontrou o seu bando no banhado grande. Do Pantanal ao Pampa, um Brasil inteiro atravessado.',

  height(x, z, { fbm }) {
    let h = 5 + fbm(x / 30, z / 30) * 4.5 + (fbm(x / 9 + 13, z / 9) - .5) * .8;
    const dc = Math.hypot(x - COXILHA.x, z - COXILHA.z); if (dc < COXILHA.r) h += 6 * (1 - dc / COXILHA.r) ** 1.2; // coxilha alta
    const db = dBanhado(x, z); if (db < BANHADO.r + 3) h = Math.min(h, db < BANHADO.r * .5 ? 1 : db < BANHADO.r ? 2 + (db > BANHADO.r * .8 ? 1 : 0) : 4);
    for (const [lx, lz, r] of [[18, 40, 4], [60, 30, 3.5], [40, 70, 3.5]]) { const d = Math.hypot(x - lx, z - lz); if (d < r) h = Math.min(h, d < r * .6 ? 2 : 3); } // lagoinhas
    const de = dEdge(x, z); if (de < 6) h = Math.max(h, 6 + (6 - de) * 1.6); // coxilhas do horizonte fecham o mapa
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    if (top) {
      if (h <= 2) return C.lama;
      if (h === 3 || (h === 4 && dBanhado(x, z) < BANHADO.r + 3)) return C.junco;
      if (dEdge(x, z) < 4 && fbm(x / 3, z / 3) > .6) return C.pedra;
      return fbm(x / 8 + 4, z / 8) > .55 ? C.campo2 : C.campo;
    }
    return y < h - 3 ? C.funda : C.terra;
  },
  tuftColor: (rnd, x, z) => dBanhado(x, z) < BANHADO.r + 4 ? '#5f8a3a' : rnd() < .07 ? (rnd() < .6 ? '#f2e04a' : '#f4f1ea') : rnd() < .5 ? '#a8cc5a' : '#9abf4a',

  places({ findLand, H }) {
    const SPAWN = findLand(46, 82, 5, 9);
    let top = { x: COXILHA.x, z: COXILHA.z, h: 0 };
    for (let x = COXILHA.x - 2; x <= COXILHA.x + 2; x++) for (let z = COXILHA.z - 2; z <= COXILHA.z + 2; z++) if (H[x][z] > top.h) top = { x, z, h: H[x][z] };
    return {
      SPAWN,
      EMA: findLand(52, 78, 5, 9),
      GRAX: findLand(CAPOES[0].x + 6, CAPOES[0].z, 5, 9),
      QUERO: findLand(36, 44, 5, 12),
      TOPO: { x: top.x + .5, z: top.z + .5, y: top.h + 1 },
      UMBU: findLand(UMBU.x - 3, UMBU.z + 1, 5, 10),
      BANDO: findLand(BANHADO.x - BANHADO.r - 3, BANHADO.z, 4, 6),
      PISTAS: [findLand(UMBU.x + 3, UMBU.z + 3, 5, 10), findLand(CAPOES[4].x + 6, CAPOES[4].z - 3, 5, 9), findLand(BANHADO.x + 2, BANHADO.z - BANHADO.r - 3, 4, 6)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, push, reserved, inMap } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const all = [];
    const tree = (x, z, th, r, cols) => {
      const h = H[x][z]; for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.tronco);
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let dy = 0; dy <= 2; dy++) if ((dx * dx + dz * dz) / (r * r + .5) + (dy / 2.5) ** 2 * 1.4 <= 1.1 && rnd() > .1) push(x + dx, h + th + dy, z + dz, cols[Math.floor(rnd() * cols.length)]);
      SOLID[x][z] = h + th + 1; TREE[x][z] = true; all.push({ x, z });
    };
    // capões: ilhas de mato no meio do campo (abrigo do frio)
    for (const c of CAPOES) for (let i = 0, k = 0; i < 300 && k < 3 + c.r * 1.6; i++) {
      const x = Math.round(c.x + (rnd() - .5) * 2 * c.r), z = Math.round(c.z + (rnd() - .5) * 2 * c.r);
      if (!inMap(x, z) || H[x][z] < 4 || all.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3) || !free(x, z, 2)) continue;
      tree(x, z, 3 + Math.floor(rnd() * 2), 2, C.copa); k++;
    }
    // umbu solitário: a árvore-marco do pampa, tronco grosso e copa enorme
    { const x = UMBU.x, z = UMBU.z, h = H[x][z];
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { for (let y = H[x + dx][z + dz] + 1; y <= h + 4; y++) push(x + dx, y, z + dz, C.tronco); SOLID[x + dx][z + dz] = h + 5; TREE[x + dx][z + dz] = true; }
      for (let dx = -5; dx <= 6; dx++) for (let dz = -5; dz <= 6; dz++) for (let dy = 0; dy <= 2; dy++) if (((dx - .5) ** 2 + (dz - .5) ** 2) / 30 + (dy / 2.5) ** 2 <= 1 && rnd() > .08) push(x + dx, h + 5 + dy, z + dz, C.umbu);
    }
    // butiazeiros perto dos capões
    CS_butias.length = 0;
    for (let i = 0; i < 1500 && CS_butias.length < 10; i++) {
      const c = CAPOES[Math.floor(rnd() * CAPOES.length)], x = Math.round(c.x + (rnd() - .5) * 2 * (c.r + 5)), z = Math.round(c.z + (rnd() - .5) * 2 * (c.r + 5));
      if (!inMap(x, z) || H[x][z] < 5 || H[x][z] > 10 || noCapao(x, z) || all.some(t => Math.abs(t.x - x) < 3 && Math.abs(t.z - z) < 3) || !free(x, z, 2)) continue;
      const h = H[x][z]; push(x, h + 1, z, '#7a6a52'); push(x, h + 2, z, '#7a6a52');
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { push(x + dx, h + 3, z + dz, C.butia); push(x + dx * 2, h + 2, z + dz * 2, C.butia); }
      push(x, h + 3, z, C.butia); SOLID[x][z] = h + 3; TREE[x][z] = true; all.push({ x, z }); CS_butias.push({ x, z });
    }
    // cercas das estâncias: moirões com arame (a Capi passa por baixo do arame)
    for (const [x0, z0, dx, dz, n] of [[20, 52, 1, 0, 22], [60, 36, 0, 1, 18], [8, 76, 1, 0, 14]]) for (let i = 0; i < n; i += 2) {
      const x = x0 + dx * i, z = z0 + dz * i; if (!inMap(x, z) || H[x][z] < 4 || TREE[x][z]) continue;
      push(x, H[x][z] + 1, z, '#8a6a4a'); SOLID[x][z] = H[x][z] + 2;
    }
  },

  items: {
    capim: { n: 'Capim', e: '🌾', use: c => c.eat(18, 2) },
    butia: { n: 'Butiá', e: '🟠', use: c => c.eat(14, 6) },
    macela: { n: 'Macela', e: '🌼' },
  },
  itemMesh(type, g) {
    if (type === 'capim') for (let i = 0; i < 4; i++) { const b = box(g, .08, .55, .08, '#a6e35a', (i - 1.5) * .1, .27, (i % 2) * .1); b.rotation.z = (i - 1.5) * .25; }
    if (type === 'butia') for (let i = 0; i < 5; i++) box(g, .12, .12, .12, '#f29a1a', (i % 3 - 1) * .12, .07 + (i > 2 ? .1 : 0), (i % 2) * .1);
    if (type === 'macela') { box(g, .04, .3, .04, '#6f9a4a', 0, .15, 0); for (let i = 0; i < 4; i++) box(g, .1, .08, .1, '#f2d84a', (i % 2 - .5) * .14, .32 + (i > 1 ? .06 : 0), (i > 1 ? .05 : -.05)); }
  },
  spawnItems({ rnd, H, okCell, spawnPickup }) {
    const any = (k, type, f = () => true) => { for (let i = 0, c = 0; i < 4000 && c < k; i++) { const x = 6 + Math.floor(rnd() * 84), z = 6 + Math.floor(rnd() * 84); if (okCell(x, z, 5, 11) && f(x, z)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; } } };
    any(22, 'capim'); any(10, 'macela', (x, z) => !noCapao(x, z, 3));
    for (let i = 0, c = 0; i < 600 && c < 12 && CS_butias.length; i++) { const t = CS_butias[Math.floor(rnd() * CS_butias.length)], x = t.x + Math.floor(rnd() * 3) - 1, z = t.z + Math.floor(rnd() * 3) - 1; if (okCell(x, z, 4, 11)) { spawnPickup('butia', x + .5, H[x][z] + 1, z + .5); c++; } }
  },
  pistas: { desc: ['pelo debaixo do umbu solitário', 'pegadas perto do capão do sul', 'capim mordido na beira do banhado'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'ema', name: 'Dona Ema', model: (emaModel = makeEma()), pos: pl.EMA, yaw: 0, ready: () => CS.corrida?.venceu,
      update: (m, c, fy) => {
        const k = CS.corrida;
        if (k?.ativa) { const vx = c.pl.UMBU.x - m.g.position.x, vz = c.pl.UMBU.z - m.g.position.z, l = Math.hypot(vx, vz); if (l > .3) { m.g.position.x += vx / l * 5.1 * c.dt; m.g.position.z += vz / l * 5.1 * c.dt; m.g.rotation.y = Math.atan2(vx, vz); } animLegs(m.legs, c.tWorld * 16, 1); m.g.position.y = c.groundAt(m.g.position.x, m.g.position.z); }
        else animLegs(m.legs, 0, 0);
      } },
    { id: 'grax', name: 'Graxaim, a raposa-do-campo', model: makeGraxaim(), pos: pl.GRAX, yaw: -Math.PI / 2, ready: c => c.countItem('macela') >= 3 },
    { id: 'quero', name: 'Seu Quero-Quero', model: makeQueroQuero(), pos: pl.QUERO, yaw: Math.PI, ready: () => CS.vigiaFeita,
      update: (m, c) => { m.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.max(0, Math.sin(c.tWorld * 2)) * .4; }); } },
  ],

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal, pl } = ctx;
    return {
      ema: () => {
        const q = S.q.ema, k = CS.corrida;
        if (k?.venceu && q !== 2) return ['Ufa! Você corre bem para uma capivara! Ganhou, então lá vai: debaixo do umbu solitário tem pelo de capivara. O teu bando passou por aqui.', [['Oba!', () => { S.q.ema = 2; addXP(110); reveal(0, 18); }]]];
        if (q === 0 || (q === 1 && !k?.ativa)) return ['Sou a Dona Ema, a ave mais rápida do pampa. Quer saber do teu bando? Ganhe de mim numa corrida até o umbu solitário, aquela árvore enorme no nordeste. Segure Shift para correr!', [['Valendo!', () => {
          S.q.ema = 1; CS.corrida = { ativa: true, venceu: false };
          emaModel.g.position.set(pl.EMA.x, pl.EMA.y, pl.EMA.z);
          toast('Corrida até o umbu solitário! (nordeste)', 2400);
        }], ['Agora não', null, 1]]];
        if (k?.ativa) return ['Corre, corre!', [['!', null]]];
        return ['No pampa, quem corre é a ema. Quem voa é o quero-quero. E capivara... nada!', [['Até mais', null]]];
      },
      grax: () => {
        const q = S.q.grax;
        if (q === 0) return ['Ora, ora... uma capivara longe de casa. Sou o Graxaim. Faço um trato: me traz 3 macelas, aquelas florzinhas amarelas do campo. Dizem que o chá esquenta nas noites de geada.', [['Trato feito', () => { S.q.grax = 1; toast('Missão: Macelas do graxaim'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('macela') >= 3) return ['Cheirosas! Trato é trato: vi pegadas de capivara perto do capão do sul. Foram para o banhado, aposto.', [['Valeu!', () => { removeItem('macela', 3); S.q.grax = 2; addXP(110); reveal(1, 18); }]]];
        if (q === 1) return [`Macelas: ${countItem('macela')}/3. Florzinhas amarelas no meio do campo.`, [['Tá bom', null]]];
        return ['Graxaim não é lobo nem cachorro: é raposa-do-campo. Muito prazer.', [['Até mais', null]]];
      },
      quero: () => {
        const q = S.q.quero;
        if (q === 0) return ['QUERO-QUERO! Sou o vigia do pampa: nada passa sem eu gritar. De noite, do alto da coxilha, dá pra ouvir longe. Suba lá quando escurecer e fique de vigia. Se o teu bando chamar, você vai ouvir.', [['Vou vigiar', () => { S.q.quero = 1; toast('Missão: Vigia na coxilha<br><small>À noite, fique no topo da coxilha alta (noroeste)</small>', 3200); }], ['Agora não', null, 1]]];
        if (q === 1 && CS.vigiaFeita) return ['Ouviu? Era o teu bando! O chamado vinha do banhado grande, no sudeste. Tem capim mordido na beira de lá.', [['Obrigada!', () => { S.q.quero = 2; addXP(110); reveal(2, 18); }]]];
        if (q === 1) return ['Só de noite! E lá no topo da coxilha alta. Cuidado com a geada: se esfriar demais, corra para um capão.', [['Tá bom', null]]];
        return ['QUERO-QUERO! Quer dizer: boa viagem, capivara.', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.ema, 'Corrida da ema', CS.corrida?.venceu ? 'fale com a ema' : CS.corrida?.ativa ? 'corra até o umbu!' : 'fale com a ema'],
    [S.q.grax, 'Macelas do graxaim', `macelas ${Math.min(3, countItem('macela'))}/3`],
    [S.q.quero, 'Vigia na coxilha', CS.vigiaFeita ? 'fale com o quero-quero' : `à noite, no topo (${Math.floor(CS.vigiaT)}/8 s)`],
  ],
  topText: ({ dayT, S }) => [noite(dayT) ? '❄ geada' : '🌤 friozinho', CS.minuano > 0 ? '🌬 minuano' : '', abrigo ? '🌳 abrigada' : '', (S.calor ?? 100) < 30 ? '🥶 com frio' : ''].filter(Boolean).join(' · '),

  onPistasCompletas(ctx) {
    // em vez de terminar na hora: o bando aparece no banhado e a Capi vai até ele
    CS.bandoVisivel = true; bando.forEach(b => b.g.visible = true);
    ctx.toast('Iiiih-iiih! Iiiih-iiih!<br><small>O bando! Lá no banhado grande, no sudeste!</small>', 4500);
    return true;
  },

  init(ctx) {
    const { scene, rnd, S, pl } = ctx;
    CS = { corrida: null, vigiaT: 0, vigiaFeita: false, minuano: 0, proxMinuano: 50, bandoVisivel: false, fim: false };
    if (S.calor === undefined) S.calor = 100;
    // ninhos de quero-quero no campo aberto
    ninhos = [];
    for (let i = 0, t = 0; ninhos.length < 5 && t < 2000; t++) {
      const x = 8 + Math.floor(rnd() * 80), z = 8 + Math.floor(rnd() * 80);
      if (!ctx.okCell(x, z, 5, 9) || noCapao(x, z, 4) || ctx.reserved.some(r => Math.hypot(r.x - x, r.z - z) < 8) || ninhos.some(n => Math.hypot(n.x - x, n.z - z) < 16)) continue;
      const ovos = new THREE.Group(); for (let k = 0; k < 3; k++) box(ovos, .14, .1, .18, '#c8b48a', (k - 1) * .16, .05, (k % 2) * .1, false);
      ovos.position.set(x + .5, ctx.H[x][z] + 1, z + .5); scene.add(ovos);
      const ave = makeQueroQuero(); scene.add(ave.g);
      ninhos.push({ x: x + .5, z: z + .5, y: ctx.H[x][z] + 1, ave, a: rnd() * 6, cd: 0 });
    }
    // gado das estâncias
    vacas = [];
    for (let i = 0, t = 0; vacas.length < 6 && t < 1000; t++) {
      const x = 10 + rnd() * 76, z = 10 + rnd() * 76; if (!ctx.okCell(Math.floor(x), Math.floor(z), 5, 10)) continue;
      const v = makeVaca(rnd); scene.add(v.g); vacas.push({ ...v, x, z, tx: x, tz: z, t: 0, ph: 0 });
    }
    // o bando, escondido até as 3 pistas
    bando = [];
    for (let i = 0; i < 7; i++) {
      const b = makeCapi(), s = i < 2 ? .8 : i === 6 ? 1.55 : 1.25 + rnd() * .2; b.g.scale.setScalar(s);
      const a = i / 7 * Math.PI * 2, r = 1.6 + (i % 3) * .9;
      b.x = pl.BANDO.x + Math.cos(a) * r; b.z = pl.BANDO.z + Math.sin(a) * r; b.g.visible = false; b.ph = rnd() * 6;
      scene.add(b.g); bando.push(b);
    }
    ctx.pampa = { ninhos, vacas, bando, CS: () => CS }; // depuração
  },
  update(ctx, dt) {
    const { P, S, rnd, tWorld, dayT, hurt, toast, groundAt, canStand, TREE, inMap, H, pl } = ctx;
    const nt = noite(dayT);
    // abrigo: dentro ou na beira de um capão (ou debaixo do umbu)
    const px = Math.floor(P.pos.x), pz = Math.floor(P.pos.z);
    abrigo = false;
    for (let dx = -2; dx <= 2 && !abrigo; dx++) for (let dz = -2; dz <= 2; dz++) if (inMap(px + dx, pz + dz) && TREE[px + dx][pz + dz]) { abrigo = true; break; }
    // minuano: rajadas de vento frio do sudoeste
    if (tWorld > CS.proxMinuano && CS.minuano <= 0) { CS.minuano = 8; CS.proxMinuano = tWorld + 45 + rnd() * 35; toast('Minuano! O vento gelado do sul chegou', 1800); }
    if (CS.minuano > 0) {
      CS.minuano -= dt;
      if (!abrigo && !P.swim) { const nx = P.pos.x + 1.4 * dt, nz = P.pos.z - 1.4 * dt; if (canStand(nx, P.pos.z)) P.pos.x = nx; if (canStand(P.pos.x, nz)) P.pos.z = nz; }
    }
    // calor do corpo
    let dc = nt ? -1.1 : 1.5;
    if (CS.minuano > 0) dc -= .8;
    if (P.wet) dc -= 1.5;
    if (abrigo) dc = Math.max(dc + 2.2, 1.2);
    if (CS.bandoVisivel && Math.hypot(P.pos.x - pl.BANDO.x, P.pos.z - pl.BANDO.z) < 6) dc = 4; // o bando esquenta
    S.calor = clamp((S.calor ?? 100) + dc * dt, 0, 100);
    if (S.calor <= 0) hurt(dt * 2.5);
    if (S.calor < 25 && tWorld > warnFrio) { toast('Muito frio! Corra para um capão de mato', 2000); warnFrio = tWorld + 12; }
    // geada: pinta o campo de branco aos poucos à noite e derrete de dia
    if (frost.alvo !== nt) { frost.alvo = nt; frost.idx = 0; frost.ativo = true; }
    if (frost.ativo) {
      for (let k = 0; k < 500 && frost.idx < N * N; k++, frost.idx++) {
        const x = Math.floor(frost.idx / N), z = frost.idx % N, h = H[x][z];
        if (h < 5 || dEdge(x, z) < 6 || TREE[x][z]) continue;
        ctx.setTop(x, z, nt ? C.geada : this.blockColor(x, h, z, h, true, ctx));
      }
      if (frost.idx >= N * N) frost.ativo = false;
    }
    ctx.haze = CS.minuano > 0 ? .25 : 0;
    // quero-queros: voam em cima de quem chega perto do ninho
    for (const n of ninhos) {
      const d = Math.hypot(P.pos.x - n.x, P.pos.z - n.z), bravo = d < 6; n.cd -= dt;
      n.a += dt * (bravo ? 4 : 1.2);
      const cx = bravo ? P.pos.x : n.x, cz = bravo ? P.pos.z : n.z, r = bravo ? 1.2 : 2.5;
      n.ave.g.position.set(cx + Math.cos(n.a) * r, (bravo ? P.pos.y + 1.6 : n.y + 2.5) + Math.sin(n.a * 2) * .3, cz + Math.sin(n.a) * r);
      n.ave.g.rotation.y = -n.a; n.ave.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * Math.sin(tWorld * 18) * .6; });
      if (bravo && tWorld > warnQQ) { toast('QUERO-QUERO! QUERO-QUERO!<br><small>Afaste-se do ninho</small>', 1600); warnQQ = tWorld + 6; }
      if (d < 3.5 && n.cd <= 0) { n.cd = 1.6; hurt(4); }
    }
    // gado pastando
    for (const v of vacas) {
      v.t -= dt; if (v.t <= 0) { v.t = 5 + rnd() * 8; v.tx = clamp(v.x + (rnd() - .5) * 14, 10, 86); v.tz = clamp(v.z + (rnd() - .5) * 14, 10, 86); }
      const vx = v.tx - v.x, vz = v.tz - v.z, l = Math.hypot(vx, vz); let mov = 0;
      if (l > .3) { const nx = v.x + vx / l * .7 * dt, nz = v.z + vz / l * .7 * dt, g = groundAt(nx, nz); if (g > ctx.WL + .3 && g < 12 && Math.abs(g - groundAt(v.x, v.z)) <= 1) { v.x = nx; v.z = nz; mov = 1; v.g.rotation.y = Math.atan2(vx, vz); } else v.t = 0; }
      v.ph += dt * 3 * mov; animLegs(v.legs, v.ph, mov); v.head.rotation.x = mov ? 0 : .5 + Math.sin(tWorld + v.x) * .1;
      v.g.position.set(v.x, groundAt(v.x, v.z), v.z);
    }
    // corrida da ema
    const k = CS.corrida;
    if (k?.ativa) {
      const dP = Math.hypot(P.pos.x - pl.UMBU.x, P.pos.z - pl.UMBU.z), dE = Math.hypot(emaModel.g.position.x - pl.UMBU.x, emaModel.g.position.z - pl.UMBU.z);
      if (dP < 3) { k.ativa = false; k.venceu = true; toast('Você chegou primeiro! Fale com a ema', 2600); }
      else if (dE < 1) { k.ativa = false; S.q.ema = 1; toast('A ema chegou primeiro!<br><small>Fale com ela para correr de novo</small>', 2600); }
    }
    // vigia noturna no topo da coxilha
    if (S.q.quero === 1 && !CS.vigiaFeita) {
      const noTopo = Math.hypot(P.pos.x - pl.TOPO.x, P.pos.z - pl.TOPO.z) < 3.5 && P.pos.y >= pl.TOPO.y - 1.5;
      if (noTopo && nt) {
        const antes = Math.floor(CS.vigiaT); CS.vigiaT += dt;
        if (Math.floor(CS.vigiaT) > antes && CS.vigiaT < 8) toast(`De vigia... ${Math.floor(CS.vigiaT)}/8`, 900);
        if (CS.vigiaT >= 8) { CS.vigiaFeita = true; toast('Ao longe, no escuro: Iiih-iih!<br><small>O chamado do bando! Volte ao quero-quero</small>', 3600); }
      } else if (noTopo && tWorld > (CS.avisoDia || 0)) { toast('Ainda é dia. Volte quando escurecer', 1800); CS.avisoDia = tWorld + 10; }
    }
    // o bando
    if (CS.bandoVisivel) {
      bando.forEach((b, i) => {
        b.g.position.set(b.x, groundAt(b.x, b.z), b.z);
        const d = Math.hypot(P.pos.x - b.x, P.pos.z - b.z);
        b.g.rotation.y = d < 10 ? Math.atan2(P.pos.x - b.x, P.pos.z - b.z) : b.ph;
        b.head.rotation.x = d < 10 ? -.15 : .35 + Math.sin(tWorld * 1.5 + b.ph) * .1; // pastando
      });
      if (!CS.fim && Math.hypot(P.pos.x - pl.BANDO.x, P.pos.z - pl.BANDO.z) < 4) { CS.fim = true; toast('O bando! Capi está em casa.', 3000); setTimeout(() => ctx.win(), 2600); }
    }
  },
  onRespawn(ctx) { ctx.S.calor = 70; const c = CAPOES[0]; ctx.P.pos.set(c.x + c.r + 1, ctx.groundAt(c.x + c.r + 1, c.z) + 1, c.z); },
  saveState: () => ({ vigiaT: CS.vigiaT, vigiaFeita: CS.vigiaFeita, venceu: !!CS.corrida?.venceu, bandoVisivel: CS.bandoVisivel }),
  loadState(ctx, cs) {
    if (!cs) return;
    CS.vigiaT = cs.vigiaT || 0; CS.vigiaFeita = cs.vigiaFeita; if (cs.venceu) CS.corrida = { ativa: false, venceu: true };
    if (cs.bandoVisivel) { CS.bandoVisivel = true; bando.forEach(b => b.g.visible = true); }
  },
};
