(function () {
  var header = document.querySelector('.header');
  var hero = document.querySelector('.hero');

  /* Kopfzeile: immer weiß und sichtbar – kein Scroll-Verhalten mehr */

  /* Mobiles Menü */
  var toggle = document.querySelector('.header__toggle');
  var menu = document.getElementById('mobile-menu');
  function setMenu(open) {
    document.body.classList.toggle('menu-open', open);
    menu.hidden = !open;
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  }
  if (toggle && menu) {
    toggle.addEventListener('click', function () { setMenu(menu.hidden); });
    menu.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  }

  /* Dezentes Einblenden */
  var items = document.querySelectorAll('.fade, .draw, .wipe');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  } else {
    items.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* Kollektion: Spalten schieben sich auf/zusammen (nur Desktop) */
  var grid = document.querySelector('[data-expand]');
  var wide = window.matchMedia('(min-width: 1001px)');
  if (grid) {
    var cols = Array.prototype.slice.call(grid.children);
    var active = null, locked = false, intent = null, mx = 0, my = 0, inside = false;

    var setActive = function (li) {
      if (li === active) return;
      active = li;
      cols.forEach(function (c) { c.classList.toggle('is-active', c === li); });
      grid.classList.toggle('has-active', !!li);
      // Während sich die Spalten verschieben, keine neuen Wechsel – verhindert Flackern
      locked = true;
      setTimeout(function () {
        locked = false;
        if (!inside) return;
        var el = document.elementFromPoint(mx, my);
        var under = el && el.closest ? el.closest('[data-expand] > li') : null;
        if (under && under !== active) setActive(under);
      }, 700);
    };

    grid.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; inside = true; });
    grid.addEventListener('mouseleave', function () {
      inside = false; clearTimeout(intent);
      if (wide.matches) setActive(null);
    });
    cols.forEach(function (li) {
      li.addEventListener('mouseenter', function () {
        if (!wide.matches || locked) return;
        clearTimeout(intent);
        intent = setTimeout(function () { if (!locked) setActive(li); }, 80);
      });
      li.addEventListener('focusin', function () { if (wide.matches) setActive(li); });
    });
    grid.addEventListener('focusout', function (e) {
      if (!grid.contains(e.relatedTarget) && wide.matches) setActive(null);
    });
    wide.addEventListener && wide.addEventListener('change', function () { setActive(null); });
  }

  /* Momente: vertikales Scrollen bewegt die Bilder seitlich */
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hs = document.querySelector('[data-hscroll]');
  var track = hs && hs.querySelector('.hscroll__track');
  var bar = hs && hs.querySelector('.hscroll__bar i');
  var hsActive = false, hsDistance = 0, hsLead = 0;
  function setupHscroll() {
    if (!hs) return;
    hsActive = window.innerWidth > 900 && !reduce;
    hs.classList.toggle('is-static', !hsActive);
    if (!hsActive) { hs.style.height = ''; track.style.transform = ''; return; }
    hsDistance = Math.max(0, track.scrollWidth - window.innerWidth);
    // Pause am Anfang: Einstieg "Fünf Wege, draußen anzukommen." bleibt kurz stehen
    hsLead = window.innerHeight * 0.45;
    // + Pause am Ende: "Ihr Garten. Ihr Moment." bleibt kurz stehen, bevor es weitergeht
    hs.style.height = (window.innerHeight + hsLead + hsDistance + window.innerHeight * 0.6) + 'px';
    updateHscroll();
  }
  function updateHscroll() {
    if (!hsActive) return;
    var top = hs.getBoundingClientRect().top;
    var p = Math.min(Math.max((-top - hsLead) / (hsDistance || 1), 0), 1);
    track.style.transform = 'translate3d(' + (-p * hsDistance).toFixed(1) + 'px,0,0)';
    if (bar) bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    // Bilder bewegen sich im Rahmen leicht gegenläufig – gibt Tiefe
    var vw = window.innerWidth;
    momentImgs.forEach(function (img) {
      var box = img.parentElement.getBoundingClientRect();
      var rel = (box.left + box.width / 2 - vw / 2) / vw; // -1 … 1
      img.style.transform = 'translate3d(' + (rel * 6).toFixed(2) + '%,0,0)';
    });
  }
  var momentImgs = hs ? Array.prototype.slice.call(hs.querySelectorAll('.moment__img img')) : [];

  /* Einleitung: Wörter färben sich beim Scrollen nacheinander ein */
  var wordBlocks = Array.prototype.slice.call(document.querySelectorAll('[data-words]'));
  var words = [];
  wordBlocks.forEach(function (block) {
    Array.prototype.slice.call(block.childNodes).forEach(function (node) {
      if (node.nodeType !== 3) return; // <br> usw. bleiben erhalten
      var frag = document.createDocumentFragment();
      node.textContent.split(/(\s+)/).forEach(function (part) {
        if (!part) return;
        if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
        var s = document.createElement('span'); s.className = 'w'; s.textContent = part;
        frag.appendChild(s); words.push(s);
      });
      block.replaceChild(frag, node);
    });
  });
  var introSec = document.querySelector('[data-intro]');
  if (introSec && reduce) introSec.classList.add('is-static');
  function updateWords() {
    if (!words.length) return;
    if (reduce) { words.forEach(function (w) { w.classList.add('on'); }); return; }
    var vh = window.innerHeight;
    var p;
    if (introSec) {
      // Einleitung ist angeheftet: Fortschritt = wie weit man durch den Abschnitt gescrollt hat.
      // Bei 80 % ist alles eingefärbt – der Rest dient als kurze Ruhepause vor der Kollektion.
      var r = introSec.getBoundingClientRect();
      var run = Math.max(1, r.height - vh);
      p = (-r.top + vh * 0.15) / (run * 0.8);
    } else {
      var first = wordBlocks[0].getBoundingClientRect();
      p = (vh * 0.85 - first.top) / (vh * 0.6);
    }
    p = Math.min(Math.max(p, 0), 1);
    var lit = Math.round(p * words.length);
    words.forEach(function (w, i) { w.classList.toggle('on', i < lit); });
  }

  /* Startbild: zoomt beim Wegscrollen leicht und wird etwas dunkler */
  var heroImg = document.querySelector('.hero__img');
  function updateHero() {
    if (!hero || !heroImg || reduce) return;
    var p = Math.min(Math.max(window.scrollY / hero.offsetHeight, 0), 1);
    heroImg.style.transform = 'translate3d(0,' + (p * 12).toFixed(2) + '%,0) scale(' + (1 + p * 0.1).toFixed(4) + ')';
    hero.style.setProperty('--hero-dim', (p * 0.35).toFixed(3));
  }

  /* Parallaxe für große Bilder */
  var para = Array.prototype.slice.call(document.querySelectorAll('[data-parallax]'));
  function updateParallax() {
    if (reduce) return;
    var vh = window.innerHeight;
    para.forEach(function (img) {
      var box = img.parentElement.getBoundingClientRect();
      if (box.bottom < -50 || box.top > vh + 50) return;
      var p = (box.top + box.height / 2 - vh / 2) / vh;
      img.style.transform = 'translate3d(0,' + (-p * box.height * 0.08).toFixed(1) + 'px,0) scale(1.12)';
    });
  }

  /* Stimmung: Fortschritt durch den Abschnitt bestimmt Wort und Bild */
  var mood = document.querySelector('[data-mood]');
  var mWords = mood ? Array.prototype.slice.call(mood.querySelectorAll('.mood__words span')) : [];
  var mImgs = mood ? Array.prototype.slice.call(mood.querySelectorAll('.mood__imgs img')) : [];
  var mDots = mood ? Array.prototype.slice.call(mood.querySelectorAll('.mood__dots i')) : [];
  var mSubs = mood ? Array.prototype.slice.call(mood.querySelectorAll('.mood__subs p')) : [];
  var mCurrent = -1;
  if (mood && reduce) mood.classList.add('is-static');
  function updateMood() {
    if (!mood || reduce) return;
    var r = mood.getBoundingClientRect();
    var run = Math.max(1, r.height - window.innerHeight);
    var p = Math.min(Math.max(-r.top / run, 0), 0.999);
    var idx = Math.floor(p * mWords.length);
    if (idx === mCurrent) return;
    mCurrent = idx;
    mWords.forEach(function (w, i) { w.classList.toggle('is-on', i === idx); w.classList.toggle('is-past', i < idx); });
    mImgs.forEach(function (im, i) { im.classList.toggle('is-on', i === idx); });
    mDots.forEach(function (d, i) { d.classList.toggle('is-on', i === idx); });
    mSubs.forEach(function (s, i) { s.classList.toggle('is-on', i === idx); s.classList.toggle('is-past', i < idx); });
  }

  /* Newsletter: Eingaben prüfen und Rückmeldung zeigen */
  var nForm = document.querySelector('[data-newsletter]');
  if (nForm) {
    var nMsg = nForm.querySelector('.news__msg');
    nForm.addEventListener('submit', function (e) {
      var mail = nForm.elements.email, ok = nForm.elements.consent;
      nMsg.classList.remove('is-error');
      if (!mail.value || !mail.checkValidity()) {
        e.preventDefault(); nMsg.classList.add('is-error');
        nMsg.textContent = 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'; mail.focus(); return;
      }
      if (!ok.checked) {
        e.preventDefault(); nMsg.classList.add('is-error');
        nMsg.textContent = 'Bitte bestätigen Sie kurz, dass Sie den Newsletter erhalten möchten.'; ok.focus(); return;
      }
      // Noch kein Newsletter-Dienst angebunden: nur Vorschau der Bestätigung
      if (nForm.hasAttribute('data-demo')) {
        e.preventDefault();
        nForm.classList.add('is-done');
        nMsg.textContent = 'Fast geschafft. Bitte bestätigen Sie Ihre Anmeldung über den Link in der E-Mail, die wir Ihnen gleich senden.';
      }
    });
  }

  /* Konfigurator: isometrischer Rasterplan – Umrisse erscheinen, dann setzen sich die Produkte nacheinander */
  var iso = document.querySelector('[data-iso]');
  if (iso) (function () {
    var svg = iso.querySelector('svg'), NS = 'http://www.w3.org/2000/svg';
    var S = 46, CX = Math.cos(Math.PI / 6) * S, CY = Math.sin(Math.PI / 6) * S;
    var minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    function pt(x, y, z) { var X = (x - y) * CX, Y = (x + y) * CY - z * S; return [X, Y]; }
    function track(p) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    function el(tag, attrs, parent) { var n = document.createElementNS(NS, tag); for (var k in attrs) n.setAttribute(k, attrs[k]); (parent || svg).appendChild(n); return n; }
    function poly(pts, fill, parent, cls) {
      var str = pts.map(function (p) { var q = pt(p[0], p[1], p[2]); track(q); return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
      var a = { points: str }; if (fill) a.fill = fill; if (cls) a['class'] = cls;
      // Haarfeine Lücken zwischen Flächen schließen (sonst wirken Bauteile wie mit Fugen)
      if (fill && fill.charAt(0) === '#') { a.stroke = fill; a['stroke-width'] = 0.6; a['stroke-linejoin'] = 'round'; }
      return el('polygon', a, parent);
    }
    // Weiße Produkte auf Petrol: Oberseite hell, Seiten abgestuft
    var W = { top: '#f3f2ee', left: '#d9d7d1', right: '#bebbb4' };
    function box(g, x, y, w, d, h, c, z0) {
      z0 = z0 || 0; c = c || W;
      poly([[x, y + d, z0], [x + w, y + d, z0], [x + w, y + d, z0 + h], [x, y + d, z0 + h]], c.left, g);
      poly([[x + w, y, z0], [x + w, y + d, z0], [x + w, y + d, z0 + h], [x + w, y, z0 + h]], c.right, g);
      poly([[x, y, z0 + h], [x + w, y, z0 + h], [x + w, y + d, z0 + h], [x, y + d, z0 + h]], c.top, g);
    }
    function rectTop(g, x, y, w, d, z, fill) { poly([[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]], fill, g); }
    // Lichtreflexe auf dem Wasser: feine Linien, auf die Wasserfläche zugeschnitten, per CSS sanft bewegt
    var clipN = 0, defs = el('defs', {});
    function ripples(g, x1, y1, x2, y2, z, n) {
      var id = 'iso-water-' + (++clipN), cp = el('clipPath', { id: id }, defs);
      poly([[x1, y1, z], [x2, y1, z], [x2, y2, z], [x1, y2, z]], null, cp);
      var wrap = el('g', { 'clip-path': 'url(#' + id + ')' }, g);
      for (var r = 0; r < n; r++) {
        var yy = y1 + (y2 - y1) * ((r + 0.5) / n), xa = x1 + (x2 - x1) * (0.12 + 0.5 * ((r * 0.37) % 1)), len = Math.min(0.9, (x2 - x1) * 0.35);
        var a = pt(xa, yy, z), b = pt(xa + len, yy, z);
        var line = el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], 'class': 'iso__ripple' }, wrap);
        line.style.animationDelay = (-r * 1.3) + 's';
      }
    }
    function opening(g, x1, y1, x2, y2, top) {
      var id = 'iso-open-' + (++clipN), cp = el('clipPath', { id: id }, defs);
      poly([[x1, y1, top], [x2, y1, top], [x2, y2, top], [x1, y2, top]], null, cp);
      return el('g', { 'clip-path': 'url(#' + id + ')' }, g);
    }
    // Vertiefung in einer Oberseite: hintere Innenwände, Füllung tiefer, vordere Ränder wieder darüber
    function basin(g, o, inset, top, level, fill) {
      var x1 = o.x + inset, x2 = o.x + o.w - inset, y1 = o.y + inset, y2 = o.y + o.d - inset;
      var hole = opening(g, x1, y1, x2, y2, top);
      rectTop(hole, x1, y1, x2 - x1, y2 - y1, level, fill);
      poly([[x1, y1, top], [x2, y1, top], [x2, y1, level], [x1, y1, level]], '#e2e0db', hole);
      poly([[x1, y1, top], [x1, y2, top], [x1, y2, level], [x1, y1, level]], '#cdcac4', hole);
      if (fill === '#86b5c0') ripples(hole, x1, y1, x2, y2, level, 2);
    }
    // Raster
    var grid = el('g', { 'class': 'iso__grid' });
    for (var i = -2; i <= 10; i++) {
      var a = pt(i, -2, 0), b = pt(i, 7, 0), c2 = pt(-2, i - 3, 0), d2 = pt(10, i - 3, 0);
      el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }, grid);
      if (i <= 7) el('line', { x1: pt(-2, i, 0)[0], y1: pt(-2, i, 0)[1], x2: pt(10, i, 0)[0], y2: pt(10, i, 0)[1] }, grid);
    }

    // Produkte (Position in Rastereinheiten) – Reihenfolge = Zeichenreihenfolge (hinten nach vorne)
    var items = [
      { name: 'pool', x: 0, y: 0, w: 4.2, d: 2.6, delay: 0.9, draw: function (g, o) {
        box(g, o.x, o.y, o.w, o.d, 1.0);
        rectTop(g, o.x + 0.12, o.y + 0.12, 1.2, o.d - 0.24, 1.002, '#c4925f');
        for (var k = 1; k < 6; k++) poly([[o.x + 0.12 + k * 0.2, o.y + 0.12, 1.004], [o.x + 0.13 + k * 0.2, o.y + 0.12, 1.004], [o.x + 0.13 + k * 0.2, o.y + o.d - 0.12, 1.004], [o.x + 0.12 + k * 0.2, o.y + o.d - 0.12, 1.004]], 'rgba(90,55,30,.35)', g);
        // Becken: Wasser liegt tiefer als der Rand, hintere Innenwände sichtbar
        var x1 = o.x + 1.45, x2 = o.x + o.w - 0.2, y1 = o.y + 0.2, y2 = o.y + o.d - 0.2, zw = 0.8;
        var hole = opening(g, x1, y1, x2, y2, 1.0);
        rectTop(hole, x1, y1, x2 - x1, y2 - y1, zw, '#86b5c0');
        poly([[x1, y1, 1.0], [x2, y1, 1.0], [x2, y1, zw], [x1, y1, zw]], '#e2e0db', hole);
        poly([[x1, y1, 1.0], [x1, y2, 1.0], [x1, y2, zw], [x1, y1, zw]], '#cdcac4', hole);
        ripples(hole, x1, y1, x2, y2, zw, 5);

      } },
      { name: 'bank', x: 0.3, y: 3.7, w: 2.4, d: 0.6, delay: 2.7, draw: function (g, o) { box(g, o.x, o.y, o.w, o.d, 0.4); } },
      { name: 'treppe', x: 4.2, y: 1.4, w: 1.05, d: 1.2, delay: 1.5, draw: function (g, o) {
        // Fugenlos: ein durchgehendes Profil statt drei Einzelblöcke
        var x0 = o.x, y0 = o.y, y1 = o.y + o.d, st = [[0, 0.35, 0.75], [0.35, 0.7, 0.5], [0.7, 1.05, 0.25]];
        var prof = [[x0, y1, 0]];
        st.forEach(function (s) { prof.push([x0 + s[0], y1, s[2]]); prof.push([x0 + s[1], y1, s[2]]); });
        prof.push([x0 + 1.05, y1, 0]);
        poly(prof, W.left, g);
        st.forEach(function (s, i) {
          var below = i < st.length - 1 ? st[i + 1][2] : 0;
          poly([[x0 + s[1], y0, below], [x0 + s[1], y1, below], [x0 + s[1], y1, s[2]], [x0 + s[1], y0, s[2]]], W.right, g);
          poly([[x0 + s[0], y0, s[2]], [x0 + s[1], y0, s[2]], [x0 + s[1], y1, s[2]], [x0 + s[0], y1, s[2]]], W.top, g);
        });
      } },
      { name: 'trog', x: 5.7, y: 0.1, w: 1.3, d: 1.3, delay: 2.1, draw: function (g, o) {
        box(g, o.x, o.y, o.w, o.d, 1.0);
        basin(g, o, 0.1, 1.0, 0.86, '#2e3b36');
        [[0.4, 0.45], [0.85, 0.5], [0.6, 0.9]].forEach(function (b) {
          var q = pt(o.x + b[0], o.y + b[1], 1.02); track(q);
          el('circle', { cx: q[0], cy: q[1], r: 10, fill: '#5d8a6c' }, g);
          el('circle', { cx: q[0] - 3, cy: q[1] - 3.5, r: 4.5, fill: '#86ad8f' }, g);
        });
      } },
      { name: 'block', x: 3.5, y: 4.0, w: 2.2, d: 0.6, delay: 3.3, draw: function (g, o) {
        box(g, o.x, o.y, o.w, o.d, 0.5);
        basin(g, o, 0.08, 0.5, 0.4, '#86b5c0');
      } }
    ];
    var foots = el('g', {}), layer = el('g', {});
    items.forEach(function (o) {
      o.foot = poly([[o.x, o.y, 0], [o.x + o.w, o.y, 0], [o.x + o.w, o.y + o.d, 0], [o.x, o.y + o.d, 0]], null, foots, 'iso__foot');
      o.g = el('g', { 'class': 'iso__item' }, layer);
      o.shadow = poly([[o.x + 0.15, o.y + 0.15, 0], [o.x + o.w + 0.35, o.y + 0.15, 0], [o.x + o.w + 0.35, o.y + o.d + 0.35, 0], [o.x + 0.15, o.y + o.d + 0.35, 0]], 'rgba(0,20,25,.28)', o.g, 'iso__shadow');
      o.body = el('g', {}, o.g);
      o.draw(o.body, o);
      o.anchor = pt(o.x + o.w / 2, o.y + o.d / 2, 0);
    });
    var pad = 70;
    svg.setAttribute('viewBox', (minX - pad).toFixed(0) + ' ' + (minY - pad - 70).toFixed(0) + ' ' + (maxX - minX + pad * 2).toFixed(0) + ' ' + (maxY - minY + pad * 2 + 70).toFixed(0));

    // Mauszeiger
    var cur = el('g', { 'class': 'iso__cursor' });
    var ring = el('circle', { r: 0, fill: 'none', stroke: '#fff', 'stroke-width': 1.5, opacity: 0 }, cur);
    el('path', { d: 'M0 0L0 19L5.2 14.2L8.8 22L12 20.6L8.4 13H15Z', fill: '#fff', stroke: '#054958', 'stroke-width': 1.3, 'stroke-linejoin': 'round' }, cur);

    // Zeitsteuerung: Schritte nacheinander, jeder mit Dauer und Update-Funktion
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var bounce = function (t) { var c = 1.70158 * 1.3; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
    var dock = [(minX + maxX) / 2 + (maxX - minX) * 0.36, (minY + maxY) / 2 + (maxY - minY) * 0.42]; // Startpunkt rechts unten, noch im sichtbaren Bereich
    var cx = dock[0] + 30, cy = dock[1] + 24;      // Ruheposition Zeiger
    var LIFT = 34;
    function setCur(x, y, s) { cx = x; cy = y; cur.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') scale(' + (s || 1) + ')'); }
    function setItem(o, dx, dy, lift, op) {
      o.g.setAttribute('transform', 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ')');
      o.body.setAttribute('transform', 'translate(0 ' + (-lift).toFixed(1) + ')');
      o.shadow.style.opacity = Math.max(0, 1 - lift / LIFT) * 0.9 + 0.1;
      o.g.style.opacity = op;
    }
    function pulse(t) { ring.setAttribute('r', (4 + t * 14).toFixed(1)); ring.setAttribute('opacity', (1 - t).toFixed(2)); }

    var steps = [];
    function step(dur, fn) { steps.push({ d: dur, fn: fn }); }
    function moveCur(tx, ty, dur) { var sx, sy; step(dur, function (t, first) { if (first) { sx = cx; sy = cy; } var k = ease(t); setCur(sx + (tx - sx) * k, sy + (ty - sy) * k); }); }

    step(0.6, function (t) { foots.style.opacity = t; items.forEach(function (o) { setItem(o, 0, 0, 0, 0); o.foot.style.opacity = 1; }); cur.style.opacity = t; setCur(cx, cy); });
    items.forEach(function (o, i) {
      var start = [dock[0] - i * 6, dock[1] - i * 4];
      moveCur(start[0], start[1], 0.55);
      step(0.22, function (t) { pulse(t); setCur(cx, cy, 1 - 0.12 * Math.sin(t * Math.PI)); setItem(o, start[0] - o.anchor[0], start[1] - o.anchor[1] + LIFT * 0.4, LIFT, t); });
      var from;
      step(0.85, function (t, first) {
        if (first) from = [cx, cy];
        var k = ease(t), x = from[0] + (o.anchor[0] - from[0]) * k, y = from[1] + (o.anchor[1] - from[1]) * k;
        setCur(x, y); setItem(o, x - o.anchor[0], y - o.anchor[1] + LIFT * 0.4 * (1 - k), LIFT, 1);
      });
      step(0.38, function (t) { if (t > 0.5) o.foot.style.opacity = 0; pulse(t); setItem(o, 0, 0, LIFT * (1 - bounce(t)), 1); });
    });
    // Verschieben: Bank wird ein Stück versetzt
    var bank = items[1], shift = pt(0, 0.6, 0), zero = pt(0, 0, 0), sh = [shift[0] - zero[0], shift[1] - zero[1]];
    moveCur(bank.anchor[0], bank.anchor[1], 0.6);
    step(0.2, function (t) { pulse(t); setCur(cx, cy, 1 - 0.12 * Math.sin(t * Math.PI)); setItem(bank, 0, 0, LIFT * 0.5 * t, 1); });
    step(0.7, function (t) { var k = ease(t); setCur(bank.anchor[0] + sh[0] * k, bank.anchor[1] + sh[1] * k); setItem(bank, sh[0] * k, sh[1] * k, LIFT * 0.5, 1); });
    step(0.35, function (t) { pulse(t); setItem(bank, sh[0], sh[1], LIFT * 0.5 * (1 - bounce(t)), 1); });
    moveCur(dock[0] + 30, dock[1] + 24, 0.8);
    step(2.2, function () {});
    step(0.7, function (t) { items.forEach(function (o) { o.g.style.opacity = 1 - t; }); foots.style.opacity = 1 - t; cur.style.opacity = 1 - t; });
    step(0.4, function () {});

    var idx = 0, t0 = null, running = false, raf = null, firstCall = true;
    function frame(ts) {
      if (!running) return;
      if (t0 === null) t0 = ts;
      var s = steps[idx], t = Math.min((ts - t0) / 1000 / s.d, 1);
      s.fn(t, firstCall); firstCall = false;
      if (t >= 1) { idx = (idx + 1) % steps.length; t0 = ts; firstCall = true; }
      raf = requestAnimationFrame(frame);
    }
    function start() { if (running) return; running = true; t0 = null; raf = requestAnimationFrame(frame); }
    function stop() { running = false; if (raf) cancelAnimationFrame(raf); }

    if (reduce || !('IntersectionObserver' in window)) {
      // Ohne Animation: fertiger Plan, kein Zeiger
      foots.style.opacity = 0; cur.style.display = 'none';
      items.forEach(function (o) { setItem(o, 0, 0, 0, 1); });
      return;
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) start(); else stop(); });
    }, { threshold: 0.25 }).observe(iso);
  })();

  /* Anfrage: Überschrift Wort für Wort aus einer unsichtbaren Linie nach oben */
  var rise = document.querySelector('[data-rise]');
  if (rise) {
    var rWords = rise.textContent.trim().split(/\s+/);
    rise.textContent = '';
    rWords.forEach(function (w, i) {
      var outer = document.createElement('span'), inner = document.createElement('span');
      outer.className = 'rw'; inner.textContent = w; inner.style.transitionDelay = (i * 0.06) + 's';
      outer.appendChild(inner); rise.appendChild(outer);
      if (i < rWords.length - 1) rise.appendChild(document.createTextNode(' '));
    });
    if (reduce || !('IntersectionObserver' in window)) rise.classList.add('is-in');
    else new IntersectionObserver(function (entries, ob) {
      entries.forEach(function (e) { if (e.isIntersecting) { rise.classList.add('is-in'); ob.disconnect(); } });
    }, { rootMargin: '0px 0px -15% 0px' }).observe(rise);
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { updateHscroll(); updateParallax(); updateWords(); updateHero(); updateMood(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', function () { setupHscroll(); updateParallax(); updateWords(); updateMood(); });
  window.addEventListener('load', setupHscroll);
  setupHscroll(); updateParallax(); updateWords(); updateHero(); updateMood();

  /* Jahr */
  var y = document.querySelector('[data-year]');
  if (y) y.textContent = new Date().getFullYear();
})();
