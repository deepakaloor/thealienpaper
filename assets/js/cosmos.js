/* ============================================================
   THE ALIEN PAPER — COSMOS
   Canvas background: parallax starfield, drifting dust, nebula
   blooms, meteors and the occasional unidentified craft.
   Performance-guarded: DPR capped, paused when hidden,
   fully disabled under prefers-reduced-motion.
   ============================================================ */
(function () {
  'use strict';

  var canvas = document.getElementById('cosmos');
  if (!canvas) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  var W = 0, H = 0, DPR = 1;
  var stars = [], dust = [], blooms = [], meteors = [], craft = [];
  var scrollY = 0, targetScroll = 0;
  var mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5;
  var running = true, t = 0, raf = null;

  var BIO = [124, 255, 79];
  var PLASMA = [53, 232, 255];
  var VIOLET = [168, 85, 247];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    canvas.style.width = W + 'px';
    canvas.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
  }

  function build() {
    var area = W * H;
    var count = Math.min(340, Math.max(90, Math.round(area / 5200)));
    if (W < 700) count = Math.round(count * 0.55);

    stars = [];
    for (var i = 0; i < count; i++) {
      var depth = Math.random();
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        z: depth,
        r: 0.35 + depth * 1.35,
        base: 0.18 + depth * 0.62,
        tw: Math.random() * Math.PI * 2,
        tws: rnd(0.006, 0.028),
        hue: Math.random() < 0.86 ? null : pick([BIO, PLASMA, VIOLET])
      });
    }

    var dcount = W < 700 ? 16 : 34;
    dust = [];
    for (var j = 0; j < dcount; j++) {
      dust.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: rnd(0.6, 2.2),
        vx: rnd(-0.12, 0.12),
        vy: rnd(-0.16, -0.03),
        a: rnd(0.05, 0.20),
        hue: pick([BIO, PLASMA, VIOLET])
      });
    }

    blooms = [
      { x: 0.14, y: 0.18, r: 0.52, hue: BIO, a: 0.050, ph: 0 },
      { x: 0.86, y: 0.12, r: 0.44, hue: VIOLET, a: 0.055, ph: 2.1 },
      { x: 0.62, y: 0.92, r: 0.60, hue: PLASMA, a: 0.045, ph: 4.2 },
      { x: 0.30, y: 0.72, r: 0.38, hue: VIOLET, a: 0.035, ph: 1.1 }
    ];
  }

  function spawnMeteor() {
    if (meteors.length > 3) return;
    var fromLeft = Math.random() < 0.5;
    meteors.push({
      x: fromLeft ? rnd(-120, W * 0.5) : rnd(W * 0.5, W + 120),
      y: rnd(-80, H * 0.42),
      vx: (fromLeft ? 1 : -1) * rnd(4.5, 9),
      vy: rnd(2.2, 5),
      len: rnd(70, 190),
      life: 1,
      hue: Math.random() < 0.72 ? BIO : PLASMA
    });
  }

  function spawnCraft() {
    if (craft.length) return;
    var dir = Math.random() < 0.5 ? 1 : -1;
    craft.push({
      x: dir === 1 ? -80 : W + 80,
      y: rnd(H * 0.12, H * 0.78),
      vx: dir * rnd(0.55, 1.25),
      bob: Math.random() * Math.PI * 2,
      scale: rnd(0.5, 1.05),
      a: 0,
      life: 0,
      hue: Math.random() < 0.6 ? BIO : PLASMA
    });
  }

  function drawBlooms() {
    for (var i = 0; i < blooms.length; i++) {
      var b = blooms[i];
      var pulse = 0.72 + Math.sin(t * 0.0045 + b.ph) * 0.28;
      var cx = b.x * W + (mx - 0.5) * 42 * (i % 2 ? -1 : 1);
      var cy = b.y * H + (my - 0.5) * 30 - scrollY * 0.04;
      var rad = b.r * Math.max(W, H) * pulse;
      var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      g.addColorStop(0, 'rgba(' + b.hue[0] + ',' + b.hue[1] + ',' + b.hue[2] + ',' + (b.a * pulse) + ')');
      g.addColorStop(0.55, 'rgba(' + b.hue[0] + ',' + b.hue[1] + ',' + b.hue[2] + ',' + (b.a * 0.22) + ')');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
  }

  function drawStars() {
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.tw += s.tws;
      var flick = 0.62 + Math.sin(s.tw) * 0.38;
      var px = s.x + (mx - 0.5) * (8 + s.z * 46);
      var py = s.y + (my - 0.5) * (6 + s.z * 30) - scrollY * (0.045 + s.z * 0.24);

      // wrap vertically for infinite scroll feel
      var span = H + 200;
      py = ((py + 100) % span + span) % span - 100;

      var alpha = s.base * flick;
      if (s.hue) {
        ctx.fillStyle = 'rgba(' + s.hue[0] + ',' + s.hue[1] + ',' + s.hue[2] + ',' + alpha + ')';
        ctx.shadowColor = 'rgba(' + s.hue[0] + ',' + s.hue[1] + ',' + s.hue[2] + ',0.85)';
        ctx.shadowBlur = 7;
      } else {
        ctx.fillStyle = 'rgba(206,226,248,' + alpha + ')';
        ctx.shadowBlur = 0;
      }
      ctx.beginPath();
      ctx.arc(px, py, s.r, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function drawDust() {
    for (var i = 0; i < dust.length; i++) {
      var d = dust[i];
      d.x += d.vx; d.y += d.vy;
      if (d.y < -12) { d.y = H + 12; d.x = Math.random() * W; }
      if (d.x < -12) d.x = W + 12;
      if (d.x > W + 12) d.x = -12;
      var yy = d.y - scrollY * 0.09;
      var span = H + 40;
      yy = ((yy + 20) % span + span) % span - 20;
      ctx.fillStyle = 'rgba(' + d.hue[0] + ',' + d.hue[1] + ',' + d.hue[2] + ',' + d.a + ')';
      ctx.shadowColor = 'rgba(' + d.hue[0] + ',' + d.hue[1] + ',' + d.hue[2] + ',0.6)';
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.arc(d.x, yy, d.r, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function drawMeteors() {
    for (var i = meteors.length - 1; i >= 0; i--) {
      var m = meteors[i];
      m.x += m.vx; m.y += m.vy; m.life -= 0.008;
      if (m.life <= 0 || m.x < -260 || m.x > W + 260 || m.y > H + 200) { meteors.splice(i, 1); continue; }
      var nx = m.x - m.vx * (m.len / 9);
      var ny = m.y - m.vy * (m.len / 9);
      var g = ctx.createLinearGradient(m.x, m.y, nx, ny);
      var c = m.hue;
      g.addColorStop(0, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (0.85 * m.life) + ')');
      g.addColorStop(1, 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',0)');
      ctx.strokeStyle = g;
      ctx.lineWidth = 1.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(m.x, m.y);
      ctx.lineTo(nx, ny);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,' + (0.85 * m.life) + ')';
      ctx.shadowColor = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',1)';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(m.x, m.y, 1.6, 0, 6.283);
      ctx.fill();
      ctx.shadowBlur = 0;
    }
  }

  function drawCraft() {
    for (var i = craft.length - 1; i >= 0; i--) {
      var c = craft[i];
      c.life++;
      c.x += c.vx;
      c.bob += 0.021;
      c.a = Math.min(1, c.a + 0.006);
      if (c.x < -140 || c.x > W + 140) { craft.splice(i, 1); continue; }

      var y = c.y + Math.sin(c.bob) * 13 - scrollY * 0.05;
      var s = c.scale;
      var col = c.hue;
      var alpha = c.a * 0.55;

      ctx.save();
      ctx.translate(c.x, y);
      ctx.scale(s, s);
      ctx.globalAlpha = alpha;

      // under-glow
      var ug = ctx.createRadialGradient(0, 6, 0, 0, 6, 46);
      ug.addColorStop(0, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.42)');
      ug.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ug;
      ctx.fillRect(-46, -40, 92, 92);

      ctx.strokeStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.95)';
      ctx.lineWidth = 1.15;
      ctx.shadowColor = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',0.9)';
      ctx.shadowBlur = 12;

      // saucer hull
      ctx.beginPath();
      ctx.ellipse(0, 0, 30, 7.5, 0, 0, 6.283);
      ctx.stroke();
      // dome
      ctx.beginPath();
      ctx.ellipse(0, -3.5, 13, 8.5, 0, Math.PI, 6.283);
      ctx.stroke();
      // running lights
      for (var k = -2; k <= 2; k++) {
        var lit = (Math.sin(t * 0.06 + k * 1.1) + 1) / 2;
        ctx.fillStyle = 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + (0.35 + lit * 0.65) + ')';
        ctx.beginPath();
        ctx.arc(k * 10, 3.4, 1.5, 0, 6.283);
        ctx.fill();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    }
  }

  function frame() {
    raf = requestAnimationFrame(frame);
    if (!running) return;
    t++;

    // eased scroll + pointer
    scrollY += (targetScroll - scrollY) * 0.075;
    mx += (mouseX - mx) * 0.055;
    my += (mouseY - my) * 0.055;

    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    drawBlooms();
    drawStars();
    drawDust();
    drawMeteors();
    drawCraft();
    ctx.globalCompositeOperation = 'source-over';

    if (t % 180 === 0 && Math.random() < 0.72) spawnMeteor();
    if (t % 900 === 0 && Math.random() < 0.6) spawnCraft();
  }

  // ---------- static fallback for reduced motion ----------
  function paintStatic() {
    ctx.clearRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    drawBlooms();
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      ctx.fillStyle = s.hue
        ? 'rgba(' + s.hue[0] + ',' + s.hue[1] + ',' + s.hue[2] + ',' + s.base + ')'
        : 'rgba(206,226,248,' + s.base + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.283);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- listeners ----------
  var rt;
  window.addEventListener('resize', function () {
    clearTimeout(rt);
    rt = setTimeout(function () { resize(); if (reduce) paintStatic(); }, 180);
  }, { passive: true });

  window.addEventListener('scroll', function () {
    targetScroll = window.scrollY || window.pageYOffset || 0;
  }, { passive: true });

  window.addEventListener('pointermove', function (e) {
    mouseX = e.clientX / W;
    mouseY = e.clientY / H;
  }, { passive: true });

  document.addEventListener('visibilitychange', function () {
    running = !document.hidden;
  });

  // expose a hook so the UI can summon a craft on demand
  window.AlienCosmos = {
    summon: function () { if (!reduce) spawnCraft(); },
    meteor: function () { if (!reduce) spawnMeteor(); }
  };

  resize();
  if (reduce) {
    paintStatic();
  } else {
    targetScroll = scrollY = window.scrollY || 0;
    frame();
  }
  requestAnimationFrame(function () { canvas.classList.add('is-live'); });
})();
