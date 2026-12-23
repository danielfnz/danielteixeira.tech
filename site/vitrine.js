/* Área de modelos: os cards entram de lado e acompanham a rolagem, para frente e para trás.
   Só transform e opacity. Sem JavaScript ou com movimento reduzido, tudo fica parado e visível. */
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll("[data-lado]"));
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!items.length) return;
  var queued = false;

  function draw() {
    queued = false;
    var vh = window.innerHeight, y = window.scrollY;
    var last = document.documentElement.scrollHeight - vh;
    /* no celular o desvio cabe na margem da página, então nenhum texto é cortado */
    var shift = window.innerWidth < 768 ? 20 : 110;
    /* lê tudo antes de escrever, para não recalcular o layout a cada card */
    var tops = items.map(function (li) { return li.getBoundingClientRect().top + y; });
    items.forEach(function (li, i) {
      var card = li.firstElementChild;
      if (reduce.matches) { card.style.transform = card.style.opacity = ""; return; }
      var start = tops[i] - vh;
      var end = Math.min(start + vh * 0.45, last);   /* o fim da página sempre completa a entrada */
      var p = end <= start ? 1 : Math.max(0, Math.min(1, (y - start) / (end - start)));
      p = 1 - Math.pow(1 - p, 2);
      card.style.transform = p === 1 ? "" : "translate3d(" + ((i % 2 ? 1 : -1) * shift * (1 - p)).toFixed(1) + "px,0,0)";
      card.style.opacity = p === 1 ? "" : (0.15 + 0.85 * p).toFixed(3);
    });
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }

  window.addEventListener("scroll", queue, { passive: true });
  window.addEventListener("resize", queue);
  window.addEventListener("load", queue);
  window.addEventListener("pageshow", queue);
  reduce.addEventListener("change", queue);
  draw();
})();
