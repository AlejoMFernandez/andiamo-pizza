(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const celu = matchMedia('(max-width: 767px)').matches;
  const plata = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS', maximumFractionDigits: 0 });

  // Productos: se completan con la carta del kit (lo que edita el dueño en /admin)
  const FOTO = { 'margarita': 'margherita', 'napo-pesto': 'napo-pesto', 'cuatro-quesos': 'cuatro-quesos', 'pera-roque': 'pera-roque', 'jamon-morron': 'jamon-morron', 'funghi': 'funghi', 'fuga-rellena': 'fugazza', 'crudo-verdes': 'crudo-verdes', 'polpettine': 'polpettine', 'pepperoni': 'pepperoni', 'muzza': 'muzza', 'morta': 'morta' };
  let PROD = {};
  document.addEventListener('kit:carta', (e) => { PROD = {}; (e.detail.productos || []).forEach(p => { PROD[p.id] = p; }); pintarReceta(); prepararPlato(e.detail.el); });
  const kit = () => window.__kit;
  const precioDe = (p) => (p && p.precio != null ? plata.format(p.precio) : 'Consultar');
  const sumar = (id, origen) => {
    const p = PROD[id];
    if (!kit() || !p || p.precio == null) { avisar('Este plato se consulta por WhatsApp'); return; }
    kit().carrito.agregar(id, 1, { origen });
  };

  /* ---------------- aviso ---------------- */
  let tAviso;
  function avisar(txt) { const a = $('#aviso'); if (!a) return; a.textContent = txt; a.classList.add('ver'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('ver'), 2400); }

  /* ---------------- intro: la masa gira y se vuelve la O ---------------- */
  const masa = $('.masa');
  function terminarIntro() {
    html.classList.remove('con-intro');
    document.body.style.overflow = '';
    setTimeout(() => html.classList.remove('arma'), 1700);
  }
  if (html.classList.contains('con-intro')) {
    document.body.style.overflow = 'hidden';
    const esperar = celu ? Promise.resolve() : Promise.race([document.fonts ? document.fonts.ready : Promise.resolve(), new Promise(r => setTimeout(r, 600))]);
    esperar.then(() => {
      setTimeout(() => {
        const o = $('.heroA .marca .o');
        if (o && masa) {
          const r = o.getBoundingClientRect();
          masa.style.transform = `translate(${r.left + r.width / 2 - innerWidth / 2}px, ${r.top + r.height / 2 - innerHeight / 2}px) scale(${r.width / 120}) rotate(200deg)`;
          masa.classList.add('vuela');
        }
        setTimeout(() => html.classList.add('arma'), celu ? 120 : 300);
        setTimeout(terminarIntro, celu ? 1150 : 1650);
      }, celu ? 260 : 560);
    });
  }

  /* ---------------- entradas al scrollear ---------------- */
  const io = new IntersectionObserver((es) => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visto'); io.unobserve(e.target); } }), { threshold: .12 });
  $$('.rv').forEach(el => io.observe(el));

  /* ---------------- bloqueo de scroll para popups (anda en iPhone) ---------------- */
  let y0 = 0, bloqueos = 0;
  function bloquear() { if (bloqueos++ === 0) { y0 = scrollY; document.body.style.cssText = `position:fixed;top:-${y0}px;left:0;right:0`; html.classList.add('pill-off', 'popup-on'); } }
  function liberar() { if (--bloqueos <= 0) { bloqueos = 0; html.classList.remove('popup-on'); document.body.style.cssText = ''; html.style.scrollBehavior = 'auto'; scrollTo(0, y0); html.style.scrollBehavior = ''; html.classList.toggle('pill-off', vistos.size > 0); } }

  /* ---------------- menú ---------------- */
  const menu = $('#menu'), bMenu = $('.porcion-btn');
  function abrirMenu() { menu.inert = false; menu.classList.add('abierto'); bMenu.setAttribute('aria-expanded', 'true'); bloquear(); setTimeout(() => $('a', menu).focus({ preventScroll: true }), 60); }
  function cerrarMenu(destino) {
    if (!menu.classList.contains('abierto')) return;
    menu.classList.remove('abierto'); menu.inert = true; bMenu.setAttribute('aria-expanded', 'false'); liberar();
    if (destino) { const d = $(destino); d && d.scrollIntoView({ behavior: 'smooth' }); } else bMenu.focus({ preventScroll: true });
  }
  bMenu.addEventListener('click', abrirMenu);
  $('.cerrar-m', menu).addEventListener('click', () => cerrarMenu());
  $$('a[href^="#"]', menu).forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); cerrarMenu(a.getAttribute('href')); }));

  /* ---------------- ficha de la pizza (hero) ---------------- */
  const velo = $('#velo');
  let fichaId = null, focoPrevio = null;
  function abrirFicha(b) {
    const id = b.dataset.pizza, p = PROD[id];
    fichaId = id; focoPrevio = b;
    $('#f-img').src = `img/p-${b.dataset.img}.webp`;
    $('#f-nombre').textContent = p ? p.nombre : b.querySelector('.tag').textContent;
    $('#f-ing').textContent = p ? p.descripcion : '';
    $('#f-precio').textContent = p ? precioDe(p) : '';
    velo.hidden = false; bloquear(); requestAnimationFrame(() => velo.classList.add('ver'));
    $('.cerrar', velo).focus({ preventScroll: true });
  }
  function cerrarFicha() {
    if (!velo || velo.hidden) return;
    velo.classList.remove('ver');
    setTimeout(() => { velo.hidden = true; liberar(); focoPrevio && focoPrevio.focus({ preventScroll: true }); }, 280);
  }
  $$('.pz').forEach(b => b.addEventListener('click', () => abrirFicha(b)));
  velo.addEventListener('click', (e) => { if (e.target === velo) cerrarFicha(); });
  $('.cerrar', velo).addEventListener('click', cerrarFicha);
  $('#f-mas').addEventListener('click', (e) => { const id = fichaId; cerrarFicha(); setTimeout(() => sumar(id, focoPrevio), 300); });

  /* ---------------- carta: el plato de la izquierda (desktop) ---------------- */
  const plato = $('.plato');
  let platoId = 'margarita';
  function mostrarEnPlato(id) {
    if (!plato || id === platoId) return;
    platoId = id;
    const p = PROD[id], f = FOTO[id], img = $('.foto', plato), iso = $('.iso', plato);
    $('b', plato).textContent = p ? p.nombre : '';
    $('span', plato).textContent = p ? (p.descripcion || '') : '';
    if (f) {
      iso.hidden = true; img.hidden = false;
      img.classList.add('sale');
      setTimeout(() => { img.src = `img/p-${f}.webp`; img.onload = () => img.classList.remove('sale'); }, 180);
    } else { img.hidden = true; iso.hidden = false; }
  }
  function prepararPlato(el) {
    if (!plato || !el) return;
    let raf = 0;
    el.addEventListener('pointerover', (e) => {
      const it = e.target.closest('.kit-item'); if (!it) return;
      cancelAnimationFrame(raf); raf = requestAnimationFrame(() => mostrarEnPlato(it.dataset.id));
    });
    el.addEventListener('focusin', (e) => { const it = e.target.closest('.kit-item'); if (it) mostrarEnPlato(it.dataset.id); });
    el.addEventListener('click', (e) => {
      const tab = e.target.closest('.kit-tab'); if (!tab) return;
      const first = $(`.kit-carta__panel:not([hidden]) .kit-item`, el);
      if (first) mostrarEnPlato(first.dataset.id);
      // la pestaña activa siempre a la vista
      tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
    });
  }

  /* ---------------- WOW: rompé el vidrio ---------------- */
  const EM = {
    terapia: ['margarita', 'La terapia: el horno.'],
    partido: ['pepperoni', 'Para gritar los goles con la boca llena.'],
    lunes: ['crudo-verdes', 'Lunes crudo y verde, como manda la casa.'],
    antojo: ['pera-roque', 'Dulce y salado. Sí, funciona.'],
    lluvia: ['morta', 'Que llueva: vos tenés mortadela y pistacho.'],
    juntada: ['napo-pesto', 'Una al centro de la mesa y que vuele.']
  };
  const SLICE = { 'margarita': 'margherita', 'pepperoni': 'pepperoni', 'crudo-verdes': 'crudo-verdes', 'pera-roque': 'pera-roque', 'morta': 'morta', 'napo-pesto': 'napo-pesto' };
  const caja = $('.caja');
  let recetaId = 'margarita', recetaDosis = EM.terapia[1];
  function pintarReceta() {
    const p = PROD[recetaId]; if (!p) return;
    $('#r-nombre').textContent = p.nombre;
    $('#r-ing').textContent = p.descripcion;
    $('#r-dosis').textContent = recetaDosis;
    const rp = $('#r-precio'); if (rp) rp.textContent = precioDe(p);
  }
  if (caja) {
    const NS = 'http://www.w3.org/2000/svg';
    const grietas = $('.grietas', caja), astillas = $('.astillas', caja), vidrios = $$('.vidrio', caja);
    const img = $('#img-porcion'), porcion = $('.porcion', caja), martillo = $('.martillo', caja), receta = $('.receta', caja);
    const botones = $$('.alarma');
    let num = 0, ocupado = false;
    const rnd = (a, b) => a + Math.random() * (b - a);
    function romper(clave) {
      if (ocupado) return; ocupado = true;
      if (!clave) clave = Object.keys(EM)[Math.floor(Math.random() * 6)];
      const em = EM[clave];
      recetaId = em[0]; recetaDosis = em[1]; num++;
      botones.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.em === clave)));
      receta.classList.remove('ver');
      grietas.replaceChildren(); astillas.replaceChildren();
      vidrios.forEach(v => { v.style.opacity = ''; });
      img.setAttribute('href', `img/s-${SLICE[recetaId]}.webp`);
      martillo.classList.remove('golpe'); void martillo.getBoundingClientRect(); martillo.classList.add('golpe');
      const ix = rnd(250, 350), iy = rnd(230, 360);
      setTimeout(() => {
        const puntas = [];
        for (let j = 0; j < 10; j++) {
          const ang = (j / 10) * Math.PI * 2 + rnd(-.18, .18);
          let d = `M${ix.toFixed(1)} ${iy.toFixed(1)}`;
          const largo = rnd(260, 420);
          for (let s = 1; s <= 6; s++) {
            const t = largo * s / 6;
            d += ` L${(ix + Math.cos(ang) * t + rnd(-12, 12)).toFixed(1)} ${(iy + Math.sin(ang) * t + rnd(-12, 12)).toFixed(1)}`;
          }
          puntas.push([ix + Math.cos(ang) * 600, iy + Math.sin(ang) * 600]);
          const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d);
          p.setAttribute('pathLength', '1'); p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1';
          p.style.transition = `stroke-dashoffset .28s ${j * 12}ms cubic-bezier(.2,.8,.2,1)`;
          grietas.appendChild(p);
        }
        for (let rr = 1; rr <= 2; rr++) {
          const c = document.createElementNS(NS, 'circle');
          c.setAttribute('cx', ix); c.setAttribute('cy', iy); c.setAttribute('r', 34 * rr + rnd(-6, 6));
          c.setAttribute('pathLength', '1'); c.style.cssText = 'fill:none;stroke:#fff;stroke-width:2;stroke-dasharray:.08 .05;opacity:.9';
          grietas.appendChild(c);
        }
        requestAnimationFrame(() => $$('path', grietas).forEach(p => { p.style.strokeDashoffset = '0'; }));
        setTimeout(() => {
          vidrios.forEach(v => { v.style.opacity = '0'; });
          for (let j = 0; j < puntas.length; j++) {
            const a = puntas[j], b = puntas[(j + 1) % puntas.length];
            const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
            const pol = document.createElementNS(NS, 'polygon');
            const p1 = [ix + (a[0] - ix) * .35, iy + (a[1] - iy) * .35], p2 = [ix + (b[0] - ix) * .35, iy + (b[1] - iy) * .35];
            pol.setAttribute('points', [[ix, iy], p1, [ix + (mx - ix) * .4, iy + (my - iy) * .4], p2].map(q => q.map(v => v.toFixed(1)).join(',')).join(' '));
            pol.style.transformBox = 'fill-box'; pol.style.transformOrigin = 'center';
            astillas.appendChild(pol);
            pol.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${(mx - ix) * .25}px, ${rnd(380, 560)}px) rotate(${rnd(-70, 70)}deg)`, opacity: 0 }],
              { duration: rnd(650, 950), easing: 'cubic-bezier(.4,0,.8,.6)', fill: 'forwards' });
          }
          grietas.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 380, fill: 'forwards' });
          porcion.classList.remove('sale'); void porcion.getBoundingClientRect(); porcion.classList.add('sale');
          $('#r-num').textContent = String(num).padStart(2, '0');
          pintarReceta();
          receta.classList.add('ver');
          setTimeout(() => { ocupado = false; }, 420);
        }, 330);
      }, 190);
    }
    botones.forEach(b => b.addEventListener('click', () => romper(b.dataset.em)));
    $('.toque', caja).addEventListener('click', () => romper(null));
    $('#r-mas').addEventListener('click', (e) => sumar(recetaId, e.currentTarget));
    const ioImg = new IntersectionObserver(es => { if (es[0].isIntersecting) { ioImg.disconnect(); if (!img.getAttribute('href')) img.setAttribute('href', img.dataset.href); } }, { rootMargin: '400px' });
    ioImg.observe(caja);
    const ioRomper = new IntersectionObserver(es => { if (es[0].isIntersecting) { ioRomper.disconnect(); setTimeout(() => romper('terapia'), 500); } }, { threshold: .55 });
    ioRomper.observe(caja);
  }

  /* ---------------- filas que se arrastran con el mouse ---------------- */
  $$('[data-arrastre]').forEach((fila) => {
    let x0 = 0, s0 = 0, abajo = false, movio = false, vel = 0, ultX = 0, ultT = 0, raf = 0;
    fila.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || fila.scrollWidth <= fila.clientWidth) return;
      abajo = true; movio = false; x0 = ultX = e.clientX; s0 = fila.scrollLeft; ultT = performance.now(); vel = 0; cancelAnimationFrame(raf);
    });
    addEventListener('pointermove', (e) => {
      if (!abajo) return;
      const dx = e.clientX - x0;
      if (!movio && Math.abs(dx) > 5) { movio = true; fila.classList.add('arrastra'); try { fila.setPointerCapture(e.pointerId); } catch (_) {} }
      if (movio) { fila.scrollLeft = s0 - dx; const t = performance.now(); vel = (e.clientX - ultX) / Math.max(1, t - ultT); ultX = e.clientX; ultT = t; e.preventDefault(); }
    });
    const soltar = () => {
      if (!abajo) return; abajo = false;
      if (movio) {
        let v = vel * 16;
        const inercia = () => { if (Math.abs(v) < .5) { fila.classList.remove('arrastra'); return; } fila.scrollLeft -= v; v *= .92; raf = requestAnimationFrame(inercia); };
        inercia();
      }
    };
    addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
    fila.addEventListener('click', (e) => { if (movio) { e.preventDefault(); e.stopPropagation(); movio = false; } }, true);
    fila.addEventListener('dragstart', (e) => e.preventDefault());
  });

  /* ---------------- visor de fotos ---------------- */
  const visor = $('#visor'), G = window.GALERIA || [];
  let vi = 0, focoVisor = null;
  function verFoto(i) {
    vi = (i + G.length) % G.length;
    const im = $('#v-img');
    im.style.opacity = '0';
    const n = new Image(); n.onload = () => { im.src = G[vi].src; im.alt = G[vi].alt; im.style.opacity = '1'; }; n.src = G[vi].src;
    $('#v-n').textContent = `${vi + 1} / ${G.length}`;
  }
  function abrirVisor(i) { focoVisor = document.activeElement; visor.inert = false; visor.classList.add('abierto'); bloquear(); verFoto(i); $('[data-v-cerrar]', visor).focus({ preventScroll: true }); }
  function cerrarVisor() { if (!visor.classList.contains('abierto')) return; visor.classList.remove('abierto'); visor.inert = true; liberar(); focoVisor && focoVisor.focus({ preventScroll: true }); }
  $$('.foto-b').forEach(b => b.addEventListener('click', () => abrirVisor(+b.dataset.i)));
  $('[data-ver-todas]')?.addEventListener('click', () => abrirVisor(0));
  $('[data-v-cerrar]', visor).addEventListener('click', cerrarVisor);
  $$('[data-v]', visor).forEach(b => b.addEventListener('click', () => verFoto(vi + +b.dataset.v)));
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__caja')) cerrarVisor(); });
  let sx = null;
  visor.addEventListener('pointerdown', (e) => { sx = e.clientX; });
  visor.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 50) verFoto(vi + (dx < 0 ? 1 : -1)); });

  addEventListener('keydown', (e) => {
    if (visor.classList.contains('abierto')) { if (e.key === 'Escape') cerrarVisor(); if (e.key === 'ArrowRight') verFoto(vi + 1); if (e.key === 'ArrowLeft') verFoto(vi - 1); return; }
    if (e.key === 'Escape') { cerrarFicha(); cerrarMenu(); }
  });

  /* ---------------- abierto / cerrado (hora de Buenos Aires) ---------------- */
  const est = $('[data-estado]');
  if (est) {
    const a = new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Argentina/Buenos_Aires' }));
    const min = a.getHours() * 60 + a.getMinutes(), dom = a.getDay() === 0;
    const abre = dom ? 18 * 60 : 8 * 60 + 30, cierra = 23 * 60 + 30;
    const abierto = min >= abre && min < cierra;
    est.classList.add(abierto ? 'abierto' : 'cerrado');
    let txt;
    if (abierto) txt = 'Abierto ahora · hasta las 23:30 hs';
    else if (min < abre) txt = `Cerrado · abre hoy a las ${dom ? '18:00' : '8:30'} hs`;
    else txt = `Cerrado · abre mañana a las ${a.getDay() === 6 ? '18:00' : '8:30'} hs`;
    $('span', est).textContent = txt;
  }

  /* ---------------- la píldora del panel no tapa el hero ni el WOW en el celu ---------------- */
  const tapan = $$('.heroA, .wow');
  const vistos = new Set();
  const ioPill = new IntersectionObserver((es) => {
    es.forEach(e => (e.isIntersecting ? vistos.add(e.target) : vistos.delete(e.target)));
    html.classList.toggle('pill-off', vistos.size > 0 || bloqueos > 0);
    html.classList.toggle('wow-on', [...vistos].some(v => v.classList.contains('wow')));
  }, { threshold: .05 });
  tapan.forEach(t => ioPill.observe(t));
  // en el celu la píldora del panel aparece recién al final (cómo llegar y pie), donde no tapa nada
  const fin = $('.pie');
  if (fin) new IntersectionObserver((es) => html.classList.toggle('pill-fin', es[0].isIntersecting), { threshold: .2 }).observe(fin);

  /* ---------------- flotantes que se corren: si hay un botón o link debajo, se apartan ---------------- */
  const INTER = 'a[href], button, input, select, textarea, [role="button"], .kit-qty, [data-kit-qty], .kit-add, .leaflet-control';
  let rafF = 0;
  function chequearFlotantes() {
    rafF = 0;
    const inter = [...document.querySelectorAll(INTER)];
    ['.kit-fab', '.kit-demo-pill'].forEach((sel) => {
      const f = document.querySelector(sel); if (!f) return;
      const r = f.getBoundingClientRect(); if (!r.width || r.bottom < 0) return;
      let tapa = false; const m = f.classList.contains('se-corre') ? 22 : 4;
      for (const e of inter) {
        if (f.contains(e) || e.closest('.kit-fab, .kit-demo-pill, .menu, .visor, .velo, .kit-pop, .porcion-btn')) continue;
        const q = e.getBoundingClientRect();
        if (q.bottom < r.top - m || q.top > r.bottom + m || q.right < r.left - m || q.left > r.right + m || !q.width || !q.height) continue;
        if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') continue;
        tapa = true; break;
      }
      f.classList.toggle('se-corre', tapa);
    });
  }
  const pedirChequeo = () => { if (!rafF) rafF = requestAnimationFrame(chequearFlotantes); };
  addEventListener('scroll', pedirChequeo, { passive: true });
  addEventListener('resize', pedirChequeo);
  document.addEventListener('click', () => setTimeout(pedirChequeo, 450));
  addEventListener('scrollend', pedirChequeo);
  setTimeout(() => setInterval(pedirChequeo, 900), 3000);

  /* ---------------- hero: el tamaño de las pizzas sale del lugar que queda ---------------- */
  const vit = $('.vitrina'), centro = $('.vitrina .centro');
  function medirHero() {
    if (!vit || !centro) return;
    const desk = matchMedia('(min-width: 768px)').matches;
    const cs = getComputedStyle(vit);
    const alto = vit.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
    const ancho = vit.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const c = centro.getBoundingClientRect().height;
    const filas = desk ? 2 : 4, cols = desk ? 5 : 3;
    const lado = Math.max(56, Math.min(300, (alto - c) / filas - (desk ? 18 : 10), ancho / cols * (desk ? .82 : .86)));
    vit.style.setProperty('--pzs', `${Math.floor(lado)}px`);
  }
  medirHero();
  document.fonts && document.fonts.ready.then(medirHero);
  let tH = 0; addEventListener('resize', () => { clearTimeout(tH); tH = setTimeout(medirHero, 120); });
})();
