(function () {
'use strict';
var $ = function (s, c) { return (c || document).querySelector(s); };
var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine = matchMedia('(hover:hover) and (pointer:fine)').matches;
var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
var r1 = function (v) { return (Math.round(v * 10 + 1e-6) / 10).toFixed(1); }; /* 19.95 becomes 20.0 */
var pc = function (v) { return r1(v) + '%'; };

/* ---------- load, reveal ---------- */
requestAnimationFrame(function () { requestAnimationFrame(function () { document.body.classList.add('loaded'); }); });
$$('[data-stagger]').forEach(function (p) {
  Array.prototype.forEach.call(p.children, function (c, i) { c.setAttribute('data-reveal', ''); c.style.setProperty('--d', i * .1 + 's'); });
});
var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
  es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: .12, rootMargin: '0px 0px -5% 0px' }) : null;
$$('[data-reveal]').forEach(function (el) { if (io) io.observe(el); else el.classList.add('in'); });

/* ---------- cursor light ---------- */
if (fine && !reduce) {
  var glow = $('.glow'), gx = innerWidth / 2, gy = innerHeight / 3, tx = gx, ty = gy, running = false;
  var gloop = function () {
    gx += (tx - gx) * .09; gy += (ty - gy) * .09;
    glow.style.transform = 'translate(' + gx + 'px,' + gy + 'px)';
    if (Math.abs(tx - gx) + Math.abs(ty - gy) > .4) requestAnimationFrame(gloop); else running = false;
  };
  addEventListener('pointermove', function (e) { tx = e.clientX; ty = e.clientY; glow.style.opacity = 1; if (!running) { running = true; requestAnimationFrame(gloop); } }, { passive: true });
}
$$('.spot').forEach(function (el) {
  el.addEventListener('pointermove', function (e) { var r = el.getBoundingClientRect(); el.style.setProperty('--mx', e.clientX - r.left + 'px'); el.style.setProperty('--my', e.clientY - r.top + 'px'); });
});

/* ---------- the stack, driven by scroll ---------- */
var track = $('#track'), panels = $$('.st-p'), dots = $('#dots'), box = $('#slabs'), slabs = [], active = -1;
for (var i = 0; i < 7; i++) {
  var s = document.createElement('div');
  s.className = 'slab'; s.style.setProperty('--y', (3 - i) * (innerWidth <= 860 ? 5 : 7.2) + 'vh');
  box.appendChild(s); slabs.push(s);
}
panels.forEach(function (p, n) {
  var b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-label', $('h3', p).textContent);
  b.addEventListener('click', function () {
    var span = track.offsetHeight - innerHeight;
    scrollTo({ top: track.getBoundingClientRect().top + scrollY + span * (n + .5) / panels.length, behavior: reduce ? 'auto' : 'smooth' });
  });
  dots.appendChild(b);
});
function setLayer(n) {
  if (n === active) return;
  active = n;
  panels.forEach(function (p, k) { p.classList.toggle('on', k === n); });
  slabs.forEach(function (p, k) { p.classList.toggle('on', k === n); });
  $$('.pillar', box).forEach(function (p) { p.classList.toggle('on', n === 7); });
  $$('button', dots).forEach(function (b, k) { b.setAttribute('aria-current', k === n); });
}

/* ---------- nav, progress ---------- */
var nav = $('.nav'), prog = $('.progress'), secs = $$('main section[id]'), links = $$('.nav a.link'), ticking = false;
function onScroll() {
  var y = scrollY, h = document.documentElement.scrollHeight - innerHeight, mid = innerHeight * .42, cur = null;
  nav.classList.toggle('solid', y > 40);
  prog.style.transform = 'scaleX(' + (h > 0 ? y / h : 0) + ')';
  secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mid && r.bottom > mid) cur = s.id; });
  links.forEach(function (a) { a.classList.toggle('on', a.getAttribute('href') === '#' + cur); });
  var span = track.offsetHeight - innerHeight, p = clamp(-track.getBoundingClientRect().top / span, 0, .9999);
  setLayer(Math.floor(p * panels.length));
  ticking = false;
}
addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
addEventListener('resize', onScroll);
onScroll();

/* ---------- charts ---------- */
fetch('data/eurostat-ai.json').then(function (r) { return r.json(); }).then(function (D) {
  var last = D.years.length - 1, year = last, picked = null, top = 45;
  var first = D.countries[0].code, end = D.countries[D.countries.length - 1].code;
  var cols = $('#cols'), read = $('#read'), eu = document.createElement('div');
  eu.className = 'euline'; eu.innerHTML = '<span></span>';

  D.years.forEach(function (y, k) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = y;
    b.addEventListener('click', function () { year = k; paint(); });
    $('#years').appendChild(b);
  });
  D.countries.forEach(function (c) {
    var b = document.createElement('button');
    b.type = 'button'; b.innerHTML = '<i></i>';
    if (c.code === first || c.code === end) b.className = 'mark';
    ['pointerenter', 'focus', 'click'].forEach(function (ev) { b.addEventListener(ev, function () { picked = c; tell(); }); });
    cols.appendChild(b); c.el = b;
    var s = document.createElement('span'); s.textContent = c.code; $('#codes').appendChild(s);
  });
  cols.appendChild(eu);
  cols.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { picked = null; tell(); } });

  function tell() {
    D.countries.forEach(function (c) { c.el.classList.toggle('on', c === picked); });
    if (!picked) { read.textContent = fine ? 'Point at a country to read its value.' : 'Tap a column to read its value.'; return; }
    var v = picked.all[year];
    read.innerHTML = '<b>' + picked.name + '</b> ' + (v == null ? 'has no value for ' + D.years[year] : pc(v) + ' in ' + D.years[year]) + '. EU: ' + pc(D.eu.all[year]) + '.';
  }
  function paint() {
    $$('#years button').forEach(function (b, k) { b.setAttribute('aria-pressed', k === year); });
    D.countries.forEach(function (c) {
      var v = c.all[year];
      c.el.style.setProperty('--v', (v || 0) / top * 100);
      c.el.setAttribute('aria-label', c.name + ', ' + (v == null ? 'no value' : pc(v)));
    });
    eu.style.setProperty('--v', D.eu.all[year] / top * 100);
    $('span', eu).textContent = 'EU ' + pc(D.eu.all[year]);
    tell();
  }
  paint();
  $('#table').innerHTML = '<thead><tr><th>Country</th>' + D.years.map(function (y) { return '<th>' + y + '</th>'; }).join('') + '</tr></thead><tbody>' +
    [{ name: 'EU', all: D.eu.all }].concat(D.countries).map(function (c) {
      return '<tr><td>' + c.name + '</td>' + c.all.map(function (v) { return '<td>' + (v == null ? 'n/a' : r1(v)) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>';

  /* sample */
  var select = $('#country');
  D.countries.slice().sort(function (a, b) { return a.name.localeCompare(b.name); }).forEach(function (c) { select.add(new Option(c.name, c.code)); });
  var LABEL = { small: '10 to 49 people', medium: '50 to 249 people', large: '250 people or more' };

  function line(c) {
    var X = function (k) { return 10 + (D.years[k] - D.years[0]) / (D.years[last] - D.years[0]) * 385; };
    var max = Math.max.apply(null, c.all.concat(D.eu.all)) * 1.08, Y = function (v) { return 215 - v / max * 195; };
    var path = function (r) { var pen = 'M'; return r.map(function (v, k) { if (v == null) return ''; var p = pen + X(k) + ' ' + Y(v); pen = 'L'; return p; }).join(''); };
    var a = Y(c.all[last]), b = Y(D.eu.all[last]);
    if (Math.abs(a - b) < 17) { var up = a <= b, m = (a + b) / 2; a = m + (up ? -9 : 9); b = m + (up ? 9 : -9); }
    var out = '<path d="M0 215H405" stroke="rgba(255,255,255,.2)"/>';
    D.years.forEach(function (y, k) { out += '<text x="' + X(k) + '" y="238" text-anchor="' + (k ? 'middle' : 'start') + '">' + y + '</text>'; });
    [[D.eu.all, '#b8863a', b, 'EU'], [c.all, '#4a9fe0', a, c.name]].forEach(function (r) {
      out += '<path d="' + path(r[0]) + '" fill="none" stroke="' + r[1] + '" stroke-width="2.5" stroke-linejoin="round"/>';
      r[0].forEach(function (v, k) { if (v != null) out += '<circle cx="' + X(k) + '" cy="' + Y(v) + '" r="5" fill="' + r[1] + '" stroke="#0b111a" stroke-width="2"><title>' + r[3] + ' ' + D.years[k] + ': ' + pc(v) + '</title></circle>'; });
      out += '<text x="406" y="' + (r[2] + 5) + '">' + pc(r[0][last]) + '</text>';
    });
    $('#line').innerHTML = out;
  }
  function show(code) {
    var c = D.countries.filter(function (x) { return x.code === code; })[0], v = c.all[last], e = D.eu.all[last], d = v - e;
    var place = D.countries.indexOf(c) + 1;
    var text = '<em>' + pc(v) + '</em> of enterprises in ' + c.name + ' used AI in ' + D.years[last] + ', ' +
      (Math.abs(d) < 1 ? 'about the same as' : r1(Math.abs(d)) + ' points ' + (d > 0 ? 'above' : 'below')) + ' the EU average. It ranks ' + place + ' of ' + D.countries.length + '.';
    if (c.large != null && c.small != null) text += ' Large companies are <em>' + r1(c.large / c.small) + ' times</em> as likely to use it as small ones.';
    $('#find').innerHTML = text;
    $('#k-country').textContent = $('#k-country2').textContent = c.name;
    $('#note').textContent = c.breaks.length ? c.name + ' changed its method in ' + c.breaks.join(' and ') + ', so compare earlier years with care.' : '';
    line(c);
    $('#sizes').innerHTML = Object.keys(LABEL).map(function (k) {
      var bar = function (v, cls) { return v == null ? '<div>No value published</div>' : '<div><i class="' + cls + '" style="--v:' + v + '"></i>' + pc(v) + '</div>'; };
      return '<div class="hbar"><span>' + LABEL[k] + '</span>' + bar(c[k], 'k1') + bar(D.eu[k], 'k2') + '</div>';
    }).join('');
  }
  select.value = 'PT'; show('PT');
  select.addEventListener('change', function () { show(select.value); });
}).catch(function () { $('#read').textContent = 'The chart data could not be loaded. Reload the page to try again.'; });

/* ---------- hero: seven glass layers with data running through them ---------- */
(function () {
  var cv = $('#slabs3d'), hero = $('.hero'), ctx = cv.getContext && cv.getContext('2d');
  if (!ctx) return;
  var W, H, S, CX, CY, raf = 0, visible = true, t0 = performance.now(), px = 0, py = 0, sx = 0, sy = 0, N = 7, D = 8;
  var dust = [], flow = [], k;
  for (k = 0; k < 70; k++) dust.push({ x: Math.random(), y: Math.random(), z: Math.random(), p: Math.random() * 6.28, g: Math.random() < .2 });
  for (k = 0; k < 90; k++) flow.push({ x: (Math.random() - .5) * 1.5, z: (Math.random() - .5) * 1.5, p: Math.random(), v: .05 + Math.random() * .11, g: Math.random() < .35 });

  function resize() {
    var r = hero.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (W <= 860) { S = Math.min(W * .2, 84); CX = W * .5; CY = 222; } else { S = Math.min(H * .215, W * .135); CX = W * .75; CY = H * .5; }
    if (reduce || !visible) draw(0);
  }
  function draw(t) {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    dust.forEach(function (p) {
      var y = ((p.y - t * .012 * (.3 + p.z)) % 1 + 1) % 1, a = .25 + .75 * Math.pow(.5 + .5 * Math.sin(t * (.6 + p.z) + p.p * 3), 2);
      ctx.fillStyle = p.g ? 'rgba(236,217,168,' + a * .5 + ')' : 'rgba(150,210,255,' + a * .4 + ')';
      ctx.beginPath(); ctx.arc(p.x * W, y * H, .5 + p.z * 1.4, 0, 6.2832); ctx.fill();
    });
    var g = ctx.createRadialGradient(CX, CY, S * .2, CX, CY, S * 3);
    g.addColorStop(0, 'rgba(92,190,255,.26)'); g.addColorStop(.45, 'rgba(29,79,134,.12)'); g.addColorStop(1, 'rgba(29,79,134,0)');
    ctx.fillStyle = g; ctx.fillRect(CX - S * 3, CY - S * 3, S * 6, S * 6);
    ctx.globalCompositeOperation = 'source-over';

    var yaw = .62 + (reduce ? 0 : t * .16) + sx * .4, pitch = .5 + sy * .12;
    var c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    var P = function (x, y, z) {
      var X = x * c + z * s, Z = -x * s + z * c, y2 = y * cp - Z * sp, z2 = y * sp + Z * cp, f = D / (D - z2);
      return [CX + X * f * S, CY - y2 * f * S, z2];
    };
    var poly = function (q, fill, stroke) {
      ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]);
      for (var i = 1; i < q.length; i++) ctx.lineTo(q[i][0], q[i][1]);
      ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke();
    };
    var gap = .5, base = -(N - 1) * gap / 2, h = .1, lit = reduce ? 4 : (t * .55) % (N + 1.5);
    var K = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    for (var n = 0; n < N; n++) {
      var y = base + n * gap + (reduce ? 0 : Math.sin(t * .8 + n * .6) * .025), on = Math.exp(-Math.pow((n - lit) * 1.1, 2));
      var lo = K.map(function (q) { return P(q[0], y - h, q[1]); }), hi = K.map(function (q) { return P(q[0], y, q[1]); });
      for (var e = 0; e < 4; e++) {
        var f = (e + 1) % 4;
        if (lo[e][2] + lo[f][2] < lo[0][2] + lo[2][2]) continue; /* faces turned away */
        poly([lo[e], lo[f], hi[f], hi[e]], 'rgba(' + (34 + on * 120 | 0) + ',' + (92 + on * 120 | 0) + ',' + (156 + on * 90 | 0) + ',.9)', 'rgba(195,230,255,.35)');
      }
      var lg = ctx.createLinearGradient(hi[0][0], hi[0][1], hi[2][0], hi[2][1]);
      lg.addColorStop(0, 'rgba(' + (70 + on * 130 | 0) + ',' + (150 + on * 90 | 0) + ',' + (220 + on * 30 | 0) + ',' + (.34 + on * .4) + ')');
      lg.addColorStop(1, 'rgba(' + (12 + on * 50 | 0) + ',' + (40 + on * 100 | 0) + ',' + (84 + on * 120 | 0) + ',' + (.62 + on * .2) + ')');
      poly(hi, lg, 'rgba(210,236,255,' + (.35 + on * .5) + ')');
      ctx.strokeStyle = 'rgba(195,230,255,' + (.07 + on * .16) + ')'; ctx.lineWidth = .7; ctx.beginPath();
      for (var m = -2; m <= 2; m++) { var a1 = P(m / 3, y, -1), a2 = P(m / 3, y, 1), b1 = P(-1, y, m / 3), b2 = P(1, y, m / 3); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.moveTo(b1[0], b1[1]); ctx.lineTo(b2[0], b2[1]); }
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      flow.forEach(function (q) {
        var pos = ((q.p + t * q.v) % 1) * N;
        if (pos < n || pos >= n + 1) return;
        var u = pos - n, w = P(q.x, y + u * gap, q.z), v = P(q.x, y + Math.max(0, u - .22) * gap, q.z), col = q.g ? '236,217,168' : '160,220,255';
        ctx.strokeStyle = 'rgba(' + col + ',.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(v[0], v[1]); ctx.lineTo(w[0], w[1]); ctx.stroke();
        ctx.fillStyle = 'rgba(' + col + ',.95)'; ctx.beginPath(); ctx.arc(w[0], w[1], 1.7, 0, 6.2832); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
    }
  }
  function loop(now) { sx += (px - sx) * .05; sy += (py - sy) * .05; draw((now - t0) / 1000); raf = requestAnimationFrame(loop); }
  resize();
  addEventListener('resize', resize);
  if (reduce) return;
  hero.addEventListener('pointermove', function (e) { px = (e.clientX / innerWidth - .5) * 2; py = (e.clientY / innerHeight - .5) * 2; }, { passive: true });
  new IntersectionObserver(function (es) {
    visible = es[0].isIntersecting;
    if (visible && !raf) raf = requestAnimationFrame(loop);
    if (!visible && raf) { cancelAnimationFrame(raf); raf = 0; }
  }).observe(hero);
})();
})();
