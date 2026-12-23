/* Begin a Dialogue (contact.php): my words answer as the fields are filled in, and the letter goes to
   submit-contact.php. The line between the two halves is a string: every letter typed plucks it. */
(function () {
    'use strict';
    var root = document.querySelector('.dl'), form = document.getElementById('contactForm');
    if (!root || !form || !window.fetch) return;
    var $ = function (id) { return document.getElementById(id); };
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var ask = $('dlAsk'), next = $('dlNext'), note = $('dlNote'), idle = next.innerHTML;
    var name = $('ctName'), email = $('ctEmail'), phone = $('contactPhoneLocal'), country = $('contactCountryCode'), story = $('ctMessage');
    var busy = false, part = '', spoken = '', wait = 0;

    function first() { return name.value.trim().split(/\s+/)[0].slice(0, 16); }
    function step(k) { return form.querySelector('[data-step="' + k + '"]'); }
    // what I say: a greeting that knows the name, and a line for the field in hand
    var lines = { '': 'Let’s talk.', name: 'What is your name?', email: 'Where can I write?', phone: 'Or shall I call?', need: 'What do you need?', story: 'I am listening.' };
    function words() { return [first() ? 'Hello, ' + first() + '.' : 'Hello.', part === 'name' && first() ? 'Good to meet you.' : lines[part]]; }

    /* ---------- the string ---------- */
    var cv = form.querySelector('.dl-line'), g = cv.getContext('2d'), N = 180, h = new Float32Array(N), v = new Float32Array(N);
    var W = 0, H = 0, raf = 0, seen = true, t = 0, last = 0;
    function size() {
        var d = Math.min(2, window.devicePixelRatio || 1);
        W = cv.clientWidth; H = cv.clientHeight;
        cv.width = Math.round(W * d); cv.height = Math.round(H * d);
        g.setTransform(d, 0, 0, d, 0, 0);
    }
    function pluck(x, power) {
        if (still) return;
        // up on one side and down on the other, so the wave runs out and the string comes back to rest
        var c = x / Math.max(1, W) * (N - 1), wide = (W < 700 ? 52 : 74) / Math.max(1, W) * N;
        for (var i = 1; i < N - 1; i++) { var e = (i - c) / wide; v[i] += power * 0.42 * e * Math.exp(-e * e) * 5 / wide * 1.6; }
        run();
    }
    function draw(now) {
        raf = 0;
        if (!seen) return;
        var dt = Math.min(0.04, (now - (last || now)) / 1000), i, k, y;
        last = now; t += dt;
        for (k = 0; k < 5; k++) {
            for (i = 1; i < N - 1; i++) v[i] = (v[i] + (h[i - 1] + h[i + 1] - 2 * h[i]) * 0.3 - h[i] * 0.0016) * 0.9925;
            for (i = 1; i < N - 1; i++) h[i] = h[i] + v[i];
        }
        var m = H / 2, root2 = getComputedStyle(document.body);
        g.clearRect(0, 0, W, H);
        // only the wave itself is painted, never a whole strip: our words stand right above it
        var line = new Path2D(), px = 0, py = m;
        for (i = 0; i < N; i++) {
            // soft limit: however fast the typing, the line stays clear of the words
            y = m + 30 * Math.tanh(h[i] / 30) + (still ? 0 : (Math.sin(i * 0.05 + t * 0.9) * 2.4 + Math.sin(i * 0.021 - t * 0.6) * 2.6) * Math.sin(i / (N - 1) * Math.PI));
            var x = i / (N - 1) * W;
            if (i) line.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2); else line.moveTo(0, y);
            px = x; py = y;
        }
        line.lineTo(W, py);
        [['--dl-paper', H, 0, m + 0.5], ['--dl-black', 0, m - 0.5, H]].forEach(function (c) {
            var area = new Path2D(line);
            area.lineTo(W, c[1]); area.lineTo(0, c[1]); area.closePath();
            g.save();
            g.beginPath(); g.rect(0, c[2], W, c[3] - c[2]); g.clip();
            g.fillStyle = root2.getPropertyValue(c[0]);
            g.fill(area);
            g.restore();
        });
        if (!still) run();
    }
    function run() { if (!raf && seen) raf = requestAnimationFrame(draw); }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (l) { seen = l[0].isIntersecting; last = 0; run(); }).observe(form);

    // where the last letter stands, so the string is plucked just above it
    var pen = document.createElement('canvas').getContext('2d'), way = 1;
    function typed(el) {
        var s = getComputedStyle(el), r = el.getBoundingClientRect();
        pen.font = s.fontStyle + ' ' + s.fontWeight + ' ' + s.fontSize + ' ' + s.fontFamily;
        var w = pen.measureText(el.value.split('\n').pop()).width;
        way = -way;
        pluck(r.left + (w % Math.max(1, r.width)), way * (7 + Math.random() * 5));
    }

    /* ---------- the talk ---------- */
    function speak(say) {
        clearTimeout(wait);
        if (say.join() === spoken) { ask.classList.remove('is-out'); return; }
        var old = ask.querySelectorAll('span, em'), fresh = [old[0].textContent !== say[0], old[1].textContent !== say[1]];
        [0, 1].forEach(function (i) { if (fresh[i]) old[i].classList.add('is-out'); });
        wait = setTimeout(function () {
            spoken = say.join();
            [0, 1].forEach(function (i) {
                var e = old[i];
                e.textContent = say[i];
                e.classList.remove('is-out');
                if (!fresh[i]) return;
                e.classList.add('is-in'); void e.offsetWidth; e.classList.remove('is-in');
            });
        }, still ? 0 : 260);
    }
    // the first thing that still needs a word, or nothing
    function problem() {
        if (!name.value.trim()) return ['name', 'Please tell me your name.', name];
        if (!email.value.trim() || !email.checkValidity()) return ['email', 'Please check the email address.', email];
        if (phone.value.trim() && !/^[0-9+()\-\s]{5,24}$/.test(phone.value.trim())) return ['phone', 'Please use numbers only for the phone.', phone];
        if (!story.value.trim()) return ['story', 'Please write a few words for me.', story];
        return null;
    }
    function clear() { note.textContent = ''; Array.prototype.forEach.call(form.querySelectorAll('.is-wrong'), function (e) { e.classList.remove('is-wrong'); }); }
    function grow() { story.style.height = 'auto'; story.style.height = story.scrollHeight + 'px'; }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        if (busy) return;
        clear();
        var bad = problem();
        if (bad) {
            step(bad[0]).classList.add('is-wrong');
            pluck(W * 0.2, 22); pluck(W * 0.5, -20);
            bad[2].focus();
            note.textContent = bad[1];
            return;
        }
        var local = phone.value.trim();
        $('contactPhoneFull').value = !local ? '' : local.charAt(0) === '+' ? local : country.value + ' ' + local;
        busy = true;
        next.disabled = true;
        next.textContent = 'Sending\u2026';
        fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } })
            .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (!r.ok || !d.success) throw new Error(d.message || 'Your message could not be sent. Please try again later.'); return d; }); })
            .then(function () {
                document.activeElement.blur();
                form.style.height = form.offsetHeight + 'px';
                root.classList.add('is-sent');
                form.querySelector('.dl-yours').setAttribute('inert', '');
                window.scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
                speak(['Thank you, ' + first() + '.', 'Now it is my turn.']);
                setTimeout(function () { form.style.height = ''; ask.setAttribute('tabindex', '-1'); ask.setAttribute('role', 'status'); ask.focus({ preventScroll: true }); }, 1450);
            })
            .catch(function (err) { busy = false; next.disabled = false; next.innerHTML = idle; note.textContent = err.message === 'Failed to fetch' ? 'No connection. Please try again.' : err.message; });
    });
    form.addEventListener('input', function (e) {
        clear();
        if (e.target === story) grow();
        if (e.target.classList.contains('dl-say')) typed(e.target);
        if (e.target.type === 'checkbox') { var r = e.target.getBoundingClientRect(); pluck(r.left + r.width / 2, e.target.checked ? -16 : 12); }
        if (e.target === name) speak(words());
    });
    form.addEventListener('focusin', function (e) { var s = e.target.closest('.dl-step'); if (s && !busy) { part = s.dataset.step; speak(words()); } });
    story.addEventListener('keydown', function (e) { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); form.requestSubmit(); } });
    var code = $('ctCountryCode');
    function sync() { code.textContent = country.value; }
    country.addEventListener('change', function () { sync(); phone.focus({ preventScroll: true }); });

    form.noValidate = true;
    root.classList.add('is-live');
    size(); sync(); grow(); run();
    window.addEventListener('resize', function () { size(); grow(); run(); });
    setTimeout(function () { pluck(W * 0.3, -16); }, 700);
})();
