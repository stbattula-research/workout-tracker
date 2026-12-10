"use strict";
/* Workout Tracker app — static, localStorage only. */

const STORE_KEY = "wt_logs_v1";
const JOINTS = ["hip","knee","ankle","shoulder","elbow","wrist","neck","head"];

/* ---------- plan computation ---------- */
function weekInfo(week) {
  const rotationKey = week % 2 === 1 ? "A" : "B";
  const block = BLOCKS[(week - 1) % 4];
  const mesocycle = Math.floor((week - 1) / 4);
  const days = ROTATIONS[rotationKey].map(function (entry) {
    if (entry === "cardio" || entry === "rest") return { type: entry };
    const variantIdx = (mesocycle + entry.session) % 3;
    return { type: "lift", pair: entry.pair, session: entry.session,
             variant: DAY_VARIANTS[entry.pair][variantIdx] };
  });
  return { week: week, rotationKey: rotationKey, block: block, mesocycle: mesocycle, days: days };
}
function weekDates(week) {
  const start = new Date(START_DATE + "T12:00:00");
  start.setDate(start.getDate() + (week - 1) * 7);
  const end = new Date(start); end.setDate(end.getDate() + 6);
  const fmt = function (d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); };
  return fmt(start) + " – " + fmt(end);
}
function defaultWeek() {
  const start = new Date(START_DATE + "T12:00:00");
  const now = new Date();
  const diff = Math.floor((now - start) / (7 * 24 * 3600 * 1000)) + 1;
  return Math.min(TOTAL_WEEKS, Math.max(1, diff));
}
function defaultDay() {
  return ((new Date().getDay() + 6) % 7) + 1; /* Mon=1 .. Sun=7 */
}

/* ---------- logging store ---------- */
function loadStore() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; }
  catch (e) { return {}; }
}
function saveStore(s) {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* storage unavailable (e.g. private mode) — logging just won't persist */ }
}
function logKey(week, day, name) { return week + "|" + day + "|" + name; }
function topSet(entry) {
  let best = null;
  (entry.sets || []).forEach(function (s) {
    const w = parseFloat(s.w);
    if (!isNaN(w) && (best === null || w > best.w)) best = { w: w, r: s.r || "" };
  });
  return best;
}
function lastTimeFor(name, beforeWeek) {
  const store = loadStore();
  let best = null;
  Object.keys(store).forEach(function (k) {
    const parts = k.split("|");
    const wk = parseInt(parts[0], 10);
    if (parts.slice(2).join("|") !== name) return;
    if (wk >= beforeWeek) return;
    const t = topSet(store[k]);
    if (t && (best === null || wk > best.week)) best = { week: wk, w: t.w, r: t.r };
  });
  return best;
}

/* ---------- mannequin ---------- */
function lerp(a, b, t) { return a + (b - a) * t; }
function poseAt(pat, t) {
  const pose = {};
  JOINTS.concat(["knee2","ankle2","weight"]).forEach(function (j) {
    const A = pat.a[j], B = pat.b[j] || pat.a[j];
    if (A) pose[j] = [lerp(A[0], B[0], t), lerp(A[1], B[1], t)];
  });
  return pose;
}
function mannequinSVG(patternName, kind, anchor) {
  return '<svg class="mq" data-pattern="' + patternName + '" data-kind="' + (kind || "") +
    '" data-anchor="' + (anchor ? anchor.join(",") : "") + '" viewBox="0 0 200 160" aria-hidden="true">' +
    '<g class="mq-equip"></g>' +
    '<line class="mq-ground" x1="8" y1="141" x2="192" y2="141"/>' +
    '<g class="mq-far"><line class="l-thigh"/><line class="l-shin"/><line class="l-uarm"/><line class="l-farm"/></g>' +
    '<line class="mq-cable"/>' +
    '<g class="mq-body"><line class="l-torso"/><line class="l-thigh"/><line class="l-shin"/><line class="l-uarm"/><line class="l-farm"/><circle class="mq-head" r="9"/></g>' +
    '<g class="mq-weight"></g>' +
    "</svg>";
}
function weightMarkup(kind, x, y) {
  if (kind === "bar") {
    return '<circle cx="' + x + '" cy="' + y + '" r="11" class="w-plate"/><circle cx="' + x + '" cy="' + y + '" r="3.5" class="w-hub"/>';
  }
  if (kind === "barWide") {
    return '<line x1="' + (x - 32) + '" y1="' + y + '" x2="' + (x + 32) + '" y2="' + y + '" class="w-bar"/>' +
           '<circle cx="' + (x - 32) + '" cy="' + y + '" r="8" class="w-plate"/><circle cx="' + (x + 32) + '" cy="' + y + '" r="8" class="w-plate"/>';
  }
  if (kind === "db") {
    return '<g transform="translate(' + x + "," + y + ') rotate(35)"><rect x="-3" y="-4" width="6" height="8" class="w-hub"/><rect x="-11" y="-6" width="6" height="12" rx="2" class="w-plate"/><rect x="5" y="-6" width="6" height="12" rx="2" class="w-plate"/></g>';
  }
  return "";
}
function initMannequins() {
  document.querySelectorAll("svg.mq").forEach(function (svg) {
    const pat = PATTERNS[svg.getAttribute("data-pattern")];
    if (!pat) return;
    svg.querySelector(".mq-equip").innerHTML = pat.equip || "";
    const ground = svg.querySelector(".mq-ground");
    if (pat.a.ankle && pat.a.ankle[1] > 142) ground.style.display = "none";
    svg._pat = pat;
    svg._phase = Math.random() * Math.PI * 2;
    svg._refs = {
      far: svg.querySelectorAll(".mq-far line"),
      torso: svg.querySelector(".mq-body .l-torso"),
      thigh: svg.querySelector(".mq-body .l-thigh"),
      shin: svg.querySelector(".mq-body .l-shin"),
      uarm: svg.querySelector(".mq-body .l-uarm"),
      farm: svg.querySelector(".mq-body .l-farm"),
      head: svg.querySelector(".mq-head"),
      cable: svg.querySelector(".mq-cable"),
      weight: svg.querySelector(".mq-weight")
    };
  });
}
function setLine(el, p, q) {
  el.setAttribute("x1", p[0]); el.setAttribute("y1", p[1]);
  el.setAttribute("x2", q[0]); el.setAttribute("y2", q[1]);
}
function animateMannequins(now) {
  document.querySelectorAll("svg.mq").forEach(function (svg) {
    const pat = svg._pat; if (!pat) return;
    const speed = pat.kind === "none" && (svg.getAttribute("data-pattern") === "plank" || svg.getAttribute("data-pattern") === "sidePlank") ? 5200 : 2500;
    const raw = (Math.sin(now / speed * Math.PI * 2 + svg._phase) + 1) / 2;
    const t = raw * raw * (3 - 2 * raw); /* smoothstep */
    const p = poseAt(pat, t);
    const r = svg._refs;
    const off = [4, 3];
    const knee2 = p.knee2 || [p.knee[0] + off[0], p.knee[1] + off[1]];
    const ankle2 = p.ankle2 || [p.ankle[0] + off[0], p.ankle[1] + off[1]];
    const hip2 = [p.hip[0] + off[0], p.hip[1] + off[1]];
    const sho2 = [p.shoulder[0] + off[0], p.shoulder[1] + off[1]];
    const elb2 = [p.elbow[0] + off[0], p.elbow[1] + off[1]];
    const wri2 = [p.wrist[0] + off[0], p.wrist[1] + off[1]];
    setLine(r.far[0], hip2, knee2); setLine(r.far[1], knee2, ankle2);
    setLine(r.far[2], sho2, elb2);  setLine(r.far[3], elb2, wri2);
    setLine(r.torso, p.hip, p.neck);
    setLine(r.thigh, p.hip, p.knee); setLine(r.shin, p.knee, p.ankle);
    setLine(r.uarm, p.shoulder, p.elbow); setLine(r.farm, p.elbow, p.wrist);
    r.head.setAttribute("cx", p.head[0]); r.head.setAttribute("cy", p.head[1]);
    const wpos = p.weight || p.wrist;
    const kind = svg.getAttribute("data-kind") || pat.kind;
    const anchorAttr = svg.getAttribute("data-anchor");
    const anchor = anchorAttr ? anchorAttr.split(",").map(Number) : pat.anchor;
    if (kind === "cable" && anchor) {
      r.cable.style.display = "";
      setLine(r.cable, anchor, p.wrist);
      r.weight.innerHTML = '<circle cx="' + p.wrist[0] + '" cy="' + p.wrist[1] + '" r="4" class="w-hub"/>';
    } else if (kind !== "none" && kind !== "cable") {
      r.cable.style.display = "none";
      r.weight.innerHTML = weightMarkup(kind, wpos[0], wpos[1]);
    } else {
      r.cable.style.display = "none";
      r.weight.innerHTML = "";
    }
  });
  requestAnimationFrame(animateMannequins);
}
/* ---------- body diagram (front + back, target highlighted) ---------- */
const ZONES = {
  front: {
    "Shoulders": '<ellipse cx="35" cy="56" rx="10" ry="7"/><ellipse cx="85" cy="56" rx="10" ry="7"/>',
    "Chest": '<ellipse cx="48" cy="68" rx="11" ry="8"/><ellipse cx="72" cy="68" rx="11" ry="8"/>',
    "Biceps": '<ellipse cx="26" cy="82" rx="6" ry="12"/><ellipse cx="94" cy="82" rx="6" ry="12"/>',
    "Forearms": '<ellipse cx="23" cy="110" rx="5" ry="12"/><ellipse cx="97" cy="110" rx="5" ry="12"/>',
    "Abs / core": '<rect x="49" y="82" width="22" height="36" rx="5"/>',
    "Quads": '<ellipse cx="48" cy="140" rx="9" ry="16"/><ellipse cx="72" cy="140" rx="9" ry="16"/>'
  },
  back: {
    "Shoulders": '<ellipse cx="35" cy="56" rx="10" ry="7"/><ellipse cx="85" cy="56" rx="10" ry="7"/>',
    "Back": '<path d="M42 44 L78 44 L72 92 L48 92 Z"/>',
    "Triceps": '<ellipse cx="26" cy="82" rx="6" ry="12"/><ellipse cx="94" cy="82" rx="6" ry="12"/>',
    "Forearms": '<ellipse cx="23" cy="110" rx="5" ry="12"/><ellipse cx="97" cy="110" rx="5" ry="12"/>',
    "Glutes": '<ellipse cx="48" cy="112" rx="10" ry="8"/><ellipse cx="72" cy="112" rx="10" ry="8"/>',
    "Hamstrings": '<ellipse cx="48" cy="138" rx="8" ry="14"/><ellipse cx="72" cy="138" rx="8" ry="14"/>',
    "Calves": '<ellipse cx="48" cy="170" rx="6" ry="10"/><ellipse cx="72" cy="170" rx="6" ry="10"/>'
  }
};
function bodyDiagram(muscle) {
  function figure(view) {
    const zone = ZONES[view][muscle] || "";
    return '<svg viewBox="0 0 120 200" class="body-fig">' +
      '<circle cx="60" cy="20" r="11" class="bf-body"/>' +
      '<rect x="40" y="36" width="40" height="58" rx="10" class="bf-body"/>' +
      '<rect x="16" y="44" width="13" height="66" rx="6" class="bf-body"/>' +
      '<rect x="91" y="44" width="13" height="66" rx="6" class="bf-body"/>' +
      '<rect x="41" y="96" width="16" height="62" rx="6" class="bf-body"/>' +
      '<rect x="63" y="96" width="16" height="62" rx="6" class="bf-body"/>' +
      '<g class="bf-zone">' + zone + "</g>" +
      '<text x="60" y="196" text-anchor="middle" class="bf-cap">' + view + "</text></svg>";
  }
  return figure("front") + figure("back");
}

/* ---------- rendering ---------- */
let curWeek = defaultWeek();
let curDay = defaultDay();

function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;"); }

function formPanelHTML(name) {
  const ex = EXERCISES[name];
  if (!ex) return "";
  const kind = ex.wk || PATTERNS[ex.p].kind;
  const anchor = ex.anchor || PATTERNS[ex.p].anchor;
  return '<div class="form-visuals">' +
      '<div class="mannequin-box">' + mannequinSVG(ex.p, kind, anchor) + "</div>" +
      '<div class="body-diagram-box">' + bodyDiagram(ex.m) + '<div class="cap">Target: ' + esc(ex.m) + "</div></div>" +
    "</div>" +
    '<div class="form-text">' +
      "<h4>Setup</h4><p>" + esc(ex.setup) + "</p>" +
      "<h4>How to do it</h4><ul>" + ex.steps.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
      '<div class="key-numbers"><strong>Key numbers:</strong> ' + esc(ex.key) + "</div>" +
      "<h4>Common mistakes</h4><ul>" + ex.mistakes.map(function (s) { return "<li>" + esc(s) + "</li>"; }).join("") + "</ul>" +
    "</div>";
}

function exerciseCardHTML(name, opts) {
  const ex = EXERCISES[name];
  const info = weekInfo(curWeek);
  const block = info.block;
  const last = opts.loggable ? lastTimeFor(name, curWeek) : null;
  let html = '<article class="exercise-card" data-name="' + esc(name) + '">' +
    '<div class="exercise-head"><h3 class="exercise-name">' + esc(name) + '</h3>' +
    '<span class="muscle-tag">' + esc(ex.m) + "</span></div>" +
    '<p class="prescription">' + block.scheme + " · " + block.pct + " · rest " + block.rest +
    (opts.drop && block.drop ? ' <span class="drop">DROP SET on last set</span>' : "") + "</p>";
  if (last) {
    html += '<p class="last-time">Last time (Week ' + last.week + "): <strong>" + last.w +
            " lb</strong>" + (last.r ? " × " + esc(String(last.r)) + " reps" : "") + "</p>";
  }
  html += '<button type="button" class="form-toggle">Form &amp; target</button>';
  if (opts.loggable) html += '<button type="button" class="log-toggle">Log weight</button>';
  html += '<div class="form-panel" hidden>' + formPanelHTML(name) + "</div>";
  if (opts.loggable) {
    const store = loadStore();
    const entry = store[logKey(curWeek, curDay, name)] || { sets: [{},{},{}] };
    html += '<div class="log-panel" hidden>';
    for (let i = 0; i < 3; i++) {
      const s = entry.sets[i] || {};
      html += '<div class="set-row"><span class="set-label">Set ' + (i + 1) + '</span>' +
        '<input type="number" inputmode="decimal" min="0" step="2.5" placeholder="Weight" data-set="' + i + '" data-field="w" value="' + (s.w != null ? esc(String(s.w)) : "") + '"><span class="unit">lb</span>' +
        '<input type="number" inputmode="numeric" min="0" step="1" placeholder="Reps" data-set="' + i + '" data-field="r" value="' + (s.r != null ? esc(String(s.r)) : "") + '"><span class="unit">reps</span></div>';
    }
    html += '<p class="saved-note"></p></div>';
  }
  html += "</article>";
  return html;
}

function renderDay() {
  const info = weekInfo(curWeek);
  const day = info.days[curDay - 1];
  const wrap = document.getElementById("day-content");
  document.querySelectorAll(".day-tab").forEach(function (tab, i) {
    tab.classList.toggle("active", i === curDay - 1);
  });
  if (day.type === "rest") {
    wrap.innerHTML = '<div class="simple-card"><h3>Day 7 — Rest</h3><p>Sleep, eat, recover. Growth happens between workouts, not during them.</p></div>';
    return;
  }
  if (day.type === "cardio") {
    wrap.innerHTML = '<div class="simple-card"><h3>Day 6 — Steady-state cardio</h3><p>Target: <strong>' +
      info.block.day6 + '</strong> on one machine, at a steady pace you can hold the whole time.</p>' +
      "<p class='muted'>This is Venkat's Day 6 in every version of his plan.</p></div>";
    return;
  }
  const v = day.variant;
  let html = '<div class="session-flow"><h3>Session order (Venkat\'s template)</h3><ol>' +
    "<li>Dynamic stretches — 10 seconds each</li>" +
    "<li>Cardio — " + info.block.cardio + " calories</li>" +
    "<li>Lifts — " + info.block.scheme + ", " + info.block.pct + ", rest " + info.block.rest + "</li>" +
    "<li>Cardio — " + info.block.cardio + " calories</li>" +
    "<li>Abs — 2 exercises × 3 sets × 20 reps</li>" +
    "<li>Obliques — 2 exercises × 3 sets × 20 reps</li>" +
    "<li>Static stretches</li></ol></div>";
  v.exercises.forEach(function (e) {
    html += exerciseCardHTML(e.n, { loggable: true, drop: !!e.drop });
  });
  html += '<div class="finisher-card"><h3>Finishers — every session</h3>' +
    "<p><strong>Abs (3 × 20 each):</strong> " + v.abs.join(" · ") + "</p>" +
    "<p><strong>Obliques (3 × 20 each):</strong> " + v.obliques.join(" · ") + "</p>" +
    "<p class='muted'>Tap a finisher below for its form.</p></div>";
  v.abs.concat(v.obliques).forEach(function (n) {
    html += exerciseCardHTML(n, { loggable: false, drop: false });
  });
  wrap.innerHTML = html;
  wireCards();
  initMannequins();
}

function wireCards() {
  document.querySelectorAll(".exercise-card").forEach(function (card) {
    const formBtn = card.querySelector(".form-toggle");
    const formPanel = card.querySelector(".form-panel");
    formBtn.addEventListener("click", function () {
      formPanel.hidden = !formPanel.hidden;
      formBtn.textContent = formPanel.hidden ? "Form & target" : "Hide form";
    });
    const logBtn = card.querySelector(".log-toggle");
    if (logBtn) {
      const logPanel = card.querySelector(".log-panel");
      logBtn.addEventListener("click", function () {
        logPanel.hidden = !logPanel.hidden;
        logBtn.textContent = logPanel.hidden ? "Log weight" : "Hide log";
      });
      card.querySelectorAll(".log-panel input").forEach(function (input) {
        input.addEventListener("input", function () {
          const name = card.getAttribute("data-name");
          const store = loadStore();
          const key = logKey(curWeek, curDay, name);
          const entry = store[key] || { sets: [{},{},{}] };
          const idx = parseInt(input.getAttribute("data-set"), 10);
          entry.sets[idx] = entry.sets[idx] || {};
          entry.sets[idx][input.getAttribute("data-field")] = input.value;
          entry.ts = new Date().toISOString();
          store[key] = entry;
          saveStore(store);
          const note = card.querySelector(".saved-note");
          note.textContent = "Saved on this device ✓";
          renderWeekPicker();
        });
      });
    }
  });
}

function renderWeekPicker() {
  const info = weekInfo(curWeek);
  document.getElementById("week-title").textContent = "Week " + curWeek + " of " + TOTAL_WEEKS;
  document.getElementById("week-dates").textContent = weekDates(curWeek);
  const store = loadStore();
  const picker = document.getElementById("week-picker");
  let html = "";
  for (let w = 1; w <= TOTAL_WEEKS; w++) {
    const hasLog = Object.keys(store).some(function (k) { return k.indexOf(w + "|") === 0; });
    html += '<button type="button" class="week-chip' + (w === curWeek ? " active" : "") + (hasLog ? " done" : "") + '" data-week="' + w + '">' + w + "</button>";
  }
  picker.innerHTML = html;
  picker.querySelectorAll(".week-chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      curWeek = parseInt(chip.getAttribute("data-week"), 10);
      renderAll();
      const active = picker.querySelector(".week-chip.active");
      if (active && active.scrollIntoView) active.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
    });
  });
  document.getElementById("week-summary").innerHTML =
    "<span class='tag'>Rotation " + info.rotationKey + "</span> — " +
    (info.rotationKey === "A" ? "starts with Legs + Shoulders" : "starts with Chest + Triceps") +
    " · <span class='tag'>" + info.block.name + "</span> — " + info.block.scheme + " at " + info.block.pct +
    " · Mesocycle " + (info.mesocycle + 1);
}

function renderDayTabs() {
  const info = weekInfo(curWeek);
  const tabs = document.getElementById("day-tabs");
  let html = "";
  info.days.forEach(function (d, i) {
    let label = "Rest", sub = "";
    if (d.type === "cardio") { label = "Cardio"; sub = info.block.day6; }
    else if (d.type === "lift") { label = PAIR_NAMES[d.pair].split(" + ").map(function (s) { return s.trim()[0]; }).join("+"); sub = d.variant.label; }
    html += '<button type="button" class="day-tab" data-day="' + (i + 1) + '">Day ' + (i + 1) + "<small>" + esc(sub || label) + "</small></button>";
  });
  tabs.innerHTML = html;
  tabs.querySelectorAll(".day-tab").forEach(function (tab) {
    tab.addEventListener("click", function () {
      curDay = parseInt(tab.getAttribute("data-day"), 10);
      renderDay();
    });
  });
}

function renderProgress() {
  const store = loadStore();
  const byExercise = {};
  Object.keys(store).forEach(function (k) {
    const parts = k.split("|");
    const name = parts.slice(2).join("|");
    const t = topSet(store[k]);
    if (!t) return;
    byExercise[name] = byExercise[name] || [];
    byExercise[name].push({ week: parseInt(parts[0], 10), day: parseInt(parts[1], 10), w: t.w, r: t.r });
  });
  const names = Object.keys(byExercise).sort();
  const wrap = document.getElementById("progress-content");
  if (!names.length) {
    wrap.innerHTML = "<p>No weights logged yet. Open a workout day, tap <strong>Log weight</strong> on an exercise, and enter what you lifted — it will show up here week by week.</p>";
    return;
  }
  let html = "";
  names.forEach(function (name) {
    const rows = byExercise[name].sort(function (a, b) { return a.week - b.week || a.day - b.day; });
    html += '<h3 class="progress-exercise">' + esc(name) + '</h3><table class="progress-table"><tr><th>Week</th><th>Day</th><th>Top set</th></tr>';
    rows.forEach(function (r) {
      html += "<tr><td>Week " + r.week + "</td><td>Day " + r.day + "</td><td><strong>" + r.w + " lb</strong>" + (r.r ? " × " + esc(String(r.r)) : "") + "</td></tr>";
    });
    html += "</table>";
  });
  wrap.innerHTML = html;
}

function renderAll() {
  renderWeekPicker();
  renderDayTabs();
  renderDay();
}

/* ---------- view tabs ---------- */
document.getElementById("tab-plan").addEventListener("click", function () {
  document.getElementById("plan-view").hidden = false;
  document.getElementById("progress-view").hidden = true;
  this.classList.add("active");
  document.getElementById("tab-progress").classList.remove("active");
});
document.getElementById("tab-progress").addEventListener("click", function () {
  document.getElementById("plan-view").hidden = true;
  document.getElementById("progress-view").hidden = false;
  this.classList.add("active");
  document.getElementById("tab-plan").classList.remove("active");
  renderProgress();
});

renderAll();
requestAnimationFrame(animateMannequins);
