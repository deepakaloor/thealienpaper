/* ============================================================
   THE ALIEN PAPER — INTERFACE
   Boot sequence, cursor, navigation, reveals, decoders,
   filtering, accordions, modals and assorted transmissions.
   ============================================================ */
(function () {
  'use strict';

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  var GLYPHS = '¤ØΔ¥ΨΩ∑∆√∫≈≡⊕⊗⌀⍜⎔⏃⏁⏄⌬ᔑ↸ᓵ⎓╎⋮·⌇⍑ᒲ∷ᓭℸ⍊∴';
  var HEX = '0123456789ABCDEF';

  /* ==========================================================
     1. BOOT SEQUENCE
     ========================================================== */
  (function boot() {
    var pad = $('#uplink');
    if (!pad) return;
    var label = $('.uplink-label', pad);
    var fill = $('.uplink-fill', pad);
    var pctEl = $('#uplink-pct');

    var steps = [
      'INITIALISING RECEIVER',
      'CALIBRATING ARRAY',
      'SWEEPING 1420 MHZ',
      'DECRYPTING ARCHIVE',
      'UPLINK ESTABLISHED'
    ];

    // The full boot sequence is a first-impression, not a toll booth. Play it
    // once per visit and skip it on every page after that, so moving around the
    // site feels instant instead of gated.
    var seen = false;
    try { seen = sessionStorage.getItem('tap-booted') === '1'; } catch (e) {}

    if (RM || seen) {
      pad.classList.add('is-done');
      pad.setAttribute('hidden', '');
      document.body.classList.remove('is-locked');
      kick();
      return;
    }
    try { sessionStorage.setItem('tap-booted', '1'); } catch (e) {}

    document.body.classList.add('is-locked');
    var pct = 0, si = 0;
    if (label) label.textContent = steps[0];

    var tick = setInterval(function () {
      pct += Math.random() * 17 + 9;
      if (pct > 100) pct = 100;
      if (fill) fill.style.width = pct + '%';
      if (pctEl) pctEl.textContent = String(Math.floor(pct)).padStart(3, '0') + '%';
      var want = Math.min(steps.length - 1, Math.floor(pct / 100 * steps.length));
      if (want !== si) { si = want; if (label) label.textContent = steps[si]; }
      if (pct >= 100) {
        clearInterval(tick);
        setTimeout(function () {
          pad.classList.add('is-done');
          document.body.classList.remove('is-locked');
          kick();
        }, 260);
      }
    }, 105);

    // never trap the user if something stalls
    setTimeout(function () {
      clearInterval(tick);
      pad.classList.add('is-done');
      document.body.classList.remove('is-locked');
      kick();
    }, 2600);
  })();

  function kick() {
    $$('[data-hero-in]').forEach(function (el, i) {
      setTimeout(function () { el.classList.add('is-in'); }, 90 * i);
    });
  }

  /* ==========================================================
     2. CURSOR
     ========================================================== */
  (function cursor() {
    if (RM || window.matchMedia('(pointer:coarse)').matches) return;
    var ring = document.createElement('div');
    var dot = document.createElement('div');
    ring.className = 'cursor-ring';
    dot.className = 'cursor-dot';
    document.body.appendChild(ring);
    document.body.appendChild(dot);

    var tx = -100, ty = -100, rx = -100, ry = -100;
    document.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      dot.style.transform = 'translate3d(' + tx + 'px,' + ty + 'px,0)';
    }, { passive: true });

    (function loop() {
      rx += (tx - rx) * 0.17;
      ry += (ty - ry) * 0.17;
      ring.style.transform = 'translate3d(' + rx + 'px,' + ry + 'px,0)';
      requestAnimationFrame(loop);
    })();

    var hotSel = 'a,button,.chip,.acc-btn,.redact,input,.panel,.gate,.case,.entity,[data-hot]';
    document.addEventListener('pointerover', function (e) {
      if (e.target.closest && e.target.closest(hotSel)) document.body.classList.add('cursor-hot');
    });
    document.addEventListener('pointerout', function (e) {
      if (e.target.closest && e.target.closest(hotSel)) document.body.classList.remove('cursor-hot');
    });
  })();

  /* ==========================================================
     3. NAVIGATION
     ========================================================== */
  (function nav() {
    var bar = $('.nav');
    var burger = $('.nav-burger');
    var drawer = $('.drawer');
    if (bar) {
      var last = 0;
      window.addEventListener('scroll', function () {
        var y = window.scrollY || 0;
        bar.classList.toggle('is-stuck', y > 40);
        if (y > 400 && y > last + 4) bar.classList.add('is-hidden');
        else if (y < last - 4) bar.classList.remove('is-hidden');
        last = y;
      }, { passive: true });
    }
    if (burger && drawer) {
      burger.addEventListener('click', function () {
        var open = drawer.classList.toggle('is-open');
        burger.classList.toggle('is-open', open);
        burger.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.classList.toggle('is-locked', open);
      });
      $$('a', drawer).forEach(function (a) {
        a.addEventListener('click', function () {
          drawer.classList.remove('is-open');
          burger.classList.remove('is-open');
          document.body.classList.remove('is-locked');
        });
      });
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && drawer.classList.contains('is-open')) burger.click();
      });
    }

    // mark current page
    var here = location.pathname.split('/').pop() || 'index.html';
    $$('.nav-link,.drawer a').forEach(function (a) {
      var href = (a.getAttribute('href') || '').split('/').pop();
      if (href && href === here) a.classList.add('is-current');
    });
  })();

  /* ==========================================================
     4. SCROLL PROGRESS + BEACON
     ========================================================== */
  (function progress() {
    var bar = $('#progress');
    var beacon = $('#beacon');
    function upd() {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      var p = h > 0 ? (window.scrollY || 0) / h : 0;
      if (bar) bar.style.transform = 'scaleX(' + p + ')';
      if (beacon) beacon.classList.toggle('is-on', (window.scrollY || 0) > 700);
    }
    window.addEventListener('scroll', upd, { passive: true });
    window.addEventListener('resize', upd, { passive: true });
    upd();
    if (beacon) beacon.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: RM ? 'auto' : 'smooth' });
    });
  })();

  /* ==========================================================
     5. REVEALS / COUNTERS / METERS
     ========================================================== */
  (function reveals() {
    var items = $$('[data-rise]');
    var counters = $$('[data-count]');
    var meters = $$('.meter-fill[data-val]');

    if (!('IntersectionObserver' in window)) {
      items.forEach(function (e) { e.classList.add('is-in'); });
      counters.forEach(function (e) { e.textContent = e.getAttribute('data-count'); });
      meters.forEach(function (m) { m.style.width = m.getAttribute('data-val') + '%'; });
      return;
    }

    function reveal(el) {
      if (el.classList.contains('is-in')) return;
      el.classList.add('is-in');
      if (el.style.transitionDelay) {
        var ms = (parseFloat(el.style.transitionDelay) || 0) * 1000 + 1100;
        setTimeout(function () { el.style.transitionDelay = ''; }, ms);
      }
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        reveal(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0.01, rootMargin: '0px 0px -6% 0px' });
    items.forEach(function (e) { io.observe(e); });

    // safety net — an element that is on screen but somehow never
    // tripped the observer must not stay invisible (or keep its
    // translate, which would push the page sideways)
    function sweepStuck() {
      items.forEach(function (e) {
        if (e.classList.contains('is-in')) return;
        var r = e.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) reveal(e);
      });
    }
    window.addEventListener('load', function () { setTimeout(sweepStuck, 1200); });
    setTimeout(sweepStuck, 2600);

    // Stagger children of [data-stagger].
    // Card components (.panel/.case/.entity/.gate/.dossier) declare their own
    // `transition` shorthand, which outranks the [data-rise] rule and wipes the
    // custom-property delay. Setting it inline wins the cascade; it is cleared
    // once the reveal has run so it can never slow a later hover transition.
    // The index is capped so a 40-card grid never waits two seconds.
    $$('[data-stagger]').forEach(function (grp) {
      var step = parseFloat(grp.getAttribute('data-stagger')) || 0.08;
      $$('[data-rise]', grp).forEach(function (child, i) {
        var d = Math.min(i, 9) * step;
        if (!d) return;
        child.style.setProperty('--d', d + 's');
        child.style.transitionDelay = d + 's';
      });
    });

    var cio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        runCount(en.target);
        cio.unobserve(en.target);
      });
    }, { threshold: 0.4 });
    counters.forEach(function (e) { cio.observe(e); });

    var mio = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.style.width = en.target.getAttribute('data-val') + '%';
        mio.unobserve(en.target);
      });
    }, { threshold: 0.5 });
    meters.forEach(function (m) { mio.observe(m); });

    function runCount(el) {
      var raw = el.getAttribute('data-count');
      var target = parseFloat(raw);
      if (isNaN(target)) { el.textContent = raw; return; }
      var dec = (raw.split('.')[1] || '').length;
      var pre = el.getAttribute('data-pre') || '';
      var suf = el.getAttribute('data-suf') || '';
      if (RM) { el.textContent = pre + fmt(target, dec) + suf; return; }
      var dur = 1500, t0 = performance.now();
      (function step(now) {
        var p = Math.min(1, (now - t0) / dur);
        var e = 1 - Math.pow(1 - p, 3);
        el.textContent = pre + fmt(target * e, dec) + suf;
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = pre + fmt(target, dec) + suf;
      })(t0);
    }
    function fmt(n, dec) {
      return dec ? n.toFixed(dec) : Math.round(n).toLocaleString('en-US');
    }
  })();

  /* ==========================================================
     6. SPLIT-WORD HEADLINES
     ========================================================== */
  (function split() {
    $$('[data-split]').forEach(function (el) {
      var words = el.textContent.trim().split(/\s+/);
      el.textContent = '';
      words.forEach(function (w, i) {
        var wrap = document.createElement('span');
        wrap.className = 'split-word';
        var inner = document.createElement('span');
        inner.textContent = w;
        inner.style.setProperty('--wd', (i * 0.055) + 's');
        wrap.appendChild(inner);
        el.appendChild(wrap);
        if (i < words.length - 1) el.appendChild(document.createTextNode(' '));
      });
      if (RM) { el.classList.add('is-in'); return; }
      if ('IntersectionObserver' in window) {
        var o = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { el.classList.add('is-in'); o.disconnect(); }
        }, { threshold: 0.25 });
        o.observe(el);
      } else el.classList.add('is-in');
    });
  })();

  /* ==========================================================
     7. TEXT SCRAMBLE / DECODE
     ========================================================== */
  /* Time-based, not frame-based: a throttled or stalled rAF can never
     leave text half-decoded, and a hard timer guarantees the final
     string lands even if the loop dies outright. */
  function scramble(el, finalText, opts) {
    opts = opts || {};
    if (RM) { el.textContent = finalText; if (opts.onDone) opts.onDone(); return; }

    var pool = opts.pool || GLYPHS;
    var chars = finalText.split('');
    var dur = opts.dur || Math.min(1900, 420 + chars.length * 24);
    var settle = 0.34;                       // fraction of the run each char spends scrambling
    var starts = chars.map(function (_, i) {
      return (i / Math.max(1, chars.length)) * (1 - settle) + (Math.random() - 0.5) * 0.09;
    });

    var live = true, t0 = null;

    function finish() {
      if (!live) return;
      live = false;
      el.textContent = finalText;
      if (opts.onDone) opts.onDone();
    }

    function run(now) {
      if (!live) return;
      if (t0 === null) t0 = now;
      var p = Math.min(1, (now - t0) / dur);
      var out = '';
      for (var i = 0; i < chars.length; i++) {
        if (chars[i] === ' ') { out += ' '; continue; }
        var local = (p - starts[i]) / settle;
        if (local >= 1) out += chars[i];
        else if (local > 0) out += pool[(Math.random() * pool.length) | 0];
        else out += ' ';
      }
      el.textContent = out;
      if (p < 1) requestAnimationFrame(run);
      else finish();
    }
    requestAnimationFrame(run);

    // failsafe — whatever happens, the real text is on screen by now
    setTimeout(finish, dur + 700);
  }

  (function decodeOnView() {
    var targets = $$('[data-decode]');
    if (!targets.length || RM) return;
    targets.forEach(function (el) {
      var txt = el.textContent.trim();
      if (!txt) return;
      if (!('IntersectionObserver' in window)) return;   // leave the text as authored
      // reserve the space so the heading never collapses while hidden
      el.style.visibility = 'hidden';
      var fired = false;
      function go() {
        if (fired) return;
        fired = true;
        el.style.visibility = '';
        scramble(el, txt, {});
      }
      var o = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { o.disconnect(); go(); }
      }, { threshold: 0.15 });
      o.observe(el);
      // never leave a headline invisible
      setTimeout(go, 6000);
    });
  })();

  // hover-scramble links
  (function hoverScramble() {
    if (RM) return;
    $$('[data-scramble]').forEach(function (el) {
      var orig = el.textContent, busy = false;
      el.addEventListener('pointerenter', function () {
        if (busy) return; busy = true;
        scramble(el, orig, { speed: 0.7, onDone: function () { busy = false; } });
      });
    });
  })();

  /* ==========================================================
     8. GLITCH
     ========================================================== */
  (function glitch() {
    if (RM) return;
    $$('.glitch').forEach(function (el) {
      if (!el.getAttribute('data-txt')) el.setAttribute('data-txt', el.textContent);
      function fire() {
        el.classList.add('is-glitching');
        setTimeout(function () { el.classList.remove('is-glitching'); }, 430);
      }
      el.addEventListener('pointerenter', fire);
      setInterval(function () { if (Math.random() < 0.28) fire(); }, 2600);
    });
  })();

  /* ==========================================================
     9. TILT
     ========================================================== */
  (function tilt() {
    if (RM || window.matchMedia('(pointer:coarse)').matches) return;
    $$('[data-tilt]').forEach(function (el) {
      var max = parseFloat(el.getAttribute('data-tilt')) || 6;
      el.style.transformStyle = 'preserve-3d';
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(900px) rotateX(' + (-py * max) + 'deg) rotateY(' + (px * max) + 'deg) translateY(-5px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  })();

  /* ==========================================================
     10. FILTERS + SEARCH
     ========================================================== */
  (function filters() {
    $$('[data-filter-root]').forEach(function (root) {
      var chips = $$('[data-filter]', root);
      var input = $('[data-search]', root);
      var listSel = root.getAttribute('data-filter-root');
      var list = document.querySelector(listSel);
      if (!list) return;
      var items = $$('[data-tags]', list);
      var countEl = $('[data-filter-count]', root);
      var empty = document.querySelector(listSel + '-empty');
      var active = 'all';

      function apply() {
        var q = (input && input.value || '').trim().toLowerCase();
        var shown = 0;
        items.forEach(function (it) {
          var tags = (it.getAttribute('data-tags') || '').toLowerCase();
          var text = (it.textContent || '').toLowerCase();
          var okTag = active === 'all' || tags.indexOf(active) !== -1;
          var okQ = !q || text.indexOf(q) !== -1 || tags.indexOf(q) !== -1;
          var ok = okTag && okQ;
          it.classList.toggle('hidden-item', !ok);
          if (ok) shown++;
        });
        if (countEl) countEl.innerHTML = '<b>' + shown + '</b> / ' + items.length + ' records';
        if (empty) empty.style.display = shown ? 'none' : 'block';
      }

      chips.forEach(function (c) {
        c.addEventListener('click', function () {
          chips.forEach(function (x) { x.classList.remove('is-on'); });
          c.classList.add('is-on');
          active = (c.getAttribute('data-filter') || 'all').toLowerCase();
          apply();
        });
      });
      if (input) input.addEventListener('input', apply);
      apply();
    });
  })();

  /* ==========================================================
     11. ACCORDION
     ========================================================== */
  (function accordion() {
    $$('.acc-item').forEach(function (item) {
      var btn = $('.acc-btn', item);
      var panel = $('.acc-panel', item);
      if (!btn || !panel) return;
      btn.setAttribute('aria-expanded', 'false');
      btn.addEventListener('click', function () {
        var open = item.classList.toggle('is-open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        panel.style.maxHeight = open ? panel.scrollHeight + 'px' : '0px';
      });
    });
    window.addEventListener('resize', function () {
      $$('.acc-item.is-open .acc-panel').forEach(function (p) {
        p.style.maxHeight = p.scrollHeight + 'px';
      });
    }, { passive: true });
  })();

  /* ==========================================================
     12. REDACTIONS
     ========================================================== */
  (function redact() {
    $$('.redact').forEach(function (r) {
      r.setAttribute('role', 'button');
      r.setAttribute('tabindex', '0');
      r.setAttribute('title', 'Declassify');
      function open() { r.classList.add('is-open'); }
      r.addEventListener('click', open);
      r.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
    var all = $('[data-declassify-all]');
    if (all) all.addEventListener('click', function () {
      var open = all.getAttribute('data-on') === '1';
      $$('.redact').forEach(function (r) { r.classList.toggle('is-open', !open); });
      all.setAttribute('data-on', open ? '0' : '1');
      all.textContent = open ? 'Declassify all' : 'Re-classify all';
    });
  })();

  /* ==========================================================
     13. MODAL
     ========================================================== */
  (function modal() {
    var box = $('#modal');
    if (!box) return;
    var body = $('#modal-body', box);
    var lastFocus = null;

    $$('[data-modal]').forEach(function (trigger) {
      trigger.addEventListener('click', function (e) {
        e.preventDefault();
        var srcSel = trigger.getAttribute('data-modal');
        var src = document.querySelector(srcSel);
        if (!src || !body) return;
        body.innerHTML = src.innerHTML;
        lastFocus = trigger;
        box.classList.add('is-open');
        document.body.classList.add('is-locked');
        var c = $('.modal-close', box);
        if (c) c.focus();
      });
    });
    function close() {
      box.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      if (lastFocus) lastFocus.focus();
    }
    $$('.modal-close', box).forEach(function (b) { b.addEventListener('click', close); });
    box.addEventListener('click', function (e) { if (e.target === box) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
  })();

  /* ==========================================================
     14. SIGNAL DECODER WIDGET
     ========================================================== */
  (function decoder() {
    var box = $('#decoder');
    if (!box) return;
    var wave = $('.decoder-wave', box);
    var out = $('.decoder-out', box);
    var glyphRow = $('.decoder-glyphs', box);
    var btn = $('[data-decode-btn]', box);
    if (!wave || !out) return;

    var BARS = 56;
    for (var i = 0; i < BARS; i++) wave.appendChild(document.createElement('i'));
    var bars = $$('i', wave);

    var MESSAGES = [
      'THE WOW! SIGNAL · 72 SECONDS, 1420 MHZ, 15 AUGUST 1977 · NEVER REPEATED',
      'ARECIBO MESSAGE · 1,679 BITS · TRANSMITTED TOWARD M13, 16 NOVEMBER 1974',
      'AARO FY2025 REPORT · 1,870 CASES LOGGED · 319 NEW REPORTS IN THE YEAR',
      'PROJECT BLUE BOOK · 12,618 CASES · 701 STILL CARRIED AS UNIDENTIFIED',
      'BREAKTHROUGH LISTEN · MILLIONS OF STARS SURVEYED · NO TECHNOSIGNATURE YET',
      'PURSUE · EIGHT RELEASES OF DECLASSIFIED UAP FILES SINCE MAY 2026',
      '6,473 CONFIRMED EXOPLANETS · NASA ARCHIVE, 19 NOVEMBER 2026'
    ];
    var idx = 0, live = false;

    function animateBars(dur, done) {
      var t0 = performance.now();
      (function step(now) {
        var p = (now - t0) / dur;
        bars.forEach(function (b, i) {
          var v = Math.abs(Math.sin(now / 190 + i * 0.42)) * Math.abs(Math.cos(now / 460 + i * 0.13));
          b.style.height = (6 + v * 92 * (1 - p * 0.55)) + '%';
        });
        if (p < 1) requestAnimationFrame(step);
        else { bars.forEach(function (b) { b.style.height = '4%'; }); if (done) done(); }
      })(t0);
    }

    function randomGlyphs(n) {
      var s = '';
      for (var i = 0; i < n; i++) s += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      return s;
    }

    function run() {
      if (live) return;
      live = true;
      var msg = MESSAGES[idx % MESSAGES.length];
      idx++;
      if (glyphRow) glyphRow.textContent = randomGlyphs(11);
      out.textContent = '';
      if (RM) { out.textContent = msg; live = false; return; }
      var gi = setInterval(function () { if (glyphRow) glyphRow.textContent = randomGlyphs(11); }, 90);
      animateBars(1500, function () {
        clearInterval(gi);
        scramble(out, msg, { speed: 0.5, onDone: function () { live = false; } });
      });
    }

    if (btn) btn.addEventListener('click', run);
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (en) {
        if (en[0].isIntersecting) { run(); o.disconnect(); }
      }, { threshold: 0.4 });
      o.observe(box);
    } else run();
  })();

  /* ==========================================================
     15. LIVE HUD READOUT
     ========================================================== */
  (function hud() {
    var el = $('[data-hud-clock]');
    if (!el) return;
    function pad(n) { return String(n).padStart(2, '0'); }
    function upd() {
      var d = new Date();
      el.textContent = d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) +
        ' ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + ' UTC';
    }
    upd(); setInterval(upd, 1000);
  })();

  (function freq() {
    var el = $('[data-hud-freq]');
    if (!el || RM) return;
    setInterval(function () {
      var f = (1420.405 + (Math.random() - 0.5) * 0.09).toFixed(3);
      el.textContent = f + ' MHZ';
    }, 1600);
  })();

  (function noise() {
    var el = $('[data-hud-noise]');
    if (!el || RM) return;
    setInterval(function () {
      var s = '';
      for (var i = 0; i < 8; i++) s += HEX[(Math.random() * 16) | 0];
      el.textContent = s;
    }, 320);
  })();

  /* ==========================================================
     16. SMOOTH ANCHORS
     ========================================================== */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id === '#') return;
    var t = document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    var y = t.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
  });

  /* ==========================================================
     17. TRANSMISSION (easter egg)
     ========================================================== */
  (function egg() {
    var seq = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
    var pos = 0;
    document.addEventListener('keydown', function (e) {
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (k === seq[pos]) {
        pos++;
        if (pos === seq.length) { pos = 0; contact(); }
      } else pos = (k === seq[0]) ? 1 : 0;
    });

    function contact() {
      if (window.AlienCosmos) {
        for (var i = 0; i < 5; i++) setTimeout(window.AlienCosmos.meteor, i * 220);
        window.AlienCosmos.summon();
      }
      var t = document.createElement('div');
      t.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9997;' +
        'font-family:var(--font-mono);font-size:clamp(.8rem,2.4vw,1.2rem);letter-spacing:.3em;' +
        'color:#7cff4f;text-shadow:0 0 24px rgba(124,255,79,.9);border:1px solid rgba(124,255,79,.4);' +
        'padding:1.4rem 2rem;background:rgba(2,6,4,.94);pointer-events:none;text-align:center;max-width:90vw;';
      document.body.appendChild(t);
      scramble(t, 'YOU ARE NOT ALONE IN LOOKING', { speed: 1.4 });
      setTimeout(function () {
        t.style.transition = 'opacity .8s';
        t.style.opacity = '0';
        setTimeout(function () { t.remove(); }, 850);
      }, 3400);
    }
  })();

  /* ==========================================================
     18. YEAR STAMP
     ========================================================== */
  $$('[data-year]').forEach(function (e) { e.textContent = new Date().getFullYear(); });

  // expose for page-level scripts
  window.AlienUI = { scramble: scramble, $: $, $$: $$, GLYPHS: GLYPHS, reduced: RM };
})();
