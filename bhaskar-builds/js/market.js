/* Home, Finance & FinTech: a market chart that never stands still, behind the gold, the dollars and the coin
   (images/industries/wealth-hd-*.webp is see-through around them). Invented prices, no real market. */
(function () {
    'use strict';
    var cv = document.querySelector('[data-market]'), panel = cv && cv.closest('.ix-panel');
    if (!panel) return;
    var g = cv.getContext('2d'), still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var UP = '#2fd0a5', DOWN = '#ff5a4f', GOLD = '#ffd27a';
    var W = 0, H = 0, D = 1, step = 30, raf = 0, last = 0, on = false, list = [], price = 50, aim = 50, run = 0, t = 0, shift = 0, lo = 20, hi = 80, seed = 11;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    // rallies and falls: a run up, then a run down, with nervous little steps in between
    function next() {
        if (run-- <= 0) { run = 5 + Math.floor(rnd() * 9); aim = price > 62 ? 18 + rnd() * 22 : price < 38 ? 62 + rnd() * 26 : 15 + rnd() * 72; }
        var o = price, c = o + (aim - o) * 0.2 + (rnd() - 0.5) * 15;
        c = Math.max(6, Math.min(94, c));
        price = c;
        return { o: o, c: c, h: Math.max(o, c) + rnd() * 6, l: Math.min(o, c) - rnd() * 6, v: 0.25 + rnd() * 0.75 };
    }
    function size() {
        D = Math.min(2, window.devicePixelRatio || 1);
        W = cv.clientWidth; H = cv.clientHeight;
        cv.width = Math.round(W * D); cv.height = Math.round(H * D);
        step = W < 700 ? 17 : Math.max(22, W / 62);
        while (list.length < W / step + 4) list.push(next());
    }
    function draw(now) {
        raf = 0;
        var dt = Math.min(0.05, (now - (last || now)) / 1000);
        last = now; t += dt;
        shift += dt * 0.95;                                  // about one new candle a second
        if (shift >= 1) { shift -= 1; list.push(next()); while (list.length > W / step + 4) list.shift(); }
        g.setTransform(D, 0, 0, D, 0, 0);
        g.clearRect(0, 0, W, H);
        var top = H * (W < H ? 0.2 : 0.16), tall = H * (W < H ? 0.36 : 0.5), n = list.length, right = W + step * 1.2, i, k, x, y, up;
        function Y(v) { return top + tall * (1 - v / 100); }
        g.lineWidth = 1; g.strokeStyle = 'rgba(255, 255, 255, 0.07)'; g.beginPath();
        for (i = 0; i <= 5; i++) { y = Math.round(top + tall * i / 5) + 0.5; g.moveTo(0, y); g.lineTo(W, y); }
        g.stroke();
        // the newest candle is still being traded: it opens, then trembles up and down to its close
        var live = list[n - 1], p = Math.min(1, shift * 1.05), wob = Math.sin(t * 9) * 2.4 * (1 - p), close = live.o + (live.c - live.o) * p + wob;
        var pts = [];
        for (i = 0; i < n; i++) {
            k = list[i];
            var c = i === n - 1 ? close : k.c, h = i === n - 1 ? Math.max(k.o, c) + (k.h - Math.max(k.o, k.c)) * p : k.h, l = i === n - 1 ? Math.min(k.o, c) - (Math.min(k.o, k.c) - k.l) * p : k.l;
            x = right - (n - 1 - i + shift) * step - step;
            up = c >= k.o;
            pts.push([x, Y((k.o + c) / 2 + 9)]);
            g.fillStyle = g.strokeStyle = up ? UP : DOWN;
            g.globalAlpha = 0.2;
            var vh = H * 0.11 * k.v;
            g.fillRect(x - step * 0.31, top + tall + H * 0.14 - vh, step * 0.62, vh);
            g.globalAlpha = 0.9;
            g.lineWidth = 1.4;
            g.beginPath(); g.moveTo(x, Y(h)); g.lineTo(x, Y(l)); g.stroke();
            g.fillRect(x - step * 0.31, Math.min(Y(k.o), Y(c)), step * 0.62, Math.max(2, Math.abs(Y(k.o) - Y(c))));
        }
        // a golden line riding above the candles
        g.globalAlpha = 1;
        g.beginPath(); g.moveTo(pts[0][0], pts[0][1]);
        for (i = 1; i < n - 1; i++) g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        g.lineJoin = 'round';
        g.strokeStyle = 'rgba(255, 210, 122, 0.16)'; g.lineWidth = 9; g.stroke();
        g.strokeStyle = GOLD; g.lineWidth = 2; g.stroke();
        if (!still) go();
    }
    function go() { if (!raf && on && !document.hidden) raf = requestAnimationFrame(draw); }
    function look() {
        var was = on;
        on = seen && (panel.classList.contains('is-active') || panel.classList.contains('is-leaving'));
        if (on && !was) { last = 0; go(); }
    }
    var seen = false;
    size();
    new ResizeObserver(function () { size(); last = 0; go(); }).observe(cv);
    new MutationObserver(look).observe(panel, { attributes: true, attributeFilter: ['class'] });
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; look(); }).observe(panel);
    document.addEventListener('visibilitychange', function () { last = 0; go(); });
})();
