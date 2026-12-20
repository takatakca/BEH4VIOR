/* Local-only, editable, print-ready four-fold worksheet. Never makes network requests. */
(function () {
  'use strict';
  const core = window.BEH4VIOR_FOLDABLE;
  const I18N = window.BEH4VIOR_I18N, t = I18N.t;
  const $ = id => document.getElementById(id);
  const key = day => 'beh4vior:foldable:v1:' + day;
  const today = () => {
    const d = new Date();
    return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
  };
  const faceSvg = kind => {
    const mouth = {
      sad: '<path d="M8 17 Q12 12 16 17"/>',
      ok: '<path d="M8 15 H16"/>',
      happy: '<path d="M8 14 Q12 19 16 14"/>'
    }[kind];
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><circle cx="9" cy="10" r="1" fill="currentColor" stroke="none"/><circle cx="15" cy="10" r="1" fill="currentColor" stroke="none"/>' + mouth + '</svg>';
  };
  const kinds = ['sad', 'ok', 'happy'];
  let day = today();
  let state = core.newDay(day);
  let pristine = false;

  function load(date) {
    let raw = null;
    try { raw = localStorage.getItem(key(date)); } catch { $('status').textContent = t('fold.noStorage'); }
    pristine = !raw;
    try { return raw ? core.normalize(JSON.parse(raw), date, I18N.lang) : core.newDay(date, new URLSearchParams(location.search).get('mode') === 'three' ? 'three' : 'four', I18N.lang); }
    catch { return core.newDay(date, 'four', I18N.lang); }
  }
  function save() {
    pristine = false; // Even a failed write can leave a user's words on screen.
    try { localStorage.setItem(key(day), JSON.stringify(state)); $('status').textContent = t('fold.saved'); }
    catch { $('status').textContent = t('fold.saveFail'); }
  }
  function dayLabel(date) {
    const d = new Date(date + 'T12:00:00');
    return Number.isNaN(d.getTime()) ? t('fold.daily') : d.toLocaleDateString(I18N.locale, {weekday: 'long'});
  }
  function selectRating(index, kind) {
    if (state.mode !== 'three' && index === 0 && kind === 'ok') return;
    state.goals[index].rating = state.goals[index].rating === kind ? null : kind;
    save();
    // Rating changes do not change the available choices; keep the existing DOM and focus.
    const buttons = $('goals-editor').children[index].querySelectorAll('button.choice');
    for (const button of buttons) {
      button.setAttribute('aria-pressed', String(button.dataset.rating === state.goals[index].rating));
    }
    drawPreview();
  }
  function makeChoice(index, kind) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'choice';
    button.dataset.rating = kind;
    const n = core.points({rating: kind}, index, state.mode);
    button.innerHTML = faceSvg(kind) + '<span>' + t('fold.points', {n}) + '</span>';
    button.setAttribute('aria-pressed', state.goals[index].rating === kind ? 'true' : 'false');
    button.setAttribute('aria-label', t('fold.choiceLabel', {face: t(kind === 'sad' ? 'fold.notYet' : kind === 'ok' ? 'fold.tried' : 'fold.didIt'), n: index + 1, pts: n}));
    button.addEventListener('click', () => selectRating(index, kind));
    return button;
  }
  function drawGoals() {
    const holder = $('goals-editor');
    holder.replaceChildren();
    state.goals.forEach((goal, index) => {
      const wrap = document.createElement('div');
      const label = document.createElement('label');
      label.className = 'goal-input';
      label.textContent = t('fold.goal', {n: index + 1}) + ' ';
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 110;
      input.value = goal.text;
      input.setAttribute('aria-label', t('fold.goalText', {n: index + 1}));
      input.addEventListener('input', () => {
        state.goals[index].text = input.value;
        save();
        drawPreview();
      });
      const value = document.createElement('strong');
      value.textContent = t('fold.pts', {n: goal.max});
      label.append(input, value);
      const buttons = document.createElement('div');
      buttons.className = 'rating-controls';
      buttons.setAttribute('role', 'group');
      buttons.setAttribute('aria-label', t('fold.scoreGoal', {n: index + 1}));
      buttons.append(makeChoice(index, 'sad'));
      if (state.mode === 'three' || index !== 0) buttons.append(makeChoice(index, 'ok'));
      buttons.append(makeChoice(index, 'happy'));
      wrap.append(label, buttons);
      holder.append(wrap);
    });
  }
  function printFace(kind, picked) {
    const span = document.createElement('span');
    span.className = 'face-picture' + (picked === kind ? ' selected' : '');
    span.innerHTML = faceSvg(kind);
    return span;
  }
  function drawPrintGoals() {
    const holder = $('print-goals');
    holder.replaceChildren();
    state.goals.forEach((goal, i) => {
      const row = document.createElement('div');
      row.className = 'print-goal';
      const number = document.createElement('strong');
      number.textContent = (i + 1) + '.';
      const words = document.createElement('div');
      words.textContent = goal.text || t('fold.myGoal');
      const max = document.createElement('div');
      max.className = 'max-label';
      max.textContent = t('fold.pts', {n: goal.max});
      words.append(document.createElement('br'), max);
      const faces = document.createElement('div');
      faces.className = 'faces';
      faces.append(printFace('sad', goal.rating));
      if (state.mode === 'four' && i === 0) {
        const blocked = document.createElement('span');
        blocked.className = 'notapplicable';
        blocked.textContent = t('fold.na');
        faces.append(blocked);
      } else faces.append(printFace('ok', goal.rating));
      faces.append(printFace('happy', goal.rating));
      row.append(number, words, faces);
      holder.append(row);
    });
  }
  function drawPreview() {
    $('cover-name').textContent = state.name ? t('fold.coverNamed', {name: state.name}) : t('fold.coverName');
    $('print-motivation').textContent = state.motivation || t('fold.motivationDefault');
    $('print-previous').textContent = state.previous === '' ? t('fold.notScored') : t('fold.previousVal', {n: state.previous});
    $('challenge-title').textContent = t('fold.challengesDay', {day: dayLabel(day)});
    $('print-score').textContent = state.goals.some(g => g.rating) ? core.score(state) + ' / 100' : '— / 100';
    const trace = window.BEH4VIOR_TRACING.traceName(state.name);
    const traceRoot = $('print-trace');
    traceRoot.replaceChildren();
    traceRoot.setAttribute('aria-label', t('fold.trace', {name: trace.label}));
    for (const glyph of trace.glyphs) {
      if (!glyph.path) continue;
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', glyph.path);
      path.setAttribute('transform', glyph.transform);
      traceRoot.append(path);
    }
    drawPrintGoals();
  }
  function drawLegend() {
    const holder = $('legend');
    holder.replaceChildren();
    [['happy', t('fold.legendHappy')], ['ok', t(state.mode === 'three' ? 'fold.legendOkThree' : 'fold.legendOkFour')], ['sad', t('fold.legendSad')]].forEach(([kind, label]) => {
      const p = document.createElement('p');
      p.innerHTML = faceSvg(kind);
      const span = document.createElement('span');
      span.textContent = label;
      p.append(span);
      holder.append(p);
    });
  }
  function populate() {
    $('day').value = day;
    $('mode').value = state.mode;
    $('goals-title').textContent = t(state.mode === 'three' ? 'fold.goalsThree' : 'fold.goalsFour');
    $('scoring-help').textContent = t(state.mode === 'three' ? 'fold.helpThree' : 'fold.helpFour');
    $('name').value = state.name;
    $('previous').value = state.previous;
    $('motivation').value = state.motivation;
    drawGoals();
    drawPreview();
    drawLegend();
  }
  $('mode').addEventListener('change', e => {
    const requested = e.target.value === 'three' ? 'three' : 'four';
    if (requested === state.mode) return;
    if (!window.confirm(t('fold.confirmMode'))) {
      e.target.value = state.mode; return;
    }
    const before = state;
    state = core.newDay(day, requested, I18N.lang);
    state.name = before.name;
    state.previous = before.previous;
    state.motivation = before.motivation;
    save(); populate();
  });
  $('day').addEventListener('change', e => {
    const next = e.target.value;
    const dt = new Date(next + 'T12:00:00Z');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(next) || !Number.isFinite(dt.getTime()) ||
        dt.toISOString().slice(0, 10) !== next) {
      e.target.value = day;
      return;
    }
    day = next;
    $('status').textContent = '';
    state = load(day);
    populate();
  });
  $('name').addEventListener('input', e => { state.name = e.target.value.slice(0, 40); save(); drawPreview(); });
  $('previous').addEventListener('input', e => {
    state.previous = e.target.value === '' ? '' : Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
    save(); drawPreview();
  });
  $('previous').addEventListener('change', e => { e.target.value = state.previous; });
  $('motivation').addEventListener('input', e => { state.motivation = e.target.value.slice(0, 200); save(); drawPreview(); });
  $('print').addEventListener('click', () => window.print());
  $('clear').addEventListener('click', () => {
    if (!window.confirm(t('fold.confirmClear'))) return;
    try { localStorage.removeItem(key(day)); }
    catch { $('status').textContent = t('fold.noStorage'); return; }
    state = core.newDay(day, state.mode, I18N.lang);
    pristine = true;
    populate();
    $('status').textContent = t('fold.cleared');
  });
  const langBtn = $('lang');
  const syncLangBtn = () => { if (langBtn) langBtn.value = I18N.lang; };
  if (langBtn) langBtn.addEventListener('change', () => I18N.set(langBtn.value));
  I18N.onChange(() => {
    if (pristine) state = core.newDay(day, state.mode, I18N.lang);
    syncLangBtn();
    populate();
  });
  syncLangBtn();
  drawLegend();
  state = load(day);
  populate();
})();
