// Diário da Capi: fichas de bichos, plantas, ambiente e lendas que a Capi encontra pela jornada.
// O progresso é da jornada toda (não de um capítulo): localStorage 'capi-diario'.
// Usado pelo jogo (tecla J) e pela página diario.html.
import { FICHAS, TIPOS } from './conteudo/fichas.js';
import { LENDAS } from './conteudo/lendas.js';
import { CHAPTERS } from './chapters/index.js';

const KEY = 'capi-diario';

// lendas viram fichas do tipo 'lenda'
export const TODAS = [
  ...FICHAS,
  ...Object.entries(LENDAS).map(([cap, l]) => ({ id: l.id, nome: l.titulo, e: l.e, tipo: 'lenda', cap, origem: l.origem, paginas: l.paginas, texto: l.paginas.join(' '), ciencia: l.ciencia })),
];
export const porId = id => TODAS.find(f => f.id === id);

export function carregar() { try { return new Set(JSON.parse(localStorage.getItem(KEY)) || []); } catch { return new Set(); } }
// devolve true se a ficha era nova
export function desbloquear(id) {
  const s = carregar(); if (s.has(id) || !porId(id)) return false;
  s.add(id); localStorage.setItem(KEY, JSON.stringify([...s])); return true;
}

// fichas que um acontecimento do jogo desbloqueia. tipo: 'npc' | 'item' | 'aviso' | 'inicio'
export function gatilhos(cap, tipo, valor = '') {
  const txt = tipo === 'aviso' ? String(valor).replace(/<[^>]+>/g, ' ').toLowerCase() : valor;
  return FICHAS.filter(f => f.em.some(([c, t, v]) => (c === cap || c === '*') && t === tipo &&
    (tipo === 'inicio' || (tipo === 'aviso' ? txt.includes(v.toLowerCase()) : v === valor))));
}

// ---------- interface ----------
const CSS = `
.dia{position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(10,6,2,.62);pointer-events:auto;font-family:Georgia,serif}
.dia[hidden]{display:none}
.dia .livro{background:#f4ead0;color:#4a2c12;width:min(980px,96vw);height:min(680px,92vh);border-radius:14px;border:4px solid #8a6335;box-shadow:0 10px 40px rgba(0,0,0,.5),inset 0 0 70px rgba(138,99,53,.22);display:flex;flex-direction:column;overflow:hidden}
.dia header{display:flex;align-items:center;gap:14px;padding:14px 20px 8px;border-bottom:1.5px solid rgba(138,99,53,.35)}
.dia h2{margin:0;font-size:24px;font-weight:normal;letter-spacing:.04em;flex:1}
.dia h2 small{font-size:14px;color:#8a6335;margin-left:8px}
.dia .x{background:#6b3f1a;color:#fff6e0;border:0;border-radius:8px;padding:7px 13px;font:inherit;font-size:14px;cursor:pointer}
.dia .x:hover{background:#8a5426}
.dia .abas{display:flex;flex-wrap:wrap;gap:6px;padding:10px 20px 4px}
.dia .aba{background:rgba(138,99,53,.14);border:1.5px solid rgba(138,99,53,.35);color:#5a3416;border-radius:20px;padding:4px 11px;font:inherit;font-size:13px;cursor:pointer}
.dia .aba[aria-pressed=true]{background:#8a6335;color:#fff6e0;border-color:#8a6335}
.dia .aba:disabled{opacity:.4;cursor:default}
.dia .corpo{flex:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(260px,330px);min-height:0}
.dia .grade{overflow:auto;padding:10px 20px 20px}
.dia h3{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#a0661e;font-weight:normal;margin:14px 0 8px}
.dia .cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(112px,1fr));gap:8px}
.dia .card{background:#fffaf0;border:2px solid rgba(138,99,53,.3);border-radius:10px;padding:8px 6px;text-align:center;cursor:pointer;font:inherit;color:inherit;line-height:1.25}
.dia .card:hover,.dia .card:focus-visible{border-color:#e9a23b;outline:none}
.dia .card[aria-pressed=true]{border-color:#c46a12;box-shadow:0 0 0 2px rgba(233,162,59,.5)}
.dia .card .em{display:block;font-size:30px;margin-bottom:3px}
.dia .card span{font-size:13px}
.dia .card.bloq{background:rgba(138,99,53,.1);color:#9a8668;cursor:default}
.dia .card.bloq .em{filter:grayscale(1) brightness(.4);opacity:.35}
.dia .card.ameaca::after{content:"ameaçada";display:block;font-size:10px;color:#b33a1e;margin-top:2px;letter-spacing:.05em}
.dia .ficha{border-left:1.5px solid rgba(138,99,53,.35);padding:16px 20px;overflow:auto;background:rgba(255,250,240,.5)}
.dia .ficha .big{font-size:56px;line-height:1}
.dia .ficha h4{font-size:22px;font-weight:normal;margin:8px 0 2px}
.dia .ficha .ci{font-style:italic;color:#8a6335;margin:0 0 10px;font-size:14px}
.dia .ficha p{font-size:15px;line-height:1.5;margin:0 0 10px}
.dia .ficha .sab{border-left:3px solid #e9a23b;padding-left:10px}
.dia .ficha .sab b,.dia .ficha .ver b{display:block;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#a0661e;font-weight:normal}
.dia .ficha .ver{border-left:3px solid #2e8ba8;padding-left:10px}
.dia .ficha .ver b{color:#1f6d86}
.dia .ficha .amc{display:inline-block;background:#b33a1e;color:#fff;border-radius:4px;font-size:11px;padding:1px 7px;letter-spacing:.06em;margin-bottom:8px}
.dia .vazio{color:#8a6335;font-style:italic;font-size:15px;line-height:1.5}
body.toque .dia .tecla{display:none}
.dia .aba,.dia .card,.dia .x{touch-action:manipulation}
@media (max-width:720px) and (min-height:501px){.dia .corpo{grid-template-columns:1fr;grid-template-rows:minmax(0,1fr) auto}.dia .ficha{border-left:0;border-top:1.5px solid rgba(138,99,53,.35);max-height:45vh}}
/* dedo: abas e botão de fechar altos o bastante */
@media (pointer:coarse){.dia .aba,.dia .x{min-height:44px}.dia .aba{padding:4px 14px}}
/* celular deitado: capítulos numa linha só que desliza, para sobrar espaço para as fichas */
@media (max-height:500px){
  .dia .livro{height:96vh}
  .dia header{padding:4px 12px;border-bottom:0}.dia h2{font-size:19px}
  .dia .abas{flex-wrap:nowrap;overflow-x:auto;padding:2px 12px 6px;scrollbar-width:none;border-bottom:1.5px solid rgba(138,99,53,.35)}
  .dia .abas::-webkit-scrollbar{display:none}.dia .aba{flex:none}
  .dia .corpo{grid-template-columns:minmax(0,1fr) minmax(240px,44%)}
  .dia .grade{padding:0 12px 12px}.dia .ficha{padding:10px 14px}
  .dia .ficha .big{font-size:36px;float:right;margin-left:8px}.dia .ficha h4{font-size:19px;margin-top:0}
}
`;
let cssOk = false;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// cria o diário dentro de `alvo` (normalmente document.body). Devolve { abrir(cap), fechar(), aberto() }.
export function montarDiario(alvo, { aoFechar, capAberto = () => 99, podeFechar = true } = {}) {
  if (!cssOk) { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cssOk = true; }
  const el = document.createElement('div'); el.className = 'dia'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Diário da Capi');
  el.innerHTML = `<div class="livro"><header><h2>📖 Diário da Capi<small></small></h2>${podeFechar ? '<button class="x" type="button">Fechar<span class="tecla"> (J)</span></button>' : ''}</header>
    <div class="abas" role="toolbar" aria-label="Capítulos"></div><div class="corpo"><div class="grade"></div><div class="ficha" aria-live="polite"></div></div></div>`;
  alvo.appendChild(el);
  const $ = s => el.querySelector(s);
  let filtro = 'todos', sel = null;
  el.addEventListener('click', e => { if (e.target === el && podeFechar) fechar(); });
  $('.x')?.addEventListener('click', () => fechar());

  function render() {
    const tem = carregar(), visiveis = TODAS.filter(f => filtro === 'todos' || f.cap === filtro);
    $('h2 small').textContent = `${TODAS.filter(f => tem.has(f.id)).length} de ${TODAS.length} fichas`;
    $('.abas').innerHTML = [['todos', 'Todos']].concat(CHAPTERS.map(c => [c.id, `${c.num} · ${c.nome}`]))
      .map(([id, n]) => { const c = CHAPTERS.find(c => c.id === id), bloq = c && c.num > capAberto(); return `<button type="button" class="aba" data-f="${id}" aria-pressed="${filtro === id}" ${bloq ? 'disabled' : ''}>${bloq ? `${c.num} · ?` : esc(n)}</button>`; }).join('');
    $('.grade').innerHTML = Object.entries(TIPOS).map(([t, nome]) => {
      const fs = visiveis.filter(f => f.tipo === t); if (!fs.length) return '';
      return `<h3>${nome} · ${fs.filter(f => tem.has(f.id)).length}/${fs.length}</h3><div class="cards">${fs.map(f => tem.has(f.id)
        ? `<button type="button" class="card${f.ameaca ? ' ameaca' : ''}" data-id="${f.id}" aria-pressed="${sel === f.id}"><span class="em">${f.e}</span><span>${esc(f.nome)}</span></button>`
        : `<div class="card bloq" title="Ainda não encontrada"><span class="em">${f.e}</span><span>???</span></div>`).join('')}</div>`;
    }).join('');
    const f = sel && tem.has(sel) && porId(sel);
    const cap = f && CHAPTERS.find(c => c.id === f.cap);
    $('.ficha').innerHTML = f ? `<div class="big">${f.e}</div><h4>${esc(f.nome)}</h4>` +
      (f.cient ? `<p class="ci">${esc(f.cient)}</p>` : f.origem ? `<p class="ci">${esc(f.origem)}</p>` : '<p class="ci">&nbsp;</p>') +
      (f.ameaca ? '<span class="amc">AMEAÇADA</span>' : '') +
      (f.tipo === 'lenda' ? f.paginas.map(p => `<p>${esc(p)}</p>`).join('') + `<p class="ver"><b>O que tem de verdade</b>${esc(f.ciencia)}</p>`
        : `<p>${esc(f.texto)}</p><p class="sab"><b>Você sabia?</b>${esc(f.sabia)}</p>`) +
      (cap ? `<p class="ci">${f.tipo === 'lenda' ? 'Ouvida' : 'Encontrada'} em: ${cap.num} · ${esc(cap.nome)}</p>` : '')
      : `<p class="vazio">Escolha uma ficha para ler.<br><br>As fichas aparecem sozinhas: converse com os bichos, pegue frutos e plantas, enfrente os perigos de cada lugar. À noite, alguém sempre tem uma lenda para contar. 🌙</p>`;
  }
  el.addEventListener('click', e => {
    const a = e.target.closest('.aba'); if (a && !a.disabled) { filtro = a.dataset.f; render(); return; }
    const c = e.target.closest('.card[data-id]'); if (c) { sel = c.dataset.id; render(); el.querySelector(`.card[data-id="${sel}"]`)?.focus(); }
  });
  function abrir(cap, id) { if (cap) filtro = cap; if (id) sel = id; render(); el.hidden = false; const a = el.querySelector('.aba[aria-pressed=true]'), p = $('.abas'); if (a) p.scrollLeft = a.offsetLeft - p.offsetLeft - 40; (el.querySelector('.card[data-id]') || el.querySelector('.x'))?.focus(); }
  function fechar() { if (el.hidden) return; el.hidden = true; aoFechar?.(); }
  return { abrir, fechar, aberto: () => !el.hidden, render };
}
