/* AI Garage: which step is on, and the night shift (each messy line is rewritten as it climbs the
   screen). The mind (js/garage-scene.min.js) listens to "gr-frame". */
(function () {
    var stage = document.querySelector('[data-garage]');
    if (!stage) return;
    var frames = Array.prototype.slice.call(stage.querySelectorAll('.gr-frame'));
    var marks = Array.prototype.slice.call(stage.querySelectorAll('.gr-index button'));
    var jobs = Array.prototype.slice.call(document.querySelectorAll('.ns-job'));
    var last = frames.length - 1, now = -1, waiting = false;
    document.documentElement.classList.add('gr-live');
    function run() { return stage.offsetHeight - window.innerHeight; }
    function update() {
        waiting = false;
        var p = Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / run()));
        var i = Math.min(last, Math.floor(p * frames.length));
        if (i !== now) {
            now = i;
            stage.dataset.frame = i;
            frames.forEach(function (f, k) { f.classList.toggle('is-on', k === i); f.classList.toggle('is-past', k < i); });
            marks.forEach(function (m, k) { m.classList.toggle('is-on', k === i - 1); m.setAttribute('aria-current', k === i - 1 ? 'step' : 'false'); });
            stage.dispatchEvent(new CustomEvent('gr-frame', { detail: i }));
        }
        // a job is done once it passes the light line, two thirds down the screen
        var line = window.innerHeight * 0.66;
        jobs.forEach(function (j) { j.classList.toggle('is-done', j.getBoundingClientRect().top < line); });
    }
    function ask() { if (!waiting) { waiting = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    marks.forEach(function (m, k) {
        m.addEventListener('click', function () {
            window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY + run() * (k + 1.45) / frames.length, behavior: 'smooth' });
        });
    });
    update();
})();

/* Try it: the visitor writes a messy message and it is sorted as they type. A small set of rules that
   runs here in the browser; nothing is sent anywhere. */
(function () {
    var box = document.querySelector('[data-try]');
    if (!box) return;
    var input = box.querySelector('textarea'), mirror = box.querySelector('.tr-mirror'), out = box.querySelector('.tr-out');
    var picks = Array.prototype.slice.call(box.querySelectorAll('.tr-pick'));
    var rows = {};
    Array.prototype.forEach.call(out.querySelectorAll('[data-f]'), function (r) { rows[r.dataset.f] = r; });

    // what to look for, in this order; a part already taken is not used again
    var FIND = [
        ['contact', /[\w.+-]+@[\w-]+(?:\.[\w-]+)+|\+?\d[\d -]{8,13}\d/gi],
        ['ref', /#\s?[a-z]*-?\d+|\b(?:inv|po|so|ord)[- ]?\d+\b/gi],
        ['amount', /(?:₹|rs\.?|inr|\$|€|£)\s?\d[\d,.]*(?:\s?(?:k|lakhs?|crores?|million|m))?\b|\b\d[\d,.]*\s?(?:k|lakhs?|crores?|million|rupees|dollars|euros)\b/gi],
        ['when', /\b(?:by|before|on|until|till)?\s?(?:today|tonight|tomorrow|asap|mon(?:day)?|tues?(?:day)?|wed(?:nesday)?|thu(?:rs(?:day)?)?|fri(?:day)?|sat(?:urday)?|sunday|next week|next month|this week|month end|end of (?:the )?(?:day|week|month))\b(?:\s(?:at\s)?\d{1,2}(?::\d\d)?\s?(?:am|pm))?|\b(?:at\s)?\d{1,2}(?::\d\d)?\s?(?:am|pm)\b|\b\d{1,2}(?:st|nd|rd|th)?\s(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/gi],
        ['what', /\b\d[\d,]*\s(?:boxes|box|units?|pieces?|pcs|chairs?|tables?|desks?|laptops?|cartons?|bags?|kgs?|tons?|litres?|rooms?|people|seats?|days?|items?|packs?|sets?|bottles?|shirts?)\b/gi]
    ];
    var TEAMS = [
        ['Support', /\b(broken|damaged?|late|wrong|complain\w*|not working|stopped|refund|angry|issue|problem|never (?:came|arrived)|still waiting|missing)\b/i, 'Open a ticket, say sorry, send a date'],
        ['HR', /\b(leave|holiday|sick|salary|joining|interview)\b/i, 'Check the balance, ask the manager'],
        ['Accounts', /\b(invoice|payment|paid|bill|gst|due|overdue)\b/i, 'Match with the order, set a reminder'],
        ['Calendar', /\b(meet|meeting|visit|demo)\b/i, 'Find a free slot, send the invite'],
        ['Sales', /\b(send|need|want|order|quote|price|buy|deliver|rate)\b/i, 'Check stock, draft the quote'],
        ['Calendar', /\b(call|talk|speak)\b/i, 'Find a free slot, call back']
    ];
    var URGENT = /\b(urgent\w*|asap|immediately|right now|today|fast|quick(?:ly)?)\b|!{2,}/i;

    function tidy(f, s) {
        s = s.trim().replace(/\s+/g, ' ');
        if (f === 'when') s = s.replace(/^(by|before|on|until|till|at)\s/i, '');
        if (f === 'contact') return s;
        return s.charAt(0).toUpperCase() + s.slice(1);
    }
    function set(f, value) {
        var r = rows[f], b = r.querySelector('b');
        if (b.textContent === value) return;
        b.textContent = value;
        r.classList.toggle('is-on', !!value);
        if (value) { r.classList.remove('is-new'); void r.offsetWidth; r.classList.add('is-new'); }
    }
    function read() {
        var text = input.value, used = [], got = {};
        FIND.forEach(function (f) {
            var m;
            f[1].lastIndex = 0;
            while ((m = f[1].exec(text))) {
                var a = m.index + (m[0].length - m[0].replace(/^\s+/, '').length), b = m.index + m[0].length;
                if (a === b) { f[1].lastIndex++; continue; }
                if (used.some(function (u) { return a < u[1] && b > u[0]; })) continue;
                used.push([a, b]);
                (got[f[0]] = got[f[0]] || []).push(tidy(f[0], text.slice(a, b)));
            }
        });
        // the same words again, underneath, with a light line under what was understood
        used.sort(function (x, y) { return x[0] - y[0]; });
        mirror.textContent = '';
        var at = 0;
        used.forEach(function (u) {
            mirror.appendChild(document.createTextNode(text.slice(at, u[0])));
            var k = document.createElement('mark');
            k.textContent = text.slice(u[0], u[1]);
            mirror.appendChild(k);
            at = u[1];
        });
        mirror.appendChild(document.createTextNode(text.slice(at) + '\n'));

        ['what', 'when', 'amount', 'ref', 'contact'].forEach(function (f) { set(f, (got[f] || []).slice(0, 2).join(', ')); });
        var said = text.trim().length > 8, team = null;
        TEAMS.some(function (t) { if (t[1].test(text)) { team = t; return true; } return false; });
        set('urgent', said ? (URGENT.test(text) ? 'High' : 'Normal') : '');
        set('team', said ? (team ? team[0] : 'A person, to be safe') : '');
        set('next', said ? (team ? team[2] : 'Ask one clear question back') : '');
        input.style.height = 'auto';
        input.style.height = input.scrollHeight + 'px';
    }

    // an example writes itself when the box is first seen; the visitor can take over at any time
    var typing = 0;
    function type(text) {
        clearInterval(typing);
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { input.value = text; read(); return; }
        var n = 0;
        input.value = ''; read();
        typing = setInterval(function () {
            n += 1;
            input.value = text.slice(0, n);
            read();
            if (n >= text.length) clearInterval(typing);
        }, 30);
    }
    function pick(p) { picks.forEach(function (q) { q.classList.toggle('is-on', q === p); }); type(p.dataset.text); }
    picks.forEach(function (p) { p.addEventListener('click', function () { pick(p); }); });
    input.addEventListener('input', function () { clearInterval(typing); picks.forEach(function (q) { q.classList.remove('is-on'); }); read(); });
    input.addEventListener('focus', function () { clearInterval(typing); });
    window.addEventListener('resize', read);
    if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (l, o) { if (l[0].isIntersecting) { o.disconnect(); if (!input.value) pick(picks[0]); } }, { threshold: 0.35 }).observe(box);
    } else pick(picks[0]);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(read);
})();
