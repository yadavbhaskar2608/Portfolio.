/* This copy of the site has no server behind it: a form opens the visitor's email app with the message
   filled in, and says so. Made by tools/export-static.php. */
(function () {
    'use strict';
    var EMAIL = "yadavbhaskar2608@gmail.com", real = window.fetch;
    var forms = /\/(submit-contact|submit-lead|subscribe-newsletter)(\.php)?$/;
    var labels = { name: 'Name', email: 'Email', phone: 'Phone', company: 'Company', message: 'Message' };
    window.fetch = function (url, options) {
        var path = new URL(typeof url === 'string' ? url : url.url || String(url), location.href).pathname, hit = path.match(forms);
        if (!hit || !options || !(options.body instanceof FormData)) return real.apply(window, arguments);
        var data = options.body, lines = [], news = hit[1] === 'subscribe-newsletter';
        if (!data.get('phone') && data.get('phone_number')) data.set('phone', ((data.get('phone_country') || '') + ' ' + data.get('phone_number')).trim());
        Object.keys(labels).forEach(function (key) {
            var value = String(data.get(key) || '').trim();
            if (value) lines.push(labels[key] + ': ' + value);
        });
        var needs = data.getAll('services[]').concat(data.getAll('services')).join(', ');
        if (needs) lines.push('Needs: ' + needs);
        var subject = news ? 'Please add me to Notes & Notions' : 'New enquiry from ' + (data.get('name') || 'the website');
        location.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
        // not a success: nothing is sent until the visitor presses Send
        return Promise.resolve(new Response(JSON.stringify({
            success: false,
            message: 'Almost there: press Send in your email app. If it did not open, write to ' + EMAIL + '.'
        }), { status: 422, headers: { 'Content-Type': 'application/json' } }));
    };
})();