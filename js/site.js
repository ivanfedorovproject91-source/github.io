/* Urbanist: сборка страницы из content.json. Весь текст вставляется через textContent (без innerHTML) — безопасно. */
(function () {
  'use strict';

  var ICONS = {
    grid: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
    cube: '<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10"/>',
    building: '<path d="M4 21V5l8-3 8 3v16M9 21v-4h6v4M8 9h2M14 9h2M8 13h2M14 13h2"/>',
    road: '<path d="M8 3 4 21M16 3l4 18M12 4v3M12 11v3M12 18v3"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5zM3 13l9 5 9-5M3 17.5l9 5 9-5"/>',
    walk: '<circle cx="13" cy="4.5" r="1.8"/><path d="m9 21 2-6-2-3 1.5-4.5L14 9l2 3M11 15l3 2v4M10.5 7.5 8 11"/>',
    trophy: '<path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4a3 3 0 0 0 4 4M16 6h4a3 3 0 0 1-4 4M12 14v4M8 21h8M10 18h4"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-8.96A6 6 0 0 1 18 9.5 4 4 0 0 1 17.5 18z"/>',
    history: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/>',
    browser: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>',
    windows: '<path d="M3 5.5 11 4v7H3zM12 3.8 21 2.5V11h-9zM3 12.5h8V20l-8-1.5zM12 12.5h9v8.8L12 20z"/>',
    android: '<path d="M6 10h12v8a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 6 18zM7 8a5 5 0 0 1 10 0zM9.5 5 8.5 3.2M14.5 5l1-1.8M9.5 6.2h.01M14.5 6.2h.01"/>',
    telegram: '<path d="M21 4 3 11l5.5 2L19 7l-8.5 8.5.5 5 3-3.5 4 3z"/>',
    vk: '<rect x="3" y="3" width="18" height="18" rx="5"/><path d="M7 9c.4 3.4 2.2 5.6 5 5.6V9m0 3.2c1.6-.2 2.6-1.5 3-3.2M12 12.2c1.4.3 2.4 1.2 3.2 2.6"/>',
    youtube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="m10 9 5 3-5 3z"/>',
    star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    heart: '<path d="M12 20s-8-4.8-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.200 12 20 12 20z"/>',
    map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2zM9 4v14M15 6v14"/>',
    download: '<path d="M12 3v12m0 0-4-4m4 4 4-4M4 20h16"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700L11.500 6.800M14 10a4 4 0 0 0-5.700 0l-3 3A4 4 0 0 0 11 18.700l1.500-1.500"/>'
  };
  window.URBANIST_ICONS = ICONS;

  function svg(name, cls) {
    var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('class', 'i' + (cls ? ' ' + cls : ''));
    s.setAttribute('aria-hidden', 'true');
    // Содержимое иконки берётся только из встроенного словаря выше, не из content.json.
    s.innerHTML = ICONS[name] || ICONS.star;
    return s;
  }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  // Разрешены только http(s), относительные пути и якоря. javascript: и подобное отбрасывается.
  function safeUrl(u) {
    u = String(u || '').trim();
    if (!u) return '';
    if (/^(https?:)?\/\//i.test(u) || /^(\/|#|\.\/|\.\.\/)/.test(u)) return u;
    if (/^blob:/i.test(u)) return u; // нужен только предпросмотру из админки
    if (/^[a-z0-9_\-./]+$/i.test(u)) return u;
    return '';
  }
  function isExternal(u) { return /^(https?:)?\/\//i.test(u) && u.indexOf(location.host) < 0; }
  function link(a, url) {
    var u = safeUrl(url);
    if (!u) return false;
    a.setAttribute('href', u);
    if (isExternal(u)) { a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener'); }
    return true;
  }
  function $(id) { return document.getElementById(id); }
  function clear(n) { while (n.firstChild) n.removeChild(n.firstChild); }

  var state = { shots: [], cur: 0 };

  function render(c) {
    if (!c || typeof c !== 'object') return;
    var m = c.meta || {}, h = c.hero || {};
    if (m.title) document.title = m.title;
    var md = document.querySelector('meta[name=description]');
    if (md && m.description) md.setAttribute('content', m.description);

    // hero
    $('h-eyebrow').textContent = h.eyebrow || '';
    $('h-title').textContent = h.title || '';
    $('h-lead').textContent = h.lead || '';
    $('h-note').textContent = h.note || '';
    var hi = $('h-img');
    if (h.image && safeUrl(h.image)) { hi.src = safeUrl(h.image); hi.alt = 'Urbanist — конструктор городов'; }
    var p = $('h-primary'), s = $('h-secondary');
    p.textContent = (h.primary && h.primary.label) || 'Запустить';
    link(p, h.primary && h.primary.url);
    s.textContent = (h.secondary && h.secondary.label) || '';
    s.style.display = link(s, h.secondary && h.secondary.url) ? '' : 'none';
    var nc = $('nav-cta');
    nc.textContent = (h.primary && h.primary.label) || 'Запустить';
    link(nc, h.primary && h.primary.url);

    // акценты
    var hl = $('hl'); clear(hl);
    (c.highlights || []).forEach(function (x) {
      var d = el('div'); d.appendChild(el('b', null, x.title)); d.appendChild(el('span', null, x.text)); hl.appendChild(d);
    });
    hl.style.display = (c.highlights || []).length ? '' : 'none';

    // возможности
    var fg = $('features-grid'); clear(fg);
    (c.features || []).forEach(function (f) {
      var a = el('article', 'card rv');
      var i = el('div', 'ico'); i.appendChild(svg(f.icon)); a.appendChild(i);
      a.appendChild(el('h3', null, f.title)); a.appendChild(el('p', null, f.text)); fg.appendChild(a);
    });

    // скриншоты
    state.shots = (c.shots || []).filter(function (x) { return safeUrl(x.src); });
    if (state.cur >= state.shots.length) state.cur = 0;
    renderShots();
    $('shots').style.display = state.shots.length ? '' : 'none';

    // рейтинг
    var r = c.rating || {};
    $('r-kicker').textContent = r.kicker || '';
    $('r-title').textContent = r.title || '';
    $('r-text').textContent = r.text || '';
    var pts = $('r-pts'); clear(pts);
    (r.points || []).forEach(function (t) { pts.appendChild(el('li', null, t)); });
    var ri = $('r-img');
    var rs = state.shots.filter(function (x) { return /rating/.test(x.src); })[0] || state.shots[state.shots.length - 1];
    if (rs) ri.src = safeUrl(rs.src);
    $('rating').style.display = r.title ? '' : 'none';

    // запуск
    var pl = c.platforms || {};
    $('p-kicker').textContent = pl.kicker || '';
    $('p-title').textContent = pl.title || '';
    $('p-text').textContent = pl.text || '';
    var list = $('p-list'); clear(list);
    (pl.items || []).forEach(function (it) {
      var live = it.status !== 'soon' && safeUrl(it.url);
      var a = el(live ? 'a' : 'div', 'item' + (live ? '' : ' soon'));
      if (live) link(a, it.url);
      var ic = el('span', 'ic'); ic.appendChild(svg(it.icon)); a.appendChild(ic);
      var t = el('span'); t.appendChild(el('b', null, it.label));
      t.appendChild(el('small', null, live ? it.sub : (it.status === 'soon' ? (it.sub || 'Скоро') : 'Скоро')));
      a.appendChild(t); list.appendChild(a);
    });

    // FAQ
    var fq = $('faq-list'); clear(fq);
    (c.faq || []).forEach(function (q) {
      var d = el('details'); d.appendChild(el('summary', null, q.q)); d.appendChild(el('p', null, q.a)); fq.appendChild(d);
    });
    $('faq').style.display = (c.faq || []).length ? '' : 'none';

    // подвал
    var f = c.footer || {};
    $('f-note').textContent = '© ' + new Date().getFullYear() + ' ' + (f.note || 'Urbanist');
    var fn = $('f-links'); clear(fn);
    (f.links || []).forEach(function (l) { var a = el('a', null, l.label); if (link(a, l.url)) fn.appendChild(a); });

    observe();
  }

  function renderShots() {
    var sh = state.shots; if (!sh.length) return;
    var s = sh[state.cur];
    var img = $('s-img'); img.src = safeUrl(s.src); img.alt = s.title || '';
    $('s-title').textContent = s.title || '';
    $('s-text').textContent = s.text || '';
    $('s-bar').textContent = 'Urbanist — ' + (s.title || '');
    var th = $('s-thumbs'); clear(th);
    sh.forEach(function (x, i) {
      var b = el('button', 'thumb' + (i === state.cur ? ' on' : ''));
      b.type = 'button'; b.setAttribute('aria-label', x.title || ('Снимок ' + (i + 1)));
      var im = el('img'); im.src = safeUrl(x.src); im.alt = ''; im.loading = 'lazy'; b.appendChild(im);
      b.onclick = function () { state.cur = i; renderShots(); };
      th.appendChild(b);
    });
    var many = sh.length > 1;
    $('s-prev').style.display = $('s-next').style.display = many ? '' : 'none';
  }
  function step(d) { var n = state.shots.length; if (!n) return; state.cur = (state.cur + d + n) % n; renderShots(); }

  var io;
  function observe() {
    var nodes = document.querySelectorAll('.rv:not(.in)');
    if (!('IntersectionObserver' in window)) { nodes.forEach(function (n) { n.classList.add('in'); }); return; }
    if (!io) io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.08 });
    nodes.forEach(function (n) { io.observe(n); });
  }

  function init() {
    $('s-prev').onclick = function (e) { e.stopPropagation(); step(-1); };
    $('s-next').onclick = function (e) { e.stopPropagation(); step(1); };
    var lb = $('lb');
    $('s-stage').onclick = function () { $('lb-img').src = $('s-img').src; lb.classList.add('on'); };
    lb.onclick = function () { lb.classList.remove('on'); };
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') lb.classList.remove('on');
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });

    // Предпросмотр из админки: страница в iframe получает черновик через postMessage (только от своего же сайта).
    window.addEventListener('message', function (e) {
      if (e.origin !== location.origin || !e.data || e.data.type !== 'urbanist-preview') return;
      try { render(e.data.content); } catch (err) { console.error(err); }
    });

    fetch('content.json?v=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(render)
      .catch(function (err) {
        console.error(err);
        var n = $('load-error'); if (n) n.style.display = 'block';
      });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
