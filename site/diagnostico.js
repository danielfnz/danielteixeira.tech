/* Diagnóstico em 3 passos. Sem backend: ao final, abre o WhatsApp com as respostas.
   Nada é guardado nem enviado a terceiros; GA4 e Pixel recebem só eventos, nunca nome ou telefone. */
(function () {
  var form = document.getElementById('diag');
  if (!form) return;
  var lang = form.getAttribute('data-lang') === 'en' ? 'en' : 'pt';
  var T = {
    pt: {
      step: 'PASSO', of: 'DE', next: 'Continuar', send: 'Enviar pelo WhatsApp',
      e1: 'Escolha pelo menos uma opção para continuar.', e2: 'Escolha a opção que melhor descreve o seu momento.',
      e3:'Escolha uma opção em cada pergunta.', e3n: 'Informe seu nome completo (nome e sobrenome).', e3p: 'Informe um WhatsApp válido, com DDD.',
      hello: 'Olá, Daniel! Fiz o diagnóstico no seu site e quero conversar.', name: 'Nome', phone: 'WhatsApp', lack: 'O que falta no meu negócio', moment: 'Meu momento', company: 'Empresa (pessoas / faturamento / ramo)'
    },
    en: {
      step: 'STEP', of: 'OF', next: 'Continue', send: 'Send on WhatsApp',
      e3: 'Choose one option in each question.', e1: 'Choose at least one option to continue.', e2: 'Choose the option that best describes where you are.',
      e3n: 'Enter your full name (first and last name).', e3p: 'Enter a valid WhatsApp number, with area code.',
      hello: 'Hi Daniel! I took the diagnosis on your site and I would like to talk.', name: 'Name', phone: 'WhatsApp', lack: 'What my business is missing', moment: 'Where I am now', company: 'Company (people / revenue / field)'
    }
  }[lang];
  var steps = [].slice.call(form.querySelectorAll('[data-step]'));
  var next = form.querySelector('[data-diag-next]'), back = form.querySelector('[data-diag-back]');
  var err = form.querySelector('[data-diag-err]'), lbl = form.querySelector('[data-diag-step]'), pct = form.querySelector('[data-diag-pct]');
  var bars = [].slice.call(form.querySelectorAll('[data-b]')), done = document.querySelector('[data-diag-done]');
  var NUMBER = '5511955040424', cur = 1, total = steps.length;

  function track(n, p) {
    try { if (window.gtag) gtag('event', n, p || {}); } catch (e) {}
  }
  function show(n, focus) {
    cur = n;
    steps.forEach(function (s) { s.hidden = Number(s.getAttribute('data-step')) !== n; });
    bars.forEach(function (b, i) { b.className = i < n ? 'on' : ''; });
    lbl.textContent = T.step + ' 0' + n + ' ' + T.of + ' 0' + total;
    pct.textContent = Math.round(n / total * 100) + '%';
    next.textContent = n === total ? T.send : T.next;
    back.hidden = n === 1;
    err.textContent = '';
    if (focus) { var q = steps[n - 1].querySelector('legend'); if (q) q.focus({ preventScroll: true }); form.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function vals(name) {
    return [].slice.call(form.querySelectorAll('[name="' + name + '"]:checked')).map(function (i) { return i.value; });
  }
  function validate(n) {
    if (n === 1 && !vals('dor').length) return T.e1;
    if (n === 2 && !vals('momento').length) return T.e2;
    if (n === 3 && (!vals('equipe').length || !vals('faturamento').length)) return T.e3;
    if (n === total) {
      var nome = form.nome.value.trim().replace(/\s+/g, ' ');
      if (nome.split(' ').length < 2 || nome.length < 5) { form.nome.focus(); return T.e3n; }
      var d = form.whatsapp.value.replace(/\D/g, '');
      if (d.length < 10 || d.length > 15) { form.whatsapp.focus(); return T.e3p; }
    }
    return '';
  }
  function message() {
    var nome = form.nome.value.trim().replace(/\s+/g, ' ');
    var l = vals('dor').map(function (d) { return '- ' + d; }).join('\n');
    return T.hello + '\n\n' + T.name + ': ' + nome + '\n' + T.phone + ': ' + form.whatsapp.value.trim() + '\n\n' + T.lack + ':\n' + l + '\n\n' + T.moment + ': ' + vals('momento')[0] + '\n\n' + T.company + ': ' + vals('equipe')[0] + ' / ' + vals('faturamento')[0] + (form.ramo.value.trim() ? ' / ' + form.ramo.value.trim() : '');
  }
  next.addEventListener('click', function () {
    var m = validate(cur);
    if (m) { err.textContent = m; return; }
    if (cur < total) { track('ia_diagnostico_step', { step: cur }); show(cur + 1, true); return; }
    var url = 'https://wa.me/' + NUMBER + '?text=' + encodeURIComponent(message());
    track('ia_diagnostico_complete');
    try { if (window.fbq) fbq('track', 'Lead'); } catch (e) {}
    var link = done.querySelector('[data-diag-link]'); link.href = url;
    var msg = message(); var cp = done.querySelector('[data-diag-copy]');
    cp.onclick = function () {
      var ok = function () { cp.textContent = cp.getAttribute('data-copied'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(msg).then(ok, fallback); else fallback();
      function fallback() { var t = document.createElement('textarea'); t.value = msg; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(t); }
    };
    form.hidden = true; done.hidden = false; done.focus({ preventScroll: true });
    var w = window.open(url, '_blank');   // com 'noopener' o retorno seria sempre null
    if (w) { try { w.opener = null; } catch (e) {} } else { location.href = url; }
  });
  back.addEventListener('click', function () { if (cur > 1) show(cur - 1, true); });
  form.addEventListener('submit', function (e) { e.preventDefault(); next.click(); });
  form.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'checkbox' && e.target.type !== 'radio') { e.preventDefault(); next.click(); } });
  form.addEventListener('change', function () { err.textContent = ''; });
  show(1, false);
})();
