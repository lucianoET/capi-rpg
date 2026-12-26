// Motor do CAPI: mundo voxel, Capi, câmera, HUD, save. Cada capítulo (chapters/*.js)
// entra com terreno, cores, NPCs, diálogos, itens e mecânicas próprias via ganchos.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { CHAPTERS } from './chapters/index.js';
import { gatilhos, desbloquear, porId, carregar as fichasTidas, montarDiario } from './diario.js';
import { LENDAS } from './conteudo/lendas.js';
import { montarToque } from './toque.js';

// ================= utilidades =================
export const $ = id => document.getElementById(id);
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function makeNoise(seed) {
  const hash = (x, z) => { let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(seed, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const vnoise = (x, z) => {
    const xi = Math.floor(x), zi = Math.floor(z), u = sstep(0, 1, x - xi), v = sstep(0, 1, z - zi);
    const a = hash(xi, zi), b = hash(xi + 1, zi), c = hash(xi, zi + 1), d = hash(xi + 1, zi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, z) => vnoise(x, z) * .6 + vnoise(x * 2, z * 2) * .28 + vnoise(x * 4, z * 4) * .12;
  return { hash, fbm };
}

// ================= modelos compartilhados =================
const matCache = {};
export const mat = c => matCache[c] || (matCache[c] = new THREE.MeshLambertMaterial({ color: c }));
// materiais das peças dos bichos: cor × sombreado por vértice (mais escuro embaixo, como pelo de verdade)
const matVCache = {};
const matV = c => matVCache[c] || (matVCache[c] = new THREE.MeshLambertMaterial({ color: c, vertexColors: true }));
const escuro = (c, k = .72) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
// peça de um modelo: caixa com as quinas chanfradas; peças miúdas (olhos, narinas) ficam retas
export function box(p, w, h, d, c, x, y, z, shadow = true) {
  const mn = Math.min(w, h, d), geo = mn >= .1 ? new RoundedBoxGeometry(w, h, d, 1, Math.min(mn * .28, .09)) : new THREE.BoxGeometry(w, h, d);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { const k = .8 + .2 * clamp(pos.getY(i) / h + .5, 0, 1); col[i * 3] = col[i * 3 + 1] = col[i * 3 + 2] = k; }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, matV(c));
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m);
  if (c === '#111' && Math.max(w, h, d) <= .11) { // olho: ganha um brilho
    const b = new THREE.Mesh(new THREE.BoxGeometry(w * .3, h * .3, d * .2), brilho); b.position.set((x < 0 ? -1 : 1) * w * .2, h * .22, d * .5); m.add(b);
  }
  return m;
}
const brilho = new THREE.MeshBasicMaterial({ color: '#ffffff' });
// pernas: cada uma ganha pata (ou pé de ave, se for fina e comprida)
export function legs4(g, pts, w, h, c) {
  return pts.map(([x, y, z]) => {
    const l = new THREE.Group(); l.position.set(x, y, z); g.add(l); box(l, w, h, w, c, 0, -h / 2, 0);
    if (w <= .09 && h >= .35) { box(l, w * 2.6, .035, w * 3.4, escuro(c, .85), 0, -h + .018, w * 1.1, false); box(l, w * 1.5, w * 1.5, w * 1.5, escuro(c, .85), 0, -h * .5, 0, false); } // pé e joelho de ave
    else if (w >= .1) box(l, w * 1.12, Math.min(h * .26, .12), w * 1.2, escuro(c), 0, -h + Math.min(h * .13, .06), w * .06, false);
    return l;
  });
}
export function animLegs(legs, phase, amt) {
  legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i % 2 ? Math.PI : 0)) * .7 * amt; });
}
const luzCache = new Map();
const matLuz = m => luzCache.get(m) || (luzCache.set(m, Object.assign(m.clone(), { emissive: m.color.clone(), emissiveIntensity: .28 })), luzCache.get(m));
// a capivara: usada pela Capi e pelo bando. Pisca, mexe as orelhas e respira sozinha (animCapis).
const CAPIS = [];
export function makeCapi(heroi = false) {
  const g = new THREE.Group(), pelo = '#e6b078', claro = '#f2c890', esc = '#cf945f', marrom = '#4a2a1c';
  const body = new THREE.Group(); g.add(body);
  box(body, .66, .6, .8, pelo, 0, .62, -.05);
  box(body, .58, .5, .12, pelo, 0, .6, -.48); // anca
  box(body, .68, .12, .82, esc, 0, .37, -.05, false); // barra mais escura embaixo
  box(body, .46, .36, .08, claro, 0, .58, .37, false); // peito claro
  const head = new THREE.Group(); head.position.set(0, .94, .36); g.add(head);
  box(head, .6, .52, .52, pelo, 0, 0, .1);
  box(head, .4, .34, .26, esc, 0, -.07, .45); // focinho grande
  box(head, .02, .13, .02, '#8a5636', 0, -.08, .582, false); box(head, .16, .025, .02, '#8a5636', 0, -.16, .582, false);
  const ears = [], lids = [];
  for (const s of [-1, 1]) {
    box(head, .045, .055, .02, marrom, s * .1, .03, .582, false); // narinas
    box(head, .13, .018, .018, '#1a1a1a', s * .25, -.05, .5, false).rotation.z = s * .22; box(head, .13, .018, .018, '#1a1a1a', s * .25, -.11, .5, false).rotation.z = -s * .15; // bigodes
    box(head, .016, .17, .19, '#fff', s * .3, .06, .14, false); box(head, .02, .17, .13, marrom, s * .302, .06, .17, false); // olho de lado
    const b = new THREE.Mesh(new THREE.BoxGeometry(.012, .04, .04), brilho); b.position.set(s * .314, .11, .205); head.add(b);
    const lid = new THREE.Group(); lid.position.set(s * .31, .15, .14); head.add(lid); box(lid, .04, .18, .21, pelo, 0, -.09, 0, false); lid.scale.y = .01; lids.push(lid);
    const ear = new THREE.Group(); ear.position.set(s * .3, .2, -.06); head.add(ear); box(ear, .18, .19, .09, esc, 0, .07, 0); box(ear, .1, .11, .02, '#c98a7a', 0, .07, .047, false); ears.push(ear);
  }
  if (heroi) {
    box(body, .62, .06, .2, '#7fc0dc', 0, .68, .34, false); box(body, .02, .07, .02, '#9aa3a8', 0, .62, .425, false); // coleira
    box(body, .1, .07, .03, '#2f8fc4', -.01, .55, .43, false); box(body, .04, .05, .03, '#2f8fc4', .06, .55, .43, false); // peixinho
    box(body, .5, .32, .4, '#9a5a3a', 0, 1.07, -.2); box(body, .52, .05, .42, '#7c4528', 0, 1.2, -.2, false); // mochila
    box(body, .7, .62, .06, '#b06a3c', 0, .62, -.02, false); // alça
    box(body, .14, .22, .3, '#c07a4c', -.4, .7, -.22);
    for (const [z, r] of [[-.14, -.3], [-.3, .25]]) { const c = new THREE.Group(); c.position.set(-.4, .78, z); c.rotation.x = r; body.add(c); box(c, .03, .34, .03, '#a8742c', 0, .17, 0, false); box(c, .04, .04, .18, '#9aa3a8', 0, .33, 0, false); }
  }
  const legs = legs4(g, [[-.2, .32, .26], [.2, .32, -.34], [.2, .32, .26], [-.2, .32, -.34]], .18, .32, '#d9a068');
  const m = { g, head, legs, body, ears, lids, ph: Math.random() * 9, blink: 2 + Math.random() * 4, twitch: 3 + Math.random() * 5 };
  g.traverse(o => { if (o.material?.isMeshLambertMaterial) o.material = matLuz(o.material); }); // pelagem clara mesmo na sombra
  CAPIS.push(m); return m;
}
function animCapis(t, dt) {
  for (const c of CAPIS) {
    if (!c.g.visible) continue;
    c.blink -= dt; if (c.blink < -.14) c.blink = 2.5 + Math.random() * 4;
    const fechado = c.blink < 0 ? Math.sin(-c.blink / .14 * Math.PI) : 0; c.lids.forEach(l => { l.scale.y = Math.max(.01, fechado); });
    c.twitch -= dt; if (c.twitch < -.4) c.twitch = 3 + Math.random() * 6;
    const tw = c.twitch < 0 ? Math.sin(-c.twitch / .4 * Math.PI * 3) * .35 : 0; c.ears.forEach((e, i) => { e.rotation.z = (i ? -1 : 1) * (.12 + tw); });
    c.body.scale.y = 1 + Math.sin(t * 2.2 + c.ph) * .018;
  }
}

const KEYP = 'capi-progresso';
export const loadProgress = () => { try { return JSON.parse(localStorage.getItem(KEYP)) || { max: 1 }; } catch { return { max: 1 }; } };

// ================= motor =================
export function run(ch) {
  window.addEventListener('error', e => { $('err').textContent = e.message; });
  document.title = `CAPI — ${ch.nome}`;
  const { hash, fbm } = makeNoise(ch.seed);
  let rs = ch.rndSeed; const rnd = () => (rs = (Math.imul(rs, 1664525) + 1013904223) >>> 0) / 4294967296;

  // ---- renderer / cena ----
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  document.body.prepend(renderer.domElement);
  // qualidade: 'alto' = bloom + gradação + sombra 2048; 'baixo' = render direto (G alterna; cai sozinho se o fps for baixo)
  const GFX = { alto: localStorage.getItem('capi-gfx') !== 'baixo', auto: !localStorage.getItem('capi-gfx') };
  const SKY = Object.fromEntries(Object.entries(ch.sky).map(([k, v]) => [k, new THREE.Color(v)]));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY.day.getHex(), 35, 115);
  scene.background = SKY.day.clone();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  // céu em degradê: zênite → horizonte, disco do sol/lua, estrelas à noite
  const skyU = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 } };
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(360, 24, 12), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol; uniform float uNight; varying vec3 vD;
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); float t = pow(clamp(d.y, 0., 1.), .55);
        vec3 c = mix(uHor, uTop, t);
        float s = max(dot(d, uSun), 0.);
        c += uSunCol * (pow(s, 900.) * 6. + pow(s, 40.) * .35 + pow(s, 6.) * .12);
        vec2 g = floor(d.xz / (abs(d.y) + .25) * 60.); float st = step(.992, h21(g)) * uNight * step(.05, d.y);
        c += vec3(st) * (.6 + .4 * h21(g + 7.));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace(/#include/g, '\n#include'),
  }));
  skyDome.renderOrder = -10; skyDome.frustumCulled = false; scene.add(skyDome);
  // pós-processamento: bloom suave + saturação/vinheta
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(innerWidth, innerHeight, { type: THREE.HalfFloatType, samples: 4 }));
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), .32, .7, .9));
  composer.addPass(new OutputPass());
  composer.addPass(new ShaderPass({ // gradação já em espaço de tela: um pouco mais de cor e contraste, vinheta leve
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.2126, .7152, .0722));
        c.rgb = mix(vec3(l), c.rgb, 1.1); c.rgb = mix(c.rgb, c.rgb * c.rgb * (3. - 2. * c.rgb), .18);
        vec2 q = vUv - .5; c.rgb *= 1. - dot(q, q) * .38; gl_FragColor = c; }`,
  }));
  function applyGfx() {
    const pr = Math.min(devicePixelRatio, GFX.alto ? 2 : 1);
    renderer.setPixelRatio(pr); renderer.setSize(innerWidth, innerHeight);
    composer.setPixelRatio(pr); composer.setSize(innerWidth, innerHeight);
  }
  applyGfx();
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); applyGfx(); });
  const hemi = new THREE.HemisphereLight(0xbfe3ff, 0x8a7350, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(GFX.alto ? 2048 : 1024, GFX.alto ? 2048 : 1024);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---- contexto compartilhado com o capítulo ----
  const N = 96;
  const H = [], SOLID = [], TREE = [], TOP = [];
  const ctx = { THREE, scene, box, mat, legs4, animLegs, rnd, fbm, hash, clamp, lerp, N, H, SOLID, TREE, TOP, WL: ch.water.base, tWorld: 0, dayT: .3 };
  const inMap = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
  // relevo fino: cada bloco do capítulo vira F×F×F voxels; HF guarda o topo do terreno em 1/F de bloco.
  // Onde o capítulo ergueu um obstáculo (árvore, cerca), vale o SOLID dele.
  const F = 3, NF = N * F;
  let HF = null;
  const groundAt = (px, pz) => {
    const x = Math.floor(px), z = Math.floor(pz); if (!inMap(x, z)) return 99;
    const s = SOLID[x][z];
    return HF && s === H[x][z] + 1 ? HF[Math.floor(px * F) * NF + Math.floor(pz * F)] / F : s;
  };
  Object.assign(ctx, { inMap, groundAt });

  // ---- terreno ----
  for (let x = 0; x < N; x++) {
    H[x] = []; SOLID[x] = []; TREE[x] = []; TOP[x] = [];
    for (let z = 0; z < N; z++) { H[x][z] = clamp(Math.round(ch.height(x, z, ctx)), 1, 16); SOLID[x][z] = H[x][z] + 1; TREE[x][z] = false; TOP[x][z] = -1; }
  }
  const reserved = [];
  function findLand(tx, tz, minH = 5, maxH = 9) {
    for (let r = 0; r < 30; r++) for (let dx = -r; dx <= r; dx++) for (let dz = -r; dz <= r; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
      const x = Math.round(tx) + dx, z = Math.round(tz) + dz;
      if (!inMap(x, z) || H[x][z] < minH || H[x][z] > maxH) continue;
      if (reserved.some(p => Math.hypot(p.x - x, p.z - z) < 3)) continue;
      reserved.push({ x, z }); return { x: x + .5, z: z + .5, y: H[x][z] + 1 };
    }
    return { x: tx, z: tz, y: 10 };
  }
  ctx.findLand = findLand; ctx.reserved = reserved;
  ctx.pl = ch.places(ctx); // locais fixos: ctx.pl.SPAWN, NPCs, pistas...
  const SPAWN = ctx.pl.SPAWN;

  const blocks = [];
  const OCC = new Set(); // blocos acima do terreno (copas, cupinzeiros) para colisão da câmera
  const push = (x, y, z, c) => { blocks.push(x, y, z, c); if (inMap(x, z) && y > H[x][z]) OCC.add(x + ',' + y + ',' + z); };
  ctx.push = push; ctx.OCC = OCC;
  for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
    const h = H[x][z];
    let mn = h;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mn = Math.min(mn, inMap(x + dx, z + dz) ? H[x + dx][z + dz] : 0);
    for (let y = Math.max(0, Math.min(mn + 1, h)); y <= h; y++) {
      if (y === h) TOP[x][z] = blocks.length / 4;
      push(x, y, z, ch.blockColor(x, y, z, h, y === h, ctx));
    }
  }
  ctx.okCell = (x, z, a, b) => inMap(x, z) && H[x][z] >= a && H[x][z] <= b && !TREE[x][z];
  const nTerr = blocks.length / 4;
  ch.decorate(ctx); // árvores, ninhos, cupinzeiros...
  // topo fino do terreno (vale para a colisão e para a malha de perto): a borda de cada célula desce 1/F se o
  // vizinho é mais baixo e sobe 1/F se é mais alto, então um degrau de 1 bloco vira três degraus pequenos.
  // O miolo da célula nunca muda, então o que o capítulo põe no centro dela continua apoiado no chão.
  {
    HF = new Uint8Array(NF * NF);
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const h = H[x][z], livre = !TREE[x][z] && SOLID[x][z] === h + 1;
      for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) {
        let adj = 0; const dx = a - 1, dz = b - 1;
        if (livre && (dx || dz)) {
          let lo = false, hi = false;
          for (const [ex, ez] of dx && dz ? [[dx, 0], [0, dz], [dx, dz]] : [[dx, dz]]) { const nh = inMap(x + ex, z + ez) ? H[x + ex][z + ez] : h; if (nh < h) lo = true; else if (nh > h) hi = true; }
          adj = lo === hi ? 0 : lo ? -1 : 1;
        }
        HF[(x * F + a) * NF + z * F + b] = (h + 1) * F + adj;
      }
    }
  }
  // malha do terreno na resolução FR (FR = F: voxels finos, de perto; FR = 1: blocos inteiros, de longe)
  const buildTerrain = FR => {
    const F = FR, NF = N * F, n = blocks.length / 4, MG = 4, FW = (N + 2 * MG) * F, FH = 38 * F;
    const topAt = (i, j) => FR === 1 ? H[i][j] + 1 : HF[i * NF + j];
    // 2. grade fina de voxels (índice de cor + 1; 0 = vazio)
    const grid = new Uint8Array(FW * FW * FH), O0 = MG * F, G = (i, j, k) => (i + O0) + (j + O0) * FW + k * FW * FW;
    const pal = [], palIdx = new Map();
    const PAL = c => { let i = palIdx.get(c); if (i === undefined) { i = Math.min(pal.length, 254); palIdx.set(c, i); if (pal.length < 255) pal.push(new THREE.Color(c)); } return i + 1; };
    const yMin = (x, z) => { const h = H[x][z]; let mn = h; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) mn = Math.min(mn, inMap(x + dx, z + dz) ? H[x + dx][z + dz] : 0); return Math.max(0, Math.min(mn + 1, h)); };
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const h = H[x][z], y0 = yMin(x, z), cols = [];
      for (let y = 0; y <= h; y++) cols.push(PAL(blocks[(TOP[x][z] - (h - Math.max(y, y0))) * 4 + 3]));
      for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) {
        const tf = topAt(x * F + a, z * F + b);
        for (let k = 0; k < tf; k++) grid[G(x * F + a, z * F + b, k)] = cols[Math.min(Math.floor(k / F), h)];
      }
    }
    // decoração (copas, troncos, cactos...): quinas e arestas expostas são removidas, para arredondar
    const K = (x, y, z) => (x + 32) + (z + 32) * 256 + (y + 8) * 65536, deco = new Set(), fine = [];
    const cs = (x, y, z) => (inMap(x, z) && y <= H[x][z]) || deco.has(K(x, y, z));
    const dlist = [];
    for (let i = nTerr; i < n; i++) {
      const x = blocks[i * 4], y = blocks[i * 4 + 1], z = blocks[i * 4 + 2], k = K(x, y, z);
      if (x < -MG || z < -MG || x >= N + MG || z >= N + MG || y < 0 || y >= 38 || deco.has(k) || (inMap(x, z) && y <= H[x][z])) continue;
      deco.add(k); dlist.push(i);
    }
    for (const i of dlist) {
      const x = blocks[i * 4], y = blocks[i * 4 + 1], z = blocks[i * 4 + 2], c = PAL(blocks[i * 4 + 3]);
      const ex = F > 1 ? [cs(x - 1, y, z), 1, cs(x + 1, y, z)] : [1], ey = F > 1 ? [cs(x, y - 1, z), 1, cs(x, y + 1, z)] : [1], ez = F > 1 ? [cs(x, y, z - 1), 1, cs(x, y, z + 1)] : [1];
      for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) for (let d = 0; d < F; d++) {
        if (F > 1 && (ex[a] ? 0 : 1) + (ey[d] ? 0 : 1) + (ez[b] ? 0 : 1) >= 2) continue;
        const gi = G(x * F + a, z * F + b, y * F + d); if (grid[gi]) continue;
        grid[gi] = c; fine.push(x * F + a, z * F + b, y * F + d);
      }
    }
    // 3. malha: só faces visíveis, com oclusão de ambiente por vértice
    const S = (i, j, k) => k < 0 ? 1 : i < -O0 || j < -O0 || i >= FW - O0 || j >= FW - O0 || k >= FH ? 0 : grid[G(i, j, k)];
    const FACES = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    const CORN = [[-1, -1], [1, -1], [1, 1], [-1, 1]], SHADE = [.52, .7, .86, 1], ao = [0, 0, 0, 0];
    // a malha é partida em pedaços de CHK×CHK células: só se desenha o que está na tela e dentro da névoa
    const CHK = 16, NC = Math.ceil(N / CHK), U = 1 / F;
    const cks = Array.from({ length: NC * NC }, (_, q) => ({ pos: [], nor: [], colA: [], shA: [], topA: [], idx: [], cx: (Math.floor(q / NC) + .5) * CHK, cz: (q % NC + .5) * CHK }));
    const ckOf = (x, z) => cks[clamp(Math.floor(x / CHK), 0, NC - 1) * NC + clamp(Math.floor(z / CHK), 0, NC - 1)];
    // i,j,k = voxel fino (x, z, y); a grade usa (x, z, y), a malha usa (x, y, z)
    function emit(i, j, k, top, ck) {
      const c = pal[grid[G(i, j, k)] - 1], { pos, nor, colA, shA, topA, idx } = ck;
      const sv = (1 + (hash(Math.floor(i / F) + Math.floor(k / F) * 13, Math.floor(j / F) * 3) - .5) * .13) * (1 + (hash(i * 5 + k * 3, j * 7 + k) - .5) * .15);
      for (const [nn, u, v] of FACES) {
        const ax = i + nn[0], ay = k + nn[1], az = j + nn[2];
        if (S(ax, az, ay)) continue;
        const v0 = pos.length / 3;
        for (let q = 0; q < 4; q++) {
          const su = CORN[q][0], sw = CORN[q][1];
          const s1 = S(ax + u[0] * su, az + u[2] * su, ay + u[1] * su) ? 1 : 0, s2 = S(ax + v[0] * sw, az + v[2] * sw, ay + v[1] * sw) ? 1 : 0;
          const sc = S(ax + u[0] * su + v[0] * sw, az + u[2] * su + v[2] * sw, ay + u[1] * su + v[1] * sw) ? 1 : 0;
          const sh = SHADE[s1 && s2 ? 0 : 3 - s1 - s2 - sc]; ao[q] = sh;
          pos.push((i + .5 + (nn[0] + u[0] * su + v[0] * sw) * .5) * U, (k + .5 + (nn[1] + u[1] * su + v[1] * sw) * .5) * U, (j + .5 + (nn[2] + u[2] * su + v[2] * sw) * .5) * U);
          nor.push(nn[0], nn[1], nn[2]); colA.push(c.r * sh * sv, c.g * sh * sv, c.b * sh * sv); shA.push(sh * sv); topA.push(top);
        }
        if (ao[0] + ao[2] >= ao[1] + ao[3]) idx.push(v0, v0 + 1, v0 + 2, v0, v0 + 2, v0 + 3); else idx.push(v0 + 1, v0 + 2, v0 + 3, v0 + 1, v0 + 3, v0);
      }
    }
    const vStart = new Uint32Array(N * N), vCount = new Uint32Array(N * N);
    const topF = (i, j) => i < 0 || j < 0 || i >= NF || j >= NF ? F : topAt(i, j);
    for (let x = 0; x < N; x++) for (let z = 0; z < N; z++) {
      const ck = ckOf(x, z), h = H[x][z]; vStart[x * N + z] = ck.pos.length / 3;
      for (let a = 0; a < F; a++) for (let b = 0; b < F; b++) {
        const i = x * F + a, j = z * F + b, tf = topAt(i, j);
        const k0 = Math.max(0, Math.min(tf - 1, topF(i + 1, j), topF(i - 1, j), topF(i, j + 1), topF(i, j - 1)));
        for (let k = k0; k < tf; k++) emit(i, j, k, k >= h * F ? 1 : 0, ck);
      }
      vCount[x * N + z] = ck.pos.length / 3 - vStart[x * N + z];
    }
    for (let q = 0; q < fine.length; q += 3) emit(fine[q], fine[q + 1], fine[q + 2], 0, ckOf(Math.floor(fine[q] / F), Math.floor(fine[q + 1] / F)));
    const matT = new THREE.MeshLambertMaterial({ vertexColors: true });
    const chunks = cks.map(c => {
      if (!c.idx.length) return null;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(c.nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(c.colA, 3)); geo.setIndex(c.idx);
      const m = new THREE.Mesh(geo, matT); m.castShadow = m.receiveShadow = true; scene.add(m);
      return (c.out = { m, color: geo.attributes.color, shade: Float32Array.from(c.shA), top: Uint8Array.from(c.topA), cx: c.cx, cz: c.cz, dirty: 0, lo: 0, hi: 0, ranges: 0 });
    });
    return { chunks, of: (x, z) => ckOf(x, z).out, vStart, vCount };
  };
  const LOD = [buildTerrain(F), buildTerrain(1)]; // [perto, longe]

  // recolore o topo de uma célula (queimada, rebrota, geada...)
  const tmpCol = new THREE.Color();
  ctx.setTop = (x, z, c) => {
    tmpCol.set(c);
    for (const L of LOD) {
      const t = L.of(x, z), v0 = L.vStart[x * N + z], k = L.vCount[x * N + z]; if (!t || !k) continue;
      const ca = t.color, sh = t.shade, tp = t.top;
      for (let v = v0; v < v0 + k; v++) if (tp[v]) ca.setXYZ(v, tmpCol.r * sh[v], tmpCol.g * sh[v], tmpCol.b * sh[v]);
      if (!t.dirty) { t.lo = v0; t.hi = v0 + k; } else { t.lo = Math.min(t.lo, v0); t.hi = Math.max(t.hi, v0 + k); }
      t.dirty = 1; if (++t.ranges <= 24) ca.addUpdateRange(v0 * 3, k * 3);
    }
  };
  const allChunks = LOD.flatMap(L => L.chunks.filter(Boolean));
  const flushTerrain = () => {
    for (const t of allChunks) {
      if (!t.dirty) continue; const ca = t.color;
      if (t.ranges > 24) { ca.clearUpdateRanges(); ca.addUpdateRange(t.lo * 3, (t.hi - t.lo) * 3); }
      ca.needsUpdate = true; t.dirty = t.ranges = 0;
    }
  };
  // no modo leve o terreno não projeta sombra e o detalhe fino fica só bem perto
  const gfxTerrain = () => allChunks.forEach(t => { t.m.castShadow = GFX.alto; });
  gfxTerrain();
  // horizonte: morros em blocos grandes fora do mapa, para o mundo não acabar na borda
  {
    const G = 4, R = 64, list = [];
    for (let x = -R; x < N + R; x += G) for (let z = -R; z < N + R; z += G) {
      if (x >= 0 && z >= 0 && x < N && z < N) continue;
      const cx = clamp(x + G / 2, 1, N - 2), cz = clamp(z + G / 2, 1, N - 2), d = Math.max(-x - G, x - N, -z - G, z - N, 0);
      const eh = H[Math.floor(cx)][Math.floor(cz)], h = eh <= ch.water.base && !ch.water.none ? eh : eh + d * (.05 + fbm(x / 26 + 5, z / 26) * .28);
      list.push(x, z, h, ch.blockColor(Math.floor(cx), eh, Math.floor(cz), eh, true, ctx));
    }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(G, 1, G), new THREE.MeshLambertMaterial({ color: 0xffffff }), list.length / 4);
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion();
    for (let i = 0; i < list.length / 4; i++) {
      const h = Math.round(list[i * 4 + 2]) + 1;
      m4.compose(new THREE.Vector3(list[i * 4] + G / 2, h / 2, list[i * 4 + 1] + G / 2), q, new THREE.Vector3(1, h, 1)); im.setMatrixAt(i, m4);
      im.setColorAt(i, col.set(list[i * 4 + 3]).offsetHSL(0, -.06, (hash(list[i * 4], list[i * 4 + 1]) - .5) * .06));
    }
    scene.add(im);
  }
  // tufos decorativos
  const windU = { value: 0 };
  {
    const tufts = 2600, tm = new THREE.MeshLambertMaterial({ color: 0xffffff });
    tm.onBeforeCompile = sh => {
      sh.uniforms.uTime = windU;
      sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float sw = sin(uTime * 1.9 + instanceMatrix[3].x * .7 + instanceMatrix[3].z * .5) * .16 * (position.y + .25);
        transformed.x += sw; transformed.z += sw * .6;`);
    };
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(.09, .5, .09), tm, tufts);
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let i = 0, tries = 0;
    while (i < tufts && tries++ < 40000) {
      const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N);
      if (H[x][z] < 4 || H[x][z] > 9 || TREE[x][z] || SOLID[x][z] > H[x][z] + 1) continue;
      const s = .6 + rnd() * 1.3; q.setFromEuler(e.set((rnd() - .5) * .3, rnd() * 3, (rnd() - .5) * .3));
      const tx = x + rnd(), tz = z + rnd(); m4.compose(new THREE.Vector3(tx, groundAt(tx, tz) + .2 * s, tz), q, new THREE.Vector3(1, s, 1));
      im.setMatrixAt(i, m4);
      col.set(ch.tuftColor(rnd, x, z, ctx)).offsetHSL(0, 0, (rnd() - .5) * .1);
      im.setColorAt(i++, col);
    }
    im.count = i; im.receiveShadow = true; scene.add(im);
  }
  // fundo e água
  {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), mat(ch.floorColor || '#5d5038'));
    floor.rotation.x = -Math.PI / 2; floor.position.set(N / 2, .9, N / 2); scene.add(floor);
  }
  // água: raso turquesa → fundo escuro, espuma em blocos na margem, brilhos; profundidade vem de uma textura de alturas
  const hTex = (() => {
    const d = new Uint8Array(NF * NF); for (let z = 0; z < NF; z++) for (let x = 0; x < NF; x++) d[z * NF + x] = HF[x * NF + z];
    const t = new THREE.DataTexture(d, NF, NF, THREE.RedFormat); t.needsUpdate = true; return t;
  })();
  const wCol = new THREE.Color(ch.water.color);
  const waterU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    uTime: { value: 0 }, uH: { value: null }, uN: { value: NF }, uDay: { value: 1 },
    uDeep: { value: wCol.clone().multiplyScalar(.6) }, uShallow: { value: wCol.clone().lerp(new THREE.Color('#bff4ea'), .45) },
  }]);
  waterU.uH.value = hTex;
  const wGeo = new THREE.PlaneGeometry(N + 128, N + 128, 1, 1); wGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wGeo, new THREE.ShaderMaterial({
    uniforms: waterU, transparent: true, depthWrite: false, fog: true, side: THREE.DoubleSide,
    vertexShader: `varying vec3 vW; #include <fog_pars_vertex>
      void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition; #include <fog_vertex>
      }`.replace(/#include/g, '\n#include'),
    fragmentShader: `uniform sampler2D uH; uniform float uTime, uN, uDay; uniform vec3 uDeep, uShallow; varying vec3 vW; #include <fog_pars_fragment>
      float top(vec2 p){ vec2 c = floor(p * 3.); if (c.x < 0. || c.y < 0. || c.x >= uN || c.y >= uN) return -9.; return texture2D(uH, (c + .5) / uN).r * 85.; }
      float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      void main(){
        vec2 p = vW.xz; float d = vW.y - top(p);
        float sh = max(max(top(p + vec2(.4, 0.)), top(p - vec2(.4, 0.))), max(top(p + vec2(0., .4)), top(p - vec2(0., .4))));
        vec2 q = floor(p * 4.) / 4.; // tudo em "pixels" de 1/4 de bloco
        float wob = sin(q.x * 1.3 + uTime * 1.6) * .5 + sin(q.y * 1.7 - uTime * 1.2) * .5;
        float foam = step(vW.y - .12 + wob * .06, sh) * step(.5 + wob * .25, h21(q) * .6 + .55);
        float spark = step(.985, h21(floor(p * 2.) + floor(uTime * 1.5 + h21(floor(p * 2.)) * 9.)));
        vec3 c = mix(uShallow, uDeep, smoothstep(.1, 2.6, d));
        c += wob * .025; c = mix(c, vec3(1.), foam * .85) + spark * .5;
        c *= mix(.22, 1., uDay);
        gl_FragColor = vec4(c, mix(.62, .9, smoothstep(0., 2., d)) + foam * .3);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`.replace(/#include/g, '\n#include'),
  }));
  water.position.set(N / 2, ch.water.base, N / 2); water.renderOrder = 2; water.visible = !ch.water.none; scene.add(water);
  // partículas no ar: pólen de dia, vaga-lumes à noite
  const motes = (() => {
    const n = 140, base = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    for (let i = 0; i < n * 3; i++) base[i] = rnd() * 40;
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: '#fff6c8', size: .13, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending }));
    pts.frustumCulled = false; scene.add(pts); return { n, base, geo, pts };
  })();
  const clouds = new THREE.Group(); scene.add(clouds);
  {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x6a6a74 }), 160);
    const m4 = new THREE.Matrix4(); let i = 0;
    for (let c = 0; c < 16; c++) {
      const cx = rnd() * (N + 80) - 40, cz = rnd() * (N + 80) - 40, cy = 26 + rnd() * 5;
      for (let k = 0; k < 10; k++) {
        m4.compose(new THREE.Vector3(cx + (rnd() - .5) * 8, cy + rnd() * 1.2, cz + (rnd() - .5) * 6), new THREE.Quaternion(), new THREE.Vector3(4 + rnd() * 5, 1 + rnd() * .8, 4 + rnd() * 4));
        im.setMatrixAt(i++, m4);
      }
    }
    im.castShadow = true; clouds.add(im);
  }

  // ---- jogador / estado ----
  const capi = makeCapi(true); capi.g.scale.setScalar(1.2); scene.add(capi.g);
  const P = { pos: new THREE.Vector3(SPAWN.x, SPAWN.y, SPAWN.z), vy: 0, yaw: Math.PI, onGround: false, swim: false, under: false, phase: 0 };
  const S = { vida: 100, vidaMax: 100, fome: 85, sede: 100, fol: 100, xp: 0, level: 1, inv: Array(8).fill(null), q: { ...ch.quests }, pistas: [false, false, false], won: false };
  const LV = [0, 60, 160, 300, 480, 700, 960];
  const SKILLS = [[2, 'Nado longo', 'fôlego dura o dobro'], [3, 'Faro', 'bússola aponta pistas'], [4, 'Chamado do bando', 'F revela pistas']];
  const has = lv => S.level >= lv;
  let WL = ch.water.base, wlPrev = WL, dayT = .3, tWorld = 0;
  let playing = false, dialogOpen = false;
  // toque: joystick, arrasto da câmera, pinça e botões (game/toque.js)
  const toque = montarToque({
    canvas: renderer.domElement,
    ativo: () => playing && !dialogOpen && !diario.aberto(),
    pular: () => { jumpPressed = true; },
    segurar: (code, on) => { keys[code] = on; },
    chamado: () => chamado(),
    camera: (dx, dy) => { camYaw -= dx * .008; camPitch = clamp(camPitch + dy * .006, .08, 1.3); },
    zoom: f => { camDist = clamp(camDist * f, 4, 20); },
  });
  Object.assign(ctx, { P, S, has, capi });

  // ---- itens ----
  const ITEMS = ch.items;
  function eat(f, v, sd = 0) {
    if (S.fome >= 99 && S.vida >= S.vidaMax && (!ch.sede || S.sede >= 99)) { toast('Capi está satisfeita'); return false; }
    S.fome = Math.min(100, S.fome + f); S.vida = Math.min(S.vidaMax, S.vida + v); if (sd) S.sede = Math.min(100, S.sede + sd); return true;
  }
  function addItem(id) {
    const s = S.inv.find(s => s && s.id === id && s.n < 9);
    if (s) { s.n++; return true; }
    const i = S.inv.indexOf(null); if (i < 0) { toast('Inventário cheio'); return false; }
    S.inv[i] = { id, n: 1 }; return true;
  }
  const countItem = id => S.inv.reduce((a, s) => a + (s && s.id === id ? s.n : 0), 0);
  function removeItem(id, k) { for (let i = 0; i < 8 && k > 0; i++) { const s = S.inv[i]; if (s && s.id === id) { const t = Math.min(k, s.n); s.n -= t; k -= t; if (!s.n) S.inv[i] = null; } } }
  function useSlot(i) { const s = S.inv[i]; if (!s || !ITEMS[s.id].use) return; if (ITEMS[s.id].use(ctx) !== false) { s.n--; if (!s.n) S.inv[i] = null; } }
  Object.assign(ctx, { eat, addItem, countItem, removeItem });

  const pickups = [];
  function itemMesh(type) {
    const g = new THREE.Group();
    if (type === 'pista') {
      const tuft = new THREE.Mesh(new THREE.BoxGeometry(.35, .35, .35), new THREE.MeshLambertMaterial({ color: '#a0703a', emissive: '#7a4a10' }));
      tuft.position.y = .9; g.add(tuft); g.userData.spin = tuft;
      for (let i = 0; i < 4; i++) box(g, .16, .03, .2, '#3a2512', (i % 2 ? .18 : -.18), .02, -1 + i * .55, false);
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 60, 8, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd84a', transparent: true, opacity: .3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      beam.position.y = 30; beam.visible = false; g.add(beam); g.userData.beam = beam;
    } else ch.itemMesh(type, g, ctx);
    scene.add(g); return g;
  }
  function spawnPickup(type, x, y, z, extra = {}) { const m = itemMesh(type); m.position.set(x, y, z); pickups.push({ type, m, x, y, z, alive: true, t0: rnd() * 6, ...extra }); }
  Object.assign(ctx, { pickups, spawnPickup });
  ch.spawnItems(ctx);
  ch.pistas.pos(ctx).forEach((p, i) => spawnPickup('pista', p.x, p.y, p.z, { pista: i }));

  // ---- NPCs / predador ----
  const place = (model, p, yaw) => { model.g.position.set(p.x, p.y, p.z); model.g.rotation.y = yaw; scene.add(model.g); return model; };
  const NPC = ch.npcs(ctx).map(n => ({ ...n, m: place(n.model, n.pos, n.yaw || 0) }));
  NPC.forEach(n => { n.tag = document.createElement('div'); n.tag.className = 'tag'; $('tags').appendChild(n.tag); });
  const pred = ch.predator?.(ctx);
  const O = pred && { m: place(pred.model, pred.pos, 0), pos: new THREE.Vector3(pred.pos.x, pred.pos.y, pred.pos.z), home: new THREE.Vector3(pred.pos.x, 0, pred.pos.z), tgt: new THREE.Vector3(pred.pos.x, 0, pred.pos.z), state: 'wander', t: 0, cd: 0, phase: 0, yaw: 0 };

  // ---- progressão / dano ----
  let toastTimer;
  function toast(html, ms = 2200) { descobrir('aviso', html); const t = $('toast'); t.innerHTML = toque.texto(html); t.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.opacity = 0, ms); }
  function reveal(i, secs) { const p = pickups.find(p => p.pista === i); if (p && p.alive) p.beamT = secs; }
  function addXP(n, quieto) {
    S.xp += n; if (!quieto) toast(`+${n} XP`, 1200);
    while (S.level < LV.length && S.xp >= LV[S.level]) {
      S.level++; S.vidaMax += 10; S.vida = S.vidaMax;
      const sk = SKILLS.find(s => s[0] === S.level);
      setTimeout(() => toast(`Nível ${S.level}!` + (sk ? `<br><small>Nova habilidade: ${sk[1]} — ${sk[2]}</small>` : ''), 3200), 900);
    }
  }
  let hurtT = 0;
  function hurt(n) {
    S.vida -= n; hurtT = .35;
    if (S.vida <= 0) {
      toast(`Capi desmaiou...<br><small>${ch.respawnText}</small>`, 3500);
      P.pos.set(SPAWN.x, SPAWN.y + 1, SPAWN.z); P.vy = 0;
      S.vida = Math.round(S.vidaMax * .6); S.fome = Math.max(S.fome, 40); S.sede = Math.max(S.sede, 50); S.fol = 100;
      if (O) { O.state = 'wander'; O.pos.set(pred.pos.x, pred.pos.y, pred.pos.z); }
      ch.onRespawn?.(ctx);
    }
  }
  let chamadoCd = 0;
  Object.assign(ctx, { toast, reveal, addXP, hurt, open: url => window.open(url, '_blank') });

  // ---- diário e lendas ----
  // fichas novas aparecem num aviso discreto (#nota) para não cobrir os avisos de perigo
  let notaTimer;
  function nota(html) { const n = $('nota'); n.innerHTML = toque.texto(html); n.classList.add('on'); clearTimeout(notaTimer); notaTimer = setTimeout(() => n.classList.remove('on'), 3200); }
  function descobrir(tipo, valor) {
    if (!playing) return;
    for (const f of gatilhos(ch.id, tipo, valor)) if (desbloquear(f.id)) { nota(`📖 Nova ficha no diário: <b>${f.nome}</b> <small>(J)</small>`); addXP(10, true); }
  }
  const LENDA = LENDAS[ch.id];
  const noite = () => dayT > .55 && dayT < .95;
  const ouviuLenda = () => fichasTidas().has(LENDA?.id);
  let avisouNoite = false;
  const diario = montarDiario(document.body, { aoFechar: () => { dialogOpen = false; }, capAberto: () => Math.max(loadProgress().max || 1, ch.num) });
  function abrirDiario() { if (document.pointerLockElement) document.exitPointerLock(); closeDialog(); dialogOpen = true; diario.abrir(); }
  $('btnDia').onclick = () => { if (playing && !diario.aberto()) abrirDiario(); };
  $('qlist').addEventListener('click', e => { if (e.target.closest('.dia-q') && playing && !diario.aberto()) abrirDiario(); });
  // diálogo em páginas (lendas): mesmo painel das conversas
  function paginas(nome, lista, fim) {
    let i = 0;
    const mostra = () => {
      const [texto, botao, sub] = lista[i];
      dialogOpen = true; $('dialog').style.display = 'block'; $('prompt').style.display = 'none';
      $('dName').textContent = sub ? `${nome} · ${sub}` : nome; $('dText').textContent = texto; $('dBtns').innerHTML = '';
      const b = document.createElement('button'); b.textContent = botao;
      b.onclick = () => { if (++i < lista.length) mostra(); else { closeDialog(); fim?.(); save(); } };
      $('dBtns').appendChild(b);
      const s = document.createElement('button'); s.textContent = 'Parar'; s.className = 'sec'; s.onclick = closeDialog; if (i < lista.length - 1) $('dBtns').appendChild(s);
      b.focus();
    };
    mostra();
  }
  function contarLenda(npc) {
    const L = LENDA, nova = !ouviuLenda();
    paginas(npc.name, [
      ...L.paginas.map((p, k) => [p, k < L.paginas.length - 1 ? 'Continuar ›' : '🔬 E o que tem de verdade?', k ? '' : `🌙 ${L.titulo}`]),
      [L.ciencia, nova ? '📖 Guardar no diário' : 'Fechar', 'o que tem de verdade'],
    ], () => { if (desbloquear(L.id)) { addXP(40); nota(`📖 Lenda guardada no diário: <b>${L.titulo}</b> <small>(J)</small>`); } });
  }

  // ---- diálogos ----
  const DLG = ch.dialogs(ctx);
  function openDialog(npc) {
    let [text, opts] = DLG[npc.id]();
    descobrir('npc', npc.id); descobrir('aviso', text);
    if (LENDA?.npc === npc.id && noite()) opts = [['🌙 Conte uma história', () => contarLenda(npc)], ...opts];
    dialogOpen = true; $('dialog').style.display = 'block'; $('prompt').style.display = 'none';
    $('dName').textContent = npc.name; $('dText').textContent = toque.texto(text); $('dBtns').innerHTML = '';
    opts.forEach(([label, fn, sec]) => {
      const b = document.createElement('button'); b.textContent = label; if (sec) b.className = 'sec';
      b.onclick = () => { closeDialog(); fn && fn(); save(); };
      $('dBtns').appendChild(b);
    });
    $('dBtns').firstChild.focus();
  }
  function closeDialog() { dialogOpen = false; $('dialog').style.display = 'none'; }

  // ---- input ----
  const keys = {};
  let jumpPressed = false;
  addEventListener('keydown', e => {
    if (e.code === 'Space') e.preventDefault();
    if (!playing) return;
    if (diario.aberto()) { if ((e.code === 'KeyJ' || e.code === 'Escape') && !e.repeat) diario.fechar(); return; }
    if (e.code === 'KeyJ' && !e.repeat) { abrirDiario(); return; }
    if (e.code === 'Escape' && dialogOpen) { closeDialog(); return; }
    if (dialogOpen) return;
    keys[e.code] = true;
    if (e.code === 'Space' && !e.repeat) jumpPressed = true;
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'KeyF' && !e.repeat) chamado();
    if (e.code === 'KeyG' && !e.repeat) setGfx(!GFX.alto, true);
    if (/^Digit[1-8]$/.test(e.code)) useSlot(+e.code[5] - 1);
  });
  addEventListener('keyup', e => { keys[e.code] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  let camYaw = 0, camPitch = .62, camDist = 12, camCur = 12, drag = false;
  const cv = renderer.domElement;
  cv.addEventListener('mousedown', () => { drag = true; if (playing && !dialogOpen) cv.requestPointerLock?.()?.catch?.(() => {}); });
  addEventListener('mouseup', () => { drag = false; if (document.pointerLockElement) document.exitPointerLock(); });
  addEventListener('mousemove', e => {
    if (!playing || dialogOpen || !(drag || document.pointerLockElement === cv)) return;
    camYaw -= e.movementX * .005; camPitch = clamp(camPitch + e.movementY * .004, .08, 1.3);
  });
  cv.addEventListener('wheel', e => { camDist = clamp(camDist + Math.sign(e.deltaY) * .8, 4, 20); }, { passive: true });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  let promptHtml = '', qHtml = '';
  $('prompt').addEventListener('click', () => { if (playing && !dialogOpen) interact(); });

  function nearestInteract() {
    let best = null, bd = 1e9;
    for (const n of NPC) { const d = n.m.g.position.distanceTo(P.pos); if (d < 2.8 && d - 1.4 < bd) { bd = d - 1.4; best = { npc: n }; } } // bicho tem prioridade sobre item no chão
    for (const p of pickups) { if (!p.alive) continue; const d = Math.hypot(p.m.position.x - P.pos.x, (p.m.position.y - P.pos.y) * .7, p.m.position.z - P.pos.z); if (d < 1.9 && d < bd) { bd = d; best = { p }; } }
    return best;
  }
  function interact() {
    const t = nearestInteract(); if (!t) return;
    if (t.npc) { if (document.pointerLockElement) document.exitPointerLock(); openDialog(t.npc); return; }
    const p = t.p;
    if (p.type === 'pista') {
      p.alive = false; p.m.visible = false; S.pistas[p.pista] = true;
      const n = S.pistas.filter(Boolean).length;
      toast(`${ch.pistas.rotulo || 'Pista do bando'}: ${ch.pistas.desc[p.pista]} (${n}/3)`, 2600); addXP(50);
      if (n === 3 && !ch.onPistasCompletas?.(ctx)) setTimeout(win, 2200);
    } else if ((descobrir('item', p.type), ch.onPick?.(p, ctx))) {
      // o capítulo cuidou da coleta
    } else {
      if (!addItem(p.type)) return;
      p.alive = false; p.m.visible = false; p.respawn = p.quest ? 0 : tWorld + 90;
      toast(`${ITEMS[p.type].e} ${ITEMS[p.type].n}`, 900); addXP(5);
    }
    save();
  }
  function chamado() {
    if (ch.onChamado?.(ctx)) return;
    if (!has(4)) { toast('Chamado do bando: liberado no nível 4', 1500); return; }
    if (chamadoCd > 0) { toast(`Chamado recarregando: ${Math.ceil(chamadoCd)}s`, 1200); return; }
    chamadoCd = 25; [0, 1, 2].forEach(i => reveal(i, 8)); toast('Iiiih-iih! (o bando responde de longe)', 2000);
  }

  // ---- UI ----
  if (ch.sede || ch.barra) $('rowSede').style.display = '';
  if (ch.barra) { $('lSede').textContent = ch.barra.nome; $('bSede').style.background = ch.barra.cor; }
  for (let i = 0; i < 8; i++) { const d = document.createElement('div'); d.className = 'slot'; d.onclick = () => useSlot(i); $('inv').appendChild(d); }
  function setBar(id, tid, v, max) { $(id).style.width = clamp(v / max * 100, 0, 100) + '%'; $(tid).textContent = Math.ceil(v) + '/' + max; }
  function drawUI() {
    setBar('bVida', 'tVida', S.vida, S.vidaMax); setBar('bFol', 'tFol', S.fol, 100); setBar('bFome', 'tFome', S.fome, 100);
    if (ch.sede) setBar('bSede', 'tSede', S.sede, 100);
    else if (ch.barra) setBar('bSede', 'tSede', ch.barra.get(ctx), 100);
    const lo = LV[S.level - 1], hi = LV[S.level] ?? LV[S.level - 1];
    $('bXp').style.width = (hi > lo ? (S.xp - lo) / (hi - lo) * 100 : 100) + '%'; $('tXp').textContent = S.level >= LV.length ? 'máx' : `${S.xp}/${hi}`;
    $('lvl').textContent = S.level;
    $('skills').innerHTML = SKILLS.map(([lv, n]) => `<div class="${has(lv) ? '' : 'off'}">${has(lv) ? '✦' : '🔒'} ${n}${has(lv) ? '' : ' · nv ' + lv}</div>`).join('');
    [...$('inv').children].forEach((d, i) => { const s = S.inv[i]; d.innerHTML = `<b>${i + 1}</b>` + (s ? ITEMS[s.id].e + `<span>${s.n}</span>` : ''); d.title = s ? ITEMS[s.id].n + (ITEMS[s.id].use ? ' (clique para usar)' : '') : ''; });
    const np = S.pistas.filter(Boolean).length, Q = [];
    Q.push(`<div class="q main ${np === 3 ? 'done' : ''}">🐾 ${ch.pistas.titulo || 'Encontre pistas do bando'}: ${np}/3</div>`);
    for (const [st, t, prog] of ch.questLines(ctx)) if (st) Q.push(`<div class="q ${st === 2 ? 'done' : ''}">${t}${st === 1 ? ' — ' + prog : ''}</div>`);
    if (Object.values(S.q).every(v => !v)) Q.push('<div class="q" style="opacity:.7">Converse com os bichos (<b>!</b>)</div>');
    const tidas = fichasTidas(); Q.push(`<div class="q dia-q">📖 Diário: ${[...tidas].filter(porId).length} ${tidas.size === 1 ? 'ficha' : 'fichas'} · <kbd>J</kbd></div>`);
    const qh = toque.texto(Q.join('')); if (qh !== qHtml) $('qlist').innerHTML = qHtml = qh; // só reescreve se mudou: senão o toque no diário se perde
    document.body.classList.toggle('parado', !playing); document.body.classList.toggle('conversa', dialogOpen);
    toque.atualiza({ visivel: playing && !dialogOpen && !diario.aberto(), nadando: P.swim, chamado: has(4) || !!ch.onChamado });
  }
  function periodo() { const a = dayT; return a < .05 || a > .55 ? (a > .55 && a < .95 ? '🌙 noite' : '🌅 amanhecer') : a < .2 ? '☀ manhã' : a < .38 ? '☀ tarde' : '🌇 entardecer'; }

  // ---- save ----
  const KEY = ch.saveKey;
  function save() { if (!playing) return; localStorage.setItem(KEY, JSON.stringify({ S, pos: P.pos.toArray(), dayT, tWorld, taken: pickups.map(p => p.alive), cs: ch.saveState?.(ctx) })); }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY)); if (!d) return false;
      Object.assign(S, d.S); S.q = { ...ch.quests, ...d.S.q }; P.pos.fromArray(d.pos); dayT = d.dayT; tWorld = d.tWorld || 0;
      d.taken?.forEach((a, i) => { const p = pickups[i]; if (p && !a && (p.pista !== undefined || p.quest)) { p.alive = false; p.m.visible = false; } });
      ch.loadState?.(ctx, d.cs);
      return true;
    } catch { return false; }
  }
  setInterval(save, 5000); addEventListener('beforeunload', save);

  // ---- telas ----
  const nextCh = CHAPTERS.find(c => c.num === ch.num + 1);
  function startGame(cont) {
    if (!cont) { localStorage.removeItem(KEY); location.reload(); return; }
    if (!localStorage.getItem(KEY)) {
      // capítulo novo: herda nível e XP da jornada
      const pr = loadProgress();
      if (pr.level && ch.num > 1) { S.level = pr.level; S.xp = pr.xp; S.vidaMax = pr.vidaMax; S.vida = S.vidaMax; }
      setTimeout(() => toast(ch.intro, 4200), 400);
    }
    playing = true; $('overlay').style.display = 'none'; save();
    setTimeout(() => descobrir('inicio'), 4800);
  }
  function ovButton(t, fn, sec) { const b = document.createElement('button'); b.textContent = t; b.onclick = fn; if (sec) b.className = 'sec'; b.style.fontSize = '17px'; b.style.padding = '10px 22px'; $('ovBtns').appendChild(b); }
  function titleScreen() {
    $('ovTitle').textContent = 'CAPI'; $('ovSub').textContent = `capítulo ${ch.num} · ${ch.nome} — ${ch.lema}`;
    const saved = !!localStorage.getItem(KEY);
    $('ovBtns').innerHTML = '';
    if (saved) { load(); ovButton('Continuar', () => startGame(true)); ovButton('Recomeçar capítulo', () => startGame(false), 1); }
    else ovButton('Começar', () => startGame(true));
    ovButton('Mapa da jornada', () => location.href = 'mapa.html', 1);
  }
  function win() {
    S.won = true; save(); playing = false; if (document.pointerLockElement) document.exitPointerLock();
    const pr = loadProgress();
    localStorage.setItem(KEYP, JSON.stringify({ max: Math.max(pr.max || 1, ch.num + 1), level: Math.max(S.level, pr.level || 1), xp: Math.max(S.xp, pr.xp || 0), vidaMax: Math.max(S.vidaMax, pr.vidaMax || 100) }));
    const o = $('overlay'); o.style.display = 'flex';
    $('ovSub').innerHTML = nextCh ? `${ch.winText}<br><br><b style="color:#ffd27a">CAPÍTULO ${ch.num + 1} · ${nextCh.nome.toUpperCase()}</b>${nextCh.ready ? '' : ' — em breve'}`
      : `${ch.winText}<br><br><b style="color:#ffd27a">FIM DA JORNADA</b><br><small>nível ${S.level} · ${CHAPTERS.length} capítulos atravessados</small>`;
    o.querySelector('.ctl').style.display = 'none';
    $('ovBtns').innerHTML = '';
    if (nextCh?.ready) ovButton(`Ir para ${nextCh.nome}`, () => location.href = `?cap=${nextCh.id}`);
    ovButton('Mapa da jornada', () => location.href = 'mapa.html', !!nextCh?.ready);
    ovButton('Continuar explorando', () => { playing = true; o.style.display = 'none'; }, 1);
  }

  ctx.win = win;
  ch.init?.(ctx);
  titleScreen();

  // ---- update ----
  const tmpV = new THREE.Vector3(), camT = new THREE.Vector3().copy(P.pos);
  const sunDay = new THREE.Color('#fff0d0'), sunDusk = new THREE.Color('#ffb070'), moon = new THREE.Color('#8fa6ff');
  const maxGround = (x, z) => { const r = .3; return Math.max(groundAt(x - r, z - r), groundAt(x + r, z - r), groundAt(x - r, z + r), groundAt(x + r, z + r), ch.platformAt?.(x, z, ctx) ?? -99); };
  const canStand = (x, z) => maxGround(x, z) <= P.pos.y + .6;
  Object.assign(ctx, { canStand, maxGround, camera });
  // até onde a câmera recua a partir de `o` sem entrar no terreno nem nas copas (passos de 0,4 m)
  function recuoCamera(o, yaw) {
    const cp = Math.cos(camPitch), ux = Math.sin(yaw) * cp, uy = Math.sin(camPitch), uz = Math.cos(yaw) * cp;
    for (let t = .8; t < camDist; t += .4) {
      const x = Math.floor(o.x + ux * t), y = Math.floor(o.y + uy * t), z = Math.floor(o.z + uz * t);
      if (inMap(x, z) && (y <= H[x][z] || OCC.has(x + ',' + y + ',' + z))) return Math.max(1.5, t - .5);
    }
    return camDist;
  }
  // Começo do capítulo: empurrar o joystick (ou o W) para a frente precisa andar logo na primeira vez.
  // vista(): de 0 a 10, quanto há de caminho sem parede nem água à frente e de espaço para a câmera atrás.
  function vista(x, z, yaw) {
    const y0 = maxGround(x, z); let y = y0, d = 0;
    while (d < 5) {
      const h = maxGround(x - Math.sin(yaw) * (d + .25), z - Math.cos(yaw) * (d + .25));
      if (h > y + .6 || h < WL - .5) break;
      y = h; d += .25;
    }
    return d + Math.min(recuoCamera({ x, y: y0 + 1, z }, yaw), 10) / 2;
  }
  const VISTAS = [0, 1, -1, 2, -2, 3, -3].map(i => i * Math.PI / 12); // até 45° para cada lado
  // se o ponto de partida estiver espremido entre barranco e árvore, usa o lugar aberto mais próximo
  function abrirPartida() {
    const aberto = (x, z) => VISTAS.some(a => vista(x, z, a) >= 10), y0 = maxGround(SPAWN.x, SPAWN.z);
    if (aberto(SPAWN.x, SPAWN.z)) return;
    for (let r = 1; r <= 8; r++) for (let k = 0; k < 16; k++) {
      const x = Math.floor(SPAWN.x + Math.cos(k * Math.PI / 8) * r) + .5, z = Math.floor(SPAWN.z + Math.sin(k * Math.PI / 8) * r) + .5, y = maxGround(x, z);
      if (Math.abs(y - y0) > 2 || y < WL + .5 || !aberto(x, z)) continue;
      const novo = !localStorage.getItem(KEY);
      SPAWN.x = x; SPAWN.y = y; SPAWN.z = z;
      if (novo) { P.pos.set(x, y, z); camT.copy(P.pos); }
      return;
    }
  }
  abrirPartida();
  { // vira a câmera o mínimo possível para o lado mais livre
    const yaw = VISTAS.reduce((m, a) => vista(P.pos.x, P.pos.z, a) > vista(P.pos.x, P.pos.z, m) ? a : m, 0);
    if (yaw) { camYaw = yaw; P.yaw = Math.atan2(-Math.sin(yaw), -Math.cos(yaw)); }
  }
  let warnPred = 0, squash = 0, chao = true;

  function update(dt) {
    tWorld += dt;
    dayT = (dayT + dt / 240) % 1;
    wlPrev = WL; WL = ch.water.base + ch.water.amp * Math.sin(tWorld * Math.PI * 2 / ch.water.period) + (ctx.wlExtra || 0);
    water.position.y = WL;
    Object.assign(ctx, { WL, wlPrev, tWorld, dayT, dt });
    const wlAt = (x, z) => ch.waterAt ? ch.waterAt(x, z, ctx) : WL;
    const PW = wlAt(P.pos.x, P.pos.z);

    // movimento
    const J = toque.eixo; // joystick: x/y de -1 a 1 e m = quanto o polegar empurrou
    const mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + J.x, mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0) + J.y;
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let dx = fx * mz + rx * mx, dz = fz * mz + rz * mx; const dl = Math.hypot(dx, dz);
    const g = maxGround(P.pos.x, P.pos.z);
    P.swim = PW - g > .55 && P.pos.y < PW - .15;
    const running = keys.ShiftLeft || keys.ShiftRight || toque.correr;
    P.correndo = running && dl > 0;
    // joystick pouco empurrado = passo lento (bom para chegar perto de bicho arisco)
    const analog = J.m > 0 && !(keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD) ? clamp(J.m / .8, .35, 1) : 1;
    const spd = (P.swim ? (has(2) ? 3.3 : 2.6) : running ? 6.2 : 3.6) * analog * (ch.speedMul?.(ctx) ?? 1);
    if (dl > 0) {
      dx /= dl; dz /= dl;
      const nx = P.pos.x + dx * spd * dt, nz = P.pos.z + dz * spd * dt;
      if (canStand(nx, P.pos.z)) P.pos.x = nx;
      if (canStand(P.pos.x, nz)) P.pos.z = nz;
      const ty = Math.atan2(dx, dz); let d = ty - P.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); P.yaw += d * Math.min(1, dt * 12);
    }
    if (P.swim) {
      const ty = PW - .5;
      if (keys.KeyC) P.vy = lerp(P.vy, -2.6, dt * 5);
      else if (keys.Space) P.vy = lerp(P.vy, 3.2, dt * 6);
      else { P.vy += (ty - P.pos.y) * 7 * dt; P.vy *= 1 - 2.5 * dt; }
      if (jumpPressed && P.pos.y > PW - .8) P.vy = 6.2;
    } else {
      P.vy -= 22 * dt;
      if (jumpPressed && P.onGround) P.vy = 7.6;
    }
    jumpPressed = false;
    P.pos.y += P.vy * dt;
    const g2 = maxGround(P.pos.x, P.pos.z);
    if (P.pos.y <= g2) { if (g2 - P.pos.y < .65 || P.vy <= 0) { P.pos.y = g2; P.vy = Math.max(0, P.vy); } P.onGround = true; } else P.onGround = false;
    P.wet = PW - g > .3; // pisando em água rasa ou nadando

    // stats
    P.under = PW > P.pos.y + .95;
    if (P.under) { S.fol -= dt * (has(2) ? 6 : 12); if (S.fol <= 0) { S.fol = 0; hurt(dt * 10); } }
    else S.fol = Math.min(100, S.fol + dt * 30);
    S.fome = Math.max(0, S.fome - dt * .3);
    if (ch.sede) {
      if (P.wet) S.sede = Math.min(100, S.sede + dt * 25);
      else S.sede = Math.max(0, S.sede - dt * (ch.sedeRate?.(ctx) ?? .5));
      if (S.sede <= 0) hurt(dt * 2);
    }
    if (S.fome <= 0) hurt(dt * 1.5); else if (S.fome > 50 && (!ch.sede || S.sede > 30)) S.vida = Math.min(S.vidaMax, S.vida + dt * .6);
    chamadoCd = Math.max(0, chamadoCd - dt);

    // predador (onça etc.)
    if (O) {
      const night = dayT > .55 && dayT < .95;
      const dO = Math.hypot(P.pos.x - O.pos.x, P.pos.z - O.pos.z);
      const safe = P.swim || PW - g > .3;
      if (O.state !== 'chase' && dO < 11 && !safe) { O.state = 'chase'; if (tWorld > warnPred) { toast(pred.warn, 2000); warnPred = tWorld + 8; } }
      if (O.state === 'chase' && (dO > 18 || safe || O.pos.distanceTo(tmpV.set(O.home.x, O.pos.y, O.home.z)) > 30)) O.state = 'wander';
      O.t -= dt; O.cd -= dt;
      if (O.state === 'chase') O.tgt.set(P.pos.x, 0, P.pos.z);
      else if (O.t <= 0 || Math.hypot(O.tgt.x - O.pos.x, O.tgt.z - O.pos.z) < .5) { O.t = 3 + rnd() * 4; O.tgt.set(O.home.x + (rnd() - .5) * 24, 0, O.home.z + (rnd() - .5) * 24); }
      const vx = O.tgt.x - O.pos.x, vz = O.tgt.z - O.pos.z, l = Math.hypot(vx, vz);
      const os = O.state === 'chase' ? (night ? 5.6 : 4.8) : 1.6;
      let moving = 0;
      if (l > (O.state === 'chase' ? 1.1 : .3)) {
        const nx = O.pos.x + vx / l * os * dt, nz = O.pos.z + vz / l * os * dt, ng = groundAt(nx, nz);
        if (WL < ng - .2 && ng <= O.pos.y + 1.1) { O.pos.x = nx; O.pos.z = nz; moving = 1; } else if (O.state !== 'chase') O.t = 0;
        O.yaw = Math.atan2(vx, vz);
      }
      O.pos.y = lerp(O.pos.y, groundAt(O.pos.x, O.pos.z), Math.min(1, dt * 12));
      O.phase += dt * os * 3 * moving;
      O.m.g.position.copy(O.pos); O.m.g.rotation.y = O.yaw;
      animLegs(O.m.legs, O.phase, moving); if (O.m.tail) O.m.tail.rotation.y = Math.sin(tWorld * 2) * .4;
      if (dO < 1.4 && !safe && O.cd <= 0) { O.cd = 1.2; hurt(18); P.vy = 5; P.pos.x += (P.pos.x - O.pos.x) / dO * .8; P.pos.z += (P.pos.z - O.pos.z) / dO * .8; }
    }

    ch.update?.(ctx, dt); // mecânicas do capítulo (piranhas, queimada...)

    // pickups
    for (const p of pickups) {
      if (!p.alive) { if (p.respawn && tWorld > p.respawn) { p.alive = true; p.m.visible = true; } continue; }
      const t = tWorld + p.t0;
      if (p.float) { const gg = groundAt(p.x, p.z); p.m.position.y = Math.max(gg, wlAt(p.x, p.z)) + Math.sin(t * 2) * .04; }
      if (p.type === 'pista') {
        p.m.userData.spin.rotation.y = t; p.m.userData.spin.position.y = .9 + Math.sin(t * 2) * .12;
        p.beamT = Math.max(0, (p.beamT || 0) - dt); p.m.userData.beam.visible = p.beamT > 0;
        p.m.userData.beam.material.opacity = .25 + Math.sin(t * 4) * .08;
      } else if (!p.float) p.m.rotation.y = Math.sin(t) * .3;
    }

    // NPCs
    for (const n of NPC) {
      const m = n.m, d = m.g.position.distanceTo(P.pos);
      const look = d < 6 ? Math.atan2(P.pos.x - m.g.position.x, P.pos.z - m.g.position.z) - m.g.rotation.y : Math.sin(tWorld * .5 + n.id.length) * .6;
      m.head.rotation.y = lerp(m.head.rotation.y, Math.atan2(Math.sin(look), Math.cos(look)) * .8, dt * 4);
      if (m.tail) m.tail.rotation.y = Math.sin(tWorld * 1.3) * .2;
      const fy = groundAt(m.g.position.x, m.g.position.z);
      m.g.position.y = fy;
      n.update?.(m, ctx, fy);
    }

    // Capi
    capi.g.position.copy(P.pos); capi.g.rotation.y = P.yaw;
    const moveAmt = dl > 0 ? 1 : 0;
    P.phase += dt * (P.swim ? 9 : spd * 3) * (moveAmt || (P.swim ? .4 : 0));
    animLegs(capi.legs, P.phase, P.swim ? .9 : moveAmt);
    capi.head.rotation.x = P.swim ? -.25 : Math.sin(P.phase * 2) * .05 * moveAmt;
    // corpo: inclina ao correr, quica no passo e amassa um pouco ao aterrissar
    if (P.onGround && !chao && P.vyAnt < -5) squash = 1;
    chao = P.onGround; P.vyAnt = P.vy; squash = Math.max(0, squash - dt * 5);
    capi.body.rotation.x = lerp(capi.body.rotation.x, P.swim ? 0 : P.correndo ? .09 : 0, Math.min(1, dt * 8));
    capi.body.position.y = !P.swim && P.onGround && moveAmt ? Math.abs(Math.sin(P.phase)) * .035 : 0;
    capi.g.scale.set(1.2 * (1 + squash * .12), 1.2 * (1 - squash * .2), 1.2 * (1 + squash * .12));
    if (!moveAmt && !P.swim) capi.head.rotation.y = lerp(capi.head.rotation.y, Math.sin(tWorld * .6) * .35, dt * 2); else capi.head.rotation.y = lerp(capi.head.rotation.y, 0, Math.min(1, dt * 8));
    animCapis(tWorld, dt);

    // câmera
    camT.lerp(tmpV.set(P.pos.x, P.pos.y + 1, P.pos.z), Math.min(1, dt * 8));
    const cp = Math.cos(camPitch), ux = Math.sin(camYaw) * cp, uy = Math.sin(camPitch), uz = Math.cos(camYaw) * cp;
    const cd = recuoCamera(camT, camYaw);
    camCur = lerp(camCur, cd, Math.min(1, dt * (cd < camCur ? 20 : 4)));
    camera.position.set(camT.x + ux * camCur, camT.y + uy * camCur, camT.z + uz * camCur);
    const cg = groundAt(camera.position.x, camera.position.z); if (cg < 50 && camera.position.y < cg + .5) camera.position.y = cg + .5;
    camera.lookAt(camT);

    // luz / céu
    const a = dayT * Math.PI * 2, e = Math.sin(a), day = sstep(-.12, .25, e), warm = clamp(1 - Math.abs(e) * 3, 0, 1);
    const le = day > .5 ? Math.max(e, .2) : Math.max(-e, .35);
    const lx = day > .5 ? Math.cos(a) : -Math.cos(a);
    sun.position.set(P.pos.x + lx * 45, P.pos.y + le * 60, P.pos.z + 25); sun.target.position.copy(P.pos);
    sun.intensity = lerp(.6, 2.3, day); sun.color.copy(moon).lerp(sunDay, day).lerp(sunDusk, warm * day * .8);
    hemi.intensity = lerp(.5, .9, day);
    const sky = scene.background; sky.copy(SKY.night).lerp(SKY.day, day).lerp(SKY.dusk, warm * day * .55);
    if (ctx.haze) sky.lerp(SKY.smoke || SKY.dusk, ctx.haze); // fumaça de queimada
    // zênite mais fundo e saturado que o horizonte; a névoa usa a cor do horizonte
    skyU.uTop.value.copy(sky).offsetHSL(-.015, .12, -.14 - day * .06);
    skyU.uHor.value.copy(sky).lerp(tmpCol.set(warm * day > .2 ? '#ffd9a8' : '#ffffff'), .28 * day + .05);
    if (ctx.haze) { skyU.uTop.value.lerp(sky, ctx.haze); }
    sky.copy(skyU.uHor.value);
    skyU.uSun.value.set(lx * 45, le * 60, 25).normalize(); skyU.uSunCol.value.copy(sun.color).multiplyScalar(day > .5 ? 1 : .55); skyU.uNight.value = 1 - day;
    skyDome.position.copy(camera.position);
    waterU.uDay.value = day; waterU.uTime.value = tWorld; windU.value = tWorld;
    motes.pts.material.color.set(day > .5 ? '#fff6c8' : '#d8ff7a'); motes.pts.material.opacity = day > .5 ? .35 : .9; motes.pts.material.size = day > .5 ? .09 : .16;
    { const a = motes.geo.attributes.position.array, b = motes.base;
      for (let i = 0; i < motes.n; i++) {
        const j = i * 3, w = tWorld * .25 + i;
        a[j] = P.pos.x + ((((b[j] + Math.sin(w) * 1.5 + tWorld * .3 - P.pos.x) % 40) + 40) % 40) - 20;
        a[j + 1] = P.pos.y + .3 + (b[j + 1] % 7) + Math.sin(w * 1.7) * .4;
        a[j + 2] = P.pos.z + ((((b[j + 2] + Math.cos(w * .8) * 1.5 - P.pos.z) % 40) + 40) % 40) - 20;
      }
      motes.geo.attributes.position.needsUpdate = true; }
    const uw = camera.position.y < wlAt(camera.position.x, camera.position.z);
    $('uw').style.display = uw ? 'block' : 'none'; skyDome.visible = !uw;
    if (uw) { scene.fog.color.copy(SKY.water); scene.fog.near = 1; scene.fog.far = 22; }
    else { scene.fog.color.copy(sky); scene.fog.near = (ch.fog?.[0] ?? 35) - (ctx.haze || 0) * 20; scene.fog.far = (ch.fog?.[1] ?? 115) - (ctx.haze || 0) * 50; }
    clouds.position.x = ((tWorld * .8) % (N + 80));
    // perto da Capi: voxels finos; longe: blocos inteiros; além da névoa: nada
    for (let q = 0; q < LOD[0].chunks.length; q++) {
      const near = LOD[0].chunks[q], far = LOD[1].chunks[q], t = near || far; if (!t) continue;
      const fino = Math.hypot(t.cx - P.pos.x, t.cz - P.pos.z) < (GFX.alto ? 36 : 26);
      const vis = Math.hypot(t.cx - camera.position.x, t.cz - camera.position.z) < scene.fog.far * .9 + 14;
      if (near) near.m.visible = vis && fino; if (far) far.m.visible = vis && !fino;
    }

    // HUD dinâmico
    hurtT = Math.max(0, hurtT - dt);
    $('hurt').style.boxShadow = `inset 0 0 ${hurtT > 0 ? 140 : 0}px rgba(200,20,10,${hurtT > 0 ? .7 : 0})`;
    if (playing && LENDA && noite() && !avisouNoite && !ouviuLenda()) { avisouNoite = true; const q = NPC.find(n => n.id === LENDA.npc); if (q) toast(`🌙 Anoiteceu...<br><small>Dizem que ${q.name} conta histórias à noite. Procure o 🌙</small>`, 4200); }
    $('top').textContent = `${periodo()} · ${ch.topText(ctx)}${P.under ? ' · submersa' : ''}`;
    const it = !dialogOpen && nearestInteract();
    if (it) { const ph = `${toque.on ? '👆' : '<kbd>E</kbd>'} ${it.npc ? 'falar com ' + it.npc.name : it.p.type === 'pista' ? (ch.pistas.verbo || 'farejar pista') : (ITEMS[it.p.type].verbo || 'pegar ' + ITEMS[it.p.type].n.toLowerCase())}`; $('prompt').style.display = 'block'; if (ph !== promptHtml) $('prompt').innerHTML = promptHtml = ph; }
    else $('prompt').style.display = 'none';
    const left = pickups.filter(p => p.pista !== undefined && p.alive);
    if (has(3) && left.length) {
      let best = left[0], bd = 1e9; for (const p of left) { const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d < bd) { bd = d; best = p; } }
      const ang = Math.atan2(best.x - P.pos.x, best.z - P.pos.z) - Math.atan2(fx, fz);
      $('faro').style.display = 'flex'; $('faroArr').style.transform = `rotate(${-ang}rad)`; $('faroTxt').textContent = `faro: pista a ${Math.round(bd)} m`;
    } else $('faro').style.display = 'none';
    for (const n of NPC) {
      const st = S.q[n.id], mk = st === 0 ? '!' : st === 1 && n.ready?.(ctx) ? '?' : LENDA?.npc === n.id && noite() && !ouviuLenda() ? '🌙' : '';
      tmpV.copy(n.m.g.position); tmpV.y += (n.m.h || 1.5) + .3; const d = tmpV.distanceTo(camera.position); tmpV.project(camera);
      if (tmpV.z > 1 || d > 40) { n.tag.style.display = 'none'; continue; }
      n.tag.style.display = 'block'; n.tag.style.left = (tmpV.x * .5 + .5) * innerWidth + 'px'; n.tag.style.top = (-tmpV.y * .5 + .5) * innerHeight + 'px';
      n.tag.innerHTML = (mk ? `<span class="mk">${mk}</span>` : '') + (d < 14 ? n.name : '');
    }
  }

  // ---- loop ----
  function setGfx(alto, manual) {
    GFX.alto = alto; if (manual) { GFX.auto = false; localStorage.setItem('capi-gfx', alto ? 'alto' : 'baixo'); }
    sun.shadow.mapSize.set(alto ? 2048 : 1024, alto ? 2048 : 1024); sun.shadow.map?.dispose(); sun.shadow.map = null;
    applyGfx(); gfxTerrain(); toast(`Gráficos: ${alto ? 'alto' : 'leve'}` + (manual ? '' : '<br><small>ajustado para rodar liso · G alterna</small>'), 2200);
  }
  const clock = new THREE.Clock();
  let uiT = 0, fpsT = 0, fpsN = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05);
    if (playing && !dialogOpen) update(dt);
    else if (!playing) { camYaw += dt * .05; update(0.0001); }
    uiT -= dt; if (uiT <= 0) { drawUI(); uiT = .1; }
    flushTerrain();
    if (GFX.alto) composer.render(); else renderer.render(scene, camera);
    if (playing && GFX.auto && GFX.alto) { fpsT += dt; fpsN++; if (fpsT > 4) { if (fpsN / fpsT < 26) setGfx(false, false); else if (fpsN / fpsT > 45) GFX.auto = false; fpsT = fpsN = 0; } }
  }
  frame();
  window.__capi = { camera, renderer, GFX, setGfx, cam: () => ({ camYaw, camPitch, camDist, camCur }), step: (n, k = {}) => { Object.assign(keys, k); for (let i = 0; i < n; i++) update(.05); for (const c in k) keys[c] = false; }, ctx, P, S, O, NPC, pickups, interact, DLG, win, start: () => startGame(true) };
}
