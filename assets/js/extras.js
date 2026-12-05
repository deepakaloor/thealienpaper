/* ============================================================
   THE ALIEN PAPER — EXTRAS
   Alien ask/search overlay, sightings map, guestbook, news feed,
   audio sonifications and the support links.
   Loads after alien.js and reuses its helpers where available.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------------------------------------------------
     CONFIG: edit these three values and nothing else.
     RavenPix Ko-fi page (connected to PayPal, 30 Nov 2026). Every
     "buy a coffee" link and button on the site reads from this value.
     Never point this at ko-fi.com/ravenpix or ko-fi.com/wayofahon:
     both are the separate Ahonak page.
     --------------------------------------------------------- */
  var SUPPORT_URL = 'https://ko-fi.com/ravenpixmedia';

  /* Optional: paste a form endpoint (Formspree, Basin, Getform,
     Google Apps Script, anything that accepts a POST) to make the
     guestbook shared across visitors. Left empty, the guestbook
     still works but saves only in the reader's own browser. */
  var GUESTBOOK_ENDPOINT = '';

  /* Google Analytics 4: property thealienpaper.com in the Analytics account
     "The Alien Paper" (deepakaloor@gmail.com), created 5 Dec 2026.
     Opt-in only: nothing is requested from Google until the reader
     presses Accept. Leave empty to switch analytics and the notice off. */
  var GA_ID = 'G-GV6K0ZLC8P';

  /* --------------------------------------------------------- */

  var RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* =========================================================
     ANALYTICS CONSENT
     Google Analytics loads only after the reader accepts. The choice
     is kept in localStorage as tap-consent-v1 ("granted" / "denied").
     Any element with data-consent-reset clears it and asks again.
     ========================================================= */
  var CONSENT_KEY = 'tap-consent-v1';
  var gaOn = false;
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  function loadGA() {
    if (gaOn || !GA_ID) return;
    gaOn = true;
    gtag('consent', 'update', { analytics_storage: 'granted' });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
    document.head.appendChild(s);
    gtag('js', new Date());
    gtag('config', GA_ID);
  }
  function track(name, params) { if (gaOn) gtag('event', name, params || {}); }
  function clearGA() {
    var host = location.hostname.replace(/^www\./, '');
    document.cookie.split(';').forEach(function (c) {
      var n = c.split('=')[0].trim();
      if (!/^_ga/.test(n)) return;
      ['', '; domain=' + location.hostname, '; domain=.' + host].forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
      });
    });
  }

  (function consent() {
    if (!GA_ID) return;
    window.gtag = window.gtag || gtag;
    gtag('consent', 'default', {
      ad_storage: 'denied', analytics_storage: 'denied',
      ad_user_data: 'denied', ad_personalization: 'denied'
    });
    var saved = null;
    try { saved = localStorage.getItem(CONSENT_KEY); } catch (e) {}

    function banner() {
      if ($('.consent')) return;
      var b = document.createElement('div');
      b.className = 'consent';
      b.setAttribute('role', 'region');
      b.setAttribute('aria-label', 'Cookie choice');
      b.innerHTML =
        '<p><b>One question before you read on.</b> May we count visits with Google Analytics? ' +
        'It tells us which pages people read, nothing more. Nothing is sent to Google and no ' +
        'cookies are set unless you accept. <a class="link" href="privacy.html">Privacy and cookies</a></p>' +
        '<div class="consent-act">' +
        '<button type="button" class="btn btn-sm btn-solid" data-consent="granted">Accept</button>' +
        '<button type="button" class="btn btn-sm btn-ghost" data-consent="denied">Decline</button>' +
        '</div>';
      document.body.appendChild(b);
      $$('[data-consent]', b).forEach(function (btn) {
        btn.addEventListener('click', function () {
          var v = btn.getAttribute('data-consent');
          try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {}
          if (v === 'granted') loadGA();
          b.remove();
        });
      });
    }

    if (saved === 'granted') loadGA();
    else {
      clearGA();                       /* tidy any _ga cookies left from an earlier yes */
      if (saved !== 'denied') banner();
    }

    $$('[data-consent-reset]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        try { localStorage.removeItem(CONSENT_KEY); } catch (err) {}
        /* stop gtag.js first, or it rewrites its cookies before the reload */
        window['ga-disable-' + GA_ID] = true;
        gtag('consent', 'update', { analytics_storage: 'denied' });
        clearGA();
        if (gaOn) { location.reload(); return; }
        banner();
      });
    });
  })();

  /* =========================================================
     SUPPORT LINKS
     ========================================================= */
  (function support() {
    $$('[data-support]').forEach(function (a) {
      /* Ko-fi ignores amount parameters in the URL (tested 30 Nov 2026),
         so every tier opens the same page and the reader picks the amount
         there. Keep the Ko-fi page's suggested amounts at $3 / $9 / $25
         so they match the tiers on support.html. */
      a.href = SUPPORT_URL;
      a.target = '_blank';
      a.rel = 'noopener';
      a.addEventListener('click', function () {
        track('tip_click', { tier: a.getAttribute('data-support') || 'open', page_path: location.pathname });
      });
    });
    $$('[data-support-host]').forEach(function (el) {
      try { el.textContent = new URL(SUPPORT_URL).hostname.replace('www.', ''); }
      catch (e) { el.textContent = 'ko-fi.com'; }
    });
  })();

  /* =========================================================
     ALIEN ASK / SEARCH OVERLAY
     ========================================================= */
  (function ask() {
    var open = $('#ask-open');
    if (!open) return;

    var GREETINGS = [
      'What do you want to know?',
      'Ask me about anything in the archive.',
      'I have read all of it. Where shall we start?',
      'Sightings, files, science, folklore. Your call.',
      'Type a word. I will find where it lives.'
    ];

    var pad = document.createElement('div');
    pad.className = 'ask';
    pad.setAttribute('role', 'dialog');
    pad.setAttribute('aria-modal', 'true');
    pad.setAttribute('aria-label', 'Ask the archive');
    pad.innerHTML =
      '<button class="ask-close" aria-label="Close search">' +
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '</button>' +
      '<div class="ask-box">' +
        '<div class="ask-greet">' +
          '<span class="ask-avatar">' +
            '<svg viewBox="0 0 40 44" aria-hidden="true">' +
              '<path class="ask-head" d="M20 3c8.6 0 13.6 6.2 13.6 14.6 0 9.6-6.6 22-13.6 22S6.4 27.2 6.4 17.6C6.4 9.2 11.4 3 20 3z"/>' +
              '<ellipse class="ask-eye" cx="13.6" cy="18.4" rx="4.1" ry="5.6" transform="rotate(-20 13.6 18.4)"/>' +
              '<ellipse class="ask-eye" cx="26.4" cy="18.4" rx="4.1" ry="5.6" transform="rotate(20 26.4 18.4)"/>' +
              '<path class="ask-mouth" d="M17 29.5q3 2 6 0"/>' +
            '</svg>' +
          '</span>' +
          '<p id="ask-greet" role="status"></p>' +
        '</div>' +
        '<div class="ask-field">' +
          '<input type="search" id="ask-input" autocomplete="off" spellcheck="false" ' +
            'aria-label="Search the archive" placeholder="Roswell, Drake equation, Area 51, greys...">' +
          '<kbd>ESC</kbd>' +
        '</div>' +
        '<div class="ask-hint">' +
          '<span>Try:</span>' +
          '<button class="ask-chip" type="button">Roswell</button>' +
          '<button class="ask-chip" type="button">Nimitz</button>' +
          '<button class="ask-chip" type="button">Area 51</button>' +
          '<button class="ask-chip" type="button">Wow signal</button>' +
          '<button class="ask-chip" type="button">greys</button>' +
          '<button class="ask-chip" type="button">Blue Book</button>' +
        '</div>' +
        '<div class="ask-results" id="ask-results"></div>' +
      '</div>';
    document.body.appendChild(pad);

    var input = $('#ask-input', pad);
    var out = $('#ask-results', pad);
    var greet = $('#ask-greet', pad);
    var sel = -1, hits = [];

    function typeGreeting() {
      var txt = GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
      if (RM || !window.AlienUI) { greet.textContent = txt; return; }
      var i = 0;
      greet.textContent = '';
      (function step() {
        greet.textContent = txt.slice(0, ++i);
        if (i < txt.length) setTimeout(step, 26);
      })();
    }

    // The index is a few tens of kilobytes, so it is fetched the first time
    // someone actually opens the alien rather than on every page load.
    var indexState = window.TAP_INDEX ? 'ready' : 'idle';
    function loadIndex(then) {
      if (indexState === 'ready') return then();
      if (indexState === 'loading') return;
      indexState = 'loading';
      var s = document.createElement('script');
      s.src = 'assets/js/search-index.js';
      s.onload = function () { indexState = 'ready'; then(); };
      s.onerror = function () {
        indexState = 'failed';
        out.innerHTML = '<div class="news-status">The index could not load. ' +
          'The <a class="link" href="glossary.html">glossary</a> and the ' +
          '<a class="link" href="index.html">front page</a> still work.</div>';
      };
      document.head.appendChild(s);
    }

    function show() {
      pad.classList.add('is-open');
      document.body.classList.add('is-locked');
      typeGreeting();
      out.innerHTML = '<div class="news-status"><span class="pip"></span>Waking up...</div>';
      loadIndex(function () { render(input.value); });
      setTimeout(function () { input.focus(); }, 120);
    }
    function hide() {
      pad.classList.remove('is-open');
      document.body.classList.remove('is-locked');
      open.focus();
    }

    open.addEventListener('click', show);
    $('.ask-close', pad).addEventListener('click', hide);
    pad.addEventListener('click', function (e) { if (e.target === pad) hide(); });

    $$('.ask-chip', pad).forEach(function (c) {
      c.addEventListener('click', function () {
        input.value = c.textContent;
        loadIndex(function () { render(input.value); });
        input.focus();
      });
    });

    document.addEventListener('keydown', function (e) {
      if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) &&
          !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) {
        e.preventDefault(); show(); return;
      }
      if (!pad.classList.contains('is-open')) return;
      if (e.key === 'Escape') { hide(); return; }
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        var rows = $$('.ask-hit', out);
        if (!rows.length) return;
        sel += (e.key === 'ArrowDown' ? 1 : -1);
        if (sel < 0) sel = rows.length - 1;
        if (sel >= rows.length) sel = 0;
        rows.forEach(function (r, i) { r.classList.toggle('is-sel', i === sel); });
        rows[sel].scrollIntoView({ block: 'nearest' });
      }
      if (e.key === 'Enter' && sel > -1) {
        var row = $$('.ask-hit', out)[sel];
        if (row) row.click();
      }
    });

    function score(rec, terms) {
      var t = (rec.t || '').toLowerCase();
      var k = (rec.k || '').toLowerCase();
      var b = (rec.b || '').toLowerCase();
      var s = 0;
      terms.forEach(function (q) {
        if (!q) return;
        if (t === q) s += 60;
        if (t.indexOf(q) === 0) s += 26;
        if (t.indexOf(q) > -1) s += 16;
        if (k.indexOf(q) > -1) s += 10;
        if (b.indexOf(q) > -1) s += 4;
      });
      return s;
    }

    function mark(text, terms) {
      var safe = esc(text);
      terms.forEach(function (q) {
        if (q.length < 2) return;
        safe = safe.replace(new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
      });
      return safe;
    }

    function render(q) {
      var idx = window.TAP_INDEX || [];
      sel = -1;
      q = (q || '').trim().toLowerCase();

      if (!q) {
        hits = idx.filter(function (r) { return r.f; }).slice(0, 8);
        out.innerHTML = hits.map(function (r) {
          return '<a class="ask-hit" href="' + r.u + '"><b>' + esc(r.t) + '</b>' +
                 '<span>' + esc(r.b) + '</span><i>' + esc(r.s) + '</i></a>';
        }).join('');
        return;
      }

      var terms = q.split(/\s+/);
      hits = idx.map(function (r) { return { r: r, s: score(r, terms) }; })
                .filter(function (x) { return x.s > 0; })
                .sort(function (a, b) { return b.s - a.s; })
                .slice(0, 14)
                .map(function (x) { return x.r; });

      if (!hits.length) {
        out.innerHTML = '<div class="news-status">Nothing under that word yet. ' +
          'Try a broader one, or browse the <a class="link" href="glossary.html">glossary</a>.</div>';
        return;
      }
      out.innerHTML = hits.map(function (r) {
        return '<a class="ask-hit" href="' + r.u + '"><b>' + mark(r.t, terms) + '</b>' +
               '<span>' + mark(r.b, terms) + '</span><i>' + esc(r.s) + '</i></a>';
      }).join('');
    }

    var deb;
    input.addEventListener('input', function () {
      clearTimeout(deb);
      deb = setTimeout(function () { loadIndex(function () { render(input.value); }); }, 90);
    });
  })();

  /* =========================================================
     SIGHTINGS MAP
     ========================================================= */
  (function map() {
    var svg = $('#sky-map');
    if (!svg || !window.TAP_CASES) return;

    var info = $('#map-info');
    var layer = $('#map-pins', svg);
    var cases = window.TAP_CASES;

    var COLOURS = {
      unresolved: '#ffb347',
      explained: '#5d7189',
      official: '#35e8ff',
      hoax: '#ff3b5c'
    };

    // equirectangular: lon -180..180 -> 0..2000, lat 90..-90 -> 0..1000
    function px(lon, lat) { return [(lon + 180) * (2000 / 360), (90 - lat) * (1000 / 180)]; }

    var frag = '';
    cases.forEach(function (c, i) {
      var p = px(c.lon, c.lat);
      var col = COLOURS[c.k] || COLOURS.unresolved;
      frag += '<g class="map-pin" data-i="' + i + '" tabindex="0" role="button" ' +
              'aria-label="' + esc(c.n + ', ' + c.p + ', ' + c.y) + '">' +
                '<circle class="halo" cx="' + p[0] + '" cy="' + p[1] + '" r="6" stroke="' + col + '"/>' +
                '<circle class="dot" cx="' + p[0] + '" cy="' + p[1] + '" r="2.6" fill="' + col + '"/>' +
                '<circle class="hit" cx="' + p[0] + '" cy="' + p[1] + '" r="16"/>' +
              '</g>';
    });
    layer.innerHTML = frag;

    function pick(i) {
      var c = cases[i];
      if (!c || !info) return;
      $$('.map-pin', svg).forEach(function (g) {
        g.classList.toggle('is-sel', +g.getAttribute('data-i') === i);
      });
      info.innerHTML =
        '<h3>' + esc(c.n) + '</h3>' +
        '<div class="case-loc"><span class="pip is-amber"></span>' + esc(c.p) + ' &middot; ' + esc(c.y) + '</div>' +
        '<p>' + esc(c.d) + '</p>' +
        (c.h ? '<p style="margin-top:.8rem"><a class="link" href="' + c.h + '">Read the full case file</a></p>' : '');
    }

    $$('.map-pin', svg).forEach(function (g) {
      var i = +g.getAttribute('data-i');
      g.addEventListener('click', function () { pick(i); });
      g.addEventListener('mouseenter', function () { pick(i); });
      g.addEventListener('focus', function () { pick(i); });
      g.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(i); }
      });
    });

    var count = $('#map-count');
    if (count) count.textContent = cases.length;
  })();

  /* =========================================================
     GUESTBOOK
     ========================================================= */
  (function guestbook() {
    var form = $('#gb-form');
    if (!form) return;

    var list = $('#gb-list');
    var status = $('#gb-status');
    var KEY = 'tap-guestbook-v1';

    function load() {
      try { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
      catch (e) { return []; }
    }
    function save(all) {
      try { localStorage.setItem(KEY, JSON.stringify(all.slice(0, 60))); } catch (e) {}
    }
    function when(ts) {
      var d = new Date(ts);
      return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) +
             ' at ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
    }
    function paint() {
      var mine = load();
      if (!mine.length) return;
      var html = mine.map(function (e) {
        return '<article class="gb-entry">' +
          '<header><b>' + esc(e.name) + '</b>' +
          '<time datetime="' + new Date(e.ts).toISOString() + '">' + when(e.ts) + '</time>' +
          '<span class="gb-local">Saved on this device</span></header>' +
          '<p>' + esc(e.msg) + '</p></article>';
      }).join('');
      var holder = $('#gb-mine');
      if (holder) holder.innerHTML = html;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = $('#gb-name').value.trim() || 'Anonymous';
      var msg = $('#gb-msg').value.trim();
      if (msg.length < 4) {
        status.textContent = 'Write a little more than that.';
        return;
      }
      if (msg.length > 1200) {
        status.textContent = 'That is over the 1200 character limit.';
        return;
      }

      var entry = { name: name.slice(0, 48), msg: msg, ts: Date.now() };

      if (GUESTBOOK_ENDPOINT) {
        status.textContent = 'Sending...';
        fetch(GUESTBOOK_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify(entry)
        }).then(function (r) {
          status.textContent = r.ok
            ? 'Thank you. Your note is queued for the public book.'
            : 'That did not send. It is saved on this device instead.';
        }).catch(function () {
          status.textContent = 'No connection. It is saved on this device instead.';
        });
      } else {
        status.textContent = 'Saved. Until a form endpoint is connected, notes stay in your browser only.';
      }

      var all = load();
      all.unshift(entry);
      save(all);
      paint();
      form.reset();
      $('#gb-name').value = name;
    });

    paint();
  })();

  /* =========================================================
     NEWS FEED
     Pulls a live Google News RSS through a public JSON bridge.
     If anything fails, the curated list already in the HTML stays.
     ========================================================= */
  (function news() {
    var wrap = $('#news-live');
    if (!wrap) return;
    var status = $('#news-status');

    var FEED = 'https://news.google.com/rss/search?q=' +
      encodeURIComponent('(UAP OR UFO OR "unidentified anomalous phenomena") when:30d') +
      '&hl=en-US&gl=US&ceid=US:en';
    var BRIDGE = 'https://api.rss2json.com/v1/api.json?rss_url=' + encodeURIComponent(FEED);

    function fail(msg) {
      if (status) {
        status.innerHTML = '<span class="pip is-amber"></span>' + esc(msg) +
          ' The curated stories below are still current.';
      }
    }

    var killed = setTimeout(function () { fail('The live feed did not answer in time.'); }, 9000);

    fetch(BRIDGE, { mode: 'cors' })
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (d) {
        clearTimeout(killed);
        var items = (d && d.items) || [];
        if (!items.length) return fail('The live feed came back empty.');

        wrap.innerHTML = items.slice(0, 14).map(function (it) {
          var src = (it.title.split(' - ').pop() || '').trim();
          var title = it.title.replace(/ - [^-]*$/, '');
          var date = it.pubDate ? new Date(it.pubDate.replace(' ', 'T')) : null;
          var body = (it.description || '').replace(/<[^>]*>/g, '').slice(0, 190);
          return '<a class="news-item" href="' + esc(it.link) + '" target="_blank" rel="noopener">' +
            '<h3>' + esc(title) + '</h3>' +
            (body ? '<p>' + esc(body) + '</p>' : '') +
            '<div class="news-meta"><b>' + esc(src || 'Source') + '</b>' +
            (date && !isNaN(date) ? '<span>' + date.toLocaleDateString(undefined,
              { year: 'numeric', month: 'short', day: 'numeric' }) + '</span>' : '') +
            '<span>Opens the publisher</span></div></a>';
        }).join('');

        if (status) {
          status.innerHTML = '<span class="pip"></span>Live feed, ' + items.length +
            ' stories from the last 30 days, refreshed when you loaded this page.';
        }
        var curated = $('#news-curated-note');
        if (curated) curated.style.display = '';
      })
      .catch(function () { clearTimeout(killed); fail('The live feed could not be reached.'); });
  })();

  /* =========================================================
     SONIFICATIONS
     Not recordings. These render documented numeric sequences
     as sound, which is a legitimate way to hear a data series.
     ========================================================= */
  (function audio() {
    var players = $$('[data-sonify]');
    if (!players.length) return;

    var ctx = null;
    function context() {
      if (!ctx) {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    // Wow! signal, Big Ear channel 2, 10 second samples, 15 Aug 1977.
    // 6EQUJ5 is intensity above background in a base-36 style scale.
    var SEQ = {
      wow: [1, 1, 2, 3, 6, 14, 26, 30, 19, 5, 1, 1],
      quiet: [1, 2, 1, 1, 2, 1, 1, 1, 2, 1, 1, 1]
    };

    players.forEach(function (el) {
      var key = el.getAttribute('data-sonify');
      var seq = SEQ[key] || SEQ.quiet;
      var wave = $('.wave', el.parentNode) || $('.wave', el.closest('.media-card') || document);
      var bars = [];
      if (wave && !wave.children.length) {
        seq.forEach(function () { wave.appendChild(document.createElement('i')); });
      }
      if (wave) bars = $$('i', wave);

      var playing = false;
      el.addEventListener('click', function () {
        var ac = context();
        if (!ac) { el.nextElementSibling && (el.nextElementSibling.textContent = 'Audio is not available in this browser.'); return; }
        if (playing) return;
        playing = true;
        if (wave) wave.classList.add('is-playing');

        var t0 = ac.currentTime + 0.05;
        var step = 0.24;
        seq.forEach(function (v, i) {
          var osc = ac.createOscillator();
          var gain = ac.createGain();
          osc.type = 'sine';
          // map intensity to pitch around the 1420 MHz line, scaled to hearing
          osc.frequency.setValueAtTime(220 + v * 34, t0 + i * step);
          var vol = 0.02 + (v / 30) * 0.16;
          gain.gain.setValueAtTime(0.0001, t0 + i * step);
          gain.gain.exponentialRampToValueAtTime(vol, t0 + i * step + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.0001, t0 + i * step + step * 0.92);
          osc.connect(gain).connect(ac.destination);
          osc.start(t0 + i * step);
          osc.stop(t0 + i * step + step);

          if (bars.length) {
            setTimeout(function () {
              bars.forEach(function (b, j) {
                b.style.height = (j === i ? Math.max(8, (v / 30) * 100) : 8) + '%';
              });
            }, (t0 - ac.currentTime + i * step) * 1000);
          }
        });

        setTimeout(function () {
          playing = false;
          if (wave) wave.classList.remove('is-playing');
          bars.forEach(function (b, j) { b.style.height = Math.max(8, (seq[j] / 30) * 100) + '%'; });
        }, seq.length * step * 1000 + 300);
      });

      // resting shape
      bars.forEach(function (b, j) { b.style.height = Math.max(8, (seq[j] / 30) * 100) + '%'; });
    });
  })();

  /* =========================================================
     COPY BUTTONS
     ========================================================= */
  (function copy() {
    $$('[data-copy]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var target = $(btn.getAttribute('data-copy'));
        if (!target) return;
        var text = target.textContent;
        var done = function () {
          var old = btn.textContent;
          btn.textContent = 'Copied';
          btn.classList.add('copied');
          setTimeout(function () { btn.textContent = old; btn.classList.remove('copied'); }, 1800);
        };
        if (navigator.clipboard) navigator.clipboard.writeText(text).then(done, done);
        else {
          var ta = document.createElement('textarea');
          ta.value = text; document.body.appendChild(ta); ta.select();
          try { document.execCommand('copy'); } catch (e) {}
          ta.remove(); done();
        }
      });
    });
  })();

  window.TAP = { support: SUPPORT_URL };
})();
