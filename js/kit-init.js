import { initKit } from '../kit/kit.js?v=1';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TAGS = { casa: ['De la casa', 'casa'], veggie: ['Veggie', ''], picante: ['Pica', 'picante'] };

function template(p, ctx) {
  const foto = p.foto
    ? `<div class="it-foto"><img src="${esc(ctx.asset(p.foto))}" width="60" height="60" loading="lazy" decoding="async" alt=""></div>`
    : `<div class="it-foto it-foto--vacia"><img src="img/isotipo.svg" width="100" height="120" alt="" loading="lazy"></div>`;
  const tags = (p.etiquetas || []).filter((t) => TAGS[t]).map((t) => `<span class="it-tag${TAGS[t][1] ? ' it-tag--' + TAGS[t][1] : ''}">${TAGS[t][0]}</span>`).join('');
  const precio = ctx.money(p.precio) ?? 'Consultar';
  return `${foto}
    <div class="it-body"><h3 class="it-nom">${esc(p.nombre)}${tags}</h3>${p.descripcion ? `<p class="it-desc">${esc(p.descripcion)}</p>` : ''}</div>
    <div class="it-side"><span class="it-precio">${esc(precio)}</span>${ctx.carrito && ctx.pedible(p) ? `<div data-kit-qty="${esc(p.id)}"></div>` : ''}</div>`;
}

const kit = await initKit({
  config: 'cliente.json',
  carta: { template, itemClass: 'it' },
  carrito: { label: 'Tu pedido' },
  imagenes: { lqip: 'img/lqip.json' },
  badge: true,
});
window.__kit = kit;

// Carta en hojas de alto fijo: 4 platos por hoja en el celu, 6 en la compu (2 columnas)
const FL = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d === 'i' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
function paginar(el, soloHojas) {
  if (!el) return;
  const porHoja = matchMedia('(min-width: 1024px)').matches ? 6 : 4;
  let nav = el.querySelector(':scope > .hojas');
  if (!nav) {
    nav = document.createElement('div');
    nav.className = 'hojas';
    nav.innerHTML = `<button type="button" class="hojas__b" data-d="-1">${FL('i')}Anterior</button><span class="hojas__n" aria-live="polite"></span><button type="button" class="hojas__b" data-d="1">Siguiente${FL('d')}</button>`;
    el.appendChild(nav);
    nav.addEventListener('click', (e) => { const b = e.target.closest('.hojas__b'); if (b && el.__ver) el.__ver(el.__hoja + Number(b.dataset.d), true); });
  }
  // alto fijo para todas las secciones: el de la hoja más alta de toda la carta (se mide una vez)
  let max = soloHojas && el.__max ? el.__max : 0;
  const panels = [...el.querySelectorAll('.kit-carta__panel')];
  const activo = panels.find((p) => !p.hidden);
  if (!max) panels.forEach((panel) => {
    panel.style.minHeight = '';
    const items = [...panel.querySelectorAll('.kit-item')];
    const oculto = panel.hidden; panel.hidden = false;
    const n = Math.max(1, Math.ceil(items.length / porHoja));
    for (let h = 0; h < n; h++) { items.forEach((it, i) => { it.hidden = Math.floor(i / porHoja) !== h; }); max = Math.max(max, panel.offsetHeight); }
    items.forEach((it, i) => { it.hidden = i >= porHoja; });
    panel.hidden = oculto;
  });
  el.__max = max;
  panels.forEach((p) => { p.style.minHeight = `${Math.ceil(max) + 24}px`; });
  const items = activo ? [...activo.querySelectorAll('.kit-item')] : [];
  const n = Math.max(1, Math.ceil(items.length / porHoja));
  el.__hoja = 0;
  el.__ver = (h, animar) => {
    el.__hoja = (h + n) % n;
    items.forEach((it, i) => { it.hidden = Math.floor(i / porHoja) !== el.__hoja; if (animar && !it.hidden) { it.style.animation = 'none'; void it.offsetWidth; it.style.animation = ''; } });
    nav.querySelector('.hojas__n').textContent = `${el.__hoja + 1} / ${n}`;
    nav.querySelectorAll('.hojas__b').forEach((b) => { b.disabled = n === 1; });
    if (animar) { const t = el.querySelector('.kit-tabs'); const y = (t || el).getBoundingClientRect().top; if (y < 0) scrollBy({ top: y - 8, behavior: 'smooth' }); }
  };
  el.__ver(0);
}
document.addEventListener('kit:carta', (e) => { const go = () => paginar(e.detail.el); (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => setTimeout(go, 300)); });
document.addEventListener('click', (e) => { if (e.target.closest('#carta-local .kit-tab')) requestAnimationFrame(() => paginar(document.querySelector('#carta-local'), true)); });
let tRes = 0, w0 = innerWidth;
addEventListener('resize', () => { if (innerWidth === w0) return; w0 = innerWidth; clearTimeout(tRes); tRes = setTimeout(() => paginar(document.querySelector('#carta-local')), 250); });
