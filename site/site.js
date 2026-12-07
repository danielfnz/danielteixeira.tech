/* Animações do site. Só opacity e transform; respeita "reduzir movimento" e economia de dados.
   Sem dependências, sem rastreamento. Complementa ds/ds.js (entrada ao rolar, menu, tema). */
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");

  /* Entrada escalonada: cada filho recebe o seu atraso (--i), no máximo 6 passos */
  var groups = document.querySelectorAll("[data-in] .ds-cards, [data-in] .ds-stats, [data-in] .ds-flow, [data-in] .ds-figs, .site-rows");
  groups.forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty("--i", Math.min(i, 6)); });
  });

  /* Números que contam até o valor final (só inteiros simples, ex.: 12, 120, ~29) */
  if (!reduce.matches && "IntersectionObserver" in window) {
    var counters = [];
    document.querySelectorAll(".ds-stat__val").forEach(function (el) {
      var n = el.firstChild;
      if (!n || n.nodeType !== 3) return;
      var m = /^(~?)(\d+)\s*$/.exec(n.nodeValue);
      if (m) counters.push({ node: n, prefix: m[1], to: parseInt(m[2], 10), el: el });
    });
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        io.unobserve(e.target);
        var c = counters.filter(function (x) { return x.el === e.target; })[0];
        var t0 = null, dur = 1100;
        var step = function (t) {
          if (t0 === null) t0 = t;
          var u = Math.min(1, (t - t0) / dur), k = 1 - Math.pow(1 - u, 3);
          c.node.nodeValue = c.prefix + Math.round(c.to * k);
          if (u < 1) requestAnimationFrame(step);
        };
        c.node.nodeValue = c.prefix + "0";
        requestAnimationFrame(step);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (c) { io.observe(c.el); });
  }

  /* Capas em movimento: o vídeo só é criado quando o card aparece e só toca enquanto está na tela.
     Com movimento reduzido, economia de dados ou erro no vídeo, fica a imagem. */
  var covers = document.querySelectorAll("[data-motion]");
  var saveData = navigator.connection && navigator.connection.saveData;
  if (covers.length && !saveData && "IntersectionObserver" in window) {
    var videoOf = function (box) {
      var v = box.querySelector(".site-motion");
      if (v) return v;
      v = document.createElement("video");
      v.className = "site-motion";
      v.muted = true; v.loop = true; v.playsInline = true;
      v.setAttribute("muted", ""); v.setAttribute("playsinline", ""); v.setAttribute("aria-hidden", "true");
      v.setAttribute("disablepictureinpicture", "");
      v.addEventListener("playing", function () { v.classList.add("is-on"); });
      v.addEventListener("error", function () { v.remove(); });
      v.src = box.dataset.motion;
      box.appendChild(v);
      return v;
    };
    var seen = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        var v = e.target.querySelector(".site-motion");
        if (e.isIntersecting && !reduce.matches) {
          var p = videoOf(e.target).play();
          if (p && p.catch) p.catch(function () {});
        } else if (v) { v.pause(); }
      });
    }, { threshold: 0.15 });
    var watch = function () { covers.forEach(function (b) { seen.unobserve(b); seen.observe(b); }); };
    watch();
    reduce.addEventListener("change", function () {
      if (reduce.matches) document.querySelectorAll(".site-motion").forEach(function (v) { v.pause(); v.classList.remove("is-on"); });
      else watch();
    });
  }
})();
