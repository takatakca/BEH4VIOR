(async function () {
  const I18N = window.BEH4VIOR_I18N, t = I18N.t;
  // [key, label, default goal] in the page's language; rebuilt when the language changes.
  let PERIODS = [], LABEL = {}, TEXT = {};
  const loadPeriods = () => {
    PERIODS = I18N.keys.map(k => [k].concat(I18N.period(k)));
    LABEL = Object.fromEntries(PERIODS.map(p => [p[0], p[1]]));
    TEXT = Object.fromEntries(PERIODS.map(p => [p[0], p[2]]));
  };
  loadPeriods();
  const POINTS = { happy: 20, ok: 10 };
  const FACE_NAME = new Proxy({}, { get: (o, k) => t('face.' + String(k)) });

  const main = document.getElementById('main');
  const statusEl = document.getElementById('status');
  let db = null, days = {}, child = '', loaded = false, sel = null, dirty = false, armed = false, wipeArmed = false, consentOpen = false;
  const pend = {};

  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const toS = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const shift = (s, n) => { const d = toD(s); do { d.setDate(d.getDate() + n); } while (d.getDay() === 0 || d.getDay() === 6); return toS(d); };
  const longDate = s => toD(s).toLocaleDateString(I18N.locale, { weekday: 'long', month: 'short', day: 'numeric' });
  const weekday = s => toD(s).toLocaleDateString(I18N.locale, { weekday: 'long' });
  const blank = date => ({ date, faces: {}, cellNotes: {}, proud: '', notes: '', goals: [] });
  const getDay = date => days[date] || blank(date);
  const ensure = date => (days[date] = days[date] || blank(date));
  const route = () => ['today', 'report', 'week'].includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  const score = d => (d.goals || []).reduce((n, g) => n + (POINTS[(d.faces || {})[g.period]] || 0), 0);
  const say = t => { statusEl.textContent = t; };

  function face(t) {
    const mouth = { happy: '<path d="M8 14.2c1.7 2.6 6.3 2.6 8 0"/>', ok: '<path d="M8.5 15.3h7"/>', sad: '<path d="M8 16.6c1.7-2.6 6.3-2.6 8 0"/>', missed: '<path d="M5.5 18.5 18.5 5.5"/>' }[t];
    const eyes = t === 'missed' ? '' : '<circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/>';
    return '<svg class="' + t + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.2"/>' + eyes + mouth + '</svg>';
  }
  function faceButtons(period, current, kinds) {
    return '<div class="faces">' + kinds.map(k =>
      '<button type="button" class="face" data-face="' + k + '" data-period="' + period + '" aria-pressed="' + (current === k) + '" aria-label="' + FACE_NAME[k] + ', ' + esc(LABEL[period]) + '" title="' + FACE_NAME[k] + '">' + face(k) + '</button>').join('') + '</div>';
  }
  const STAR = '<path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/>';

  function viewToday(d) {
    if (!d.goals || !d.goals.length) {
      return '<div class="empty"><h2>' + esc(t('today.none.h', { day: weekday(d.date) })) + '</h2><p>' + t('today.none.p') + '</p></div>';
    }
    const pct = score(d), C = 2 * Math.PI * 50, rated = d.goals.filter(g => d.faces[g.period]).length;
    const stars = d.goals.map(g => { const f = d.faces[g.period]; return '<svg viewBox="0 0 24 24" class="' + (f === 'happy' ? 'full' : f === 'ok' ? 'half' : '') + '">' + STAR + '</svg>'; }).join('');
    const hint = rated === 0 ? t('today.hint0') : pct === 100 ? t('today.hint100') : t('today.hintN', { n: rated });
    return '<section class="score"><div class="ring"><svg viewBox="0 0 116 116"><circle cx="58" cy="58" r="50" fill="none" stroke="var(--pen-soft)" stroke-width="11"/>' +
      '<circle class="fill" cx="58" cy="58" r="50" fill="none" stroke="var(--star)" stroke-width="11" stroke-linecap="round" stroke-dasharray="' + C + '" stroke-dashoffset="' + (C * (1 - pct / 100)) + '"/></svg><b>' + pct + '%</b></div>' +
      '<div class="score-text"><h1>' + (child ? esc(t('today.titleNamed', { name: child })) : t('today.title')) + '</h1><div class="stars" aria-label="' + esc(t('today.pct', { n: pct })) + '">' + stars + '</div><p class="muted">' + hint + '</p></div></section>' +
      '<ol class="goals">' + d.goals.map((g, i) =>
        '<li class="goal"><div class="goal-head"><span>' + esc(LABEL[g.period] || g.period) + '</span><span class="tag ' + (g.kind === 'fix' ? 'fix' : 'keep') + '">' + (g.kind === 'fix' ? t('tag.fix') : t('tag.keep')) + '</span></div>' +
        '<textarea id="goal-' + i + '" data-goal="' + i + '" rows="1" aria-label="' + esc(t('goal.n', { n: i + 1 })) + '">' + esc(g.text) + '</textarea>' +
        '<div class="goal-foot"><span class="why">' + (g.why ? esc(weekday(g.from)) + ': ' + esc(g.why) : '') + '</span>' + faceButtons(g.period, d.faces[g.period], ['happy', 'ok', 'sad']) + '</div></li>').join('') + '</ol>' +
      '<p class="muted">' + t('today.foot') + '</p>';
  }

  function viewReport(d) {
    const next = shift(d.date, 1), has = (getDay(next).goals || []).length > 0;
    return '<h1>' + t('report.h') + '</h1><div class="legend">' + ['happy', 'ok', 'sad', 'missed'].map(k => '<span>' + FACE_NAME[k] + '</span>').join('<span aria-hidden="true">·</span>') + '</div>' +
      '<div class="sheet">' + PERIODS.map(([k, label]) =>
        '<div class="row"><strong>' + esc(label) + '</strong>' + faceButtons(k, d.faces[k], ['happy', 'ok', 'sad', 'missed']) +
        '<input type="text" id="note-' + k + '" data-note="' + k + '" value="' + esc((d.cellNotes || {})[k]) + '" placeholder="' + esc(t('report.note')) + '" aria-label="' + esc(t('report.noteFor', { part: label })) + '"></div>').join('') + '</div>' +
      '<div class="notes"><label for="proud">' + t('report.proud') + '<textarea id="proud" data-field="proud">' + esc(d.proud) + '</textarea></label>' +
      '<label for="notes">' + t('report.notes') + '<textarea id="notes" data-field="notes">' + esc(d.notes) + '</textarea></label></div>' +
      '<button type="button" class="primary" id="build">' + esc(t(armed ? 'report.replace' : has ? 'report.rebuild' : 'report.build', { day: weekday(next) })) + '</button>' +
      '<p class="muted">' + t('report.foot') + '</p>';
  }

  function viewWeek() {
    const keys = Object.keys(days).sort().reverse();
    if (!keys.length) return '<div class="empty"><h2>' + t('week.none.h') + '</h2><p>' + t('week.none.p') + '</p></div>' + childField() + dataField();
    return '<h1>' + t('week.h') + '</h1><div class="week">' + keys.map(k => {
      const d = days[k], hasGoals = (d.goals || []).length > 0, rated = hasGoals && d.goals.some(g => d.faces[g.period]);
      const strip = PERIODS.filter(p => d.faces[p[0]]).map(p => face(d.faces[p[0]])).join('');
      return '<button type="button" class="dayrow" data-go="' + k + '"><span class="dayrow-top"><span>' + esc(longDate(k)) + '</span><span>' + (hasGoals ? (rated ? score(d) + '%' : t('week.fiveSet')) : t('week.sheetOnly')) + '</span></span>' +
        (hasGoals ? '<span class="bar"><i style="width:' + score(d) + '%"></i></span>' : '') + (strip ? '<span class="strip">' + strip + '</span>' : '') + '</button>';
    }).join('') + '</div>' + childField() + dataField();
  }
  function dataField() {
    if (!db || !db.deleteEverything) return '';
    return '<section class="notes" style="margin-top:20px" aria-labelledby="data-h"><h2 id="data-h">' + t('data.h') + '</h2>' +
      '<p class="muted">' + t('data.p') + '</p>' +
      '<p><a class="primary" href="' + esc(db.exportUrl) + '" download>' + t('data.download') + '</a></p>' +
      '<button type="button" class="primary" id="wipe" style="background:var(--bad)">' + (wipeArmed ? t('data.confirm') : t('data.delete')) + '</button>' +
      (wipeArmed ? '<button type="button" id="wipe-cancel" style="align-self:flex-start;border:0;background:none;color:var(--pen);text-decoration:underline;padding:0">' + t('data.keep') + '</button>' : '') +
      '</section>';
  }
  function childField() {
    return '<div class="notes" style="margin-top:20px"><label for="child-name">' + t('child.label') + '<input type="text" id="child-name" data-child value="' + esc(child) + '" maxlength="40" autocomplete="off"></label></div>';
  }
  let childTimer = null;
  function cancelPendingSaves() {
    clearTimeout(childTimer);
    childTimer = null;
    Object.keys(pend).forEach(k => { clearTimeout(pend[k].timer); delete pend[k]; });
  }
  function queueChild() {
    clearTimeout(childTimer);
    const name = child.trim();
    const job = childTimer = setTimeout(async () => {
      if (consentOpen) return;
      try {
        await db.doc('settings/child').set({ name });
        if (job === childTimer) say(t('say.saved'));
      } catch {
        if (job === childTimer) say(t('say.nameFail'));
      } finally {
        if (job === childTimer) childTimer = null;
      }
    }, 600);
  }

  // Shown before anything can be saved, and again after "Delete everything" (which withdraws the agreement).
  function drawConsent() {
    const was = document.getElementById('consent-check'), checked = !!(was && was.checked);
    main.innerHTML = '<section class="notes" aria-labelledby="consent-h"><h1 id="consent-h">' + t('consent.h') + '</h1>' +
      '<p>' + t('consent.p1') + '</p><p>' + t('consent.p2') + '</p>' +
      '<p><a href="/confidentialite">' + t('consent.link') + '</a></p>' +
      '<label for="consent-check" style="display:flex;flex-direction:row;gap:10px;align-items:flex-start;font-weight:600"><input type="checkbox" id="consent-check" style="width:22px;height:22px;flex:none;margin-top:2px"' + (checked ? ' checked' : '') + '><span>' + t('consent.check') + '</span></label>' +
      '<button type="button" class="primary" id="consent-yes"' + (checked ? '' : ' disabled') + '>' + t('consent.btn') + '</button></section>' +
      (route() === 'week' ? dataField() : '');
  }
  let policyVersion = null, consentAt = null, refreshChild = false;
  function syncConsent() {
    const required = !!(db.needsConsent && db.needsConsent());
    const version = db.policyVersion ? db.policyVersion() : null;
    // A second device can withdraw and renew consent between two refreshes.
    const at = db.consentAt ? db.consentAt() : null;
    if (consentOpen === required && policyVersion === version && consentAt === at) return false;
    consentAt = at;
    policyVersion = version;
    consentOpen = required;
    armed = wipeArmed = dirty = false;
    cancelPendingSaves();
    child = '';
    refreshChild = true; // The day snapshot may arrive before the new name.
    const box = document.getElementById('consent-check');
    if (box) box.checked = false;
    return true;
  }
  function render() {
    const r = route();
    document.querySelectorAll('[data-tab]').forEach(a => a.dataset.tab === r ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    document.getElementById('daynav').hidden = r === 'week' || !loaded || consentOpen;
    if (consentOpen) { drawConsent(); return; }
    if (!loaded) return;
    document.getElementById('daylabel').textContent = longDate(sel);
    const d = getDay(sel);
    main.innerHTML = r === 'week' ? viewWeek() : r === 'report' ? viewReport(d) : viewToday(d);
    dirty = false;
  }
  function softRender() {
    const a = document.activeElement;
    if (a && /INPUT|TEXTAREA/.test(a.tagName) && main.contains(a)) { dirty = true; return; }
    render();
  }

  function queueSave(date) {
    const p = pend[date] = pend[date] || {};
    clearTimeout(p.timer);
    p.timer = setTimeout(() => flush(date), 500);
  }
  async function flush(date) {
    const p = pend[date];
    if (!p || consentOpen) return;
    p.timer = null;
    if (p.busy) { p.again = true; return; }
    p.busy = true;
    try {
      await db.collection('days').doc(date).set(JSON.parse(JSON.stringify(days[date])));
      if (pend[date] === p) say(t('say.saved'));
    } catch (e) {
      if (pend[date] === p) say(t(e && e.code === 'signed_out' ? 'say.signedOut' : e && e.code === 'invalid_argument' ? 'say.readOnly' : e && e.code === 'consent_required' ? 'consent.needed' : 'say.saveFail'));
    }
    if (pend[date] !== p) return;
    p.busy = false;
    if (p.again) { p.again = false; flush(date); }
  }
  const busy = date => pend[date] && (pend[date].timer || pend[date].busy);

  function buildGoals(date) {
    const cur = days[date], sev = { sad: 3, ok: 2 }, out = [], has = p => out.some(g => g.period === p);
    const keys = Object.keys(days).filter(k => k <= date && Object.keys(days[k].faces || {}).length).sort().reverse().slice(0, 5);
    keys.forEach((k, i) => {
      const f = days[k].faces;
      PERIODS.map(p => p[0]).filter(p => sev[f[p]] && !has(p) && (i === 0 || !sev[cur.faces[p]]))
        .sort((a, b) => sev[f[b]] - sev[f[a]])
        .forEach(p => out.push({ period: p, text: TEXT[p], kind: i === 0 ? 'fix' : 'keep', from: k, why: (days[k].cellNotes || {})[p] || '' }));
    });
    PERIODS.forEach(([p]) => { if (cur.faces[p] === 'happy' && !has(p)) out.push({ period: p, text: TEXT[p], kind: 'keep', from: date, why: '' }); });
    return out.slice(0, 5);
  }

  main.addEventListener('click', e => {
    const fb = e.target.closest('[data-face]');
    if (fb) {
      const d = ensure(sel), p = fb.dataset.period;
      if (d.faces[p] === fb.dataset.face) delete d.faces[p]; else d.faces[p] = fb.dataset.face;
      queueSave(sel); render(); return;
    }
    if (e.target.closest('#consent-yes')) {
      const box = document.getElementById('consent-check');
      if (!box || !box.checked) return;
      db.giveConsent().then(() => { say(''); },
        err => say(t(err && err.code === 'signed_out' ? 'say.signedOut' : 'consent.fail')));
      return;
    }
    if (e.target.closest('#wipe-cancel')) { wipeArmed = false; render(); return; }
    if (e.target.closest('#wipe')) {
      if (!wipeArmed) { wipeArmed = true; render(); return; }
      wipeArmed = false;
      cancelPendingSaves();
      say(t('say.deleting'));
      db.deleteEverything().then(() => {
        days = {}; child = '';
        const box = document.getElementById('consent-check');
        if (box) box.checked = false;
        say(t('say.deleted')); render();
      },
        err => { say(t(err && err.code === 'signed_out' ? 'say.deleteSignedOut' : 'say.deleteFail')); render(); });
      return;
    }
    const go = e.target.closest('[data-go]');
    if (go) { sel = go.dataset.go; location.hash = 'today'; render(); return; }
    if (e.target.closest('#build')) {
      const d = ensure(sel), next = shift(sel, 1);
      if (!Object.keys(d.faces).length) { say(t('say.needFaces')); return; }
      if ((getDay(next).goals || []).length && !armed) { armed = true; render(); return; }
      armed = false;
      const goals = buildGoals(sel);
      if (goals.length < 5) { say(t('say.fewRated', { n: goals.length })); }
      ensure(next).goals = goals;
      queueSave(sel); queueSave(next);
      sel = next; location.hash = 'today'; render();
    }
  });
  main.addEventListener('input', e => {
    const t = e.target;
    if (t.id === 'consent-check') { const b = document.getElementById('consent-yes'); if (b) b.disabled = !t.checked; return; }
    if (t.dataset.child !== undefined) { child = t.value; queueChild(); return; }
    const d = ensure(sel);
    if (t.dataset.note) { d.cellNotes = d.cellNotes || {}; d.cellNotes[t.dataset.note] = t.value; }
    else if (t.dataset.field) d[t.dataset.field] = t.value;
    else if (t.dataset.goal) d.goals[+t.dataset.goal].text = t.value;
    else return;
    queueSave(sel);
  });
  main.addEventListener('focusout', () => setTimeout(() => { if (dirty) softRender(); }, 0));
  document.getElementById('daynav').addEventListener('click', e => {
    const b = e.target.closest('[data-nav]'); if (!b || !sel) return;
    sel = shift(sel, +b.dataset.nav); armed = false; render();
  });
  addEventListener('hashchange', () => { armed = false; wipeArmed = false; render(); });
  const langBtn = document.getElementById('lang');
  const syncLangBtn = () => { if (langBtn) langBtn.value = I18N.lang; };
  syncLangBtn();
  if (langBtn) langBtn.addEventListener('change', () => I18N.set(langBtn.value));
  I18N.onChange(() => { loadPeriods(); syncLangBtn(); if (statusEl.textContent && loaded) say(''); render(); });
  render();

  db = await (window.BEH4VIOR_STORE_READY || window.BEH4VIOR_STORE || null); // storage adapter: storage-server.js or storage-local.js
  if (!db) {
    say('');
    main.innerHTML = window.BEH4VIOR_UNAVAILABLE
      ? '<div class="empty"><h2>' + t('closed.h') + '</h2><p>' + esc(window.BEH4VIOR_UNAVAILABLE) + '</p></div>'
      : '<div class="empty"><h2>' + t('signin.h') + '</h2><p>' + t('signin.p') + '</p><p style="margin-top:14px"><a class="primary" href="/auth/start">' + t('signin.btn') + '</a></p></div>';
    return;
  }
  if (syncConsent()) render();
  let slowShown = false;
  const slow = setTimeout(() => { slowShown = true; say(t('say.slow')); }, 10000);
  db.doc('settings/child').onSnapshot(s => {
    // A new agreement takes priority over a focused input or delayed reply.
    syncConsent();
    if (childTimer !== null) return; // An edit is waiting for its timer or the server's reply.
    child = s.exists ? (s.data().name || '') : '';
    if (refreshChild) { refreshChild = false; render(); } else softRender();
  }, () => {});
  db.collection('days').onSnapshot(snap => {
    // A change of consent takes priority even when an input still has focus.
    const consentChanged = syncConsent();
    const fresh = {};
    snap.docs.forEach(doc => {
      const v = JSON.parse(JSON.stringify(doc.data()));
      v.date = doc.id; v.faces = v.faces || {}; v.cellNotes = v.cellNotes || {}; v.goals = v.goals || [];
      fresh[doc.id] = v;
    });
    Object.keys(days).forEach(k => { if (busy(k)) fresh[k] = days[k]; });
    days = fresh;
    if (!snap.metadata.fromCache) { clearTimeout(slow); if (!loaded || slowShown || statusEl.textContent === t('status.opening')) say(''); }
    if (!sel) {
      const keys = Object.keys(days).sort().reverse();
      sel = keys.find(k => days[k].goals.length) || keys[0] || shift(toS(new Date(Date.now() - 864e5)), 1);
    }
    loaded = true;
    if (consentChanged) render(); else softRender();
  }, () => { clearTimeout(slow); say(t('say.openFail')); });
})();
