// Capítulo 3 · Amazônia — rio largo com correnteza, troncos que descem o rio, ilha, igapó com sucuri e chuva.
// Mecânicas: a correnteza empurra quem nada rio abaixo; troncos são plataformas que carregam a Capi;
// a sucuri caça na água do igapó (em terra a Capi está a salvo); a chuva escurece o céu e enche o rio.
import * as THREE from 'three';
import { box, legs4, clamp, sstep } from '../engine.js';

const N = 96;
const rioZ = x => 46 + Math.sin(x / 16) * 7 + Math.sin(x / 6.5) * 1.5;
const rioDir = x => { const d = (rioZ(x + .5) - rioZ(x - .5)); const l = Math.hypot(1, d); return [1 / l, d / l]; };
const dRio = (x, z) => Math.abs(z - rioZ(x));
const ILHA = { x: 50, z: rioZ(50), r: 3.6 };
const IGAPO = { x: 74, z: 77, r: 11 };
const dIlha = (x, z) => Math.hypot(x - ILHA.x, z - ILHA.z);
const dIgapo = (x, z) => Math.hypot(x - IGAPO.x, z - IGAPO.z);
const dEdge = (x, z) => Math.min(x, z, N - 1 - x, N - 1 - z);
const C = {
  chao: '#3f8f3a', folhico: '#6b5a2e', areia: '#d9c28a', lama: '#5e4e36', terra: '#7a4a2a', laterita: '#5a3a22', muralha: '#24602a',
  tronco: '#5a4030', copa: ['#2f7d32', '#3a8f3a', '#2a6b2e', '#357a2c'], castanheira: '#4a3524', copaCast: '#3f7f2e',
  acai: '#6b5a3a', palha: '#3f7a2a', embauba: '#cfcabb', copaEmb: '#7fb04a', sumauma: '#8a7a62',
};

// ---- modelos ----
function makeBoto() {
  const g = new THREE.Group();
  box(g, .5, .45, 1.4, '#e8a0b0', 0, .25, 0);
  box(g, .14, .18, .4, '#d98a9c', 0, .5, -.1); // corcova
  for (const s of [-1, 1]) box(g, .35, .06, .2, '#d98a9c', s * .35, .12, .2);
  const head = new THREE.Group(); head.position.set(0, .3, .7); g.add(head);
  box(head, .42, .4, .4, '#efb0be', 0, .05, .12); box(head, .12, .12, .5, '#e8a0b0', 0, -.05, .55);
  for (const s of [-1, 1]) box(head, .05, .05, .04, '#222', s * .18, .12, .22);
  const tail = new THREE.Group(); tail.position.set(0, .25, -.7); g.add(tail);
  box(tail, .25, .2, .4, '#e8a0b0', 0, 0, -.2); box(tail, .6, .06, .2, '#d98a9c', 0, 0, -.45);
  return { g, head, tail, legs: [], h: 1.2 };
}
function makePreguica() {
  const g = new THREE.Group();
  box(g, .5, .7, .45, '#8a7a62', 0, -.2, 0); // corpo pendurado
  for (const s of [-1, 1]) { box(g, .14, .7, .14, '#7a6a52', s * .3, .2, 0); box(g, .06, .14, .14, '#3a2e22', s * .3, .58, .06); } // braços e garras
  const head = new THREE.Group(); head.position.set(0, -.45, .12); g.add(head);
  box(head, .4, .36, .34, '#8a7a62', 0, -.1, 0); box(head, .3, .24, .06, '#d8ccb0', 0, -.12, .17);
  for (const s of [-1, 1]) { box(head, .1, .05, .04, '#3a2e22', s * .08, -.08, .21); box(head, .04, .04, .03, '#111', s * .08, -.09, .23); }
  box(head, .08, .05, .03, '#3a2e22', 0, -.18, .21);
  return { g, head, legs: [], h: .6 };
}
function makeArara() {
  const g = new THREE.Group();
  box(g, .3, .42, .32, '#d8262b', 0, .3, 0);
  for (const s of [-1, 1]) { box(g, .06, .32, .3, '#2a5fc8', s * .18, .3, -.04); box(g, .06, .1, .3, '#f2c72e', s * .18, .48, -.04); }
  box(g, .14, .1, .6, '#d8262b', 0, .12, -.35); box(g, .1, .08, .3, '#2a5fc8', 0, .08, -.7); // cauda
  const head = new THREE.Group(); head.position.set(0, .58, .06); g.add(head);
  box(head, .24, .22, .22, '#d8262b', 0, .04, 0); box(head, .2, .12, .04, '#f4f1ea', 0, .02, .1);
  box(head, .1, .14, .12, '#222', 0, -.02, .16); // bico
  for (const s of [-1, 1]) box(head, .04, .04, .04, '#111', s * .1, .08, .08);
  const legs = legs4(g, [[-.06, .1, 0], [.06, .1, 0]], .05, .1, '#3a3a3a');
  return { g, head, legs, h: 1.0 };
}
function makeSucuri(scene) {
  const segs = [];
  for (let i = 0; i < 12; i++) {
    const g = new THREE.Group(), w = .42 - i * .02;
    box(g, w, w * .8, .5, i % 3 ? '#3f5e2a' : '#2a3f1c', 0, 0, 0, false);
    if (i % 2) box(g, w * .5, w * .3, .3, '#d8c24a', 0, -w * .35, 0, false);
    scene.add(g); segs.push(g);
  }
  const head = segs[0];
  box(head, .5, .26, .6, '#3f5e2a', 0, .02, .2, false);
  for (const s of [-1, 1]) box(head, .08, .08, .08, '#e8d43a', s * .2, .14, .32, false);
  return segs;
}

// ---- estado do capítulo ----
let logs = [], sucuri, S_ = null, rain, warnSuc = 0, warnCor = 0, chuva = { on: false, next: 70, until: 0, k: 0 }, trees = [], castanheiras = [], acais = [], embaubas = [], noTronco = false;
const correnteza = (x, z) => {
  if (x < 6 || x > 89 || dIlha(x, z) < ILHA.r + 1) return 0;
  const d = dRio(x, z); return d < 8 ? 2.8 * (1 - (d / 8) ** 2) : 0;
};

export default {
  id: 'amazonia', num: 3, nome: 'Amazônia', lema: 'o rio que anda',
  seed: 9091, rndSeed: 31337, saveKey: 'capi-amazonia',
  sky: { day: '#bfe0e6', dusk: '#f0a070', night: '#101a24', water: '#3a5a3a', smoke: '#5f6f73' },
  water: { base: 4.6, amp: .35, period: 120, color: 0x5e6b3c }, // rio barrento
  fog: [24, 90],
  floorColor: '#4a3a24',
  quests: { arara: 0, boto: 0, preg: 0 },
  intro: 'Capi chegou à Amazônia boiando num tronco.<br><small>No meio do rio a correnteza é forte. Fale com o boto na margem (E)</small>',
  respawnText: 'e acordou na margem, perto do boto',
  winText: 'O cheiro do bando vira para o leste, rumo ao sertão seco.',

  height(x, z, { fbm }) {
    let h = 5 + fbm(x / 22, z / 22) * 4 + (fbm(x / 7 + 11, z / 7) - .5) * 1.2;
    const d = dRio(x, z);
    if (d < 6) h = 1; else if (d < 8) h = Math.min(h, 2); else if (d < 10) h = Math.min(h, 3); else if (d < 12) h = Math.min(h, 4);
    const di = dIlha(x, z);
    if (di < ILHA.r) h = di < 2 ? 5 : 4; // ilha de areia no meio do rio
    const dg = dIgapo(x, z);
    if (dg < IGAPO.r) h = Math.min(h, dg < IGAPO.r - 3 ? 2 + (fbm(x / 3, z / 3) > .62 ? 1 : 0) : 3);
    if (dEdge(x, z) < 3) h = 14; // muralha de mata fechada
    return h;
  },
  blockColor(x, y, z, h, top, { fbm }) {
    if (dEdge(x, z) < 3) return top || y > 8 ? C.muralha : C.terra;
    if (top) {
      if (dIlha(x, z) < ILHA.r) return C.areia;
      if (h <= 2) return C.lama;
      if (h <= 3) return dIgapo(x, z) < IGAPO.r ? C.lama : C.areia;
      return fbm(x / 6 + 3, z / 6) > .6 ? C.folhico : C.chao;
    }
    return y < h - 3 ? C.laterita : C.terra;
  },
  tuftColor: (rnd, x, z) => rnd() < .06 ? (rnd() < .5 ? '#e84a6a' : '#f2b134') : rnd() < .5 ? '#4f9a3a' : '#3f8a32',

  places({ findLand }) {
    const SPAWN = findLand(38, rioZ(38) + 17, 4, 7);
    return {
      SPAWN,
      BOTO: findLand(44, rioZ(44) + 7, 2, 2),
      ARARA: findLand(31, rioZ(31) + 20, 5, 8),
      PREG: findLand(18, 74, 5, 9),
      PISTAS: [findLand(56, 12, 5, 10), findLand(ILHA.x + .5, ILHA.z + .5, 5, 5), findLand(IGAPO.x - 13, IGAPO.z - 6, 4, 6)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, rnd, push, reserved, pl, inMap } = ctx;
    const free = (x, z, d) => !reserved.some(p => Math.hypot(p.x - x, p.z - z) < d);
    const occupied = (x, z, d) => trees.some(t => Math.abs(t.x - x) < d && Math.abs(t.z - z) < d);
    trees = []; castanheiras = []; acais = []; embaubas = [];
    const crown = (x, cy, z, r, hgt, cols, holes = .12) => {
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) for (let dy = 0; dy <= hgt; dy++) {
        if ((dx * dx + dz * dz) / (r * r + .5) + (dy / (hgt + .5)) ** 2 * 1.4 <= 1.1 && rnd() > holes) push(x + dx, cy + dy, z + dz, cols[Math.floor(rnd() * cols.length)]);
      }
    };
    const trunk = (x, z, th, c) => { const h = H[x][z]; for (let y = h + 1; y <= h + th; y++) push(x, y, z, c); SOLID[x][z] = h + th + 1; TREE[x][z] = true; trees.push({ x, z }); return h + th; };
    // samaúmas: as gigantes, com sapopemas (raízes-tábua)
    for (let i = 0, k = 0; i < 800 && k < 3; i++) {
      const x = 10 + Math.floor(rnd() * (N - 20)), z = 10 + Math.floor(rnd() * (N - 20));
      if (H[x][z] < 5 || H[x][z] > 9 || dRio(x, z) < 14 || occupied(x, z, 9) || !free(x, z, 7)) continue;
      const top = trunk(x, z, 11, C.sumauma);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const rx = x + dx, rz = z + dz; if (inMap(rx, rz)) { push(rx, H[rx][rz] + 1, rz, C.sumauma); SOLID[rx][rz] = Math.max(SOLID[rx][rz], H[rx][rz] + 2); } }
      crown(x, top, z, 5, 2, ['#2a6b2e', '#357a2c']); k++;
    }
    // castanheiras no norte (do outro lado do rio)
    for (let i = 0; i < 1500 && castanheiras.length < 10; i++) {
      const x = 6 + Math.floor(rnd() * (N - 12)), z = 5 + Math.floor(rnd() * 26);
      if (H[x][z] < 5 || H[x][z] > 10 || z > rioZ(x) - 12 || occupied(x, z, 5) || !free(x, z, 4)) continue;
      const top = trunk(x, z, 8, C.castanheira); crown(x, top, z, 3, 2, [C.copaCast, '#4a8f3a']); castanheiras.push({ x, z });
    }
    // embaúbas: tronco branco, copa em guarda-chuva (comida da preguiça); a da Dona Lenta fica ao lado dela
    const embauba = (x, z) => { const top = trunk(x, z, 5, C.embauba); crown(x, top, z, 2, 0, [C.copaEmb], .05); embaubas.push({ x, z }); };
    { const x = Math.floor(pl.PREG.x) + 1, z = Math.floor(pl.PREG.z); embauba(x, z); push(x - 1, H[x][z] + 3, z, C.embauba); } // galho da preguiça
    for (let i = 0; i < 1500 && embaubas.length < 12; i++) {
      const x = 5 + Math.floor(rnd() * (N - 10)), z = 5 + Math.floor(rnd() * (N - 10));
      if (H[x][z] < 4 || H[x][z] > 9 || dRio(x, z) < 11 || z < rioZ(x) || occupied(x, z, 4) || !free(x, z, 3)) continue;
      embauba(x, z);
    }
    // açaizeiros: palmeiras finas na beira d'água, em touceiras
    for (let i = 0; i < 2500 && acais.length < 26; i++) {
      const x = 4 + Math.floor(rnd() * (N - 8)), z = 4 + Math.floor(rnd() * (N - 8));
      const d = dRio(x, z), dg = dIgapo(x, z);
      if (!((d > 10 && d < 15) || (dg > IGAPO.r - 1 && dg < IGAPO.r + 3)) || H[x][z] < 3 || H[x][z] > 6 || occupied(x, z, 2) || !free(x, z, 2)) continue;
      const top = trunk(x, z, 6 + Math.floor(rnd() * 2), C.acai);
      push(x, top + 1, z, C.palha);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { push(x + dx, top + 1, z + dz, C.palha); push(x + dx * 2, top, z + dz * 2, C.palha); }
      acais.push({ x, z });
    }
    // mata: árvores comuns, densas na terra firme, algumas no igapó com o pé na água
    for (let i = 0; i < 6000 && trees.length < 190; i++) {
      const x = 4 + Math.floor(rnd() * (N - 8)), z = 4 + Math.floor(rnd() * (N - 8));
      const h = H[x][z], ig = dIgapo(x, z) < IGAPO.r - 2;
      if (!(ig ? h >= 2 : h >= 5) || h > 11 || dRio(x, z) < 11 || occupied(x, z, ig ? 5 : 4) || !free(x, z, 4)) continue;
      const top = trunk(x, z, 4 + Math.floor(rnd() * 3) + (ig ? 2 : 0), C.tronco);
      crown(x, top, z, 2 + (rnd() < .4 ? 1 : 0), 2, C.copa);
    }
    // poleiro da arara
    { const x = Math.floor(pl.ARARA.x), z = Math.floor(pl.ARARA.z); push(x, H[x][z] + 1, z, C.tronco); push(x, H[x][z] + 2, z, C.tronco); SOLID[x][z] = H[x][z] + 3; TREE[x][z] = true; }
  },

  items: {
    acai: { n: 'Açaí', e: '🫐', use: c => c.eat(12, 6) },
    castanha: { n: 'Castanha-do-pará', e: '🌰', use: c => c.eat(20, 4) },
    folha: { n: 'Folha de embaúba', e: '🍃', use: c => c.eat(8, 2) },
    rede: { n: 'Rede de pesca abandonada', e: '🕸️' },
  },
  itemMesh(type, g) {
    if (type === 'acai') { box(g, .06, .4, .06, '#6b5a3a', 0, .2, 0); for (let i = 0; i < 5; i++) box(g, .1, .1, .1, '#3a1a4a', (i % 3 - 1) * .08, .32 - i * .04, (i % 2) * .08); }
    if (type === 'castanha') { box(g, .32, .3, .32, '#6b4a2a', 0, .15, 0); box(g, .12, .08, .12, '#3a2614', 0, .32, 0); }
    if (type === 'folha') { box(g, .5, .04, .5, '#7fb04a', 0, .04, 0); box(g, .3, .05, .3, '#9cc85a', .05, .06, .05); }
    if (type === 'rede') { for (let i = 0; i < 3; i++) { box(g, .7, .03, .04, '#e8e2d0', 0, .04, (i - 1) * .2); box(g, .04, .03, .7, '#e8e2d0', (i - 1) * .2, .04, 0); } box(g, .12, .12, .12, '#e85a2a', .3, .08, .3); }
  },
  spawnItems({ rnd, N: n, H, okCell, spawnPickup, WL, inMap }) {
    const near = (list, k, type, lo = 3, hi = 11) => {
      for (let i = 0, c = 0; i < 800 && c < k && list.length; i++) {
        const t = list[Math.floor(rnd() * list.length)], x = t.x + (rnd() < .5 ? -1 : 1) * (1 + Math.floor(rnd() * 2)), z = t.z + Math.floor(rnd() * 3) - 1;
        if (okCell(x, z, lo, hi)) { spawnPickup(type, x + .5, H[x][z] + 1, z + .5); c++; }
      }
    };
    near(acais, 16, 'acai');
    near(castanheiras, 12, 'castanha', 5, 11);
    near(embaubas, 12, 'folha', 4, 10);
    // redes boiando nas margens calmas e no igapó (fora da correnteza forte)
    for (let i = 0, k = 0; i < 4000 && k < 9; i++) {
      const x = 6 + Math.floor(rnd() * (n - 12)), z = 6 + Math.floor(rnd() * (n - 12));
      if (!inMap(x, z) || H[x][z] > 2) continue;
      const d = dRio(x, z), dg = dIgapo(x, z);
      if (!((d > 6 && d < 8) || (dg < IGAPO.r - 3 && dg > 4))) continue;
      spawnPickup('rede', x + .5, WL, z + .5, { float: true }); k++;
    }
  },
  pistas: { desc: ['tufo de pelo preso num galho', 'pegadas na praia da ilha', 'capim mordido na beira do igapó'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'boto', name: 'Seu Boto', model: makeBoto(), pos: pl.BOTO, yaw: Math.PI / 2, ready: c => c.countItem('rede') >= 3,
      update: (m, c) => { m.g.position.y = c.WL - .2 + Math.sin(c.tWorld * 1.6) * .08; m.tail.rotation.x = Math.sin(c.tWorld * 3) * .3; } },
    { id: 'arara', name: 'Rubi, a arara', model: makeArara(), pos: pl.ARARA, yaw: 0, ready: c => c.countItem('castanha') >= 3,
      update: (m, c) => { m.head.rotation.z = Math.sin(c.tWorld * 2.3) * .25; } },
    { id: 'preg', name: 'Dona Lenta, a preguiça', model: makePreguica(), pos: pl.PREG, yaw: Math.PI / 2, ready: c => c.countItem('folha') >= 3,
      update: (m, c, fy) => { m.g.position.y = fy + 1.6; m.g.rotation.z = Math.sin(c.tWorld * .4) * .08; } },
  ],

  dialogs({ S, toast, countItem, removeItem, addXP, reveal }) {
    return {
      boto: () => {
        const q = S.q.boto;
        if (q === 0) return ['Ôpa, filhotinha! Eu sou o Boto. Este rio é lindo, mas tá cheio de rede de pesca abandonada: elas prendem os peixes e os botos também. Recolhe 3 redes pra mim? Elas boiam nas margens calmas e no igapó. No meio do rio a correnteza puxa forte!', [['Aceitar', () => { S.q.boto = 1; toast('Missão: Redes abandonadas'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('rede') >= 3) return ['Obrigado, o rio agradece! Vi pegadas de capivara na praia da ilha, no meio do rio. Dica: pule num tronco que desce o rio, ele te leva sem cansar.', [['Valeu!', () => { removeItem('rede', 3); S.q.boto = 2; addXP(80); reveal(1, 18); }]]];
        if (q === 1) return [`Redes: ${countItem('rede')}/3. Procure nas beiradas, onde a água é mansa.`, [['Tá bom', null]]];
        return ['Dizem que boto vira gente em noite de festa. Eu? Prefiro nadar.', [['Até mais', null]]];
      },
      arara: () => {
        const q = S.q.arara;
        if (q === 0) return ['RRRAAAH! Capivara! Eu sou a Rubi. As castanheiras do outro lado do rio soltaram os ouriços! Me traz 3 castanhas? Meu bico abre qualquer uma, mas minhas asas estão cansadas.', [['Aceitar', () => { S.q.arara = 1; toast('Missão: Castanhas do norte'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('castanha') >= 3) return ['RRRAH! Valeu! Lá do alto vi um tufo de pelo de capivara preso num galho, na mata do norte.', [['Oba!', () => { removeItem('castanha', 3); S.q.arara = 2; addXP(80); reveal(0, 18); }]]];
        if (q === 1) return [`Castanhas: ${countItem('castanha')}/3. Ficam ao pé das castanheiras, as árvores altas do norte.`, [['Tá bom', null]]];
        return ['As castanheiras precisam das cutias para plantar, e as cutias precisam das castanhas. Na floresta, um ajuda o outro.', [['Até mais', null]]];
      },
      preg: () => {
        const q = S.q.preg;
        if (q === 0) return ['Oooi... filhote... eu... sou... a... Dona... Lenta... (boceja) Estou... com... fome... Me traz... 3 folhas... de embaúba? São... as árvores... de tronco branco.', [['Aceitar', () => { S.q.preg = 1; toast('Missão: Folhas de embaúba'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('folha') >= 3) return ['Hmmm... que... delícia... Daqui de cima... vi... uma capivara... mordendo capim... na beira... do igapó. Cuidado... com a sucuri... de lá.', [['Obrigada!', () => { removeItem('folha', 3); S.q.preg = 2; addXP(80); reveal(2, 18); }]]];
        if (q === 1) return [`Folhas... ${countItem('folha')}... de... 3...`, [['Tá bom', null]]];
        return ['Eu desço... da árvore... uma vez... por semana. Hoje... não.', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.boto, 'Redes abandonadas', `redes ${Math.min(3, countItem('rede'))}/3`],
    [S.q.arara, 'Castanhas do norte', `castanhas ${Math.min(3, countItem('castanha'))}/3`],
    [S.q.preg, 'Folhas de embaúba', `folhas ${Math.min(3, countItem('folha'))}/3`],
  ],
  topText: ({ WL, wlPrev }) => `${chuva.on ? '🌧 chuva' : '☁ abafado'} · rio ${WL > wlPrev ? '↑' : '↓'} ${(WL - 3.6).toFixed(1)} m${noTronco ? ' · no tronco' : ''}`,

  // troncos: plataformas que descem o rio
  platformAt(x, z, { WL }) {
    for (const l of logs) {
      const dx = x - l.x, dz = z - l.z, a = dx * l.dir[0] + dz * l.dir[1], b = -dx * l.dir[1] + dz * l.dir[0];
      if (Math.abs(a) < 1.5 && Math.abs(b) < .45) return WL + .35;
    }
    return -99;
  },

  init(ctx) {
    const { scene, rnd } = ctx;
    logs = [];
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      box(g, .6, .5, 3, '#6b4a2e', 0, 0, 0); box(g, .5, .4, .1, '#c8a878', 0, 0, 1.52); box(g, .5, .4, .1, '#c8a878', 0, 0, -1.52);
      box(g, .12, .3, .12, '#3f7a2a', .2, .3, .5); // brotinho
      scene.add(g);
      logs.push({ g, x: 6 + i * 14 + rnd() * 6, lane: (i % 2 ? 1 : -1) * (2.5 + rnd() * 2), dir: [1, 0], x0: 0, z: 0 });
    }
    // sucuri: segue um rastro de posições; mora no igapó
    sucuri = { segs: makeSucuri(scene), pos: new THREE.Vector3(IGAPO.x, 0, IGAPO.z), tgt: new THREE.Vector3(IGAPO.x, 0, IGAPO.z), trail: [], state: 'lurk', t: 0, cd: 0, yaw: 0 };
    for (let i = 0; i < 60; i++) sucuri.trail.push(sucuri.pos.clone());
    // chuva
    rain = new THREE.InstancedMesh(new THREE.BoxGeometry(.04, .8, .04), new THREE.MeshBasicMaterial({ color: '#cfe4ee', transparent: true, opacity: .55, depthWrite: false }), 400);
    rain.count = 0; rain.frustumCulled = false; scene.add(rain);
    rain.drops = Array.from({ length: 400 }, () => ({ x: (rnd() - .5) * 36, y: rnd() * 16, z: (rnd() - .5) * 36, s: 14 + rnd() * 6 }));
    chuva = { on: false, next: 70, until: 0, k: 0 }; noTronco = false;
    ctx.amazonia = { logs, sucuri, chuva }; // depuração
  },
  update(ctx, dt) {
    const { P, WL, tWorld, rnd, hurt, toast, groundAt, canStand, maxGround, H } = ctx;
    // troncos descendo o rio
    for (const l of logs) {
      const sp = 1.7;
      l.x += sp * dt; if (l.x > 90) { l.x = 6; l.lane = (rnd() < .5 ? 1 : -1) * (2.5 + rnd() * 2); }
      l.dir = rioDir(l.x);
      l.z = rioZ(l.x) + l.lane;
      if (dIlha(l.x, l.z) < ILHA.r + 1.2) l.z += (l.lane > 0 ? 1 : -1) * 1.5; // contorna a ilha
      l.g.position.set(l.x, WL + .05 + Math.sin(tWorld * 2 + l.lane) * .04, l.z);
      l.g.rotation.y = Math.atan2(l.dir[0], l.dir[1]); l.g.rotation.z = Math.sin(tWorld * 1.3 + l.x) * .05;
    }
    // em cima de um tronco: vai junto
    const plat = this.platformAt(P.pos.x, P.pos.z, ctx);
    noTronco = P.onGround && plat > -99 && Math.abs(P.pos.y - plat) < .2;
    if (noTronco) {
      const [fx, fz] = rioDir(P.pos.x), nx = P.pos.x + fx * 1.7 * dt, nz = P.pos.z + fz * 1.7 * dt;
      P.pos.x = nx; P.pos.z = nz; P.pos.y = WL + .35;
    } else if (P.swim) {
      // correnteza
      const c = correnteza(P.pos.x, P.pos.z);
      if (c > 0) {
        const [fx, fz] = rioDir(P.pos.x), nx = P.pos.x + fx * c * dt, nz = P.pos.z + fz * c * dt;
        if (canStand(nx, P.pos.z)) P.pos.x = nx;
        if (canStand(P.pos.x, nz)) P.pos.z = nz;
        if (c > 1.8 && tWorld > warnCor) { toast('A correnteza está te levando!<br><small>Nade para a margem ou suba num tronco (Espaço)</small>', 2200); warnCor = tWorld + 12; }
      }
    }
    // sucuri: só na água do igapó
    const sc = sucuri, inIgapo = (x, z) => dIgapo(x, z) < IGAPO.r - 1 && groundAt(x, z) < WL - .3;
    const dS = Math.hypot(P.pos.x - sc.pos.x, P.pos.z - sc.pos.z), presa = P.swim && inIgapo(P.pos.x, P.pos.z);
    if (sc.state !== 'chase' && presa && dS < 8) { sc.state = 'chase'; if (tWorld > warnSuc) { toast('Uma sucuri! Saia da água!', 2000); warnSuc = tWorld + 8; } }
    if (sc.state === 'chase' && (!presa || dS > 14)) sc.state = 'lurk';
    sc.t -= dt; sc.cd -= dt;
    if (sc.state === 'chase') sc.tgt.set(P.pos.x, 0, P.pos.z);
    else if (sc.t <= 0) { sc.t = 4 + rnd() * 4; const a = rnd() * 6.28, r = rnd() * (IGAPO.r - 4); sc.tgt.set(IGAPO.x + Math.cos(a) * r, 0, IGAPO.z + Math.sin(a) * r); }
    {
      const vx = sc.tgt.x - sc.pos.x, vz = sc.tgt.z - sc.pos.z, l = Math.hypot(vx, vz), sp = sc.state === 'chase' ? 2.4 : .9;
      if (l > .4) { const nx = sc.pos.x + vx / l * sp * dt, nz = sc.pos.z + vz / l * sp * dt; if (inIgapo(nx, nz)) { sc.pos.x = nx; sc.pos.z = nz; } else sc.t = 0; sc.yaw = Math.atan2(vx, vz); }
      const last = sc.trail[0]; if (last.distanceTo(sc.pos) > .12) { sc.trail.unshift(sc.pos.clone()); sc.trail.length = 60; }
      const under = sc.state === 'lurk' ? .35 : .1;
      sc.segs.forEach((g, i) => {
        const p = sc.trail[Math.min(sc.trail.length - 1, i * 4)], q = sc.trail[Math.min(sc.trail.length - 1, i * 4 + 2)];
        g.position.set(p.x, WL - under - (i ? .05 : 0) + Math.sin(tWorld * 3 - i) * .04, p.z);
        g.rotation.y = Math.atan2(p.x - q.x, p.z - q.z) || sc.yaw;
      });
      if (dS < 1.3 && presa && sc.cd <= 0) { sc.cd = 1.5; hurt(14); toast('A sucuri te apertou!', 1200); P.pos.x += (P.pos.x - sc.pos.x) / (dS || 1) * .9; P.pos.z += (P.pos.z - sc.pos.z) / (dS || 1) * .9; }
    }
    // chuva: escurece o céu e enche o rio
    if (!chuva.on && tWorld > chuva.next) { chuva.on = true; chuva.until = tWorld + 35 + rnd() * 20; toast('Começou a chover...<br><small>o rio vai subir</small>', 2000); }
    if (chuva.on && tWorld > chuva.until) { chuva.on = false; chuva.next = tWorld + 110 + rnd() * 70; }
    chuva.k = clamp(chuva.k + (chuva.on ? dt : -dt) / 6, 0, 1);
    ctx.haze = chuva.k * .55; ctx.wlExtra = sstep(0, 1, chuva.k) * .5;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1);
    const n = Math.floor(400 * chuva.k);
    for (let i = 0; i < n; i++) {
      const d = rain.drops[i]; d.y -= d.s * dt; if (d.y < -2) { d.y = 14; d.x = (rnd() - .5) * 36; d.z = (rnd() - .5) * 36; }
      m4.compose(v.set(P.pos.x + d.x, P.pos.y + d.y, P.pos.z + d.z), q, s); rain.setMatrixAt(i, m4);
    }
    rain.count = n; rain.instanceMatrix.needsUpdate = true;
  },
  onRespawn() { sucuri.state = 'lurk'; },
};
