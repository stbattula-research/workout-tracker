# Workout Tracker — 26-Week Lean Muscle Plan

A phone-friendly web app for Sai's gym sessions: the full 6-month plan, exercise form guides with animated demos, and weight logging that stays on the device.

**Goal:** lean muscle mass (not bulk), targeting 15% body fat in the first 3–4 months, with the plan running a full 26 weeks for consistency.

## Where the plan comes from

Every exercise in this app comes from **Venkat Madamala's (Venkat Fitness) own library** — the 22 weekly plans he shared between Jul 11 and Dec 3, 2026 (330 demo videos, exercises identified and mapped to the 11 muscle groups: shoulders, chest, back, biceps, triceps, forearms, abs/core, glutes, quads, hamstrings, calves). No exercise was added from outside his plans.

## How the 26 weeks are structured

- **Week 1 starts Monday, Dec 14, 2026.** Week 26 ends Jun 13, 2027.
- **Rotations alternate every week**, exactly Venkat's pattern since Sep 2026:
  - **Rotation A** (odd weeks) — starts with Legs + Shoulders: LS, Chest + Triceps, Back + Biceps, LS, CT, cardio, rest.
  - **Rotation B** (even weeks) — starts with Chest + Triceps: CT, Back + Biceps, LS, CT, BB, cardio, rest.
  - Over any two weeks, every pairing trains 3 times and all 11 muscle groups are covered.
- **Rep blocks cycle inside every 4-week mesocycle**, using Venkat's own blocks:
  - Weeks 1–2: **Lean block** — 3 × 10–12 reps at 60–65% of max, rest 30–45 sec, drop set on the last set of each muscle's 3rd exercise, Day 6 cardio 300–350 cal.
  - Week 3: **High-rep block** — 3 × 15–20 at 50–55%, rest 30 sec, Day 6 cardio 250 cal.
  - Week 4: **Heavy block** — 3 × 6–8 at 80–85%, rest 60–90 sec.
- **Exercise variants rotate every mesocycle.** Each pairing (Legs + Shoulders, Chest + Triceps, Back + Biceps) has three exercise lists (A/B/C) drawn from Venkat's pool. Mesocycle 1 uses lists A and B, mesocycle 2 uses B and C, and so on — so the lifts change every 4 weeks instead of repeating the same session for 6 months.
- **Every lifting session follows Venkat's template:** dynamic stretches → 100 cal cardio → lifts → 100 cal cardio → abs 2 exercises × 3 × 20 → obliques 2 exercises × 3 × 20 → static stretches. Day 6 is steady-state cardio, Day 7 is rest.

## Using the app

Open `index.html` in a browser (or the GitHub Pages URL once enabled — see below). No build step, no account, no server.

- **Week picker** (1–26) and **day tabs** (Day 1–7) show exactly what to do that day, in order, with sets × reps, % of max, and rest time for that week's block.
- **Form & target** on any exercise opens:
  - an **animated mannequin** (a stick figure — no real person) looping the movement,
  - a **body diagram** (front and back) with the target muscle group highlighted,
  - setup, step-by-step cues, the **key numbers** (for example: incline bench at 30–45° for incline press, arms stopping at shoulder height for lateral raises), and common mistakes.
- **Log weight** on any lift: enter the weight and reps for each of the 3 sets. It saves automatically.
- **Last time** appears on each exercise card once you've logged it in an earlier week, so you can see what to beat.
- **Progress tab** lists every logged exercise with its top set per week, so the progression is visible across the 6 months.

## Your data stays on your phone

Logs are stored only in the browser's `localStorage` on the device you use — nothing is uploaded anywhere. Two consequences:

- Use the **same browser on the same phone** each session; logs won't follow you to another browser or device.
- Clearing the browser's site data erases the logs.

## One honest gap: glutes

In all 330 of Venkat's demo videos there is exactly **one** direct glute exercise — the dumbbell glute bridge. This plan uses it in every Legs + Shoulders list and lets his Romanian deadlifts and walking lunges carry glutes as a secondary muscle, rather than inventing glute exercises Venkat never prescribed. Forearms are also a small pool in his library (5 exercises), so they stay where he puts them: as a finisher on Back + Biceps days.

## Files

- `index.html` — page shell
- `styles.css` — styling (auto dark/light following your system)
- `data.js` — Venkat's exercise library with form guides, the mannequin animation patterns, day-variant lists, and the rep blocks
- `app.js` — week/day rendering, animations, and logging

## Turning on GitHub Pages

If Pages isn't already on: repo **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save**. The app will be live at `https://stbattula-research.github.io/workout-tracker/` — add it to your phone's home screen for one-tap access at the gym.
