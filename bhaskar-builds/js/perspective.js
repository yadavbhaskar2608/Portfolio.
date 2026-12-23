/* Our Perspective: the walk into the photograph, the header over the light room, the world's day, and the
   three lines that catch the light. The two-sided object is js/perspective-scene.min.js. */
(function () {
    var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
    var smooth = function (t) { t = clamp(t); return t * t * (3 - 2 * t); };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- the walk ---------- */
    (function () {
        var walk = document.querySelector('[data-walk]');
        if (!walk) return;
        var pin = walk.querySelector('.pv-pin'), shot = walk.querySelector('.pv-shot'), door = walk.querySelector('.pv-door'), glow = walk.querySelector('.pv-glow');
        var dust = walk.querySelector('.pv-dust'), g = dust.getContext('2d');
        var frames = Array.prototype.slice.call(walk.querySelectorAll('.pv-frame'));
        // the doorway in the photograph, as parts of its width and height (clockwise from top left)
        var DOOR = [[0.7714, 0.1767], [0.8307, 0.1414], [0.8307, 0.719], [0.7714, 0.719]], MAN = [0.7985, 0.69];
        var W = 0, H = 0, dpr = 1, iw = 0, ih = 0, x0 = 0, y0 = 0, p = 0, target = 0, now = -1, seen = false, raf = 0, last = 0, t = 0, s = 1, lit0 = false;
        var motes = [];
        for (var i = 0; i < 90; i++) motes.push([Math.random(), Math.random(), 0.3 + Math.random() * 0.7, Math.random() * 6.3]);

        function size() {
            W = pin.clientWidth; H = pin.clientHeight;
            dpr = Math.min(2, window.devicePixelRatio || 1);
            dust.width = W * dpr; dust.height = H * dpr;
            var tall = W / H < 0.95;
            ih = tall ? H * 0.92 : Math.max(H * 1.16, 0);
            iw = ih / 1.5;
            if (tall && iw < W * 0.9) { iw = W * 0.9; ih = iw * 1.5; }
            x0 = tall ? W - iw * 0.98 : W - iw - W * 0.075;
            y0 = H - ih * (tall ? 0.97 : 0.92);
            shot.style.width = iw + 'px';
            read(); draw();
        }
        function read() {
            var r = walk.getBoundingClientRect();
            target = clamp(-r.top / Math.max(1, walk.offsetHeight - window.innerHeight));
            // the words: title, then two steps, then only light
            var f = target < 0.2 ? 0 : target < 0.42 ? 1 : target < 0.63 ? 2 : 3;
            if (f !== now) {
                now = f;
                walk.dataset.frame = f;
                frames.forEach(function (el, k) { el.classList.toggle('is-on', k === f); el.classList.toggle('is-past', k < f); });
            }
        }
        function draw() {
            // slow at first, then the light takes over
            var e = Math.pow(clamp((p - 0.05) / 0.82), 2.1);
            s = Math.exp(e * 4.1);
            var mx = x0 + iw * MAN[0], my = y0 + ih * MAN[1];
            var cx = mx + (W / 2 - mx) * smooth(e * 1.5), cy = my + (H * 0.6 - my) * smooth(e * 1.5);
            var tx = cx - iw * MAN[0] * s, ty = cy - ih * MAN[1] * s;
            shot.style.transform = 'translate3d(' + tx.toFixed(1) + 'px,' + ty.toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
            var q = DOOR.map(function (d) { return (tx + iw * d[0] * s).toFixed(1) + 'px ' + (ty + ih * d[1] * s).toFixed(1) + 'px'; });
            door.style.clipPath = 'polygon(' + q.join(',') + ')';
            var full = s > 6 && tx + iw * DOOR[0][0] * s < 4;
            if (full !== lit0) { lit0 = full; walk.classList.toggle('is-full', full); window.dispatchEvent(new Event('pv-full')); }
            door.style.opacity = smooth((s - 2.6) / 5).toFixed(3);
            glow.style.opacity = (smooth((s - 2.6) / 11)).toFixed(3);
            glow.style.setProperty('--gx', (cx / W * 100).toFixed(1) + '%');
            shot.style.visibility = s > 45 ? 'hidden' : 'visible';

            // dust in the light: it drifts up, and opens out as you come closer
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.clearRect(0, 0, W, H);
            var fade = 1 - smooth((s - 7) / 12);
            if (fade <= 0) return;
            motes.forEach(function (m) {
                var a = (m[1] - t * 0.012 * m[2]) % 1; if (a < 0) a += 1;
                var u = (m[0] - 0.5) * (0.34 + (1 - a) * 0.1) * iw + Math.sin(t * 0.3 + m[3]) * 8;
                var open = 1 + (s - 1) * 0.32 * m[2];
                var x = cx + u * open, y = cy + (a - 0.82) * ih * 0.62 * open;
                var lit = Math.exp(-Math.pow(u / (iw * 0.1), 2)) * Math.sin(a * Math.PI) * (0.5 + 0.5 * Math.sin(t * 0.8 + m[3] * 3));
                if (lit < 0.02) return;
                g.globalAlpha = lit * fade * 0.85;
                g.fillStyle = '#ffe3ae';
                g.beginPath();
                g.arc(x, y, (0.5 + m[2] * 0.9) * Math.min(2.4, Math.sqrt(open)), 0, 6.3);
                g.fill();
            });
            g.globalAlpha = 1;
        }
        function tick(n) {
            raf = 0;
            if (!seen) return;
            var dt = Math.min(0.05, (n - (last || n)) / 1000);
            last = n; t += dt;
            p += (target - p) * (still ? 1 : 1 - Math.exp(-dt * 7));
            if (Math.abs(target - p) < 0.0002) p = target;
            draw();
            raf = requestAnimationFrame(tick);
        }
        new IntersectionObserver(function (l) { seen = l[0].isIntersecting; last = 0; if (seen && !raf) raf = requestAnimationFrame(tick); else if (!seen) { read(); p = target; draw(); } }).observe(walk);
        window.addEventListener('scroll', read, { passive: true });
        window.addEventListener('resize', size);
        size();
        p = target; draw();
    })();

    /* ---------- the header over the light ---------- */
    (function () {
        var walk = document.querySelector('[data-walk]'), room = document.querySelector('[data-room]');
        if (!walk || !room) return;
        function run() {
            var r = room.getBoundingClientRect();
            var filled = r.top < 46 || walk.classList.contains('is-full');
            document.body.classList.toggle('on-cream', filled && r.bottom > -window.innerHeight * 0.2);
        }
        window.addEventListener('scroll', run, { passive: true });
        window.addEventListener('resize', run);
        window.addEventListener('pv-full', run);
        run();
    })();

    /* ---------- the world's day: it starts in Sydney on the left and travels right; behind every city is the light of its own hour ---------- */
    (function () {
        var day = document.querySelector('[data-day]');
        if (!day) return;
        var list = day.querySelector('.pv-cities'), band = day.querySelector('.pv-band'), now = day.querySelector('.pv-now'), time = now.querySelector('b'), name = now.querySelector('i');
        var cities = [['Sydney', 'Australia/Sydney'], ['Tokyo', 'Asia/Tokyo'], ['Hong Kong', 'Asia/Hong_Kong'], ['Singapore', 'Asia/Singapore'], ['Kolkata', 'Asia/Kolkata'], ['Abu Dhabi', 'Asia/Dubai'], ['Cape Town', 'Africa/Johannesburg'], ['Paris', 'Europe/Paris'], ['London', 'Europe/London'], ['New York', 'America/New_York'], ['San Francisco', 'America/Los_Angeles']];
        var sky = day.querySelector('.pv-sky');
        // where each city stands, in % from the left: evenly spaced, the first one on the left
        cities.forEach(function (c, i) { c.x = 6 + i * 88 / (cities.length - 1); });
        // the colour of the sky through 24 hours
        var light = [[0, 6, 5, 4], [16, 10, 8, 5], [24, 59, 38, 12], [32, 181, 122, 38], [41, 244, 212, 147], [50, 253, 243, 220], [60, 246, 215, 149], [70, 197, 130, 42], [78, 74, 42, 12], [86, 12, 9, 5], [100, 6, 5, 4]];
        function hue(m) {
            var t = ((m % 1440) + 1440) % 1440 / 14.4, k = 1;
            while (light[k][0] < t) k++;
            var a = light[k - 1], b = light[k], f = (t - a[0]) / (b[0] - a[0]);
            return 'rgb(' + [1, 2, 3].map(function (n) { return Math.round(a[n] + (b[n] - a[n]) * f); }).join(',') + ')';
        }
        function paint() {
            var stops = [], n = cities.length;
            for (var i = 0; i < n - 1; i++) {
                var a = cities[i], b = cities[i + 1], gap = ((b.m - a.m + 2160) % 1440) - 720;
                for (var f = 0; f < 24; f++) stops.push(hue(a.m + gap * f / 24) + ' ' + (a.x + (b.x - a.x) * f / 24).toFixed(2) + '%');
            }
            stops.push(hue(cities[n - 1].m) + ' ' + cities[n - 1].x + '%');
            sky.style.background = 'linear-gradient(to right, ' + stops.join(', ') + ')';
        }
        var on = 0, held = false;
        var pad = function (n) { return (n < 10 ? '0' : '') + n; };
        function minutes(tz) {
            var d = new Date(new Date().toLocaleString('en-US', { timeZone: tz }));
            return d.getHours() * 60 + d.getMinutes();
        }
        var buttons = cities.map(function (c, i) {
            var li = document.createElement('li'), b = document.createElement('button');
            b.type = 'button';
            b.addEventListener('click', function () { held = true; pick(i); sound(i); });
            b.addEventListener('focus', function () { held = true; pick(i); });
            li.appendChild(b); list.appendChild(li);
            return b;
        });
        function place() {
            cities.forEach(function (c, i) {
                var m = c.m = minutes(c[1]);
                buttons[i].style.setProperty('--x', c.x.toFixed(3) + '%');
                buttons[i].classList.toggle('is-day', m > 470 && m < 1010);
                buttons[i].setAttribute('aria-label', c[0] + ', ' + pad(Math.floor(m / 60)) + ':' + pad(m % 60));
            });
            paint();
            say();
        }
        function say() {
            var m = cities[on].m;
            time.textContent = pad(Math.floor(m / 60)) + ':' + pad(m % 60);
            name.textContent = cities[on][0];
            var edge = parseFloat(getComputedStyle(day.querySelector('.pv-big')).paddingLeft), w = band.clientWidth;
            now.style.setProperty('--shift', Math.max(edge, Math.min(w - edge - now.offsetWidth, cities[on].x / 100 * w)).toFixed(0) + 'px');
        }
        function sound(i) { if (window.bbPiano) window.bbPiano.play(i); }
        function pick(i) {
            on = i;
            buttons.forEach(function (b, k) { b.classList.toggle('is-on', k === i); b.setAttribute('aria-pressed', k === i ? 'true' : 'false'); });
            say();
        }
        // moving along the band reads the nearest city; left alone, it travels by itself
        band.addEventListener('pointermove', function (e) {
            var r = band.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, best = 0;
            cities.forEach(function (c, i) { if (Math.abs(c.x - x) < Math.abs(cities[best].x - x)) best = i; });
            held = true;
            if (best !== on) { pick(best); sound(best); }
        });
        band.addEventListener('pointerleave', function () { held = false; });
        place(); pick(on);
        setInterval(place, 10000);
        if (!still) setInterval(function () {
            if (held || document.hidden) return;
            pick((on + 1) % cities.length); // the next city to the right
        }, 2800);
        window.addEventListener('resize', say);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(say);
    })();

    /* ---------- three lines catch the light as they rise ---------- */
    (function () {
        var lines = document.querySelectorAll('.pv-keep li');
        if (!('IntersectionObserver' in window)) { Array.prototype.forEach.call(lines, function (l) { l.classList.add('is-lit'); }); return; }
        var o = new IntersectionObserver(function (list) { list.forEach(function (e) { e.target.classList.toggle('is-lit', e.isIntersecting || e.boundingClientRect.top < 0); }); }, { rootMargin: '0px 0px -34% 0px' });
        Array.prototype.forEach.call(lines, function (l) { o.observe(l); });
    })();
})();
