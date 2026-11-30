/* ============================================================
   THE ALIEN PAPER — INTERACTIVE TOOLS
   1. Sighting identifier    2. Drake equation sandbox
   3. Report builder         4. Evidence ladder scorer
   ============================================================ */
(function () {
  'use strict';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var esc = function (s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* =========================================================
     1. SIGHTING IDENTIFIER
     A weighted scorer, not a decision tree, so partial answers
     still produce something sensible. Weights are drawn from
     what investigation bodies actually report as causes.
     ========================================================= */
  (function identifier() {
    var host = $('#identify');
    if (!host) return;

    var CAUSES = {
      starlink:  { n: 'A Starlink satellite train',
                   w: 'Check the launch and pass times at findstarlink.com for your location and date. Trains are visible for a few weeks after each launch, then the satellites spread out.',
                   d: 'A line of evenly spaced lights moving silently in formation on the same track. Since 2019 this has become one of the single most reported causes worldwide.' },
      satellite: { n: 'A single satellite or the Space Station',
                   w: 'Pass predictions are accurate to the second. Enter your location at heavens-above.com and check what crossed at that time.',
                   d: 'A steady point of light crossing the sky in a straight line over several minutes, no flashing, no sound. The Space Station is brighter than any star.' },
      aircraft:  { n: 'An aircraft',
                   w: 'Historical flight tracks are searchable on ADS-B Exchange and FlightRadar24 by time and area. Aircraft on approach point their landing lights at you and appear to hover.',
                   d: 'Regular flashing red and green navigation lights, or a single very bright white light that seems motionless because it is heading straight towards you.' },
      drone:     { n: 'A drone or drone display',
                   w: 'Look for local event listings. Consumer drones are audible within about 150 metres and their lights follow the same red and green convention as aircraft.',
                   d: 'Low altitude, able to stop dead, reverse and hover, often with bright non-standard lighting. Now a very common source of night-time reports.' },
      planet:    { n: 'A bright planet or star',
                   w: 'Any planetarium app set to your date, time and direction will settle this in seconds. Venus is the usual answer, Jupiter and Sirius the next most common.',
                   d: 'Very bright, low in the sky, apparently following you as you drive, seeming to wobble or change colour. That motion and colour are produced by your own eye and by the atmosphere, not by the object.' },
      meteor:    { n: 'A meteor or a re-entering object',
                   w: 'Check the American Meteor Society fireball log and the meteor shower calendar for that date. Re-entries are catalogued at aerospace.org.',
                   d: 'One or two seconds, sometimes fragmenting into pieces travelling together. Re-entering debris burns slower and can last most of a minute.' },
      lantern:   { n: 'Sky lanterns',
                   w: 'Ask whether there was a wedding, festival or celebration nearby. Lanterns drift with the wind, so they all travel the same way and go out one by one.',
                   d: 'Groups of orange or amber lights drifting silently, rising, then fading out one at a time rather than moving away.' },
      balloon:   { n: 'A balloon',
                   w: 'Weather balloons are launched twice daily from fixed sites and rise to about 30 km. High altitude balloons catch sunlight long after sunset on the ground.',
                   d: 'Slow drift with the wind, no sound, shape that changes as it turns. Accounts for a large share of high altitude daytime reports.' },
      rocket:    { n: 'A rocket launch or fuel dump',
                   w: 'Launch schedules are public. A plume in near-vacuum expands into a huge spiral or jellyfish shape that looks nothing like a rocket.',
                   d: 'An expanding luminous cloud, spiral or cone, usually within an hour of sunrise or sunset when the upper atmosphere is still lit.' },
      optics:    { n: 'An optical or camera artefact',
                   w: 'Look at the original file, not a re-shared copy. Move the camera: a real object stays put in the scene, a flare moves with the lens.',
                   d: 'Only visible in the photo or video, often mirrored across the frame from a bright light source, or a rolling-shutter smear on a fast pass.' },
      atmos:     { n: 'An atmospheric optical effect',
                   w: 'Check the weather record for that hour. Sun dogs, light pillars and inversions all leave a trace in the observations.',
                   d: 'Sun dogs, light pillars, lenticular clouds and mirages caused by temperature inversions. These also produce false radar returns.' },
      bird:      { n: 'Birds or insects',
                   w: 'Look for wing beat in any footage, frame by frame. Birds lit from below by city light can appear to glow.',
                   d: 'Erratic, fast direction changes, especially near lit areas at night. A recurring cause in infrared footage.' },
      unresolved:{ n: 'Genuinely hard to place',
                   w: 'This is worth reporting properly. Use the report builder below, then send it to AARO if you are in the United States, or to your national body. Include everything, including what you are unsure about.',
                   d: 'Nothing prosaic fits well. That does not make it extraordinary, but it does make it worth recording carefully before the memory reorganises.' }
    };

    var QS = [
      { q: 'How long did you watch it?',
        a: [
          { t: 'A second or two', s: { meteor: 9, optics: 3, bird: 2 } },
          { t: 'Under half a minute', s: { meteor: 4, aircraft: 2, bird: 3, drone: 2, optics: 2 } },
          { t: 'Half a minute to five minutes', s: { satellite: 6, starlink: 6, aircraft: 4, drone: 4, lantern: 4, rocket: 4 } },
          { t: 'Five to twenty minutes', s: { aircraft: 4, drone: 4, balloon: 5, planet: 4, lantern: 3, unresolved: 2 } },
          { t: 'Longer than twenty minutes', s: { planet: 9, balloon: 4, atmos: 3 } }
        ] },
      { q: 'How did it move?',
        a: [
          { t: 'Straight and steady, one direction', s: { satellite: 7, starlink: 6, aircraft: 5, balloon: 2 } },
          { t: 'Drifted slowly with the wind', s: { balloon: 7, lantern: 6 } },
          { t: 'Hovered, then left quickly', s: { drone: 6, aircraft: 4, unresolved: 3 } },
          { t: 'Erratic, darting, changed direction sharply', s: { bird: 6, drone: 5, optics: 3, unresolved: 3 } },
          { t: 'Did not move at all', s: { planet: 8, atmos: 4 } },
          { t: 'Seemed to follow me', s: { planet: 9, aircraft: 2 } }
        ] },
      { q: 'What did it actually look like?',
        a: [
          { t: 'A single point of light', s: { satellite: 6, planet: 6, aircraft: 3 } },
          { t: 'A line or string of lights', s: { starlink: 12, lantern: 3, aircraft: 2 } },
          { t: 'A cluster of separate lights', s: { lantern: 7, drone: 6, aircraft: 3 } },
          { t: 'A glowing orb or ball', s: { lantern: 5, planet: 4, atmos: 3, unresolved: 3 } },
          { t: 'A solid shape: disc, triangle, cigar', s: { aircraft: 4, drone: 3, balloon: 3, unresolved: 5 } },
          { t: 'A streak or trail', s: { meteor: 10, rocket: 5 } },
          { t: 'An expanding cloud or spiral', s: { rocket: 12 } },
          { t: 'A dark object with no lights', s: { balloon: 6, bird: 4, unresolved: 3 } }
        ] },
      { q: 'What time was it?',
        a: [
          { t: 'Full daylight', s: { balloon: 6, aircraft: 4, bird: 4, optics: 3 } },
          { t: 'Within about 90 minutes of sunset or sunrise', s: { rocket: 6, satellite: 5, starlink: 5, balloon: 4, planet: 4, atmos: 3 } },
          { t: 'Full darkness', s: { planet: 4, aircraft: 4, lantern: 4, drone: 4, meteor: 3, satellite: 3 } }
        ] },
      { q: 'Any sound?',
        a: [
          { t: 'Completely silent', s: { satellite: 6, starlink: 5, lantern: 5, balloon: 4, planet: 4, meteor: 3, unresolved: 3 } },
          { t: 'A hum or buzz', s: { drone: 9 } },
          { t: 'Engine or jet noise', s: { aircraft: 10 } },
          { t: 'I honestly cannot remember', s: {} }
        ] },
      { q: 'What colour was it?',
        a: [
          { t: 'White or bluish white', s: { satellite: 5, starlink: 5, planet: 4, meteor: 3, aircraft: 3 } },
          { t: 'Orange or amber', s: { lantern: 10, meteor: 2 } },
          { t: 'Red and green flashing', s: { aircraft: 10, drone: 4 } },
          { t: 'Changed colour constantly', s: { planet: 8, atmos: 3 } },
          { t: 'Metallic, reflective, no light of its own', s: { balloon: 8, bird: 2, unresolved: 3 } }
        ] },
      { q: 'Where was it in the sky?',
        a: [
          { t: 'Low, near the horizon', s: { planet: 7, atmos: 5, aircraft: 3 } },
          { t: 'Halfway up', s: { satellite: 3, aircraft: 3, drone: 3, balloon: 3 } },
          { t: 'Almost overhead', s: { satellite: 5, starlink: 4, meteor: 3, balloon: 3 } }
        ] },
      { q: 'Did anyone else see it, or is there a recording?',
        a: [
          { t: 'Several people, independently', s: { unresolved: 4, starlink: 3, rocket: 3, lantern: 2 } },
          { t: 'Just me', s: { planet: 3, optics: 2, bird: 2 } },
          { t: 'It is only in a photo or video', s: { optics: 11, bird: 3 } },
          { t: 'People saw it and it was recorded', s: { unresolved: 3, starlink: 3, rocket: 3 } }
        ] }
    ];

    var step = 0, answers = [];

    function render() {
      if (step >= QS.length) return result();
      var q = QS[step];
      host.innerHTML =
        '<span class="tool-step">Question ' + (step + 1) + ' of ' + QS.length + '</span>' +
        '<div class="tool-q">' + esc(q.q) + '</div>' +
        '<div class="opts">' + q.a.map(function (o, i) {
          return '<button class="opt" type="button" data-i="' + i + '"><u>' +
                 String.fromCharCode(65 + i) + '</u><span>' + esc(o.t) + '</span></button>';
        }).join('') + '</div>' +
        '<div class="tool-nav">' +
          (step ? '<button class="btn btn-sm btn-ghost" id="id-back" type="button">Back</button>' : '') +
          '<button class="btn btn-sm btn-ghost" id="id-skip" type="button">Not sure, skip</button>' +
          '<div class="tool-prog"><i style="width:' + (step / QS.length * 100) + '%"></i></div>' +
        '</div>';

      $$('.opt', host).forEach(function (b) {
        b.addEventListener('click', function () {
          answers[step] = QS[step].a[+b.getAttribute('data-i')].s;
          step++; render();
        });
      });
      var back = $('#id-back', host);
      if (back) back.addEventListener('click', function () { step--; render(); });
      $('#id-skip', host).addEventListener('click', function () { answers[step] = {}; step++; render(); });
    }

    function result() {
      var tally = {};
      Object.keys(CAUSES).forEach(function (k) { tally[k] = 0; });
      answers.forEach(function (s) {
        Object.keys(s || {}).forEach(function (k) { tally[k] += s[k]; });
      });
      tally.unresolved += 3; // never let the residual fall to zero

      var ranked = Object.keys(tally).map(function (k) { return { k: k, v: tally[k] }; })
        .sort(function (a, b) { return b.v - a.v; });
      var total = ranked.reduce(function (s, r) { return s + r.v; }, 0) || 1;
      var top = ranked.slice(0, 3).filter(function (r) { return r.v > 0; });

      host.innerHTML =
        '<span class="tool-step">Result</span>' +
        '<div class="tool-q">The best fits for what you described</div>' +
        '<div class="verdict">' + top.map(function (r, i) {
          var c = CAUSES[r.k];
          var pct = Math.round(r.v / total * 100);
          return '<div class="verdict-row is-' + (i + 1) + '">' +
            '<div><h4>' + esc(c.n) + '</h4></div>' +
            '<div class="verdict-score">' + pct + '%</div>' +
            '<p>' + esc(c.d) + ' <b style="color:var(--plasma)">Next step:</b> ' + esc(c.w) + '</p>' +
          '</div>';
        }).join('') + '</div>' +
        '<div class="note" style="margin-top:1.3rem">This is a weighting of how often each cause ' +
        'explains reports with your combination of features. It is a starting point for checking, ' +
        'not a verdict. Plenty of well documented cases have survived exactly this kind of screening ' +
        'and are still open. If nothing here fits, write it up properly with the ' +
        '<a class="link" href="#report">report builder</a> and send it in.</div>' +
        '<div class="tool-nav"><button class="btn btn-sm" id="id-again" type="button">Start again</button>' +
        '<div class="tool-prog"><i style="width:100%"></i></div></div>';

      $('#id-again', host).addEventListener('click', function () { step = 0; answers = []; render(); });
    }

    render();
  })();

  /* =========================================================
     2. DRAKE EQUATION SANDBOX
     ========================================================= */
  (function drake() {
    var host = $('#drake');
    if (!host) return;

    var TERMS = [
      { id: 'R', sym: 'R*', name: 'New stars each year', min: 0.5, max: 10, val: 1.6, step: 0.1, log: false,
        note: 'Star formation rate in the Milky Way. Measured. Roughly 1.5 to 3 per year.', fmt: function (v) { return v.toFixed(1) + ' / yr'; } },
      { id: 'fp', sym: 'fp', name: 'Fraction with planets', min: 0.05, max: 1, val: 1, step: 0.01, log: false,
        note: 'Measured, and the answer turned out to be essentially all of them.', fmt: function (v) { return (v * 100).toFixed(0) + '%'; } },
      { id: 'ne', sym: 'ne', name: 'Habitable planets per star', min: 0.01, max: 5, val: 0.4, step: 0.01, log: false,
        note: 'Rocky worlds in the habitable zone. Kepler puts this near 0.1 to 0.6 for sun-like stars.', fmt: function (v) { return v.toFixed(2); } },
      { id: 'fl', sym: 'fl', name: 'Fraction where life starts', min: -9, max: 0, val: -0.3, step: 0.1, log: true,
        note: 'Unknown. We have exactly one example and cannot tell whether it was easy or a fluke.', fmt: pct },
      { id: 'fi', sym: 'fi', name: 'Fraction that get intelligent', min: -9, max: 0, val: -2, step: 0.1, log: true,
        note: 'Unknown. On Earth it took about 4 billion years and happened once.', fmt: pct },
      { id: 'fc', sym: 'fc', name: 'Fraction that become detectable', min: -6, max: 0, val: -0.7, step: 0.1, log: true,
        note: 'Unknown. Requires both the ability and the choice to broadcast or leave a signature.', fmt: pct },
      { id: 'L', sym: 'L', name: 'Years they stay detectable', min: 1, max: 9, val: 4, step: 0.1, log: true,
        note: 'Unknown, and it dominates the answer. Ours has been about 100 years so far.', fmt: function (v) { return yrs(Math.pow(10, v)); } }
    ];

    var PRESETS = {
      drake61: { label: "Drake's 1961 meeting", R: 1, fp: 0.5, ne: 2, fl: 0, fi: 0, fc: -0.7, L: 4 },
      sagan:   { label: 'Optimistic', R: 3, fp: 1, ne: 1, fl: -0.15, fi: -0.5, fc: -0.3, L: 6 },
      rare:    { label: 'Rare Earth', R: 1.6, fp: 1, ne: 0.15, fl: -3, fi: -6, fc: -1, L: 3 },
      today:   { label: 'Measured where we can', R: 1.6, fp: 1, ne: 0.4, fl: -0.3, fi: -2, fc: -0.7, L: 4 },
      alone:   { label: 'We are the first', R: 1.6, fp: 1, ne: 0.4, fl: -5, fi: -4, fc: -1, L: 3 }
    };

    function pct(v) {
      var x = Math.pow(10, v);
      if (x >= 0.01) return (x * 100).toFixed(x >= 0.1 ? 0 : 1) + '%';
      return '1 in ' + fmtBig(1 / x);
    }
    function yrs(x) { return fmtBig(x) + ' yr'; }
    function fmtBig(x) {
      if (x >= 1e9) return (x / 1e9).toFixed(x >= 1e10 ? 0 : 1) + ' billion';
      if (x >= 1e6) return (x / 1e6).toFixed(x >= 1e7 ? 0 : 1) + ' million';
      if (x >= 1e3) return Math.round(x).toLocaleString('en-US');
      if (x >= 10) return Math.round(x).toString();
      if (x >= 1) return x.toFixed(1);
      return x.toPrecision(2);
    }

    host.innerHTML =
      '<div class="filters" style="margin-bottom:1.6rem">' +
        Object.keys(PRESETS).map(function (k, i) {
          return '<button class="chip' + (k === 'today' ? ' is-on' : '') + '" type="button" data-preset="' + k + '">' +
                 esc(PRESETS[k].label) + '</button>';
        }).join('') +
      '</div>' +
      TERMS.map(function (t) {
        return '<div class="slider-row">' +
          '<div class="slider-top">' +
            '<label for="dk-' + t.id + '"><em>' + t.sym + '</em>' + esc(t.name) + '</label>' +
            '<span class="slider-val" id="dv-' + t.id + '"></span>' +
          '</div>' +
          '<input type="range" id="dk-' + t.id + '" min="' + t.min + '" max="' + t.max +
            '" step="' + t.step + '" value="' + t.val + '">' +
          '<p>' + esc(t.note) + '</p>' +
        '</div>';
      }).join('') +
      '<div class="drake-out">' +
        '<div class="drake-n" id="dk-n">0</div>' +
        '<div class="drake-lab">Detectable civilisations in the galaxy right now</div>' +
        '<p class="drake-say" id="dk-say"></p>' +
      '</div>';

    function val(t) {
      var v = parseFloat($('#dk-' + t.id).value);
      return t.log ? Math.pow(10, v) : v;
    }

    function update() {
      var n = 1;
      TERMS.forEach(function (t) {
        var raw = parseFloat($('#dk-' + t.id).value);
        $('#dv-' + t.id).textContent = t.fmt(raw);
        n *= val(t);
      });

      var el = $('#dk-n'), say = $('#dk-say');
      el.textContent = n >= 1 ? fmtBig(n) : (n >= 0.001 ? n.toFixed(3) : n.toExponential(1));

      var msg;
      if (n < 0.5) msg = 'On these numbers we are effectively alone in the galaxy, and the silence needs no further explanation.';
      else if (n < 5) msg = 'A handful of civilisations spread across a hundred thousand light years. Even if they exist, finding each other would be very hard.';
      else if (n < 500) msg = 'Enough neighbours to be interesting, few enough that the nearest is probably thousands of light years away.';
      else if (n < 100000) msg = 'A busy galaxy. At this density the absence of any detection so far starts to need a reason of its own.';
      else msg = 'This is the crowded end of the range. It is also where the Fermi question bites hardest: if there are this many, where is everyone?';
      say.textContent = msg;
    }

    TERMS.forEach(function (t) { $('#dk-' + t.id).addEventListener('input', function () {
      $$('[data-preset]', host).forEach(function (c) { c.classList.remove('is-on'); });
      update();
    }); });

    $$('[data-preset]', host).forEach(function (btn) {
      btn.addEventListener('click', function () {
        var p = PRESETS[btn.getAttribute('data-preset')];
        $$('[data-preset]', host).forEach(function (c) { c.classList.remove('is-on'); });
        btn.classList.add('is-on');
        TERMS.forEach(function (t) { $('#dk-' + t.id).value = p[t.id]; });
        update();
      });
    });

    update();
  })();

  /* =========================================================
     3. REPORT BUILDER
     ========================================================= */
  (function report() {
    var form = $('#report-form');
    if (!form) return;
    var out = $('#report-out');

    function v(id) { var e = $('#' + id); return e ? e.value.trim() : ''; }

    function build() {
      var lines = [];
      var push = function (k, val, fallback) {
        lines.push(k.padEnd(22, ' ') + (val || fallback || 'not recorded'));
      };

      lines.push('UAP SIGHTING REPORT');
      lines.push('Prepared with thealienpaper.com/tools');
      lines.push('');
      lines.push('OBSERVER AND POSITION');
      push('Name', v('r-name'), 'withheld');
      push('Contact', v('r-contact'), 'withheld');
      push('Location', v('r-place'));
      push('Coordinates', v('r-coords'));
      push('Altitude / elevation', v('r-alt'));
      lines.push('');
      lines.push('TIME');
      push('Date', v('r-date'));
      push('Start time', v('r-time'));
      push('Duration', v('r-dur'));
      push('Time zone', v('r-tz'));
      lines.push('');
      lines.push('GEOMETRY');
      push('Bearing', v('r-bear') ? v('r-bear') + ' degrees from true north' : '');
      push('Elevation angle', v('r-elev') ? v('r-elev') + ' degrees above horizon' : '');
      push('Angular size', v('r-size'));
      push('Direction of travel', v('r-travel'));
      lines.push('');
      lines.push('THE OBJECT');
      push('Number of objects', v('r-count'));
      push('Shape', v('r-shape'));
      push('Colour', v('r-colour'));
      push('Sound', v('r-sound'));
      push('Lights or markings', v('r-lights'));
      lines.push('');
      lines.push('CONDITIONS');
      push('Weather', v('r-weather'));
      push('Cloud cover', v('r-cloud'));
      push('Other witnesses', v('r-wit'));
      push('Recording made', v('r-media'));
      lines.push('');
      lines.push('WHAT HAPPENED');
      lines.push((v('r-story') || 'not recorded'));
      lines.push('');
      lines.push('ALREADY RULED OUT BY THE OBSERVER');
      lines.push((v('r-ruled') || 'nothing checked yet'));
      lines.push('');
      lines.push('UNCERTAINTY');
      lines.push((v('r-unsure') || 'not stated'));
      lines.push('');
      lines.push('---');
      lines.push('Written ' + new Date().toISOString().slice(0, 16).replace('T', ' ') + ' UTC.');
      lines.push('Estimates above are the observer\'s own unless marked measured.');

      out.textContent = lines.join('\n');
    }

    form.addEventListener('input', build);
    form.addEventListener('submit', function (e) { e.preventDefault(); build(); });
    build();
  })();

  /* =========================================================
     4. EVIDENCE LADDER SCORER
     ========================================================= */
  (function ladder() {
    var host = $('#ladder');
    if (!host) return;

    var ITEMS = [
      { t: 'Calibrated instrument data exists and has been released in full', r: 1, w: 100 },
      { t: 'Physical material was collected and independently analysed', r: 1, w: 95 },
      { t: 'Radar or other sensor return, plus a simultaneous visual', r: 2, w: 70 },
      { t: 'Written up at the time by someone present, before the story spread', r: 2, w: 62 },
      { t: 'Photograph or video with the original file and metadata available', r: 2, w: 58 },
      { t: 'Several witnesses questioned separately, before comparing notes', r: 3, w: 46 },
      { t: 'Physical traces at the site, photographed and sampled promptly', r: 3, w: 44 },
      { t: 'A single named witness of good standing', r: 4, w: 28 },
      { t: 'An official file exists, even if inconclusive', r: 4, w: 24 },
      { t: 'Someone reporting what another person told them', r: 5, w: 10 },
      { t: 'An anonymous or pseudonymous source', r: 6, w: 4 },
      { t: 'A document with no verifiable chain of custody', r: 7, w: 1 }
    ];

    var RUNGS = [
      '', 'Rung 1 of 7. As strong as this field gets.',
      'Rung 2 of 7. Genuinely difficult to dismiss.',
      'Rung 3 of 7. Solid enough to justify investigation.',
      'Rung 4 of 7. Interesting, but it cannot carry a conclusion.',
      'Rung 5 of 7. Second hand. Treat with care.',
      'Rung 6 of 7. Can start an inquiry. Cannot finish one.',
      'Rung 7 of 7. No evidential weight without provenance.'
    ];

    var BENCH = [
      { n: 'Trans-en-Provence, 1981', s: 74 },
      { n: 'Nimitz encounter, 2004', s: 66 },
      { n: 'Socorro, 1964', s: 44 },
      { n: 'Phoenix Lights, 1997', s: 40 },
      { n: 'Roswell, 1947', s: 18 },
      { n: '2023 crash-retrieval testimony', s: 12 },
      { n: 'Majestic-12 papers', s: 3 }
    ];

    host.innerHTML =
      '<span class="tool-step">Tick everything that is genuinely true of the case</span>' +
      '<div class="opts" id="ld-opts">' + ITEMS.map(function (it, i) {
        return '<button class="opt" type="button" data-i="' + i + '"><u>' +
               String(i + 1).padStart(2, '0') + '</u><span>' + esc(it.t) + '</span></button>';
      }).join('') + '</div>' +
      '<div class="drake-out" style="margin-top:1.5rem">' +
        '<div class="drake-n" id="ld-score">0</div>' +
        '<div class="drake-lab" id="ld-rung">Nothing ticked yet</div>' +
        '<p class="drake-say" id="ld-say">Tick the statements above that hold for the case you have in mind.</p>' +
      '</div>' +
      '<div class="tablewrap" style="margin-top:1.4rem"><table class="data"><thead><tr>' +
        '<th>For comparison</th><th>Score</th></tr></thead><tbody id="ld-bench"></tbody></table></div>';

    var picked = {};

    function update() {
      var keys = Object.keys(picked).filter(function (k) { return picked[k]; }).map(Number);
      var score = 0, best = 8;
      keys.forEach(function (i) {
        score += ITEMS[i].w;
        best = Math.min(best, ITEMS[i].r);
      });
      score = Math.min(100, Math.round(score * 0.62));

      $('#ld-score').textContent = score;
      $('#ld-rung').textContent = keys.length ? RUNGS[Math.min(7, best)] : 'Nothing ticked yet';

      var say;
      if (!keys.length) say = 'Tick the statements above that hold for the case you have in mind.';
      else if (score >= 70) say = 'This is at the strong end of the whole public record. Very few cases in eighty years reach here.';
      else if (score >= 45) say = 'Strong enough that an honest reader should not wave it away, and weak enough that it cannot settle anything on its own.';
      else if (score >= 25) say = 'A real case worth keeping on file. It establishes that something was seen, not what it was.';
      else say = 'Suggestive at most. Volume does not substitute for quality here: a thousand reports at this level do not add up to one good one.';
      $('#ld-say').textContent = say;

      var rows = BENCH.concat([{ n: 'Your case', s: score, me: true }])
        .sort(function (a, b) { return b.s - a.s; });
      $('#ld-bench').innerHTML = rows.map(function (r) {
        return '<tr' + (r.me ? ' style="background:rgba(124,255,79,.08)"' : '') + '>' +
               '<td>' + (r.me ? '<b>' + esc(r.n) + '</b>' : esc(r.n)) + '</td>' +
               '<td>' + r.s + '</td></tr>';
      }).join('');
    }

    $$('.opt', host).forEach(function (b) {
      b.addEventListener('click', function () {
        var i = b.getAttribute('data-i');
        picked[i] = !picked[i];
        b.classList.toggle('is-on', picked[i]);
        update();
      });
    });

    update();
  })();
})();
