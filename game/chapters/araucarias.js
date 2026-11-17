// Capítulo 8 · Araucárias — a serra fria, o pinhão e a nascente.
// Mecânicas: pinhas maduras caem das araucárias de tempos em tempos; a gralha-azul enterra os pinhões (e nascem mudas);
// a onça-parda ronda o pinheiral do noroeste. Em vez de pistas do bando, a Capi procura sinais da nascente.
import * as THREE from 'three';
import { box, legs4 } from '../engine.js';

const NASC = { x: 48, z: 15, r: 6 };
const rioX = z => 48 + Math.sin(z / 12) * 9 + Math.sin(z / 4.7) * 1.5;
const C = { grass: '#7fae55', geada: '#c3dcc0', dirt: '#6f5238', mud: '#6b6048', casc: '#a79f8c', stone: '#8f9498', trunk: '#5a4030', leaf: '#2f5d3a', leaf2: '#3b7046', xaxim: '#4f8a3f' };

// ---- modelos ----
function makeGralha() {
  const g = new THREE.Group();
  box(g, .34, .34, .56, '#2456c8', 0, .62, 0);
  box(g, .28, .1, .5, '#1a3f9a', 0, .68, -.38); // cauda
  const head = new THREE.Group(); head.position.set(0, .86, .26); g.add(head);
  box(head, .3, .3, .3, '#151515', 0, .04, .04); box(head, .14, .1, .12, '#151515', 0, .22, -.02); // topete
  box(head, .08, .08, .2, '#2a2a2a', 0, 0, .28);
  for (const s of [-1, 1]) box(head, .05, .05, .04, '#111', s * .1, .08, .2);
  const legs = legs4(g, [[-.08, .44, 0], [.08, .44, 0]], .05, .44, '#2a2a2a');
  return { g, head, legs, h: 1.5 };
}
function makeCutia() {
  const g = new THREE.Group();
  box(g, .4, .4, .7, '#b0742e', 0, .48, 0); box(g, .36, .3, .2, '#c98a3a', 0, .5, -.4);
  const head = new THREE.Group(); head.position.set(0, .58, .4); g.add(head);
  box(head, .3, .28, .34, '#b0742e', 0, 0, .1); box(head, .18, .14, .12, '#c79a62', 0, -.06, .32);
  for (const s of [-1, 1]) { box(head, .06, .06, .05, '#111', s * .13, .06, .22); box(head, .08, .09, .04, '#8a5520', s * .11, .17, 0); }
  const legs = legs4(g, [[-.13, .3, .24], [.13, .3, -.26], [.13, .3, .24], [-.13, .3, -.26]], .1, .3, '#8a5520');
  return { g, head, legs, h: 1.2 };
}
function makeBugio() {
  const g = new THREE.Group();
  box(g, .5, .6, .46, '#a6451f', 0, .7, 0); box(g, .36, .34, .12, '#c96a2e', 0, .66, .26);
  const head = new THREE.Group(); head.position.set(0, 1.12, .08); g.add(head);
  box(head, .38, .34, .36, '#8a3516', 0, 0, 0); box(head, .26, .2, .12, '#2a1a12', 0, -.02, .2); box(head, .3, .14, .16, '#a6451f', 0, -.2, .12); // barba
  for (const s of [-1, 1]) box(head, .05, .05, .04, '#111', s * .08, .03, .27);
  for (const s of [-1, 1]) box(g, .14, .5, .14, '#8a3516', s * .32, .66, .06);
  const tail = new THREE.Group(); tail.position.set(0, .5, -.24); g.add(tail); box(tail, .1, .1, .7, '#8a3516', 0, 0, -.35);
  const legs = legs4(g, [[-.14, .4, .08], [.14, .4, .08]], .15, .4, '#8a3516');
  return { g, head, legs, tail, h: 1.9 };
}
function makePuma() {
  const g = new THREE.Group();
  const body = box(g, .58, .54, 1.5, '#c2a06a', 0, .76, 0); box(g, .5, .12, 1.3, '#d9c092', 0, .5, 0, false);
  const head = new THREE.Group(); head.position.set(0, .94, .8); g.add(head);
  box(head, .46, .4, .42, '#c2a06a', 0, 0, .12); box(head, .28, .18, .16, '#efe2c4', 0, -.1, .38); box(head, .1, .06, .04, '#3a2414', 0, -.03, .47, false);
  for (const s of [-1, 1]) { box(head, .12, .12, .08, '#8a6a3c', s * .16, .25, 0); box(head, .07, .07, .05, '#3a5a1c', s * .13, .07, .34); }
  const tail = new THREE.Group(); tail.position.set(0, .92, -.75); g.add(tail);
  box(tail, .11, .11, .9, '#c2a06a', 0, -.2, -.4); box(tail, .13, .13, .2, '#4a3520', 0, -.2, -.9);
  const legs = legs4(g, [[-.2, .5, .55], [.2, .5, -.55], [.2, .5, .55], [-.2, .5, -.55]], .17, .5, '#b08e58');
  return { g, head, legs, tail, body };
}
function makeMuda() {
  const g = new THREE.Group();
  box(g, .07, .5, .07, C.trunk, 0, .25, 0, false);
  box(g, .5, .07, .5, C.leaf2, 0, .5, 0, false); box(g, .3, .07, .3, C.leaf, 0, .6, 0, false);
  return g;
}

let trees = [], mudas = [], cair = 6, sceneRef;
function plantar(ctx, n) {
  const { pl, groundAt } = ctx;
  while (mudas.length < n) {
    const a = mudas.length * 1.9 + .6, x = pl.GRALHA.x + Math.cos(a) * 3.2, z = pl.GRALHA.z + Math.sin(a) * 3.2;
    const g = makeMuda(); g.position.set(x, groundAt(x, z), z); sceneRef.add(g); mudas.push(g);
  }
}

export default {
  id: 'araucarias', num: 8, nome: 'Araucárias', lema: 'o pinhão e a nascente',
  seed: 8181, rndSeed: 4242, saveKey: 'capi-araucarias',
  sky: { day: '#b9d3e0', dusk: '#e8a98a', night: '#10182a', water: '#2e5f6e' },
  water: { base: 3.4, amp: .1, period: 90, color: 0x4a9bb0 },
  fog: [22, 78],
  floorColor: '#4a3c2a',
  quests: { gralha: 0, cutia: 0, bugio: 0 },
  intro: 'A água da lagoa do bando anda chegando turva. Capi subiu o rio até a serra fria para ver a nascente.<br><small>Fale com a gralha-azul (E)</small>',
  respawnText: 'e acordou perto do pinheiro da gralha',
  winText: 'A nascente está limpa e fria. Então a sujeira entra no rio mais abaixo... lá onde brilham as luzes da cidade.',

  height(x, z, { fbm, clamp }) {
    let h = 6.2 + (95 - z) / 95 * 2.4 + fbm(x / 26, z / 26) * 5 + (fbm(x / 8 + 30, z / 8) - .5) * 1.4;
    if (h > 9.5) h = 9.5 + (h - 9.5) * 1.5; // cristas de pedra
    const dr = Math.abs(x - rioX(z)); if (dr < 6 && z > NASC.z) h = Math.min(h, 1.6 + dr * .95); // vale do rio
    const dn = Math.hypot(x - NASC.x, z - NASC.z); if (dn < NASC.r + 3) h = Math.min(h, 1.2 + dn / NASC.r * 3.4);
    const de = Math.min(x, z, 95 - x, 95 - z); if (de < 6) h = Math.min(h, 1 + de * .9);
    return clamp(Math.round(h), 1, 13);
  },
  blockColor(x, y, z, h, top) {
    if (top) return h <= 2 ? C.mud : h === 3 ? C.casc : h >= 13 ? C.stone : h >= 11 ? C.geada : C.grass;
    return y < h - 3 ? C.stone : (h <= 3 ? C.mud : C.dirt);
  },
  tuftColor: (rnd, x, z, ctx) => ctx.H[Math.floor(x)]?.[Math.floor(z)] >= 11 ? '#d6e6d0' : rnd() < .06 ? '#f1e6a0' : '#8fb866',

  places({ findLand }) {
    const SPAWN = findLand(58, 82, 5, 8);
    return {
      SPAWN,
      GRALHA: findLand(SPAWN.x + 4, SPAWN.z - 3, 5, 8),
      CUTIA: findLand(24, 56, 5, 9),
      BUGIO: findLand(76, 44, 5, 9),
      PUMA: findLand(26, 24, 6, 11),
      PINHA: findLand(14, 40, 5, 10),
      PISTAS: [findLand(74, 62, 5, 9), findLand(34, 34, 4, 7), findLand(NASC.x + 6, NASC.z + 3, 4, 6)],
    };
  },
  decorate(ctx) {
    const { H, SOLID, TREE, N, rnd, fbm, push, reserved } = ctx;
    trees = [];
    const araucaria = (x, z) => {
      const h = H[x][z], th = 5 + Math.floor(rnd() * 3);
      for (let y = h + 1; y <= h + th; y++) push(x, y, z, C.trunk);
      const cy = h + th, r = 2 + (rnd() < .4 ? 1 : 0);
      // copa em taça: um prato largo no alto e outro menor por cima
      for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
        const d = Math.hypot(dx, dz);
        if (d <= r + .3 && d > .5) push(x + dx, cy, z + dz, d > r - .8 ? C.leaf2 : C.leaf);
        if (d <= r - .7) push(x + dx, cy + 1, z + dz, C.leaf);
      }
      if (rnd() < .5) for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) push(x + dx, cy - 2, z + dz, C.leaf); // um andar de galhos mais baixo
      SOLID[x][z] = h + th + 2; TREE[x][z] = true;
    };
    for (let i = 0; i < 3200 && trees.length < 120; i++) {
      const x = 3 + Math.floor(rnd() * (N - 6)), z = 3 + Math.floor(rnd() * (N - 6));
      if (H[x][z] < 5 || H[x][z] > 11) continue;
      const dens = x < 40 && z < 50 ? .5 : .12 + fbm(x / 10 + 70, z / 10) * .22; // pinheiral fechado no noroeste
      if (rnd() > dens) continue;
      if (trees.some(t => Math.abs(t.x - x) < 4 && Math.abs(t.z - z) < 4)) continue;
      if (reserved.some(p => Math.hypot(p.x - x, p.z - z) < 4)) continue;
      trees.push({ x, z }); araucaria(x, z);
    }
    // xaxins (samambaias-gigantes) na beira do vale
    for (let i = 0, k = 0; i < 1500 && k < 40; i++) {
      const x = 3 + Math.floor(rnd() * (N - 6)), z = 3 + Math.floor(rnd() * (N - 6));
      if (H[x][z] < 4 || H[x][z] > 6 || TREE[x][z] || reserved.some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue;
      const h = H[x][z]; push(x, h + 1, z, '#4a3626'); push(x, h + 2, z, C.xaxim);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ctx.inMap(x + dx, z + dz)) push(x + dx, h + 2, z + dz, C.xaxim);
      SOLID[x][z] = h + 3; TREE[x][z] = true; k++;
    }
  },

  items: {
    pinhao: { n: 'Pinhão', e: '🌰', use: c => c.eat(16, 6) },
    mate: { n: 'Folha de erva-mate', e: '🍃', use: c => c.eat(6, 4) },
    capim: { n: 'Capim', e: '🌾', use: c => c.eat(18, 0) },
    pinha: { n: 'Pinha inteira', e: '🌲' },
  },
  itemMesh(type, g) {
    if (type === 'pinhao') { box(g, .14, .3, .14, '#8a4a22', 0, .15, 0); box(g, .1, .08, .1, '#e8d2a0', 0, .32, 0); }
    if (type === 'mate') { box(g, .06, .5, .06, '#5a4030', 0, .25, 0); for (let i = 0; i < 3; i++) box(g, .26, .06, .16, '#3f8a3a', (i - 1) * .14, .3 + i * .1, (i % 2) * .1 - .05); }
    if (type === 'capim') for (let i = 0; i < 4; i++) { const b = box(g, .08, .5, .08, '#b4d478', (i - 1.5) * .1, .25, (i % 2) * .1); b.rotation.z = (i - 1.5) * .25; }
    if (type === 'pinha') { box(g, .5, .5, .5, '#6f4a22', 0, .28, 0); box(g, .38, .12, .38, '#8a6030', 0, .56, 0); box(g, .56, .14, .56, '#5a3a18', 0, .26, 0); }
  },
  spawnItems({ rnd, N, H, okCell, spawnPickup, pl }) {
    for (let i = 0, k = 0; i < 3000 && k < 22; i++) { const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N); if (okCell(x, z, 5, 9)) { spawnPickup('capim', x + .5, H[x][z] + 1, z + .5); k++; } }
    for (let i = 0, k = 0; i < 600 && k < 12; i++) { const t = trees[Math.floor(rnd() * trees.length)]; const x = t.x + (rnd() < .5 ? -1 : 1), z = t.z + Math.floor(rnd() * 3) - 1; if (okCell(x, z, 4, 11)) { spawnPickup('pinhao', x + .5, H[x][z] + 1, z + .5); k++; } }
    for (let i = 0, k = 0; i < 3000 && k < 12; i++) { const x = 55 + Math.floor(rnd() * 36), z = 20 + Math.floor(rnd() * 50); if (okCell(x, z, 5, 9)) { spawnPickup('mate', x + .5, H[x][z] + 1, z + .5); k++; } } // erva-mate cresce à sombra, no leste
    spawnPickup('pinha', pl.PINHA.x, pl.PINHA.y, pl.PINHA.z, { quest: true });
  },
  pistas: { titulo: 'Siga a água até a nascente', rotulo: 'Sinal da nascente', verbo: 'examinar', desc: ['água clara correndo entre as pedras', 'xaxim encharcado de neblina', 'olho-d\'água brotando do chão'], pos: c => c.pl.PISTAS },

  npcs: ({ pl }) => [
    { id: 'gralha', name: 'Dona Gralha-Azul', model: makeGralha(), pos: pl.GRALHA, yaw: Math.PI, ready: c => c.countItem('pinhao') >= 4, update: (m, c) => { m.head.rotation.y = Math.sin(c.tWorld * 1.3) * .5; } },
    { id: 'cutia', name: 'Tico, a cutia', model: makeCutia(), pos: pl.CUTIA, yaw: Math.PI / 2, ready: c => c.countItem('pinha') > 0, update: (m, c) => { m.head.rotation.x = Math.max(0, Math.sin(c.tWorld * 3)) * .25; } },
    { id: 'bugio', name: 'Seu Bugio', model: makeBugio(), pos: pl.BUGIO, yaw: -Math.PI / 2, ready: c => c.countItem('mate') >= 3, update: (m, c) => { m.tail.rotation.y = Math.sin(c.tWorld) * .5; } },
  ],
  predator: ({ pl }) => ({ model: makePuma(), pos: pl.PUMA, warn: 'Uma onça-parda! Corra para o rio!' }),

  dialogs(ctx) {
    const { S, toast, countItem, removeItem, addXP, reveal } = ctx;
    return {
      gralha: () => {
        const q = S.q.gralha;
        if (q === 0) return ['Craaa! Capivara aqui em cima, no frio? Procurando a nascente... eu sei o caminho. Mas o inverno vem aí e preciso encher minha despensa. Traga 4 pinhões: eles caem das araucárias quando a pinha amadurece.', [['Aceitar', () => { S.q.gralha = 1; toast('Missão: Despensa da gralha'); }], ['Agora não', null, 1]]];
        if (q === 1 && countItem('pinhao') >= 4) return ['Que beleza! Enterro um aqui, outro ali... e sempre esqueço de alguns. Dos esquecidos nasce pinheiro novo: é assim que a mata anda. A água limpa corre entre as pedras, a leste do rio. Olhe a luz!', [['Obrigada!', () => { removeItem('pinhao', 4); S.q.gralha = 2; addXP(60); reveal(0, 18); plantar(ctx, 4); }]]];
        if (q === 1) return [`Pinhões: ${countItem('pinhao')}/4. Fique embaixo das araucárias e escute: ploc! é pinha madura caindo.`, [['Tá bom', null]]];
        return ['Viu as mudinhas? Daqui a uns quinze anos dão pinha. Uma araucária pode viver mais de duzentos.', [['Até mais', null]]];
      },
      cutia: () => {
        const q = S.q.cutia;
        if (q === 0) return ['Ai, ai, ai. Enterrei uma pinha inteira no pinheiral do oeste e não lembro onde. Cutia é assim: guarda comida no chão para o inverno. Acha para mim? Cuidado: a onça-parda anda por lá.', [['Aceitar', () => { S.q.cutia = 1; toast('Missão: A pinha da cutia'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('pinha')) return ['Minha pinha! Mais de cem pinhões aí dentro. Em troca: no vale, onde a neblina encosta, os xaxins vivem encharcados. É sinal de nascente por perto.', [['Valeu!', () => { removeItem('pinha', 1); S.q.cutia = 2; addXP(60); reveal(1, 18); }]]];
        if (q === 1) return ['A pinha está no pinheiral fechado do oeste, onde as araucárias crescem juntinhas.', [['Tá bom', null]]];
        return ['Meus dentes abrem a casca do pinhão que quase ninguém consegue abrir.', [['Até mais', null]]];
      },
      bugio: () => {
        const q = S.q.bugio;
        if (q === 0) return ['ROOONC! Desculpe, é meu jeito de dizer bom-dia: meu ronco se escuta a quilômetros. Com essa geada, só folha me esquenta a barriga. Traz 3 folhas de erva-mate? O arbusto cresce na sombra dos pinheiros, aqui no leste.', [['Aceitar', () => { S.q.bugio = 1; toast('Missão: Folhas para o bugio'); }], ['Sair', null, 1]]];
        if (q === 1 && countItem('mate') >= 3) return ['Erva-mate fresquinha! A mesma folha do chimarrão dos humanos. Do alto do pinheiro eu vejo tudo: a água brota do chão lá no norte, num olho-d\'água cercado de pedra.', [['Oba!', () => { removeItem('mate', 3); S.q.bugio = 2; addXP(60); reveal(2, 18); }]]];
        if (q === 1) return [`Erva-mate: ${countItem('mate')}/3. Procure arbustos baixos de folha verde-escura.`, [['Tá bom', null]]];
        return ['Onde a mata fica em pé, a nascente não seca. Lembre disso lá embaixo.', [['Até mais', null]]];
      },
    };
  },
  questLines: ({ S, countItem }) => [
    [S.q.gralha, 'Despensa da gralha', `pinhões ${Math.min(4, countItem('pinhao'))}/4`],
    [S.q.cutia, 'A pinha da cutia', countItem('pinha') ? 'leve ao Tico' : 'procure no pinheiral do oeste'],
    [S.q.bugio, 'Folhas para o bugio', `erva-mate ${Math.min(3, countItem('mate'))}/3`],
  ],
  topText: ({ dayT, P }) => `${dayT > .75 || dayT < .22 ? '❄ geada' : '🌫 neblina'} · ${P.pos.y >= 10 ? 'alto da serra' : P.pos.y < 5 ? 'vale do rio' : 'pinheiral'}`,

  init(ctx) { sceneRef = ctx.scene; mudas = []; cair = 6; },
  // pinhas maduras caem perto da Capi
  update(ctx, dt) {
    const { P, H, rnd, pickups, spawnPickup, okCell, toast, tWorld } = ctx;
    cair -= dt; if (cair > 0) return; cair = 5 + rnd() * 5;
    const perto = trees.filter(t => Math.hypot(t.x - P.pos.x, t.z - P.pos.z) < 14); if (!perto.length) return;
    if (pickups.filter(p => p.type === 'pinhao' && p.alive).length >= 18) return;
    const t = perto[Math.floor(rnd() * perto.length)], x = t.x + (rnd() < .5 ? -1 : 1), z = t.z + Math.floor(rnd() * 3) - 1;
    if (!okCell(x, z, 4, 12)) return;
    const y = H[x][z] + 1, morto = pickups.find(p => p.type === 'pinhao' && !p.alive);
    if (morto) { Object.assign(morto, { x: x + .5, y, z: z + .5, alive: true }); morto.m.position.set(x + .5, y, z + .5); morto.m.visible = true; }
    else spawnPickup('pinhao', x + .5, y, z + .5);
    if (tWorld > 20) toast('Ploc! Caiu um pinhão por perto', 1200);
  },
  saveState: () => ({ mudas: mudas.length }),
  loadState(ctx, cs) {
    const { S, countItem, pickups } = ctx;
    if (S.q.cutia === 2 || countItem('pinha')) { const c = pickups.find(p => p.quest); c.alive = false; c.m.visible = false; }
    if (S.q.gralha === 2) plantar(ctx, 4);
  },
};
