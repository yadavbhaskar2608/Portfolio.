// The piano under the world's day (about.php): a slow piece plays while the section is on screen,
// and every city is a key, low on the left, high on the right.
// Real grand piano notes: sounds/piano/ (see credits.txt there). Used by js/perspective.js through window.bbPiano.
(function () {
    'use strict';
    var day = document.querySelector('[data-day]'), key = day && day.querySelector('.pv-sound'), AC = window.AudioContext || window.webkitAudioContext;
    if (!key) return;
    if (!AC || !window.fetch) { key.hidden = true; return; }

    var files = { a1: 33, fs2: 42, c3: 48, fs3: 54, c4: 60, fs4: 66, c5: 72, fs5: 78, a5: 81 };
    // the keys under the cities, left to right
    var tune = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81];
    // the piece: a slow ballad in A minor, written for this page. One row is a bar of eight quavers:
    // the left hand's broken chord, then the melody as [quaver, note]
    var Am = [45, 52, 57, 60], F = [41, 48, 53, 57], C = [48, 55, 60, 64], G = [43, 50, 55, 59], Dm = [38, 50, 53, 57], E = [40, 47, 52, 56], Em = [40, 47, 52, 55];
    var piece = [
        [Am, [0, 69], [1, 72], [2, 76], [5, 74], [6, 72]], [F, [0, 72], [3, 69], [4, 72], [6, 74]], [C, [0, 76], [3, 79], [5, 76]], [G, [0, 74], [3, 71], [5, 72], [6, 74]],
        [Am, [0, 76], [2, 81], [5, 79], [6, 76]], [F, [0, 77], [3, 76], [4, 74], [6, 72]], [Dm, [0, 74], [3, 77], [5, 76], [6, 74]], [E, [0, 71], [4, 68], [6, 71]],
        [F, [0, 72], [2, 77], [4, 81]], [G, [0, 79], [3, 77], [5, 76], [6, 74]], [Em, [0, 76], [3, 71], [5, 74]], [Am, [0, 72], [4, 69]],
        [Dm, [0, 74], [1, 77], [4, 76], [6, 74]], [E, [0, 76], [3, 74], [5, 72], [6, 71]], [Am, [0, 69]], [Am, [4, 76], [6, 74]]
    ];
    var BEAT = 0.37, bar = 0, barAt = 0;
    var ctx, out, hall, samples = [], loading, near = false, inView = false, last = 0;
    var wanted = true;
    // switched off by the visitor: stays off until the browser tab is closed
    try { wanted = sessionStorage.getItem('bb-piano-off') !== '1'; } catch (e) {}

    function audible() { return !!ctx && ctx.state === 'running' && wanted; }
    function label() {
        var on = audible();
        key.classList.toggle('is-on', on);
        key.setAttribute('aria-pressed', on ? 'true' : 'false');
        key.querySelector('span').textContent = on ? 'Piano on' : 'Play the piano';
    }
    function level() {
        if (!ctx) return;
        var t = ctx.currentTime;
        out.gain.cancelScheduledValues(t);
        out.gain.setTargetAtTime(wanted && inView && !document.hidden ? 1.9 : 0, t, wanted && inView ? 0.08 : 0.3);
    }
    function build() {
        ctx = new AC();
        out = ctx.createGain(); out.gain.value = 0;
        var soft = ctx.createDynamicsCompressor();
        soft.threshold.value = -16; soft.ratio.value = 3;
        out.connect(soft); soft.connect(ctx.destination);
        // the room: a long, dark, quiet echo
        var n = Math.floor(ctx.sampleRate * 3.4), tail = ctx.createBuffer(2, n, ctx.sampleRate);
        for (var c = 0; c < 2; c++) {
            var d = tail.getChannelData(c), low = 0;
            for (var i = 0; i < n; i++) {
                low += ((Math.random() * 2 - 1) - low) * (0.34 - 0.26 * i / n);
                d[i] = low * Math.pow(1 - i / n, 3.2);
            }
        }
        var room = ctx.createConvolver(), wet = ctx.createGain();
        room.buffer = tail; wet.gain.value = 0.5;
        hall = ctx.createGain();
        hall.connect(out); hall.connect(room); room.connect(wet); wet.connect(out);
        ctx.onstatechange = function () { label(); level(); music(); };
    }
    function load() {
        if (loading || !ctx || !near) return;
        loading = Promise.all(Object.keys(files).map(function (f) {
            return fetch('sounds/piano/' + f + '.mp3').then(function (r) { if (!r.ok) throw r.status; return r.arrayBuffer(); })
                .then(function (b) { return new Promise(function (ok, no) { ctx.decodeAudioData(b, ok, no); }); })
                .then(function (b) { samples.push({ note: files[f], b: b }); });
        })).then(music).catch(function () { loading = null; });
    }
    function strike(note, when, force, pan) {
        var s = samples.reduce(function (a, b) { return Math.abs(b.note - note) < Math.abs(a.note - note) ? b : a; });
        var v = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
        v.buffer = s.b; v.playbackRate.value = Math.pow(2, (note - s.note) / 12);
        g.gain.value = force; f.type = 'lowpass'; f.frequency.value = 2200 + 4200 * force;
        v.connect(f); f.connect(g);
        if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(hall); } else g.connect(hall);
        v.start(when);
    }
    // one touched key, softly over the music
    function play(i) {
        if (!audible() || !inView || document.hidden || !samples.length) return;
        var t = ctx.currentTime + 0.02;
        if (t - last < 0.06) return;
        last = t; strike(tune[i], t, 0.34, i / (tune.length - 1) - 0.5);
    }
    // the music: always one bar ahead, for as long as the section is on screen
    function music() {
        if (!audible() || !inView || document.hidden || samples.length < Object.keys(files).length) return;
        var t = ctx.currentTime;
        if (!barAt || barAt < t - 0.2) { barAt = t + 0.12; bar = 0; }
        while (barAt < t + 0.6) {
            var row = piece[bar % piece.length], hand = row[0], swell = 0.9 + 0.14 * Math.sin(bar / piece.length * Math.PI * 2 - 1), loose = function () { return Math.random() * 0.014; };
            [0, 1, 2, 3, 2, 3, 2, 1].forEach(function (k, n) { strike(hand[k], barAt + n * BEAT + loose(), (n ? 0.17 : 0.34) * swell, -0.22 + k * 0.06); });
            row.slice(1).forEach(function (m) { strike(m[1], barAt + m[0] * BEAT + 0.012 + loose(), (m[0] ? 0.5 : 0.6) * swell, 0.12 + (m[1] - 72) * 0.015); });
            barAt += BEAT * 8; bar++;
        }
    }
    setInterval(music, 150);
    function start() {
        if (!ctx) build();
        if (ctx.state !== 'running') ctx.resume().then(function () { label(); level(); }).catch(function () {});
        load(); level(); label();
    }

    // it starts by itself when the section arrives (below). A browser that has not seen a click on this site yet
    // holds the sound back: then the first click, tap or key press anywhere starts it
    ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'].forEach(function (type) {
        document.addEventListener(type, function (e) { if (wanted && !audible() && !key.contains(e.target)) start(); }, { passive: true });
    });
    key.addEventListener('click', function () {
        wanted = !audible();
        try { if (wanted) sessionStorage.removeItem('bb-piano-off'); else sessionStorage.setItem('bb-piano-off', '1'); } catch (e) {}
        if (wanted) { start(); music(); } else { level(); label(); }
    });
    document.addEventListener('visibilitychange', level);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (l) { near = near || l[0].isIntersecting; if (near && wanted && !ctx) start(); load(); }, { rootMargin: '120% 0px' }).observe(day);
        new IntersectionObserver(function (l) { inView = l[0].isIntersecting; if (inView && wanted && !audible()) start(); level(); music(); }, { threshold: 0.35 }).observe(day.querySelector('.pv-band'));
    } else { near = inView = true; }
    label();
    window.bbPiano = { play: play };
})();
