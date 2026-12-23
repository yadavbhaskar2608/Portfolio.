/* Hospitality page: the whole stay in one gold line that never lifts. It rings a bell on arrival, and the
   scroll writes the rest: the book, the door, the cup, the suitcase. At the end the view steps back and
   shows that it was a single line all along. Words and frames: js/software.js. */
(function () {
    'use strict';
    var stage = document.querySelector('[data-sw-stage="bell"]'), cv = stage && stage.querySelector('canvas');
    if (!cv) return;
    var g = cv.getContext('2d'), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gold = getComputedStyle(document.body).getPropertyValue('--t-accent').trim() || '#e9c27b';
    var FAR = 9000, GAP = 1000;

    /* ---------- the line: one path, ground level is y = 0, every object stands on it ---------- */
    function hand(n, w) {           // a row of handwriting, loop after loop
        var s = '', i, t;
        for (i = 0; i < n; i++) { t = [30, 44, 26, 36][i % 4]; s += ' c ' + w * 0.9 + ' 0 ' + w * 1.5 + ' ' + -t + ' ' + w * 0.6 + ' ' + -t + ' c ' + -w * 0.8 + ' 0 ' + -w * 0.5 + ' ' + t + ' ' + w * 0.4 + ' ' + t; }
        return s;
    }
    var pieces = [
        // bell
        'M ' + -FAR + ' 0 L -286 0 C -330 0 -330 -50 -286 -50 L -214 -50 C -252 -50 -252 -80 -222 -80 C -214 -216 -126 -292 -22 -300 L -22 -326 C -22 -334 -13 -334 -13 -342 L -13 -364 C -66 -364 -66 -404 0 -404 C 66 -404 66 -364 13 -364 L 13 -342 C 13 -334 22 -334 22 -326 L 22 -300 C 126 -292 214 -216 222 -80 C 120 -62 -120 -62 -222 -80 C -120 -62 120 -62 222 -80 C 252 -80 252 -50 214 -50 L -214 -50 L 286 -50 C 330 -50 330 0 286 0 L 500 0',
        // book
        'L 728 0 C 735 0 735 -4 735 -12 L 735 -262 C 820 -300 940 -292 1000 -244 L 1000 -6 C 940 -50 820 -56 735 -12 L 735 -150 L 768 -150' + hand(9, 20) + ' L 1042 -150' + hand(9, 20) + ' L 1265 -150 L 1265 -262 C 1180 -300 1060 -292 1000 -244 L 1000 -6 C 1060 -50 1180 -56 1265 -12 C 1265 -4 1265 0 1272 0 L 1500 0',
        // door, standing open
        'L 1860 0 L 1860 -400 L 2110 -400 L 2110 0 L 1860 0 L 1990 40 L 1990 -190 C 1990 -214 1958 -214 1958 -190 C 1958 -166 1990 -166 1990 -190 L 1990 -440 L 1860 -400 L 1860 0 L 2500 0',
        // cup
        'L 2890 0 C 2800 0 2736 -14 2716 -38 L 2915 -38 C 2842 -62 2810 -132 2805 -232 C 2840 -246 2920 -248 2976 -248 C 2926 -300 3026 -336 2966 -396 C 2950 -436 3010 -446 3012 -402 C 3070 -336 2970 -300 3024 -248 C 3080 -248 3160 -246 3195 -232 C 3130 -212 2870 -212 2805 -232 C 2870 -212 3130 -212 3195 -232 C 3192 -198 3188 -170 3178 -140 C 3296 -116 3306 -236 3193 -208 C 3190 -184 3186 -164 3178 -140 C 3164 -92 3136 -58 3085 -38 L 2915 -38 L 3284 -38 C 3264 -14 3200 0 3110 0 L 3500 0',
        // suitcase
        'L 3895 0 C 3917 0 3917 -32 3895 -32 C 3873 -32 3873 0 3895 0 C 3917 0 3917 -32 3895 -32 L 3878 -32 C 3855 -32 3850 -42 3850 -58 L 3850 -280 C 3850 -298 3858 -304 3876 -304 L 3942 -304 L 3942 -386 C 3942 -402 3950 -408 3964 -408 L 4036 -408 C 4050 -408 4058 -402 4058 -386 L 4058 -304 L 3942 -304 L 4124 -304 C 4142 -304 4150 -298 4150 -280 L 4150 -236 L 3850 -236 L 4150 -236 L 4150 -96 L 3850 -96 L 4150 -96 L 4150 -58 C 4150 -42 4145 -32 4122 -32 L 3895 -32 L 4105 -32 C 4083 -32 4083 0 4105 0 C 4127 0 4127 -32 4105 -32 C 4083 -32 4083 0 4105 0 L 4500 0'
    ];
    var X = [], Y = [], L = [], marks = [], first = 0;
    (function () {
        // each piece is measured on its own path (starting where the last one ended): measuring along one
        // long path costs more the further along it goes, and took seconds
        var paths = [], starts = [], i, n, k = 0, len, pt, step = 5, at = '', total = 0, p, end;
        for (i = 0; i < pieces.length; i++) {
            p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            p.setAttribute('d', at + ' ' + pieces[i]);
            len = p.getTotalLength();
            starts.push(total); paths.push(p);
            total += len; marks.push(total);
            end = p.getPointAtLength(len);
            at = 'M ' + end.x + ' ' + end.y;
        }
        len = total;
        first = FAR - 900;                              // the far left needs no points of its own
        X.push(-FAR); Y.push(0); L.push(0);
        for (n = first; n < len; n += step) {
            while (k < pieces.length - 1 && n >= marks[k]) k++;
            pt = paths[k].getPointAtLength(n - starts[k]);
            X.push(pt.x); Y.push(pt.y); L.push(n);
        }
    })();
    var N = X.length;

    /* ---------- time and scroll ---------- */
    var W = 0, H = 0, D = 1, raf = 0, on = true, last = 0, t = 0, pen = first, see = 0, rang = -9, intro = still ? 1 : 0;
    function clamp(v) { return Math.min(1, Math.max(0, v)); }
    function soft(k) { k = clamp(k); return k * k * (3 - 2 * k); }
    function size() {
        D = Math.min(2, window.devicePixelRatio || 1);
        W = cv.clientWidth; H = cv.clientHeight;
        cv.width = Math.round(W * D); cv.height = Math.round(H * D);
    }
    // 0 to 5 over the whole stage: the same five frames the words use
    function scrolled() { return still ? (+stage.dataset.frame || 0) + 0.5 : clamp(-stage.getBoundingClientRect().top / (stage.offsetHeight - window.innerHeight)) * 5; }
    // how far the drawing has come: each object is written while its word arrives
    function wanted(p) {
        var i = Math.min(4, Math.max(0, Math.round(p)));
        return p < 0.5 ? 0 : i - 1 + clamp((p - (i - 0.42)) / 0.84);
    }
    // the object's last stretch of ground belongs to the next drawing, so a finished piece ends at its foot
    function ends(k) { return marks[k] - (k ? 226 : 200); }

    function draw(now) {
        raf = 0;
        var dt = Math.min(0.05, (now - (last || now)) / 1000), p = scrolled();
        last = now; t += dt;
        if (intro < 1) { intro = Math.min(1, intro + dt / 2.6); if (intro === 1) rang = t; }
        var w = wanted(p), a = Math.floor(w), k = w - a;
        see += (w - see) * (still ? 1 : 1 - Math.exp(-dt * 7));
        if (Math.abs(w - see) < 0.0005) see = w;
        a = Math.min(4, Math.floor(see)); k = see - a;
        pen = a < 4 ? ends(a) + (ends(a + 1) - ends(a)) * k : ends(4);
        if (see < 0.001) pen = first + (ends(0) - first) * (1 - Math.pow(1 - intro, 2.2));

        // where we stand: in front of the object being written; at the very end, far enough back to see them all
        var phone = W < 760, s = Math.min(H * (phone ? 0.36 : 0.43) / 440, W * 0.86 / 640);
        var back = phone ? 0 : soft((p - 4.45) / 0.45);
        if (still && p > 4) back = phone ? 0 : 1;
        see2 += (back - see2) * (still ? 1 : 1 - Math.exp(-dt * 6));
        var cx = GAP * (a + soft(k * 1.15 - 0.05));
        if (see < 0.001) cx = 0;
        var all = W * 0.9 / 4760, S = Math.exp(Math.log(s) + (Math.log(all) - Math.log(s)) * see2);
        // keep the suitcase in place while stepping back
        var q = s === all ? 1 : (1 / S - 1 / s) / (1 / all - 1 / s);
        cx = cx + (2000 - cx) * q;
        var base = H * (phone ? 0.8 : 0.84) - see2 * H * 0.14;

        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, cv.width, cv.height);
        g.setTransform(D, 0, 0, D, 0, 0);
        g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = gold;

        // the ring runs out along the line, both ways, and dies down
        var age = t - rang, hit = age < 4 && !still ? Math.exp(-age * 1.15) * 11 : 0;
        function px(i) { return W / 2 + (X[i] - cx) * S; }
        function py(i) {
            var y = Y[i];
            if (hit > 0.05) { var d = Math.abs(X[i]), front = age * 900; if (d < front) y += hit * Math.sin((front - d) * 0.03) * Math.exp(-(front - d) / 420) * (d < 290 ? 0.35 : 1); }
            return base + y * S;
        }
        // a pen nib: thin on the way up, fuller on the way round
        var thin = Math.max(1, 1.15 + see2 * 0.1), full = Math.max(0.5, 2.5 * S / s + 0.4), i = 0, x0 = px(0), y0 = py(0), x1, y1, band, was = -1, open = false;
        for (i = 1; i < N && L[i] <= pen; i++) {
            x1 = px(i); y1 = py(i);
            if (Math.max(x0, x1) > -20 && Math.min(x0, x1) < W + 20) {
                band = Math.round(Math.abs(Math.sin(Math.atan2(y1 - y0, x1 - x0) + 0.7)) * 5);
                if (band !== was || !open) { if (open) g.stroke(); g.beginPath(); g.moveTo(x0, y0); g.lineWidth = thin + full * band / 5; was = band; open = true; }
                g.lineTo(x1, y1);
            } else if (open) { g.stroke(); open = false; }
            x0 = x1; y0 = y1;
        }
        if (open) g.stroke();
        // after the last stop the line simply goes on, out of the picture
        if (see > 3.999 && see2 > 0.01) { g.globalAlpha = 1; g.lineWidth = thin + full * 0.65; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + (W + 40 - x0) * see2, base); g.stroke(); x0 = W + 60; }

        // the tip of the pen glows while it writes
        var writing = intro < 1 || Math.abs(w - see) > 0.002 || (k > 0.01 && k < 0.99);
        glow += ((writing ? 1 : 0.35) - glow) * (1 - Math.exp(-dt * 5));
        if (!still && x0 < W + 20) {
            var r = 26 * glow, f = g.createRadialGradient(x0, y0, 0, x0, y0, r);
            f.addColorStop(0, 'rgba(255, 236, 196, 0.75)'); f.addColorStop(0.2, 'rgba(255, 214, 140, 0.28)'); f.addColorStop(1, 'rgba(255, 214, 140, 0)');
            g.fillStyle = f; g.beginPath(); g.arc(x0, y0, r, 0, 6.3); g.fill();
            g.fillStyle = '#fff3da'; g.beginPath(); g.arc(x0, y0, 2.6, 0, 6.3); g.fill();
        }
        if (!still) run();
    }
    var see2 = 0, glow = 1;
    function run() { if (!raf && on && !document.hidden) raf = requestAnimationFrame(draw); }
    function again() { last = 0; run(); }

    new IntersectionObserver(function (e) { on = e[e.length - 1].isIntersecting; again(); }).observe(stage);
    new ResizeObserver(function () { size(); again(); }).observe(cv);
    document.addEventListener('visibilitychange', again);
    stage.addEventListener('sw-frame', again);
    // a tap on the bell rings it
    stage.addEventListener('click', function (e) {
        if (see < 0.05 && intro === 1 && !e.target.closest('a, button') && Math.abs(e.clientX - W / 2) < 260) { rang = t; run(); }
    });
    size();
    stage.classList.add('has-3d');
    run();
})();
