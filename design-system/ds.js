/* Design System · comportamento opcional
   Sem dependências e sem rastreamento. Cada bloco só age se encontrar o seu elemento.
   Carregue com <script src="ds.js" defer></script>. */
(function () {
  var root = document.documentElement;
  root.classList.add('ds-js');

  /* Borda do menu ao rolar */
  var nav = document.querySelector('.ds-nav');
  if (nav) {
    var onScroll = function () { nav.toggleAttribute('data-scrolled', window.scrollY > 4); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* Tema claro/escuro: botão [data-ds-theme]. Guarda a escolha neste navegador. */
  var themeBtn = document.querySelector('[data-ds-theme]');
  try { var saved = localStorage.getItem('ds-theme'); if (saved) root.setAttribute('data-theme', saved); } catch (e) {}
  if (themeBtn) themeBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('ds-theme', next); } catch (e) {}
  });

  /* Menu do celular: .ds-menu-btn abre .ds-menu. Esc e clique em link fecham. */
  var btn = document.querySelector('.ds-menu-btn');
  var menu = document.querySelector('.ds-menu');
  if (btn && menu) {
    var abre = function (sim) {
      btn.setAttribute('aria-expanded', String(sim));
      menu.toggleAttribute('data-open', sim);
      root.classList.toggle('ds-menu-open', sim);
    };
    menu.querySelectorAll('a').forEach(function (a, i) { a.style.setProperty('--n', i); });
    btn.addEventListener('click', function () { abre(btn.getAttribute('aria-expanded') !== 'true'); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) abre(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') abre(false); });
    window.matchMedia('(min-width: 768px)').addEventListener('change', function (m) { if (m.matches) abre(false); });
  }

  /* Entrada ao rolar: [data-in] ganha .is-in uma vez */
  var ins = document.querySelectorAll('[data-in]');
  if (ins.length) {
    if (!('IntersectionObserver' in window)) { ins.forEach(function (el) { el.classList.add('is-in'); }); }
    else {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
      }, { threshold: 0.12 });
      ins.forEach(function (el) { io.observe(el); });
    }
  }

  /* Índice do case: marca o capítulo visível. Links .ds-toc a[href="#id"], capítulos .ds-chapter[id] */
  var links = document.querySelectorAll('.ds-toc a[href^="#"]');
  if (links.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        links.forEach(function (a) { a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + e.target.id); if (a.hasAttribute('aria-current')) a.setAttribute('aria-current', 'true'); });
      });
    }, { rootMargin: '-30% 0px -60% 0px' });
    document.querySelectorAll('.ds-chapter[id]').forEach(function (s) { spy.observe(s); });
  }

  /* Antes e depois: arraste, toque ou use as setas do teclado */
  document.querySelectorAll('.ds-ba').forEach(function (el) {
    var before = el.querySelector('.ds-ba__img--before');
    var handle = el.querySelector('.ds-ba__handle');
    var dragging = false;
    var set = function (p) {
      p = Math.max(0, Math.min(100, p));
      before.style.clipPath = 'inset(0 ' + (100 - p) + '% 0 0)';
      handle.style.left = p + '%';
      el.setAttribute('aria-valuenow', Math.round(p));
    };
    var pct = function (e) { var r = el.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    el.setAttribute('role', 'slider'); el.setAttribute('aria-label', 'Comparar antes e depois');
    el.setAttribute('aria-valuemin', '0'); el.setAttribute('aria-valuemax', '100'); el.setAttribute('aria-valuenow', '50');
    el.tabIndex = 0;
    el.addEventListener('pointerdown', function (e) { dragging = true; el.setPointerCapture(e.pointerId); set(pct(e)); });
    el.addEventListener('pointermove', function (e) { if (dragging) set(pct(e)); });
    el.addEventListener('pointerup', function () { dragging = false; });
    el.addEventListener('pointercancel', function () { dragging = false; });
    el.addEventListener('keydown', function (e) {
      var now = Number(el.getAttribute('aria-valuenow'));
      if (e.key === 'ArrowLeft') { set(now - 5); e.preventDefault(); }
      if (e.key === 'ArrowRight') { set(now + 5); e.preventDefault(); }
    });
  });
})();
