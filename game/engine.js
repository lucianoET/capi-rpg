// Motor do CAPI: mundo voxel, Capi, câmera, HUD, save. Cada capítulo (chapters/*.js)
// entra com terreno, cores, NPCs, diálogos, itens e mecânicas próprias via ganchos.
import * as THREE from 'three';
import { CHAPTERS } from './chapters/index.js';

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
export function box(p, w, h, d, c, x, y, z, shadow = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c));
  m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; p.add(m); return m;
}
export function legs4(g, pts, w, h, c) {
  return pts.map(([x, y, z]) => { const l = new THREE.Group(); l.position.set(x, y, z); g.add(l); box(l, w, h, w, c, 0, -h / 2, 0); return l; });
}
export function animLegs(legs, phase, amt) {
  legs.forEach((l, i) => { l.rotation.x = Math.sin(phase + (i % 2 ? Math.PI : 0)) * .7 * amt; });
}
export function makeCapi() {
  const g = new THREE.Group();
  box(g, .7, .55, 1.0, '#8b5a2b', 0, .58, 0);
  box(g, .72, .16, .86, '#74471f', 0, .86, -.04);
  const head = new THREE.Group(); head.position.set(0, .74, .5); g.add(head);
  box(head, .5, .46, .48, '#8b5a2b', 0, 0, .12);
  box(head, .46, .34, .2, '#5e3b1c', 0, -.06, .44);
  box(head, .28, .08, .04, '#2b1a0d', 0, .04, .55);
  for (const s of [-1, 1]) { box(head, .07, .07, .06, '#111', s * .22, .1, .26); box(head, .1, .1, .06, '#5e3b1c', s * .17, .28, -.02); }
  const legs = legs4(g, [[-.22, .36, .32], [.22, .36, -.32], [.22, .36, .32], [-.22, .36, -.32]], .17, .36, '#6e4520');
  return { g, head, legs };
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
  renderer.toneMappingExposure = 1.05;
  document.body.prepend(renderer.domElement);
  const SKY = Object.fromEntries(Object.entries(ch.sky).map(([k, v]) => [k, new THREE.Color(v)]));
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(SKY.day.getHex(), 35, 115);
  scene.background = SKY.day.clone();
  const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 400);
  addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
  const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x6b5a3a, 0.9); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffe2b0, 2.2);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 38, bottom: -38, near: 1, far: 160 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // ---- contexto compartilhado com o capítulo ----
  const N = 96;
  const H = [], SOLID = [], TREE = [], TOP = [];
  const ctx = { THREE, scene, box, mat, legs4, animLegs, rnd, fbm, hash, clamp, lerp, N, H, SOLID, TREE, TOP, WL: ch.water.base, tWorld: 0, dayT: .3 };
  const inMap = (x, z) => x >= 0 && z >= 0 && x < N && z < N;
  const groundAt = (px, pz) => { const x = Math.floor(px), z = Math.floor(pz); return inMap(x, z) ? SOLID[x][z] : 99; };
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
  ch.decorate(ctx); // árvores, ninhos, cupinzeiros...
  const terrain = (() => {
    const n = blocks.length / 4;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), n);
    im.castShadow = im.receiveShadow = true;
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = blocks[i * 4], y = blocks[i * 4 + 1], z = blocks[i * 4 + 2];
      m4.makeTranslation(x + .5, y + .5, z + .5); im.setMatrixAt(i, m4);
      col.set(blocks[i * 4 + 3]).offsetHSL((hash(x * 7, z + y) - .5) * .02, 0, (hash(x + y * 13, z * 3) - .5) * .07);
      im.setColorAt(i, col);
    }
    scene.add(im); return im;
  })();
  // recolore o bloco do topo de uma célula (queimada, rebrota...)
  const tmpCol = new THREE.Color();
  ctx.setTop = (x, z, c) => {
    const i = TOP[x][z]; if (i < 0) return;
    terrain.setColorAt(i, tmpCol.set(c).offsetHSL(0, 0, (hash(x + H[x][z] * 13, z * 3) - .5) * .07));
    terrain.instanceColor.needsUpdate = true;
  };
  // tufos decorativos
  {
    const tufts = 900, im = new THREE.InstancedMesh(new THREE.BoxGeometry(.12, .5, .12), new THREE.MeshLambertMaterial({ color: 0xffffff }), tufts);
    const m4 = new THREE.Matrix4(), col = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
    let i = 0, tries = 0;
    while (i < tufts && tries++ < 20000) {
      const x = Math.floor(rnd() * N), z = Math.floor(rnd() * N);
      if (H[x][z] < 4 || H[x][z] > 9 || TREE[x][z] || SOLID[x][z] > H[x][z] + 1) continue;
      const s = .6 + rnd() * .9; q.setFromEuler(e.set((rnd() - .5) * .5, rnd() * 3, (rnd() - .5) * .5));
      m4.compose(new THREE.Vector3(x + rnd(), H[x][z] + 1 + .2 * s, z + rnd()), q, new THREE.Vector3(1, s, 1));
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
  const wGeo = new THREE.PlaneGeometry(N + 60, N + 60, 80, 80); wGeo.rotateX(-Math.PI / 2);
  const water = new THREE.Mesh(wGeo, new THREE.MeshPhongMaterial({ color: ch.water.color, transparent: true, opacity: .74, shininess: 80, specular: 0x99ddff, flatShading: true, depthWrite: false }));
  water.position.set(N / 2, ch.water.base, N / 2); water.renderOrder = 2; water.visible = !ch.water.none; scene.add(water);
  const wBase = wGeo.attributes.position.array.slice();
  const clouds = new THREE.Group(); scene.add(clouds);
  {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x555560 }), 160);
    const m4 = new THREE.Matrix4(); let i = 0;
    for (let c = 0; c < 16; c++) {
      const cx = rnd() * (N + 80) - 40, cz = rnd() * (N + 80) - 40, cy = 26 + rnd() * 5;
      for (let k = 0; k < 10; k++) {
        m4.compose(new THREE.Vector3(cx + (rnd() - .5) * 8, cy + rnd() * 1.2, cz + (rnd() - .5) * 6), new THREE.Quaternion(), new THREE.Vector3(3 + rnd() * 4, 1 + rnd(), 3 + rnd() * 3));
        im.setMatrixAt(i++, m4);
      }
    }
    im.castShadow = true; clouds.add(im);
  }

  // ---- jogador / estado ----
  const capi = makeCapi(); capi.g.scale.setScalar(1.2); scene.add(capi.g);
  const P = { pos: new THREE.Vector3(SPAWN.x, SPAWN.y, SPAWN.z), vy: 0, yaw: Math.PI, onGround: false, swim: false, under: false, phase: 0 };
  const S = { vida: 100, vidaMax: 100, fome: 85, sede: 100, fol: 100, xp: 0, level: 1, inv: Array(8).fill(null), q: { ...ch.quests }, pistas: [false, false, false], won: false };
  const LV = [0, 60, 160, 300, 480, 700, 960];
  const SKILLS = [[2, 'Nado longo', 'fôlego dura o dobro'], [3, 'Faro', 'bússola aponta pistas'], [4, 'Chamado do bando', 'F revela pistas']];
  const has = lv => S.level >= lv;
  let WL = ch.water.base, wlPrev = WL, dayT = .3, tWorld = 0;
  let playing = false, dialogOpen = false;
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
  function toast(html, ms = 2200) { const t = $('toast'); t.innerHTML = html; t.style.opacity = 1; clearTimeout(toastTimer); toastTimer = setTimeout(() => t.style.opacity = 0, ms); }
  function reveal(i, secs) { const p = pickups.find(p => p.pista === i); if (p && p.alive) p.beamT = secs; }
  function addXP(n) {
    S.xp += n; toast(`+${n} XP`, 1200);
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

  // ---- diálogos ----
  const DLG = ch.dialogs(ctx);
  function openDialog(npc) {
    const [text, opts] = DLG[npc.id]();
    dialogOpen = true; $('dialog').style.display = 'block'; $('prompt').style.display = 'none';
    $('dName').textContent = npc.name; $('dText').textContent = text; $('dBtns').innerHTML = '';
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
    if (e.code === 'Escape' && dialogOpen) { closeDialog(); return; }
    if (dialogOpen) return;
    keys[e.code] = true;
    if (e.code === 'Space' && !e.repeat) jumpPressed = true;
    if (e.code === 'KeyE' && !e.repeat) interact();
    if (e.code === 'KeyF' && !e.repeat) chamado();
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
      toast(`Pista do bando: ${ch.pistas.desc[p.pista]} (${n}/3)`, 2600); addXP(50);
      if (n === 3 && !ch.onPistasCompletas?.(ctx)) setTimeout(win, 2200);
    } else if (ch.onPick?.(p, ctx)) {
      // o capítulo cuidou da coleta
    } else {
      if (!addItem(p.type)) return;
      p.alive = false; p.m.visible = false; p.respawn = p.quest ? 0 : tWorld + 90;
      toast(`${ITEMS[p.type].e} ${ITEMS[p.type].n}`, 900); addXP(5);
    }
    save();
  }
  function chamado() {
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
    Q.push(`<div class="q main ${np === 3 ? 'done' : ''}">🐾 Encontre pistas do bando: ${np}/3</div>`);
    for (const [st, t, prog] of ch.questLines(ctx)) if (st) Q.push(`<div class="q ${st === 2 ? 'done' : ''}">${t}${st === 1 ? ' — ' + prog : ''}</div>`);
    if (Object.values(S.q).every(v => !v)) Q.push('<div class="q" style="opacity:.7">Converse com os bichos (<b>!</b>)</div>');
    $('qlist').innerHTML = Q.join('');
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
      : `${ch.winText}<br><br><b style="color:#ffd27a">FIM DA JORNADA</b><br><small>nível ${S.level} · ${CHAPTERS.length} biomas atravessados</small>`;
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
  let warnPred = 0;

  function update(dt) {
    tWorld += dt;
    dayT = (dayT + dt / 240) % 1;
    wlPrev = WL; WL = ch.water.base + ch.water.amp * Math.sin(tWorld * Math.PI * 2 / ch.water.period) + (ctx.wlExtra || 0);
    water.position.y = WL;
    Object.assign(ctx, { WL, wlPrev, tWorld, dayT, dt });
    const wlAt = (x, z) => ch.waterAt ? ch.waterAt(x, z, ctx) : WL;
    const PW = wlAt(P.pos.x, P.pos.z);

    // movimento
    const mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0), mz = (keys.KeyW ? 1 : 0) - (keys.KeyS ? 1 : 0);
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    let dx = fx * mz + rx * mx, dz = fz * mz + rz * mx; const dl = Math.hypot(dx, dz);
    const g = maxGround(P.pos.x, P.pos.z);
    P.swim = PW - g > .55 && P.pos.y < PW - .15;
    const running = keys.ShiftLeft || keys.ShiftRight;
    P.correndo = running && dl > 0;
    const spd = (P.swim ? (has(2) ? 3.3 : 2.6) : running ? 6.2 : 3.6) * (ch.speedMul?.(ctx) ?? 1);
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

    // câmera (raymarch 0.4 m contra terreno + copas)
    camT.lerp(tmpV.set(P.pos.x, P.pos.y + 1, P.pos.z), Math.min(1, dt * 8));
    const cp = Math.cos(camPitch), ux = Math.sin(camYaw) * cp, uy = Math.sin(camPitch), uz = Math.cos(camYaw) * cp;
    let cd = camDist;
    for (let t = .8; t < camDist; t += .4) {
      const x = Math.floor(camT.x + ux * t), y = Math.floor(camT.y + uy * t), z = Math.floor(camT.z + uz * t);
      if (inMap(x, z) && (y <= H[x][z] || OCC.has(x + ',' + y + ',' + z))) { cd = Math.max(1.5, t - .5); break; }
    }
    camCur = lerp(camCur, cd, Math.min(1, dt * (cd < camCur ? 20 : 4)));
    camera.position.set(camT.x + ux * camCur, camT.y + uy * camCur, camT.z + uz * camCur);
    const cg = groundAt(camera.position.x, camera.position.z); if (cg < 50 && camera.position.y < cg + .5) camera.position.y = cg + .5;
    camera.lookAt(camT);

    // luz / céu
    const a = dayT * Math.PI * 2, e = Math.sin(a), day = sstep(-.12, .25, e), warm = clamp(1 - Math.abs(e) * 3, 0, 1);
    const le = day > .5 ? Math.max(e, .2) : Math.max(-e, .35);
    const lx = day > .5 ? Math.cos(a) : -Math.cos(a);
    sun.position.set(P.pos.x + lx * 45, P.pos.y + le * 60, P.pos.z + 25); sun.target.position.copy(P.pos);
    sun.intensity = lerp(.45, 2.3, day); sun.color.copy(moon).lerp(sunDay, day).lerp(sunDusk, warm * day * .8);
    hemi.intensity = lerp(.35, .95, day);
    const sky = scene.background; sky.copy(SKY.night).lerp(SKY.day, day).lerp(SKY.dusk, warm * day * .55);
    if (ctx.haze) sky.lerp(SKY.smoke || SKY.dusk, ctx.haze); // fumaça de queimada
    const uw = camera.position.y < wlAt(camera.position.x, camera.position.z);
    $('uw').style.display = uw ? 'block' : 'none';
    if (uw) { scene.fog.color.copy(SKY.water); scene.fog.near = 1; scene.fog.far = 22; }
    else { scene.fog.color.copy(sky); scene.fog.near = (ch.fog?.[0] ?? 35) - (ctx.haze || 0) * 20; scene.fog.far = (ch.fog?.[1] ?? 115) - (ctx.haze || 0) * 50; }
    clouds.position.x = ((tWorld * .8) % (N + 80));

    // água
    const pos = wGeo.attributes.position.array;
    for (let i = 0; i < pos.length; i += 3) pos[i + 1] = Math.sin(wBase[i] * .35 + tWorld * 1.4) * .05 + Math.cos(wBase[i + 2] * .45 + tWorld * 1.1) * .05;
    wGeo.attributes.position.needsUpdate = true;

    // HUD dinâmico
    hurtT = Math.max(0, hurtT - dt);
    $('hurt').style.boxShadow = `inset 0 0 ${hurtT > 0 ? 140 : 0}px rgba(200,20,10,${hurtT > 0 ? .7 : 0})`;
    $('top').textContent = `${periodo()} · ${ch.topText(ctx)}${P.under ? ' · submersa' : ''}`;
    const it = !dialogOpen && nearestInteract();
    if (it) { $('prompt').style.display = 'block'; $('prompt').innerHTML = `<kbd>E</kbd> ${it.npc ? 'falar com ' + it.npc.name : it.p.type === 'pista' ? 'farejar pista' : (ITEMS[it.p.type].verbo || 'pegar ' + ITEMS[it.p.type].n.toLowerCase())}`; }
    else $('prompt').style.display = 'none';
    const left = pickups.filter(p => p.pista !== undefined && p.alive);
    if (has(3) && left.length) {
      let best = left[0], bd = 1e9; for (const p of left) { const d = Math.hypot(p.x - P.pos.x, p.z - P.pos.z); if (d < bd) { bd = d; best = p; } }
      const ang = Math.atan2(best.x - P.pos.x, best.z - P.pos.z) - Math.atan2(fx, fz);
      $('faro').style.display = 'flex'; $('faroArr').style.transform = `rotate(${-ang}rad)`; $('faroTxt').textContent = `faro: pista a ${Math.round(bd)} m`;
    } else $('faro').style.display = 'none';
    for (const n of NPC) {
      const st = S.q[n.id], mk = st === 0 ? '!' : st === 1 && n.ready?.(ctx) ? '?' : '';
      tmpV.copy(n.m.g.position); tmpV.y += (n.m.h || 1.5) + .3; const d = tmpV.distanceTo(camera.position); tmpV.project(camera);
      if (tmpV.z > 1 || d > 40) { n.tag.style.display = 'none'; continue; }
      n.tag.style.display = 'block'; n.tag.style.left = (tmpV.x * .5 + .5) * innerWidth + 'px'; n.tag.style.top = (-tmpV.y * .5 + .5) * innerHeight + 'px';
      n.tag.innerHTML = (mk ? `<span class="mk">${mk}</span>` : '') + (d < 14 ? n.name : '');
    }
  }

  // ---- loop ----
  const clock = new THREE.Clock();
  let uiT = 0;
  function frame() {
    requestAnimationFrame(frame);
    const dt = Math.min(clock.getDelta(), .05);
    if (playing && !dialogOpen) update(dt);
    else if (!playing) { camYaw += dt * .05; update(0.0001); }
    uiT -= dt; if (uiT <= 0) { drawUI(); uiT = .1; }
    renderer.render(scene, camera);
  }
  frame();
  window.__capi = { camera, cam: () => ({ camYaw, camPitch, camDist, camCur }), step: (n, k = {}) => { Object.assign(keys, k); for (let i = 0; i < n; i++) update(.05); for (const c in k) keys[c] = false; }, ctx, P, S, O, NPC, pickups, interact, DLG, win, start: () => startGame(true) };
}
