(function () {
  var staticMode = /[?&]static/.test(location.search) || location.hash === '#static';
  if (staticMode) document.documentElement.classList.add('no-anim');
  if (/[?&]capture/.test(location.search)) document.body.classList.add('capture');
  var freezeRaw = (/[?&]t=([\d.]+)/.exec(location.search) || [])[1];
  var freeze = freezeRaw !== undefined ? parseFloat(freezeRaw) : null;
  if (freeze !== null) {
    document.documentElement.classList.add('no-anim');
    document.body.classList.add('intro-freeze');
  }

  /* ---- language ---- */
  var html = document.documentElement;
  var btns = { en: document.getElementById('btn-en'), ar: document.getElementById('btn-ar') };
  function setLang(lang) {
    html.lang = lang;
    html.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-en]').forEach(function (el) {
      var v = el.getAttribute('data-' + lang);
      if (v) el.innerHTML = v;
    });
    btns.en.classList.toggle('on', lang === 'en');
    btns.ar.classList.toggle('on', lang === 'ar');
    try { localStorage.setItem('lang', lang); } catch (e) {}
  }
  btns.en.addEventListener('click', function () { setLang('en'); });
  btns.ar.addEventListener('click', function () { setLang('ar'); });
  var saved = null;
  try { saved = localStorage.getItem('lang'); } catch (e) {}
  var forced = (/[?&]lang=(ar|en)/.exec(location.search) || [])[1];
  setLang(forced || (saved === 'ar' ? 'ar' : 'en'));

  /* ---- intro: shards spiralling into a glowing core ---- */
  var IDUR = 2.6;
  var intro = document.getElementById('intro');
  if (intro && freeze !== null) intro.classList.add('keep');
  if (staticMode || !intro) { if (intro) intro.classList.add('finished'); }
  else {
    var cv = document.getElementById('intro-canvas'), ctx = cv.getContext('2d');
    var txt = intro.querySelector('.intro-txt');
    var dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, CX = 0, CY = 0, MAXR = 0;
    function size() {
      W = intro.clientWidth || window.innerWidth; H = intro.clientHeight || window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv.style.width = W + 'px'; cv.style.height = H + 'px';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      CX = W / 2; CY = H / 2; MAXR = Math.hypot(W, H) / 2;
    }
    size();
    window.addEventListener('resize', function () { size(); if (freeze !== null) draw(clamp(freeze / IDUR, 0, 1)); });

    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var rr = rng(20261201), N = 150, shards = [], i;
    for (i = 0; i < N; i++) {
      shards.push({
        a: rr() * Math.PI * 2,
        rad: 0.14 + Math.pow(rr(), 0.5) * 1.05,
        s: 9 + rr() * 44,
        rot: rr() * Math.PI * 2,
        spin: (rr() - 0.5) * 3.2,
        wob: rr() * Math.PI * 2,
        delay: rr() * 0.14,
        alpha: 0.3 + rr() * 0.7,
        warm: rr() > 0.88
      });
    }
    function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
    function easeIn(t) { return t * t * t; }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

    function draw(p) {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#050505';
      ctx.fillRect(0, 0, W, H);
      var q = clamp(p / 0.60, 0, 1), collapse = easeIn(q);
      var coreR = Math.min(W, H) * (0.020 + 0.030 * q);
      var flare = p < 0.50 ? 0 : clamp((p - 0.50) / 0.18, 0, 1);

      for (i = 0; i < N; i++) {
        var s = shards[i];
        var lp = clamp((p - s.delay) / (0.60 - s.delay), 0, 1);
        if (lp <= 0) continue;
        var rad = s.rad * MAXR * Math.pow(1 - easeIn(lp), 1.25) + coreR * 0.95;
        var ang = s.a + collapse * (1.1 + s.spin);
        var x = CX + Math.cos(ang) * rad, y = CY + Math.sin(ang) * rad;
        var sz = s.s * (1 - 0.70 * lp) * (0.78 + 0.44 * Math.sin(s.wob + lp * 6));
        var al = s.alpha * clamp(lp * 7, 0, 1) * (1 - clamp((lp - 0.87) / 0.13, 0, 1));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(s.rot + lp * s.spin * 2.4);
        ctx.globalAlpha = al;
        ctx.fillStyle = s.warm ? '#FFD8A8' : '#F4F4F2';
        ctx.beginPath();
        var k = 3 + (i % 2), v;
        for (v = 0; v < k; v++) {
          var aa = (v / k) * Math.PI * 2 + (i % 3) * 0.32;
          var rv = sz * (v % 2 ? 0.5 : 1);
          if (v) ctx.lineTo(Math.cos(aa) * rv, Math.sin(aa) * rv);
          else ctx.moveTo(Math.cos(aa) * rv, Math.sin(aa) * rv);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;

      var nameIn = clamp((p - 0.56) / 0.12, 0, 1);
      var nameOut = clamp((p - 0.80) / 0.07, 0, 1);
      var dim = 1 - 0.88 * (nameIn * (1 - nameOut));
      var coreA = 1 - 0.96 * (nameIn * (1 - nameOut));
      ctx.globalAlpha = coreA;
      var gr = coreR * (3.2 + 3.4 * flare) * (1 - 0.55 * (nameIn * (1 - nameOut)));
      var g = ctx.createRadialGradient(CX, CY, 0, CX, CY, gr);
      g.addColorStop(0, 'rgba(255,248,236,' + (0.92 * (0.45 + 0.55 * q) * dim) + ')');
      g.addColorStop(0.32, 'rgba(255,176,82,' + (0.58 * (0.3 + 0.7 * q) * dim) + ')');
      g.addColorStop(1, 'rgba(255,116,16,0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(CX, CY, gr, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.arc(CX, CY, coreR * (0.52 + 0.26 * flare), 0, Math.PI * 2); ctx.fill();

      ctx.strokeStyle = 'rgba(255,214,160,' + (0.5 + 0.45 * flare) + ')';
      ctx.lineWidth = Math.max(1.2, coreR * 0.13);
      ctx.beginPath(); ctx.arc(CX, CY, coreR * (0.60 + 0.32 * flare), 0, Math.PI * 2); ctx.stroke();

      ctx.globalAlpha = 1;
      if (p > 0.52) {
        var rp = clamp((p - 0.52) / 0.30, 0, 1);
        ctx.globalAlpha = (1 - rp) * 0.45;
        ctx.strokeStyle = '#FFD9A8';
        ctx.lineWidth = 2 + 9 * (1 - rp);
        ctx.beginPath(); ctx.arc(CX, CY, coreR * 1.4 + easeOut(rp) * MAXR * 1.05, 0, Math.PI * 2); ctx.stroke();
        ctx.globalAlpha = 1;
      }

      if (txt) {
        txt.style.opacity = (nameIn * (1 - nameOut)).toFixed(3);
        txt.style.transform = 'translateY(' + (16 * (1 - nameIn)).toFixed(1) + 'px)';
      }

      if (p > 0.862) {
        intro.style.background = 'transparent';
        var ip = easeOut(clamp((p - 0.862) / 0.138, 0, 1));
        var hr = Math.max(1, ip * MAXR * 1.2);
        ctx.globalCompositeOperation = 'destination-out';
        var hg = ctx.createRadialGradient(CX, CY, hr * 0.7, CX, CY, hr);
        hg.addColorStop(0, 'rgba(0,0,0,1)');
        hg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = hg;
        ctx.beginPath(); ctx.arc(CX, CY, hr, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    var t0 = 0;
    function loop(now) {
      var p = clamp((now - t0) / 1000 / IDUR, 0, 1);
      draw(p);
      if (p >= 1) { intro.classList.add('finished'); return; }
      requestAnimationFrame(loop);
    }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce && freeze === null) { intro.classList.add('finished'); }
    else {
      var boot = function () {
        if (freeze !== null) { draw(clamp(freeze / IDUR, 0, 1)); return; }
        t0 = performance.now();
        requestAnimationFrame(loop);
      };
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
    }
  }

  /* ---- bar + progress ---- */
  var bar = document.getElementById('bar'), prog = document.getElementById('prog');
  function onScroll() {
    var y = window.scrollY || document.documentElement.scrollTop;
    bar.classList.toggle('solid', y > 40);
    var h = document.documentElement.scrollHeight - window.innerHeight;
    prog.style.width = (h > 0 ? (y / h) * 100 : 0) + '%';
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---- reveal ---- */
  var items = document.querySelectorAll('.rv');
  if (staticMode || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { threshold: 0.16, rootMargin: '0px 0px -8% 0px' });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---- counters ---- */
  function runCount(el) {
    var target = parseInt(el.getAttribute('data-count'), 10) || 0;
    var suffix = el.getAttribute('data-suffix') || '';
    if (staticMode) { el.textContent = target.toLocaleString('en-US') + suffix; return; }
    var t0 = null, dur = 1400;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString('en-US') + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var nums = document.querySelectorAll('[data-count]');
  if (staticMode) { nums.forEach(runCount); }
  else if ('IntersectionObserver' in window) {
    var io2 = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { runCount(e.target); io2.unobserve(e.target); } });
    }, { threshold: 0.5 });
    nums.forEach(function (n) { io2.observe(n); });
  } else { nums.forEach(runCount); }
})();
