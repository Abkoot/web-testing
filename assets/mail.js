(function(K) {
  /* Same Google Apps Script sender as koot.ae: emails sales@koot.ae and saves a row in the enquiries sheet. */
  K.config = { scriptUrl: 'https://script.google.com/macros/s/AKfycbzJpOGfygOtJ_v__SuCXFyj7O_rnjbsc7lt_snM4UHQdAJhEISDwiNjvbnwzZ4Yqiuj/exec', enquiryEndpoint: '', rfqTo: ['sales@koot.ae'], timeoutMs: 20000 };
  function post(url, body, plain) { /* plain: text/plain needs no CORS preflight, which Apps Script cannot answer */
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctl) ctl.abort(); }, K.config.timeoutMs);
    return Promise.race([
      fetch(url, { method: 'POST', headers: { 'Content-Type': plain ? 'text/plain;charset=utf-8' : 'application/json', Accept: 'application/json' }, body: JSON.stringify(body), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { return r.json().catch(function () { throw new Error('HTTP ' + r.status); }); })
        .then(function (j) { if (String(j.success) !== 'true') throw new Error(j.message || 'not sent'); return j; }),
      new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, K.config.timeoutMs + 500); })
    ]).then(function (j) { clearTimeout(timer); return j; }, function (e) { clearTimeout(timer); throw e; });
  }
  K.send = function (data) {
    var c = data.customer || {};
    /* readable fields only, with the visitor as reply-to */
    var fields = { Reference: data.reference, Company: c.company, Name: c.name, Email: c.email, Phone: c.phone,
      Business: c.business, Destination: c.destination, Volume: c.volume,
      'Product lines': (data.productLines || []).join(', '), Message: data.notes };
    var tries = [];
    if (K.config.scriptUrl) tries.push(function () {
      return post(K.config.scriptUrl, Object.assign({ subject: data._subject, Language: 'en', Page: location.href }, fields), true);
    });
    if (K.config.enquiryEndpoint) tries.push(function () {
      return post(K.config.enquiryEndpoint, Object.assign({ _subject: data._subject, _replyto: data.replyTo, _template: 'table', _captcha: 'false' }, fields));
    });
    if (!tries.length) return Promise.reject(new Error('not configured'));
    return tries.reduce(function (p, t) { return p.catch(t); }, Promise.reject(new Error('start')));
  };
})(window.KOOT);
