(function () {
  'use strict';
  var D = document, R = D.documentElement;
  function $(s, r) { return (r || D).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
  var mq = matchMedia('(prefers-color-scheme: dark)');
  function isDark() { return (R.dataset.theme || (mq.matches ? 'dark' : 'light')) === 'dark'; }
  function charts(v) { $$('img[data-svg]').forEach(function (i) { i.src = i.dataset.svg.replace(/^charts\//, 'charts/' + v + '/'); }); }
  function sync() {
    var b = $('#theme-toggle'), d = isDark();
    if (b) { b.textContent = d ? '☀' : '☾'; b.setAttribute('aria-pressed', d); }
    charts(d ? 'dark' : 'light');
  }
  var tb = $('#theme-toggle');
  if (tb) tb.onclick = function () {
    R.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('stt-theme', R.dataset.theme); } catch (e) {}
    sync();
  };
  if (mq.addEventListener) mq.addEventListener('change', sync);
  addEventListener('beforeprint', function () { charts('light'); });
  addEventListener('afterprint', sync);
  sync();
  /* mobile drawer */
  var mb = $('#menu-btn'), sb = $('#sidebar');
  function nav(o) { D.body.classList.toggle('nav-open', o); mb.setAttribute('aria-expanded', o); }
  mb.onclick = function () { nav(!D.body.classList.contains('nav-open')); };
  D.addEventListener('keydown', function (e) { if (e.key === 'Escape') nav(false); });
  D.addEventListener('click', function (e) {
    if (D.body.classList.contains('nav-open') && (e.target.closest('#sidebar a') || !e.target.closest('#sidebar,#menu-btn'))) nav(false);
  });
  var on = $('.docs > li.on', sb);
  if (on) sb.scrollTop = Math.max(0, on.offsetTop - 80);
  /* scroll-spy over the in-page table of contents */
  var heads = $$('.doc h2[id], .doc h3[id]'), links = {};
  $$('.toc a').forEach(function (a) { links[decodeURIComponent(a.hash.slice(1))] = a; });
  var cur = null, ticking = false;
  function spy() {
    ticking = false;
    var act = null;
    for (var i = 0; i < heads.length; i++) { if (heads[i].getBoundingClientRect().top <= 110) act = heads[i].id; else break; }
    if (act === cur) return;
    if (cur && links[cur]) links[cur].classList.remove('active');
    cur = act;
    var a = act && links[act];
    if (!a) return;
    a.classList.add('active');
    var r = a.getBoundingClientRect(), s = sb.getBoundingClientRect();
    if (r.top < s.top + 40 || r.bottom > s.bottom - 40) sb.scrollTop += r.top - s.top - s.height / 2;
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  spy();
  /* client-side filters for big tables and lists */
  function filter(before, items, label, cls, unit) {
    var box = D.createElement('div');
    box.className = 'filter ' + (cls || '');
    box.innerHTML = '<input type="search" placeholder="Filter ' + label + '…" aria-label="Filter ' + label + '"><span class="count"></span>';
    before.parentNode.insertBefore(box, before);
    var inp = $('input', box), cnt = $('.count', box), txt = items.map(function (e) { return e.textContent.toLowerCase(); }), t;
    function run() {
      var q = inp.value.trim().toLowerCase().split(/\s+/).filter(Boolean), n = 0;
      items.forEach(function (e, i) { var ok = q.every(function (w) { return txt[i].indexOf(w) > -1; }); e.hidden = !ok; if (ok) n++; });
      cnt.textContent = q.length ? n + ' of ' + items.length + ' shown' : items.length + ' ' + (unit || 'rows');
    }
    inp.addEventListener('input', function () { clearTimeout(t); t = setTimeout(run, 120); });
    run();
  }
  $$('.tablewrap').forEach(function (w) {
    var rows = $$('tbody tr', w);
    if (rows.length > 15) filter(w, rows, 'table');
  });
  var big = $$('.doc > ul').filter(function (u) { return u.children.length > 15; });
  if (big.length === 1) filter(big[0], $$(':scope > li', big[0]), 'list', '', 'entries');
  else if (big.length > 1) {
    var h1 = $('.doc h1');
    filter(h1 ? h1.nextElementSibling || big[0] : big[0], [].concat.apply([], $$('.doc > ul').map(function (u) { return $$(':scope > li', u); })), 'entries', 'sticky', 'entries');
  }
  /* copy buttons */
  $$('.doc pre:not(.mermaid)').forEach(function (p) {
    var b = D.createElement('button'), c = p.textContent;
    b.className = 'copy'; b.textContent = 'Copy';
    b.onclick = function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(c).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'Copy'; }, 1200); });
    };
    p.appendChild(b);
  });
  /* Mermaid is only loaded (by the page) when it contains a mermaid block; offline the code simply stays visible */
  if (window.mermaid && $('pre.mermaid')) {
    try {
      mermaid.initialize({ startOnLoad: false, theme: isDark() ? 'dark' : 'default' });
      mermaid.run({ querySelector: 'pre.mermaid', suppressErrors: true });
    } catch (e) {}
  }
})();
