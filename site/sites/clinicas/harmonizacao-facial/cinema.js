// Abertura de cinema com imagens reais ou renderizadas: a rolagem passa os quadros da pasta quadros/.
{
  const topo = document.querySelector('[data-cinema]'), palco = topo.querySelector('.palco'), N = +topo.dataset.quadros, raiz = document.documentElement;
  const lim = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), suave = (x, a, b) => { const t = lim((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  const iniciar = primeira => {
    const tela = document.createElement('canvas'), g = tela.getContext('2d'), final = palco.querySelector('.final'), LA = primeira.naturalWidth, AA = primeira.naturalHeight, fotos = [primeira];
    tela.className = 'filme'; tela.setAttribute('aria-hidden', 'true'); palco.prepend(tela);
    let larg = 0, alt = 0, retrato = true, p = -1, vivo = false, id = 0, ultimo = '';
    const medir = () => { larg = palco.clientWidth; alt = palco.clientHeight; retrato = larg < 761 || larg / alt < 1.05; const d = Math.min(devicePixelRatio, 2); tela.width = larg * d; tela.height = alt * d; g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = 'high'; ultimo = ''; };
    const falas = [...palco.querySelectorAll('[data-de]')].map(el => ({ el, a: +el.dataset.de, b: +el.dataset.ate }));
    const FIM = .86; // daqui em diante entra a foto final
    const quadro = p => {
      const alvo = Math.round(lim(p / FIM) * (N - 1)); let q = alvo, k = 0; while (!fotos[q] && k < N) { k++; q = fotos[alvo - k] ? alvo - k : fotos[alvo + k] ? alvo + k : q; }
      const some = 1 - suave(p, .82, .9), chave = q + '|' + some.toFixed(3);
      if (chave !== ultimo && fotos[q]) { ultimo = chave; g.clearRect(0, 0, larg, alt); g.globalAlpha = some;
        // no celular a imagem fica em cima e o texto embaixo; no computador, à direita
        const e = retrato ? Math.min(Math.max(larg / LA, alt * .6 / AA), alt * (alt < 640 ? .6 : .68) / AA) : alt / AA, w = LA * e, h = AA * e; g.drawImage(fotos[q], retrato ? (larg - w) / 2 : larg * .7 - w / 2, retrato ? 44 : 0, w, h); }
      final.style.opacity = suave(p, .82, .92).toFixed(3); final.style.transform = `scale(${(1.12 - suave(p, .82, 1) * .12).toFixed(4)})`;
      for (const f of falas) { const o = Math.min(f.a <= 0 ? 1 : suave(p, f.a, f.a + .04), f.b >= 1 ? 1 : 1 - suave(p, f.b - .04, f.b)); f.el.style.opacity = o.toFixed(3); f.el.style.transform = `translate3d(0,${((f.a > 0 && p < f.a + .04 ? 1 - o : o - 1) * 28).toFixed(1)}px,0)`; f.el.style.visibility = o < .02 ? 'hidden' : ''; }
    };
    const posicao = () => lim((scrollY - topo.offsetTop) / Math.max(1, topo.offsetHeight - palco.offsetHeight));
    raiz.classList.add('cinema'); medir(); new ResizeObserver(() => { medir(); quadro(Math.max(0, p)); }).observe(palco);
    const passo = () => { const q = posicao(); p = p < 0 ? q : Math.abs(q - p) < .0004 ? q : p + (q - p) * .16; quadro(p); id = vivo ? requestAnimationFrame(passo) : 0; };
    new IntersectionObserver(l => { vivo = l[0].isIntersecting; if (vivo && !id) id = requestAnimationFrame(passo); }).observe(palco);
    // Baixa primeiro alguns quadros espalhados e depois completa, para já funcionar em internet lenta
    const ordem = []; for (const s of [8, 4, 2, 1]) for (let i = 0; i < N; i += s) if (i && !ordem.includes(i)) ordem.push(i);
    const baixar = async () => { while (ordem.length) { const i = ordem.shift(), im = new Image(); im.src = `quadros/${String(i).padStart(3, '0')}.webp`; try { await im.decode(); fotos[i] = im; ultimo = ''; } catch { /* o quadro vizinho cobre a falta */ } } };
    topo.pronto = Promise.all([1, 2, 3, 4].map(baixar)); topo.quadro = quadro;
  };
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const um = new Image(); um.src = 'quadros/000.webp'; um.decode().then(() => iniciar(um)).catch(() => {}); }
}
