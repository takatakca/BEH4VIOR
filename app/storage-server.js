/*
 * BEH4VIOR storage adapter: the BEH4VIOR server, behind a TAKATAK-V1 session.
 * Same three calls as storage-local.js. The page awaits BEH4VIOR_STORE_READY,
 * which resolves to the store, or to null when nobody is signed in.
 */
(function () {
  var state = { child: null, days: {}, consent: null, policyVersion: null }, daySubs = [], childSubs = [];
  var note = document.getElementById('note');
  function t(k, v) { return window.BEH4VIOR_I18N ? window.BEH4VIOR_I18N.t(k, v) : k; }
  function api(method, url, body) {
    return fetch(url, { method: method, credentials: 'same-origin', cache: 'no-store',
      headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined })
      .then(function (r) {
        if (r.status === 401) { var e = new Error('signed out'); e.code = 'signed_out'; throw e; }
        if (r.status === 403) { var e0 = new Error('consent required'); e0.code = 'consent_required'; throw e0; }
        if (r.status === 400 || r.status === 413) { var e2 = new Error('rejected'); e2.code = 'rejected'; throw e2; }
        if (!r.ok) { var e3 = new Error('unavailable'); e3.code = 'unavailable'; throw e3; }
        return r.json();
      });
  }
  function daySnap() {
    return { metadata: { fromCache: false }, docs: Object.keys(state.days).sort().map(function (id) { return { id: id, data: function () { return state.days[id]; } }; }) };
  }
  function childSnap() { return { exists: !!state.child, data: function () { return state.child; } }; }
  function publish() { var d = daySnap(), c = childSnap(); daySubs.forEach(function (f) { f(d); }); childSubs.forEach(function (f) { f(c); }); }
  function load() { return api('GET', '/api/state').then(function (s) { state.child = s.child || null; state.days = s.days || {}; state.consent = s.consent || null; state.policyVersion = s.policyVersion || null; return s; }); }
  var store = {
    // The parent's own data: a downloadable copy, and a delete that really deletes (server DELETE /api/everything).
    exportUrl: '/api/export',
    deleteEverything: function () {
      return api('DELETE', '/api/everything').then(function () { state.child = null; state.days = {}; state.consent = null; publish(); });
    },
    // Parental consent: the server saves nothing about a child until the parent has agreed to the current policy.
    needsConsent: function () { return !state.consent; },
    giveConsent: function () {
      return api('PUT', '/api/consent', { accepted: true, version: state.policyVersion }).then(function (r) { state.consent = r.consent; });
    },
    doc: function () {
      return {
        onSnapshot: function (next) { childSubs.push(next); setTimeout(function () { next(childSnap()); }, 0); return function () {}; },
        set: function (data) { return api('PUT', '/api/child', { name: String(data.name || '') }).then(function () { state.child = { name: String(data.name || '') }; }); }
      };
    },
    collection: function () {
      return {
        onSnapshot: function (next) { daySubs.push(next); setTimeout(function () { next(daySnap()); }, 0); return function () {}; },
        doc: function (id) {
          return { set: function (data) { return api('PUT', '/api/days/' + encodeURIComponent(id), data).then(function () { state.days[id] = JSON.parse(JSON.stringify(data)); }); } };
        }
      };
    }
  };
  window.BEH4VIOR_STORE_READY = load().then(function (s) {
    function showWho() {
      if (!note) return;
      note.textContent = '';
      var who = document.createElement('span'); who.textContent = t('store.signedInAs', { name: s.displayName || t('store.yourAccount') });
      var form = document.createElement('form'); form.method = 'post'; form.action = '/auth/logout';
      var out = document.createElement('button'); out.type = 'submit'; out.textContent = t('store.signOut');
      form.appendChild(out); note.appendChild(who); note.appendChild(form);
    }
    showWho();
    if (window.BEH4VIOR_I18N) window.BEH4VIOR_I18N.onChange(showWho);
    // Pick up changes made on another device when the page comes back to the front.
    document.addEventListener('visibilitychange', function () { if (!document.hidden) load().then(publish, function () {}); });
    return store;
  }, function (e) {
    if (e.code !== 'signed_out') window.BEH4VIOR_UNAVAILABLE = t('store.unreachable');
    return null;
  });
})();
