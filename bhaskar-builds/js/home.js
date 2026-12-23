// ============================================================
// Bhaskar Builds — Home (2026-12 redesign)
// Scroll story, language morph, possibilities, undefined field,
// header theme. main.js still runs the header,
// mobile menu and demo modal.
// ============================================================
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var $ = function (sel, root) { return (root || document).querySelector(sel); };
    var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    var lerp = function (a, b, t) { return a + (b - a) * t; };
    var easeInOut = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); };
    // rises a→b, falls c→d
    var win = function (p, a, b, c, d) {
        if (p <= a || p >= d) return 0;
        if (p < b) return (p - a) / (b - a);
        if (p <= c) return 1;
        return 1 - (p - c) / (d - c);
    };

    // Shared scroll scheduler: every module registers a render function
    var renderers = [];
    var ticking = false;
    function requestRender() {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
            ticking = false;
            renderers.forEach(function (fn) { fn(); });
        });
    }
    window.addEventListener('scroll', requestRender, { passive: true });
    window.addEventListener('resize', function () {
        layoutFns.forEach(function (fn) { fn(); });
        requestRender();
    });
    var layoutFns = [];

    function sectionProgress(el) {
        var rect = el.getBoundingClientRect();
        var range = rect.height - window.innerHeight;
        return range > 0 ? clamp(-rect.top / range, 0, 1) : 0;
    }

    function onceInView(el, cb, threshold) {
        if (!el) return;
        if (!('IntersectionObserver' in window)) { cb(); return; }
        var io = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) { cb(); io.disconnect(); }
            });
        }, { threshold: threshold || 0.3 });
        io.observe(el);
    }

    /* ------------------------------------------------------------
       Header: dark nav over light sections
       ------------------------------------------------------------ */
    (function headerTheme() {
        var header = $('#siteHeader');
        var lights = $$('[data-header="light"]');
        if (!header || !lights.length) return;
        renderers.push(function () {
            var probe = 40;
            var onLight = lights.some(function (s) {
                var r = s.getBoundingClientRect();
                return r.top <= probe && r.bottom >= probe;
            });
            header.classList.toggle('on-light', onLight);
            // main.js only marks desktop as scrolled; mobile needs its own flag for the header backing
            header.classList.toggle('is-away', window.scrollY > 40);
        });
    })();

    /* ------------------------------------------------------------
       01 · Story hero
       ------------------------------------------------------------ */
    (function story() {
        var section = $('#story');
        var stage = $('#storyStage');
        if (!section || !stage) return;

        var names = ['sales', 'comms', 'accounts', 'production', 'hr', 'inventory'];
        var satNames = ['crm', 'purchase', 'orders', 'employees'];
        var frags = {}, sats = {};
        names.forEach(function (n) { frags[n] = $('[data-frag="' + n + '"]', stage); });
        satNames.forEach(function (n) { sats[n] = $('[data-sat="' + n + '"]', stage); });
        var hub = $('#storyHub');
        var wires = $('#storyWires');

        /* Split: the screen layer is cloned into a second half. The halves are clipped along
           a straight line across the middle; scrolling slides the top half up and the bottom
           half down (act 2 pops up from the void behind), then closes them again. */
        var scene = $('#storyScene');
        var sceneB = scene.cloneNode(true);
        sceneB.removeAttribute('id');
        var wiresClone = sceneB.querySelector('#storyWires');
        if (wiresClone) wiresClone.removeAttribute('id');
        scene.classList.add('story-scene--a');
        sceneB.classList.add('story-scene--b');
        $$('[data-frag]', sceneB).forEach(function (el) {
            el.setAttribute('data-frag-clone', el.dataset.frag);
            el.removeAttribute('data-frag');
        });
        scene.parentNode.insertBefore(sceneB, scene.nextSibling);
        var fragsB = {};
        names.forEach(function (n) { fragsB[n] = $('[data-frag-clone="' + n + '"]', sceneB); });

        var clipA = 'polygon(0% 0%, 100% 0%, 100% 50%, 0% 50%)';    // top half
        var clipB = 'polygon(0% 50%, 100% 50%, 100% 100%, 0% 100%)'; // bottom half
        var stitchSvg = $('#storyStitches');
        if (stitchSvg) stitchSvg.style.display = 'none';
        // glowing edges along the cut, so the split reads clearly while it is open
        ['top', 'bottom'].forEach(function (side) {
            var edge = document.createElement('div');
            edge.className = 'story-cut story-cut--' + side;
            edge.setAttribute('aria-hidden', 'true');
            stage.appendChild(edge);
        });
        var act2 = $('[data-act-copy="2"]', stage);
        if (reduceMotion) stage.classList.add('no-tear');
        var backOut = function (t) { var c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
        var copies = {};
        $$('[data-act-copy]', stage).forEach(function (el) { copies[el.dataset.actCopy] = el; });
        var dots = $$('.story-progress li', stage);

        // One closed loop around the ring, in order: every card and system links to the next
        var RING = ['sales', 'inventory', 'purchase', 'accounts', 'orders', 'production', 'hr', 'employees', 'comms', 'crm'];
        var pairs = RING.map(function (n, i) { return [n, RING[(i + 1) % RING.length]]; });
        // The four systems (CRM, Purchase, Orders, Employees) also link to the Bhaskar Builds hub
        // with dotted lines; the documents connect only around the loop
        var hubLinks = satNames.slice();
        var SVGNS = 'http://www.w3.org/2000/svg';
        // Links are curved paths that draw themselves in (pathLength 1 + dash offset)
        var lines = pairs.map(function () {
            var l = document.createElementNS(SVGNS, 'path');
            l.setAttribute('pathLength', '1');
            wires.appendChild(l);
            return l;
        });
        // Lines aim at the document card, not the card plus its label underneath
        var docOffset = {};
        function measureDocs() {
            names.forEach(function (n) {
                var f = frags[n], doc = $('.frag-doc', f);
                docOffset[n] = doc ? doc.offsetTop + doc.offsetHeight / 2 - f.offsetHeight / 2 : 0;
            });
        }
        var hubLines = hubLinks.map(function () {
            var l = document.createElementNS(SVGNS, 'line');
            l.setAttribute('class', 'is-hub');
            wires.appendChild(l);
            return l;
        });

        // Scroll windows for each transition: chaos → question → connected ring (act 4).
        // Act 3 ("Your business needs connection") was removed; the last window is past the end of the scroll.
        var SEG = [[0.10, 0.22], [0.32, 0.46], [0.58, 0.68]];
        var ACTS = [1, 2, 4, 5];
        var K = [], ENTRY = {}, SATK = [], HUBK = [];
        var W = 0, H = 0;

        function polar(cx, cy, r, deg) {
            var a = deg * Math.PI / 180;
            return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
        }

        function layout() {
            W = stage.clientWidth;
            H = stage.clientHeight;
            wires.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
            var m = W < 760;
            // Portrait tablets stack copy above the ring, like phones
            var stacked = m || (window.innerHeight > window.innerWidth && W <= 1100);
            var base = m ? 0.62 : clamp(W / 1440, 0.78, 1.15);

            function st(x, y, r, s, b, o) { return { x: x * W, y: y * H, r: r || 0, s: (s == null ? 1 : s) * base, b: b || 0, o: o == null ? 1 : o }; }

            // Act 1 — chaos
            var a1 = m ? {
                // phones: messier, the papers more crooked and piled over each other
                accounts: st(0.64, 0.18, 11), sales: st(0.3, 0.26, -15), comms: st(0.72, 0.38, 13),
                production: st(0.44, 0.43, -8, 0.85, 1.5, 0.5), hr: st(0.27, 0.51, 10), inventory: st(0.72, 0.57, -12)
            } : {
                sales: st(0.21, 0.34, -9), comms: st(0.74, 0.38, 7), accounts: st(0.53, 0.25, 4),
                production: st(0.62, 0.6, -3, 0.85, 1.5, 0.5), hr: st(0.3, 0.43, 5), inventory: st(0.86, 0.6, -6)
            };
            // Load-in: each document arrives from its own direction
            // (brief: Excel from the left, WhatsApp pops up on the right, invoice drops from the top,
            //  production report floats up in the background, attendance slides over sales, inventory on its own)
            ENTRY = {
                sales: { x: -0.35 * W, y: a1.sales.y, r: -30 },
                comms: { x: a1.comms.x, y: a1.comms.y, r: 0, s: a1.comms.s * 0.2 },
                accounts: { x: a1.accounts.x, y: -0.45 * H, r: 28 },
                production: { x: a1.production.x, y: a1.production.y + 0.08 * H, r: 0, s: a1.production.s * 0.8, b: 14 },
                hr: { x: -0.15 * W, y: 1.2 * H, r: -20 },
                inventory: { x: 1.3 * W, y: a1.inventory.y + 0.1 * H, r: 24 }
            };

            // Act 2 — the picture splits across the middle and blurs (the halves carry most of the split)
            var a2 = {};
            names.forEach(function (n) {
                var s = a1[n];
                var push = (s.y < H / 2 ? -1 : 1) * H * 0.05;
                a2[n] = { x: s.x, y: s.y + push, r: s.r * 1.6, s: s.s, b: 9, o: 0.4 };
            });

            // Act 4 — connected ring
            var c4 = stacked ? { x: 0.5 * W, y: 0.66 * H } : { x: 0.67 * W, y: 0.53 * H };
            var R4 = stacked ? Math.min(0.36 * W, 0.22 * H) : Math.min(0.22 * W, 0.33 * H);
            var ang = { sales: -90, inventory: -30, accounts: 30, production: 90, hr: 150, comms: 210 };
            var satAng = { purchase: 0, orders: 60, employees: 180, crm: 240 };
            var a4 = {}, a5 = {};
            var c5 = m ? { x: 0.5 * W, y: 0.42 * H } : { x: 0.5 * W, y: 0.42 * H };
            var R5 = R4 * (stacked ? 1 : 0.84);
            names.forEach(function (n) {
                var p4 = polar(c4.x, c4.y, R4, ang[n]);
                var p5 = polar(c5.x, c5.y, R5, ang[n]);
                a4[n] = { x: p4.x, y: p4.y, r: 0, s: (m ? 0.5 : 0.52) * base, b: 0, o: 1 };
                a5[n] = { x: p5.x, y: p5.y, r: 0, s: (m ? 0.44 : 0.44) * base, b: 0, o: 1 };
            });
            K = [a1, a2, a4, a5];
            measureDocs();

            var s4 = {}, s5 = {};
            satNames.forEach(function (n) {
                // the side pills (Purchase, Employees) are the widest: they sit further out so
                // none of the four touches the hub's ring
                var far = (n === 'purchase' || n === 'employees') ? 1.25 : 1.12;
                s4[n] = polar(c4.x, c4.y, R4 * 0.58 * far, satAng[n]);
                s5[n] = polar(c5.x, c5.y, R5 * 0.6 * far, satAng[n]);
            });
            SATK = [s4, s5];
            HUBK = [{ x: c4.x, y: c4.y, s: 0.75 }, { x: c5.x, y: c5.y, s: 1 }];
        }

        // Which keyframe pair we're between, and how far
        function locate(p) {
            if (p < SEG[0][0]) return { i: 0, t: 0 };
            for (var i = 0; i < SEG.length; i++) {
                var a = SEG[i][0], b = SEG[i][1];
                if (p < a) return { i: i, t: 0 };
                if (p <= b) return { i: i, t: easeInOut((p - a) / (b - a)) };
            }
            return { i: SEG.length - 1, t: 1 };
        }

        function mix(A, B, t) {
            return {
                x: lerp(A.x, B.x, t), y: lerp(A.y, B.y, t), r: lerp(A.r, B.r, t),
                s: lerp(A.s, B.s, t), b: lerp(A.b, B.b, t), o: lerp(A.o, B.o, t)
            };
        }

        // Opening: a near-black screen holds, then the documents arrive one after another
        var introStart = null;
        var HOLD_MS = 900;     // black before anything appears
        var ARRIVE_MS = 950;   // how long each document takes to land
        var delays = { sales: 0, comms: 450, accounts: 900, production: 1300, hr: 1700, inventory: 2100 };
        var INTRO_MS = HOLD_MS + delays.inventory + ARRIVE_MS;
        var bounceOut = function (t) {
            var n = 7.5625, d = 2.75;
            if (t < 1 / d) return n * t * t;
            if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
            if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
            return n * (t -= 2.625 / d) * t + 0.984375;
        };
        var entryEase = { comms: function (t) { return backOut(t); }, accounts: bounceOut };

        function introAmount(n, now) {
            if (reduceMotion) return 1;
            if (introStart === null) return 0;
            var t = clamp((now - introStart - HOLD_MS - delays[n]) / ARRIVE_MS, 0, 1);
            return (entryEase[n] || easeOut)(t);
        }

        function place(el, s) {
            el.style.transform = 'translate3d(' + s.x.toFixed(1) + 'px,' + s.y.toFixed(1) + 'px,0) translate(-50%,-50%) rotate(' + s.r.toFixed(2) + 'deg) scale(' + s.s.toFixed(3) + ')';
            el.style.opacity = s.o.toFixed(3);
            el.style.filter = s.b > 0.2 ? 'blur(' + s.b.toFixed(1) + 'px)' : 'none';
        }

        function setCopy(key, o) {
            var el = copies[key];
            if (!el) return;
            el.style.setProperty('--o', o.toFixed(3));
            el.style.setProperty('--y', ((1 - o) * 22).toFixed(1) + 'px');
            el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
        }

        function render() {
            var rect = section.getBoundingClientRect();
            if (rect.bottom < 0 || rect.top > window.innerHeight) return;
            var now = performance.now();
            // the story ends on the connected ring (act 4): the old closing ring is gone, so the
            // scroll only runs up to where act 4 is fully shown and then hands over to the next section
            var p = sectionProgress(section) * 0.57;
            var loc = locate(p);
            var pos = {};

            // Opens 0.09-0.19, holds, then closes 0.29-0.39: top half up, bottom half down
            var tear = reduceMotion ? 0 : easeInOut(win(p, 0.09, 0.19, 0.29, 0.39));
            var tearOpen = tear > 0.001;
            if (tearOpen) {
                var gap = tear * window.innerHeight * 0.3;
                scene.style.clipPath = scene.style.webkitClipPath = clipA;
                sceneB.style.clipPath = sceneB.style.webkitClipPath = clipB;
                scene.style.transform = 'translate3d(0,' + (-gap).toFixed(1) + 'px,0)';
                sceneB.style.transform = 'translate3d(0,' + gap.toFixed(1) + 'px,0)';
                sceneB.style.visibility = 'visible';
            } else if (sceneB.style.visibility !== 'hidden') {
                scene.style.clipPath = scene.style.webkitClipPath = 'none';
                scene.style.transform = 'none';
                sceneB.style.visibility = 'hidden';
            }
            stage.style.setProperty('--tear', tear.toFixed(3));
            // the opening clutter leaves before the pattern arrives
            stage.style.setProperty('--mess-out', clamp((p - 0.3) / 0.08, 0, 1).toFixed(3));
            // how far each half has moved: the question is shown only inside this opening
            stage.style.setProperty('--gap', (tearOpen ? gap : 0).toFixed(1) + 'px');

            names.forEach(function (n) {
                var A = K[loc.i], B = K[loc.i + 1];
                var a = A[n];
                if (loc.i === 0) {
                    // act 1 blends in from its entry point on load
                    var k = introAmount(n, now);
                    var e = ENTRY[n];
                    a = {
                        x: lerp(e.x, a.x, k), y: lerp(e.y, a.y, k), r: lerp(e.r, a.r, k),
                        s: lerp(e.s == null ? a.s : e.s, a.s, k), b: lerp(e.b == null ? a.b : e.b, a.b, Math.min(k, 1)),
                        o: a.o * Math.min(1, k * 1.6)
                    };
                }
                var s = mix(a, B[n], loc.t);
                pos[n] = { x: s.x, y: s.y + (docOffset[n] || 0) * s.s };
                place(frags[n], s);
                if (tearOpen) place(fragsB[n], s);
            });

            // Satellites + hub only exist once things connect
            var satO = clamp((p - 0.4) / 0.06, 0, 1);
            var t45 = p < SEG[2][0] ? 0 : easeInOut(clamp((p - SEG[2][0]) / (SEG[2][1] - SEG[2][0]), 0, 1));
            satNames.forEach(function (n) {
                var q = { x: lerp(SATK[0][n].x, SATK[1][n].x, t45), y: lerp(SATK[0][n].y, SATK[1][n].y, t45) };
                pos[n] = q;
                sats[n].style.transform = 'translate3d(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + (0.7 + 0.3 * satO).toFixed(3) + ')';
                sats[n].style.opacity = satO.toFixed(3);
            });
            var hubO = clamp((p - 0.38) / 0.08, 0, 1);
            var hs = lerp(HUBK[0].s, HUBK[1].s, t45);
            var hx = lerp(HUBK[0].x, HUBK[1].x, t45), hy = lerp(HUBK[0].y, HUBK[1].y, t45);
            hub.style.transform = 'translate3d(' + hx.toFixed(1) + 'px,' + hy.toFixed(1) + 'px,0) translate(-50%,-50%) scale(' + hs.toFixed(3) + ')';
            hub.style.opacity = hubO.toFixed(3);

            // Wires draw themselves from one end to the other.
            // Card-to-card links follow the ring; card-to-system links bow gently outward.
            // The links draw one after another around the loop (each starts as the last finishes)
            var draw = clamp((p - 0.42) / 0.13, 0, 1);
            var STEP = 0.85;
            var span = 1 + (pairs.length - 1) * STEP;
            pairs.forEach(function (pr, i) {
                var A = pos[pr[0]], B = pos[pr[1]];
                var l = lines[i];
                var d = clamp(draw * span - i * STEP, 0, 1);
                var bothCards = names.indexOf(pr[0]) > -1 && names.indexOf(pr[1]) > -1;
                var path;
                if (bothCards) {
                    var ra = Math.hypot(A.x - hx, A.y - hy), rb = Math.hypot(B.x - hx, B.y - hy);
                    var cross = (A.x - hx) * (B.y - hy) - (A.y - hy) * (B.x - hx);
                    var r = ((ra + rb) / 2).toFixed(1);
                    path = 'M' + A.x.toFixed(1) + ',' + A.y.toFixed(1) + ' A' + r + ',' + r + ' 0 0 ' + (cross > 0 ? 1 : 0) + ' ' + B.x.toFixed(1) + ',' + B.y.toFixed(1);
                } else {
                    var mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
                    var cx = hx + (mx - hx) * 1.18, cy = hy + (my - hy) * 1.18;
                    path = 'M' + A.x.toFixed(1) + ',' + A.y.toFixed(1) + ' Q' + cx.toFixed(1) + ',' + cy.toFixed(1) + ' ' + B.x.toFixed(1) + ',' + B.y.toFixed(1);
                }
                l.setAttribute('d', path);
                l.style.strokeDashoffset = (1 - d).toFixed(3);
                l.style.opacity = d > 0 ? '1' : '0';
            });
            // the four systems link into the logo once the ring has drawn (the story ends at p 0.57)
            var hubDraw = clamp((p - 0.48) / 0.07, 0, 1);
            hubLinks.forEach(function (n, i) {
                var A = pos[n];
                var l = hubLines[i];
                l.setAttribute('x1', A.x.toFixed(1)); l.setAttribute('y1', A.y.toFixed(1));
                l.setAttribute('x2', lerp(A.x, hx, hubDraw).toFixed(1)); l.setAttribute('y2', lerp(A.y, hy, hubDraw).toFixed(1));
                l.style.opacity = hubDraw > 0 ? '1' : '0';
            });

            // Copy
            var intro1 = reduceMotion ? 1 : (introStart === null ? 0 : clamp((now - introStart - INTRO_MS + 300) / 700, 0, 1));
            setCopy('1', Math.min(intro1, 1 - clamp((p - 0.07) / 0.06, 0, 1)));
            // Act 2 pops up out of the opening
            var o2 = reduceMotion ? win(p, 0.15, 0.21, 0.29, 0.34) : win(p, 0.14, 0.19, 0.27, 0.32);
            act2.style.setProperty('--o', o2.toFixed(3));
            act2.style.setProperty('--pop', (0.55 + 0.45 * backOut(o2)).toFixed(3));
            act2.style.visibility = o2 < 0.01 ? 'hidden' : 'visible';
            setCopy('4', clamp((p - 0.42) / 0.05, 0, 1));

            var step = 0;
            SEG.forEach(function (s) { if (p >= (s[0] + s[1]) / 2) step++; });
            var act = ACTS[step];
            if (stage.dataset.act !== String(act)) stage.dataset.act = String(act);
            dots.forEach(function (d, i) { d.classList.toggle('is-on', i === step); });
            stage.classList.toggle('is-moving', p > 0.015);
        }

        // Inventory figures drift on their own while the business is in chaos
        var ticks = $$('[data-tick]', scene);
        var ticksB = $$('[data-tick]', sceneB);
        setInterval(function () {
            if (reduceMotion || Number(stage.dataset.act) > 2) return;
            var r = section.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            ticks.forEach(function (el, i) {
                var base = Number(el.dataset.tick);
                var v = base + Math.round((Math.random() - 0.5) * Math.abs(base) * 0.12);
                el.textContent = (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-IN');
                if (ticksB[i]) ticksB[i].textContent = el.textContent; // both halves show the same sheet
            });
        }, 900);

        layout();
        layoutFns.push(layout);
        renderers.push(render);

        function introLoop() {
            render();
            if (performance.now() - introStart < INTRO_MS + 800) requestAnimationFrame(introLoop);
            else stage.classList.remove('is-intro');
        }
        var startIntro = function () {
            // landing part-way down the page (reload, back button): skip the black hold
            if (sectionProgress(section) > 0.05 || reduceMotion) { HOLD_MS = 0; INTRO_MS = delays.inventory + ARRIVE_MS; }
            introStart = performance.now();
            requestAnimationFrame(introLoop);
        };
        stage.classList.add('is-intro');
        if (document.readyState === 'complete') startIntro(); else window.addEventListener('load', startIntro);
        render();
    })();

    /* ------------------------------------------------------------
       02 · Growth + belief reveals (one orchestrated moment each)
       ------------------------------------------------------------ */
    ['.sol-intro', '#growth', '.belief'].forEach(function (sel) {
        var el = $(sel);
        if (!el) return;
        if (reduceMotion) { el.classList.add('is-in'); return; }
        onceInView(el, function () { el.classList.add('is-in'); }, 0.25);
    });
    // 02 · Solutions: each block reveals on its own (Layout 2's AI section too)
    $$('.sol-block, [data-reveal]').forEach(function (el) {
        if (reduceMotion) { el.classList.add('is-in'); return; }
        onceInView(el, function () { el.classList.add('is-in'); }, 0.12);
    });

    /* ------------------------------------------------------------
       03 · Language — three words become the brand
       ------------------------------------------------------------ */
    (function language() {
        var section = $('#language');
        if (!section) return;
        var title = $('.lang-title', section);
        var words = $$('.lw', section);
        var glyphs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&';
        var starts = [0, 0, 0];         // all three words start flush with the left edge

        function scramble(from, to, t) {
            if (t <= 0) return from;
            if (t >= 1) return to;
            var len = Math.round(lerp(from.length, to.length, t));
            var out = '';
            for (var i = 0; i < len; i++) {
                var settled = i / Math.max(len, 1) < t * 1.15 - 0.1;
                if (settled && to[i] !== undefined) out += to[i];
                else if (to[i] === ' ' || from[i] === ' ') out += ' ';
                else out += glyphs[Math.floor(Math.random() * glyphs.length)];
            }
            return out;
        }

        // Pinned (desktop): progress through the tall section. Not pinned (phones, where the
        // section is only as tall as its content): progress as the section rises up the screen.
        function langProgress() {
            var r = section.getBoundingClientRect();
            var vh = window.innerHeight;
            if (r.height > vh * 1.05) return sectionProgress(section);
            // starts once the whole section is on screen (top at 40%), done as it nears the top
            return clamp((vh * 0.4 - r.top) / (vh * 0.45), 0, 1);
        }

        function render() {
            var p = langProgress();
            var r = section.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            var W = section.clientWidth;
            words.forEach(function (w, i) {
                var t = clamp((p - (0.12 + i * 0.06)) / 0.22, 0, 1);
                if (w.dataset.from !== w.dataset.to) {
                    var txt = scramble(w.dataset.from, w.dataset.to, t);
                    if (w.textContent !== txt) w.textContent = txt;
                    w.classList.toggle('is-logo', t >= 1);
                }
                var x = lerp(starts[i], 0, easeInOut(clamp((p - 0.1) / 0.35, 0, 1))) * W;
                w.style.transform = 'translateX(' + x.toFixed(1) + 'px)';
            });
            var tt = clamp((p - 0.36) / 0.18, 0, 1);
            var tx = scramble(title.dataset.from, title.dataset.to, tt);
            if (title.textContent !== tx) title.textContent = tx;
            section.classList.toggle('is-brand', p > 0.52);
        }
        if (reduceMotion) {
            // no scramble: show the end composition directly once it is reached
            renderers.push(function () {
                var p = langProgress();
                var end = p > 0.5;
                words.forEach(function (w) { w.textContent = end ? w.dataset.to : w.dataset.from; w.classList.toggle('is-logo', end); });
                title.textContent = end ? title.dataset.to : title.dataset.from;
                section.classList.toggle('is-brand', end);
            });
            return;
        }
        renderers.push(render);
    })();

    /* ------------------------------------------------------------
       04 · Possibilities
       ------------------------------------------------------------ */
    // Universal: the industry names fill the whole ring (the letter spacing takes up any gap)
    (function ringFit() {
        var ring = $('#universalRing'), path = $('#ringPath');
        if (!ring || !path) return;
        var text = ring.parentNode;
        function fit() {
            // collapse the line breaks of the markup, so every gap is one space
            text.style.letterSpacing = '0px';
            var probe = text.cloneNode(false);
            probe.textContent = ring.textContent.replace(/\s+/g, ' ').trim() + ' ';
            probe.setAttribute('xml:space', 'preserve');
            probe.style.whiteSpace = 'pre';
            probe.style.visibility = 'hidden';
            text.parentNode.appendChild(probe);
            var len = probe.getComputedTextLength(), n = probe.textContent.length;
            probe.remove();
            if (len && n) text.style.letterSpacing = ((path.getTotalLength() - len) / n - 0.005).toFixed(3) + 'px';
        }
        fit();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    })();

    // Universal: hovering a capability lights its industry on the ring
    (function universal() {
        var list = $('[data-kw-target="universal"]');
        if (!list) return;
        var spans = $$('#universalRing tspan');
        function light(kw) {
            spans.forEach(function (s) { s.classList.toggle('is-hot', kw !== null && s.dataset.kw === kw); });
        }
        $$('li', list).forEach(function (li) {
            li.addEventListener('mouseenter', function () { light(li.dataset.kw); });
            li.addEventListener('focus', function () { light(li.dataset.kw); });
            li.addEventListener('mouseleave', function () { light(null); });
            li.addEventListener('blur', function () { light(null); });
        });
    })();

    // Limitless: a universe that never stops growing. Rings of products (ERP, web apps, mobile apps,
    // stores, dashboards) orbit a glowing core, linked to each other; new rings keep being born at
    // the centre and spread outwards past the edges, so it never runs out. Pointing at a line in the
    // list lights the products of that kind.
    (function limitlessTunnel() {
        var canvas = $('#limTunnel');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        var KINDS = ['ERP', 'Web app', 'Mobile', 'SaaS', 'Store', 'Dashboard'];
        var GROW = 1.55, SPEED = 0.16;               // ring to ring size step; rings born per second
        var W = 0, H = 0, t = 0, clock = 0, last = 0, visible = false, hot = -1;
        var mx = 0, my = 0, tx = 0, ty = 0;           // the core leans a little towards the cursor

        function size() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            W = canvas.clientWidth;
            H = canvas.clientHeight;
            canvas.width = Math.round(W * dpr);
            canvas.height = Math.round(H * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            draw();
        }
        function rrect(x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.arcTo(x + w, y, x + w, y + h, r);
            ctx.arcTo(x + w, y + h, x, y + h, r);
            ctx.arcTo(x, y + h, x, y, r);
            ctx.arcTo(x, y, x + w, y, r);
            ctx.closePath();
        }
        // ring number g (it keeps its number for its whole life, so nothing jumps when a new ring is born)
        function ring(g, cx, cy, base) {
            var r = base * Math.pow(GROW, g - t);
            var n = 3 + ((g % 4) + 4) % 4;
            var dir = g % 2 ? 1 : -1;
            var a0 = g * 1.7 + dir * clock * (0.32 / (1 + 0.15 * (g - t)));
            var pts = [];
            for (var i = 0; i < n; i++) {
                var a = a0 + i / n * Math.PI * 2;
                pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.82, k: ((g * 7 + i) % KINDS.length + KINDS.length) % KINDS.length });
            }
            return { r: r, pts: pts };
        }
        function draw() {
            if (!W) return;
            ctx.clearRect(0, 0, W, H);
            var cx = W / 2 + mx * W * 0.05, cy = H / 2 + my * H * 0.05;
            var base = Math.min(W, H) * 0.09;
            var g0 = Math.floor(t) - 1, rings = [];
            for (var g = g0; g < g0 + 9; g++) rings.push(ring(g, cx, cy, base));
            rings.forEach(function (R, ri) {
                var life = Math.min(1, R.r / (base * 0.9)) * Math.max(0, Math.min(1, (Math.max(W, H) * 0.75 - R.r) / (base * 2)));
                if (life <= 0) return;
                // the orbit
                ctx.globalAlpha = life * 0.22;
                ctx.strokeStyle = '#2dd4bf';
                ctx.lineWidth = 1;
                ctx.setLineDash([2, 6]);
                ctx.beginPath();
                ctx.ellipse(cx, cy, R.r, R.r * 0.82, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                // links to the nearest product on the ring inside
                var inner = rings[ri - 1];
                if (inner) {
                    ctx.globalAlpha = life * 0.35;
                    R.pts.forEach(function (p) {
                        var best = null, bd = 1e9;
                        inner.pts.forEach(function (q) { var d = (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y); if (d < bd) { bd = d; best = q; } });
                        if (!best) return;
                        ctx.beginPath(); ctx.moveTo(best.x, best.y); ctx.lineTo(p.x, p.y); ctx.stroke();
                    });
                }
                // the products
                var s = Math.min(Math.max(R.r * 0.2, 3), 64);
                R.pts.forEach(function (p) {
                    var lit = hot === p.k;
                    var a = life * (lit ? 1 : (hot < 0 ? 0.9 : 0.3));
                    ctx.globalAlpha = a;
                    var w = s * (KINDS[p.k] === 'Mobile' ? 0.62 : 1.25), h = s * (KINDS[p.k] === 'Mobile' ? 1.1 : 0.8);
                    rrect(p.x - w / 2, p.y - h / 2, w, h, Math.min(w, h) * 0.18);
                    ctx.fillStyle = lit ? 'rgba(255,255,255,0.14)' : 'rgba(45,212,191,0.08)';
                    ctx.fill();
                    ctx.strokeStyle = lit ? '#ffffff' : '#2dd4bf';
                    ctx.lineWidth = lit ? 2 : 1.1;
                    ctx.stroke();
                    if (s > 26) {
                        ctx.fillStyle = lit ? '#ffffff' : '#2dd4bf';
                        var fs = Math.min(s * 0.24, 15);
                        ctx.font = '600 ' + fs.toFixed(1) + 'px "Work Sans", sans-serif';
                        ctx.textAlign = 'center';
                        ctx.textBaseline = 'middle';
                        ctx.fillText(KINDS[p.k], p.x, p.y + h / 2 + fs * 0.95);
                        ctx.beginPath(); ctx.moveTo(p.x - w / 2, p.y - h / 2 + h * 0.24); ctx.lineTo(p.x + w / 2, p.y - h / 2 + h * 0.24);
                        ctx.globalAlpha = a * 0.5; ctx.stroke();
                    }
                });
            });
            // the core every ring is born from
            ctx.globalAlpha = 1;
            var pulse = 1 + 0.12 * Math.sin(clock * 2.4);
            var g2 = ctx.createRadialGradient(cx, cy, 0, cx, cy, base * 1.4 * pulse);
            g2.addColorStop(0, 'rgba(45, 212, 191, 0.9)');
            g2.addColorStop(0.18, 'rgba(45, 212, 191, 0.35)');
            g2.addColorStop(1, 'rgba(45, 212, 191, 0)');
            ctx.fillStyle = g2;
            ctx.fillRect(cx - base * 2, cy - base * 2, base * 4, base * 4);
        }
        function frame(now) {
            if (!visible) { last = 0; return; }
            if (last) { var dt = Math.min(now - last, 64) / 1000; t += dt * SPEED; clock += dt; }
            last = now;
            mx += (tx - mx) * 0.05;
            my += (ty - my) * 0.05;
            draw();
            requestAnimationFrame(frame);
        }
        $$('[data-kw-target="limitless"] li').forEach(function (li, i) {
            var on = function () { hot = i; if (reduceMotion) draw(); };
            var no = function () { hot = -1; if (reduceMotion) draw(); };
            li.addEventListener('mouseenter', on);
            li.addEventListener('focus', on);
            li.addEventListener('mouseleave', no);
            li.addEventListener('blur', no);
        });
        size();
        layoutFns.push(size);
        window.addEventListener('load', size);
        if (reduceMotion || !('IntersectionObserver' in window)) return;
        document.addEventListener('mousemove', function (e) {
            if (!visible) return;
            tx = e.clientX / window.innerWidth * 2 - 1;
            ty = e.clientY / window.innerHeight * 2 - 1;
        }, { passive: true });
        new IntersectionObserver(function (entries) {
            var was = visible;
            visible = entries[0].isIntersecting;
            if (visible && !was) requestAnimationFrame(frame);
        }).observe(canvas);
    })();

    // The thinking: a question mark made of the section's questions. The words flow
    // along the curve (from the hook down into the stem) without end; the band draws
    // itself in when the section arrives, and the dot keeps bouncing underneath.
    (function questionMark() {
        var art = $('.think-art');
        var tp = $('#qText');
        if (!art || !tp) return;
        var first = tp.querySelector('tspan');
        var copyLen = 0;
        function measure() { try { copyLen = first.getComputedTextLength(); } catch (e) { copyLen = 0; } }
        measure();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
        var SPEED = 34;       // svg units per second
        var visible = false, raf = 0, last = null, off = 0;
        function tick(ts) {
            if (!visible) { raf = 0; last = null; return; }
            if (last !== null && copyLen > 0) {
                off += Math.min(ts - last, 64) / 1000 * SPEED;
                if (off >= copyLen) off -= copyLen;
            }
            last = ts;
            tp.setAttribute('startOffset', (-off).toFixed(1));
            raf = requestAnimationFrame(tick);
        }
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible) art.classList.add('is-drawn');
            if (visible && !reduceMotion && !raf) raf = requestAnimationFrame(tick);
        }, { threshold: 0.25 }).observe(art);
    })();

    // Limitless holds still on screen for a while (sticky inside a taller wrapper), so there is
    // time to watch the word run before the page moves on.
    (function pinLimitless() {
        var wrap = $('#pinLimitless');
        var art = wrap && $('#limitless', wrap);
        if (!art) return;
        function size() {
            var vh = window.innerHeight;
            var h = art.offsetHeight;
            wrap.style.setProperty('--pin-h', h + 'px');
            // a section taller than the screen sticks with its bottom edge at the screen bottom
            // pin so the whole section shows: if it is taller than the screen, its bottom edge
            // (the last line of the list) sits at the screen bottom
            wrap.style.setProperty('--pin-top', Math.min(0, vh - h) + 'px');
        }
        size();
        window.addEventListener('resize', size);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
    })();

    // Limitless: the word never stops. It glides left on its own, as an endless
    // seamless loop of copies, whether or not the page is scrolling.
    (function limitless() {
        var section = $('#limitless');
        var word = section && $('.anchor-word--run span', section);
        if (!word) return;
        if (reduceMotion) { word.style.setProperty('--run', '0px'); return; }
        var text = word.textContent;
        var COPIES = 4;
        word.innerHTML = '';
        for (var i = 0; i < COPIES; i++) {
            var c = document.createElement('span');
            c.className = 'run-copy';
            c.textContent = text;
            word.appendChild(c);
        }
        var first = word.firstChild;
        var copyW = 0;
        function measure() {
            copyW = first.offsetWidth + parseFloat(getComputedStyle(first).marginRight || 0);
        }
        measure();
        window.addEventListener('resize', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);

        var SPEED = 0.07;       // fraction of the viewport width per second
        var x = 0, last = null, visible = false, raf = 0;
        function tick(ts) {
            if (!visible) { raf = 0; last = null; return; }
            if (last !== null) {
                x -= Math.min(ts - last, 64) / 1000 * SPEED * window.innerWidth;
                if (copyW > 0) while (x <= -copyW) x += copyW;
            }
            last = ts;
            word.style.setProperty('--run', x.toFixed(1) + 'px');
            raf = requestAnimationFrame(tick);
        }
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(tick);
        }).observe(section);
    })();

    // Unconventional: letters knocked out of line
    (function unconventional() {
        var word = $('[data-jumble]');
        if (!word) return;
        var text = word.textContent;
        word.textContent = '';
        var rot = [-14, 9, -4, 18, -10, 6, -20, 12, -6, 15, -12, 4, -16, 10];
        var off = [0.06, -0.12, 0.1, -0.04, 0.14, -0.1, 0.02, -0.14, 0.08, -0.06, 0.12, -0.02, 0.1, -0.08];
        text.split('').forEach(function (ch, i) {
            var s = document.createElement('span');
            s.className = 'jl';
            s.textContent = ch;
            s.style.setProperty('--jr', rot[i % rot.length] + 'deg');
            s.style.setProperty('--jy', off[i % off.length] + 'em');
            word.appendChild(s);
        });
        painter(word);
    })();

    // A stick-figure painter at the end of the line, painting at an easel.
    // The brush follows the stroke exactly: each frame the hand is solved
    // (two-bone IK) to the point the paint has reached on the canvas.
    // Click him or his canvas and he loses his temper: "DON'T YOU DARE TO INTERRUPT MY CODE",
    // throws the brush, palette and easel away, sits down to sulk, then gets
    // back up and starts painting again.
    function painter(word) {
        var wrap = document.createElement('span');
        wrap.className = 'painter';
        wrap.setAttribute('aria-hidden', 'true');
        wrap.innerHTML =
            '<svg viewBox="0 0 220 200" focusable="false">' +
                '<line class="painter-ground" x1="20" y1="192" x2="210" y2="192"/>' +
                '<g class="painter-easel">' +
                    '<line x1="152" y1="30" x2="124" y2="192"/><line x1="152" y1="30" x2="182" y2="192"/><line x1="152" y1="30" x2="156" y2="192"/>' +
                    '<rect class="painter-canvas-edge" x="114" y="43" width="80" height="92" rx="2"/>' +
                    '<rect class="painter-canvas" x="112" y="40" width="80" height="92" rx="2"/>' +
                    '<line class="painter-ledge" x1="106" y1="135" x2="198" y2="135"/>' +
                    '<path class="painter-paint" d=""/>' +
                '</g>' +
                '<g class="painter-man">' +
                    '<g class="painter-headg">' +
                        '<path class="painter-beret" d="M64 60 Q66 46 80 46 Q93 47 92 58 Q80 54 64 60 Z"/><circle class="painter-beret" cx="80" cy="44" r="2.4"/>' +
                        '<circle class="painter-head" cx="78" cy="68" r="11"/>' +
                        '<g class="painter-face">' +
                            '<line x1="71" y1="63" x2="77" y2="66"/><line x1="85" y1="63" x2="79" y2="66"/>' +
                            '<path d="M73 75 Q78 71 83 75"/>' +
                        '</g>' +
                    '</g>' +
                    '<line class="painter-torso"/>' +
                    '<polyline class="painter-leg"/><polyline class="painter-leg"/>' +
                    '<polyline class="painter-backarm"/>' +
                    '<g class="painter-pal">' +
                        '<ellipse class="painter-palette" cx="42" cy="104" rx="13" ry="8"/>' +
                        '<circle class="painter-dab is-mint" cx="37" cy="102" r="2.4"/><circle class="painter-dab is-coral" cx="44" cy="100" r="2.4"/><circle class="painter-dab is-white" cx="48" cy="106" r="2.2"/>' +
                    '</g>' +
                    '<polyline class="painter-arm"/>' +
                    '<g class="painter-brushg">' +
                        '<line class="painter-brush" x1="120" y1="100" x2="132" y2="96"/>' +
                        '<circle class="painter-tip" cx="132" cy="96" r="2.6"/>' +
                    '</g>' +
                '</g>' +
                '<g class="painter-bubble">' +
                    '<path d="M-8 -50 H178 Q184 -50 184 -44 V-4 Q184 2 178 2 H86 L74 14 L74 2 H-8 Q-14 2 -14 -4 V-44 Q-14 -50 -8 -50 Z"/>' +
                    '<text x="85" y="-30">DON’T YOU DARE TO<tspan x="85" dy="21">INTERRUPT MY CODE!</tspan></text>' +
                '</g>' +
                // a generous invisible target, so the click lands on him or the board
                '<rect class="painter-hit" x="22" y="26" width="180" height="168"/>' +
            '</svg>';
        word.appendChild(wrap);

        var svg = wrap.firstChild;
        var q = function (s) { return svg.querySelector(s); };
        var paint = q('.painter-paint');
        var arm = q('.painter-arm');
        var brush = q('.painter-brush');
        var tip = q('.painter-tip');
        var headG = q('.painter-headg');
        var torso = q('.painter-torso');
        var legs = svg.querySelectorAll('.painter-leg');
        var backArm = q('.painter-backarm');
        var pal = q('.painter-pal');
        var brushG = q('.painter-brushg');
        var easel = q('.painter-easel');
        var bubble = q('.painter-bubble');
        var hit = q('.painter-hit');

        // what he paints: the Mona Lisa, as a line drawing (veil and hair, face, smile,
        // shoulders, folded hands, and the winding landscape behind her)
        var ART = [
            'M140 64 C140 50 164 50 164 64 ' +                                 // veil over the head
            'M152 54 C141 54 140 64 141 70 C142 80 147 84 152 84 C157 84 162 80 163 70 C164 64 163 54 152 54 ' + // face
            'M141 62 C137 76 135 90 131 102 M163 62 C167 76 169 90 173 102 ' +  // long hair
            'M146 66 L150 66 M154 66 L158 66 ' +                                // eyes
            'M152 67 L151 73 L153 73 M148 77 Q152 79.5 156 77 ' +               // nose and the smile
            'M146 84 C138 90 126 96 121 110 L119 132 M158 84 C166 90 178 96 183 110 L185 132 ' + // shoulders
            'M144 94 Q152 100 160 94 ' +                                        // neckline
            'M134 121 C145 114 158 116 169 121 M138 127 C149 121 160 123 172 128 ' + // folded hands
            'M114 76 C121 71 127 79 135 73 M169 73 C176 79 183 71 190 76'      // landscape
        ];
        var STARTS = [{ x: 140, y: 64 }];
        var A = 30, B = 30, BR = 13;  // upper arm, forearm, brush length
        var DRAW = 7000, HOLD = 2200, WIPE = 800, REST = 600;
        var CYCLE = DRAW + HOLD + WIPE + REST;
        var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        // Two poses; the figure moves between them (head is the centre of the head circle)
        var STAND = {
            head: [78, 68], neck: [78, 79], hip: [76, 136], shoulder: [77, 92],
            kneeL: [69, 163], footL: [62, 190], kneeR: [84, 163], footR: [92, 190],
            bElbow: [60, 112], bHand: [48, 104]
        };
        var SIT = {   // sulking on the floor, knees up, arms resting on them
            head: [72, 120], neck: [73, 131], hip: [70, 186], shoulder: [73, 143],
            kneeL: [93, 166], footL: [104, 190], kneeR: [99, 169], footR: [112, 190],
            bElbow: [84, 160], bHand: [94, 164]
        };

        var ease = function (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; };
        var lerp = function (a, b, t) { return a + (b - a) * t; };
        var clamp01 = function (v) { return Math.max(0, Math.min(1, v)); };
        var pt = function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); };
        function mixPose(a, b, t) {
            var o = {};
            Object.keys(a).forEach(function (k) { o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)]; });
            return o;
        }

        var shoulder = STAND.shoulder;
        function setPose(P, bob, shake) {
            var hx = P.head[0] - 78 + (shake || 0), hy = P.head[1] - 68 + (bob || 0);
            headG.setAttribute('transform', 'translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ')');
            torso.setAttribute('x1', P.neck[0].toFixed(1)); torso.setAttribute('y1', P.neck[1].toFixed(1));
            torso.setAttribute('x2', P.hip[0].toFixed(1)); torso.setAttribute('y2', P.hip[1].toFixed(1));
            legs[0].setAttribute('points', pt(P.hip) + ' ' + pt(P.kneeL) + ' ' + pt(P.footL));
            legs[1].setAttribute('points', pt(P.hip) + ' ' + pt(P.kneeR) + ' ' + pt(P.footR));
            backArm.setAttribute('points', pt(P.shoulder) + ' ' + pt(P.bElbow) + ' ' + pt(P.bHand));
            shoulder = P.shoulder;
        }

        var art = -1, len = 0, idle = { x: 118, y: 120 };
        function setArt(i) {
            art = i;
            paint.setAttribute('d', ART[i]);
            len = paint.getTotalLength();
            paint.style.strokeDasharray = len + ' ' + len;
        }

        var lastTip = { x: 132, y: 96 };
        function reach(px, py, bob) {
            var sx = shoulder[0], sy = shoulder[1] + bob;
            // the brush points away from the shoulder; the hand holds its far end
            var dx = px - sx, dy = py - sy, d = Math.hypot(dx, dy) || 1;
            var hx = px - dx / d * BR, hy = py - dy / d * BR;
            var hdx = hx - sx, hdy = hy - sy;
            var hd = Math.min(Math.hypot(hdx, hdy), A + B - 0.01);
            var base = Math.atan2(hdy, hdx);
            var bend = Math.acos(Math.max(-1, Math.min(1, (A * A + hd * hd - B * B) / (2 * A * hd))));
            var ex = sx + Math.cos(base + bend) * A, ey = sy + Math.sin(base + bend) * A; // elbow drops below
            var hx2 = sx + Math.cos(base) * hd, hy2 = sy + Math.sin(base) * hd;
            var bx = hx2 + dx / d * BR, by = hy2 + dy / d * BR;
            arm.setAttribute('points', sx + ',' + sy + ' ' + ex.toFixed(1) + ',' + ey.toFixed(1) + ' ' + hx2.toFixed(1) + ',' + hy2.toFixed(1));
            brush.setAttribute('x1', hx2.toFixed(1)); brush.setAttribute('y1', hy2.toFixed(1));
            brush.setAttribute('x2', bx.toFixed(1)); brush.setAttribute('y2', by.toFixed(1));
            tip.setAttribute('cx', bx.toFixed(1)); tip.setAttribute('cy', by.toFixed(1));
            lastTip = { x: bx, y: by };
        }

        // ---------- painting ----------
        function drawPainting(now) {
            var cycle = Math.floor(now / CYCLE);
            var t = now - cycle * CYCLE;
            if (cycle % ART.length !== art) setArt(cycle % ART.length);
            var bob = Math.sin(now / 260) * 1.2;
            var p, drawn;
            if (t < DRAW) {
                drawn = ease(t / DRAW) * len;
                p = paint.getPointAtLength(drawn);
                paint.style.opacity = 1;
            } else if (t < DRAW + HOLD) {
                drawn = len;
                // step back to admire it
                var k = Math.sin(((t - DRAW) / HOLD) * Math.PI);
                var end = paint.getPointAtLength(len);
                p = { x: lerp(end.x, idle.x, k), y: lerp(end.y, idle.y + 4, k) };
                paint.style.opacity = 1;
            } else {
                drawn = len;
                var w = Math.min(1, (t - DRAW - HOLD) / WIPE);
                paint.style.opacity = 1 - w;
                // brush drifts back to the start of the next picture
                var nextStart = STARTS[(cycle + 1) % ART.length];
                var m = ease(Math.min(1, (t - DRAW - HOLD) / (WIPE + REST)));
                var end2 = paint.getPointAtLength(len);
                p = { x: lerp(end2.x, nextStart.x, m), y: lerp(end2.y, nextStart.y, m) };
            }
            paint.style.strokeDashoffset = (len - drawn).toFixed(1);
            setPose(STAND, bob, 0);
            reach(p.x, p.y, bob);
        }

        // ---------- the tantrum ----------
        // 0-600 angry: head shakes, face scowls, bubble pops up
        // 600-1500 throws: brush flies right, palette flies left, the easel topples
        // 1500-2300 sits down; 2300-5600 sulks (bubble fades); 5600-6700 gets up, things come back
        var T_ANGRY = 600, T_THROW = 1500, T_SIT = 2300, T_SULK = 5600, T_END = 6700;
        var fly = null;   // brush/arm state captured at the moment of the click
        function setFly(g, dx, dy, rot, cx, cy, o) {
            g.setAttribute('transform', 'translate(' + dx.toFixed(1) + ' ' + dy.toFixed(1) + ') rotate(' + rot.toFixed(1) + ' ' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ')');
            g.style.opacity = o.toFixed(3);
        }
        function arc(t, vx, vy) { return { x: vx * t, y: vy * t + 260 * t * t }; } // simple throw with gravity

        function drawTantrum(t) {
            wrap.classList.add('is-angry');
            // body: stand, then sit, then stand again
            var sitK = t < T_THROW ? 0 : t < T_SIT ? ease((t - T_THROW) / (T_SIT - T_THROW))
                : t < T_SULK ? 1 : 1 - ease(clamp01((t - T_SULK) / 700));
            var shake = t < T_ANGRY ? Math.sin(t / 22) * 2.2 : 0;
            var huff = t > T_SIT && t < T_SULK ? Math.sin(t / 380) * 1.2 : 0;
            var P = mixPose(STAND, SIT, sitK);
            setPose(P, huff, shake);
            wrap.classList.toggle('is-sulking', sitK > 0.5);

            // front arm: fist up while shouting, a big throwing swing, then down onto the knee
            var S = P.shoulder, hand;
            if (t < T_ANGRY) {
                var k = ease(clamp01(t / 250));
                hand = [lerp(fly.hand[0], S[0] + 16, k), lerp(fly.hand[1], S[1] - 40 + Math.sin(t / 40) * 3, k)];
            } else if (t < T_THROW) {
                var s2 = ease(clamp01((t - T_ANGRY) / 350));
                hand = [lerp(S[0] + 16, S[0] + 52, s2), lerp(S[1] - 40, S[1] - 6, s2)];
            } else {
                var down = clamp01((t - T_THROW) / (T_SIT - T_THROW));
                hand = [lerp(S[0] + 50, P.kneeL[0] + 2, ease(down)), lerp(S[1] - 6, P.kneeL[1] + 2, ease(down))];
            }
            var elbow = [lerp(S[0], hand[0], 0.5) + 2, lerp(S[1], hand[1], 0.5) + 12];
            arm.setAttribute('points', pt(S) + ' ' + pt(elbow) + ' ' + pt(hand));

            // the brush stays in the fist until the swing lets it go, then flies off to the right
            var BACK = t >= T_SULK ? clamp01((t - T_SULK - 300) / 600) : 0;   // things fade back at the end
            if (t < T_ANGRY + 200) {
                setFly(brushG, hand[0] - fly.hand[0], hand[1] - fly.hand[1], 0, fly.hand[0], fly.hand[1], 1);
            } else if (t < T_SULK) {
                var ft = (t - T_ANGRY - 200) / 1000;
                var a1 = arc(ft, 260, -230);
                setFly(brushG, hand[0] - fly.hand[0] + a1.x, a1.y + (hand[1] - fly.hand[1]), ft * 720, fly.hand[0], fly.hand[1], clamp01(1 - ft * 1.4));
            } else {
                setFly(brushG, 0, 0, 0, 0, 0, BACK);
            }
            // the palette goes the other way
            if (t < T_ANGRY + 300) {
                setFly(pal, 0, 0, 0, 42, 104, 1);
            } else if (t < T_SULK) {
                var pt2 = (t - T_ANGRY - 300) / 1000;
                var a2 = arc(pt2, -240, -200);
                setFly(pal, a2.x, a2.y, -pt2 * 540, 42, 104, clamp01(1 - pt2 * 1.5));
            } else {
                setFly(pal, 0, 0, 0, 42, 104, BACK);
            }
            // a shove topples the easel over backwards
            if (t < T_ANGRY + 150) {
                setFly(easel, 0, 0, 0, 190, 192, 1);
            } else if (t < T_SULK) {
                var et = clamp01((t - T_ANGRY - 150) / 650);
                setFly(easel, et * 24, 0, Math.pow(et, 2) * 82, 192, 192, clamp01(1 - (t - T_THROW) / 500));
            } else {
                setFly(easel, 0, 0, 0, 190, 192, BACK);
                if (BACK === 0) paint.style.opacity = 0;
            }
            // the angry speech bubble
            var bIn = clamp01((t - 120) / 220), bOut = clamp01((t - 3800) / 400);
            var bs = t < 340 ? 0.4 + 0.6 * ease(bIn) + Math.sin(bIn * Math.PI) * 0.15 : 1;
            bubble.style.opacity = (bIn * (1 - bOut)).toFixed(3);
            bubble.setAttribute('transform', 'translate(' + ((P.head[0] - 78) + shake).toFixed(1) + ' ' + (P.head[1] - 68).toFixed(1) + ') scale(' + bs.toFixed(3) + ')');
        }

        if (reduce) { setArt(0); setPose(STAND, 0, 0); paint.style.strokeDashoffset = 0; var e0 = paint.getPointAtLength(len); reach(e0.x, e0.y, 0); return; }

        var visible = false, t0 = null, raf = 0, angryAt = null;
        function loop(ts) {
            if (!visible) { raf = 0; return; }
            if (t0 === null) t0 = ts;
            if (angryAt !== null) {
                var at = ts - angryAt;
                if (at < T_END) {
                    drawTantrum(at);
                } else {
                    // calm again: clear the throw transforms and start a fresh picture
                    angryAt = null;
                    wrap.classList.remove('is-angry', 'is-sulking');
                    [brushG, pal, easel].forEach(function (g) { g.removeAttribute('transform'); g.style.opacity = ''; });
                    bubble.style.opacity = 0;
                    t0 = ts;
                    art = -1;
                    drawPainting(0);
                }
            } else {
                drawPainting(ts - t0);
            }
            raf = requestAnimationFrame(loop);
        }

        hit.addEventListener('click', function () {
            if (angryAt !== null) return;          // already sulking
            var b = brush;
            fly = { hand: [parseFloat(b.getAttribute('x1')), parseFloat(b.getAttribute('y1'))] };
            angryAt = performance.now();
            if (!raf && visible) raf = requestAnimationFrame(loop);
        });

        setArt(0);
        drawPainting(0);
        bubble.style.opacity = 0;
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(loop);
        }).observe(wrap);
    }

    /* ------------------------------------------------------------
       05 · Undefined
       ------------------------------------------------------------ */
    (function undefinedField() {
        var section = $('#undefined');
        if (!section) return;
        var word = $('#undefWord');
        var form = $('#undefForm');
        var box = $('#undefInput');
        var rv = 0;
        var full = word.dataset.word;

        function typeWord() {
            if (reduceMotion) { word.textContent = full; return; }
            var i = 0;
            var step = function () {
                word.textContent = full.slice(0, ++i);
                if (i < full.length) setTimeout(step, 95 + Math.random() * 70);
            };
            step();
        }
        // the section is taller than the screen now: start typing when its pinned stage is in view
        onceInView($('.undef-sticky', section) || section, typeWord, 0.5);

        // the box types example ideas by itself until the visitor starts writing
        var ideas = [
            'My stock never matches the sheet…',
            'Orders come on WhatsApp and some get missed…',
            'I hear about late payments too late…',
            'My team calls me for every small thing…',
            'I can’t see today’s numbers until next week…'
        ];
        var n = 0, at = 0, back = false;
        function example() {
            if (box.value || document.activeElement === box) { box.placeholder = 'Tell me in your own words…'; at = 0; back = false; setTimeout(example, 600); return; }
            if (rv < 0.5) { setTimeout(example, 400); return; }
            var s = ideas[n % ideas.length], wait = back ? 18 : 42;
            if (!back) { if (++at >= s.length) { back = true; wait = 1900; } }
            else { at -= 2; if (at <= 0) { at = 0; back = false; n++; } }
            box.placeholder = s.slice(0, at);
            setTimeout(example, wait);
        }
        if (reduceMotion) box.placeholder = ideas[0]; else { box.placeholder = ''; example(); }

        // Step 1: only the word and its cursor on white. Step 2 (scrolling on): the word steps
        // back and the section's content rises in below it.
        renderers.push(function () {
            var r = section.getBoundingClientRect();
            if (r.bottom < 0 || r.top > window.innerHeight) return;
            rv = reduceMotion ? 1 : clamp((sectionProgress(section) - 0.42) / 0.22, 0, 1);
            rv = rv < 0.5 ? 2 * rv * rv : 1 - Math.pow(-2 * rv + 2, 2) / 2;
            section.style.setProperty('--rv', rv.toFixed(3));
            section.classList.toggle('is-open', rv > 0.5);
        });
        // reaching the box with the keyboard brings it on screen
        form.addEventListener('focusin', function () {
            if (rv < 0.9) window.scrollTo({ top: section.getBoundingClientRect().bottom + window.pageYOffset - window.innerHeight - 2, behavior: 'instant' });
        });
        box.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || e.shiftKey || e.isComposing) return;
            e.preventDefault();
            send();
        });
        form.addEventListener('submit', function (e) { e.preventDefault(); send(); });
        // opened from here the pop-up talks about the idea; opened from the menu it has its own words again
        var popup = $('#demoContactForm');
        var tag = $('.demo-modal-eyebrow'), ask = $('#demoContactForm textarea[name="message"]');
        ask = ask && ask.parentNode.querySelector('span');
        var own = [tag && tag.textContent, ask && ask.textContent];
        function words(a, b) { if (tag) tag.textContent = a; if (ask) ask.textContent = b; }
        document.addEventListener('click', function (e) {
            if (e.target.closest && e.target.closest('[data-demo-modal-open]')) words(own[0], own[1]);
        });
        if (popup) popup.addEventListener('reset', function () { box.value = ''; });   // sent
        // the idea goes into the message of the contact pop-up
        function send() {
            var idea = box.value.trim();
            if (!idea) { box.focus(); return; }
            var opener = $('#scheduleDemoBtn'), msg = $('#demoContactForm textarea[name="message"]');
            if (opener && msg) {
                opener.click();
                msg.value = idea;
                words('I am listening', 'What slows you down');
                box.blur();
                setTimeout(function () { if (document.activeElement === document.body) popup.querySelector('input[name="name"]').focus(); }, 400);
            }
            else window.location.href = 'contact?idea=' + encodeURIComponent(idea);
        }
    })();

    /* ------------------------------------------------------------
       Unconventional, Universal, Limitless: presented like Undefined. Each section is held on
       screen (sticky stage in a taller wrapper, built here). First only its big word, in the
       middle; scrolling on, the word steps back to its place and the details rise in. Details
       taller than the screen then scroll up inside the stage. (Reduced motion: plain sections.)
       ------------------------------------------------------------ */
    (function riseSections() {
        if (reduceMotion) return;
        ['#unconventional', '#universal', '#limitless'].forEach(function (id) {
            var art = $(id);
            var word = art && $('.anchor-word', art);
            if (!word) return;
            var wrap = document.createElement('div');
            var stage = document.createElement('div');
            wrap.className = 'rise';
            stage.className = 'rise-stage';
            art.parentNode.insertBefore(wrap, art);
            wrap.appendChild(stage);
            stage.appendChild(art);

            var phone = window.matchMedia('(max-width: 760px)').matches;
            var HOLD = phone ? 0.2 : 0.5, REVEAL = phone ? 0.4 : 0.5, END = phone ? 0.15 : 0.35;   // in screens of scrolling
            var vh = 0, extra = 0, dx = 0, dy = 0, big = 1, wc = 0;

            function measure() {
                vh = stage.clientHeight;
                word.style.transform = 'none';
                var a = art.getBoundingClientRect(), w = word.getBoundingClientRect();
                var range = document.createRange();
                range.selectNodeContents($('.lim-word', word) || word);
                var t = range.getBoundingClientRect();
                var pad = parseFloat(getComputedStyle(art).paddingLeft) || 0;
                var painter = $('.painter', word);
                var right = painter ? painter.getBoundingClientRect().right : t.right;
                var wide = Math.max(1, right - t.left);
                big = clamp((a.width - 2 * pad) / wide, 1, 1.75);
                dx = pad - (t.left - a.left);
                wc = w.top - a.top + w.height / 2;
                dy = vh / 2 - wc;
                word.style.transformOrigin = (t.left - w.left).toFixed(1) + 'px 50%';
                extra = Math.max(0, art.offsetHeight - vh);
                wrap.style.height = Math.round(vh * (1 + HOLD + REVEAL + END) + extra) + 'px';
            }

            function render() {
                var r = wrap.getBoundingClientRect();
                if (r.bottom < -50 || r.top > window.innerHeight + 50) return;
                var s = clamp(-r.top, 0, r.height - vh);
                var rv = easeInOut(clamp((s - vh * HOLD) / (vh * REVEAL), 0, 1));
                var k = 1 - rv;
                var body = clamp((rv - 0.6) / 0.4, 0, 1);   // the word moves off first, then the details
                // phones: while the section is still coming up, keep the word in the middle of the screen
                var dyNow = (phone && r.top > 0) ? Math.max(window.innerHeight / 2 - r.top, wc) - wc : dy;
                word.style.transform = 'translate(' + (dx * k).toFixed(1) + 'px,' + (dyNow * k).toFixed(1) + 'px) scale(' + (1 + (big - 1) * k).toFixed(4) + ')';
                wrap.style.setProperty('--rv', body.toFixed(3));
                wrap.classList.toggle('is-open', body > 0.5);
                var up = clamp(s - vh * (HOLD + REVEAL), 0, extra);
                art.style.transform = up ? 'translate3d(0,' + (-up).toFixed(1) + 'px,0)' : 'none';
            }

            function layout() { measure(); render(); }

            // keyboard: reaching something in the details scrolls the page to where it shows
            art.addEventListener('focusin', function (e) {
                if (!e.target.matches(':focus-visible')) return;
                var top = wrap.getBoundingClientRect().top + window.scrollY;
                var at = e.target.getBoundingClientRect().bottom - art.getBoundingClientRect().top;
                window.scrollTo(0, top + vh * (HOLD + REVEAL) + clamp(at - vh * 0.8, 0, extra) + 2);
            });

            layout();
            if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
            window.addEventListener('load', layout);
            layoutFns.push(layout);
            renderers.push(render);
        });
    })();

    /* ------------------------------------------------------------
       05 · Thinking — the question nearest the centre is lit
       ------------------------------------------------------------ */
    (function thinking() {
        var qs = $$('.q');
        if (!qs.length) return;
        renderers.push(function () {
            var mid = window.innerHeight / 2;
            var best = null, bestD = Infinity;
            qs.forEach(function (q) {
                var r = q.getBoundingClientRect();
                var d = Math.abs(r.top + r.height / 2 - mid);
                if (d < bestD) { bestD = d; best = q; }
            });
            qs.forEach(function (q) { q.classList.toggle('is-active', q === best); });
        });
    })();

    /* ------------------------------------------------------------
       07 · Voices — an unfolding list (no pinning)
       The reviews sit in a normal list. Until the list comes up the screen,
       each one is folded up behind the review above it, a little smaller, with
       only its bottom edge peeking out. As a review's own place scrolls into
       the lower part of the screen it slides down into that place at full
       size. Earlier reviews are never moved away. The photo drifts slowly.
       ------------------------------------------------------------ */
    (function voices() {
        var section = $('#perspective');
        var deck = $('#voicesDeck');
        if (!section || !deck) return;
        var cards = $$('.voice', deck);
        var bg = $('.voices-bg', section);
        var GAP = 8, PEEK = 10, SHRINK = 0.07;
        var natural = [], heights = [];

        function layout() {
            // measure each review's own place with all movement removed
            cards.forEach(function (c) { c.style.transform = 'none'; });
            var base = deck.getBoundingClientRect().top;
            natural = cards.map(function (c) { return c.getBoundingClientRect().top - base; });
            heights = cards.map(function (c) { return c.offsetHeight; });
        }

        function render() {
            var r = section.getBoundingClientRect();
            var vh = window.innerHeight;
            if (r.bottom < 0 || r.top > vh) return;
            if (bg && !reduceMotion) {
                // the photo scrolls with the section, a little slower than the page
                var sp = clamp((vh - r.top) / (vh + r.height), 0, 1);
                bg.style.transform = 'translate3d(0,' + ((0.5 - sp) * r.height * 0.14).toFixed(1) + 'px,0)';
            }
            var deckTop = deck.getBoundingClientRect().top;
            var prevTop = 0, prevBottom = 0, depth = 0;
            cards.forEach(function (card, i) {
                var h = heights[i];
                if (i === 0) {
                    card.style.transform = 'none';
                    card.style.zIndex = '100';
                    prevTop = natural[0];
                    prevBottom = natural[0] + h;
                    return;
                }
                // how far this review has unfolded: its own place entering the lower screen
                var placeOnScreen = deckTop + natural[i];
                var u = reduceMotion ? 1 : easeInOut(clamp((vh * 0.98 - placeOnScreen) / (vh * 0.38), 0, 1));
                depth = depth * u + (1 - u);                    // folded reviews stack up their shrink
                var s = 1 - SHRINK * depth;
                var hs = h * s;
                var folded = prevBottom + PEEK - hs;             // tucked behind, bottom edge peeking
                var open = prevBottom + GAP;
                var top = folded + (open - folded) * u;
                card.style.transform = 'translate3d(0,' + (top - natural[i]).toFixed(1) + 'px,0) scale(' + s.toFixed(4) + ')';
                card.style.zIndex = String(100 - i);             // the review above covers the next
                card.classList.toggle('is-behind', u < 0.6);
                prevTop = top;
                prevBottom = top + hs;
            });
        }

        layout();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { layout(); render(); });
        layoutFns.push(layout);
        renderers.push(render);
        render();
    })();

    /* ------------------------------------------------------------
       01 · Universal: a turning dotted Earth. Continents are drawn as dots
       (coarse outlines sampled on a lat/lon grid); planes fly great-circle
       routes between cities on different continents, leaving dotted trails.
       ------------------------------------------------------------ */
    (function earth() {
        var canvas = document.getElementById('globeEarth');
        if (!canvas || !canvas.getContext) return;
        var ctx = canvas.getContext('2d');
        var D2R = Math.PI / 180;

        // Coarse continent outlines, [lon, lat]
        var LAND = [
            // North America
            [[-165, 66], [-160, 71], [-130, 70], [-100, 73], [-80, 73], [-65, 62], [-55, 50], [-67, 45], [-70, 41], [-76, 35], [-81, 25], [-83, 29], [-90, 29], [-97, 26], [-97, 20], [-90, 16], [-84, 10], [-79, 8], [-86, 13], [-95, 15], [-105, 20], [-110, 24], [-115, 31], [-120, 34], [-124, 40], [-124, 48], [-133, 55], [-150, 60], [-160, 58], [-165, 62]],
            // Greenland
            [[-55, 60], [-45, 60], [-20, 70], [-20, 82], [-40, 83], [-60, 80], [-72, 77], [-56, 70]],
            // South America
            [[-80, 9], [-72, 12], [-60, 10], [-50, 0], [-35, -5], [-35, -10], [-40, -22], [-48, -26], [-53, -34], [-58, -38], [-65, -42], [-66, -55], [-72, -52], [-74, -40], [-71, -30], [-71, -18], [-76, -14], [-81, -5], [-80, 1]],
            // Europe
            [[-10, 36], [-9, 43], [-2, 44], [-5, 48], [2, 51], [5, 53], [8, 57], [5, 62], [12, 66], [20, 70], [30, 71], [40, 68], [45, 66], [60, 68], [60, 50], [50, 45], [40, 42], [30, 41], [26, 38], [23, 36], [20, 40], [16, 38], [12, 44], [8, 44], [3, 43], [0, 38], [-6, 36]],
            // Great Britain
            [[-6, 50], [2, 51], [0, 55], [-3, 59], [-6, 57], [-5, 54]],
            // Africa
            [[-17, 21], [-16, 14], [-8, 5], [5, 4], [9, 4], [10, -2], [13, -10], [12, -18], [16, -29], [20, -35], [27, -34], [33, -26], [35, -20], [40, -15], [40, -5], [44, 0], [51, 11], [43, 12], [38, 18], [33, 28], [32, 31], [20, 32], [10, 37], [0, 36], [-9, 33], [-13, 27]],
            // Madagascar
            [[44, -25], [47, -25], [50, -15], [49, -12], [44, -17]],
            // Asia
            [[30, 41], [40, 42], [50, 45], [60, 50], [60, 68], [70, 73], [90, 76], [110, 77], [130, 72], [150, 72], [170, 70], [180, 68], [178, 63], [163, 58], [157, 51], [143, 47], [140, 40], [130, 35], [122, 30], [121, 23], [110, 20], [108, 12], [105, 9], [102, 13], [100, 8], [103, 1], [98, 8], [98, 16], [94, 17], [90, 22], [85, 20], [80, 15], [78, 8], [73, 17], [70, 22], [66, 25], [57, 25], [56, 27], [50, 30], [48, 29], [51, 25], [56, 23], [59, 22], [55, 17], [45, 13], [43, 15], [39, 22], [35, 28], [34, 31], [36, 36]],
            // Japan
            [[130, 31], [135, 34], [140, 36], [142, 40], [142, 45], [140, 42], [136, 36], [131, 34]],
            // Borneo, Sumatra, New Guinea
            [[109, 1], [115, 5], [119, 6], [118, 1], [116, -4], [110, -3]],
            [[95, 5], [98, 4], [106, -6], [102, -5], [96, 2]],
            [[131, -1], [141, -3], [150, -10], [142, -9], [135, -4]],
            // Australia
            [[114, -22], [122, -18], [130, -12], [137, -12], [137, -16], [142, -11], [146, -19], [153, -25], [151, -34], [145, -38], [138, -35], [131, -31], [124, -34], [115, -34], [113, -26]],
            // New Zealand
            [[172, -34], [178, -38], [174, -41], [167, -46], [172, -41]]
        ];

        function inPoly(lon, lat, poly) {
            var inside = false;
            for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
                var xi = poly[i][0], yi = poly[i][1], xj = poly[j][0], yj = poly[j][1];
                if ((yi > lat) !== (yj > lat) && lon < (xj - xi) * (lat - yi) / (yj - yi) + xi) inside = !inside;
            }
            return inside;
        }

        // Land dots on an even grid (longitude step widens toward the poles)
        var dots = [];
        for (var lat = -56; lat <= 80; lat += 2.6) {
            var step = 2.6 / Math.max(0.2, Math.cos(lat * D2R));
            for (var lon = -180; lon < 180; lon += step) {
                for (var k = 0; k < LAND.length; k++) {
                    if (inPoly(lon, lat, LAND[k])) { dots.push(vec(lon, lat)); break; }
                }
            }
        }

        function vec(lon, lat) {
            var a = lon * D2R, b = lat * D2R;
            return [Math.cos(b) * Math.sin(a), Math.sin(b), Math.cos(b) * Math.cos(a)];
        }

        // Cities, one or more per continent
        var CITY = {
            gurugram: vec(77, 28.5), london: vec(-0.1, 51.5), newyork: vec(-74, 40.7), saopaulo: vec(-46.6, -23.5),
            lagos: vec(3.4, 6.5), dubai: vec(55.3, 25.2), singapore: vec(103.8, 1.3), tokyo: vec(139.7, 35.7),
            sydney: vec(151.2, -33.9), nairobi: vec(36.8, -1.3)
        };
        var ROUTES = [
            ['gurugram', 'london'], ['london', 'newyork'], ['newyork', 'saopaulo'], ['gurugram', 'dubai'],
            ['dubai', 'nairobi'], ['london', 'lagos'], ['gurugram', 'singapore'], ['singapore', 'sydney'],
            ['singapore', 'tokyo'], ['dubai', 'london'], ['tokyo', 'sydney'], ['lagos', 'saopaulo']
        ].map(function (r, i) {
            var a = CITY[r[0]], b = CITY[r[1]];
            var ang = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
            return { a: a, b: b, ang: ang, lift: 0.06 + ang * 0.09, offset: i * 1.15 };
        });

        // Great-circle point at t, lifted off the surface in the middle of the flight
        function along(r, t) {
            var s = Math.sin(r.ang) || 1;
            var wa = Math.sin((1 - t) * r.ang) / s, wb = Math.sin(t * r.ang) / s;
            var h = 1 + r.lift * Math.sin(Math.PI * t);
            return [(r.a[0] * wa + r.b[0] * wb) * h, (r.a[1] * wa + r.b[1] * wb) * h, (r.a[2] * wa + r.b[2] * wb) * h];
        }

        var size = 0, R = 0, cx = 0, cy = 0, dpr = 1;
        function resize() {
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            size = canvas.clientWidth;
            canvas.width = Math.round(size * dpr);
            canvas.height = Math.round(size * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
            cx = cy = size / 2;
            R = size * (118 / 400);   // the SVG globe circle is r=118 in a 400 viewBox
        }

        var TILT = -18 * D2R;          // tip the north pole toward the viewer a little
        var ct = Math.cos(TILT), st = Math.sin(TILT);
        var rot = -60 * D2R, cr = 1, sr = 0;
        // rotate about the polar axis, then tilt; returns screen x, y and depth
        function project(v) {
            var x = v[0] * cr + v[2] * sr;
            var z = -v[0] * sr + v[2] * cr;
            var y = v[1] * ct - z * st;
            z = v[1] * st + z * ct;
            return { x: cx + x * R, y: cy - y * R, z: z, r2: x * x + y * y };
        }
        // a point is seen if it is on the near side, or lifted clear of the disc
        function seen(q) { return q.z > 0 || q.r2 > 1; }

        function plane(x, y, angle, alpha) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            ctx.scale(size / 520, size / 520);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            // nose points along +x
            ctx.moveTo(9, 0);
            ctx.lineTo(3, -1.6); ctx.lineTo(-1, -8); ctx.lineTo(-3.4, -8); ctx.lineTo(-1.4, -1.6);
            ctx.lineTo(-6, -1.4); ctx.lineTo(-8, -4); ctx.lineTo(-9.4, -4); ctx.lineTo(-8.4, 0);
            ctx.lineTo(-9.4, 4); ctx.lineTo(-8, 4); ctx.lineTo(-6, 1.4); ctx.lineTo(-1.4, 1.6);
            ctx.lineTo(-3.4, 8); ctx.lineTo(-1, 8); ctx.lineTo(3, 1.6);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        var FLY = 3.4, HOLD = 1.2, FADE = 0.8;      // seconds
        var CYCLE = 13.8;                            // each route repeats on this beat
            
        function frame(time) {
            var sec = time / 1000;
            rot = (-60 + sec * 9) * D2R;             // one turn every 40 s
            cr = Math.cos(rot); sr = Math.sin(rot);
            ctx.clearRect(0, 0, size, size);

            // land
            var dotR = Math.max(0.8, size / 360);
            ctx.fillStyle = '#2dd4bf';
            for (var i = 0; i < dots.length; i++) {
                var q = project(dots[i]);
                if (q.z <= 0.02) continue;
                ctx.globalAlpha = 0.25 + 0.6 * q.z;
                ctx.beginPath();
                ctx.arc(q.x, q.y, dotR * (0.6 + 0.4 * q.z), 0, Math.PI * 2);
                ctx.fill();
            }

            // cities
            Object.keys(CITY).forEach(function (n) {
                var q = project(CITY[n]);
                if (q.z <= 0.05) return;
                var pulse = (sec * 0.8 + n.length * 0.13) % 1;
                ctx.globalAlpha = q.z * (1 - pulse) * 0.8;
                ctx.strokeStyle = '#2dd4bf';
                ctx.lineWidth = 1;
                ctx.beginPath(); ctx.arc(q.x, q.y, 2 + pulse * size / 40, 0, Math.PI * 2); ctx.stroke();
                ctx.globalAlpha = q.z;
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1.6, size / 180), 0, Math.PI * 2); ctx.fill();
            });

            // routes: dotted trail behind a flying plane
            var gap = Math.max(5, size / 70);
            ROUTES.forEach(function (r) {
                var t = (sec + r.offset) % CYCLE;
                if (t > FLY + HOLD + FADE) return;
                var head = Math.min(1, t / FLY);
                head = head < 0.5 ? 2 * head * head : 1 - Math.pow(-2 * head + 2, 2) / 2;
                var fade = t > FLY + HOLD ? 1 - (t - FLY - HOLD) / FADE : 1;
                // dots spaced evenly on screen along the travelled part
                var steps = 80, prev = null, carry = 0;
                ctx.fillStyle = '#ffffff';
                for (var s = 0; s <= steps; s++) {
                    var u = head * s / steps;
                    var q = project(along(r, u));
                    if (prev) {
                        var dl = Math.hypot(q.x - prev.x, q.y - prev.y);
                        carry += dl;
                        if (carry >= gap && seen(q)) {
                            carry = 0;
                            ctx.globalAlpha = fade * (0.35 + 0.55 * (u / Math.max(head, 0.001)));
                            ctx.beginPath(); ctx.arc(q.x, q.y, Math.max(1, size / 300), 0, Math.PI * 2); ctx.fill();
                        }
                    }
                    prev = q;
                }
                // the plane, pointed along its path
                if (t < FLY) {
                    var p1 = project(along(r, head));
                    var p0 = project(along(r, Math.max(0, head - 0.01)));
                    if (seen(p1)) plane(p1.x, p1.y, Math.atan2(p1.y - p0.y, p1.x - p0.x), 1);
                }
            });
            ctx.globalAlpha = 1;
        }

        resize();
        window.addEventListener('resize', resize);
        if (reduceMotion) { frame(0); return; }
        var visible = false, raf = 0;
        function loop(ts) {
            if (!visible) { raf = 0; return; }
            frame(ts);
            raf = requestAnimationFrame(loop);
        }
        frame(0);
        new IntersectionObserver(function (entries) {
            visible = entries[0].isIntersecting;
            if (visible && !raf) raf = requestAnimationFrame(loop);
        }).observe(canvas);
    })();

    requestRender();
})();


/* Industries: pointing at, tapping, swiping or arrowing to a name brings its photo in */
(function industriesShowcase() {
    var root = document.querySelector('[data-ix]');
    if (!root) return;
    var tabs = Array.prototype.slice.call(root.querySelectorAll('.ix-tab'));
    var panels = Array.prototype.slice.call(root.querySelectorAll('.ix-panel'));
    var list = root.querySelector('.ix-list');
    var stage = root.querySelector('.ix-stage');
    var now = root.querySelector('[data-ix-now]');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var soft = 'cubic-bezier(0.22, 1, 0.36, 1)';
    var pin = root.querySelector('.ix-pin');
    var cur = 0, at = 0, z = 1, wait = null;      // at = the industry the scroll position stands for

    function anim(el, frames, opts) { return !still && el.animate ? el.animate(frames, opts) : null; }
    function calm(el) { if (el.getAnimations) el.getAnimations().forEach(function (a) { a.cancel(); }); }

    function select(k) {
        if (k === cur) return;
        var prev = panels[cur], next = panels[k];
        tabs.forEach(function (t, i) {
            t.classList.toggle('is-active', i === k);
            t.setAttribute('aria-selected', i === k ? 'true' : 'false');
            t.tabIndex = i === k ? 0 : -1;
        });
        cur = k;
        if (list.scrollWidth > list.clientWidth + 2) {
            var t = tabs[k];
            list.scrollTo({ left: t.offsetLeft - (list.clientWidth - t.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
        }

        prev.classList.add('is-leaving');
        prev.classList.remove('is-active');
        next.classList.remove('is-leaving');
        next.classList.add('is-active');
        next.style.zIndex = ++z;

        // slow dissolve, the new photo settling for a few seconds after it arrives
        var fade = anim(next, [{ opacity: 0 }, { opacity: 1 }], { duration: 1300, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
        var img = next.querySelector('img');
        calm(img);
        anim(img, [{ transform: 'scale(1.1)' }, { transform: 'scale(1)' }], { duration: 5200, easing: soft });

        var out = prev.querySelector('.ix-copy'), copy = next.querySelector('.ix-copy');
        calm(copy);
        anim(out, [{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
        anim(copy.querySelector('.ix-cap > span'), [{ transform: 'translateY(102%)' }, { transform: 'none' }], { duration: 1250, delay: 220, easing: soft, fill: 'backwards' });

        function tidy() {
            panels.forEach(function (p, i) { if (i !== cur) p.classList.remove('is-leaving'); });
        }
        if (fade) fade.onfinish = function () { if (next === panels[cur]) tidy(); };
        else tidy();

        now.textContent = ('0' + (k + 1)).slice(-2);
        anim(now, [{ opacity: 0 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
    }

    // the section is taller than the screen: its photo stays put and the scroll steps through the industries
    function room() { return root.offsetHeight - pin.offsetHeight; }
    function follow() {
        var p = (pin.getBoundingClientRect().top - root.getBoundingClientRect().top) / room();
        var k = Math.max(0, Math.min(tabs.length - 1, Math.floor(p * tabs.length)));
        if (k === at) return;
        at = k;
        clearTimeout(wait);
        select(k);
    }
    // choosing an industry also moves the page to its place in the scroll (nothing visible moves)
    function go(k) {
        at = k;
        select(k);
        var top = root.getBoundingClientRect().top + window.pageYOffset - (parseFloat(getComputedStyle(pin).top) || 0);
        window.scrollTo({ top: Math.round(top + room() * (k + 0.5) / tabs.length), behavior: 'instant' });
    }
    window.addEventListener('scroll', follow, { passive: true });
    follow();

    tabs.forEach(function (t, i) {
        // a short wait, so sweeping across the names does not flash every photo
        t.addEventListener('pointerenter', function (e) {
            if (e.pointerType !== 'mouse') return;
            clearTimeout(wait);
            wait = setTimeout(function () { select(i); }, 140);
        });
        t.addEventListener('click', function () { clearTimeout(wait); go(i); });
        t.addEventListener('keydown', function (e) {
            var n = tabs.length, to = { ArrowRight: (i + 1) % n, ArrowDown: (i + 1) % n, ArrowLeft: (i + n - 1) % n, ArrowUp: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
            if (to === undefined) return;
            e.preventDefault();
            go(to);
            tabs[to].focus({ preventScroll: true });
        });
    });
    // leaving the names returns to the industry of this scroll position
    list.addEventListener('pointerleave', function () {
        clearTimeout(wait);
        wait = setTimeout(function () { select(at); }, 220);
    });

    // phones: swipe the photo sideways
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
        var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
        if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
        go((cur + (dx < 0 ? 1 : -1) + tabs.length) % tabs.length);
    }, { passive: true });

    if (!still) {
        var ticking = false;
        var drift = function () {
            ticking = false;
            var r = pin.getBoundingClientRect(), vh = window.innerHeight;
            if (r.bottom < 0 || r.top > vh) return;
            var t = Math.max(-1, Math.min(1, (r.top + r.height / 2 - vh / 2) / vh));
            // whole pixels only: half-pixel shifts make the photo look soft
            stage.style.setProperty('--ix-p', Math.round(t * -0.04 * r.height) + 'px');
        };
        window.addEventListener('scroll', function () {
            if (!ticking) { ticking = true; requestAnimationFrame(drift); }
        }, { passive: true });
        drift();
    }
})();

/* Software solutions: a guilloche dial. Each service is a different engraving,
   the lines flow from one to the next while the section is scrolled. */
(function softwareDial() {
    var root = document.querySelector('[data-mv]');
    if (!root) return;
    var pin = root.querySelector('.mv-pin');
    var dial = root.querySelector('.mv-dial'), lead = root.querySelector('.mv-lead');
    var track = root.querySelector('.mv-track');
    var tx = track.getContext('2d'), hx = lead.getContext('2d');
    var sheen = root.querySelector('.mv-sheen');
    var faces = Array.prototype.slice.call(root.querySelectorAll('.mv-face'));      // 0 = title, 1.. = services
    var labels = Array.prototype.slice.call(root.querySelectorAll('.mv-labels .mv-label'));
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // k = petals, a = depth, t = twist from inner to outer line; k2/a2/t2 = a second cut on top
    var cuts = [
        { k: 60, a: 0.008, t: 2,    k2: 0,  a2: 0,     t2: 0 },
        { k: 7,  a: 0.045, t: 1,    k2: 0,  a2: 0,     t2: 0 },
        { k: 24, a: 0.017, t: 2.5,  k2: 24, a2: 0.017, t2: -2.5 },
        { k: 3,  a: 0.07,  t: 0.6,  k2: 12, a2: 0.014, t2: -1 },
        { k: 8,  a: 0.034, t: 1.2,  k2: 16, a2: 0.016, t2: -1.2 },
        { k: 36, a: 0.014, t: 4,    k2: 4,  a2: 0.03,  t2: 0.5 },
        { k: 5,  a: 0.046, t: 1.4,  k2: 5,  a2: 0.046, t2: -1.4 },
        { k: 2,  a: 0.075, t: 0.45, k2: 9,  a2: 0.016, t2: 0.8 }
    ];
    var LINES = 58, PTS = 480, IN = 0.6, OUT = 0.93, TAU = Math.PI * 2;
    var cos = new Float32Array(PTS), sin = new Float32Array(PTS);
    for (var q = 0; q < PTS; q++) { cos[q] = Math.cos(q / PTS * TAU); sin[q] = Math.sin(q / PTS * TAU); }
    var shapes = cuts.map(function (c) {
        var r = new Float32Array(LINES * PTS);
        for (var j = 0; j < LINES; j++) {
            var u = j / (LINES - 1), env = Math.pow(Math.sin(Math.PI * u), 0.6);
            for (var i = 0; i < PTS; i++) {
                var th = i / PTS * TAU;
                r[j * PTS + i] = IN + (OUT - IN) * u + env * (c.a * Math.sin(c.k * th + c.t * u * TAU) + c.a2 * Math.sin(c.k2 * th + c.t2 * u * TAU));
            }
        }
        return r;
    });
    var now = new Float32Array(shapes[0]);
    // the metal: steel, copper, green, and round again. Each is [deep r, g, b, bright r, g, b]
    var STEEL = [0.86, 0.89, 0.9, 0.86, 0.89, 0.9], COPPER = [0.85, 0.4, 0.22, 1, 0.71, 0.52], GREEN = [0.08, 0.72, 0.64, 0.5, 0.97, 0.89];
    var tint = STEEL.slice();
    function metal(k) { return [STEEL, COPPER, GREEN][k % 3]; }
    function ink(f, a) { return 'rgba(' + [0, 1, 2].map(function (n) { return Math.round((tint[n] + (tint[n + 3] - tint[n]) * f) * 255); }).join(',') + ',' + a + ')'; }
    var W, H, R, cx, cy, dpr, cur = 0, scrolled = 0, held = -1, raf = 0, then = 0, seen = false;

    function layout() {
        W = pin.clientWidth; H = pin.clientHeight;
        var small = W <= 900;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        R = small ? Math.min(W * 0.455, H * 0.38) : Math.min(H * 0.395, W * 0.27);
        var half = Math.round(R * 1.05);                                             // whole pixels keep the lines crisp
        R = half / 1.05;
        cx = Math.round(W / 2); cy = Math.round(small ? Math.max(H * 0.48, 168 + half) : H * 0.475);      // phones: clear of the heading above
        lead.width = W * dpr; lead.height = H * dpr;
        [dial, track].forEach(function (c) { c.width = c.height = Math.round(half * 2 * dpr); c.style.width = c.style.height = half * 2 + 'px'; c.style.left = cx - half + 'px'; c.style.top = cy - half + 'px'; });
        pin.style.setProperty('--mv-r', R + 'px');
        pin.style.setProperty('--mv-cy', cy + 'px');
        labels.forEach(function (l) {
            var a = +l.dataset.angle * Math.PI / 180, right = Math.sin(a) > 0;
            var x = cx + Math.sin(a) * R * 1.1 + (right ? 46 : -46), y = cy - Math.cos(a) * R * 1.1;
            l.style.maxWidth = Math.max(110, (right ? W - x : x) - 28) + 'px';
            l.style.textAlign = right ? 'left' : 'right';
            l.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px) translate(' + (right ? '0' : '-100%') + ',-50%)';
        });
        paintTrack(); paintDial(); paintLeads();
    }
    // the engraving runs on the graphics chip; plain canvas only where WebGL is missing
    var gl = dial.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    var d2 = gl ? null : dial.getContext('2d'), rBuf, count = 0, uScale, uLow, uTop;
    function startGL() {
        var make = function (type, src) { var h = gl.createShader(type); gl.shaderSource(h, src); gl.compileShader(h); return h; };
        var prog = gl.createProgram();
        gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 d; attribute float r; uniform float s; varying float g; void main(){ g = 0.5 + 0.5 * sin(atan(d.y, d.x) * 2.0 + r * 9.0); gl_Position = vec4(d * r * s, 0.0, 1.0); }'));
        gl.attachShader(prog, make(gl.FRAGMENT_SHADER, 'precision mediump float; varying float g; uniform vec3 low; uniform vec3 top; void main(){ gl_FragColor = vec4(mix(low, top, g), 1.0) * 0.82; }'));
        gl.linkProgram(prog); gl.useProgram(prog);
        uScale = gl.getUniformLocation(prog, 's'); uLow = gl.getUniformLocation(prog, 'low'); uTop = gl.getUniformLocation(prog, 'top');
        var dir = new Float32Array(LINES * PTS * 2), idx = new Uint16Array(LINES * PTS * 2), n = 0;
        for (var j = 0; j < LINES; j++) for (var i = 0; i < PTS; i++) {
            var v = j * PTS + i;
            dir[v * 2] = cos[i]; dir[v * 2 + 1] = -sin[i];
            idx[n++] = v; idx[n++] = j * PTS + (i + 1) % PTS;
        }
        count = n;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, dir, gl.STATIC_DRAW);
        var aD = gl.getAttribLocation(prog, 'd'); gl.enableVertexAttribArray(aD); gl.vertexAttribPointer(aD, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
        rBuf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, rBuf);
        gl.bufferData(gl.ARRAY_BUFFER, now.byteLength, gl.DYNAMIC_DRAW);
        var aR = gl.getAttribLocation(prog, 'r'); gl.enableVertexAttribArray(aR); gl.vertexAttribPointer(aR, 1, gl.FLOAT, false, 0, 0);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    }
    if (gl) {
        startGL();
        dial.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
        dial.addEventListener('webglcontextrestored', function () { startGL(); layout(); });
    }
    function paintDial() {
        if (gl) {
            if (gl.isContextLost()) return;
            gl.viewport(0, 0, dial.width, dial.height);
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(uScale, 1 / 1.05);
            gl.uniform3f(uLow, tint[0], tint[1], tint[2]); gl.uniform3f(uTop, tint[3], tint[4], tint[5]);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, now);
            gl.drawElements(gl.LINES, count, gl.UNSIGNED_SHORT, 0);
            return;
        }
        d2.setTransform(dpr, 0, 0, dpr, 0, 0);
        d2.clearRect(0, 0, R * 2.1, R * 2.1);
        d2.translate(R * 1.05, R * 1.05);
        d2.strokeStyle = ink(0.5, 1);
        d2.lineWidth = 0.7;
        for (var j = 0; j < LINES; j++) {
            d2.beginPath();
            for (var i = 0, o = j * PTS; i < PTS; i++) d2.lineTo(cos[i] * now[o + i] * R, sin[i] * now[o + i] * R);
            d2.closePath();
            d2.stroke();
        }
    }
    // minute track and rims, in the same metal
    function paintTrack() {
        tx.setTransform(dpr, 0, 0, dpr, 0, 0);
        tx.clearRect(0, 0, R * 2.1, R * 2.1);
        tx.translate(R * 1.05, R * 1.05);
        tx.strokeStyle = ink(0.6, 1);
        tx.lineWidth = 1;
        tx.beginPath();
        for (var m = 0; m < 180; m++) {
            var a = m / 180 * TAU, b = m % 5 ? 0.975 : 0.962;
            tx.moveTo(Math.cos(a) * R * b, Math.sin(a) * R * b);
            tx.lineTo(Math.cos(a) * R * 0.99, Math.sin(a) * R * 0.99);
        }
        tx.stroke();
        tx.beginPath(); tx.arc(0, 0, R * 1.02, 0, TAU);
        tx.moveTo(R * (IN - 0.025), 0); tx.arc(0, 0, R * (IN - 0.025), 0, TAU);
        tx.stroke();
    }
    function paintLeads() {
        hx.setTransform(dpr, 0, 0, dpr, 0, 0);
        hx.clearRect(0, 0, W, H);
        hx.translate(cx, cy);
        if (W > 900) labels.forEach(function (l, i) {
            var a = +l.dataset.angle * Math.PI / 180, s = Math.sin(a), c = -Math.cos(a), on = i + 1 === cur;
            hx.strokeStyle = on ? ink(0.6, 1) : 'rgba(255,255,255,0.26)';
            hx.lineWidth = 1;
            hx.beginPath();
            hx.moveTo(s * R * 1.035, c * R * 1.035);
            hx.lineTo(s * R * 1.1, c * R * 1.1);
            hx.lineTo(s * R * 1.1 + (s > 0 ? 34 : -34), c * R * 1.1);
            hx.stroke();
        });
    }
    function frame(t) {
        raf = 0;
        // eased by time, so it takes as long on a slow screen as on a fast one
        var dt = then ? Math.min(80, t - then) : 16;
        then = t;
        var goal = shapes[cur], far = 0, ease = still ? 1 : 1 - Math.exp(-dt / 230);
        for (var i = 0; i < now.length; i++) {
            var d = goal[i] - now[i];
            if (d > far) far = d; else if (-d > far) far = -d;
            now[i] += d * ease;
        }
        var aim = metal(cur), turn = 0;
        for (var c = 0; c < 6; c++) {
            var e = aim[c] - tint[c];
            turn = Math.max(turn, Math.abs(e));
            tint[c] = Math.abs(e) < 0.004 ? aim[c] : tint[c] + e * ease;
        }
        if (far > 0.0004 || turn) paintDial();
        if (turn) { paintTrack(); paintLeads(); }
        if (far > 0.0004 || turn) raf = requestAnimationFrame(frame);
        else then = 0;
    }
    function wake() { if (!raf) raf = requestAnimationFrame(frame); }
    function go(k) {
        if (k === cur) return;
        cur = k;
        pin.classList.toggle('is-copper', k % 3 === 1); pin.classList.toggle('is-steel', k % 3 === 0);
        faces.forEach(function (f, i) { f.classList.toggle('is-on', i === k); });
        labels.forEach(function (l, i) { l.classList.toggle('is-on', i + 1 === k); });
        paintLeads();
        wake();
    }
    function read() {
        var r = root.getBoundingClientRect(), span = r.height - window.innerHeight;
        if (r.bottom < 0 || r.top > window.innerHeight) return;
        if (!seen && r.top < window.innerHeight * 0.7) { seen = true; root.classList.add('is-lit'); }
        var p = Math.max(0, Math.min(1, -r.top / span));
        var k = Math.min(faces.length - 1, Math.floor(p * (faces.length - 0.001) + 0.12));
        if (k !== scrolled) { scrolled = k; held = -1; }
        go(held > -1 ? held : scrolled);
    }
    var tick = false;
    window.addEventListener('scroll', function () {
        if (tick) return;
        tick = true;
        requestAnimationFrame(function () { tick = false; read(); });
    }, { passive: true });

    labels.forEach(function (l, i) {
        l.addEventListener('mouseenter', function () { held = i + 1; go(held); });
        l.addEventListener('mouseleave', function () { held = -1; go(scrolled); });
    });
    faces.forEach(function (f, i) {
        var a = f.querySelector('a');
        if (!a) return;
        a.addEventListener('focus', function () { held = i; go(i); });
        a.addEventListener('blur', function () { held = -1; go(scrolled); });
    });
    if (!still) pin.addEventListener('pointermove', function (e) {
        if (e.pointerType === 'mouse') sheen.style.setProperty('--mv-tilt', ((e.clientX / W - 0.5) * 50).toFixed(1) + 'deg');
    });
    window.addEventListener('resize', layout);
    layout(); read();
})();

/* Our USP: tiny print on ivory paper, read through a glass loupe. The small words are real page text;
   the large ones are printed once into a texture and seen through the glass (graphics chip). */
(function finePrint() {
    var root = document.querySelector('[data-fp]');
    if (!root) return;
    var pin = root.querySelector('.fp-pin'), cv = root.querySelector('.fp-glass');
    var items = Array.prototype.slice.call(root.querySelectorAll('.fp-item'));
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) { root.classList.add('is-plain'); return; }
    // where the print stands on the page, in parts of the screen: wide screens, phones
    var wide = [[0.57, 0.31], [0.83, 0.31], [0.83, 0.5], [0.57, 0.5], [0.57, 0.67], [0.83, 0.67], [0.22, 0.69]];
    var slim = [[0.27, 0.49], [0.73, 0.49], [0.73, 0.6], [0.27, 0.6], [0.27, 0.71], [0.73, 0.71], [0.5, 0.82]];
    var W, H, R, dpr, side, cell, spots = [], stops = [], u = {}, tex, weave, paper = new Image(), header = document.getElementById('siteHeader');
    var at = -1, want = -1, held = -1, raf = 0, then = 0, SPAN = 1.5, ZOOM = 4.6;

    function start() {
        function make(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; }
        var prog = gl.createProgram();
        gl.attachShader(prog, make(gl.VERTEX_SHADER, 'attribute vec2 a; varying vec2 p; uniform float span; void main(){ p=a*span; gl_Position=vec4(a.x,-a.y,0.,1.); }'));
        gl.attachShader(prog, make(gl.FRAGMENT_SHADER, [
            'precision highp float; varying vec2 p; uniform sampler2D t; uniform sampler2D w; uniform float tile; uniform vec4 ca; uniform vec4 cb; uniform float px; uniform vec2 drift;',
            'float h(vec2 v){ return fract(sin(dot(v,vec2(127.1,311.7)))*43758.5453); }',
            'float n(vec2 v){ vec2 i=floor(v),f=fract(v); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }',
            // one word block of the sheet: c = its cell in the texture, its offset from the glass
            'vec3 ink(vec2 q,vec4 c){ vec2 v=(q+c.zw)/2.2+.5; if(v.x<0.||v.y<0.||v.x>1.||v.y>1.) return vec3(1.); return texture2D(t,(c.xy+v)*vec2(.25,.5)).rgb; }',
            'vec3 page(vec2 q){ return ink(q,ca)*ink(q,cb); }',
            'void main(){',
            '  float d=length(p); vec2 nrm=p/max(d,.001);',
            '  float rim=1.095;',
            // shadow on the paper, with the light the glass gathers inside it
            '  vec2 sp=p-vec2(.1,.16); float sd=length(sp); float sh=.42*(1.-smoothstep(.82,1.34,sd)); ',
            '  float spot=smoothstep(.5,0.,length(p-vec2(.62,.98)))*.5*(1.-smoothstep(1.16,1.3,sd));',
            '  vec4 o=vec4(vec3(1.,.95,.84)*spot*.35,max(sh-spot*.3,0.)+spot*.35);',
            '  float aa=1.5*px;',
            '  if(d<rim+aa){',
            '    vec3 c;',
            '    float g=d*d*d*d, bend=1.+.34*g*g;',
            '    vec2 q=p*bend;',
            '    c=vec3(page(q*(1.-.016*g)).r,page(q).g,page(q*(1.+.016*g)).b);',
            '    c*=texture2D(w,(q+drift)*tile).rgb*1.015;',                                        // the weave of the paper, enlarged too
            '    c*=1.-.36*smoothstep(.7,1.,d);',                                                   // thick glass darkens toward its edge
            '    c+=vec3(.34,.32,.28)*smoothstep(.1,0.,abs(d-.93))*smoothstep(.15,1.,dot(nrm,vec2(.55,.83)));',
            '    float win=smoothstep(.016,0.,abs(length(p-vec2(.10,.13))-.93)-.028)*smoothstep(.72,.96,dot(nrm,vec2(-.62,-.78)));',
            '    c=mix(c,vec3(1.),win*.8);',
            '    float b=clamp((d-1.)/(rim-1.),0.,1.);',                                            // the steel ring
            '    float ang=atan(p.y,p.x), l=dot(nrm,vec2(-.6,-.8));',
            '    float bev=cos(b*3.14159);',
            '    float m=.10+.30*pow(clamp(l*bev*.5+.5,0.,1.),3.)+.75*pow(clamp(l*bev,0.,1.),9.)+.28*pow(max(0.,sin(ang*2.+.7)),14.);',
            '    m*=.96+.04*sin(d*900.);',
            '    vec3 steel=vec3(m)*vec3(1.,.99,.96); steel*=smoothstep(0.,.12,b)*.5+.5;',
            '    c=mix(c,steel,smoothstep(1.-aa,1.,d));',
            '    float k=1.-smoothstep(rim-aa,rim,d);',
            '    o=mix(o,vec4(c,1.),k);',
            '  } else { o.rgb*=o.a>0.?1.:0.; }',
            '  gl_FragColor=o;',
            '}'].join('\n')));
        gl.linkProgram(prog); gl.useProgram(prog);
        ['span', 'ca', 'cb', 'px', 'drift', 'w', 'tile'].forEach(function (k) { u[k] = gl.getUniformLocation(prog, k); });
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
        // unit 1: the paper itself (plain white until the picture is here)
        weave = gl.createTexture(); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, weave);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, 1, 1, 0, gl.RGB, gl.UNSIGNED_BYTE, new Uint8Array([246, 246, 245]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(u.w, 1); gl.activeTexture(gl.TEXTURE0);
        if (paper.complete && paper.naturalWidth) lay();
        tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
        [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]].forEach(function (s) { gl.texParameteri(gl.TEXTURE_2D, s[0], s[1]); });
    }
    function lay() {
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, weave);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, paper);
        gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.activeTexture(gl.TEXTURE0);
    }
    // the large words, one cell each (4 x 2); a cell is 2.2 glass radii wide
    function print() {
        var most = gl.getParameter(gl.MAX_TEXTURE_SIZE);
        cell = Math.min(Math.round(R * 2.2 * dpr), most >> 2, 1024);
        var c = document.createElement('canvas'), x = c.getContext('2d'), r = cell / 2.2;
        c.width = cell * 4; c.height = cell * 2;
        x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
        x.textAlign = 'left'; x.textBaseline = 'alphabetic';
        function lines(text, max) {
            var out = [], row = '';
            text.split(' ').forEach(function (w) { var next = row ? row + ' ' + w : w; if (row && x.measureText(next).width > max) { out.push(row); row = w; } else row = next; });
            out.push(row); return out;
        }
        items.forEach(function (it, i) {
            var cx = cell * (i % 4 + 0.5), cy = cell * ((i >> 2) + 0.5), f1 = r * 0.205, f2 = r * 0.107;
            x.font = '500 ' + f1 + 'px "Work Sans", sans-serif';
            if ('letterSpacing' in x) x.letterSpacing = -f1 * 0.035 + 'px';
            function widest(rows) { return Math.max.apply(null, rows.map(function (s) { return x.measureText(s).width; })); }
            var a = lines(it.querySelector('h4').textContent, r * 1.5), wide = widest(a);
            x.font = '500 ' + f2 + 'px "Work Sans", sans-serif';
            if ('letterSpacing' in x) x.letterSpacing = '0px';
            var b = lines(it.querySelector('p').textContent, r * 1.32);
            // every line starts on the same left edge; the block as a whole stays in the middle of the glass
            cx -= Math.max(wide, widest(b)) / 2;
            if ('letterSpacing' in x) x.letterSpacing = -f1 * 0.035 + 'px';
            x.font = '500 ' + f1 + 'px "Work Sans", sans-serif';
            var y = cy - (a.length * f1 * 1.06 + r * 0.1 + b.length * f2 * 1.25) / 2 + f1 * 0.82;
            x.fillStyle = '#14110c';
            a.forEach(function (s) { x.fillText(s, cx, y); y += f1 * 1.06; });
            x.font = '500 ' + f2 + 'px "Work Sans", sans-serif';
            if ('letterSpacing' in x) x.letterSpacing = '0px';
            x.fillStyle = '#0b6b62';
            b.forEach(function (s, n) { x.fillText(s, cx, y - f1 * 0.82 + r * 0.1 + f2 * (0.8 + n * 1.25)); });
        });
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, c);
    }
    function layout() {
        W = pin.clientWidth; H = pin.clientHeight; dpr = Math.min(window.devicePixelRatio || 1, 2);
        var small = W <= 900;
        R = Math.round(small ? Math.min(W * 0.36, H * 0.19) : Math.min(H * 0.235, W * 0.138));
        side = Math.round(R * SPAN * 2);
        cv.width = cv.height = Math.round(side * dpr); cv.style.width = cv.style.height = side + 'px';
        spots = (small ? slim : wide).map(function (s) { return [s[0] * W, s[1] * H]; });
        // the glass stays inside the screen and clear of the layout switch
        stops = spots.map(function (s) { return [Math.max(R * 1.14 + 6, Math.min(W - R * 1.14 - 6, s[0])), Math.min(H - R * 1.1 - (small ? 66 : 20), s[1])]; });
        items.forEach(function (it, i) { it.style.transform = 'translate(' + Math.round(spots[i][0]) + 'px,' + Math.round(spots[i][1]) + 'px) translate(-50%,-50%)'; });
        print(); draw();
    }
    function draw() {
        var n = items.length, i = Math.max(0, Math.min(n - 2, Math.floor(at))), f = at - i, a = stops[i], b = stops[i + 1], x, y;
        if (at < 0) { x = a[0] + (W + R * 1.6 - a[0]) * -at; y = a[1] - H * 0.12 * at; }                // coming in from the right
        else { var lift = W > 900 ? Math.sin(f * Math.PI) * -0.035 * H : 0; x = a[0] + (b[0] - a[0]) * f; y = a[1] + (b[1] - a[1]) * f + lift; }
        cv.style.transform = 'translate3d(' + (x - side / 2).toFixed(2) + 'px,' + (y - side / 2).toFixed(2) + 'px,0)';
        gl.viewport(0, 0, cv.width, cv.height);
        gl.uniform1f(u.tile, R / (1024 * 2.6)); gl.uniform1f(u.span, SPAN); gl.uniform1f(u.px, 1 / (R * dpr));
        // neighbours stay far enough apart that two promises never share the glass
        var k = Math.max(ZOOM / R, 2.35 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1));
        gl.uniform4f(u.ca, i % 4, i >> 2, (x - a[0]) * k, (y - a[1]) * k);
        gl.uniform4f(u.cb, (i + 1) % 4, (i + 1) >> 2, (x - b[0]) * k, (y - b[1]) * k);
        gl.uniform2f(u.drift, x * k, y * k);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function frame(t) {
        raf = 0;
        var dt = then ? Math.min(60, t - then) : 16; then = t;
        var to = held > -1 ? held : want;
        at = still ? to : at + (to - at) * (1 - Math.exp(-dt / 190));
        if (Math.abs(to - at) < 0.0006) at = to;
        draw();
        if (at !== to) raf = requestAnimationFrame(frame); else then = 0;
    }
    function read() {
        var r = root.getBoundingClientRect(), vh = window.innerHeight;
        if (header) header.classList.toggle('on-paper', r.top <= 20 && r.bottom >= 66);
        if (r.bottom < 0 || r.top > vh * 1.2) return;
        if (r.top > 0) want = -Math.min(1, Math.max(0, r.top / vh - 0.12) * 1.5);
        else {
            // always a whole promise, never the space between two
            want = place(r);
        }
        if (!raf && at !== want && held < 0) raf = requestAnimationFrame(frame);
    }
    function place(r) { return Math.max(0, Math.min(items.length - 1, Math.floor(-r.top / (r.height - window.innerHeight) * items.length))); }

    // pointing at the small print brings the loupe to it
    items.forEach(function (it, i) {
        it.addEventListener('pointerenter', function (e) { if (e.pointerType !== 'mouse') return; held = i; if (!raf) raf = requestAnimationFrame(frame); });
    });
    window.addEventListener('scroll', function () { held = -1; read(); }, { passive: true });
    window.addEventListener('resize', function () { if (W !== pin.clientWidth || H !== pin.clientHeight) layout(); read(); });
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
    cv.addEventListener('webglcontextrestored', function () { start(); layout(); });
    start(); layout(); read();
    paper.onload = function () { lay(); draw(); };
    paper.src = 'images/linen-paper.webp';
    if (document.fonts && document.fonts.load) document.fonts.load('500 40px "Work Sans"').then(function () { print(); draw(); });
})();

/* Tailored: an ivory tape in satin light. Scrolling pulls it through the screen;
   the texture is printed once, the bends and the light are worked out on the graphics chip. */
(function tailorsTape() {
    var root = document.querySelector('[data-tp]');
    if (!root) return;
    var pin = root.querySelector('.tp-pin'), cv = root.querySelector('.tp-tape');
    var steps = Array.prototype.slice.call(root.querySelectorAll('.tp-step'));
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
    if (!gl) root.classList.add('is-flat');

    // the scale runs from 0 to 100; it is printed in two rows of PER units, cut between two numbers (at 47.5)
    var PER = 58, OFF = 10.5, TH = 160, END = 130, CM = 0;     // CM = width of one unit on the print, END = plain tape beyond 0 and 100
    var N = 260, data = new Float32Array((N + 1) * 2 * 6), loc = {}, buf;
    var W, H, h, small, unit, zero, travel, wide = [], tall = 0, want = 0, edge = 0, pos = -1, raf = 0, near = false, t0 = performance.now();

    function print() {
        var w = PER * CM, k = Math.min(2, gl.getParameter(gl.MAX_TEXTURE_SIZE) / w);
        var c = document.createElement('canvas'); c.width = Math.floor(w * k); c.height = Math.floor(TH * 2 * k);
        var x = c.getContext('2d'); x.scale(c.width / w, c.height / (TH * 2));
        x.fillStyle = '#ebe3d2'; x.fillRect(0, 0, w, TH * 2);
        for (var i = 0; i < 2600; i++) {                        // woven threads
            x.fillStyle = i % 2 ? 'rgba(255,255,255,0.10)' : 'rgba(96,78,48,0.055)';
            x.fillRect(Math.random() * w, Math.random() * TH * 2, 30 + Math.random() * 190, 1);
        }
        x.textAlign = 'center'; x.textBaseline = 'middle';
        var sub = CM > 30 ? 5 : 2;                              // fine marks inside one unit
        for (var r = 0; r < 2; r++) {
            x.save();
            x.beginPath(); x.rect(0, r * TH, w, TH); x.clip();
            x.translate((OFF - r * PER) * CM, r * TH);          // from here x = 0 is the zero mark
            x.fillStyle = 'rgba(60,46,24,0.34)';                // stitched edges
            for (var q = -END; q < 100 * CM + END; q += 12) { x.fillRect(q, 5, 7, 1.6); x.fillRect(q, TH - 7, 7, 1.6); }
            for (var m = 0; m <= 100 * sub; m++) {
                var u = m / sub, main = u % 25 === 0, five = u % 5 === 0, whole = m % sub === 0;
                x.fillStyle = main ? '#c8452a' : '#17130d';
                var t = main ? 4 : five ? 3 : whole ? 2.2 : 1.5;
                x.fillRect(u * CM - t / 2, 12, t, five ? 42 : whole ? 28 : 16);
                if (five) x.fillRect(u * CM - t / 2, TH - 34, t, 22);
                if (five) {
                    x.font = (main ? '600 60px' : '500 50px') + ' "Work Sans", sans-serif';
                    x.fillText(u, u * CM, 92);
                }
            }
            [-END, 100 * CM + END - 54].forEach(function (mx) {  // a metal end on both sides
                var g = x.createLinearGradient(0, 0, 0, TH);
                g.addColorStop(0, '#6f7476'); g.addColorStop(0.28, '#f3f6f6'); g.addColorStop(0.5, '#b4babc'); g.addColorStop(0.75, '#e6eaea'); g.addColorStop(1, '#5d6264');
                x.fillStyle = g; x.fillRect(mx, 0, 54, TH);
                x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(mx < 0 ? mx + 54 : mx - 4, 0, 4, TH);
                [40, 120].forEach(function (ry) {
                    x.fillStyle = '#4b5052'; x.beginPath(); x.arc(mx + 27, ry, 8, 0, 7); x.fill();
                    x.fillStyle = '#eef1f1'; x.beginPath(); x.arc(mx + 25.5, ry - 1.5, 5, 0, 7); x.fill();
                });
            });
            x.restore();
        }
        return c;
    }
    function start() {
        var sh = function (ty, src) { var o = gl.createShader(ty); gl.shaderSource(o, src); gl.compileShader(o); return o; };
        var pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec2 u; attribute vec2 n; varying vec2 vu; varying vec2 vn; varying float vx; void main(){ vu=u; vn=n; vx=p.x; gl_Position=vec4(p,0.,1.); }'));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, [
            'precision highp float; uniform sampler2D t; uniform float end; uniform float away; varying vec2 vu; varying vec2 vn; varying float vx;',
            'void main(){',
            '  if(vu.x<-end||vu.x>100.+end) discard;',
            '  float cx=(vu.x+' + OFF + ')/' + PER + '.; float row=step(1.,cx); cx-=row;',
            '  float v=clamp(vu.y,.006,.994);',
            '  vec3 c=texture2D(t,vec2(cx,(row+v)/2.)).rgb;',
            '  float facing=vn.y; if(facing<0.) c=vec3(.80,.755,.67);',                 // blank back
            '  vec3 n=normalize(vec3(vn.x,sin(acos(clamp(abs(facing),0.,1.)))*sign(facing),abs(facing)+.02));',
            '  vec3 L=normalize(vec3(-.38,-.5,.78)); float d=max(dot(n,L),0.);',
            '  float s=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),26.);',
            '  float edge=smoothstep(0.,.05,v)*smoothstep(1.,.95,v);',
            '  vec3 o=c*(.16+.98*d)*(.82+.18*edge)+vec3(1.,.97,.9)*s*.16;',
            '  o*=1.-smoothstep(.55,1.06,abs(vx))*.86*(vx<0.?away:1.);',                                // into the dark at both sides
            '  gl_FragColor=vec4(o,1.);',
            '}'].join('\n')));
        gl.linkProgram(pr); gl.useProgram(pr); loc.end = gl.getUniformLocation(pr, 'end'); loc.away = gl.getUniformLocation(pr, 'away');
        buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.DYNAMIC_DRAW);
        ['p', 'u', 'n'].forEach(function (k, i) { loc[k] = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(loc[k]); gl.vertexAttribPointer(loc[k], 2, gl.FLOAT, false, 24, i * 8); });
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        ['MIN', 'MAG'].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + f + '_FILTER'], gl.LINEAR); });
        ['S', 'T'].forEach(function (f) { gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_WRAP_' + f], gl.CLAMP_TO_EDGE); });
        CM = 0;
    }
    function ink() { if (!CM) return; gl.uniform1f(loc.end, END / CM); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, print()); }

    // the path of the tape across the screen: e runs from -1 (left edge) to 1 (right edge)
    function y(e, t) { return H * 0.535 + Math.min(H * 0.05, W * 0.05) * Math.sin(e * 2.5 + 0.5 + t * 0.35 + pos * 0.0016) - e * Math.min(H * 0.035, W * 0.025); }
    // at the start the metal end lies flat and lit at the left edge of the screen; it curls away only once the tape is pulled
    function away() { var a = Math.max(0, Math.min(1, (pos - 10) / (W * 0.4))); return a * a * (3 - 2 * a); }
    function turn(e, t) {
        var a = Math.abs(e), k = Math.max(0, Math.min(1, (a - 0.5) / 0.75)); k = k * k * (3 - 2 * k);
        return 0.24 * Math.sin(e * 3.1 - t * 0.45 + pos * 0.0021) + (e < 0 ? -away() : 1) * k * 2.5;
    }
    function layout() {
        W = pin.clientWidth; H = pin.clientHeight;
        small = W <= 900; var dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = W * dpr; cv.height = H * dpr;
        h = small ? Math.max(62, H * 0.095) : Math.max(76, Math.min(140, H * 0.128));
        var cm = small ? 26 : 40, note = root.querySelector('.tp-note');
        edge = small || !note ? 0 : note.getBoundingClientRect().left - pin.getBoundingClientRect().left;
        unit = cm / TH * h;                                        // one unit on the screen
        zero = END / cm * unit - h * 0.13;                               // where the 0 waits: the tape starts at the edge of the screen
        travel = zero + 100 * unit - W * (small ? 0.2 : 0.42);     // until the 100 has arrived
        if (edge) travel = zero + 100 * unit + END / cm * unit + 44 - edge;   // laptops: the button ends exactly under the left edge of the text
        if (cm !== CM) { CM = cm; if (gl) ink(); }
        wide = steps.map(function (el) { return el.offsetWidth; });
        tall = steps[4].offsetHeight;
        if (gl) gl.viewport(0, 0, cv.width, cv.height);
        read(); pos = want; draw();
    }
    function draw() {
        var t = still ? 0 : (performance.now() - t0) / 1000;
        var tip = zero - pos;                                      // where the 0 is, along the tape
        var s = 0, px = -W * 0.08, py = y(px / W * 2 - 1, t), k = 0, o = 0, mid = null, S = [], X = [], Y = [];
        for (var i = 0; i <= N; i++) {
            var x = -W * 0.08 + W * 1.16 * i / N, yy = y(x / W * 2 - 1, t);
            s += Math.hypot(x - px, yy - py); px = x; py = yy;
            S[i] = s; X[i] = x; Y[i] = yy;
            if (mid === null && x >= W * 0.5) mid = s - W * 0.5;
        }
        for (i = 0; i <= N; i++) S[i] -= mid + tip;                // distance from the 0
        if (gl) {
            for (i = 0; i <= N; i++) {
                var e = X[i] / W * 2 - 1, a = turn(e, t), c = Math.cos(a), i0 = Math.max(0, i - 1), i1 = Math.min(N, i + 1);
                var dx = X[i1] - X[i0], dy = Y[i1] - Y[i0], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, u = S[i] / unit;
                for (var q = -1; q <= 1; q += 2) {
                    data[o++] = (X[i] + nx * q * h / 2 * c) / W * 2 - 1;
                    data[o++] = 1 - (Y[i] + ny * q * h / 2 * c) / H * 2;
                    data[o++] = u; data[o++] = (q + 1) / 2;
                    data[o++] = -dy / l * 0.8; data[o++] = c * (Math.sin(a) < 0 ? 1 : 0.9999);
                }
            }
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            gl.uniform1f(loc.away, away());
            gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
            gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, (N + 1) * 2);
        }
        steps.forEach(function (el, n) {
            // the five steps sit at 0, 25, 50, 75 and 100; the button follows the end of the tape (phones: under the last step)
            var cta = n === 5, at = cta ? 100 * unit + (small ? 0 : END / CM * unit + 44) : n * 25 * unit;
            k = 0; while (k < N && S[k] < at) k++;
            var x = k === 0 ? -W : k === N && S[N] < at ? W * 2 : X[k], yy = Y[k];
            if (k > 0 && S[k] > S[k - 1]) x -= (S[k] - at) / (S[k] - S[k - 1]) * (X[k] - X[k - 1]);
            if (cta && edge && x < W * 1.5) x = edge + travel - pos;
            var e = x / W * 2 - 1, half = h / 2 * Math.abs(Math.cos(turn(e, t)));
            if (cta && small) x -= Math.max(0, wide[n] - W * 0.71);    // phones: the whole button ends inside the screen
            var show = Math.max(0, Math.min(1, Math.min(cta && small ? 1 : (e + 1) / 0.09, (W * 1.01 - x - wide[n]) / (W * 0.07))));
            el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (cta && !small ? yy - el.offsetHeight / 2 : yy + half - 9 + (cta ? tall + 18 : 0)).toFixed(1) + 'px,0)';
            el.style.opacity = show.toFixed(3);
            el.style.visibility = show > 0.01 || el.contains(document.activeElement) ? 'visible' : (el.querySelector('a') ? 'visible' : 'hidden');
            el.style.pointerEvents = show > 0.5 ? 'auto' : 'none';
        });
    }
    function read() {
        var r = root.getBoundingClientRect(), span = r.height - H;
        want = Math.max(0, Math.min(1, -r.top / span)) * travel;
    }
    var last = 0;
    function frame(now) {
        raf = 0;
        var dt = Math.min(80, now - last || 16); last = now;
        read();
        pos += (want - pos) * (still ? 1 : 1 - Math.exp(-dt / 130));
        draw();
        if (near && (!still || Math.abs(want - pos) > 0.5)) raf = requestAnimationFrame(frame);
    }
    function wake() { if (near && !raf) raf = requestAnimationFrame(frame); }

    if (gl) {
        start();
        // print again once Work Sans is ready, so the numerals use it
        if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('500 50px "Work Sans"'), document.fonts.load('600 60px "Work Sans"')]).then(function () { ink(); if (near) wake(); else draw(); });
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
        cv.addEventListener('webglcontextrestored', function () { start(); layout(); });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { near = es[0].isIntersecting; wake(); }, { rootMargin: '120px' }).observe(root);
    else near = true;
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', layout);
    // reaching the button with the keyboard pulls the tape to its end
    root.querySelector('.tp-step--cta a').addEventListener('focus', function () {
        if (want > travel * 0.9) return;
        pin.scrollLeft = 0;
        window.scrollTo({ top: root.getBoundingClientRect().bottom + window.pageYOffset - H - 2, behavior: 'auto' });
    });
    layout(); wake();
})();

/* Hero: polished links float apart, each one open. Scrolling brings them together; every link
   closes around the next, the last one (coral) in the middle turns mint as it joins. */
(function chainHero() {
    var root = document.querySelector('[data-hc]');
    if (!root) return;
    var pin = root.querySelector('.hc-pin'), cv = root.querySelector('.hc-art');
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var gl = cv.getContext('webgl', { antialias: true, alpha: false });

    var A = 0.46, R = 0.43, T = 0.112, PITCH = 2 * (A + R - T);      // link: half straight side, bend, thickness
    var RINGS = 132, SIDES = 28, CAM = 10, FOV = 0.31;               // FOV = tan of half the view height
    // where each link floats before it is joined: x, y from -1 to 1 of the free part of the screen, z in depth, turns
    var loose = [
        [-0.98, -0.1, -1.6, 1.1, -0.9, 0.7], [-0.63, -0.86, 0.9, -0.8, 1.0, -1.3], [-0.72, 0.42, -3.2, 1.6, 0.6, 1.0],
        [-0.3, 0.18, -1.0, -1.2, -1.1, 0.5], [-0.24, -0.98, -2.4, 0.9, 1.3, 1.5], [0.17, -0.22, 0.6, 0.7, -0.7, -0.8],
        [0.46, 0.5, -2.8, -1.5, 0.9, 1.2], [0.4, -0.88, -0.4, 1.2, -1.2, 0.6], [0.7, -0.12, -0.9, -0.5, 0.7, -1.1],
        [0.9, -0.86, 0.5, 0.5, 0.5, 0.9], [1.0, 0.74, -1.9, -1.1, -0.8, 1.4]
    ];
    var COUNT = loose.length, MID = 5, loc = {}, tris = 0;
    var W, H, small, size, want = 0, pos = -1, raf = 0, near = true, t0 = performance.now(), last = 0;

    function start() {
        function sh(type, src) { var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o); return o; }
        var pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, [
            'attribute vec4 g; uniform mat3 rot; uniform vec3 at; uniform float size; uniform float gap; uniform vec2 view;',
            'varying vec3 N; varying vec3 P; varying vec3 L;',
            'const float A=' + A.toFixed(4) + '; const float R=' + R.toFixed(4) + '; const float T=' + T.toFixed(4) + '; const float PI=3.14159265;',
            'void main(){',
            '  float arc=PI*R, per=4.*A+2.*arc, s=mix(gap*.5,1.-gap*.5,g.x)*per; vec2 p,d;',        // walk around the link
            '  if(s<A){p=vec2(s,R);d=vec2(1.,0.);}',
            '  else if(s<A+arc){float a=(s-A)/R;p=vec2(A+R*sin(a),R*cos(a));d=vec2(cos(a),-sin(a));}',
            '  else if(s<3.*A+arc){p=vec2(A-(s-A-arc),-R);d=vec2(-1.,0.);}',
            '  else if(s<3.*A+2.*arc){float a=(s-3.*A-arc)/R;p=vec2(-A-R*sin(a),-R*cos(a));d=vec2(-cos(a),sin(a));}',
            '  else{p=vec2(-A+(s-3.*A-2.*arc),R);d=vec2(1.,0.);}',
            '  vec3 side=vec3(-d.y,d.x,0.), n=side*cos(g.y)+vec3(0.,0.,1.)*sin(g.y);',
            '  vec3 l=vec3(p,0.)+n*T*g.z;',
            '  N=rot*(g.w==0.?n:vec3(d,0.)*g.w); L=l; P=rot*(l*size)+at;',
            '  float z=' + CAM.toFixed(1) + '-P.z;',
            '  gl_Position=vec4(P.x*view.x,P.y*view.y,(z-1.)/30.*z*2.-z,z);',
            '}'].join('\n')));
        gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, [
            'precision highp float; varying vec3 N; varying vec3 P; varying vec3 L; uniform vec3 tint; uniform float colour; uniform float join; uniform float spin; uniform float flash;',
            'float box(vec2 q,vec2 c,vec2 h,float f){vec2 d=abs(q-c)-h;return (1.-smoothstep(-f,f,d.x))*(1.-smoothstep(-f,f,d.y));}',
            // a dark photo studio: one long light above, a strip at the left, a thin one behind on the right
            'float studio(vec3 d){',
            '  float c=cos(spin),s=sin(spin); d.xz=mat2(c,s,-s,c)*d.xz;',
            '  float v=.02+.16*smoothstep(-.1,1.,d.y)+.035*smoothstep(.2,1.,-d.y);',
            '  if(d.y>.02) v+=1.55*box(d.xz/d.y,vec2(.25,.35),vec2(1.9,.42),.14);',
            '  if(d.x<-.02) v+=1.0*box(d.yz/-d.x,vec2(.1,.55),vec2(1.3,.17),.07);',
            '  if(d.x>.02) v+=.75*box(d.yz/d.x,vec2(.2,-.35),vec2(1.6,.12),.06);',
            '  if(d.y<-.02) v+=.22*box(d.xz/-d.y,vec2(-.2,.5),vec2(2.4,.3),.2);',
            '  return v;',
            '}',
            'void main(){',
            '  vec3 n=normalize(N), v=normalize(vec3(0.,0.,' + CAM.toFixed(1) + ')-P), r=reflect(-v,n);',
            '  float f=pow(1.-max(dot(n,v),0.),5.);',
            '  float e=studio(r), soft=.5+.5*n.y;',
            '  vec3 c=e*mix(tint,vec3(1.),f*.7)+tint*colour*(.09+.3*soft*soft);',
            '  float d=length(vec3(abs(L.x)-' + (A + R - 2 * T).toFixed(4) + ',L.yz));',                                  // shade where two links touch
            '  c*=mix(1.,.22+.78*smoothstep(.11,.34,d),join);',
            '  c+=tint*flash*(.25+e*.6);',
            '  c*=smoothstep(-5.6,.4,P.z)*.93+.07;',                                                                            // far links sink into the dark
            '  c=c*(2.51*c+.03)/(c*(2.43*c+.59)+.14);',
            '  gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);',
            '}'].join('\n')));
        gl.linkProgram(pr); gl.useProgram(pr);

        // one link: how far round (x), angle on the tube (y), radius (z), end caps (w)
        var v = [], ix = [], rows = [[0, 0, -1], [0, 1, -1]];
        for (var i = 0; i <= RINGS; i++) rows.push([i / RINGS, 1, 0]);
        rows.push([1, 1, 1], [1, 0, 1]);
        rows.forEach(function (q) { for (var k = 0; k <= SIDES; k++) v.push(q[0], k / SIDES * Math.PI * 2, q[1], q[2]); });
        for (i = 0; i < rows.length - 1; i++) {
            if (rows[i][2] !== rows[i + 1][2]) continue;
            for (var k = 0; k < SIDES; k++) { var a = i * (SIDES + 1) + k, b = a + SIDES + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
        }
        tris = ix.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
        var g = gl.getAttribLocation(pr, 'g'); gl.enableVertexAttribArray(g); gl.vertexAttribPointer(g, 4, gl.FLOAT, false, 0, 0);
        ['rot', 'at', 'size', 'gap', 'view', 'tint', 'colour', 'join', 'spin', 'flash'].forEach(function (u) { loc[u] = gl.getUniformLocation(pr, u); });
        gl.enable(gl.DEPTH_TEST); gl.clearColor(0, 0, 0, 1);
    }

    function ease(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(2 - 2 * x, 3) / 2; }
    function cut(x) { return Math.max(0, Math.min(1, x)); }
    function turn(z, y, x) {                                             // Rz * Ry * Rx, column by column
        var a = Math.cos(z), b = Math.sin(z), c = Math.cos(y), d = Math.sin(y), e = Math.cos(x), f = Math.sin(x);
        return [a * c, b * c, -d, a * d * f - b * e, b * d * f + a * e, c * f, a * d * e + b * f, b * d * e - a * f, c * e];
    }
    function layout() {
        W = pin.clientWidth; H = pin.clientHeight; small = W / H < 0.9;
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = W * dpr; cv.height = H * dpr;
        size = small ? 0.62 : Math.max(0.78, Math.min(1.08, W / H * 0.56));
        if (gl) gl.viewport(0, 0, cv.width, cv.height);
        read(); pos = want; draw();
    }
    function draw() {
        var out = cut((pos - 0.3) / 0.14), inn = cut((pos - 0.56) / 0.16);
        root.style.setProperty('--out', out.toFixed(3));
        root.style.setProperty('--in', (1 - Math.pow(1 - inn, 2)).toFixed(3));
        if (!gl) return;
        var t = still ? 0 : (performance.now() - t0) / 1000;
        var hh = CAM * FOV, hw = hh * W / H, step = PITCH * size;
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniform2f(loc.view, 1 / (FOV * W / H), 1 / FOV);
        gl.uniform1f(loc.size, size);
        gl.uniform1f(loc.spin, 0.35 * Math.sin(t * 0.22) + pos * 0.9 - 0.4);

        // the finished chain: built from the middle link outwards along a soft curve
        var lean = small ? 0.92 : 0.13, bend = small ? -0.05 : 0.045, yaw = small ? -0.16 : -0.22;
        var sway = still ? 0 : Math.sin(t * 0.5) * 0.02;
        var line = [];
        function dir(i) { var z = lean + sway + bend * (i - MID), y = yaw; return [Math.cos(z) * Math.cos(y), Math.sin(z) * Math.cos(y), -Math.sin(y), z, y]; }
        line[MID] = [small ? 0 : hw * 0.02, hh * (small ? -0.3 : -0.36), 0];
        [1, -1].forEach(function (w) {
            for (var i = MID; i + w >= 0 && i + w < COUNT; i += w) {
                var a = dir(i), b = dir(i + w), p = line[i];
                line[i + w] = [0, 1, 2].map(function (k) { return p[k] + w * step * (a[k] + b[k]) / 2; });
            }
        });

        for (var i = 0; i < COUNT; i++) {
            var q = loose[i], away = Math.abs(i - MID), from = 0.06 + (MID - away) * 0.055;
            var k = ease(cut((pos - from) / 0.36)), shut = ease(cut((pos - from - 0.27) / 0.12)), f = 1 - k;
            var d = dir(i), deep = (CAM - q[2]) / CAM;
            var x = q[0] * hw * deep * 0.94, y = (q[1] * 0.56 - (small ? 0.28 : 0.36)) * hh * deep;
            x += Math.sin(t * 0.23 + i * 1.7) * 0.12; y += Math.sin(t * 0.31 + i * 2.3) * 0.13;
            var at = [line[i][0] + (x - line[i][0]) * f, line[i][1] + (y - line[i][1]) * f, line[i][2] + (q[2] - line[i][2]) * f];
            var m = turn(d[3] + f * (q[3] + Math.sin(t * 0.17 + i) * 0.22), d[4] + f * (q[4] + Math.sin(t * 0.21 + i * 2) * 0.3),
                0.62 + (i % 2) * Math.PI / 2 + sway * 4 + f * (q[5] + t * 0.1 * (i % 2 ? 1 : -1)));
            gl.uniformMatrix3fv(loc.rot, false, m);
            gl.uniform3f(loc.at, at[0], at[1], at[2]);
            gl.uniform1f(loc.gap, 0.17 * (1 - shut));
            gl.uniform1f(loc.join, shut);
            if (i === MID) {
                gl.uniform3f(loc.tint, 1 - 0.88 * shut, 0.2 + 0.6 * shut, 0.1 + 0.58 * shut);
                gl.uniform1f(loc.colour, 1);
                gl.uniform1f(loc.flash, Math.sin(cut((pos - 0.66) / 0.2) * Math.PI) * 0.5);
            } else {
                gl.uniform3f(loc.tint, 1.0, 0.95, 0.86);
                gl.uniform1f(loc.colour, 0.06);
                gl.uniform1f(loc.flash, 0);
            }
            // closed: drawn without its two end faces, so no seam shows
            var whole = shut > 0.999, face = SIDES * 6;
            gl.drawElements(gl.TRIANGLES, whole ? tris - face * 2 : tris, gl.UNSIGNED_SHORT, whole ? face * 2 : 0);
        }
    }
    function read() {
        var r = root.getBoundingClientRect();
        want = cut(-r.top / Math.max(1, r.height - H));
    }
    function frame(now) {
        raf = 0;
        var dt = Math.min(80, now - last || 16); last = now;
        read();
        pos += (want - pos) * (still ? 1 : 1 - Math.exp(-dt / 140));
        draw();
        if (near && (!still || Math.abs(want - pos) > 0.001)) raf = requestAnimationFrame(frame);
    }
    function wake() { if (near && !raf) raf = requestAnimationFrame(frame); }

    if (gl) {
        start();
        cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); });
        cv.addEventListener('webglcontextrestored', function () { start(); layout(); });
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { near = es[0].isIntersecting; wake(); }, { rootMargin: '80px' }).observe(root);
    window.addEventListener('scroll', wake, { passive: true });
    window.addEventListener('resize', layout);
    layout(); wake();
    root.classList.add('is-ready');
})();

/* One scroll = one stop, through all of "What we do": every industry, every step of the tape, every
   service and every promise of the fine print, then on to the next section. The page never rests between two. */
(function oneStop() {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var parts = [
        ['[data-ix]', '.ix-tab', function (i, n) { return (i + 0.5) / n; }],
        ['[data-tp]', '.tp-step:not(.tp-step--cta)', function (i, n) { return i / (n - 1); }],
        ['[data-tp-note]', 'p', function () { return 0; }],
        ['[data-mv]', '.mv-face', function (i, n) { return (i + 0.38) / n; }],
        ['[data-fp]', '.fp-item', function (i, n) { return (i + 0.5) / n; }]
    ].map(function (p) {
        var root = document.querySelector(p[0]);
        return root && { root: root, n: root.querySelectorAll(p[1]).length, at: p[2] };
    }).filter(Boolean);
    if (!parts.length) return;

    var raf = 0, to = 0, openAt = 0, loose = false;                 // the glide
    var lastT = 0, lastAt = 0, peak = 0, sum = 0, dir = 0;                      // the wheel
    var base = window.pageYOffset, rest = 0, touching = false, dragging = false;

    function Y() { return window.pageYOffset; }
    // every resting place, top to bottom; the first and last are the end of the hero and the start of the next section
    function stops() {
        var y = Y(), vh = window.innerHeight, out = [];
        parts.forEach(function (p, k) {
            if (!p.root.offsetHeight) return;                       // not shown at this screen size
            var r = p.root.getBoundingClientRect(), top = r.top + y, span = r.height - vh;
            if (!k) out.push(Math.round(top - vh));
            if (span < 60) out.push(Math.round(top));
            else for (var i = 0; i < p.n; i++) out.push(Math.round(top + span * p.at(i, p.n)));
            if (k === parts.length - 1) out.push(Math.round(top + r.height));
        });
        return out;
    }
    function nextStop(S, y, d) {
        var i;
        if (d > 0) { for (i = 0; i < S.length; i++) if (S[i] > y + 8) return S[i]; }
        else for (i = S.length - 1; i >= 0; i--) if (S[i] < y - 8) return S[i];
        return null;
    }
    function within(S, y, d) { return d > 0 ? y >= S[0] - 2 && y < S[S.length - 1] - 8 : y > S[0] + 8 && y <= S[S.length - 1] + 2; }

    function glide(target) {
        var from = Y(), t0 = performance.now(), ms = still ? 1 : Math.abs(target - from) > window.innerHeight * 0.6 ? 820 : 520;
        cancelAnimationFrame(raf);
        clearTimeout(rest);
        to = target; openAt = t0 + ms + 40; sum = 0; loose = false;
        (function go(t) {
            var f = Math.max(0, Math.min(1, (t - t0) / ms));
            window.scrollTo({ top: from + (to - from) * f * f * (3 - 2 * f), behavior: 'instant' });
            // a wheel the browser will not hand over is held at the stop until it has run out
            if (f < 1 || (loose && performance.now() - lastT < 140)) raf = requestAnimationFrame(go);
            else { raf = 0; base = to; }
        })(t0);
    }
    function stop() { cancelAnimationFrame(raf); raf = 0; openAt = 0; loose = false; }

    window.addEventListener('wheel', function (e) {
        dragging = touching = false;
        if (e.ctrlKey || e.defaultPrevented || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (e.target.closest && e.target.closest('.demo-contact-modal, [role="dialog"], .main-nav.open, textarea, select')) return;
        var now = performance.now(), d = Math.abs(e.deltaY) * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1), way = e.deltaY > 0 ? 1 : -1;
        var at = e.timeStamp || now, push = at - lastAt > 130 || way !== dir;                // a new push of the wheel
        if (push) { peak = 0; sum = 0; }
        lastT = now; lastAt = at; dir = way;
        peak = Math.max(peak, d);
        var S = stops(), y = raf ? to : Y();
        if (!raf && now > openAt && !within(S, y, way)) return;     // outside these sections the page scrolls as usual
        if (e.cancelable) e.preventDefault(); else loose = true;
        if (now < openAt) return;
        // a wheel that keeps turning goes on stop by stop; one that is only running out does not
        if (d >= peak * 0.6) sum += d;
        if (!push && sum < 240) { if (raf || Y() === base) return; }
        var target = nextStop(S, y, way);
        if (target !== null && within(S, y, way)) { var l = !e.cancelable; glide(target); loose = l; }
    }, { passive: false });

    // keys
    window.addEventListener('keydown', function (e) {
        var way = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1, ' ': e.shiftKey ? -1 : 1 }[e.key];
        if (!way || e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || (e.key === ' ' && /^(A|BUTTON)$/.test(e.target.tagName))) { stop(); return; }
        if (document.querySelector('.demo-contact-modal.is-open, .main-nav.open')) return;
        var S = stops(), y = raf ? to : Y();
        if (!within(S, y, way)) return;
        e.preventDefault();
        if (performance.now() >= openAt) glide(nextStop(S, y, way));
    });

    // fingers and the scrollbar move the page themselves; when it rests it goes to a whole stop
    function settle() {
        if (raf || touching || dragging) return;
        var S = stops(), y = Y(), best = S[0];
        if (y < S[0] + 4 || y > S[S.length - 1] - 4) { base = y; return; }
        S.forEach(function (s) { if (Math.abs(s - y) < Math.abs(best - y)) best = s; });
        if (Math.abs(best - y) < 3) { base = y; return; }
        if (Math.abs(best - base) < 4 && Math.abs(y - base) > 24) best = nextStop(S, y, y - base) || best;
        glide(best);
    }
    function later() { clearTimeout(rest); if (!raf) rest = setTimeout(settle, 170); }
    window.addEventListener('scroll', later, { passive: true });
    window.addEventListener('touchstart', function () { touching = true; stop(); }, { passive: true });
    ['touchend', 'touchcancel'].forEach(function (k) { window.addEventListener(k, function () { touching = false; later(); }, { passive: true }); });
    window.addEventListener('mousedown', function (e) { dragging = false; if (e.clientX >= document.documentElement.clientWidth) { stop(); dragging = true; } });
    // choosing something (an industry, a link) wins over a glide that is still running
    window.addEventListener('click', function () { if (raf) { stop(); later(); } }, true);
    window.addEventListener('pointermove', function (e) { if (dragging && !e.buttons) { dragging = false; later(); } }, { passive: true });
    window.addEventListener('resize', later);
})();

/* "The Human Perspective": the film behind the reviews loads when the section comes near and plays only while it is on screen */
(function () {
    var film = document.querySelector('[data-voices-film]');
    if (!film || !('IntersectionObserver' in window)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;  // the still picture stays
    film.muted = true;
    new IntersectionObserver(function (list) {
        if (!list[list.length - 1].isIntersecting) { film.pause(); return; }
        if (!film.getAttribute('src')) film.src = film.getAttribute(window.innerWidth < 800 ? 'data-src-small' : 'data-src');
        var p = film.play();
        if (p && p.catch) p.catch(function () {});
    }, { rootMargin: '40% 0px' }).observe(film.closest('section'));
})();
