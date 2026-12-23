(function () {
  var form = document.getElementById('leadCampaignForm');
  var statusEl = document.getElementById('leadFormStatus');
  var successEl = document.getElementById('leadSuccess');
  var submitBtn = document.getElementById('leadSubmitBtn');
  var cfg = window.LEAD_CAMPAIGN || {};

  if (!form) return;

  function setStatus(message, type) {
    if (!statusEl) return;
    statusEl.textContent = message || '';
    statusEl.classList.remove('is-error', 'is-ok');
    if (type) statusEl.classList.add(type);
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    setStatus('');

    var data = new FormData(form);
    if ((data.get('website') || '').toString().trim() !== '') {
      form.hidden = true;
      if (successEl) successEl.hidden = false;
      return;
    }

    var name = (data.get('name') || '').toString().trim();
    var email = (data.get('email') || '').toString().trim();
    var phone = (data.get('phone') || '').toString().trim();
    var message = (data.get('message') || '').toString().trim();

    if (!name) {
      setStatus('Please enter your name.', 'is-error');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('Please enter a valid email.', 'is-error');
      return;
    }
    if (!phone) {
      setStatus('Please enter your phone number.', 'is-error');
      return;
    }
    if (!message) {
      setStatus('Please tell me what you need.', 'is-error');
      return;
    }

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.querySelector('span').textContent = 'Sending…';
    }

    fetch(cfg.submitUrl || 'submit-lead.php', {
      method: 'POST',
      body: data,
      headers: { Accept: 'application/json' },
    })
      .then(function (res) {
        return res.json().then(function (payload) {
          return { ok: res.ok, payload: payload };
        });
      })
      .then(function (result) {
        if (!result.ok || !result.payload || !result.payload.success) {
          throw new Error((result.payload && result.payload.message) || 'Could not send. Try again.');
        }
        form.hidden = true;
        if (successEl) successEl.hidden = false;
      })
      .catch(function (err) {
        setStatus(err.message || 'Something went wrong.', 'is-error');
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.querySelector('span').textContent = 'Get my free plan';
        }
      });
  });
})();
