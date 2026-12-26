// Controles de toque do CAPI (tablet e celular).
// Joystick que aparece onde o polegar encosta na metade esquerda da tela, arrasto na metade
// direita gira a câmera, pinça aproxima/afasta, e botões grandes para as ações.
// Liga sozinho em aparelho de toque e no primeiro toque na tela; desliga quando alguém usa
// o teclado para andar, para não atrapalhar quem joga no computador.

const CSS = `
#toque{position:fixed;inset:0;pointer-events:none;z-index:6;display:none;font-family:Georgia,serif}
body.toque #toque{display:block}
#toque.oculto .tq{visibility:hidden}
#toque button{pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;-webkit-touch-callout:none;user-select:none;-webkit-user-select:none;margin:0;padding:0;font-family:inherit;color:#fff6e0;
  background:rgba(35,22,10,.55);border:3px solid rgba(255,233,194,.45);border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1;transition:background .1s,transform .08s;position:absolute}
#toque button.on,#toque button:active{background:rgba(46,139,168,.85);border-color:#ffd27a;transform:scale(.94)}
#toque button small{font-size:11px;margin-top:3px;letter-spacing:.02em;opacity:.95}
#toque button[hidden]{display:none}
.tq-pular{right:calc(22px + env(safe-area-inset-right));bottom:calc(26px + env(safe-area-inset-bottom));width:92px;height:92px;font-size:34px}
.tq-mergulhar{right:calc(126px + env(safe-area-inset-right));bottom:calc(18px + env(safe-area-inset-bottom));width:72px;height:72px;font-size:26px}
.tq-correr{right:calc(118px + env(safe-area-inset-right));bottom:calc(104px + env(safe-area-inset-bottom));width:66px;height:66px;font-size:24px}
.tq-chamado{right:calc(34px + env(safe-area-inset-right));bottom:calc(132px + env(safe-area-inset-bottom));width:66px;height:66px;font-size:24px}
.tq-tela{left:calc(14px + env(safe-area-inset-left));top:50%;margin-top:-22px!important;width:44px;height:44px;font-size:20px;border-width:2px!important;opacity:.8}
#toque .base{position:absolute;width:132px;height:132px;margin:-66px 0 0 -66px;border-radius:50%;border:3px solid rgba(255,233,194,.4);background:radial-gradient(circle,rgba(35,22,10,.15),rgba(35,22,10,.45));pointer-events:none}
#toque .base.dica{opacity:.55}
#toque .base.dica::after{content:"arraste para andar";position:absolute;left:50%;top:100%;transform:translateX(-50%);margin-top:6px;font-size:12px;white-space:nowrap;text-shadow:0 1px 3px #000;opacity:.9}
#toque .pino{position:absolute;left:50%;top:50%;width:58px;height:58px;margin:-29px 0 0 -29px;border-radius:50%;background:rgba(255,233,194,.85);box-shadow:0 2px 8px rgba(0,0,0,.4)}
/* celular deitado: o botão de tela cheia fica entre o painel e o joystick, sem encostar em nenhum */
@media (max-height:430px){.tq-tela{top:182px}}
#girar{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:30;display:none;padding:18px 22px;border-radius:14px;background:rgba(35,22,10,.88);border:2px solid rgba(255,233,194,.4);color:#fff6e0;font:17px/1.4 Georgia,serif;text-align:center;max-width:78vw;pointer-events:auto}
#girar b{display:block;font-size:40px;margin-bottom:6px}
@media (orientation:portrait) and (max-width:620px){body.toque #girar{display:block}}
`;

// texto com teclas -> texto para quem joga no toque
const TROCAS = [
  [/\(E\)/g, '(toque no aviso 👆)'],
  [/\(Espaço\)/g, '(botão ⬆)'],
  [/[Ss]egure C/g, m => (m[0] === 'S' ? 'S' : 's') + 'egure o botão ⬇'],
  [/[Ss]egure Shift para correr/g, m => (m[0] === 'S' ? 'L' : 'l') + 'igue o botão 🏃 para correr'],
  [/\bF chama\b/g, 'o botão 📣 chama'],
  [/\bF revela pistas\b/g, '📣 revela pistas'],
  [/ ?<small>\(J\)<\/small>/g, ''],
  [/ · <kbd>J<\/kbd>/g, ' · toque aqui'],
  [/ · G alterna/g, ''],
];

export function montarToque(op) {
  const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
  const raiz = document.createElement('div'); raiz.id = 'toque';
  raiz.innerHTML = `
    <div class="base dica tq"><div class="pino"></div></div>
    <button class="tq tq-pular" aria-label="Pular / subir na água">⬆<small>pular</small></button>
    <button class="tq tq-mergulhar" aria-label="Mergulhar" hidden>⬇<small>mergulhar</small></button>
    <button class="tq tq-correr" aria-label="Correr" aria-pressed="false">🏃<small>correr</small></button>
    <button class="tq tq-chamado" aria-label="Chamado do bando" hidden>📣<small>chamar</small></button>
    <button class="tq-tela" aria-label="Tela cheia" hidden>⛶</button>`;
  document.body.appendChild(raiz);
  const girar = document.createElement('div'); girar.id = 'girar';
  girar.innerHTML = '<b>🔄</b>Vire o celular de lado para jogar melhor.';
  girar.onclick = () => girar.remove();
  document.body.appendChild(girar);

  const q = s => raiz.querySelector(s);
  const base = q('.base'), pino = q('.pino');
  const T = { on: false, eixo: { x: 0, y: 0, m: 0 }, correr: false };
  const R = 52; // raio útil do joystick, em px
  let joy = null; // { id, x0, y0 }
  const cam = new Map(); // pointerId -> {x, y}
  let pinca = 0;

  function ligar(on) {
    if (T.on === on) return;
    T.on = on; document.body.classList.toggle('toque', on);
    if (!on) soltarTudo();
    op.mudou?.(on);
  }
  function soltarTudo() {
    joy = null; T.eixo = { x: 0, y: 0, m: 0 }; cam.clear(); pinca = 0; repousa();
    op.segurar('Space', false); op.segurar('KeyC', false);
  }
  // joystick em repouso: mostra onde ele fica, como dica
  function repousa() {
    base.classList.add('dica');
    base.style.left = `calc(${Math.max(innerHeight <= 430 ? 135 : 90, innerWidth * .13)}px + env(safe-area-inset-left))`;
    base.style.top = (innerHeight - Math.max(130, innerHeight * .26)) + 'px';
    pino.style.transform = '';
  }
  repousa(); addEventListener('resize', () => { if (!joy) repousa(); });

  // ---- área do jogo (canvas): joystick à esquerda, câmera à direita ----
  const cv = op.canvas;
  cv.style.touchAction = 'none';
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    e.preventDefault(); // evita os eventos de mouse "de mentira" que o navegador gera depois do toque
    ligar(true);
    if (!op.ativo()) return;
    cv.setPointerCapture?.(e.pointerId);
    if (!joy && e.clientX < innerWidth * .45) {
      joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY };
      base.classList.remove('dica'); base.style.left = e.clientX + 'px'; base.style.top = e.clientY + 'px';
      return;
    }
    cam.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (cam.size === 2) pinca = distCam();
  }, { passive: false });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType !== 'touch') return;
    if (joy && e.pointerId === joy.id) {
      let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const d = Math.hypot(dx, dy);
      // a base segue o dedo quando ele passa muito da borda: não precisa voltar o polegar
      if (d > R * 1.6) { const k = (d - R * 1.6) / d; joy.x0 += dx * k; joy.y0 += dy * k; dx = e.clientX - joy.x0; dy = e.clientY - joy.y0; base.style.left = joy.x0 + 'px'; base.style.top = joy.y0 + 'px'; }
      const dd = Math.hypot(dx, dy), m = Math.min(1, dd / R), k = dd > 0 ? m / dd : 0;
      T.eixo = m < .12 ? { x: 0, y: 0, m: 0 } : { x: dx * k, y: -dy * k, m }; // zona morta pequena
      const v = Math.min(dd, R); pino.style.transform = dd > 0 ? `translate(${dx / dd * v}px,${dy / dd * v}px)` : '';
      return;
    }
    const c = cam.get(e.pointerId); if (!c) return;
    if (cam.size >= 2) {
      c.x = e.clientX; c.y = e.clientY; const d = distCam();
      if (pinca > 0 && d > 0) op.zoom(pinca / d); pinca = d; return;
    }
    op.camera(e.clientX - c.x, e.clientY - c.y); c.x = e.clientX; c.y = e.clientY;
  });
  const fim = e => {
    if (e.pointerType !== 'touch') return;
    if (joy && e.pointerId === joy.id) { joy = null; T.eixo = { x: 0, y: 0, m: 0 }; repousa(); }
    cam.delete(e.pointerId); if (cam.size < 2) pinca = 0;
  };
  cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim);
  function distCam() { const [a, b] = [...cam.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }

  // ---- botões ----
  // segurar: o botão fica "apertado" enquanto o dedo estiver nele (pular alto na água, mergulhar)
  function botao(el, { aperta, solta }) {
    el.addEventListener('pointerdown', e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); el.classList.add('on'); if (op.ativo()) aperta?.(); });
    const up = () => { if (!el.classList.contains('on')) return; el.classList.remove('on'); solta?.(); };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', e => e.preventDefault());
  }
  botao(q('.tq-pular'), { aperta: () => { op.pular(); op.segurar('Space', true); }, solta: () => op.segurar('Space', false) });
  botao(q('.tq-mergulhar'), { aperta: () => op.segurar('KeyC', true), solta: () => op.segurar('KeyC', false) });
  botao(q('.tq-chamado'), { aperta: () => op.chamado() });
  const bCorrer = q('.tq-correr');
  bCorrer.addEventListener('pointerdown', e => {
    e.preventDefault(); T.correr = !T.correr;
    bCorrer.setAttribute('aria-pressed', T.correr); bCorrer.style.background = T.correr ? 'rgba(46,139,168,.85)' : ''; bCorrer.style.borderColor = T.correr ? '#ffd27a' : '';
  });

  // tela cheia: no Android e no iPad dá mais espaço e evita que a barra do navegador apareça
  const bTela = q('.tq-tela'), de = document.documentElement;
  const fsOk = document.fullscreenEnabled || document.webkitFullscreenEnabled;
  bTela.hidden = !fsOk;
  bTela.addEventListener('click', () => {
    const cheio = document.fullscreenElement || document.webkitFullscreenElement;
    if (cheio) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else Promise.resolve((de.requestFullscreen || de.webkitRequestFullscreen).call(de)).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  });

  // gesto de pinça do Safari amplia a página inteira: aqui ele é da câmera
  for (const ev of ['gesturestart', 'gesturechange']) document.addEventListener(ev, e => e.preventDefault());

  // quem joga no teclado não precisa dos botões
  addEventListener('keydown', e => { if (/^(Key[WASD]|Arrow)/.test(e.code)) ligar(false); });
  addEventListener('blur', soltarTudo);

  if (matchMedia('(hover: none) and (pointer: coarse)').matches) ligar(true);

  Object.assign(T, {
    // chamado a cada 0,1 s pelo motor
    atualiza({ visivel, nadando, chamado }) {
      raiz.classList.toggle('oculto', !visivel);
      if (!visivel && (joy || cam.size)) soltarTudo();
      q('.tq-mergulhar').hidden = !nadando;
      q('.tq-chamado').hidden = !chamado;
    },
    texto: s => T.on && typeof s === 'string' ? TROCAS.reduce((a, [re, r]) => a.replace(re, r), s) : s,
  });
  return T;
}
