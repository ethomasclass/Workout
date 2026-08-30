/* ---------------------------------------------------------------
   BEAST 30 — app logic
   Everything lives in localStorage. No accounts, no network.
--------------------------------------------------------------- */

const KEY = 'beast30.v1';
const el = document.getElementById('view');
const tabbar = document.getElementById('tabbar');
const backBtn = document.getElementById('backBtn');
const restLayer = document.getElementById('restLayer');

const defaultStore = () => ({
  version: 1,
  settings: {
    unit: 'lb', autoRest: true, sound: true, keepAwake: true,
    goals: { water: 2960, protein: 150 }   // water in ml (~100 oz), protein in grams
  },
  lastWeights: {},   // exercise name -> weight last used
  history: [],       // completed sessions, newest last
  fuel: {}           // 'YYYY-MM-DD' -> { water: [{a,t}], protein: [{a,t}] }
});

let store = load();
let state = { tab: 'train', phase: 'build', workoutId: null, session: null };
let restTimer = null, tickTimer = null, wakeLock = null;

function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (raw && raw.version === 1) {
      const base = defaultStore();
      const s = Object.assign(base, raw);
      // settings gained new keys over time — merge rather than replace
      s.settings = Object.assign(defaultStore().settings, raw.settings || {});
      s.settings.goals = Object.assign(defaultStore().settings.goals, (raw.settings || {}).goals || {});
      return s;
    }
  } catch (e) { /* corrupt or unavailable — start clean */ }
  return defaultStore();
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(store)); }
  catch (e) { toast('Could not save — storage is full or blocked'); }
}

/* ------------------------------ helpers ------------------------------ */

const $ = sel => el.querySelector(sel);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const unit = () => store.settings.unit;

function mmss(sec) {
  sec = Math.max(0, Math.round(sec));
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}
function repLabel(ex, reps) {
  if (ex.unit === 'sec') return reps + ' sec';
  return reps + (ex.each ? ' ea' : '') + ' reps';
}
function dayKey(ts) { return new Date(ts).toISOString().slice(0, 10); }

function toast(msg) {
  document.querySelectorAll('.toast').forEach(t => t.remove());
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 2200);
}

function beep(freq = 880, ms = 160) {
  if (!store.settings.sound) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = beep.ctx || (beep.ctx = new Ctx());
    if (ctx.state === 'suspended') ctx.resume();
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = 'sine';
    gain.gain.setValueAtTime(.001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(.25, ctx.currentTime + .02);
    gain.gain.exponentialRampToValueAtTime(.001, ctx.currentTime + ms / 1000);
    osc.connect(gain).connect(ctx.destination);
    osc.start(); osc.stop(ctx.currentTime + ms / 1000 + .02);
  } catch (e) { /* audio unavailable — silent is fine */ }
}

async function keepAwake(on) {
  try {
    if (on && store.settings.keepAwake && 'wakeLock' in navigator) {
      wakeLock = await navigator.wakeLock.request('screen');
    } else if (!on && wakeLock) {
      await wakeLock.release(); wakeLock = null;
    }
  } catch (e) { /* not supported / denied */ }
}

/* ------------------------------ fuel ------------------------------ */

const ML_PER_OZ = 29.5735;
const waterUnit = () => (unit() === 'lb' ? 'oz' : 'ml');
const mlToDisplay = ml => (waterUnit() === 'oz' ? Math.round(ml / ML_PER_OZ) : Math.round(ml));
const displayToMl = v => (waterUnit() === 'oz' ? v * ML_PER_OZ : v);
// Quick-add sizes: a glass, a big glass, a bottle, a shaker.
const waterAdds = () => (waterUnit() === 'oz' ? [8, 12, 16, 24, 32] : [250, 330, 500, 750, 1000]);
const proteinAdds = [20, 25, 30, 40, 50];

function fuelDay(key) {
  const d = store.fuel[key];
  return { water: (d && d.water) || [], protein: (d && d.protein) || [] };
}
function fuelTotal(key, kind) {
  return fuelDay(key)[kind].reduce((s, e) => s + e.a, 0);
}
function addFuel(kind, amount) {
  const key = dayKey(Date.now());
  const day = store.fuel[key] || (store.fuel[key] = { water: [], protein: [] });
  (day[kind] = day[kind] || []).push({ a: amount, t: Date.now() });
  save();
}
function removeFuel(kind, ts) {
  const key = dayKey(Date.now());
  const day = store.fuel[key];
  if (!day || !day[kind]) return;
  day[kind] = day[kind].filter(e => e.t !== ts);
  save();
}
function lastDays(n) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5);
    out.push({ key: dayKey(d.getTime()), date: d });
  }
  return out;
}

/* ------------------------------ history lookups ------------------------------ */

function lastSessionOf(workoutId) {
  for (let i = store.history.length - 1; i >= 0; i--)
    if (store.history[i].workoutId === workoutId) return store.history[i];
  return null;
}
function lastSetFor(exName) {
  for (let i = store.history.length - 1; i >= 0; i--) {
    const s = store.history[i].sets.filter(x => x.ex === exName && x.weight > 0);
    if (s.length) return s[s.length - 1];
  }
  return null;
}
function bestFor(exName) {
  let best = null;
  for (const sess of store.history)
    for (const s of sess.sets) {
      if (s.ex !== exName || !s.weight) continue;
      if (!best || s.weight > best.weight) best = s;
    }
  return best;
}
function allExercises() {
  const names = new Set();
  store.history.forEach(s => s.sets.forEach(x => { if (x.weight > 0) names.add(x.ex); }));
  return [...names];
}
function fmtVol(v) {
  v = Math.round(v);
  return v >= 10000 ? (v / 1000).toFixed(v >= 100000 ? 0 : 1) + 'k' : v.toLocaleString();
}
function volumeOf(sets) {
  return sets.reduce((v, s) => v + (s.weight || 0) * (s.reps || 0) * (s.each ? 2 : 1), 0);
}

/* ------------------------------ render: shell ------------------------------ */

function render() {
  if (!state.session || !state.session.rest) restLayer.innerHTML = '';
  backBtn.hidden = !(state.workoutId || state.session);
  tabbar.hidden = !!state.session;
  tabbar.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.tab === state.tab));

  if (state.session) return renderSession();
  if (state.workoutId) return renderWorkout(workoutById(state.workoutId));
  if (state.tab === 'fuel') return renderFuel();
  if (state.tab === 'plan') return renderPlan();
  if (state.tab === 'history') return renderHistory();
  if (state.tab === 'stats') return renderStats();
  renderTrain();
}

/* ------------------------------ render: train ------------------------------ */

function renderTrain() {
  const phase = PHASES.find(p => p.id === state.phase);
  const list = WORKOUTS.filter(w => w.phase === state.phase);

  el.innerHTML = `
    <h1 class="page-title">Train</h1>
    <p class="page-sub">Bench + adjustable dumbbells. Nothing over 30 minutes.</p>
    <div class="chips">
      ${PHASES.map(p => `<button class="chip ${p.id === state.phase ? 'active' : ''}" data-phase="${p.id}">${p.name}</button>`).join('')}
    </div>
    <p class="phase-note"><b>${esc(phase.tag)}</b> — ${esc(phase.blurb)}</p>
    ${list.map(w => {
      const last = lastSessionOf(w.id);
      return `
      <button class="card wcard" data-workout="${w.id}">
        <div class="focus">${esc(w.focus)}</div>
        <h3>${esc(w.name)}</h3>
        <div class="blurb">${esc(w.blurb)}</div>
        <div class="meta"><span><b>${workoutMinutes(w)}</b> min</span><span><b>${totalSets(w)}</b> sets</span><span><b>${w.blocks.length}</b> blocks</span></div>
        ${last ? `<div class="done-flag">✓ Last done ${timeAgo(last.date)} · ${Math.round(volumeOf(last.sets)).toLocaleString()} ${unit()} volume</div>` : ''}
      </button>`;
    }).join('')}
  `;

  el.querySelectorAll('[data-phase]').forEach(b => b.onclick = () => { state.phase = b.dataset.phase; render();
 });
  el.querySelectorAll('[data-workout]').forEach(b => b.onclick = () => { state.workoutId = b.dataset.workout; render(); scrollTop(); });
}

function timeAgo(ts) {
  const days = Math.floor((Date.now() - ts) / 86400000);
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return days + ' days ago';
  const w = Math.floor(days / 7);
  return w === 1 ? 'a week ago' : w + ' weeks ago';
}

/* ------------------------------ render: workout detail ------------------------------ */

function renderWorkout(w) {
  el.innerHTML = `
    <div class="focus" style="color:var(--accent);font-size:12px;font-weight:600;letter-spacing:.04em;text-transform:uppercase">${esc(w.focus)}</div>
    <h1 class="page-title">${esc(w.name)}</h1>
    <p class="page-sub">${esc(w.blurb)}</p>
    <div class="meta" style="margin:0 0 18px"><span><b>${workoutMinutes(w)}</b> min</span><span><b>${totalSets(w)}</b> sets</span><span><b>${w.blocks.length}</b> blocks</span></div>

    ${w.noWarmup ? '' : `
    <div class="block">
      <div class="block-head"><span class="tag">Warm-Up</span><span class="rounds">${WARMUP.minutes} min</span></div>
      <div class="block-hint">Not logged — just move before you load.</div>
      ${WARMUP.moves.map(m => `<div class="ex-row"><span class="n">${esc(m)}</span></div>`).join('')}
    </div>`}

    ${w.blocks.map(b => {
      const t = SET_TYPES[b.type];
      return `
      <div class="block">
        <div class="block-head"><span class="tag">${esc(t.label)}</span><span class="rounds">${b.rounds} × · ${b.rest}s rest</span></div>
        <div class="block-hint">${esc(t.hint)}</div>
        ${b.exercises.map(ex => `
          <button class="ex-row" data-info="${esc(ex.name)}">
            <span class="n">${esc(ex.name)}${ex.tempo ? ` <span style="color:var(--dim)">· ${ex.tempo}</span>` : ''}</span>
            <span class="r">${esc(repsText(ex, b))}</span>
            <span class="i">i</span>
          </button>
          ${ex.note ? `<div class="ex-note">${esc(ex.note)}</div>` : ''}
        `).join('')}
      </div>`;
    }).join('')}

    <button class="btn primary cta-sticky" id="start" style="margin-top:18px">Start workout</button>
  `;
  el.querySelectorAll('[data-info]').forEach(b => b.onclick = () => showExerciseInfo(b.dataset.info));
  $('#start').onclick = () => startSession(w);
}

function repsText(ex, block) {
  if (Array.isArray(ex.reps)) return ex.reps.join(' / ') + (ex.each ? ' ea' : '');
  return repLabel(ex, ex.reps);
}

/* ------------------------------ session engine ------------------------------ */

function buildQueue(w) {
  const q = [];
  w.blocks.forEach((b, bi) => {
    for (let r = 0; r < b.rounds; r++) {
      b.exercises.forEach((ex, xi) => {
        q.push({
          blockIdx: bi, round: r, exIdx: xi,
          name: ex.name,
          type: b.type,
          tempo: ex.tempo || null,
          note: ex.note || null,
          each: !!ex.each,
          unit: ex.unit || 'reps',
          target: repsFor(ex, r),
          // rest only after the final exercise of a round
          rest: xi === b.exercises.length - 1 ? b.rest : 0,
          lastOfBlock: xi === b.exercises.length - 1 && r === b.rounds - 1,
          weight: store.lastWeights[ex.name] ?? 0,
          reps: repsFor(ex, r),
          logged: false
        });
      });
    }
  });
  return q;
}

function startSession(w) {
  state.session = {
    workoutId: w.id, name: w.name, startedAt: Date.now(),
    queue: buildQueue(w), i: 0, rest: null
  };
  keepAwake(true);
  tickTimer = setInterval(() => {
    const t = document.getElementById('elapsed');
    if (t) t.textContent = mmss((Date.now() - state.session.startedAt) / 1000);
  }, 1000);
  render();
  scrollTop();
}

function endSession(saveIt) {
  clearInterval(tickTimer); tickTimer = null;
  clearInterval(restTimer); restTimer = null;
  keepAwake(false);
  const s = state.session;
  state.session = null;

  if (!saveIt) { render(); return; }

  const logged = s.queue.filter(q => q.logged);
  if (!logged.length) { toast('Nothing logged — session discarded'); render(); return; }

  const record = {
    id: 'S' + Date.now(),
    workoutId: s.workoutId,
    name: s.name,
    date: Date.now(),
    durationSec: Math.round((Date.now() - s.startedAt) / 1000),
    unit: unit(),
    sets: logged.map(q => ({
      ex: q.name, weight: q.weight, reps: q.reps, each: q.each,
      unit: q.unit, block: q.blockIdx, round: q.round
    }))
  };
  store.history.push(record);
  save();
  state.workoutId = null;
  render();
  showSummary(record);
}

function logCurrent() {
  const s = state.session;
  const q = s.queue[s.i];
  const w = Number($('#weightIn').value) || 0;
  const r = Number($('#repsIn').value) || 0;
  q.weight = w; q.reps = r; q.logged = true;
  if (w > 0) {
    store.lastWeights[q.name] = w;
    // carry the load forward to the remaining sets of the same exercise
    s.queue.forEach((x, i) => { if (i > s.i && !x.logged && x.name === q.name) x.weight = w; });
  }
  save();

  const next = s.queue[s.i + 1];
  if (!next) { endSession(true); return; }

  s.i++;
  if (q.rest > 0 && store.settings.autoRest) startRest(q.rest);
  else render();
  scrollTop();

}

function startRest(seconds) {
  const s = state.session;
  s.rest = { total: seconds, left: seconds };
  render();
  clearInterval(restTimer);
  restTimer = setInterval(() => {
    s.rest.left--;
    if (s.rest.left <= 3 && s.rest.left > 0) beep(660, 90);
    if (s.rest.left <= 0) { clearInterval(restTimer); restTimer = null; beep(980, 300); s.rest = null; render(); }
    else updateRestUI();
  }, 1000);
}

function updateRestUI() {
  const s = state.session;
  const cd = document.querySelector('.rest .cd');
  if (!cd || !s.rest) return;
  cd.textContent = mmss(s.rest.left);
  const ring = document.querySelector('.ring .fg');
  if (ring) {
    const C = 2 * Math.PI * 86;
    ring.style.strokeDashoffset = C * (1 - s.rest.left / s.rest.total);
  }
}

/* ------------------------------ render: session ------------------------------ */

function renderSession() {
  const s = state.session;
  const q = s.queue[s.i];
  const w = workoutById(s.workoutId);
  const block = w.blocks[q.blockIdx];
  const t = SET_TYPES[q.type];
  const doneCount = s.queue.filter(x => x.logged).length;
  const last = lastSetFor(q.name);
  const info = exerciseInfo(q.name);
  const step = unit() === 'lb' ? 5 : 2.5;

  el.innerHTML = `
    <div class="session">
      <div class="progress"><i style="width:${(doneCount / s.queue.length) * 100}%"></i></div>
      <div class="sess-meta">
        <span>${esc(s.name)}</span>
        <span>Set ${doneCount + 1} of ${s.queue.length} · <span id="elapsed">${mmss((Date.now() - s.startedAt) / 1000)}</span></span>
      </div>

      <div class="now">
        <span class="tag">${esc(t.label)} · Round ${q.round + 1}/${block.rounds}</span>
        <h2>${esc(q.name)}</h2>
        ${q.tempo ? `<div class="sub">Tempo ${esc(q.tempo)} — ${q.tempo.split('-')[0]} up, ${q.tempo.split('-')[1]} hold, ${q.tempo.split('-')[2]} down.</div>` : ''}
        ${q.note ? `<div class="sub">${esc(q.note)}</div>` : ''}
        ${info ? `<div class="cue"><span><b>Cue</b><br>${esc(info.cue)}</span></div>` : ''}
        ${info ? `<button class="howto" id="howBtn">How to do it →</button>` : ''}
        <div class="target"><b>${q.target}</b><span>${q.unit === 'sec' ? 'seconds' : 'reps' + (q.each ? ' per side' : '')} target</span></div>
        ${last ? `<div class="lastdo">Last time: <b>${last.weight} ${unit()} × ${last.reps}</b></div>` : ''}

        <div class="inputs">
          <div class="field">
            <label>Weight (${unit()})</label>
            <div class="stepper">
              <button data-adj="w:-${step}">−</button>
              <input id="weightIn" type="number" inputmode="decimal" step="${step}" min="0" value="${q.weight || ''}" placeholder="0">
              <button data-adj="w:${step}">+</button>
            </div>
          </div>
          <div class="field">
            <label>${q.unit === 'sec' ? 'Seconds' : 'Reps done'}</label>
            <div class="stepper">
              <button data-adj="r:-1">−</button>
              <input id="repsIn" type="number" inputmode="numeric" step="1" min="0" value="${q.reps}">
              <button data-adj="r:1">+</button>
            </div>
          </div>
        </div>

        <button class="btn primary" id="logBtn" style="margin-top:16px">
          ${s.i === s.queue.length - 1 ? 'Log set &amp; finish' : 'Log set'}
        </button>
      </div>

      <div class="upnext">
        <div class="section-label">This workout</div>
        ${s.queue.map((x, i) => `
          <div class="row ${x.logged ? 'done' : ''} ${i === s.i ? 'cur' : ''}">
            <span class="n">${esc(x.name)}</span>
            <span class="r">${x.logged ? `${x.weight || '—'} × ${x.reps}` : (x.target + (x.unit === 'sec' ? 's' : ''))}</span>
          </div>`).join('')}
      </div>

      <div class="btn-row" style="margin-top:20px">
        <button class="btn ghost" id="skipBtn">Skip set</button>
        <button class="btn ghost" id="restBtn">Rest ${block.rest}s</button>
      </div>
      <button class="btn danger" id="endBtn" style="margin-top:10px">Finish &amp; save</button>
      <button class="btn ghost" id="quitBtn" style="margin-top:8px">Discard workout</button>
    </div>
  `;
  restLayer.innerHTML = s.rest ? restMarkup(s) : '';

  el.querySelectorAll('[data-adj]').forEach(b => b.onclick = () => {
    const [which, amt] = b.dataset.adj.split(':');
    const input = which === 'w' ? $('#weightIn') : $('#repsIn');
    const v = Math.max(0, Math.round(((Number(input.value) || 0) + Number(amt)) * 100) / 100);
    input.value = v;
  });
  if (info) $('#howBtn').onclick = () => showExerciseInfo(q.name);
  $('#logBtn').onclick = logCurrent;
  $('#skipBtn').onclick = () => {
    if (s.i < s.queue.length - 1) { s.i++; render(); scrollTop(); }
    else toast('That was the last set');
  };
  $('#restBtn').onclick = () => startRest(block.rest);
  $('#endBtn').onclick = () => endSession(true);
  $('#quitBtn').onclick = () => { if (confirm('Discard this workout without saving?')) endSession(false); };
  if (s.rest) wireRest();
}

function restMarkup(s) {
  const nx = s.queue[s.i];
  const C = 2 * Math.PI * 86;
  return `
  <div class="rest">
    <div class="ring">
      <svg viewBox="0 0 190 190">
        <defs><linearGradient id="rg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stop-color="#b4f042"/><stop offset="1" stop-color="#6aa513"/>
        </linearGradient></defs>
        <circle class="bgc" cx="95" cy="95" r="86"/>
        <circle class="fg" cx="95" cy="95" r="86" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - s.rest.left / s.rest.total)}"/>
      </svg>
      <div class="inner">
        <div class="lbl">Rest</div>
        <div class="cd">${mmss(s.rest.left)}</div>
      </div>
    </div>
    <div class="nx">Up next — <b>${esc(nx.name)}</b><br>${nx.target}${nx.unit === 'sec' ? ' sec' : ' reps'}${nx.each ? ' per side' : ''}</div>
    <div class="acts">
      <button class="btn" id="add15">+15s</button>
      <button class="btn primary" id="skipRest">Skip rest</button>
    </div>
  </div>`;
}

function wireRest() {
  const s = state.session;
  document.getElementById('add15').onclick = () => { s.rest.left += 15; s.rest.total += 15; updateRestUI(); };
  document.getElementById('skipRest').onclick = () => {
    clearInterval(restTimer); restTimer = null; s.rest = null; render();
  };
}

function showExerciseInfo(name) {
  const info = exerciseInfo(name);
  if (!info) return;
  const best = bestFor(name);
  openSheet(`
    <div class="eyebrow">How to do it</div>
    <h2>${esc(name)}</h2>
    <p class="body">${esc(info.do)}</p>
    <div class="cue" style="margin-top:16px"><span><b>Cue</b><br>${esc(info.cue)}</span></div>
    ${best ? `<div class="lastdo" style="margin-top:14px">Your best set: <b>${best.weight} ${unit()} × ${best.reps}</b></div>` : ''}
  `);
}

/* ------------------------------ render: fuel ------------------------------ */

function renderFuel() {
  const today = dayKey(Date.now());
  const goals = store.settings.goals;
  const wMl = fuelTotal(today, 'water');
  const pG  = fuelTotal(today, 'protein');
  const wPct = Math.min(100, (wMl / goals.water) * 100);
  const pPct = Math.min(100, (pG / goals.protein) * 100);
  const wu = waterUnit();

  const day = fuelDay(today);
  const entries = [
    ...day.water.map(e => ({ ...e, kind: 'water' })),
    ...day.protein.map(e => ({ ...e, kind: 'protein' }))
  ].sort((x, y) => y.t - x.t);

  const week = lastDays(7);
  const bars = (kind, goal, cls) => `
    <div class="week ${cls}">
      ${week.map(d => {
        const v = fuelTotal(d.key, kind);
        const hit = v >= goal;
        return `<div class="col ${hit ? 'hit' : ''}">
          <div class="bar ${d.key === today ? 'today' : ''}"><i style="height:${Math.min(100, (v / goal) * 100)}%"></i></div>
          <div class="dl">${d.date.toLocaleDateString(undefined, { weekday: 'narrow' })}</div>
        </div>`;
      }).join('')}
    </div>`;

  el.innerHTML = `
    <h1 class="page-title">Fuel</h1>
    <p class="page-sub">Water and protein for ${new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}.</p>

    <div class="card fuel-card">
      <div class="fuel-head">
        <h3>Water</h3>
        <span class="pct ${wPct >= 100 ? 'hit' : ''}">${Math.round(wPct)}%</span>
      </div>
      <div class="amount">
        <b>${mlToDisplay(wMl)}</b><span>${wu}</span>
        <span class="goal">of ${mlToDisplay(goals.water)} ${wu}</span>
      </div>
      <div class="meter blue"><i style="width:${wPct}%"></i></div>
      <div class="left-note">${wMl >= goals.water
        ? 'Goal hit. Nice.'
        : `${mlToDisplay(goals.water - wMl)} ${wu} to go`}</div>
      <div class="adds">
        ${waterAdds().map(v => `<button class="add" data-add="water:${v}">+${v}</button>`).join('')}
        <button class="add wide" data-custom="water">Custom amount</button>
      </div>
    </div>

    <div class="card fuel-card">
      <div class="fuel-head">
        <h3>Protein</h3>
        <span class="pct ${pPct >= 100 ? 'hit' : ''}">${Math.round(pPct)}%</span>
      </div>
      <div class="amount">
        <b>${Math.round(pG)}</b><span>g</span>
        <span class="goal">of ${goals.protein} g</span>
      </div>
      <div class="meter"><i style="width:${pPct}%"></i></div>
      <div class="left-note">${pG >= goals.protein
        ? 'Goal hit. Nice.'
        : `${Math.round(goals.protein - pG)} g to go`}</div>
      <div class="adds">
        ${proteinAdds.map(v => `<button class="add" data-add="protein:${v}">+${v}</button>`).join('')}
        <button class="add wide" data-custom="protein">Custom amount</button>
      </div>
    </div>

    <div class="section-label">Today's log</div>
    ${entries.length ? `<div class="card entries" style="padding-top:6px">
      ${entries.map(e => `
        <div class="entry">
          <span class="t">${new Date(e.t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}</span>
          <span class="a">${e.kind === 'water' ? mlToDisplay(e.a) + ' ' + wu + ' water' : Math.round(e.a) + ' g protein'}</span>
          <button class="x" data-del="${e.kind}:${e.t}" aria-label="Remove">×</button>
        </div>`).join('')}
    </div>` : `<div class="empty">Nothing logged today. Tap a button above.</div>`}

    <div class="section-label">Last 7 days</div>
    <div class="card">
      <div class="left-note" style="margin-bottom:10px">Water</div>
      ${bars('water', goals.water, 'blue')}
      <div class="left-note" style="margin:18px 0 10px">Protein</div>
      ${bars('protein', goals.protein, '')}
    </div>

    <button class="btn ghost" id="editGoals">Edit daily goals</button>
  `;

  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const [kind, v] = b.dataset.add.split(':');
    addFuel(kind, kind === 'water' ? displayToMl(Number(v)) : Number(v));
    render();
  });
  el.querySelectorAll('[data-custom]').forEach(b => b.onclick = () => customFuel(b.dataset.custom));
  el.querySelectorAll('[data-del]').forEach(b => b.onclick = () => {
    const [kind, ts] = b.dataset.del.split(':');
    removeFuel(kind, Number(ts));
    render();
  });
  $('#editGoals').onclick = editGoals;
}

function customFuel(kind) {
  const label = kind === 'water' ? `How much water? (${waterUnit()})` : 'How much protein? (g)';
  const raw = prompt(label);
  if (raw === null) return;
  const v = Number(raw);
  if (!v || v <= 0) { toast('Enter a number greater than zero'); return; }
  addFuel(kind, kind === 'water' ? displayToMl(v) : v);
  render();
}

function editGoals() {
  const g = store.settings.goals;
  const wu = waterUnit();
  openSheet(`
    <h2>Daily goals</h2>
    <div class="goal-inputs">
      <div class="goal-field">
        <label>Water (${wu})</label>
        <input id="goalWater" type="number" inputmode="numeric" min="1" value="${mlToDisplay(g.water)}">
      </div>
      <div class="goal-field">
        <label>Protein (g)</label>
        <input id="goalProtein" type="number" inputmode="numeric" min="1" value="${g.protein}">
      </div>
    </div>
    <p class="goal-hint">A common target while lifting is around 1 gram of protein per pound of
    bodyweight, and roughly half your bodyweight in ounces of water — more on training days.</p>
    <button class="btn primary" id="saveGoals" style="margin-top:16px">Save goals</button>
  `);
  document.getElementById('saveGoals').onclick = () => {
    const w = Number(document.getElementById('goalWater').value);
    const p = Number(document.getElementById('goalProtein').value);
    if (!w || !p || w <= 0 || p <= 0) { toast('Both goals need to be greater than zero'); return; }
    store.settings.goals = { water: displayToMl(w), protein: p };
    save(); closeSheet(); render(); toast('Goals updated');
  };
}

/* ------------------------------ render: plan ------------------------------ */

function renderPlan() {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  el.innerHTML = `
    <h1 class="page-title">Plan</h1>
    <p class="page-sub">The classic three-phase Body Beast structure, compressed to fit half-hour sessions.</p>
    ${['build', 'bulk', 'beast'].map(pid => {
      const p = PHASES.find(x => x.id === pid);
      return `
      <div class="section-label">${esc(p.name)} · ${esc(p.tag)}</div>
      <div class="card">
        <div class="phase-note" style="margin:0 0 10px">${esc(p.blurb)}</div>
        ${PLANS[pid].map((d, i) => `
          <div class="plan-day ${/rest/i.test(d) ? 'off' : ''}">
            <span class="dn">${days[i]}</span><span class="w">${esc(d)}</span>
          </div>`).join('')}
      </div>`;
    }).join('')}
    <div class="section-label">How to load it</div>
    <div class="card">
      <div class="phase-note" style="margin:0">
        Pick a weight that makes the <b>last two reps of the target range genuinely hard</b>. When you hit
        the top of the range on every round, go up one plate setting next time.
        Build is about earning form and volume; Bulk is where you chase weight; Beast pulls the load back
        roughly 40% and makes tempo do the work.<br><br>
        Every session assumes a flat/incline bench and one pair of adjustable dumbbells. Anything the
        original program did on a bar, a pull-up bar or a cable is swapped for a dumbbell or bodyweight
        equivalent that hits the same muscle.
      </div>
    </div>`;
}

/* ------------------------------ render: history ------------------------------ */

function renderHistory() {
  const h = [...store.history].reverse();
  el.innerHTML = `
    <h1 class="page-title">History</h1>
    <p class="page-sub">${h.length ? h.length + ' session' + (h.length > 1 ? 's' : '') + ' logged' : 'Nothing logged yet.'}</p>
    ${h.length ? h.map(s => {
      const d = new Date(s.date);
      return `
      <button class="card hrow" data-sess="${s.id}">
        <span class="d"><b>${d.getDate()}</b><span>${d.toLocaleString(undefined, { month: 'short' })}</span></span>
        <span class="t">
          <b>${esc(s.name)}</b>
          <span>${s.sets.length} sets · ${Math.round(volumeOf(s.sets)).toLocaleString()} ${s.unit} volume · ${mmss(s.durationSec)}</span>
        </span>
        <span class="chev">›</span>
      </button>`;
    }).join('') : `<div class="empty">Finish a workout and it shows up here — every set, every weight.</div>`}
    ${h.length ? `<button class="btn ghost" id="exportBtn" style="margin-top:14px">Export data (JSON)</button>` : ''}
  `;
  el.querySelectorAll('[data-sess]').forEach(b => b.onclick = () => {
    showSummary(store.history.find(s => s.id === b.dataset.sess));
  });
  if (h.length) $('#exportBtn').onclick = exportData;
}

function showSummary(s) {
  const byEx = {};
  s.sets.forEach(x => (byEx[x.ex] = byEx[x.ex] || []).push(x));
  openSheet(`
    <h2>${esc(s.name)}</h2>
    <div class="stat-grid" style="margin-bottom:16px">
      <div class="stat"><b>${s.sets.length}</b><span>Sets</span></div>
      <div class="stat"><b>${mmss(s.durationSec)}</b><span>Time</span></div>
      <div class="stat"><b>${Math.round(volumeOf(s.sets)).toLocaleString()}</b><span>${s.unit} volume</span></div>
    </div>
    ${Object.entries(byEx).map(([name, sets]) => `
      <div class="set-line"><span class="n">${esc(name)}</span>
        <span class="v">${sets.map(x => `${x.weight || '—'}×${x.reps}`).join('  ')}</span></div>
    `).join('')}
    <button class="btn danger" id="delSess" style="margin-top:18px">Delete this session</button>
  `);
  document.getElementById('delSess').onclick = () => {
    if (!confirm('Delete this session permanently?')) return;
    store.history = store.history.filter(x => x.id !== s.id);
    save(); closeSheet(); render(); toast('Session deleted');
  };
}

/* ------------------------------ render: stats ------------------------------ */

function renderStats() {
  const sessions = store.history;
  const totalVol = sessions.reduce((v, s) => v + volumeOf(s.sets), 0);
  const totalMin = Math.round(sessions.reduce((m, s) => m + s.durationSec, 0) / 60);
  const streak = currentStreak();

  const prs = allExercises().map(n => ({ name: n, best: bestFor(n) }))
    .filter(x => x.best)
    .sort((a, b) => b.best.weight - a.best.weight);

  el.innerHTML = `
    <h1 class="page-title">Stats</h1>
    <p class="page-sub">Personal bests come straight from your logged sets.</p>
    <div class="stat-grid">
      <div class="stat"><b>${sessions.length}</b><span>Workouts</span></div>
      <div class="stat"><b>${totalMin}</b><span>Minutes</span></div>
      <div class="stat"><b>${fmtVol(totalVol)}</b><span>${unit()} moved</span></div>
    </div>
    <div class="stat-grid" style="margin-top:10px">
      <div class="stat"><b>${streak}</b><span>Streak</span></div>
      <div class="stat"><b>${sessions.filter(s => Date.now() - s.date < 7 * 864e5).length}</b><span>This week</span></div>
      <div class="stat"><b>${prs.length}</b><span>Lifts</span></div>
    </div>

    <div class="section-label">Personal bests</div>
    ${prs.length ? `<div class="card">${prs.map(p => `
      <div class="pr">
        <span class="n">${esc(p.name)}<span>Best set · ~${Math.round(p.best.weight * (1 + p.best.reps / 30))} ${unit()} est. 1RM</span></span>
        <span class="v">${p.best.weight} <span>${unit()} × ${p.best.reps}</span></span>
      </div>`).join('')}</div>`
      : `<div class="empty">Log a few sets with weight and your bests appear here.</div>`}
  `;
}

function currentStreak() {
  if (!store.history.length) return 0;
  const weeks = new Set(store.history.map(s => {
    const d = new Date(s.date);
    const onejan = new Date(d.getFullYear(), 0, 1);
    return d.getFullYear() + '-' + Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
  }));
  let streak = 0;
  for (let i = 0; i < 520; i++) {
    const d = new Date(Date.now() - i * 7 * 864e5);
    const onejan = new Date(d.getFullYear(), 0, 1);
    const k = d.getFullYear() + '-' + Math.ceil(((d - onejan) / 86400000 + onejan.getDay() + 1) / 7);
    if (weeks.has(k)) streak++;
    else if (i > 0) break;
  }
  return streak;
}

/* ------------------------------ settings / data ------------------------------ */

function openSettings() {
  const s = store.settings;
  openSheet(`
    <h2>Settings</h2>
    <div class="opt-row">
      <span class="l"><b>Units</b><span>Weight shown and logged in</span></span>
      <span class="seg">
        <button class="${s.unit === 'lb' ? 'on' : ''}" data-unit="lb">lb</button>
        <button class="${s.unit === 'kg' ? 'on' : ''}" data-unit="kg">kg</button>
      </span>
    </div>
    <div class="opt-row">
      <span class="l"><b>Auto rest timer</b><span>Start the countdown after each round</span></span>
      <span class="toggle ${s.autoRest ? 'on' : ''}" data-tog="autoRest"><i></i></span>
    </div>
    <div class="opt-row">
      <span class="l"><b>Timer beeps</b><span>Countdown and go signal</span></span>
      <span class="toggle ${s.sound ? 'on' : ''}" data-tog="sound"><i></i></span>
    </div>
    <div class="opt-row">
      <span class="l"><b>Keep screen awake</b><span>While a workout is running</span></span>
      <span class="toggle ${s.keepAwake ? 'on' : ''}" data-tog="keepAwake"><i></i></span>
    </div>
    <button class="btn ghost" id="exp" style="margin-top:16px">Export data</button>
    <button class="btn ghost" id="imp" style="margin-top:8px">Import data</button>
    <button class="btn danger" id="wipe" style="margin-top:8px">Erase all history</button>
    <p style="color:var(--dim);font-size:12px;margin-top:16px;text-align:center">
      Everything is stored on this device only. Export before clearing your browser.
    </p>
  `);
  const sheet = document.getElementById('sheet');
  sheet.querySelectorAll('[data-unit]').forEach(b => b.onclick = () => {
    store.settings.unit = b.dataset.unit; save(); openSettings(); render();
  });
  sheet.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => {
    const k = b.dataset.tog;
    store.settings[k] = !store.settings[k];
    b.classList.toggle('on', store.settings[k]);
    save();
  });
  sheet.querySelector('#exp').onclick = exportData;
  sheet.querySelector('#imp').onclick = importData;
  sheet.querySelector('#wipe').onclick = () => {
    if (!confirm('Erase every logged session and personal best? This cannot be undone.')) return;
    store = defaultStore(); save(); closeSheet(); render(); toast('History erased');
  };
}

/* When the app is running as a published artifact, saving a file goes
   through the viewer's own confirmation instead of a plain download. */
const downloadsReady = (window.claude && typeof window.claude.use === 'function')
  ? Promise.resolve(window.claude.use('downloads')).catch(() => null)
  : Promise.resolve(null);

async function exportData() {
  const json = JSON.stringify(store, null, 2);
  const filename = `beast30-${dayKey(Date.now())}.json`;

  const dl = await downloadsReady;
  if (dl) {
    try {
      await dl.save({ filename, data: json });
      toast('Exported');
    } catch (e) {
      toast(e && e.code === 'declined' ? 'Export cancelled' : 'Could not save the file');
    }
    return;
  }

  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Exported');
}

function importData() {
  const input = document.createElement('input');
  input.type = 'file'; input.accept = 'application/json';
  input.onchange = () => {
    const f = input.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      try {
        const data = JSON.parse(rd.result);
        if (!data || !Array.isArray(data.history)) throw new Error('bad file');
        store = Object.assign(defaultStore(), data);
        save(); closeSheet(); render(); toast('Data imported');
      } catch (e) { toast('That file could not be read'); }
    };
    rd.readAsText(f);
  };
  input.click();
}

/* ------------------------------ sheet ------------------------------ */

const sheetWrap = document.getElementById('sheetWrap');
function openSheet(html) {
  document.getElementById('sheet').innerHTML = html;
  sheetWrap.hidden = false;
}
function closeSheet() { sheetWrap.hidden = true; }
sheetWrap.addEventListener('click', e => { if (e.target.hasAttribute('data-close')) closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !sheetWrap.hidden) closeSheet(); });

/* ------------------------------ wiring ------------------------------ */

function scrollTop() { window.scrollTo(0, 0); }

tabbar.querySelectorAll('button').forEach(b => b.onclick = () => {
  state.tab = b.dataset.tab; state.workoutId = null; render(); scrollTop();
});

backBtn.onclick = () => {
  if (state.session) { if (confirm('Leave this workout? Unlogged sets are lost.')) endSession(false); return; }
  state.workoutId = null; render(); scrollTop();
};

document.getElementById('settingsBtn').onclick = openSettings;

window.addEventListener('beforeunload', e => {
  if (state.session) { e.preventDefault(); e.returnValue = ''; }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && state.session) keepAwake(true);
});

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

render();

/* Opening sequence — runs once per load, tap to skip. */
(function splash() {
  const s = document.getElementById('splash');
  if (!s) return;
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dismiss = () => {
    if (s.classList.contains('done')) return;
    s.classList.add('done');
    setTimeout(() => s.remove(), 500);
  };
  s.addEventListener('click', dismiss);
  setTimeout(dismiss, reduced ? 0 : 1850);
})();
