/* Turn-in button shared by every Algebra 1 lab.
 * Sends the student's report to the teacher's Google Sheet (Apps Script web app in config.js).
 * Usage: TurnIn.mount(element, { lesson:'3.1', module:'Rise & Run Marble Lab', name:'Ana Ruiz', data:()=>({...}) })
 */
(function () {
  var CFG = window.ALG1_CONFIG || {};
  var css = '' +
    '.ti{border:2px solid var(--ti-line,#d9480f);border-radius:14px;padding:16px 18px;display:grid;gap:10px;background:var(--ti-bg,transparent)}' +
    '.ti h3{margin:0}.ti p{margin:0}.ti .tirow{display:flex;flex-wrap:wrap;gap:10px;align-items:end}' +
    '.ti label{display:grid;gap:4px;font-size:.9rem;font-weight:700;flex:0 1 280px}' +
    '.ti input{font:inherit;padding:10px 12px;border-radius:10px;border:2px solid #b9b2a4;min-width:0;background:#fff;color:#1d1b18}' +
    '.ti button{font:inherit;font-weight:700;padding:11px 20px;border-radius:999px;border:0;background:#d9480f;color:#fff;cursor:pointer;min-height:44px}' +
    '.ti button[disabled]{opacity:.6;cursor:default}.ti .timsg{font-weight:700}.ti .ok{color:#1f7a4d}.ti .bad{color:#b42318}';
  function addCss() {
    if (document.getElementById('ti-css')) return;
    var s = document.createElement('style'); s.id = 'ti-css'; s.textContent = css; document.head.appendChild(s);
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function firstName(n) { return String(n || '').trim().split(/\s+/)[0] || ''; }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function send(url, body) {
    return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body, redirect: 'follow' })
      .then(function (r) { return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error((j && j.error) || 'not saved'); return 'confirmed'; })
      .catch(function (err) {
        if (err && err.message && err.message !== 'Failed to fetch' && !/NetworkError|Load failed/i.test(err.message)) throw err;
        // Some school networks block reading the reply. Send again without reading it; the sheet keeps only one copy.
        return fetch(url, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: body })
          .then(function () { return 'sent'; });
      });
  }

  function mount(el, opt) {
    if (!el) return;
    addCss();
    var key = 'turnin:' + opt.lesson;
    var saved = store(key) || {};
    var first = saved.first || firstName(opt.name);
    var url = CFG.submitUrl;
    var when = saved.at ? new Date(saved.at).toLocaleString([], { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : '';
    el.innerHTML = '<div class="ti"><h3>Turn it in</h3>' +
      (url ? '<p class="small">Type your first name, then tap the button. Your teacher gets this report. You can turn it in again later if you keep working.</p>' +
        '<div class="tirow"><label>First name<input class="tif" autocomplete="given-name" value="' + esc(first) + '"></label>' +
        '<button type="button" class="tib">' + (saved.at ? 'Turn in again' : 'Turn it in') + '</button></div>' +
        '<p class="timsg ok" aria-live="polite">' + (saved.at ? '✓ Turned in ' + esc(when) : '') + '</p>'
        : '<p>Online turn-in is not switched on yet. Show this screen to your teacher.</p>') + '</div>';
    if (!url) return;
    var b = el.querySelector('.tib'), msg = el.querySelector('.timsg');
    b.addEventListener('click', function () {
      var f = el.querySelector('.tif').value.trim();
      if (!f) { msg.className = 'timsg bad'; msg.textContent = 'Type your first name first.'; return; }
      var payload = { kind: 'lab', lesson: opt.lesson, module: opt.module, first: f, submissionId: newId(), sentAt: new Date().toISOString() };
      var d = opt.data(); for (var k in d) payload[k] = d[k];
      b.disabled = true; msg.className = 'timsg'; msg.textContent = 'Sending…';
      send(url, JSON.stringify(payload)).then(function (how) {
        store(key, { first: f, at: Date.now(), id: payload.submissionId });
        msg.className = 'timsg ok';
        msg.textContent = how === 'confirmed' ? '✓ Turned in. Your teacher has it.' : '✓ Sent. If your teacher does not see it, show them this screen.';
        b.textContent = 'Turn in again'; b.disabled = false;
      }).catch(function () {
        msg.className = 'timsg bad'; msg.textContent = 'Did not go through. Check the Wi-Fi and try again, or show this screen to your teacher.';
        b.disabled = false;
      });
    });
  }
  window.TurnIn = { mount: mount };
})();
