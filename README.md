# Workout Tracker — 26-Week Lean Muscle Plan

A phone-first web app for the gym: today's session in order, a form guide for every exercise with an animated figure on the actual machine, target weights worked out from your max, and set-by-set logging that stays on your phone.

**Live:** https://stbattula-research.github.io/workout-tracker/ — add it to your iPhone home screen (Share → Add to Home Screen). After the first visit it also works offline.

## Where the plan comes from

Every exercise comes from **Venkat Madamala's own library** — the 76 exercises in the weekly plans he shared. Nothing was added from outside his plans, and his split, rotations and rep blocks are used as he wrote them.

## How the 26 weeks are structured

- **Week 1 starts Monday, Dec 14, 2026. Week 26 ends Sunday, Jun 13, 2027.** The app opens on today's week and day; you can browse any of weeks 1–26 and days 1–7.
- **Rotations alternate every week** (Venkat's pattern):
  - **Rotation A** (odd weeks): Legs + Shoulders, Chest + Triceps, Back + Biceps, Legs + Shoulders, Chest + Triceps, cardio, rest.
  - **Rotation B** (even weeks): Chest + Triceps, Back + Biceps, Legs + Shoulders, Chest + Triceps, Back + Biceps, cardio, rest.
- **Rep blocks repeat every 4 weeks (one mesocycle):**
  - Weeks 1–2 — **Lean:** 3 × 10–12 at 60–65% of your max, rest 30–45 sec, drop set on the final set of each muscle's 3rd exercise. Day 6 cardio 300–350 cal.
  - Week 3 — **High-rep:** 3 × 15–20 at 50–55%, rest 30 sec, no drop sets. Day 6 cardio 250 cal.
  - Week 4 — **Heavy:** 3 × 6–8 at 80–85%, rest 60–90 sec, no drop sets. Day 6 cardio 300 cal.
- **Exercise lists change every mesocycle.** Each pairing has three lists (A/B/C). The list for a session is (mesocycle + session-of-the-week) mod 3, so the lifts change every 4 weeks.
- **Every lifting day follows the same template,** shown at the top of the day: dynamic stretches (10 sec each) → 100 cal cardio → lifts → 100 cal cardio → abs 2 × 3 × 20 → obliques 2 × 3 × 20 → static stretches.

## Using the app

- **Today** — the day's checklist (stretches, cardio, abs, obliques) and a card per lift with sets × reps, % of max, rest, and — if you've entered your max — the weight to use, rounded to 2.5 kg / 5 lb.
- **Logging** — weight and reps for each set, saved as you type. In Lean weeks, exercises that get a drop set have a 4th "Drop" row. Each card shows what you did last time. Tapping the timer on a set starts the rest timer for that week's rest (it vibrates/beeps when you're ready).
- **Form guide** — tap an exercise for an animated figure doing the lift on its machine or with its weights (Side, Front or Back view where it helps), drawn as a grey anatomy figure with muscle fibres, the target muscles in orange and helpers in a lighter orange, a small front/back body map, setup with exact numbers, steps, the key point, common mistakes, and that week's prescription.
- **Your max** — optional, per exercise. "Use" fills in an estimate from your best logged set (Epley formula), and it's labelled as an estimate. Logging never needs a max.
- **Progress** — top set per week for every exercise you've logged, plus a weekly body-weight entry with its trend.
- **Settings** (gear icon) — kg/lb, Auto/Light/Dark appearance, muscle highlight colour (orange, or green to match the app accent), and backup export/import.

## Your data

Everything stays in the browser on your phone (`localStorage`); nothing is uploaded.

- Logs are in **`wt_logs_v1`** — the same key the first version of the app used, so all old logs still show up. Old entries had no unit and are read as lb; new entries record their unit.
- Other keys: `wt_settings_v1` (units, appearance, highlight colour), `wt_max_v1` (your maxes), `wt_body_v1` (weekly body weight), `wt_checks_v1` (checklist ticks).
- Nothing is ever wiped. If stored data can't be read, it is set aside under a `_unreadable_` key instead of being deleted.
- **Back up now and then:** Settings → Export backup saves a JSON file. Import merges a backup back in. Clearing Safari's website data, or using another browser or phone, starts empty unless you import.

## One honest gap: glutes

Venkat's library has exactly **one** direct glute exercise — the dumbbell glute bridge. The plan uses it and lets his lunges and Romanian deadlifts work glutes as a secondary muscle, rather than adding glute exercises he never prescribed. The app says this on glute-related form guides and in the Form tab.

## Assumptions to check with Venkat

- Farmer's carry: the "reps" box is for steps (or seconds).
- Forearm plank and side plank: the "reps" box is for seconds held.

## Files

No build step — plain HTML, CSS and JavaScript, served by GitHub Pages from the root of `main`.

- `index.html` — page shell
- `styles.css` — light/dark styles
- `data.js` — the plan: dates, rotations, blocks, A/B/C lists and Venkat's 76 exercises with form notes
- `figure.js` — the animated anatomical figures, machines and muscle maps
- `app.js` — rendering, logging, timer, progress, settings
- `img/ex/` — AI-generated anatomy images (Higgsfield) for the exercises listed in `AI_IMAGES` in `data.js`; they open on a "3D" tab in the form guide, with the drawn animation still on the Side/Front/Back tabs
- `sw.js`, `manifest.webmanifest`, icons — offline support and home-screen app
