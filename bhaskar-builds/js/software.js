/* Software pages: which of the five frames is on, and words that come up as they reach the screen.
   The 3D object listens to the stage's "sw-frame" event (js/software-scene.min.js). */
(function () {
    var main = document.querySelector('.sw');
    var stage = main && main.querySelector('[data-sw-stage]');
    if (!stage) return;
    main.classList.add('is-live');
    var frames = Array.prototype.slice.call(stage.querySelectorAll('.sw-frame'));
    var marks = Array.prototype.slice.call(stage.querySelectorAll('.sw-index li'));
    var last = frames.length - 1, now = -1, waiting = false;
    function run() { return stage.offsetHeight - window.innerHeight; }
    function update() {
        waiting = false;
        var p = Math.min(1, Math.max(0, -stage.getBoundingClientRect().top / run()));
        var i = Math.min(last, Math.floor(p * (last + 1)));
        if (i === now) return;
        now = i;
        stage.dataset.frame = i;
        frames.forEach(function (f, k) { f.classList.toggle('is-on', k === i); f.classList.toggle('is-past', k < i); });
        marks.forEach(function (m, k) {
            m.classList.toggle('is-on', k === i - 1);
            m.firstElementChild.setAttribute('aria-current', k === i - 1 ? 'step' : 'false');
        });
        stage.dispatchEvent(new CustomEvent('sw-frame', { detail: i }));
    }
    function ask() { if (!waiting) { waiting = true; requestAnimationFrame(update); } }
    window.addEventListener('scroll', ask, { passive: true });
    window.addEventListener('resize', ask);
    marks.forEach(function (m, k) {
        m.firstElementChild.addEventListener('click', function () {
            window.scrollTo({ top: stage.getBoundingClientRect().top + window.scrollY + run() * (k + 1.5) / (last + 1), behavior: 'smooth' });
        });
    });
    update();

    var ups = main.querySelectorAll('[data-up]');
    if (!('IntersectionObserver' in window)) { Array.prototype.forEach.call(ups, function (e) { e.classList.add('is-in'); }); return; }
    var seen = new IntersectionObserver(function (list) {
        list.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    Array.prototype.forEach.call(ups, function (e) { seen.observe(e); });
})();
