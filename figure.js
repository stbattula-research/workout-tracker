"use strict";
/* ============================================================
   Mannequin rig
   A flat 2D figure driven by joint angles (forward kinematics)
   plus 2-bone IK for planted feet and gripped handles.
   Two skeletons: "side" (sagittal, facing right) and "front"
   (frontal; also used for the back view).
   Angles are in degrees: 0 = right, 90 = up, -90 = down.
   ============================================================ */
const Figure = (function () {
  const RAD = Math.PI / 180;
  const V = (a, L) => [Math.cos(a * RAD) * L, -Math.sin(a * RAD) * L];
  const add = (p, v, k) => [p[0] + v[0] * (k == null ? 1 : k), p[1] + v[1] * (k == null ? 1 : k)];
  const ang = (p, q) => Math.atan2(-(q[1] - p[1]), q[0] - p[0]) / RAD;
  const dst = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const f1 = (n) => Math.round(n * 10) / 10;
  const pt = (p) => f1(p[0]) + "," + f1(p[1]);

  /* two-bone IK: from p reach t with bone lengths a, b. s = +1 bends
     the joint counter-clockwise from the p→t line, -1 clockwise. */
  function ik(p, t, a, b, s) {
    const d = clamp(dst(p, t), Math.abs(a - b) + 0.5, a + b - 0.05);
    const base = ang(p, t);
    const A = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1)) / RAD;
    const a1 = base + s * A;
    const j = add(p, V(a1, a));
    return [a1, ang(j, t)];
  }

  /* ---------- skeleton dimensions ---------- */
  const SD = { T: 50, H: 21, hr: 11, t: 46, s: 44, f: 15, u: 31, l: 33, lh: 25, h: 10 };
  const SW = { T: 24, t: 17, s: 12.5, f: 8, u: 11.5, l: 9.5, h: 8 };
  const FD = { T: 52, H: 20, hr: 11, sh: 18, hp: 11, t: 46, s: 44, f: 9, u: 30, l: 31 };
  const FW = { T: 46, t: 16, s: 12, f: 8, u: 11, l: 9 };

  /* ---------- solve a side pose ---------- */
  function solveSide(P) {
    const J = { ang: {} };
    J.hip = P.hip;
    J.ang.T = P.T;
    J.sh = add(J.hip, V(P.T, SD.T * (P.zT == null ? 1 : P.zT)));
    J.ang.H = P.H == null ? P.T : P.H;
    J.head = add(J.sh, V(J.ang.H, SD.H));
    ["N", "F"].forEach(function (S) {
      const g = (k) => (P[k + S] != null ? P[k + S] : P[k + "N"]);
      // leg
      const zt = g("zt") || 1, zs = g("zs") || 1;
      let t, s;
      if (P["t" + S] != null) { t = P["t" + S]; s = P["s" + S]; }
      else if (S === "F" && P.tN != null) { t = P.tN; s = P.sN; }
      else { const r = ik(J.hip, g("a"), SD.t * zt, SD.s * zs, g("ka") || 1); t = r[0]; s = r[1]; }
      J["kn" + S] = add(J.hip, V(t, SD.t * zt));
      J["an" + S] = add(J["kn" + S], V(s, SD.s * zs));
      const f = g("f") == null ? s + 90 : g("f");
      J["to" + S] = add(J["an" + S], V(f, SD.f));
      J.ang["t" + S] = t; J.ang["s" + S] = s; J.ang["f" + S] = f;
      J["zt" + S] = zt; J["zs" + S] = zs;
      // arm
      const zu = g("zu") == null ? 1 : g("zu"), zl = g("zl") == null ? 1 : g("zl");
      const hasHand = g("h") != null || g("rh") != null;
      const Ll = hasHand ? SD.lh : SD.l;
      let u, l;
      if (P["u" + S] != null || P["ru" + S] != null) {
        u = P["u" + S] != null ? P["u" + S] : P.T + P["ru" + S];
        l = P["l" + S] != null ? P["l" + S] : P.T + P["rl" + S];
      } else if (S === "F" && (P.uN != null || P.ruN != null) && !P.wF && !P.rwF) {
        u = P.uN != null ? P.uN : P.T + P.ruN;
        l = P.lN != null ? P.lN : P.T + P.rlN;
      } else {
        let tg = g("w");
        const rw = g("rw");
        if (rw) tg = add(add(J.sh, V(P.T, rw[0])), V(P.T + 90, rw[1]));
        const r = ik(J.sh, tg, SD.u * Math.abs(zu), Ll * Math.abs(zl), g("kw") || -1);
        u = r[0]; l = r[1];
      }
      J["el" + S] = add(J.sh, V(u, SD.u * zu));
      J["wr" + S] = add(J["el" + S], V(l, Ll * zl));
      J.ang["u" + S] = u; J.ang["l" + S] = l;
      J["zu" + S] = zu; J["zl" + S] = zl;
      if (hasHand) {
        const h = g("h") != null ? g("h") : l + g("rh");
        J["hd" + S] = add(J["wr" + S], V(h, SD.h));
        J.ang["h" + S] = h;
      }
      J["gr" + S] = hasHand ? J["hd" + S] : J["wr" + S]; // grip point
    });
    return J;
  }

  /* ---------- solve a front pose ---------- */
  function solveFront(P) {
    const J = { ang: {} };
    const T = P.T, zT = P.zT == null ? 1 : P.zT;
    J.zT = zT;
    J.pel = P.pel; J.ang.T = T;
    J.neck = add(J.pel, V(T, FD.T * zT));
    J.ang.H = P.H == null ? T : P.H;
    J.head = add(J.neck, V(J.ang.H, FD.H * (P.zH == null ? 1 : P.zH)));
    J.shL = add(J.neck, V(T + 90, FD.sh)); J.shR = add(J.neck, V(T - 90, FD.sh));
    J.hpL = add(J.pel, V(T + 90, FD.hp)); J.hpR = add(J.pel, V(T - 90, FD.hp));
    const mx = P.mx == null ? P.pel[0] : P.mx;
    ["L", "R"].forEach(function (S) {
      const mir = S === "R";
      // read a key for this side; mirror the L value if R is missing
      const g = function (k, kind) {
        if (P[k + S] != null) return P[k + S];
        const v = P[k + "L"];
        if (!mir || v == null) return v;
        if (kind === "a") return 180 - v;
        if (kind === "p") return [2 * mx - v[0], v[1]];
        if (kind === "k") return -v;
        return v;
      };
      const zt = g("zt") || 1, zs = g("zs") || 1;
      let t, s;
      if (g("t", "a") != null) { t = g("t", "a"); s = g("s", "a"); }
      else { const r = ik(J["hp" + S], g("a", "p"), FD.t * zt, FD.s * zs, g("ka", "k") || (mir ? 1 : -1)); t = r[0]; s = r[1]; }
      J["kn" + S] = add(J["hp" + S], V(t, FD.t * zt));
      J["an" + S] = add(J["kn" + S], V(s, FD.s * zs));
      const f = g("f", "a") == null ? s : g("f", "a");
      J["to" + S] = add(J["an" + S], V(f, FD.f * (g("zf") || 1)));
      J.ang["t" + S] = t; J.ang["s" + S] = s;
      J["zt" + S] = zt; J["zs" + S] = zs;
      const zu = g("zu") == null ? 1 : g("zu"), zl = g("zl") == null ? 1 : g("zl");
      let u, l;
      if (g("u", "a") != null) { u = g("u", "a"); l = g("l", "a"); }
      else { const r = ik(J["sh" + S], g("w", "p"), FD.u * Math.abs(zu), FD.l * Math.abs(zl), g("kw", "k") || (mir ? -1 : 1)); u = r[0]; l = r[1]; }
      J["el" + S] = add(J["sh" + S], V(u, FD.u * zu));
      J["wr" + S] = add(J["el" + S], V(l, FD.l * zl));
      J["gr" + S] = J["wr" + S];
      J.ang["u" + S] = u; J.ang["l" + S] = l;
      J["zu" + S] = zu; J["zl" + S] = zl;
    });
    return J;
  }

  /* ---------- pose interpolation ---------- */
  const isAngleKey = (k) => /^(T|H|r?[tsfulh][NFLR])$/.test(k);
  function lerpPose(A, B, x) {
    const out = {};
    Object.keys(A).forEach(function (k) {
      const a = A[k], b = B[k] == null ? a : B[k];
      if (Array.isArray(a)) out[k] = [a[0] + (b[0] - a[0]) * x, a[1] + (b[1] - a[1]) * x];
      else if (typeof a === "number") {
        if (isAngleKey(k)) { let d = ((b - a) % 360 + 540) % 360 - 180; out[k] = a + d * x; }
        else out[k] = a + (b - a) * x;
      } else out[k] = a;
    });
    Object.keys(B).forEach(function (k) { if (!(k in out)) out[k] = B[k]; });
    return out;
  }

  /* ---------- muscle maps ----------
     Each region is drawn on a body segment in its own frame:
     t runs along the segment (0 at its start joint, 1 at its end),
     s runs across it (-1..1 of its half-width).
     Side view: s > 0 is the anterior (front) side.
     Front/back view: s > 0 is toward the body's midline on limbs. */
  const SIDE_MAP = {
    quads: [["t", [[.08, .25], [.28, .95], [.7, .92], [.95, .5], [.88, .05], [.45, .12]]]],
    hamstrings: [["t", [[.12, -.2], [.3, -.95], [.72, -.92], [.95, -.45], [.85, -.05], [.45, -.12]]]],
    glutes: [["T", [[-.22, -.15], [-.18, -.92], [.05, -.98], [.24, -.8], [.2, -.2], [-.02, -.05]]],
             ["t", [[-.05, -.2], [.0, -.95], [.22, -.95], [.3, -.4]]]],
    calves: [["s", [[.04, -.15], [.12, -.95], [.42, -.92], [.62, -.35], [.38, -.1]]]],
    chest: [["T", [[.6, .15], [.6, .85], [.78, .98], [.96, .7], [.92, .12]]]],
    abs: [["T", [[.05, .3], [.08, .92], [.52, .95], [.56, .3]]]],
    obliques: [["T", [[.06, -.35], [.1, .3], [.5, .38], [.54, -.42], [.3, -.5]]]],
    back: [["T", [[.32, -.15], [.36, -.95], [.92, -.98], [1.02, -.45], [.72, -.08]]]],
    frontDelt: [["u", [[-.2, .05], [-.12, .92], [.32, .88], [.36, .1]]]],
    sideDelt: [["u", [[-.25, -.35], [-.22, .35], [.34, .32], [.34, -.32]]]],
    rearDelt: [["u", [[-.2, -.05], [-.12, -.92], [.32, -.88], [.36, -.1]]]],
    biceps: [["u", [[.32, .1], [.4, .92], [.8, .9], [.93, .2]]]],
    triceps: [["u", [[.2, -.1], [.28, -.92], [.84, -.9], [.93, -.15]]]],
    forearms: [["l", [[.05, -.55], [.05, .55], [.5, .85], [.62, 0], [.5, -.85]]]]
  };
  const FRONT_MAP = {
    quads: [["t", [[.1, -.55], [.12, .55], [.5, .85], [.9, .35], [.9, -.35], [.5, -.85]]]],
    calves: [["s", [[.08, .1], [.1, .85], [.45, .75], [.5, .15]]]],
    chest: [["T", [[.64, .08], [.66, .7], [.84, .8], [.92, .08]]], ["T", [[.64, -.08], [.66, -.7], [.84, -.8], [.92, -.08]]]],
    abs: [["T", [[.06, -.3], [.06, .3], [.56, .36], [.56, -.36]]]],
    obliques: [["T", [[.08, .4], [.1, .66], [.5, .82], [.52, .44]]], ["T", [[.08, -.4], [.1, -.66], [.5, -.82], [.52, -.44]]]],
    back: [["T", [[.48, .84], [.56, .98], [.8, 1.0], [.76, .84]]], ["T", [[.48, -.84], [.56, -.98], [.8, -1.0], [.76, -.84]]]],
    frontDelt: [["u", [[-.22, -.2], [-.2, .9], [.3, .9], [.32, -.2]]]],
    sideDelt: [["u", [[-.22, -.9], [-.24, .3], [.3, .2], [.32, -.9]]]],
    rearDelt: [],
    biceps: [["u", [[.3, -.6], [.3, .7], [.88, .6], [.88, -.5]]]],
    triceps: [["u", [[.3, -.95], [.32, -.5], [.85, -.45], [.85, -.95]]]],
    forearms: [["l", [[.05, -.8], [.05, .8], [.55, .7], [.55, -.7]]]],
    glutes: [], hamstrings: []
  };
  const BACK_MAP = {
    back: [["T", [[.28, .1], [.5, .62], [.78, .92], [.92, .55], [.88, .1]]], ["T", [[.28, -.1], [.5, -.62], [.78, -.92], [.92, -.55], [.88, -.1]]],
           ["T", [[.8, 0], [.9, .4], [.99, .22], [.99, -.22], [.9, -.4]]]],
    glutes: [["t", [[-.2, -.95], [-.18, .9], [.24, .9], [.26, -.9]]]],
    hamstrings: [["t", [[.3, -.7], [.3, .7], [.88, .5], [.88, -.5]]]],
    calves: [["s", [[.06, -.85], [.06, .85], [.5, .65], [.5, -.65]]]],
    triceps: [["u", [[.25, -.8], [.25, .8], [.86, .6], [.86, -.6]]]],
    rearDelt: [["u", [[-.22, -.9], [-.22, .9], [.3, .9], [.32, -.9]]]],
    sideDelt: [["u", [[-.22, -.9], [-.24, .3], [.3, .2], [.32, -.9]]]],
    frontDelt: [],
    forearms: [["l", [[.05, -.8], [.05, .8], [.55, .7], [.55, -.7]]]],
    obliques: [["T", [[.05, .55], [.08, .8], [.38, .9], [.4, .6]]], ["T", [[.05, -.55], [.08, -.8], [.38, -.9], [.4, -.6]]]],
    biceps: [], chest: [], abs: [], quads: []
  };
  [SIDE_MAP, FRONT_MAP, BACK_MAP].forEach(function (M) {
    M.shoulders = [].concat(M.frontDelt || [], M.sideDelt || [], M.rearDelt || []);
  });

  /* closed Catmull-Rom curve through points → smooth blob */
  function blob(pts) {
    const n = pts.length;
    let d = "M" + pt(pts[0]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += "C" + pt(c1) + " " + pt(c2) + " " + pt(p2);
    }
    return d + "Z";
  }

  /* ---------- drawing primitives ---------- */
  const seg = (p, q, w, cls) => '<line class="' + cls + '" x1="' + f1(p[0]) + '" y1="' + f1(p[1]) + '" x2="' + f1(q[0]) + '" y2="' + f1(q[1]) + '" stroke-width="' + w + '"/>';
  const E = {
    line: (p, q, cls) => '<line class="' + (cls || "eq") + '" x1="' + f1(p[0]) + '" y1="' + f1(p[1]) + '" x2="' + f1(q[0]) + '" y2="' + f1(q[1]) + '"/>',
    pad: (p, q, w) => {
      const a = '" x1="' + f1(p[0]) + '" y1="' + f1(p[1]) + '" x2="' + f1(q[0]) + '" y2="' + f1(q[1]) + '"';
      return '<line class="pad' + a + (w ? ' stroke-width="' + w + '"' : "") + "/>" + '<line class="padhi' + a + ' stroke-width="' + ((w || 8) * .28) + '"/>';
    },
    poly: (pts, cls) => '<polyline class="' + (cls || "eq") + '" points="' + pts.map(pt).join(" ") + '"/>',
    circ: (c, r, cls) => '<circle class="' + (cls || "eq") + '" cx="' + f1(c[0]) + '" cy="' + f1(c[1]) + '" r="' + r + '"/>',
    rect: (x, y, w, h, cls, r) => '<rect class="' + (cls || "eq") + '" x="' + f1(x) + '" y="' + f1(y) + '" width="' + f1(w) + '" height="' + f1(h) + '" rx="' + (r == null ? 2 : r) + '"/>',
    /* weight plate seen face-on: black plate, rim, steel hub */
    plate: (c, r) => { r = r || 13; return E.circ(c, r, "plt") + E.circ(c, r * .9, "pltr2") + E.circ(c, r * .68, "pltr") + E.circ(c, r * .42, "pltr2") + E.circ(c, 2.6, "hub"); },
    disc: (c, r) => { r = r || 8.5; return E.circ(c, r, "plt") + E.circ(c, r * .78, "pltr2") + E.circ(c, r * .52, "pltr") + E.circ(c, 1.9, "hub"); },
    /* dumbbell seen lengthwise, axis at angle a */
    dbl: (c, a, len) => {
      const L = len || 9, d = V(a, 1), n = V(a + 90, 1);
      const pl = (k, h, w, cls) => { const m = add(c, d, k); return '<line class="' + cls + '" stroke-width="' + w + '" x1="' + f1(m[0] + n[0] * h) + '" y1="' + f1(m[1] + n[1] * h) + '" x2="' + f1(m[0] - n[0] * h) + '" y2="' + f1(m[1] - n[1] * h) + '"/>'; };
      const end = (sg) => pl(sg * (L - 1), 7, 3, "eqb") + pl(sg * (L + 2), 6, 2.6, "eqb") + pl(sg * (L + 4.4), 4.6, 2.2, "eqb") + pl(sg * (L + 6.2), 1.8, 1.6, "eqcap");
      return E.line(add(c, d, -L - 6), add(c, d, L + 6), "eqbar") + end(-1) + end(1);
    },
    /* bar across two hands (front view) with black plates */
    barF: (p, q, ext, plates) => {
      const a = ang(p, q), e = ext == null ? 18 : ext;
      const p2 = add(p, V(a, -e)), q2 = add(q, V(a, e));
      let s = E.line(p2, q2, "eqbar");
      if (plates !== false) {
        const n = V(a + 90, 1);
        [add(p, V(a, -(e - 6))), add(q, V(a, e - 6))].forEach(function (m) {
          s += '<line class="eqb2" x1="' + f1(m[0] + n[0] * 13) + '" y1="' + f1(m[1] + n[1] * 13) + '" x2="' + f1(m[0] - n[0] * 13) + '" y2="' + f1(m[1] - n[1] * 13) + '"/>';
          s += '<line class="pltr2" x1="' + f1(m[0] + n[0] * 11) + '" y1="' + f1(m[1] + n[1] * 11) + '" x2="' + f1(m[0] - n[0] * 11) + '" y2="' + f1(m[1] - n[1] * 11) + '"/>';
        });
      }
      return s;
    },
    cable: (p, q) => E.line(p, q, "cb"),
    pulley: (c) => E.circ(c, 4.5, "pul") + E.circ(c, 1.5, "hub"),
    rope: (c, a) => E.line(c, add(c, V(a - 22, 10)), "eqr") + E.line(c, add(c, V(a + 22, 10)), "eqr"),
    handle: (c, a) => E.line(add(c, V(a, -7)), add(c, V(a, 7)), "eqbar"),
    bench: (x1, x2, y, legs) => {
      let s = "";
      (legs || [x1 + 12, x2 - 12]).forEach(function (x) { s += E.line([x, y + 4], [x, 180]) + E.line([x - 9, 181], [x + 9, 181], "eqbar"); });
      return s + E.pad([x1, y], [x2, y]);
    },
    /* cable tower: two uprights, top beam, weight stack */
    stack: (x) => {
      let s = E.rect(x - 9, -48, 18, 230, "frame", 3) + E.line([x, -40], [x, 128], "rod");
      s += E.rect(x - 7, 128, 14, 48, "stk", 1.5);
      for (let y = 134; y < 176; y += 6) s += E.line([x - 7, y], [x + 7, y], "stkl");
      return s;
    }
  };

  /* ---------- body contours ----------
     Half-widths at t = 0, .25, .5, .75, 1 along each segment:
     a = front (side view) / inner (front view); p = back / outer. */
  const PROF_S = {
    T: { a: [10.7, 11.2, 11.8, 14.4, 12.3], p: [13.9, 11.2, 10.7, 12.8, 11.2] },
    t: { a: [8.5, 11.6, 11.2, 9.3, 7.6], p: [11.0, 10.5, 9.3, 7.8, 7.3] },
    s: { a: [6.8, 6.3, 5.6, 4.9, 4.1], p: [7.3, 10.0, 8.5, 5.4, 4.1] },
    f: { a: [4.4, 4.4, 3.7, 2.9, 2.4], p: [4.6, 4.4, 3.9, 3.2, 2.4] },
    u: { a: [8.1, 8.1, 8.5, 6.8, 5.6], p: [9.5, 8.5, 7.8, 6.3, 5.6] },
    l: { a: [5.9, 6.6, 5.4, 4.1, 4.1], p: [5.9, 5.9, 4.6, 3.7, 3.9] },
    h: { a: [3.7, 4.0, 3.9, 3.2, 2.4], p: [3.7, 4.0, 3.9, 3.2, 2.4] }
  };
  const PROF_F = {
    t: { a: [8.5, 8.8, 7.8, 6.3, 5.9], p: [10.5, 11.0, 9.8, 7.6, 6.3] },
    s: { a: [6.1, 7.8, 6.6, 4.9, 4.1], p: [6.1, 7.3, 6.1, 4.6, 3.9] },
    f: { a: [4.9, 4.9, 4.1, 3.7, 2.9], p: [4.9, 4.9, 4.1, 3.7, 2.9] },
    u: { a: [6.1, 6.8, 6.8, 5.9, 5.1], p: [9.3, 8.3, 7.3, 6.1, 5.1] },
    l: { a: [5.4, 5.6, 4.6, 3.9, 3.7], p: [5.9, 5.9, 4.9, 4.0, 3.7] }
  };
  function hw(prof, t, side) {
    const arr = prof[side];
    const x = clamp(t, 0, 1) * 4, i = Math.min(3, Math.floor(x)), f = x - i;
    return arr[i] + (arr[i + 1] - arr[i]) * f;
  }
  /* closed organic outline for a limb segment */
  function limbPath(p, q, prof, n) {
    const L = dst(p, q), d = L > .01 ? [(q[0] - p[0]) / L, (q[1] - p[1]) / L] : [0, 1];
    const pts = [];
    [0, .25, .5, .75, 1].forEach(function (t, i) { pts.push(add(add(p, d, t * L), n, prof.a[i])); });
    const re = (prof.a[4] + prof.p[4]) / 2, rs = (prof.a[0] + prof.p[0]) / 2;
    const ce = add(q, n, (prof.a[4] - prof.p[4]) / 2);
    pts.push(add(add(ce, d, re * .8), n, re * .55), add(ce, d, re), add(add(ce, d, re * .8), n, -re * .55));
    [1, .75, .5, .25, 0].forEach(function (t, i) { pts.push(add(add(p, d, t * L), n, -prof.p[4 - i])); });
    const cs = add(p, n, (prof.a[0] - prof.p[0]) / 2);
    pts.push(add(add(cs, d, -rs * .8), n, -rs * .55), add(cs, d, -rs), add(add(cs, d, -rs * .8), n, rs * .55));
    return blob(pts);
  }
  const NEUTRAL_SIDE = ["back", "glutes", "hamstrings", "quads", "calves", "abs", "obliques", "chest", "frontDelt", "rearDelt", "biceps", "triceps", "forearms"];
  const NEUTRAL_FRONT = ["quads", "calves", "abs", "obliques", "chest", "frontDelt", "sideDelt", "biceps", "forearms", "back"];
  const NEUTRAL_BACK = ["back", "glutes", "hamstrings", "calves", "rearDelt", "triceps", "forearms", "obliques"];

  /* muscle fibres: lines running between the region's two long edges */
  const FIB = [.2, .4, .6, .8];
  function fibres(q, frame) {
    const n = q.length, m = Math.floor((n - 1) / 2);
    const A = q.slice(0, m + 1), B = q.slice(m + 1).reverse();
    const at = (ch, f) => {
      if (ch.length === 1) return ch[0];
      const x = f * (ch.length - 1), i = Math.min(ch.length - 2, Math.floor(x)), k = x - i;
      return [ch[i][0] + (ch[i + 1][0] - ch[i][0]) * k, ch[i][1] + (ch[i + 1][1] - ch[i][1]) * k];
    };
    let d = "";
    FIB.forEach(function (f) {
      const a = at(A, f), b = at(B, f);
      const a2 = [a[0] + (b[0] - a[0]) * .14, a[1] + (b[1] - a[1]) * .14];
      const b2 = [b[0] + (a[0] - b[0]) * .14, b[1] + (a[1] - b[1]) * .14];
      const mid = [(a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2 + (f - .5) * .12];
      d += "M" + pt(frame(a2)) + "Q" + pt(frame(mid)) + " " + pt(frame(b2));
    });
    return d;
  }
  function regionPaths(M, keyOf, mus, frame, neutral, farCls, shade) {
    // frame(q) maps a region point [t, s] to screen
    let s = shade ? '<path class="sh' + farCls + '" d="' + blob([[.04, -.98], [.5, -1], [.96, -.98], [.92, -.5], [.5, -.42], [.08, -.5]].map(frame)) + '"/>' : "";
    const tgt = {};
    ["ms", "mp"].forEach(function (cls) { (mus[cls] || []).forEach(function (m) { tgt[m] = cls; }); });
    const draw = function (m, cls) {
      (M[m] || []).forEach(function (r) {
        if (r[0] !== keyOf) return;
        s += '<path class="' + cls + farCls + '" d="' + blob(r[1].map(frame)) + '"/>';
        s += '<path class="fb ' + cls + 'f' + farCls + '" d="' + fibres(r[1], frame) + '"/>';
      });
    };
    neutral.forEach(function (m) { if (!tgt[m]) draw(m, "mn"); });
    ["ms", "mp"].forEach(function (cls) { (mus[cls] || []).forEach(function (m) { draw(m, cls); }); });
    return s;
  }

  /* ---------- views ---------- */
  function drawSide(J, mus, opt) {
    const parts = {
      T: [J.hip, J.sh, "T"],
      tN: [J.hip, J.knN, "t"], sN: [J.knN, J.anN, "s"], fN: [J.anN, J.toN, "f"],
      tF: [J.hip, J.knF, "t"], sF: [J.knF, J.anF, "s"], fF: [J.anF, J.toF, "f"],
      uN: [J.sh, J.elN, "u"], lN: [J.elN, J.wrN, "l"], hN: J.hdN ? [J.wrN, J.hdN, "h"] : null,
      uF: [J.sh, J.elF, "u"], lF: [J.elF, J.wrF, "l"], hF: J.hdF ? [J.wrF, J.hdF, "h"] : null
    };
    function frameOf(id) {
      const p = parts[id], prof = PROF_S[p[2]];
      const a = ang(p[0], p[1]), L = dst(p[0], p[1]);
      const d = V(a, 1), n = V(a + 90 * (id === "T" ? -1 : 1), 1);
      return { prof: prof, n: n, map: (q) => add(add(p[0], d, q[0] * L), n, q[1] * hw(prof, q[0], q[1] >= 0 ? "a" : "p")) };
    }
    function piece(id, cls) {
      const p = parts[id]; if (!p) return "";
      const F = frameOf(id);
      const far = id[1] === "F" ? " far" : "";
      let s = '<path class="' + cls + '" d="' + limbPath(p[0], p[1], F.prof, F.n) + '"/>';
      if (id[0] === "f") return s;
      const m = (opt.one && id[1] === "F" && "ulh".indexOf(id[0]) >= 0) ? {} : mus;
      return s + regionPaths(SIDE_MAP, id === "T" ? "T" : id[0], m, F.map, id[0] === "h" ? [] : NEUTRAL_SIDE, far, "tsul".indexOf(id[0]) >= 0);
    }
    const group = (ids, cls) => ids.filter((id) => parts[id]).map((id) => piece(id, cls)).join("");
    const order = opt.farOrder || ["uF", "lF", "hF", "tF", "sF", "fF"];
    let s = group(order.filter((id) => "ulh".indexOf(id[0]) >= 0), "bf") + group(order.filter((id) => "tsf".indexOf(id[0]) >= 0), "bf");
    // neck + head
    const neckTop = add(J.sh, V(J.ang.H, 10));
    s += seg(J.sh, neckTop, 9, "neck");
    s += piece("T", "bn");
    s += '<ellipse class="bn hd" cx="' + f1(J.head[0]) + '" cy="' + f1(J.head[1]) + '" rx="9.6" ry="11.2" transform="rotate(' + f1(90 - J.ang.H) + " " + pt(J.head) + ')"/>';
    s += group(["tN", "sN", "fN"], "bn") + group(["uN", "lN", "hN"], "bn");
    return s;
  }

  function drawFront(J, mus, opt, map) {
    const parts = {
      tL: [J.hpL, J.knL, "t"], sL: [J.knL, J.anL, "s"], fL: [J.anL, J.toL, "f"],
      tR: [J.hpR, J.knR, "t"], sR: [J.knR, J.anR, "s"], fR: [J.anR, J.toR, "f"],
      uL: [J.shL, J.elL, "u"], lL: [J.elL, J.wrL, "l"],
      uR: [J.shR, J.elR, "u"], lR: [J.elR, J.wrR, "l"]
    };
    const M = map === "back" ? BACK_MAP : FRONT_MAP;
    const NEU = map === "back" ? NEUTRAL_BACK : NEUTRAL_FRONT;
    function piece(id) {
      const p = parts[id], prof = PROF_F[p[2]];
      const a = ang(p[0], p[1]), L = dst(p[0], p[1]);
      const flip = id[1] === "R" ? -1 : 1;
      const d = V(a, 1), n = V(a + 90, flip);
      let s = '<path class="bn" d="' + limbPath(p[0], p[1], prof, n) + '"/>';
      if (id[0] === "f") return s;
      const m = (opt.one && id[1] === "R" && "ul".indexOf(id[0]) >= 0) ? {} : mus;
      return s + regionPaths(M, id[0], m, (q) => add(add(p[0], d, q[0] * L), n, q[1] * hw(prof, q[0], q[1] >= 0 ? "a" : "p")), NEU, "", "tsul".indexOf(id[0]) >= 0);
    }
    const group = (ids) => ids.map(piece).join("");
    // torso outline in its own frame: t along pelvis→neck, s across (left = +)
    const TL = FD.T * (J.zT || 1);
    const td = V(J.ang.T, 1), tn = V(J.ang.T + 90, 1);
    const tf = (q) => add(add(J.pel, td, q[0] * TL), tn, q[1]);
    const half = [[1.04, 16], [1.0, 21.5], [.82, 20], [.6, 16.5], [.4, 14.4], [.2, 14.6], [0, 16.5], [-.14, 14]];
    const tpts = half.map(tf).concat([tf([-.2, 0])]).concat(half.slice().reverse().map((q) => tf([q[0], -q[1]]))).concat([tf([1.08, 0])]);
    const tp = blob(tpts);
    let torso = '<path class="bn" d="' + tp + '"/>';
    torso += regionPaths(M, "T", mus, (q) => tf([q[0], q[1] * 19.5]), NEU, "");
    if (map === "back") torso += E.line(tf([.05, 0]), tf([.98, 0]), "spine");
    const neck = seg(J.neck, add(J.neck, V(J.ang.H, 12)), 10, "neck");
    const head = '<ellipse class="bn hd" cx="' + f1(J.head[0]) + '" cy="' + f1(J.head[1]) + '" rx="9.4" ry="11.4" transform="rotate(' + f1(90 - J.ang.H) + " " + pt(J.head) + ')"/>';
    const legs = group(["tL", "sL", "fL"]) + group(["tR", "sR", "fR"]);
    const arms = group(["uL", "lL"]) + group(["uR", "lR"]);
    if (opt.legsFront) return neck + torso + head + legs + arms;
    return legs + neck + torso + head + arms;
  }

  /* ============================================================
     PATTERNS — 43 movement patterns.
     view.frames: key poses. Two frames = start / end of the rep.
     kit: equipment variant; kits can override frames.
     ============================================================ */
  const ST = { hip: [118, 87], T: 90, H: 90, aN: [118, 175], fN: -4 };
  const st = (o) => Object.assign({}, ST, o);
  const SEAT = (o) => Object.assign({ hip: [104, 124], T: 93, H: 93, aN: [154, 175], kaN: 1, fN: -4 }, o);
  const SUP = (o) => Object.assign({ hip: [130, 137], T: 179, H: 180, aN: [172, 175], kaN: 1, fN: -2 }, o);
  const FST = (o) => Object.assign({ pel: [120, 87], T: 90, aL: [107, 175], kaL: -1, fL: -100 }, o);
  const FSEAT = (o) => Object.assign({ pel: [120, 126], T: 90, tL: -118, ztL: .38, sL: -93, fL: -100 }, o);
  const LYING_VB = [0, 60, 240, 140];

  const benchFlat = () => E.bench(46, 152, 149, [60, 140]);
  const rackPost = () => E.line([66, 149], [66, 60]) + E.line([66, 64], [76, 64]);
  const seat = (x1, x2, y) => E.pad([x1, y], [x2, y]) + E.line([(x1 + x2) / 2, y + 3], [(x1 + x2) / 2, 182]);
  const backPad = (J, off, lo, hi) => {
    const n = V(J.ang.T + 90, off || 14);
    return E.pad(add(add(J.hip, n), V(J.ang.T, -(lo == null ? 4 : lo))), add(add(J.sh, n), V(J.ang.T, hi == null ? 16 : hi)));
  };
  const chestPad = (J, off, lo, hi) => {
    const n = V(J.ang.T - 90, off || 14);
    return E.pad(add(add(J.hip, n), V(J.ang.T, lo == null ? 8 : lo)), add(add(J.sh, n), V(J.ang.T, hi == null ? -2 : hi)));
  };
  const both = (J, fn) => fn(J.grF, "F") + fn(J.grN, "N");

  const P = {};

  /* ----- legs ----- */
  P.squat = {
    side: {
      frames: [
        { hip: [116, 87], T: 88, H: 90, aN: [118, 175], fN: -4, rwN: [-3, 9], kwN: 1 },
        { hip: [84, 136], T: 50, H: 62, aN: [118, 175], fN: -4, rwN: [-3, 9], kwN: 1 }
      ],
      kits: { goblet: { frames: [{ ruN: -160, rlN: -6 }, { hip: [88, 138], T: 64, H: 72, ruN: -160, rlN: -6 }] } },
      equip: function (J, kit) {
        if (kit === "goblet") return { f: E.dbl(add(J.grN, [2, -2]), 90, 7) };
        let f = E.plate(J.grN, 11);
        if (kit === "smith") return { b: E.line([J.grN[0], -44], [J.grN[0], 182], "eqrail"), f: f };
        return { f: f };
      }
    },
    front: {
      frames: [
        FST({ aL: [100, 175], fL: -112, uL: -152, lL: 72 }),
        FST({ pel: [120, 132], zT: .84, aL: [100, 175], ztL: .62, fL: -112, uL: -152, lL: 72 })
      ],
      kits: { goblet: { all: { uL: -62, lL: 100 } } },
      equip: function (J, kit) {
        if (kit === "goblet") return { f: E.dbl(mid(J.grL, J.grR), 90, 7) };
        let s = E.barF(J.grL, J.grR, 26);
        if (kit === "smith") return { b: E.line([22, -44], [22, 182], "eqrail") + E.line([218, -44], [218, 182], "eqrail"), f: s };
        return { f: s };
      }
    }
  };

  P.legPress = {
    side: {
      frames: [
        { hip: [86, 128], T: 142, H: 128, aN: [118, 98], kaN: 1, fN: 128, wN: [100, 136], kwN: -1 },
        { hip: [86, 128], T: 142, H: 128, aN: [152, 72], kaN: 1, fN: 128, wN: [100, 136], kwN: -1 }
      ],
      kits: {
        hack: {
          frames: [
            { hip: [104, 96], T: 110, H: 104, aN: [150, 172], kaN: 1, fN: 14, ruN: -196, rlN: -52 },
            { hip: [121, 143], T: 110, H: 104, aN: [150, 172], kaN: 1, fN: 14, ruN: -196, rlN: -52 }
          ]
        }
      },
      equip: function (J, kit) {
        if (kit === "hack") {
          const n = V(J.ang.T + 90, 15);
          const rail = E.line([45, -8], [121, 182], "eqrail");
          const pad = E.pad(add(add(J.hip, n), V(J.ang.T, -6)), add(add(J.sh, n), V(J.ang.T, 10)));
          const sp = E.pad(add(J.sh, V(J.ang.T, 9)), add(add(J.sh, V(J.ang.T, 9)), V(J.ang.T - 90, 14)), 6);
          const plat = mid(J.anN, J.toN), pc = add(plat, V(J.ang.fN - 90, 7));
          return { b: rail + pad, f: sp + E.pad(add(pc, V(14, -16)), add(pc, V(14, 18)), 5) + E.line(add(pc, V(14, -10)), [140, 182]) };
        }
        const pc = add(mid(J.anN, J.toN), V(38, 7));
        const plate = E.pad(add(pc, V(128, -26)), add(pc, V(128, 24)), 5);
        const sled = E.line(pc, add(pc, [8.6, 11]));
        const rails = E.line([96, 123], [215, 32], "eqrail") + E.line([150, 82], [150, 182]) + E.line([96, 123], [96, 182]);
        return { b: rails + backPad(J, 14, 8, 12) + E.pad([64, 141], [104, 141]) + E.line([84, 144], [84, 182]), f: plate + sled };
      }
    }
  };

  P.legExtension = {
    side: {
      frames: [
        { hip: [96, 120], T: 98, H: 94, tN: -2, sN: -100, fN: -12, uN: -75, lN: -62 },
        { hip: [96, 120], T: 98, H: 94, tN: -2, sN: -12, fN: 74, uN: -75, lN: -62 }
      ],
      equip: function (J) {
        const roll = add(add(J.knN, V(J.ang.sN, 36)), V(J.ang.sN + 90, 10));
        return {
          b: seat(66, 134, 131) + backPad(J, 14, 6, 14),
          f: E.line(J.knN, roll) + E.circ(J.knN, 3.5, "eqp") + E.circ(roll, 6.5, "eqp")
        };
      }
    }
  };

  P.lunge = {
    side: {
      frames: [
        { hip: [112, 100], T: 90, H: 90, aN: [146, 175], kaN: 1, fN: -4, aF: [62, 168], kaF: 1, fF: -40, uN: -92, lN: -90 },
        { hip: [100, 128], T: 88, H: 88, aN: [146, 175], kaN: 1, fN: -4, aF: [62, 168], kaF: 1, fF: -40, uN: -92, lN: -90 }
      ],
      equip: function (J) { return { f: both(J, (g) => E.disc(g)) }; }
    }
  };

  P.legCurlLying = {
    vb: LYING_VB,
    side: {
      frames: [
        { hip: [104, 140], T: 4, H: 6, tN: 178, sN: 178, fN: 268, uN: -64, lN: 4 },
        { hip: [104, 140], T: 4, H: 6, tN: 178, sN: 64, fN: 154, uN: -64, lN: 4 }
      ],
      equip: function (J) {
        const roll = add(add(J.knN, V(J.ang.sN, 37)), V(J.ang.sN - 90, 10));
        return {
          b: E.pad([34, 155], [182, 155]) + E.line([50, 158], [50, 182]) + E.line([170, 158], [170, 182]) + E.circ(J.grN, 3, "eqp"),
          f: E.line(J.knN, roll) + E.circ(J.knN, 3.5, "eqp") + E.circ(roll, 6.5, "eqp")
        };
      }
    }
  };

  P.hinge = {
    side: {
      frames: [
        st({ uN: -86, lN: -88 }),
        st({ hip: [94, 96], T: 14, H: 8, uN: -90, lN: -90 })
      ],
      equip: function (J) { return { f: both(J, (g) => E.disc(g)) }; }
    }
  };

  P.legCurlSeated = {
    side: {
      frames: [
        { hip: [96, 120], T: 100, H: 95, tN: -2, sN: -8, fN: 82, uN: -70, lN: -34 },
        { hip: [96, 120], T: 100, H: 95, tN: -2, sN: -122, fN: -32, uN: -70, lN: -34 }
      ],
      equip: function (J) {
        const roll = add(add(J.knN, V(J.ang.sN, 36)), V(J.ang.sN - 90, 10));
        const tp = add(J.hip, V(J.ang.tN + 90, 13));
        return {
          b: seat(66, 134, 131) + backPad(J, 14, 6, 14),
          f: E.pad(add(tp, V(J.ang.tN, 26)), add(tp, V(J.ang.tN, 44)), 6) + E.line(J.knN, roll) + E.circ(J.knN, 3.5, "eqp") + E.circ(roll, 6.5, "eqp")
        };
      }
    }
  };

  P.gluteBridge = {
    vb: LYING_VB,
    side: {
      frames: [
        { hip: [112, 168], T: 178, H: 180, aN: [156, 174], kaN: 1, fN: 0, uN: -3, lN: -3 },
        { hip: [106, 136], T: 214, H: 200, aN: [156, 174], kaN: 1, fN: 0, uN: -3, lN: -3 }
      ],
      equip: function (J) { return { f: E.disc(add(J.hip, V(J.ang.T - 90, 15)), 8) }; }
    }
  };

  P.calfRaiseStanding = {
    side: {
      frames: [
        { hip: [118, 83], T: 90, H: 90, aN: [117.9, 171.1], fN: 20, ruN: -188, rlN: -12 },
        { hip: [122, 66.5], T: 90, H: 90, aN: [122.4, 154.5], fN: -50, ruN: -188, rlN: -12 }
      ],
      kits: { smith: { frames: [{ rwN: [-3, 9], kwN: 1 }, { rwN: [-3, 9], kwN: 1 }] } },
      equip: function (J, kit) {
        const step = E.poly([[96, 182], [96, 167], [133, 167], [133, 182]]);
        if (kit === "smith") return { b: E.line([J.grN[0], -44], [J.grN[0], 182], "eqrail") + step, f: E.plate(J.grN, 11) };
        const pc = add(J.sh, [0, -12]);
        return { b: E.line([74, -20], [74, 182]) + E.line([74, pc[1]], pc) + step, f: E.pad(add(pc, [-12, 0]), add(pc, [10, 0]), 8) };
      }
    }
  };

  P.calfRaiseSeated = {
    side: {
      frames: [
        { hip: [90, 122], T: 92, H: 92, aN: [136.4, 166.3], kaN: 1, fN: 25, uN: -40, lN: -20 },
        { hip: [90, 122], T: 92, H: 92, aN: [138.5, 150.4], kaN: 1, fN: -40, uN: -40, lN: -20 }
      ],
      equip: function (J) {
        const pc = add(J.knN, [-6, -13]);
        return {
          b: seat(62, 112, 133) + E.poly([[140, 182], [140, 163], [158, 163], [158, 182]]),
          f: E.line(add(pc, [12, 3]), [pc[0] + 12, 163]) + E.pad(add(pc, [-10, 0]), add(pc, [10, 0]), 8)
        };
      }
    }
  };

  /* ----- shoulders ----- */
  P.overheadPress = {
    side: {
      frames: [
        SEAT({ uN: -55, zuN: .45, lN: 88 }),
        SEAT({ uN: 86, zuN: .95, lN: 88 })
      ],
      kits: {
        bar: { frames: [st({ wN: [129, 40], kwN: -1 }), st({ H: 94, wN: [120, -24], kwN: -1 })] }
      },
      equip: function (J, kit) {
        if (kit === "bar") return { f: E.plate(J.grN) };
        const bench = E.pad([80, 135], [126, 135]) + E.line([103, 138], [103, 182]) + E.pad([J.hip[0] - 15, 132], [J.hip[0] - 15, 40]);
        if (kit === "machine") return { b: bench, f: E.line([70, 52], J.grN, "eqbar") + E.circ([70, 52], 4, "eqp") + E.handle(J.grN, 90) };
        return { b: bench, f: both(J, (g) => E.disc(g)) };
      }
    },
    front: {
      frames: [
        FSEAT({ uL: 180, lL: 90 }),
        FSEAT({ uL: 100, lL: 94 })
      ],
      kits: {
        bar: { frames: [FST({ uL: -100, zuL: .5, lL: 84 }), FST({ uL: 95, lL: 93 })] }
      },
      equip: function (J, kit) {
        if (kit === "bar") return { f: E.barF(J.grL, J.grR, 22) };
        const bench = '<rect class="eq" x="98" y="30" width="44" height="100" rx="6"/>' + E.pad([88, 138], [152, 138]);
        if (kit === "machine") return { b: bench, f: E.line([52, 96], J.grL, "eqbar") + E.line([188, 96], J.grR, "eqbar") + E.handle(J.grL, 90) + E.handle(J.grR, 90) };
        return { b: bench, f: E.dbl(J.grL, 0, 8) + E.dbl(J.grR, 0, 8) };
      }
    }
  };

  P.lateralRaise = {
    defaultView: "front",
    front: {
      frames: [
        FST({ uL: -98, lL: -95 }),
        FST({ uL: 178, lL: 186 })
      ],
      kits: { seated: { frames: [FSEAT({ uL: -98, lL: -95 }), FSEAT({ uL: 178, lL: 186 })] } },
      equip: function (J, kit) {
        const b = kit === "seated" ? E.pad([92, 138], [148, 138]) + E.line([100, 141], [100, 182]) + E.line([140, 141], [140, 182]) : "";
        return { b: b, f: E.disc(J.grL) + E.disc(J.grR) };
      }
    }
  };

  P.frontRaise = {
    side: {
      frames: [st({ uN: -86, lN: -84 }), st({ uN: 2, lN: 0 })],
      equip: function (J) { return { f: E.disc(J.grN) }; }
    }
  };

  P.flySeated = {
    side: {
      frames: [SEAT({ uN: 0, zuN: .2, lN: 90 }), SEAT({ uN: 0, zuN: 1, lN: 90 })],
      kits: {
        rear: { frames: [SEAT({ T: 92, uN: 4, lN: 4 }), SEAT({ T: 92, uN: 4, zuN: .15, lN: 4, zlN: .12 })] }
      },
      equip: function (J, kit) {
        const bench = E.pad([80, 135], [126, 135]) + E.line([103, 138], [103, 182]);
        if (kit === "rear") {
          return { b: bench + E.pad([J.sh[0] + 17, J.sh[1] + 12], [J.sh[0] + 17, J.hip[1] - 14], 9), f: E.handle(J.grN, 90) };
        }
        const n = V(J.ang.lN - 90, 7);
        return { b: bench + backPad(J, 14, 0, 14), f: E.line([J.sh[0], -24], add(J.wrN, n)) + E.pad(add(J.elN, n), add(J.wrN, n), 6) };
      }
    },
    front: {
      frames: [FSEAT({ uL: 180, zuL: 1, lL: 90 }), FSEAT({ uL: 180, zuL: -.55, lL: 90 })],
      kits: {
        rear: {
          map: "back",
          frames: [FSEAT({ uL: 180, zuL: -.45, lL: 180, zlL: -.4 }), FSEAT({ uL: 180, zuL: 1, lL: 180, zlL: 1 })]
        }
      },
      equip: function (J, kit) {
        const s = E.pad([88, 138], [152, 138]);
        if (kit === "rear") return { b: s, f: E.handle(J.grL, 90) + E.handle(J.grR, 90) };
        return { b: s, f: E.pad(J.elL, J.wrL, 5) + E.pad(J.elR, J.wrR, 5) };
      }
    }
  };

  P.flyStanding = {
    side: {
      frames: [
        st({ hip: [116, 88], T: 80, H: 86, aN: [134, 175], aF: [92, 175], fF: -10, uN: 40, zuN: .5, lN: 30, zlN: .55 }),
        st({ hip: [116, 88], T: 80, H: 86, aN: [134, 175], aF: [92, 175], fF: -10, uN: -48, lN: -62 })
      ],
      equip: function (J) { return { b: E.line([60, -44], [108, -44], "eqbar") + E.stack(52) + E.pulley([108, -40]) + E.cable([108, -40], J.grN), f: E.handle(J.grN, 90) }; }
    },
    front: {
      frames: [FST({ uL: 150, lL: 160 }), FST({ uL: -60, zuL: .7, lL: -70 })],
      kits: {
        one: {
          one: true,
          frames: [
            FST({ uL: 150, lL: 160, uR: -52, lR: -140 }),
            FST({ uL: -60, zuL: .7, lL: -70, uR: -52, lR: -140 })
          ]
        }
      },
      equip: function (J, kit) {
        let b = E.stack(22) + E.pulley([22, -40]) + E.cable([22, -40], J.grL);
        if (kit !== "one") b += E.stack(218) + E.pulley([218, -40]) + E.cable([218, -40], J.grR);
        return { b: b, f: E.handle(J.grL, 90) + (kit !== "one" ? E.handle(J.grR, 90) : "") };
      }
    }
  };

  P.flyLying = {
    vb: [0, 20, 240, 180],
    side: {
      frames: [SUP({ uN: 88, zuN: -.3, lN: 94, zlN: -.35 }), SUP({ uN: 88, lN: 92 })],
      equip: function (J) { return { b: benchFlat(), f: both(J, (g) => E.disc(g)) }; }
    }
  };

  /* ----- chest ----- */
  P.benchPress = {
    vb: [0, 20, 240, 180],
    side: {
      frames: [SUP({ wN: [84, 74], kwN: -1 }), SUP({ wN: [94, 126], kwN: -1 })],
      kits: {
        machine: {
          vb: null,
          frames: [
            SEAT({ hip: [96, 126], T: 96, H: 94, aN: [148, 175], wN: [128, 74], kwN: -1 }),
            SEAT({ hip: [96, 126], T: 96, H: 94, aN: [148, 175], wN: [160, 72], kwN: -1 })
          ]
        }
      },
      equip: function (J, kit) {
        if (kit === "machine") {
          return {
            b: E.pad([72, 137], [116, 137]) + E.line([94, 140], [94, 182]) + backPad(J, 14, 0, 16),
            f: E.line([84, -26], J.grN, "eqbar") + E.circ([84, -26], 4, "eqp") + E.handle(J.grN, 90)
          };
        }
        if (kit === "db") return { b: benchFlat(), f: both(J, (g) => E.disc(g)) };
        if (kit === "smith") return { b: benchFlat() + E.line([J.grN[0], -44], [J.grN[0], 182], "eqrail"), f: E.plate(J.grN) };
        return { b: benchFlat() + rackPost(), f: E.plate(J.grN) };
      }
    }
  };

  P.inclinePress = {
    vb: [0, 0, 240, 200],
    side: {
      frames: [
        SUP({ hip: [128, 140], T: 145, H: 145, wN: [88, 48], kwN: -1 }),
        SUP({ hip: [128, 140], T: 145, H: 145, wN: [98, 104], kwN: -1 })
      ],
      equip: function (J, kit) {
        const n = V(J.ang.T + 90, 14);
        const lo = add(J.hip, n);
        const b = E.pad(add(lo, V(J.ang.T, -8)), add(add(J.sh, n), V(J.ang.T, 16))) + E.pad(add(lo, [-4, 0]), add(lo, [34, 0])) + E.line(add(lo, [10, 3]), [lo[0] + 10, 182]) + E.line([lo[0] - 46, 140], [lo[0] - 46, 182]);
        return { b: b, f: kit === "bar" ? E.plate(J.grN) : both(J, (g) => E.disc(g)) };
      }
    },
    front: {
      frames: [
        FSEAT({ zT: .86, uL: 80, zuL: .5, lL: 84, zlL: .55 }),
        FSEAT({ zT: .86, uL: 196, zuL: .8, lL: 92 })
      ],
      equip: function (J, kit) {
        const top = J.neck[1] - 16, bot = J.pel[1] + 6;
        const b = '<rect class="padr" x="97" y="' + f1(top) + '" width="46" height="' + f1(bot - top) + '" rx="7"/>' + E.pad([88, 138], [152, 138]) + E.line([104, 141], [104, 182]) + E.line([136, 141], [136, 182]);
        return { b: b, f: kit === "bar" ? E.barF(J.grL, J.grR, 22) : E.dbl(J.grL, 0, 8) + E.dbl(J.grR, 0, 8) };
      }
    }
  };

  /* ----- triceps ----- */
  P.pushdown = {
    side: {
      frames: [st({ hip: [114, 88], T: 84, H: 88, uN: -84, lN: 25 }), st({ hip: [114, 88], T: 84, H: 88, uN: -84, lN: -86 })],
      equip: function (J, kit) {
        const a = [156, -32];
        return {
          b: E.stack(168) + E.pulley(a) + E.cable(a, J.grN),
          f: kit === "rope" ? E.rope(J.grN, ang(J.grN, a) + 180) : E.handle(J.grN, 0)
        };
      }
    }
  };

  P.skullCrusher = {
    vb: [0, 20, 240, 180],
    side: {
      frames: [SUP({ uN: 100, lN: 100 }), SUP({ uN: 100, lN: 196 })],
      equip: function (J, kit) { return { b: benchFlat(), f: kit === "db" ? both(J, (g) => E.disc(g)) : E.plate(J.grN) }; }
    }
  };

  P.overheadExtension = {
    side: {
      frames: [
        st({ hip: [116, 90], T: 64, H: 70, aN: [132, 175], aF: [94, 175], fF: -10, uN: 74, lN: 226 }),
        st({ hip: [116, 90], T: 64, H: 70, aN: [132, 175], aF: [94, 175], fF: -10, uN: 74, lN: 66 })
      ],
      kits: {
        kneel: {
          frames: [
            { hip: [118, 128], T: 66, H: 70, tN: -88, sN: 182, fN: 184, uN: 78, lN: 228 },
            { hip: [118, 128], T: 66, H: 70, tN: -88, sN: 182, fN: 184, uN: 78, lN: 70 }
          ]
        }
      },
      equip: function (J) {
        const a = [40, -24];
        return { b: E.stack(28) + E.pulley(a) + E.cable(a, J.grN), f: E.rope(J.grN, ang(J.grN, a) + 180) };
      }
    }
  };

  P.kickback = {
    side: {
      frames: [
        { hip: [92, 110], T: 12, H: 10, aN: [80, 175], kaN: 1, fN: -4, tF: -80, sF: 180, fF: 180, uF: -86, lF: -90, uN: 190, lN: -90 },
        { hip: [92, 110], T: 12, H: 10, aN: [80, 175], kaN: 1, fN: -4, tF: -80, sF: 180, fF: 180, uF: -86, lF: -90, uN: 190, lN: 188 }
      ],
      farOrder: ["tF", "sF", "fF", "uF", "lF"],
      one: true,
      equip: function (J) { return { b: E.bench(56, 168, 162, [70, 156]), f: E.disc(J.grN) }; }
    }
  };

  /* ----- biceps & forearms ----- */
  P.curl = {
    side: {
      frames: [st({ uN: -87, lN: -84 }), st({ uN: -84, lN: 76 })],
      kits: {
        conc: {
          one: true,
          frames: [
            { hip: [96, 128], T: 58, H: 40, aN: [150, 175], kaN: 1, fN: -4, uN: -84, lN: -88, uF: -40, lF: -12 },
            { hip: [96, 128], T: 58, H: 40, aN: [150, 175], kaN: 1, fN: -4, uN: -84, lN: 98, uF: -40, lF: -12 }
          ]
        }
      },
      equip: function (J, kit) {
        const g = J.grN, l = J.ang.lN;
        if (kit === "bar" || kit === "ez") return { f: E.plate(g) };
        if (kit === "hammer") return { f: both(J, (q, S) => E.dbl(q, J.ang["l" + S] + 90, 7)) };
        if (kit === "cable") return { b: E.pulley([150, 176]) + E.cable([150, 176], g), f: E.handle(g, 90) };
        if (kit === "rope") return { b: E.pulley([150, 176]) + E.cable([150, 176], g), f: E.rope(g, ang(g, [150, 176]) + 180) };
        if (kit === "plate") return { f: E.plate(add(g, V(l, 6)), 14) };
        if (kit === "conc") return { b: seat(62, 112, 140), f: E.disc(g) };
        return { f: both(J, (q) => E.disc(q)) };
      }
    }
  };

  P.preacherCurl = {
    side: {
      frames: [
        { hip: [96, 130], T: 82, H: 84, aN: [146, 175], kaN: 1, fN: -4, uN: -48, lN: -36 },
        { hip: [96, 130], T: 82, H: 84, aN: [146, 175], kaN: 1, fN: -4, uN: -48, lN: 74 }
      ],
      kits: {
        spider: {
          frames: [
            { hip: [92, 112], T: 40, H: 34, aN: [44, 175], kaN: 1, fN: -20, uN: -90, lN: -88 },
            { hip: [92, 112], T: 40, H: 34, aN: [44, 175], kaN: 1, fN: -20, uN: -90, lN: 64 }
          ]
        }
      },
      equip: function (J, kit) {
        if (kit === "spider") return { b: chestPad(J, 14, 0, -4) + E.line([96, 128], [96, 182]) + E.line([130, 96], [130, 182]), f: E.plate(J.grN) };
        const n = V(J.ang.uN - 90, 9);
        const a = add(add(J.sh, V(J.ang.uN, 6)), n), b = add(add(J.elN, V(J.ang.uN, 6)), n);
        return { b: seat(70, 116, 141) + E.line([b[0] - 4, b[1] + 4], [b[0] - 4, 182]), f: E.pad(a, b, 7) + E.plate(J.grN) };
      }
    }
  };

  P.wristCurl = {
    side: {
      frames: [
        { hip: [100, 128], T: 62, H: 40, aN: [150, 175], kaN: 1, fN: -4, uN: -84, lN: -6, hN: -68 },
        { hip: [100, 128], T: 62, H: 40, aN: [150, 175], kaN: 1, fN: -4, uN: -84, lN: -6, hN: 48 }
      ],
      equip: function (J) { return { b: seat(64, 112, 140), f: E.plate(J.grN, 11) }; }
    }
  };

  P.farmersCarry = {
    walk: true,
    side: {
      frames: [
        { hip: [118, 88], T: 90, H: 90, tN: -74, sN: -96, fN: -2, tF: -106, sF: -122, fF: -24, uN: -91, lN: -91, uF: -89, lF: -89 },
        { hip: [118, 86], T: 90, H: 90, tN: -106, sN: -122, fN: -24, tF: -74, sF: -96, fF: -2, uN: -89, lN: -89, uF: -91, lF: -91 }
      ],
      equip: function (J) { return { f: both(J, (g) => E.dbl(add(g, [0, 2]), 0, 8)) }; }
    }
  };

  /* ----- back ----- */
  P.rowBent = {
    side: {
      frames: [
        st({ hip: [96, 94], T: 28, H: 24, wN: [140, 138], kwN: -1 }),
        st({ hip: [96, 94], T: 28, H: 24, wN: [124, 100], kwN: -1 })
      ],
      kits: {
        oneArm: {
          one: true,
          frames: [
            { hip: [92, 110], T: 10, H: 8, aN: [80, 175], kaN: 1, fN: -4, tF: -80, sF: 180, fF: 180, uF: -86, lF: -90, wN: [141, 164], kwN: -1 },
            { hip: [92, 110], T: 10, H: 8, aN: [80, 175], kaN: 1, fN: -4, tF: -80, sF: 180, fF: 180, uF: -86, lF: -90, wN: [114, 118], kwN: -1 }
          ]
        },
        tbar: {
          frames: [
            { hip: [92, 118], T: 38, H: 32, aN: [62, 165], kaN: 1, fN: -4, wN: [133, 150], kwN: -1 },
            { hip: [92, 118], T: 38, H: 32, aN: [62, 165], kaN: 1, fN: -4, wN: [122, 112], kwN: -1 }
          ]
        },
        chestDb: {
          frames: [
            { hip: [92, 116], T: 38, H: 32, aN: [48, 175], kaN: 1, fN: -12, wN: [131, 152], kwN: -1 },
            { hip: [92, 116], T: 38, H: 32, aN: [48, 175], kaN: 1, fN: -12, wN: [112, 116], kwN: -1 }
          ]
        }
      },
      equip: function (J, kit) {
        if (kit === "oneArm") return { b: E.bench(56, 168, 162, [70, 156]), f: E.disc(J.grN) };
        if (kit === "tbar") {
          const piv = [214, 176], a = ang(piv, J.grN);
          return {
            b: chestPad(J, 14, 2, -2) + E.line([118, 120], [118, 182]) + E.pad([40, 172], [96, 172], 5),
            f: E.line(piv, add(J.grN, V(a, 4)), "eqbar") + E.plate(add(J.grN, V(a, -16)), 12) + E.handle(J.grN, 90)
          };
        }
        if (kit === "chestDb") return { b: chestPad(J, 14, 0, -2) + E.line([112, 112], [112, 182]) + E.line([82, 140], [82, 182]), f: E.disc(J.grN) };
        return { f: E.plate(J.grN) };
      }
    }
  };

  P.rowSeated = {
    side: {
      frames: [
        { hip: [78, 150], T: 80, H: 84, aN: [156, 163], kaN: 1, fN: 80, wN: [160, 124], kwN: -1 },
        { hip: [78, 150], T: 96, H: 94, aN: [156, 163], kaN: 1, fN: 80, wN: [110, 120], kwN: -1 }
      ],
      equip: function (J) {
        const a = [204, 132];
        return { b: E.pad([36, 163], [132, 163]) + E.line([56, 166], [56, 182]) + E.line([118, 166], [118, 182]) + E.pad([168, 148], [168, 178], 6) + E.stack(212) + E.pulley(a) + E.cable(a, J.grN), f: E.handle(J.grN, 90) };
      }
    }
  };

  P.pulldown = {
    side: {
      frames: [
        SEAT({ hip: [110, 128], T: 94, H: 94, aN: [156, 175], wN: [118, -14], kwN: -1 }),
        SEAT({ hip: [110, 128], T: 102, H: 96, aN: [156, 175], wN: [126, 74], kwN: -1 })
      ],
      equip: function (J, kit) {
        const top = [122, -44];
        const tp = add(J.knN, [-4, -13]);
        return {
          b: E.stack(170) + E.line([170, -44], top, "eqbar") + E.line([110, 182], [110, 142]) + E.line([110, 150], [170, 150]) + E.line([170, tp[1]], tp) + E.pad([86, 139], [134, 139]) + E.pulley(top) + E.cable(top, J.grN),
          f: E.pad(add(tp, [-9, 0]), add(tp, [9, 0]), 8) + (kit === "machine" ? E.handle(J.grN, 90) : E.circ(J.grN, 4, "eqp"))
        };
      }
    },
    back: {
      frames: [
        FSEAT({ uL: 125, lL: 118 }),
        FSEAT({ uL: -146, lL: 74 })
      ],
      equip: function (J, kit) {
        const c = mid(J.grL, J.grR);
        const bar = kit === "machine" ? E.handle(J.grL, 90) + E.handle(J.grR, 90) + E.line(J.grL, [70, -44], "cb") + E.line(J.grR, [170, -44], "cb") : E.barF(J.grL, J.grR, 8, false) + E.cable(c, [120, -44]);
        return { b: E.rect(52, -48, 136, 230, "frame", 4) + E.line([120, -48], [120, -44], "eqbar") + E.pad([86, 138], [154, 138]) + E.line([120, 142], [120, 182]), f: bar };
      }
    }
  };

  P.pullup = {
    side: {
      frames: [
        { hip: [118, 94], T: 92, H: 92, tN: -95, sN: 182, fN: 196, wN: [116, -20], kwN: -1 },
        { hip: [116, 44], T: 96, H: 96, tN: -95, sN: 182, fN: 196, wN: [116, -20], kwN: -1 }
      ],
      equip: function (J) {
        const pc = add(mid(J.knN, J.anN), [0, 10]);
        return {
          b: E.line([178, -34], [178, 182]) + E.line([178, -20], [116, -20]) + E.line([pc[0] + 6, pc[1] + 3], [pc[0] + 6, 182], "eqrail"),
          f: E.circ([116, -20], 3.5, "eqp") + E.pad(add(pc, [-20, 0]), add(pc, [20, 0]), 8)
        };
      }
    },
    back: {
      frames: [
        { pel: [120, 94], T: 90, tL: -95, sL: -90, zsL: .3, fL: -90, zfL: .1, wL: [80, -20], kwL: 1 },
        { pel: [120, 44], T: 90, tL: -95, sL: -90, zsL: .3, fL: -90, zfL: .1, wL: [80, -20], kwL: 1 }
      ],
      equip: function (J) {
        const pc = [120, J.anL[1] + 4];
        return { b: E.line([30, -20], [210, -20], "eqbar") + E.pad([pc[0] - 30, pc[1]], [pc[0] + 30, pc[1]], 8) };
      }
    }
  };

  P.straightArmPulldown = {
    side: {
      frames: [
        st({ hip: [110, 90], T: 72, H: 76, aN: [124, 175], uN: 52, lN: 50 }),
        st({ hip: [110, 90], T: 72, H: 76, aN: [124, 175], uN: -76, lN: -78 })
      ],
      equip: function (J) {
        const a = [178, -34];
        return { b: E.stack(190) + E.pulley(a) + E.cable(a, J.grN), f: E.circ(J.grN, 4, "eqp") };
      }
    }
  };

  P.facePull = {
    side: {
      frames: [
        st({ hip: [114, 87], T: 88, uN: 10, lN: 8 }),
        st({ hip: [114, 87], T: 88, uN: 10, zuN: -.35, lN: 70 })
      ],
      equip: function (J) {
        const a = [198, 14];
        return { b: E.stack(210) + E.pulley(a) + E.cable(a, J.grN), f: E.rope(J.grN, ang(J.grN, a) + 180) };
      }
    }
  };

  P.uprightRow = {
    side: {
      frames: [st({ uN: -84, lN: -80 }), st({ uN: 175, zuN: .35, lN: -40 })],
      equip: function (J) { const a = [142, 178]; return { b: E.pulley(a) + E.cable(a, J.grN), f: E.circ(J.grN, 4, "eqp") }; }
    },
    front: {
      frames: [FST({ uL: -78, lL: -82 }), FST({ uL: 172, lL: -40 })],
      equip: function (J) {
        const c = mid(J.grL, J.grR);
        return { b: E.pulley([120, 178]) + E.cable(c, [120, 178]), f: E.barF(J.grL, J.grR, 6, false) };
      }
    }
  };

  /* ----- abs / core ----- */
  P.crunch = {
    vb: LYING_VB,
    side: {
      frames: [
        { hip: [126, 168], T: 180, H: 180, aN: [166, 174], kaN: 1, fN: 0, ruN: -160, rlN: -12 },
        { hip: [126, 168], T: 148, H: 136, aN: [166, 174], kaN: 1, fN: 0, ruN: -160, rlN: -12 }
      ],
      kits: {
        decline: {
          vb: [0, 40, 240, 160],
          frames: [
            { hip: [138, 128], T: 198, H: 198, aN: [178, 150], kaN: 1, fN: 30, ruN: -160, rlN: -12 },
            { hip: [138, 128], T: 158, H: 146, aN: [178, 150], kaN: 1, fN: 30, ruN: -160, rlN: -12 }
          ]
        },
        abBench: {
          vb: [0, 40, 240, 160],
          frames: [
            { hip: [128, 148], T: 180, H: 180, aN: [172, 158], kaN: 1, fN: 20, ruN: -160, rlN: -12 },
            { hip: [128, 148], T: 150, H: 138, aN: [172, 158], kaN: 1, fN: 20, ruN: -160, rlN: -12 }
          ]
        },
        oblique: {
          frames: [
            { hip: [126, 168], T: 180, H: 180, aN: [166, 174], kaN: 1, fN: 0, ruN: -40, rlN: 30 },
            { hip: [126, 168], T: 146, H: 134, aN: [166, 174], kaN: 1, fN: 0, ruN: -172, rlN: -176 }
          ]
        }
      },
      equip: function (J, kit) {
        if (kit === "decline") {
          return { b: E.pad([150, 142], [58, 172]) + E.line([136, 147], [136, 182]) + E.line([74, 168], [74, 182]) + E.line([182, 158], [170, 182]), f: E.circ(add(J.anN, [2, -9]), 5.5, "eqp") };
        }
        if (kit === "abBench") return { b: E.bench(56, 170, 161, [70, 156]), f: E.circ(add(J.anN, [2, -9]), 5.5, "eqp") };
        return {};
      }
    }
  };

  P.legRaiseLying = {
    vb: LYING_VB,
    side: {
      frames: [
        { hip: [112, 168], T: 180, H: 180, tN: 6, sN: 6, fN: 80, uN: -2, lN: -2 },
        { hip: [112, 168], T: 180, H: 180, tN: 88, sN: 88, fN: 168, uN: -2, lN: -2 }
      ],
      equip: function () { return {}; }
    }
  };

  P.hangingLegRaise = {
    side: {
      frames: [
        { hip: [120, 88], T: 90, H: 90, wN: [121, -26], kwN: -1, tN: -90, sN: -88, fN: -20 },
        { hip: [122, 86], T: 98, H: 92, wN: [121, -26], kwN: -1, tN: 4, sN: -8, fN: 64 }
      ],
      equip: function () { return { b: E.line([178, -40], [178, 182]) + E.line([178, -26], [121, -26]), f: E.circ([121, -26], 3.5, "eqp") }; }
    }
  };

  P.machineCrunch = {
    side: {
      frames: [
        { hip: [100, 128], T: 96, H: 94, aN: [150, 175], kaN: 1, fN: -4, ruN: -150, rlN: -40 },
        { hip: [100, 128], T: 54, H: 40, aN: [150, 175], kaN: 1, fN: -4, ruN: -150, rlN: -40 }
      ],
      equip: function (J) {
        const n = V(J.ang.T - 90, 14);
        const a = add(add(J.sh, n), V(J.ang.T, -4)), b = add(add(J.sh, n), V(J.ang.T, -24));
        return { b: seat(70, 118, 139) + E.circ([98, 112], 4, "eqp") + E.line([98, 112], mid(a, b)), f: E.pad(a, b, 8) + E.circ(add(J.anN, [4, -8]), 5.5, "eqp") };
      }
    }
  };

  P.kneelingCrunch = {
    side: {
      frames: [
        { hip: [108, 128], T: 80, H: 82, tN: -80, sN: 182, fN: 186, ruN: -52, rlN: 128 },
        { hip: [104, 126], T: 18, H: -10, tN: -84, sN: 182, fN: 186, ruN: -52, rlN: 128 }
      ],
      equip: function (J) {
        const a = [178, -36];
        return { b: E.stack(190) + E.pulley(a) + E.cable(a, J.grN), f: E.rope(J.grN, ang(J.grN, a) + 180) };
      }
    }
  };

  P.deadBug = {
    alt: true,
    vb: [0, 40, 240, 160],
    side: {
      frames: [
        { hip: [128, 168], T: 180, H: 180, tN: 90, sN: 0, fN: 84, tF: 90, sF: 0, fF: 84, uN: 90, lN: 90, uF: 90, lF: 90 },
        { hip: [128, 168], T: 180, H: 180, tN: 90, sN: 0, fN: 84, tF: 6, sF: 6, fF: 84, uN: 170, lN: 172, uF: 90, lF: 90 },
        { hip: [128, 168], T: 180, H: 180, tN: 6, sN: 6, fN: 84, tF: 90, sF: 0, fF: 84, uN: 90, lN: 90, uF: 170, lF: 172 }
      ],
      equip: function () { return {}; }
    }
  };

  P.plank = {
    hold: true,
    vb: LYING_VB,
    side: {
      frames: [
        { hip: [112, 150], T: 9, H: 12, aN: [28, 174], kaN: -1, fN: -100, uN: -90, lN: 2 },
        { hip: [112, 148.5], T: 9.6, H: 12, aN: [28, 174], kaN: -1, fN: -100, uN: -90, lN: 2 }
      ],
      equip: function () { return {}; }
    }
  };

  P.sidePlank = {
    defaultView: "front",
    hold: true,
    vb: LYING_VB,
    front: {
      frames: [
        { pel: [114.6, 144], T: 170, H: 160, tL: -12, sL: -12, fL: -100, tR: -12, sR: -12, fR: -100, uL: -90, lL: -90, zlL: .25, uR: -25, lR: -62 },
        { pel: [114.6, 140], T: 168, H: 160, tL: -12, sL: -12, fL: -100, tR: -12, sR: -12, fR: -100, uL: -90, lL: -90, zlL: .25, uR: -25, lR: -62 }
      ],
      kits: {
        oblique: {
          hold: false,
          frames: [
            { pel: [120, 166], T: 180, H: 180, tL: -2, sL: -2, fL: -90, tR: -2, sR: -2, fR: -90, uL: 186, lL: 186, uR: 120, lR: 230 },
            { pel: [120, 166], T: 150, H: 140, tL: -2, sL: -2, fL: -90, tR: -2, sR: -2, fR: -90, uL: 186, lL: 186, uR: 120, lR: 230 }
          ]
        }
      },
      equip: function () { return {}; }
    }
  };

  P.russianTwist = {
    defaultView: "front",
    vb: [30, 50, 180, 150],
    front: {
      legsFront: true,
      frames: [
        { pel: [120, 152], T: 100, zT: .82, H: 100, tL: 122, ztL: .5, sL: -96, zsL: .55, fL: -110, tR: 58, ztR: .5, sR: -84, zsR: .55, fR: -70, wL: [86, 140], kwL: -1, wR: [96, 142], kwR: -1 },
        { pel: [120, 152], T: 80, zT: .82, H: 80, tL: 122, ztL: .5, sL: -96, zsL: .55, fL: -110, tR: 58, ztR: .5, sR: -84, zsR: .55, fR: -70, wL: [144, 142], kwL: 1, wR: [154, 140], kwR: 1 }
      ],
      equip: function () { return {}; }
    }
  };

  P.birdDog = {
    alt: true,
    vb: [0, 40, 240, 160],
    side: {
      frames: [
        { hip: [90, 128], T: 14, H: 10, tN: -90, sN: 180, fN: 182, tF: -90, sF: 180, fF: 182, uN: -90, lN: -90, uF: -90, lF: -90 },
        { hip: [90, 128], T: 14, H: 12, tN: -90, sN: 180, fN: 182, tF: 176, sF: 176, fF: 264, uN: 16, lN: 16, uF: -90, lF: -90 },
        { hip: [90, 128], T: 14, H: 12, tN: 176, sN: 176, fN: 264, tF: -90, sF: 180, fF: 182, uN: -90, lN: -90, uF: 16, lF: 16 }
      ],
      equip: function () { return {}; }
    }
  };

  /* ---------- assemble a view for one exercise ---------- */
  function viewDef(ex, viewName) {
    const pat = P[ex.p];
    if (!pat) return null;
    const v = pat[viewName] || (viewName === "back" ? pat.front : null);
    if (!v) return null;
    const kit = ex.kit || "";
    const k = (v.kits && v.kits[kit]) || {};
    let frames;
    if (k.frames && k.frames.every((f) => f.hip || f.pel)) frames = k.frames.map((f) => Object.assign({}, f));
    else frames = v.frames.map((f, i) => Object.assign({}, f, (k.frames && k.frames[i]) || {}));
    if (k.all) frames = frames.map((f) => Object.assign({}, f, k.all));
    const vb = k.vb !== undefined ? (k.vb || [0, -50, 240, 240]) : (v.vb || pat.vb || [0, -50, 240, 240]);
    return {
      kind: viewName === "side" ? "side" : "front",
      map: k.map || (viewName === "back" ? "back" : "front"),
      frames: frames, equip: v.equip, kit: kit, vb: vb,
      hold: k.hold != null ? k.hold : (v.hold != null ? v.hold : pat.hold),
      alt: pat.alt, walk: pat.walk, opt: { farOrder: v.farOrder, legsFront: v.legsFront, armsBehind: v.armsBehind, one: k.one || v.one }
    };
  }

  function views(ex) {
    const pat = P[ex.p];
    if (!pat) return [];
    const out = [];
    ["side", "front", "back"].forEach(function (n) { if (pat[n]) out.push(n); });
    // the rear-delt fly's second view is from behind
    if (ex.p === "flySeated" && ex.kit === "rear") return ["side", "back"];
    return out;
  }
  function defaultView(ex) {
    const pat = P[ex.p];
    if (ex.view) return ex.view;
    return (pat && pat.defaultView) || views(ex)[0];
  }

  function frameSVG(def, pose, mus) {
    const J = def.kind === "side" ? solveSide(pose) : solveFront(pose);
    const eq = def.equip ? def.equip(J, def.kit) || {} : {};
    const body = def.kind === "side" ? drawSide(J, mus, def.opt) : drawFront(J, mus, def.opt, def.map);
    return '<line class="gr" x1="-200" y1="182" x2="440" y2="182"/>' + '<g class="eqg">' + (eq.b || "") + "</g>" + body + '<g class="eqg">' + (eq.f || "") + "</g>";
  }

  function musFor(ex) { return { mp: ex.m || [], ms: ex.m2 || [] }; }

  /* timing: returns pose for time t (seconds) and a phase label */
  const ease = (x) => 0.5 - Math.cos(Math.PI * x) / 2;
  function sample(def, t) {
    const F = def.frames;
    let segs;
    if (def.walk) segs = [[0, 1, .75, "Step"], [1, 0, .75, "Step"]];
    else if (def.hold) segs = [[0, 1, 1.6, "Hold — breathe"], [1, 0, 1.6, "Hold — breathe"]];
    else if (def.alt) segs = [[0, 1, 1.8, "Reach"], [1, 1, .5, "Pause"], [1, 0, 1.8, "Return"], [0, 0, .4, ""], [0, 2, 1.8, "Reach"], [2, 2, .5, "Pause"], [2, 0, 1.8, "Return"], [0, 0, .4, ""]];
    else segs = [[0, 1, 2.0, "Lift · 2 sec"], [1, 1, .5, "Squeeze"], [1, 0, 2.0, "Lower · 2 sec"], [0, 0, .6, "Reset"]];
    const total = segs.reduce((a, s) => a + s[2], 0);
    let x = t % total;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      if (x <= s[2]) {
        const k = def.walk ? ease(x / s[2]) : ease(x / s[2]);
        return { pose: lerpPose(F[s[0]], F[s[1]], k), label: s[3] };
      }
      x -= s[2];
    }
    return { pose: F[0], label: "" };
  }

  function svgOpen(vb, cls) {
    return '<svg class="fig ' + (cls || "") + '" viewBox="' + vb.join(" ") + '" preserveAspectRatio="xMidYMid meet" aria-hidden="true">';
  }

  /* static thumbnail (mid-rep pose) */
  function thumb(ex, opts) {
    const vn = (opts && opts.view) || defaultView(ex);
    const def = viewDef(ex, vn);
    if (!def) return "";
    const pose = def.hold ? def.frames[0] : lerpPose(def.frames[0], def.frames[1], (opts && opts.at) != null ? opts.at : .75);
    return svgOpen(def.vb, "thumb") + frameSVG(def, pose, musFor(ex)) + "</svg>";
  }

  /* animated stage */
  function mount(el, ex, onLabel) {
    let viewName = defaultView(ex), def = viewDef(ex, viewName);
    let raf = 0, t0 = performance.now(), paused = false, pauseAt = 0, lastLabel = null;
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function draw(now) {
      const t = ((paused ? pauseAt : now) - t0) / 1000 * (reduce ? .7 : 1);
      const s = sample(def, t);
      el.innerHTML = svgOpen(def.vb, "stage") + frameSVG(def, s.pose, musFor(ex)) + "</svg>";
      if (onLabel && s.label !== lastLabel) { lastLabel = s.label; onLabel(s.label); }
    }
    function loop(now) { draw(now); raf = requestAnimationFrame(loop); }
    raf = requestAnimationFrame(loop);
    return {
      views: views(ex),
      view: () => viewName,
      setView: function (v) { viewName = v; def = viewDef(ex, v); t0 = performance.now(); },
      toggle: function () {
        paused = !paused;
        if (paused) { pauseAt = performance.now(); cancelAnimationFrame(raf); draw(pauseAt); }
        else { t0 += performance.now() - pauseAt; raf = requestAnimationFrame(loop); }
        return paused;
      },
      destroy: function () { cancelAnimationFrame(raf); }
    };
  }

  /* small front + back body diagram */
  function bodyMap(ex) {
    const base = { pel: [120, 92], T: 90, H: 90, tL: -96, sL: -91, fL: -100, uL: -104, lL: -98 };
    const mus = musFor(ex);
    const draw = (map) => drawFront(solveFront(base), mus, {}, map);
    return '<svg class="fig bodymap" viewBox="0 0 240 190" aria-hidden="true">' +
      '<g transform="translate(-58,0) scale(.82) translate(26,20)">' + draw("front") + "</g>" +
      '<g transform="translate(62,0) scale(.82) translate(26,20)">' + draw("back") + "</g>" +
      '<text class="bm-l" x="60" y="188" text-anchor="middle">Front</text><text class="bm-l" x="180" y="188" text-anchor="middle">Back</text></svg>';
  }

  return { thumb: thumb, mount: mount, views: views, defaultView: defaultView, bodyMap: bodyMap, patterns: P, viewDef: viewDef, frameSVG: frameSVG, musFor: musFor, lerpPose: lerpPose };
})();
