// CALVERA LIVING – Version 2
(function () {
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var narrow = window.matchMedia('(max-width: 760px)');
  var finePointer = window.matchMedia('(pointer: fine)').matches;
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var root = document.documentElement;

  document.querySelectorAll('[data-year]').forEach(function (el) { el.textContent = new Date().getFullYear(); });

  // =====================================================================
  // Weiches Scrollen (nur Maus/Trackpad am Desktop)
  // =====================================================================
  var smooth = { on: false, target: window.scrollY, cur: window.scrollY, running: false };
  var maxScroll = function () { return root.scrollHeight - window.innerHeight; };
  var smoothStep = function () {
    smooth.cur += (smooth.target - smooth.cur) * 0.09;
    if (Math.abs(smooth.target - smooth.cur) < 0.4) { smooth.cur = smooth.target; smooth.running = false; }
    window.scrollTo(0, smooth.cur);
    if (smooth.running) requestAnimationFrame(smoothStep);
  };
  var scrollToY = function (y) {
    y = Math.max(0, Math.min(maxScroll(), y));
    if (smooth.on) {
      smooth.target = y;
      if (!smooth.running) { smooth.cur = window.scrollY; smooth.running = true; requestAnimationFrame(smoothStep); }
    } else {
      window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
    }
  };
  if (!reduce && finePointer && !narrow.matches) {
    smooth.on = true;
    root.classList.add('has-smooth');
    window.addEventListener('wheel', function (e) {
      if (e.ctrlKey) return;
      if (stageStep(e)) return;          // in der Produkt-Bühne: ein Produkt pro Geste
      e.preventDefault();
      if (!smooth.running) smooth.target = smooth.cur = window.scrollY;
      scrollToY(smooth.target + (e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY));
    }, { passive: false });
    window.addEventListener('scroll', function () { if (!smooth.running) smooth.target = smooth.cur = window.scrollY; }, { passive: true });
  }

  // ---------- Produkt-Bühne: genau ein Produkt pro Scroll-Geste (kein Überspringen) ----------
  // (stage und N werden weiter unten gesetzt; die Funktion läuft erst beim Scrollen)
  var stageLock = false, stageAcc = 0, stageAccTimer = null;
  function stageStep(e) {
    if (!stage || !N) return false;
    var vh = window.innerHeight, r = stage.getBoundingClientRect(), total = r.height - vh;
    var p = -r.top / total;
    var dir = e.deltaY > 0 ? 1 : -1;
    // Bühne noch nicht eingerastet (bzw. schon verlassen): ganz normal scrollen
    if ((dir > 0 && p < 0) || (dir < 0 && p > 1) || p < -0.03 || p > 1.03) return false;
    var i = Math.max(0, Math.min(N - 1, Math.floor(p * N)));
    var next = i + dir;                                              // direkt zum nächsten Produkt, kein Extra-Einrasten
    if (next < 0 || next > N - 1) return false;                     // am Rand: Seite scrollt normal weiter
    e.preventDefault();
    if (stageLock) return true;                                      // Wechsel läuft noch: Geste ignorieren
    // kleine Trackpad-Impulse sammeln, damit nicht jede Mini-Bewegung weiterschaltet
    stageAcc += (e.deltaMode === 1 ? e.deltaY * 40 : e.deltaY);
    clearTimeout(stageAccTimer);
    stageAccTimer = setTimeout(function () { stageAcc = 0; }, 180);
    if (Math.abs(stageAcc) < 24) return true;
    stageAcc = 0;
    stageLock = true;
    setTimeout(function () { stageLock = false; }, 700);
    scrollToY(stage.offsetTop + (next + 0.5) / N * total);
    return true;
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (a) {
    var id = a.getAttribute('href');
    if (id.length < 2) return;
    a.addEventListener('click', function (e) {
      var el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      scrollToY(el.getBoundingClientRect().top + window.scrollY);
    });
  });

  var nav = document.querySelector('[data-nav]');
  var hero = document.querySelector('[data-hero]');
  var stage = document.querySelector('[data-stage]');
  var moments = document.querySelector('[data-moments]');
  var cells = document.querySelector('[data-cells]');
  var lead = document.querySelector('[data-lead]');
  var darkSections = Array.prototype.slice.call(document.querySelectorAll('[data-dark]'));

  // =====================================================================
  // Kollektion als Bühne: Wechsel per Scrollschritt (ruhiges Überblenden)
  // =====================================================================
  var layers = Array.prototype.slice.call(stage.querySelectorAll('.layer'));
  var copies = Array.prototype.slice.call(stage.querySelectorAll('.copy'));
  var tabs = Array.prototype.slice.call(stage.querySelectorAll('.stage__index a'));
  var N = layers.length, cur = 0;

  // Produktnamen in einzelne Buchstaben zerlegen (für das gestaffelte Aufsteigen)
  copies.forEach(function (c) {
    var sp = c.querySelector('.copy__name span');
    sp.innerHTML = sp.textContent.split('').map(function (ch, k) { return '<i style="--i:' + k + '">' + ch + '</i>'; }).join('');
  });
  var edge = stage.querySelector('.stage__edge');

  var show = function (n) {
    if (n === cur) return;
    var prev = cur; cur = n;
    // Lichtkante neu starten
    edge.classList.remove('run'); void edge.offsetWidth; edge.classList.add('run');
    [layers, copies].forEach(function (list) {
      list.forEach(function (el, k) {
        if (k === cur) {
          // Ziel erst ohne Animation in den Startzustand setzen (falls es noch „offen“ war), dann neu einlaufen lassen
          el.classList.remove('was-on', 'is-on');
          el.classList.add('is-reset');
          void el.offsetWidth;
          el.classList.remove('is-reset');
          el.classList.add('is-on');
        } else {
          el.classList.toggle('was-on', k === prev);
          el.classList.remove('is-on');
        }
      });
    });
    tabs.forEach(function (t, k) { t.classList.toggle('is-on', k === cur); });
  };

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function (e) {
      e.preventDefault();
      var total = stage.offsetHeight - window.innerHeight;
      scrollToY(stage.offsetTop + (i + 0.5) / N * total);
    });
  });

  // =====================================================================
  // Konfigurator: isometrischer Garten, baut sich beim Scrollen Stück für Stück auf
  // Maße in „Einheiten“ (x nach rechts hinten, y nach links hinten, z nach oben)
  // =====================================================================
  var planner = document.querySelector('[data-planner]');
  var isoSvg = planner.querySelector('[data-iso]');
  var stepList = planner.querySelector('[data-steps]');
  // Stil wie im Video „calvera-rasterplan-h.mp4“: weißer Grund, gestricheltes Isometrie-Raster,
  // erst gestrichelte Petrol-Grundrisse, dann setzen sich weiße Objekte hinein; ein Mauszeiger platziert sie.
  var SVGNS = 'http://www.w3.org/2000/svg';
  var U = 30;                                                     // Pixel pro Einheit
  // Beton-Flächen mit Lichtverlauf (Verläufe werden in buildGarden definiert)
  var FACE = { top: 'url(#fTop)', left: 'url(#fLeft)', right: 'url(#fRight)' };   // oben, vorne-links, vorne-rechts
  var iso = function (x, y, z) { return [(x - y) * U * 0.866, (x + y) * U * 0.5 - z * U]; };
  var pts = function (list) { return list.map(function (q) { var s = iso(q[0], q[1], q[2] || 0); return s[0].toFixed(1) + ',' + s[1].toFixed(1); }).join(' '); };
  var el = function (name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  var quad = function (x, y, z, w, d) { return [[x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z]]; };
  // Quader mit drei Flächen
  var box = function (g, x, y, z, w, d, h) {
    var t = z + h;
    el('polygon', { points: pts([[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]]), fill: FACE.left }, g);
    el('polygon', { points: pts([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]]), fill: FACE.right }, g);
    el('polygon', { points: pts(quad(x, y, t, w, d)), fill: FACE.top }, g);
    // helle Kanten wie bei gegossenem Beton im Licht
    el('polyline', { points: pts([[x, y + d, t], [x + w, y + d, t], [x + w, y, t]]), stroke: 'rgba(255,255,255,.95)', 'stroke-width': 1.1, fill: 'none' }, g);
    el('polyline', { points: pts([[x + w, y + d, z], [x + w, y + d, t]]), stroke: 'rgba(255,255,255,.55)', 'stroke-width': .9, fill: 'none' }, g);
  };
  // Becken mit Innenwänden: Wasser liegt tiefer als der Rand, leichter Schimmer
  var basin = function (g, x, y, t, w, d, depth, water) {
    var tw = t - depth;
    el('polygon', { points: pts(quad(x, y, tw, w, d)), fill: water }, g);
    el('polygon', { points: pts([[x, y, tw], [x + w, y, tw], [x + w, y, t], [x, y, t]]), fill: '#cfd3d1' }, g);   // hintere Innenwand
    el('polygon', { points: pts([[x, y, tw], [x, y + d, tw], [x, y + d, t], [x, y, t]]), fill: '#bfc4c2' }, g);   // linke Innenwand
    el('polygon', { points: pts(quad(x, y, tw, w, d)), fill: 'url(#isoCaustic)', opacity: .5, class: 'iso-shine' }, g);
  };

  // Elemente in Aufbau-Reihenfolge; foot = Grundfläche [x, y, w, d] für Umriss und Schatten
  var PLAN_ITEMS = [
    { step: 'Grundriss festlegen' },
    { step: 'Lounge Pool Quira', foot: [0, 0, 7, 4], draw: function (g) {
        box(g, 0, 0, 0, 7, 4, 1.6);
        var t = 1.6;
        // Holzdeck: einzelne Dielen in leicht unterschiedlichen Holztönen, feine Fugen
        var WOOD = ['#b8763d', '#c1814a', '#ad6c36', '#bd7c44', '#b37140', '#c48650', '#b0703a'];
        for (var i = 0; i < 7; i++) {
          el('polygon', { points: pts(quad(.25 + i * .33, .25, t, .33, 3.5)), fill: WOOD[i], stroke: '#8f5a2b', 'stroke-width': .5 }, g);
        }
        el('polygon', { points: pts(quad(.25, .25, t, 2.31, 3.5)), fill: 'url(#isoWoodShade)' }, g);
        // Becken mit Tiefe, Wasser im Verlauf, zwei Lichtreflexe
        basin(g, 2.75, .3, t, 4, 3.4, .28, 'url(#isoWater)');
        el('polyline', { points: pts([[3.6, 1.2, t - .28], [4.9, 1.2, t - .28]]), stroke: 'rgba(255,255,255,.8)', 'stroke-width': 1.3, fill: 'none', class: 'iso-glint' }, g);
        el('polyline', { points: pts([[4.4, 2.3, t - .28], [5.9, 2.3, t - .28]]), stroke: 'rgba(255,255,255,.7)', 'stroke-width': 1.3, fill: 'none', class: 'iso-glint iso-glint--b' }, g);
      } },
    { step: 'Treppe Gradira', foot: [4.6, 4, 2, 2], draw: function (g) {
        for (var k = 0; k < 4; k++) box(g, 4.6, 4 + k * .5, 0, 2, .5, 1.6 * (4 - k) / 5);
      } },
    { step: 'Pflanztrog Terva', foot: [7.6, 4.3, 2.2, 2.2], draw: function (g) {
        box(g, 7.6, 4.3, 0, 2.2, 2.2, 1.5);
        // Erde mit Struktur, etwas tiefer als der Rand
        basin(g, 7.78, 4.48, 1.5, 1.84, 1.84, .12, 'url(#isoSoil)');
        // Kugelbüsche: Bodenschatten, Verlauf, Glanzlicht
        [[8.2, 4.95, 22], [9.2, 4.9, 18], [8.85, 5.85, 15]].forEach(function (b) {
          var c = iso(b[0], b[1], 1.38);
          el('ellipse', { cx: c[0] + 2, cy: c[1] + 1, rx: b[2] * .62, ry: b[2] * .26, fill: 'rgba(10,25,25,.45)' }, g);
          el('circle', { cx: c[0], cy: c[1] - b[2] * .55, r: b[2] * .62, fill: 'url(#isoBush)' }, g);
          el('circle', { cx: c[0] - b[2] * .2, cy: c[1] - b[2] * .78, r: b[2] * .16, fill: 'rgba(255,255,255,.35)' }, g);
        });
      } },
    { step: 'Sitzbank Isira', foot: [0, 6.6, 4, .8], draw: function (g) { box(g, 0, 6.6, 0, 4, .8, .45); } },
    { step: 'Wassertrog', foot: [3.8, 8.2, 4, .9], draw: function (g) {
        box(g, 3.8, 8.2, 0, 4, .9, .6);
        basin(g, 3.95, 8.33, .6, 3.7, .64, .14, 'url(#isoWaterDeep)');
        el('polyline', { points: pts([[4.6, 8.62, .46], [5.8, 8.62, .46]]), stroke: 'rgba(255,255,255,.55)', 'stroke-width': 1, fill: 'none', class: 'iso-glint' }, g);
      } }
  ];

  var isoItems = [], isoCursor = null;
  (function buildGarden() {
    var defs = el('defs', {}, isoSvg);
    var grad = function (id, stops, attrs) {
      var gr = el(attrs && attrs.radial ? 'radialGradient' : 'linearGradient', Object.assign({ id: id }, attrs && attrs.radial ? attrs.radial : { x1: 0, y1: 0, x2: attrs ? attrs.x2 : 0, y2: attrs ? attrs.y2 : 1 }), defs);
      stops.forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1], 'stop-opacity': s[2] === undefined ? 1 : s[2] }, gr); });
    };
    // Beton: oben hell, Seiten mit Lichtabfall nach unten
    grad('fTop', [[0, '#fbfbf9'], [1, '#e9e9e6']], { x2: 1, y2: 1 });
    grad('fLeft', [[0, '#ececea'], [1, '#d6d6d2']]);
    grad('fRight', [[0, '#dadad6'], [1, '#c3c3be']]);
    // Wasser, tiefes Wasser, Schimmer, Erde, Holz-Schattierung, Büsche
    grad('isoWater', [[0, '#3f7f8b'], [.55, '#6aa0a8'], [1, '#9cc3c8']], { x2: 1, y2: 1 });
    grad('isoWaterDeep', [[0, '#1f4d56'], [1, '#3c7480']], { x2: 1, y2: 0 });
    grad('isoCaustic', [[0, '#fff', 0], [.48, '#fff', 0], [.5, '#fff', .55], [.52, '#fff', 0], [1, '#fff', 0]], { x2: 1, y2: .4 });
    grad('isoSoil', [[0, '#3a3128'], [1, '#2a2520']], { x2: 1, y2: 1 });
    grad('isoWoodShade', [[0, '#fff', .12], [1, '#000', .12]], { x2: 1, y2: 1 });
    grad('isoBush', [[0, '#8fb39a'], [.55, '#4c7a62'], [1, '#22412f']], { radial: { cx: .35, cy: .3, r: .8 } });
    // feine Beton-Körnung über allen Objekten
    var grain = el('filter', { id: 'isoGrain', x: 0, y: 0, width: '100%', height: '100%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: 1.1, numOctaves: 2, seed: 4, result: 'n' }, grain);
    el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 .45  0 0 0 0 .45  0 0 0 0 .44  0 0 0 .16 0', result: 'g' }, grain);
    el('feComposite', { in: 'g', in2: 'SourceAlpha', operator: 'in', result: 'gm' }, grain);
    el('feMerge', {}, grain);
    grain.lastChild.appendChild(el('feMergeNode', { in: 'SourceGraphic' }));
    grain.lastChild.appendChild(el('feMergeNode', { in: 'gm' }));
    var fade = el('radialGradient', { id: 'isoFade', cx: .5, cy: .5, r: .55 }, defs);
    el('stop', { offset: .55, 'stop-color': '#fff' }, fade); el('stop', { offset: 1, 'stop-color': '#000' }, fade);
    var blur = el('filter', { id: 'isoBlur', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
    el('feGaussianBlur', { stdDeviation: 7 }, blur);
    var blurS = el('filter', { id: 'isoBlurS', x: '-20%', y: '-20%', width: '140%', height: '140%' }, defs);
    el('feGaussianBlur', { stdDeviation: 2 }, blurS);

    // Sichtbereich: Szene + Rand
    var all = [[-2, -2], [11, -2], [11, 11], [-2, 11]].map(function (q) { return iso(q[0], q[1], 0); });
    var xs = all.map(function (s) { return s[0]; }), ys = all.map(function (s) { return s[1]; });
    var vb = [Math.min.apply(0, xs), Math.min.apply(0, ys) - 70, Math.max.apply(0, xs) - Math.min.apply(0, xs), Math.max.apply(0, ys) - Math.min.apply(0, ys) + 70];
    isoSvg.setAttribute('viewBox', vb.map(function (v) { return v.toFixed(0); }).join(' '));
    var mask = el('mask', { id: 'isoMask', maskUnits: 'userSpaceOnUse', x: vb[0], y: vb[1], width: vb[2], height: vb[3] }, defs);
    el('rect', { x: vb[0], y: vb[1], width: vb[2], height: vb[3], fill: 'url(#isoFade)' }, mask);

    // Gestricheltes Isometrie-Raster, läuft zu den Rändern aus
    var grid = el('g', { mask: 'url(#isoMask)', stroke: '#9fb7ba', 'stroke-width': .7, 'stroke-dasharray': '3 4', fill: 'none' }, isoSvg);
    for (var a = -6; a <= 16; a++) {
      el('polyline', { points: pts([[a, -6, 0], [a, 16, 0]]) }, grid);
      el('polyline', { points: pts([[-6, a, 0], [16, a, 0]]) }, grid);
    }

    var shadows = el('g', {}, isoSvg);
    var feet = el('g', { fill: 'none', stroke: '#2f6f78', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, isoSvg);
    var objects = el('g', {}, isoSvg);

    isoItems = PLAN_ITEMS.map(function (it, i) {
      var o = { i: i, li: document.createElement('li') };
      o.li.textContent = it.step;
      stepList.appendChild(o.li);
      if (it.foot) {
        var f = it.foot;
        o.foot = el('polygon', { points: pts(quad(f[0], f[1], 0, f[2], f[3])) }, feet);
        // Äußere Gruppen tragen die Verschiebung (Attribut), innere die Scroll-Animation (CSS)
        o.sdrag = el('g', {}, shadows);
        // weicher Schlagschatten + dunklere Kontaktkante direkt am Fuß
        o.shadow = el('g', {}, o.sdrag);
        el('polygon', { points: pts(quad(f[0] + .55, f[1] + .25, 0, f[2] + .2, f[3] + .1)), fill: 'rgba(30,50,52,.16)', filter: 'url(#isoBlur)' }, o.shadow);
        el('polygon', { points: pts(quad(f[0] + .06, f[1] + .06, 0, f[2] + .06, f[3] + .06)), fill: 'rgba(30,50,52,.14)', filter: 'url(#isoBlurS)' }, o.shadow);
        o.drag = el('g', { class: 'iso-drag' }, objects);
        o.g = el('g', { filter: 'url(#isoGrain)' }, o.drag);
        o.off = [0, 0];
        it.draw(o.g);
        o.at = iso(f[0] + f[2] * .55, f[1] + f[3] * .6, .9);   // hier zeigt der Mauszeiger hin
      }
      return o;
    });

    // Mauszeiger, der die Elemente „setzt“
    isoCursor = el('g', { class: 'iso-cursor' }, isoSvg);
    el('path', { d: 'M0 0 L0 19 L5 14.5 L8.6 22.5 L11.6 21.2 L8 13.4 L14.5 13.2 Z', fill: '#054958', stroke: '#fff', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, isoCursor);
  })();

  // ---------- Objekte verschieben (Maus und Finger), rastet im Raster ein ----------
  var hint = planner.querySelector('[data-hint]');
  var popup = planner.querySelector('[data-popup]');
  var moves = 0, gardenReady = false;
  var popupSeen = false;
  try { popupSeen = sessionStorage.getItem('calveraPlanPopup') === '1'; } catch (e) {}
  var showPopup = function () {
    if (popupSeen || !popup) return;
    popupSeen = true;
    try { sessionStorage.setItem('calveraPlanPopup', '1'); } catch (e) {}
    popup.hidden = false;
    requestAnimationFrame(function () { popup.classList.add('is-on'); });
  };
  if (popup) popup.querySelector('[data-close]').addEventListener('click', function () {
    popup.classList.remove('is-on');
    setTimeout(function () { popup.hidden = true; }, 500);
  });

  // Bildschirm-Verschiebung (SVG-Einheiten) → Raster-Einheiten am Boden, auf halbe Felder gerundet
  var toGround = function (dx, dy) {
    var a = dx / (U * 0.866), b = dy / (U * 0.5);
    return [Math.round((a + b) / 2 * 2) / 2, Math.round((b - a) / 2 * 2) / 2];
  };
  var applyOffset = function (o) {
    var s = iso(o.off[0], o.off[1], 0);
    var tr = 'translate(' + s[0].toFixed(1) + ' ' + s[1].toFixed(1) + ')';
    o.drag.setAttribute('transform', tr);
    o.sdrag.setAttribute('transform', tr);
  };
  isoItems.forEach(function (o) {
    if (!o.drag) return;
    var start = null;
    o.drag.addEventListener('pointerdown', function (e) {
      if (!gardenReady) return;
      e.preventDefault();
      var m = isoSvg.getScreenCTM();
      start = { x: e.clientX, y: e.clientY, sx: m.a, sy: m.d, off: o.off.slice(), moved: false };
      o.drag.setPointerCapture(e.pointerId);
      o.drag.classList.add('is-grab');
    });
    o.drag.addEventListener('pointermove', function (e) {
      if (!start) return;
      var g = toGround((e.clientX - start.x) / start.sx, (e.clientY - start.y) / start.sy);
      var nx = Math.max(-3, Math.min(8, start.off[0] + g[0])), ny = Math.max(-3, Math.min(6, start.off[1] + g[1]));
      if (nx !== o.off[0] || ny !== o.off[1]) { o.off = [nx, ny]; applyOffset(o); start.moved = true; }
    });
    var end = function () {
      if (!start) return;
      o.drag.classList.remove('is-grab');
      if (start.moved) { moves++; if (hint) hint.classList.add('is-used'); if (moves >= 2) showPopup(); }
      start = null;
    };
    o.drag.addEventListener('pointerup', end);
    o.drag.addEventListener('pointercancel', end);
  });

  var updatePlanner = function (vh) {
    var r = planner.getBoundingClientRect();
    var p = reduce ? 1 : clamp(-r.top / ((r.height - vh) * 0.9));
    var n = isoItems.length;
    var t0 = ease(clamp(p * (n + 0.3)));                      // Schritt 1: Grundrisse erscheinen
    var active = isoItems[1];
    isoItems.forEach(function (o) {
      var t = ease(clamp(p * (n + 0.3) - o.i));
      o.li.classList.toggle('is-done', t > 0.95);
      if (!o.g) return;
      o.foot.style.opacity = (t0 * (1 - t)).toFixed(3);       // Umriss verschwindet, wenn das Objekt steht
      o.shadow.style.opacity = t.toFixed(3);
      o.g.style.opacity = clamp(t * 1.4).toFixed(3);
      o.g.style.transform = 'translateY(' + ((1 - t) * -46).toFixed(1) + 'px)';
      if (t > 0.02) active = o;
    });
    // Zeiger wandert zum Element, das gerade gesetzt wird
    isoCursor.style.transform = 'translate(' + active.at[0].toFixed(1) + 'px,' + active.at[1].toFixed(1) + 'px)';
    isoCursor.style.opacity = (p > 0.98 ? 0 : t0).toFixed(2);
    // Fertig aufgebaut: Objekte dürfen verschoben werden
    gardenReady = p > 0.9;
    planner.classList.toggle('is-ready', gardenReady);
  };

  // =====================================================================
  // Statement: Wörter
  // =====================================================================
  var leadText = lead.querySelector('[data-words]');
  var words = [];
  leadText.innerHTML = leadText.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + '</span>'; }).join(' ');
  words = Array.prototype.slice.call(leadText.querySelectorAll('.w'));

  // =====================================================================
  // Momente: mittleres Foto füllt anfangs den Bildschirm
  // =====================================================================
  var mGrid = moments.querySelector('.moments__grid');
  var mKey = moments.querySelector('.moments__key');
  var mFigs = Array.prototype.slice.call(mGrid.querySelectorAll('figure'));
  var mStart = 3;
  var measureMoments = function () {
    if (narrow.matches) return;
    var gw = mGrid.offsetWidth, gh = mGrid.offsetHeight;
    moments.style.setProperty('--ox', ((mKey.offsetLeft + mKey.offsetWidth / 2) / gw * 100).toFixed(2) + '%');
    moments.style.setProperty('--oy', ((mKey.offsetTop + mKey.offsetHeight / 2) / gh * 100).toFixed(2) + '%');
    mStart = Math.max(window.innerWidth / mKey.offsetWidth, window.innerHeight / mKey.offsetHeight) * 1.08;
  };

  var cards = cells.querySelectorAll('.card');
  var values = document.querySelector('[data-values]');
  var vWords = Array.prototype.slice.call(values.querySelectorAll('.vword'));
  var vCur = -1;

  // Alle Wörter einzeilig auf dieselbe Breite bringen: Maßstab ist „Entschleunigung“ in der CSS-Grundgröße,
  // höchstens aber die verfügbare Breite. Die Schriftgröße jedes Worts wird entsprechend skaliert.
  var fitWords = function () {
    var heads = vWords.map(function (w) { return w.querySelector('.vword__w'); });
    heads.forEach(function (h) { h.style.fontSize = ''; });
    var ref = heads.filter(function (h) { return /Entschleunigung/.test(h.textContent); })[0] || heads[heads.length - 1];
    var avail = values.querySelector('.values__pin').clientWidth - 40;
    var target = Math.min(ref.getBoundingClientRect().width, avail);
    heads.forEach(function (h) {
      var base = parseFloat(getComputedStyle(h).fontSize);
      var w = h.getBoundingClientRect().width;
      if (w > 0) h.style.fontSize = (base * target / w).toFixed(1) + 'px';
    });
  };
  fitWords();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitWords);
  window.addEventListener('resize', fitWords);
  vWords.forEach(function (w) { w.classList.remove('is-on'); });   // Start: noch kein Wort
  var lastY = window.scrollY;
  var introDone = reduce;
  setTimeout(function () { introDone = true; update(); }, 1300);
  var ticking = false;

  var update = function () {
    var vh = window.innerHeight, y = window.scrollY;
    var mobile = narrow.matches;
    var mk = 1;

    // --- Startbild ---
    hero.style.setProperty('--h', reduce ? 0 : clamp(y / vh).toFixed(3));

    // --- Kollektion: jeder Scrollschritt zeigt das nächste Produkt ---
    var sr = stage.getBoundingClientRect();
    var sp = clamp(-sr.top / (sr.height - vh));
    show(Math.min(N - 1, Math.floor(sp * N)));

    // --- Konfigurator: Garten baut sich auf ---
    updatePlanner(vh);

    // --- Wofür wir stehen: ein Wort pro Scrollschritt, Foto wandert durch die Buchstaben ---
    var vr = values.getBoundingClientRect();
    var vp = clamp(-vr.top / (vr.height - vh));
    // Erst wenn der Bereich eingerastet ist, steigt das erste Wort auf (vorher: -1 = kein Wort)
    var vi = vr.top > 2 ? -1 : Math.min(vWords.length - 1, Math.floor(vp * vWords.length));
    if (vi !== vCur) {
      vWords.forEach(function (w, k) { w.classList.toggle('was-on', k === vCur && vi > vCur); w.classList.toggle('is-on', k === vi); });
      vCur = vi;
    }
    values.style.setProperty('--bp', (20 + vp * 60).toFixed(1) + '%');

    if (!mobile) {
      // --- Momente ---
      var mr = moments.getBoundingClientRect();
      mk = reduce ? 1 : clamp(-mr.top / ((mr.height - vh) * 0.85));
      moments.style.setProperty('--s', (mStart + (1 - mStart) * ease(mk)).toFixed(4));
      moments.style.setProperty('--k', mk.toFixed(3));
      // Fotos erscheinen von innen nach außen, Spalten bewegen sich gegenläufig
      // Versatz startet bei 0 (Vollbild bleibt sauber) und gilt für die GANZE Spalte, auch das mittlere Foto
      var drift = ease(mk) * 36;
      mFigs.forEach(function (f, i) {
        var r = Math.floor(i / 3), c = i % 3;
        f.style.setProperty('--dy', (drift * (c === 1 ? 1 : -1)).toFixed(1) + 'px');
        if (f === mKey) return;
        var dist = Math.abs(r - 1) + Math.abs(c - 1);              // Kanten 1, Ecken 2
        f.style.setProperty('--o', clamp((mk - 0.12 - dist * 0.12) / 0.25).toFixed(3));
      });
      moments.classList.toggle('is-grid', mk > 0.9);

      // --- Ihr nächster Schritt ---
      var c = cells.getBoundingClientRect();
      var k = clamp(-c.top / (c.height - vh));
      cells.style.setProperty('--k', k.toFixed(3));
      cards.forEach(function (card, i) { card.classList.toggle('is-in', reduce || k > 0.22 + i * 0.14); });
    } else {
      cards.forEach(function (card) { card.classList.add('is-in'); });
    }

    // --- Statement: Wörter nacheinander ---
    var lr = leadText.getBoundingClientRect();
    var n = Math.round((reduce ? 1 : clamp((vh * 0.85 - lr.top) / (vh * 0.55 + lr.height * 0.5))) * words.length);
    words.forEach(function (el, i) { el.classList.toggle('on', i < n); });

    // --- Navigation ---
    var probe = 38, dark = false;
    darkSections.forEach(function (sec) {
      var b = sec.getBoundingClientRect();
      if (b.top <= probe && b.bottom > probe) dark = (sec === moments) ? (!mobile && mk < 0.55) : true;
    });
    // Während sich das Startbild aus dem Weiß öffnet, bleibt die Kopfzeile hell (sonst weiß auf weiß)
    if (!introDone && y < vh) dark = false;
    nav.classList.toggle('is-dark', dark);
    if (Math.abs(y - lastY) > 4) {
      nav.classList.toggle('is-hidden', y > lastY && y > 200);
      lastY = y;
    }
    ticking = false;
  };

  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', function () { measureMoments(); update(); });
  window.addEventListener('load', function () { measureMoments(); update(); });
  measureMoments();
  update();

  // ---------- Newsletter (Vorschau, noch nicht angebunden) ----------
  var news = document.querySelector('[data-newsletter]');
  if (news) {
    news.addEventListener('submit', function (e) {
      e.preventDefault();
      var msg = news.querySelector('.foot__msg');
      var mail = news.querySelector('input[type="email"]');
      var ok = news.querySelector('input[name="consent"]');
      if (!mail.value || !mail.checkValidity()) { msg.textContent = 'Bitte eine gültige E-Mail-Adresse eingeben.'; mail.focus(); return; }
      if (!ok.checked) { msg.textContent = 'Bitte bestätigen Sie die Datenschutzerklärung.'; return; }
      msg.textContent = news.hasAttribute('data-demo')
        ? 'Vorschau: Die Anmeldung ist noch nicht angebunden.'
        : 'Danke! Bitte bestätigen Sie die E-Mail in Ihrem Postfach.';
    });
  }

  // ---------- Einblenden (Texte, Lamellen-Einlauf, Logo in der Fußzeile) ----------
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-in'); io.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -20% 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-in'); });
  }
})();
