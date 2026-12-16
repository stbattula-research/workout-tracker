"use strict";
/* ============================================================
   Workout Tracker — app
   Static, no build. Everything stays in this browser's
   localStorage. Set logs live in "wt_logs_v1" (same key and
   format as the first version of the app, never wiped).
   ============================================================ */
(function () {
  const KEYS = { logs: "wt_logs_v1", settings: "wt_settings_v1", max: "wt_max_v1", body: "wt_body_v1", checks: "wt_checks_v1" };
  const LB = 2.20462;
  const DAYS_TOTAL = TOTAL_WEEKS * 7;
  const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const DOW_LONG = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const GROUP_ORDER = ["Quads", "Hamstrings", "Glutes", "Calves", "Shoulders", "Chest", "Triceps", "Back", "Biceps", "Forearms", "Abs"];
  const CHECK_SVG = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>';
  const TIMER_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13.5" r="7.5"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/></svg>';

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

  /* ---------------- storage ---------------- */
  function read(key, fallback) {
    const raw = localStorage.getItem(key);
    if (raw == null) return fallback;
    try {
      const v = JSON.parse(raw);
      if (v && typeof v === "object" && !Array.isArray(v)) return v;
    } catch (e) { /* fall through */ }
    // never throw away data we can't read: park a copy first
    try { localStorage.setItem(key + "_unreadable_" + Date.now(), raw); } catch (e) {}
    return fallback;
  }
  function write(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); return true; }
    catch (e) { toast("Couldn't save on this device — storage is full or blocked."); return false; }
  }
  let storageOK = true;
  try { localStorage.setItem("wt_probe", "1"); localStorage.removeItem("wt_probe"); } catch (e) { storageOK = false; }

  const logs = storageOK ? read(KEYS.logs, {}) : {};
  const settings = storageOK ? read(KEYS.settings, {}) : {};
  const maxes = storageOK ? read(KEYS.max, {}) : {};
  const body = storageOK ? read(KEYS.body, {}) : {};
  const checks = storageOK ? read(KEYS.checks, {}) : {};
  if (!settings.unit) settings.unit = Object.keys(logs).length ? "lb" : "kg"; // the first app logged in lb
  if (!settings.theme) settings.theme = "system";
  if (!settings.mus) settings.mus = "red";

  const saveLogs = () => write(KEYS.logs, logs);
  const saveSettings = () => write(KEYS.settings, settings);

  /* ---------------- units ---------------- */
  const unit = () => settings.unit;
  const num = (v) => { const n = parseFloat(String(v == null ? "" : v).replace(",", ".")); return isNaN(n) ? null : n; };
  const conv = (v, from, to) => (v == null ? null : from === to ? v : to === "kg" ? v / LB : v * LB);
  const fmt = (n) => (n == null ? "" : String(Math.round(n * 10) / 10));
  const step = () => (unit() === "kg" ? 2.5 : 5);
  const roundStep = (n) => Math.round(n / step()) * step();

  /* ---------------- plan ---------------- */
  function weekInfo(w) {
    const rot = w % 2 === 1 ? "A" : "B";
    const meso = Math.floor((w - 1) / 4);
    const block = BLOCKS[(w - 1) % 4];
    const days = ROTATIONS[rot].map(function (e) {
      if (typeof e === "string") return { type: e };
      const vi = (meso + e.session) % 3;
      return { type: "lift", pair: e.pair, session: e.session, vi: vi, v: VARIANTS[e.pair][vi] };
    });
    return { w: w, rot: rot, meso: meso, block: block, weekInMeso: (w - 1) % 4 + 1, days: days };
  }
  const dateOf = (w, d) => new Date(2026, 11, 14 + (w - 1) * 7 + (d - 1));
  const fmtDate = (dt) => MON[dt.getMonth()] + " " + dt.getDate();
  function todayPos() {
    const now = new Date();
    const idx = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(2026, 11, 14)) / 864e5);
    if (idx < 0) return { w: 1, d: 1, before: true, days: -idx };
    if (idx >= DAYS_TOTAL) return { w: TOTAL_WEEKS, d: 7, after: true };
    return { w: Math.floor(idx / 7) + 1, d: (idx % 7) + 1 };
  }
  const disp = (name) => (LIBRARY[name] && LIBRARY[name].name) || name;
  const ord = (w, d) => (w - 1) * 7 + d;

  /* ---------------- logs ---------------- */
  const logKey = (w, d, name) => w + "|" + d + "|" + name;
  const parseKey = (k) => { const p = k.split("|"); return { w: +p[0], d: +p[1], name: p.slice(2).join("|") }; };
  const entryUnit = (e) => e.u || "lb";
  function setsOf(e) { return (e && Array.isArray(e.sets)) ? e.sets : []; }
  function shownWeight(e, s) {
    const v = num(s && s.w);
    return v == null ? "" : fmt(conv(v, entryUnit(e), unit()));
  }
  const hasData = (s) => s && ((s.w != null && String(s.w).trim() !== "") || (s.r != null && String(s.r).trim() !== ""));
  const setDone = (s) => s && s.r != null && String(s.r).trim() !== "";
  function exDone(w, d, name) {
    const e = logs[logKey(w, d, name)];
    const s = setsOf(e);
    return [0, 1, 2].every((i) => setDone(s[i]));
  }
  function updateSet(w, d, name, idx, field, value) {
    const key = logKey(w, d, name);
    let e = logs[key];
    if (!e) e = logs[key] = { sets: [] };
    if (!Array.isArray(e.sets)) e.sets = [];
    // bring the whole entry into the current unit before editing it
    if (entryUnit(e) !== unit()) {
      e.sets.forEach(function (s) { if (s && num(s.w) != null) s.w = fmt(conv(num(s.w), entryUnit(e), unit())); });
    }
    e.u = unit();
    while (e.sets.length <= idx) e.sets.push({});
    e.sets[idx] = e.sets[idx] || {};
    e.sets[idx][field] = value.replace(",", ".");
    e.ts = new Date().toISOString();
    if (!e.sets.some(hasData)) delete logs[key];
    saveLogs();
  }
  function topSet(e) {
    let best = null;
    setsOf(e).forEach(function (s) {
      const w = num(s && s.w), r = num(s && s.r);
      if (w == null && r == null) return;
      const wc = w == null ? null : conv(w, entryUnit(e), unit());
      if (!best || (wc != null && (best.w == null || wc > best.w || (wc === best.w && (r || 0) > (best.r || 0)))) || (wc == null && best.w == null && (r || 0) > (best.r || 0))) best = { w: wc, r: r };
    });
    return best;
  }
  function lastTime(name, w, d) {
    let best = null;
    Object.keys(logs).forEach(function (k) {
      const p = parseKey(k);
      if (p.name !== name || ord(p.w, p.d) >= ord(w, d)) return;
      if (!setsOf(logs[k]).some(hasData)) return;
      if (!best || ord(p.w, p.d) > ord(best.w, best.d)) best = { w: p.w, d: p.d, e: logs[k] };
    });
    return best;
  }
  function estimateMax(name) {
    let best = null;
    Object.keys(logs).forEach(function (k) {
      const p = parseKey(k);
      if (p.name !== name) return;
      const e = logs[k];
      setsOf(e).forEach(function (s) {
        const w = num(s && s.w), r = num(s && s.r);
        if (!w || !r || r < 1 || r > 20) return;
        const wc = conv(w, entryUnit(e), unit());
        const est = r === 1 ? wc : wc * (1 + r / 30); // Epley
        if (!best || est > best.est) best = { est: est, w: wc, r: r, week: p.w };
      });
    });
    return best;
  }
  function getMax(name) {
    const m = maxes[name];
    if (!m || num(m.v) == null) return null;
    return conv(num(m.v), m.u || "kg", unit());
  }
  function targetText(name, block) {
    const m = getMax(name);
    if (m == null || LIBRARY[name].assist) return "";
    const lo = roundStep(m * block.pct[0] / 100), hi = roundStep(m * block.pct[1] / 100);
    return "Use " + (lo === hi ? fmt(lo) : fmt(lo) + "–" + fmt(hi)) + " " + unit();
  }

  /* ---------------- checklist ---------------- */
  const ckey = (w, d) => w + "|" + d;
  const isChecked = (w, d, id) => !!(checks[ckey(w, d)] && checks[ckey(w, d)][id]);
  function toggleCheck(w, d, id) {
    const k = ckey(w, d);
    checks[k] = checks[k] || {};
    if (checks[k][id]) delete checks[k][id]; else checks[k][id] = 1;
    if (!Object.keys(checks[k]).length) delete checks[k];
    write(KEYS.checks, checks);
  }
  function dayProgress(w, d) {
    const day = weekInfo(w).days[d - 1];
    if (day.type === "rest") return null;
    if (day.type === "cardio") return { done: isChecked(w, d, "cardio") ? 1 : 0, total: 1 };
    const items = ["dyn", "c1", "c2", "static"].map((id) => isChecked(w, d, id));
    day.v.abs.concat(day.v.obliques).forEach((n) => items.push(isChecked(w, d, "core:" + n)));
    day.v.lifts.forEach((l) => items.push(exDone(w, d, l[0])));
    return { done: items.filter(Boolean).length, total: items.length };
  }

  /* ---------------- state ---------------- */
  const today = todayPos();
  const state = { w: today.w, d: today.d, view: "workout", weekGrid: false, bodyWeek: today.w, open: {} };

  /* ================= WORKOUT VIEW ================= */
  function renderWorkout() {
    const info = weekInfo(state.w);
    const day = info.days[state.d - 1];
    const dt = dateOf(state.w, state.d);
    const isToday = !today.before && !today.after && state.w === today.w && state.d === today.d;
    $("#eyebrow").textContent = (isToday ? "Today · " : "") + DOW_LONG[state.d - 1] + ", " + fmtDate(dt);
    $("#btn-today").hidden = isToday;
    let title, sub;
    if (day.type === "lift") { title = PAIRS[day.pair].name; sub = "Week " + state.w + " · Day " + state.d + " · Rotation " + info.rot + " · List " + "ABC"[day.vi]; }
    else if (day.type === "cardio") { title = "Steady cardio"; sub = "Week " + state.w + " · Day 6"; }
    else { title = "Rest day"; sub = "Week " + state.w + " · Day 7"; }
    if (day.type === "lift" && day.v.label !== PAIRS[day.pair].name) title = day.v.label;
    $("#day-title").textContent = title;
    $("#day-subtitle").textContent = sub;

    const end = dateOf(state.w, 7);
    $("#week-label").innerHTML = "<strong>Week " + state.w + " of " + TOTAL_WEEKS + "</strong><span>" + fmtDate(dateOf(state.w, 1)) + " – " + (end.getMonth() === dateOf(state.w, 1).getMonth() ? end.getDate() : fmtDate(end)) + " · " + info.block.name + " week</span>";
    $("#week-label").setAttribute("aria-expanded", state.weekGrid ? "true" : "false");
    $("#week-prev").disabled = state.w <= 1;
    $("#week-next").disabled = state.w >= TOTAL_WEEKS;
    renderWeekGrid();
    renderDays(info);
    renderDayBody(info, day);
  }

  function renderWeekGrid() {
    const g = $("#week-grid");
    g.hidden = !state.weekGrid;
    if (!state.weekGrid) return;
    let h = "";
    for (let w = 1; w <= TOTAL_WEEKS; w++) {
      h += '<button type="button" data-week="' + w + '" class="' + (w === state.w ? "on " : "") + (w === today.w && !today.before && !today.after ? "now" : "") + '" aria-label="Week ' + w + '">' + w + "</button>";
    }
    g.innerHTML = h;
  }

  function renderDays(info) {
    let h = "";
    info.days.forEach(function (day, i) {
      const d = i + 1, dt = dateOf(state.w, d);
      const tag = day.type === "lift" ? { LS: "Legs", CT: "Chest", BB: "Back" }[day.pair] : day.type === "cardio" ? "Cardio" : "Rest";
      const p = dayProgress(state.w, d);
      const done = p && p.done === p.total;
      const isT = !today.before && !today.after && state.w === today.w && d === today.d;
      h += '<button type="button" class="day' + (d === state.d ? " on" : "") + (isT ? " today" : "") + (done ? " done" : "") + '" data-day="' + d + '" aria-pressed="' + (d === state.d) + '" aria-label="' + DOW_LONG[i] + " " + fmtDate(dt) + ", " + tag + '">' +
        '<span class="dow">' + DOW[i] + '</span><span class="num">' + dt.getDate() + '</span><span class="tag">' + (done ? "✓ " : "") + tag + "</span></button>";
    });
    $("#days").innerHTML = h;
  }

  function blockCard(info) {
    const b = info.block;
    return '<div class="card block"><div class="block-top"><span class="block-name"><em>' + b.name + "</em> week</span>" +
      '<span class="block-meta">Week ' + info.weekInMeso + " of 4 in this block</span></div>" +
      '<div class="stats"><div class="stat"><b>3 × ' + b.reps + '</b><span>sets × reps</span></div>' +
      '<div class="stat"><b>' + b.pct[0] + "–" + b.pct[1] + '%</b><span>of your max</span></div>' +
      '<div class="stat"><b>' + b.rest.replace(" sec", "s") + '</b><span>rest between sets</span></div></div>' +
      '<p class="block-note">' + esc(b.about) + "</p></div>";
  }

  function checkBtn(id, on, label) {
    return '<button type="button" class="check' + (on ? " on" : "") + '" data-check="' + esc(id) + '" aria-pressed="' + on + '" aria-label="' + esc(label) + '">' + CHECK_SVG + "</button>";
  }

  function renderDayBody(info, day) {
    const w = state.w, d = state.d;
    let h = "";
    if (today.before && w === 1 && d === 1) h += '<div class="banner">The plan starts on Monday, Dec 14. Here’s what Day 1 looks like.</div>';
    if (today.after && w === TOTAL_WEEKS && d === 7) h += '<div class="banner">All 26 weeks are done. You can still browse and log any day.</div>';

    if (day.type === "rest") {
      h += '<div class="card hero fade-in"><div class="big">Rest</div><p>No training today. Sleep, eat your 1,650 calories with plenty of protein, and walk if you feel like it. Muscle is built while you recover.</p></div>';
      $("#day-body").innerHTML = h;
      return;
    }
    if (day.type === "cardio") {
      const on = isChecked(w, d, "cardio");
      h += '<div class="card hero fade-in"><div class="big">' + info.block.day6.replace(" calories", "") + " <small>calories</small></div>" +
        "<p>Steady-state cardio on one machine — treadmill, bike, cross-trainer or rower — at a pace you could hold a conversation at the whole time.</p>" +
        '<button type="button" class="btn ' + (on ? "" : "primary") + ' done-btn" data-check="cardio">' + (on ? "Done ✓ — tap to undo" : "Mark done") + "</button></div>";
      h += '<p class="gap-note">' + info.block.name + " week · Day 6 cardio is " + info.block.day6 + " in this block.</p>";
      $("#day-body").innerHTML = h;
      return;
    }

    const v = day.v;
    const liftsDone = v.lifts.filter((l) => exDone(w, d, l[0])).length;
    h += blockCard(info);

    // session order
    h += '<div class="section-h"><h2>Session</h2><span>Venkat’s order</span></div><div class="list">';
    const row = (n, id, t, s) => '<div class="row"><span class="n">' + n + '</span><span class="grow"><span class="t">' + t + '</span><span class="s">' + s + "</span></span>" + checkBtn(id, isChecked(w, d, id), t) + "</div>";
    h += row(1, "dyn", "Dynamic stretches", "10 seconds each");
    h += row(2, "c1", "Cardio", "100 calories, any machine");
    h += '<button type="button" class="row" data-jump="lifts"><span class="n">3</span><span class="grow"><span class="t">Lifts</span><span class="s" id="lifts-count">' + liftsDone + " of " + v.lifts.length + " done · below</span></span>" +
      '<span class="check' + (liftsDone === v.lifts.length ? " on" : liftsDone ? " part" : "") + '" id="lifts-check">' + CHECK_SVG + "</span></button>";
    h += row(4, "c2", "Cardio", "100 calories");
    const core = function (n, label, names) {
      let s = '<div class="row"><span class="n">' + n + '</span><span class="grow"><span class="t">' + label + '</span><span class="s">2 exercises · 3 sets × 20 reps each</span></span></div>';
      names.forEach(function (name) {
        const id = "core:" + name;
        s += '<div class="sub"><span class="thumbs">' + thumbHTML(name) + '</span><button type="button" class="grow" data-open="' + esc(name) + '" data-core="1"><span class="t">' + esc(disp(name)) + '</span><span class="s">3 × 20 · form guide ›</span></button>' + checkBtn(id, isChecked(w, d, id), disp(name)) + "</div>";
      });
      return s;
    };
    h += core(5, "Abs", v.abs);
    h += core(6, "Obliques", v.obliques);
    h += row(7, "static", "Static stretches", "Hold each 20–30 seconds");
    h += "</div>";

    // lifts
    h += '<div class="section-h" id="lifts"><h2>Lifts</h2><span id="lifts-count-2">' + liftsDone + " of " + v.lifts.length + "</span></div>";
    v.lifts.forEach(function (l) { h += exCard(l[0], !!l[1], info); });
    $("#day-body").innerHTML = h;
  }

  function exCard(name, dropFlag, info) {
    const ex = LIBRARY[name];
    const w = state.w, d = state.d, b = info.block;
    const drop = dropFlag && b.drop;
    const e = logs[logKey(w, d, name)];
    const sets = setsOf(e);
    const done = exDone(w, d, name);
    const mus = (ex.m || []).map((m) => MUSCLE_NAMES[m]).join(", ");
    let h = '<article class="ex" data-name="' + esc(name) + '" data-drop="' + (drop ? 1 : 0) + '">';
    h += '<button type="button" class="ex-head" data-open="' + esc(name) + '"><span class="ex-thumb">' + thumbHTML(name) +
      '<span class="check' + (done ? " on" : "") + '">' + CHECK_SVG + "</span></span>" +
      '<span class="ex-title"><span class="name">' + esc(disp(name)) + (drop ? '<span class="badge">Drop set</span>' : "") + "</span>" +
      '<span class="mus">' + esc(mus) + '</span><span class="form-link">Form guide ›</span></span></button>';
    h += '<p class="rx"><b>3 × ' + b.reps + "</b> reps · <b>" + b.pct[0] + "–" + b.pct[1] + "%</b> of your max · rest <b>" + b.rest + "</b></p>";
    const t = targetText(name, b);
    if (t) h += '<p class="target">' + t + "</p>";
    if (ex.assist) h += '<p class="last">Log the assist weight — lower means less help.</p>';
    const last = lastTime(name, w, d);
    if (last) {
      const parts = setsOf(last.e).map(function (s, i) {
        if (!hasData(s)) return null;
        const wt = shownWeight(last.e, s);
        return (i === 3 ? "drop " : "") + (wt ? wt : "—") + (s.r ? " × " + esc(s.r) : "");
      }).filter(Boolean);
      h += '<p class="last">Last time · Week ' + last.w + ", " + DOW[last.d - 1] + ": <b>" + parts.join("</b>, <b>") + "</b> " + unit() + "</p>";
    }
    h += '<div class="sets"><div class="sets-h"><span></span><span>' + (ex.assist ? "Assist " : "") + unit() + "</span><span>" + (name === "Farmer's carry" ? "Steps" : "Reps") + "</span><span></span></div>";
    const rows = drop ? 4 : 3;
    for (let i = 0; i < rows; i++) {
      const s = sets[i] || {};
      h += '<div class="set' + (setDone(s) ? " done" : "") + '" data-i="' + i + '">' +
        '<span class="set-n' + (i === 3 ? " drop" : "") + '">' + (i === 3 ? "Drop" : i + 1) + "</span>" +
        '<input type="text" inputmode="decimal" autocomplete="off" data-f="w" placeholder="' + (t ? t.replace(/^Use /, "").replace(" " + unit(), "").split("–")[0] : "—") + '" value="' + esc(shownWeight(e, s)) + '" aria-label="' + esc(disp(name)) + " set " + (i + 1) + ' weight">' +
        '<input type="text" inputmode="numeric" autocomplete="off" data-f="r" placeholder="' + (i === 3 ? "max" : b.reps) + '" value="' + esc(s.r || "") + '" aria-label="' + esc(disp(name)) + " set " + (i + 1) + ' reps">' +
        '<button type="button" class="rest-btn" data-rest="1" aria-label="Start rest timer">' + TIMER_SVG + "</button></div>";
    }
    h += "</div>";
    if (drop) h += '<p class="drop-note">Drop set: straight after set 3, lower the weight and keep going until you can’t do another clean rep.</p>';
    return h + "</article>";
  }

  function refreshProgressBits() {
    const info = weekInfo(state.w), day = info.days[state.d - 1];
    if (day.type === "lift") {
      const n = day.v.lifts.filter((l) => exDone(state.w, state.d, l[0])).length, t = day.v.lifts.length;
      const c1 = $("#lifts-count"), c2 = $("#lifts-count-2"), ck = $("#lifts-check");
      if (c1) c1.textContent = n + " of " + t + " done · below";
      if (c2) c2.textContent = n + " of " + t;
      if (ck) ck.className = "check" + (n === t ? " on" : n ? " part" : "");
    }
    renderDays(info);
  }

  /* ================= EXERCISE SHEET ================= */
  let stageCtl = null;
  function openExercise(name, opts) {
    const ex = LIBRARY[name];
    const info = weekInfo(state.w);
    const isCore = ex.g === "Abs";
    let drop = false;
    if (!isCore) {
      const day = info.days[state.d - 1];
      if (day.type === "lift") day.v.lifts.forEach((l) => { if (l[0] === name && l[1]) drop = info.block.drop; });
    }
    const b = info.block;
    const views = Figure.views(ex);
    const dv = Figure.defaultView(ex);
    const vName = { side: "Side", front: "Front", back: "Back" };
    let h = '<p class="kicker">' + esc(ex.g === "Abs" ? (ex.m.indexOf("obliques") >= 0 ? "Obliques" : "Abs / core") : ex.g) + "</p><h1 id=\"sheet-title\">" + esc(disp(name)) + "</h1>";
    const slug = aiSlug(name);
    const tabs = (slug ? ["photo"] : []).concat(views), first = slug ? "photo" : dv;
    vName.photo = "3D";
    h += '<div class="stage' + (slug ? " photo" : "") + '">' + (tabs.length > 1 ? '<div class="seg" role="tablist">' + tabs.map((v) => '<button type="button" role="tab" data-view="' + v + '" class="' + (v === first ? "on" : "") + '" aria-selected="' + (v === first) + '">' + vName[v] + "</button>").join("") + "</div>" : "") +
      (slug ? '<img class="stage-img" src="img/ex/' + slug + '.webp" alt="' + esc(disp(name)) + ', anatomy image with target muscles highlighted" decoding="async">' : "") +
      '<div class="stage-fig" id="stage"></div><div class="stage-foot"><span class="phase" id="phase"></span><button type="button" class="play" id="play" aria-label="Pause animation"><svg viewBox="0 0 14 14"><rect x="2" y="1.5" width="3.5" height="11" rx="1"/><rect x="8.5" y="1.5" width="3.5" height="11" rx="1"/></svg></button></div></div>';
    const tgt = (ex.m || []).map((m) => MUSCLE_NAMES[m]), also = (ex.m2 || []).map((m) => MUSCLE_NAMES[m]);
    h += '<div class="card muscles">' + Figure.bodyMap(ex) + '<div class="legend"><p><span class="k">Target</span><span class="dot"></span>' + tgt.join("<br><span class=\"dot\"></span>") + "</p>" +
      (also.length ? '<p><span class="k">Also works</span><span class="dot soft"></span>' + also.join("<br><span class=\"dot soft\"></span>") + "</p>" : "") + "</div></div>";

    h += "<h2>This week · Week " + state.w + "</h2>";
    if (isCore) {
      h += '<div class="card"><div class="rx-grid"><div class="stat"><b>3 × 20</b><span>sets × reps</span></div><div class="stat"><b>Same</b><span>in every block</span></div><div class="stat"><b>Short</b><span>rest, keep moving</span></div></div>' +
        '<p class="rx-target">Abs and obliques stay at 3 sets × 20 reps every week' + (ex.p === "plank" || (ex.p === "sidePlank" && ex.kit !== "oblique") ? " — for holds, count seconds as reps." : ".") + "</p></div>";
    } else {
      const t = targetText(name, b);
      h += '<div class="card"><div class="rx-grid"><div class="stat"><b>3 × ' + b.reps + '</b><span>sets × reps</span></div><div class="stat"><b>' + b.pct[0] + "–" + b.pct[1] + '%</b><span>of your max</span></div><div class="stat"><b>' + b.rest.replace(" sec", "s") + "</b><span>rest</span></div></div>" +
        '<p class="rx-target" id="rx-target">' + rxTargetText(name, b, t) + "</p>" +
        (drop ? '<p class="rx-target">Drop set on the last set: lower the weight straight after set 3 and keep going until you can’t do another clean rep.</p>' : "") + "</div>";
      if (!ex.assist) {
        const est = estimateMax(name), m = maxes[name];
        h += "<h2>Your max</h2><div class=\"card\"><div class=\"field\"><label for=\"max-in\">Heaviest single rep</label><input id=\"max-in\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"—\" value=\"" + (m ? esc(fmt(getMax(name))) : "") + "\"><span class=\"u\">" + unit() + "</span></div>";
        if (est) h += '<div class="estimate"><p>Estimate from your logs: <b>about ' + fmt(roundStep(est.est)) + " " + unit() + "</b><br>from " + fmt(est.w) + " " + unit() + " × " + est.r + " in Week " + est.week + ' (Epley formula — an estimate, not a test)</p><button type="button" class="small-btn" id="use-est" data-v="' + roundStep(est.est) + '">Use</button></div>';
        h += '<p class="small muted" style="margin:10px 0 0">Optional. With a max, every card shows the weight to use this week. Logging never needs it.</p></div>';
      }
    }
    h += '<h2>Setup</h2><div class="card"><p>' + esc(ex.setup) + "</p></div>";
    h += '<h2>Steps</h2><div class="card"><ol class="steps">' + ex.steps.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ol></div>";
    h += '<div class="keypoint" style="margin-top:12px"><span class="k">Key point</span>' + esc(ex.key) + "</div>";
    h += '<h2>Common mistakes</h2><div class="card"><ul class="mistakes">' + ex.mistakes.map((s) => "<li>" + esc(s) + "</li>").join("") + "</ul></div>";
    if (ex.g === "Glutes") h += '<p class="gap-note">Honest gap: this is the only direct glute exercise in all of Venkat’s plans. Romanian deadlifts and walking lunges work the glutes as a helper muscle.</p>';

    $("#sheet-body").innerHTML = h;
    $("#sheet-body").scrollTop = 0;
    openSheet("#sheet");
    if (stageCtl) stageCtl.destroy();
    const phase = $("#phase");
    stageCtl = Figure.mount($("#stage"), ex, function (label) { phase.textContent = label; });
    $("#sheet-body").dataset.name = name;
  }
  function aiSlug(name) { return typeof AI_IMAGES !== "undefined" ? AI_IMAGES[name] : null; }
  function thumbHTML(name) {
    const slug = aiSlug(name);
    return slug ? '<img class="ai-thumb" src="img/ex/' + slug + '-t.webp" alt="" loading="lazy" decoding="async">' : Figure.thumb(LIBRARY[name]);
  }
  function rxTargetText(name, b, t) {
    if (LIBRARY[name].assist) return "Log the assist weight. Lower assist = more of your own strength.";
    const m = getMax(name);
    if (t) return "With your max of " + fmt(m) + " " + unit() + ": <b>" + t.replace(/^Use /, "use ") + "</b> (rounded to " + step() + " " + unit() + " jumps).";
    return "Add your max below to see the exact weight. Until then, pick a weight you can lift for " + b.reps + " clean reps.";
  }

  /* ---------------- sheets ---------------- */
  let openSheetSel = null;
  function openSheet(sel) {
    const el = $(sel);
    el.hidden = false;
    void el.offsetWidth;
    el.classList.add("open");
    document.body.style.overflow = "hidden";
    if (openSheetSel !== sel) { history.pushState({ sheet: sel }, ""); }
    openSheetSel = sel;
  }
  function closeSheet(fromPop) {
    if (!openSheetSel) return;
    const el = $(openSheetSel);
    el.classList.remove("open");
    const wasEx = openSheetSel === "#sheet";
    openSheetSel = null;
    document.body.style.overflow = "";
    setTimeout(function () { el.hidden = true; if (wasEx && stageCtl) { stageCtl.destroy(); stageCtl = null; } }, 380);
    if (!fromPop && history.state && history.state.sheet) history.back();
    if (wasEx) rerender();
  }
  window.addEventListener("popstate", function () { if (openSheetSel) closeSheet(true); });
  $$(".sheet-wrap").forEach(function (wrap) {
    wrap.addEventListener("click", function (ev) { if (ev.target.closest("[data-close]")) closeSheet(); });
  });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && openSheetSel) closeSheet(); });

  // exercise sheet interactions
  $("#sheet-body").addEventListener("click", function (ev) {
    const seg = ev.target.closest(".seg button[data-view]");
    if (seg && stageCtl) {
      $$(".stage .seg button").forEach((b) => { b.classList.toggle("on", b === seg); b.setAttribute("aria-selected", b === seg); });
      $(".stage").classList.toggle("photo", seg.dataset.view === "photo");
      if (seg.dataset.view !== "photo") stageCtl.setView(seg.dataset.view);
      return;
    }
    if (ev.target.closest("#play") && stageCtl) {
      const paused = stageCtl.toggle();
      $("#play").innerHTML = paused ? '<svg viewBox="0 0 14 14"><path d="M3 1.5v11l9.5-5.5z"/></svg>' : '<svg viewBox="0 0 14 14"><rect x="2" y="1.5" width="3.5" height="11" rx="1"/><rect x="8.5" y="1.5" width="3.5" height="11" rx="1"/></svg>';
      $("#play").setAttribute("aria-label", paused ? "Play animation" : "Pause animation");
      return;
    }
    const use = ev.target.closest("#use-est");
    if (use) {
      const inp = $("#max-in");
      inp.value = fmt(+use.dataset.v);
      inp.dispatchEvent(new Event("input", { bubbles: true }));
      toast("Max set from your logs (an estimate)");
    }
  });
  $("#sheet-body").addEventListener("input", function (ev) {
    if (ev.target.id !== "max-in") return;
    const name = $("#sheet-body").dataset.name;
    const v = num(ev.target.value);
    if (v == null || v <= 0) delete maxes[name]; else maxes[name] = { v: v, u: unit() };
    write(KEYS.max, maxes);
    const b = weekInfo(state.w).block;
    const el = $("#rx-target");
    if (el) el.innerHTML = rxTargetText(name, b, targetText(name, b));
  });

  /* ================= REST TIMER ================= */
  let timer = null, timerIv = 0, audio = null;
  const RING = 175.93;
  function startTimer() {
    const b = weekInfo(state.w).block;
    const total = b.restSec[1];
    timer = { end: Date.now() + total * 1000, total: total, min: b.restSec[0], fired: false };
    try { sessionStorage.setItem("wt_timer", JSON.stringify(timer)); } catch (e) {}
    try {
      if (!audio) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
      if (audio && audio.state === "suspended") audio.resume();
    } catch (e) { audio = null; }
    showTimer();
  }
  function showTimer() {
    const el = $("#timer");
    el.hidden = false;
    el.classList.remove("go", "ready");
    clearInterval(timerIv);
    tickTimer();
    timerIv = setInterval(tickTimer, 200);
  }
  function beep() {
    if (navigator.vibrate) { try { navigator.vibrate([180, 90, 180]); } catch (e) {} }
    if (!audio) return;
    try {
      [0, .22].forEach(function (t0) {
        const o = audio.createOscillator(), g = audio.createGain();
        o.type = "sine"; o.frequency.value = 880;
        g.gain.setValueAtTime(0.0001, audio.currentTime + t0);
        g.gain.exponentialRampToValueAtTime(0.12, audio.currentTime + t0 + .02);
        g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + t0 + .18);
        o.connect(g); g.connect(audio.destination);
        o.start(audio.currentTime + t0); o.stop(audio.currentTime + t0 + .2);
      });
    } catch (e) {}
  }
  function tickTimer() {
    if (!timer) return;
    const el = $("#timer");
    const remMs = timer.end - Date.now();
    const rem = Math.max(0, Math.ceil(remMs / 1000));
    const elapsed = timer.total - remMs / 1000;
    $("#timer-num").textContent = Math.floor(rem / 60) + ":" + String(rem % 60).padStart(2, "0");
    $("#timer-ring").style.strokeDashoffset = String(RING * (1 - Math.max(0, remMs) / (timer.total * 1000)));
    if (remMs <= 0) {
      el.classList.add("go"); el.classList.remove("ready");
      $("#timer-label").textContent = "Next set";
      $("#timer-num").textContent = "Go";
      if (!timer.fired) { timer.fired = true; beep(); setTimeout(function () { if (timer && timer.fired && Date.now() - timer.end > 3500) stopTimer(); }, 4000); }
    } else if (timer.min < timer.total && elapsed >= timer.min) {
      el.classList.add("ready");
      $("#timer-label").textContent = "Ready when you are";
    } else {
      el.classList.remove("ready");
      $("#timer-label").textContent = "Rest · " + (timer.min < timer.total ? timer.min + "–" + timer.total + " sec" : timer.total + " sec");
    }
  }
  function stopTimer() {
    timer = null; clearInterval(timerIv);
    $("#timer").hidden = true;
    try { sessionStorage.removeItem("wt_timer"); } catch (e) {}
  }
  $("#timer-add").addEventListener("click", function () { if (!timer) return; if (timer.end < Date.now()) timer.end = Date.now(); timer.end += 15000; timer.total += 15; timer.fired = false; $("#timer").classList.remove("go"); try { sessionStorage.setItem("wt_timer", JSON.stringify(timer)); } catch (e) {} tickTimer(); });
  $("#timer-stop").addEventListener("click", stopTimer);
  try {
    const saved = JSON.parse(sessionStorage.getItem("wt_timer") || "null");
    if (saved && saved.end > Date.now() - 3000) { timer = saved; showTimer(); }
  } catch (e) {}

  /* ================= PROGRESS ================= */
  function sparkline(points, opts) {
    // points: [{x: week, y: value}]
    const W = opts.w, H = opts.h, pad = opts.pad || 4;
    if (!points.length) return "";
    const ys = points.map((p) => p.y);
    let lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
    if (hi - lo < 1e-6) { lo -= 1; hi += 1; }
    const x = (wk) => pad + (W - 2 * pad) * (opts.xs ? (wk - 1) / (TOTAL_WEEKS - 1) : (points.length === 1 ? .5 : points.findIndex((p) => p.x === wk) / (points.length - 1)));
    const y = (v) => H - pad - (H - 2 * pad) * (v - lo) / (hi - lo);
    const d = points.map((p, i) => (i ? "L" : "M") + x(p.x).toFixed(1) + "," + y(p.y).toFixed(1)).join("");
    let s = '<svg class="' + opts.cls + '" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" aria-hidden="true">';
    if (opts.base) s += '<line class="base" x1="' + pad + '" x2="' + (W - pad) + '" y1="' + (H - 1) + '" y2="' + (H - 1) + '"/>';
    s += '<path class="ln" d="' + d + '" vector-effect="non-scaling-stroke"/>';
    if (opts.dots) points.forEach((p) => { s += '<circle class="pt" cx="' + x(p.x).toFixed(1) + '" cy="' + y(p.y).toFixed(1) + '" r="2.5"/>'; });
    return s + "</svg>";
  }

  function renderProgress() {
    let h = "";
    // body weight
    const bw = [];
    Object.keys(body).forEach(function (k) { const v = num(body[k] && body[k].w); if (v != null) bw.push({ x: +k, y: conv(v, body[k].u || "kg", unit()) }); });
    bw.sort((a, b) => a.x - b.x);
    const bwk = state.bodyWeek, cur = body[bwk];
    h += '<div class="section-h"><h2>Body weight</h2><span>one entry a week</span></div><div class="card">';
    if (bw.length) {
      const last = bw[bw.length - 1], first = bw[0];
      const ch = last.y - first.y;
      h += '<div class="metric"><b>' + fmt(last.y) + '</b><span>' + unit() + " · Week " + last.x + "</span></div>";
      if (bw.length > 1) h += '<p class="small muted" style="margin:2px 0 0">' + (ch <= 0 ? "Down " : "Up ") + fmt(Math.abs(ch)) + " " + unit() + " since Week " + first.x + "</p>";
      h += sparkline(bw, { w: 320, h: 64, cls: "spark", xs: true, dots: true, base: true, pad: 6 });
    } else {
      h += '<p class="muted" style="margin:0 0 4px">Weigh in once a week — same day, same time, before breakfast — and the trend shows up here.</p>';
    }
    h += '<div class="field" style="margin-top:12px"><button type="button" class="chev" data-bw="-1" aria-label="Previous week"' + (bwk <= 1 ? " disabled" : "") + '><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>' +
      '<label for="bw-in" style="text-align:center">Week ' + bwk + '<br><span class="small muted">' + fmtDate(dateOf(bwk, 1)) + "</span></label>" +
      '<button type="button" class="chev" data-bw="1" aria-label="Next week"' + (bwk >= TOTAL_WEEKS ? " disabled" : "") + '><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>' +
      '<input id="bw-in" type="text" inputmode="decimal" autocomplete="off" placeholder="—" value="' + (cur && num(cur.w) != null ? esc(fmt(conv(num(cur.w), cur.u || "kg", unit()))) : "") + '"><span class="u">' + unit() + "</span></div></div>";

    // workouts logged
    let liftDays = 0, doneDays = 0;
    for (let w = 1; w <= TOTAL_WEEKS; w++) for (let d = 1; d <= 5; d++) {
      liftDays++;
      const p = dayProgress(w, d);
      if (p && p.done > 0) doneDays++;
    }
    h += '<div class="section-h"><h2>Lifts</h2><span>' + doneDays + " of " + liftDays + " sessions started</span></div>";

    // exercises
    const by = {};
    Object.keys(logs).forEach(function (k) {
      const p = parseKey(k);
      if (!LIBRARY[p.name] && !by[p.name]) { /* keep unknown names too, nothing is hidden */ }
      const t = topSet(logs[k]);
      if (!t) return;
      by[p.name] = by[p.name] || {};
      const cur = by[p.name][p.w];
      if (!cur || (t.w || 0) > (cur.w || 0) || ((t.w || 0) === (cur.w || 0) && (t.r || 0) > (cur.r || 0))) by[p.name][p.w] = { w: t.w, r: t.r, d: p.d };
    });
    const names = Object.keys(by).sort(function (a, b) {
      const la = Math.max.apply(null, Object.keys(by[a]).map(Number)), lb = Math.max.apply(null, Object.keys(by[b]).map(Number));
      return lb - la || disp(a).localeCompare(disp(b));
    });
    if (!names.length) {
      h += '<div class="card empty">Nothing logged yet. Type a weight and reps into any set on the Today tab — each exercise’s best set per week shows up here.</div>';
    } else {
      h += '<div class="list">';
      names.forEach(function (name) {
        const weeks = Object.keys(by[name]).map(Number).sort((a, b) => a - b);
        const lastW = weeks[weeks.length - 1], top = by[name][lastW];
        const pts = weeks.filter((w) => by[name][w].w != null).map((w) => ({ x: w, y: by[name][w].w }));
        const open = !!state.open[name];
        h += '<button type="button" class="prog-row" data-prog="' + esc(name) + '" aria-expanded="' + open + '"><span class="grow"><span class="t">' + esc(disp(name)) + "</span>" +
          '<span class="s">Best set Week ' + lastW + ": " + (top.w != null ? fmt(top.w) + " " + unit() : "body weight") + (top.r ? " × " + top.r : "") + "</span></span>" +
          (pts.length > 1 ? sparkline(pts, { w: 72, h: 28, cls: "mini", pad: 3 }) : "") + "</button>";
        if (open) {
          h += '<div class="prog-detail"><table>' + weeks.map(function (w) {
            const t = by[name][w];
            return "<tr><td>Week " + w + ' <span class="muted small">' + BLOCKS[(w - 1) % 4].name + "</span></td><td>" + (t.w != null ? fmt(t.w) + " " + unit() : "—") + (t.r ? " × " + t.r : "") + "</td></tr>";
          }).join("") + "</table></div>";
        }
      });
      h += "</div>";
    }
    $("#progress-body").innerHTML = h;
  }

  $("#progress-body").addEventListener("click", function (ev) {
    const b = ev.target.closest("[data-bw]");
    if (b) { state.bodyWeek = Math.min(TOTAL_WEEKS, Math.max(1, state.bodyWeek + +b.dataset.bw)); renderProgress(); return; }
    const r = ev.target.closest("[data-prog]");
    if (r) { const n = r.dataset.prog; state.open[n] = !state.open[n]; renderProgress(); }
  });
  $("#progress-body").addEventListener("change", function (ev) {
    if (ev.target.id !== "bw-in") return;
    const v = num(ev.target.value);
    if (v == null || v <= 0) delete body[state.bodyWeek]; else body[state.bodyWeek] = { w: v, u: unit() };
    write(KEYS.body, body);
    renderProgress();
  });

  /* ================= LIBRARY ================= */
  function renderLibrary() {
    let h = "";
    GROUP_ORDER.forEach(function (g) {
      const names = Object.keys(LIBRARY).filter((n) => LIBRARY[n].g === g);
      h += '<div class="lib-group"><h2>' + (g === "Abs" ? "Abs & obliques" : g) + ' <span class="muted small">' + names.length + "</span></h2>";
      if (g === "Glutes") h += '<p class="gap-note" style="margin:-2px 4px 10px">Venkat prescribes one direct glute exercise. Romanian deadlifts and walking lunges help as secondary glute work.</p>';
      h += '<div class="list">';
      names.forEach(function (n) {
        const ex = LIBRARY[n];
        h += '<button type="button" class="lib-row" data-open="' + esc(n) + '"><span class="ex-thumb">' + thumbHTML(n) + '</span><span class="grow"><span class="t">' + esc(disp(n)) + '</span><span class="s">' + esc((ex.m || []).map((m) => MUSCLE_NAMES[m]).join(", ")) + "</span></span></button>";
      });
      h += "</div></div>";
    });
    $("#library-body").innerHTML = h;
  }

  /* ================= SETTINGS ================= */
  function renderSettings() {
    const seg = (key, opts) => '<div class="seg" data-set="' + key + '">' + opts.map((o) => '<button type="button" data-v="' + o[0] + '" class="' + (settings[key] === o[0] ? "on" : "") + '">' + o[1] + "</button>").join("") + "</div>";
    const nLogs = Object.keys(logs).length;
    let h = "<h1>Settings</h1>";
    h += '<h2>Units & look</h2><div class="card"><div class="set-row"><span>Weights</span>' + seg("unit", [["kg", "kg"], ["lb", "lb"]]) + "</div>" +
      '<div class="set-row"><span>Appearance</span>' + seg("theme", [["system", "Auto"], ["light", "Light"], ["dark", "Dark"]]) + "</div>" +
      '<div class="set-row"><span>Muscle highlight</span>' + seg("mus", [["red", "Orange"], ["green", "Green"]]) + "</div></div>";
    h += '<h2>Your data</h2><div class="card"><div class="prose"><p>Everything is saved only in this browser on this phone — nothing is uploaded. <b>' + nLogs + " logged exercise" + (nLogs === 1 ? "" : "s") + "</b> on this device.</p><p>Clearing Safari’s website data erases it, so export a backup now and then (e.g. to Files or iCloud Drive).</p></div>" +
      '<div style="margin-top:14px"><button type="button" class="btn primary" id="export-btn">Export backup</button><button type="button" class="btn" id="import-btn">Import backup</button></div></div>';
    h += '<h2>About the plan</h2><div class="card prose">' +
      "<p><b>26 weeks</b>, Monday Dec 14, 2026 to Sunday Jun 13, 2027. Every exercise comes from Venkat Madamala’s own library (22 weekly plans, Jul 11 – Dec 3, 2026).</p>" +
      "<p><b>Two rotations alternate weekly.</b> Odd weeks: Legs + Shoulders, Chest + Triceps, Back + Biceps, Legs + Shoulders, Chest + Triceps, cardio, rest. Even weeks: Chest + Triceps, Back + Biceps, Legs + Shoulders, Chest + Triceps, Back + Biceps, cardio, rest.</p>" +
      "<p><b>Blocks repeat every 4 weeks:</b> two Lean weeks (3 × 10–12 at 60–65% of your max, 30–45 sec rest, drop sets), one High-rep week (3 × 15–20 at 50–55%, 30 sec rest), one Heavy week (3 × 6–8 at 80–85%, 60–90 sec rest).</p>" +
      "<p><b>Exercise lists change every 4 weeks.</b> Each pairing has three lists; the list for a session is (block number + session number) mod 3.</p>" +
      "<p><b>Honest gap — glutes:</b> Venkat prescribes exactly one direct glute exercise, the dumbbell glute bridge. Romanian deadlifts and lunges help as secondary work. Nothing was added to fill the gap.</p></div>";
    $("#settings-body").innerHTML = h;
  }
  function applyTheme() {
    const t = settings.theme;
    if (t === "light" || t === "dark") document.documentElement.setAttribute("data-theme", t);
    else document.documentElement.removeAttribute("data-theme");
    document.documentElement.setAttribute("data-mus", settings.mus);
    $$('meta[name="theme-color"]').forEach(function (m) {
      const isDarkMeta = /dark/.test(m.getAttribute("media") || "");
      m.setAttribute("content", t === "light" ? "#F5F5F7" : t === "dark" ? "#000000" : (isDarkMeta ? "#000000" : "#F5F5F7"));
    });
  }
  $("#settings-body").addEventListener("click", function (ev) {
    const b = ev.target.closest(".seg[data-set] button");
    if (b) {
      const key = b.parentNode.dataset.set;
      settings[key] = b.dataset.v;
      saveSettings();
      if (key === "theme" || key === "mus") applyTheme();
      renderSettings();
      rerender();
      return;
    }
    if (ev.target.closest("#export-btn")) exportData();
    if (ev.target.closest("#import-btn")) $("#import-file").click();
  });

  function exportData() {
    const payload = { format: "workout-tracker-backup", version: 2, exportedAt: new Date().toISOString(), data: {} };
    Object.keys(KEYS).forEach(function (k) { payload.data[KEYS[k]] = read(KEYS[k], {}); });
    const blob = new Blob([JSON.stringify(payload, null, 1)], { type: "application/json" });
    const a = document.createElement("a");
    const d = new Date();
    a.href = URL.createObjectURL(blob);
    a.download = "workout-backup-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    toast("Backup downloaded");
  }
  $("#import-file").addEventListener("change", function (ev) {
    const f = ev.target.files && ev.target.files[0];
    ev.target.value = "";
    if (!f) return;
    const r = new FileReader();
    r.onload = function () {
      let data;
      try { data = JSON.parse(r.result); } catch (e) { toast("That file isn’t a backup I can read."); return; }
      let parts;
      if (data && data.format === "workout-tracker-backup" && data.data) parts = data.data;
      else if (data && typeof data === "object" && Object.keys(data).every((k) => /^\d+\|\d+\|/.test(k))) parts = { wt_logs_v1: data }; // bare log export
      else { toast("That file isn’t a workout backup."); return; }
      const incoming = parts[KEYS.logs] || {};
      const n = Object.keys(incoming).length;
      if (!confirm("Import " + n + " logged exercise" + (n === 1 ? "" : "s") + "? Anything on this phone for the same day and exercise is replaced by the file’s version. Everything else is kept.")) return;
      Object.assign(logs, incoming); saveLogs();
      if (parts[KEYS.max]) { Object.assign(maxes, parts[KEYS.max]); write(KEYS.max, maxes); }
      if (parts[KEYS.body]) { Object.assign(body, parts[KEYS.body]); write(KEYS.body, body); }
      if (parts[KEYS.checks]) { Object.assign(checks, parts[KEYS.checks]); write(KEYS.checks, checks); }
      renderSettings(); rerender();
      toast("Imported " + n + " entries");
    };
    r.readAsText(f);
  });

  /* ================= WIRING ================= */
  function rerender() {
    if (state.view === "workout") renderWorkout();
    else if (state.view === "progress") renderProgress();
    else renderLibrary();
  }
  function setView(v) {
    state.view = v;
    ["workout", "progress", "library"].forEach((n) => { $("#view-" + n).hidden = n !== v; });
    $$(".tab").forEach((t) => { const on = t.dataset.view === v; t.classList.toggle("active", on); t.setAttribute("aria-current", on ? "page" : "false"); });
    rerender();
    window.scrollTo(0, 0);
  }
  $$(".tab").forEach((t) => t.addEventListener("click", () => setView(t.dataset.view)));

  $("#week-prev").addEventListener("click", () => { if (state.w > 1) { state.w--; renderWorkout(); } });
  $("#week-next").addEventListener("click", () => { if (state.w < TOTAL_WEEKS) { state.w++; renderWorkout(); } });
  $("#week-label").addEventListener("click", () => { state.weekGrid = !state.weekGrid; renderWorkout(); });
  $("#week-grid").addEventListener("click", function (ev) {
    const b = ev.target.closest("[data-week]");
    if (b) { state.w = +b.dataset.week; state.weekGrid = false; renderWorkout(); }
  });
  $("#days").addEventListener("click", function (ev) {
    const b = ev.target.closest("[data-day]");
    if (b) { state.d = +b.dataset.day; renderWorkout(); }
  });
  $("#btn-today").addEventListener("click", () => { state.w = today.w; state.d = today.d; state.weekGrid = false; renderWorkout(); window.scrollTo({ top: 0, behavior: "smooth" }); });
  $("#btn-settings").addEventListener("click", () => { renderSettings(); openSheet("#settings"); });

  document.addEventListener("click", function (ev) {
    const o = ev.target.closest("[data-open]");
    if (o && !ev.target.closest("#sheet")) { openExercise(o.dataset.open); }
  });

  $("#day-body").addEventListener("click", function (ev) {
    const c = ev.target.closest("[data-check]");
    if (c) {
      toggleCheck(state.w, state.d, c.dataset.check);
      if (c.classList.contains("btn")) { renderWorkout(); return; }
      const on = isChecked(state.w, state.d, c.dataset.check);
      c.classList.toggle("on", on); c.setAttribute("aria-pressed", on);
      refreshProgressBits();
      return;
    }
    if (ev.target.closest("[data-rest]")) { startTimer(); return; }
    const j = ev.target.closest("[data-jump]");
    if (j) { const t = $("#" + j.dataset.jump); if (t) t.scrollIntoView({ behavior: "smooth", block: "start" }); }
  });
  $("#day-body").addEventListener("input", function (ev) {
    const inp = ev.target;
    if (!inp.matches(".set input")) return;
    const card = inp.closest(".ex"), row = inp.closest(".set");
    const name = card.dataset.name, i = +row.dataset.i;
    inp.value = inp.value.replace(/[^0-9.,]/g, "");
    updateSet(state.w, state.d, name, i, inp.dataset.f, inp.value);
    const e = logs[logKey(state.w, state.d, name)];
    row.classList.toggle("done", setDone(setsOf(e)[i]));
    const ck = $(".ex-thumb .check", card);
    if (ck) ck.classList.toggle("on", exDone(state.w, state.d, name));
    refreshProgressBits();
  });
  // enter on reps jumps to the next set's weight
  $("#day-body").addEventListener("keydown", function (ev) {
    if (ev.key !== "Enter" || !ev.target.matches(".set input")) return;
    ev.preventDefault();
    const inputs = $$(".set input", $("#day-body"));
    const i = inputs.indexOf(ev.target);
    if (inputs[i + 1]) inputs[i + 1].focus(); else ev.target.blur();
  });

  let toastT = 0;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg; t.hidden = false;
    t.style.animation = "none"; void t.offsetWidth; t.style.animation = "";
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }

  // refresh "today" if the app stays open past midnight
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState !== "visible") return;
    const t = todayPos();
    if (t.w !== today.w || t.d !== today.d) location.reload();
  });

  applyTheme();
  setView("workout");
  if (!storageOK) toast("This browser is blocking storage (private mode?) — logs won’t be saved.");

  if ("serviceWorker" in navigator && location.protocol === "https:") {
    window.addEventListener("load", function () { navigator.serviceWorker.register("sw.js").catch(function () {}); });
  }

  // small hook for automated checks
  window.WT = { weekInfo: weekInfo, todayPos: todayPos, state: state, logs: logs, setView: setView, render: rerender, openExercise: openExercise };
})();
