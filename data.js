"use strict";
/* ============================================================
   Workout Tracker data
   Every exercise below is from Venkat Madamala's own library
   (22 weekly plans, Jul 11 - Dec 3, 2026). Nothing invented.
   ============================================================ */

/* ---------- Animated mannequin patterns ----------
   Each pattern: two poses (a = start, b = end of the rep).
   The app interpolates between them in a loop.
   Pose joints: hip, knee, ankle, shoulder, elbow, wrist, neck, head.
   Optional: knee2/ankle2 (far leg), weight [x,y] override.
   kind: how the weight is drawn - "bar" (plate at hand),
         "barWide" (bar across both hands), "db" (dumbbell),
         "cable" (line from anchor to hand), "none".
   equip: static SVG for benches / machines.            */
const PATTERNS = {
  benchPress: {
    kind: "bar",
    equip: '<line x1="22" y1="112" x2="164" y2="112"/><line x1="42" y1="112" x2="42" y2="140"/><line x1="146" y1="112" x2="146" y2="140"/>',
    a: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[106,88], wrist:[122,66], neck:[131,105], head:[144,105] },
    b: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[98,94],  wrist:[122,98], neck:[131,105], head:[144,105] }
  },
  inclinePress: {
    kind: "bar",
    equip: '<line x1="26" y1="132" x2="128" y2="58"/><line x1="34" y1="118" x2="34" y2="140"/><line x1="120" y1="66" x2="132" y2="140"/>',
    a: { hip:[66,108], knee:[44,104], ankle:[32,126], shoulder:[112,80], elbow:[104,56], wrist:[124,42], neck:[120,74], head:[131,66] },
    b: { hip:[66,108], knee:[44,104], ankle:[32,126], shoulder:[112,80], elbow:[94,70],  wrist:[118,74], neck:[120,74], head:[131,66] }
  },
  overheadPress: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[84,68], wrist:[90,50],  neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[97,36], wrist:[99,18],  neck:[100,53], head:[100,41] }
  },
  lateralRaise: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[103,84], wrist:[105,106], neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[120,58], wrist:[138,56],  neck:[100,53], head:[100,41] }
  },
  frontRaise: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[104,84], wrist:[106,106], neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[122,62], wrist:[140,62],  neck:[100,53], head:[100,41] }
  },
  flyLying: {
    kind: "db",
    equip: '<line x1="22" y1="112" x2="164" y2="112"/><line x1="42" y1="112" x2="42" y2="140"/><line x1="146" y1="112" x2="146" y2="140"/>',
    a: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[116,80], wrist:[122,58], neck:[131,105], head:[144,105] },
    b: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[100,88], wrist:[92,72],  neck:[131,105], head:[144,105] }
  },
  flySeated: {
    kind: "db",
    equip: '<line x1="70" y1="104" x2="118" y2="104"/><line x1="80" y1="104" x2="80" y2="140"/><line x1="76" y1="52" x2="76" y2="104"/>',
    a: { hip:[88,100], knee:[112,102], ankle:[112,128], shoulder:[88,60], elbow:[108,62], wrist:[132,64], neck:[88,54], head:[88,41] },
    b: { hip:[88,100], knee:[112,102], ankle:[112,128], shoulder:[88,60], elbow:[100,64], wrist:[109,66], neck:[88,54], head:[88,41] }
  },
  flyStanding: {
    kind: "cable", anchor: [168,16],
    equip: '<line x1="168" y1="8" x2="168" y2="140"/>',
    a: { hip:[96,92], knee:[99,116], ankle:[96,140], knee2:[108,118], ankle2:[116,140], shoulder:[104,58], elbow:[120,44], wrist:[140,28], neck:[105,52], head:[107,40] },
    b: { hip:[96,92], knee:[99,116], ankle:[96,140], knee2:[108,118], ankle2:[116,140], shoulder:[104,58], elbow:[112,78], wrist:[118,104], neck:[105,52], head:[107,40] }
  },
  pushdown: {
    kind: "cable", anchor: [150,26],
    equip: '<line x1="150" y1="10" x2="150" y2="140"/><line x1="138" y1="10" x2="162" y2="10"/>',
    a: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[105,84], wrist:[124,84],  neck:[100,53], head:[100,41] },
    b: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[105,84], wrist:[112,110], neck:[100,53], head:[100,41] }
  },
  skullCrusher: {
    kind: "db",
    equip: '<line x1="22" y1="112" x2="164" y2="112"/><line x1="42" y1="112" x2="42" y2="140"/><line x1="146" y1="112" x2="146" y2="140"/>',
    a: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[120,76], wrist:[120,50], neck:[131,105], head:[144,105] },
    b: { hip:[72,105], knee:[48,100], ankle:[34,124], shoulder:[122,105], elbow:[120,76], wrist:[103,66], neck:[131,105], head:[144,105] }
  },
  overheadExtension: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[94,32], wrist:[82,52],  neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[94,32], wrist:[100,12], neck:[100,53], head:[100,41] }
  },
  kickback: {
    kind: "db",
    equip: "",
    a: { hip:[86,84], knee:[90,112], ankle:[94,140], shoulder:[114,64], elbow:[120,70], wrist:[106,94],  neck:[120,60], head:[131,54] },
    b: { hip:[86,84], knee:[90,112], ankle:[94,140], shoulder:[114,64], elbow:[120,70], wrist:[142,64],  neck:[120,60], head:[131,54] }
  },
  curl: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[104,86], wrist:[106,110], neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[104,86], wrist:[118,60],  neck:[100,53], head:[100,41] }
  },
  preacherCurl: {
    kind: "db",
    equip: '<line x1="66" y1="104" x2="112" y2="104"/><line x1="76" y1="104" x2="76" y2="140"/><line x1="106" y1="68" x2="134" y2="100"/>',
    a: { hip:[88,100], knee:[112,104], ankle:[112,130], shoulder:[90,60], elbow:[118,84], wrist:[136,100], neck:[90,54], head:[90,41] },
    b: { hip:[88,100], knee:[112,104], ankle:[112,130], shoulder:[90,60], elbow:[118,84], wrist:[112,56],  neck:[90,54], head:[90,41] }
  },
  rowBent: {
    kind: "bar",
    equip: "",
    a: { hip:[84,82], knee:[88,110], ankle:[92,138], shoulder:[116,62], elbow:[110,82], wrist:[108,108], neck:[122,58], head:[133,52] },
    b: { hip:[84,82], knee:[88,110], ankle:[92,138], shoulder:[116,62], elbow:[130,66], wrist:[102,78],  neck:[122,58], head:[133,52] }
  },
  rowSeated: {
    kind: "cable", anchor: [168,84],
    equip: '<line x1="60" y1="106" x2="126" y2="106"/><line x1="126" y1="88" x2="126" y2="124"/><line x1="168" y1="30" x2="168" y2="140"/>',
    a: { hip:[82,100], knee:[108,102], ankle:[124,114], shoulder:[82,60], elbow:[78,82],  wrist:[116,82], neck:[82,54], head:[82,41] },
    b: { hip:[82,100], knee:[108,102], ankle:[124,114], shoulder:[82,60], elbow:[60,76],  wrist:[86,80],  neck:[82,54], head:[82,41] }
  },
  pulldown: {
    kind: "barWide",
    equip: '<line x1="62" y1="106" x2="118" y2="106"/><line x1="76" y1="106" x2="76" y2="140"/><line x1="30" y1="8" x2="170" y2="8"/>',
    a: { hip:[96,104], knee:[116,106], ankle:[112,132], shoulder:[96,62], elbow:[76,38], wrist:[66,14],  neck:[96,56], head:[96,43] },
    b: { hip:[96,104], knee:[116,106], ankle:[112,132], shoulder:[96,62], elbow:[82,74], wrist:[94,42],  neck:[96,56], head:[96,43] }
  },
  pullup: {
    kind: "none",
    equip: '<line x1="36" y1="16" x2="164" y2="16"/><line x1="44" y1="16" x2="44" y2="44"/><line x1="156" y1="16" x2="156" y2="44"/>',
    a: { hip:[100,102], knee:[100,124], ankle:[100,148], shoulder:[100,64], elbow:[97,42], wrist:[100,18], neck:[100,58], head:[100,49] },
    b: { hip:[100,80],  knee:[100,102], ankle:[100,126], shoulder:[100,42], elbow:[76,50], wrist:[100,18], neck:[100,37], head:[100,28] }
  },
  straightArmPulldown: {
    kind: "cable", anchor: [152,22],
    equip: '<line x1="152" y1="10" x2="152" y2="140"/><line x1="140" y1="10" x2="164" y2="10"/>',
    a: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[118,42], wrist:[138,26],  neck:[100,53], head:[100,41] },
    b: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[107,82], wrist:[110,106], neck:[100,53], head:[100,41] }
  },
  facePull: {
    kind: "cable", anchor: [154,50],
    equip: '<line x1="154" y1="10" x2="154" y2="140"/>',
    a: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[112,56], wrist:[140,52], neck:[100,53], head:[100,41] },
    b: { hip:[98,92], knee:[99,116], ankle:[99,140], shoulder:[100,58], elbow:[82,42],  wrist:[102,48], neck:[100,53], head:[100,41] }
  },
  uprightRow: {
    kind: "bar",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[100,86], wrist:[103,108], neck:[100,53], head:[100,41] },
    b: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[124,56], wrist:[105,68],  neck:[100,53], head:[100,41] }
  },
  squat: {
    kind: "bar",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], shoulder:[100,58], elbow:[94,76], wrist:[110,50], neck:[100,53], head:[100,41], weight:[108,54] },
    b: { hip:[94,110], knee:[114,116], ankle:[100,140], shoulder:[106,64], elbow:[100,82], wrist:[114,58], neck:[106,59], head:[107,47], weight:[112,60] }
  },
  legPress: {
    kind: "none",
    equip: '<line x1="140" y1="34" x2="154" y2="112"/><line x1="52" y1="104" x2="96" y2="104"/><line x1="62" y1="104" x2="62" y2="140"/><line x1="52" y1="78" x2="52" y2="104"/>',
    a: { hip:[74,98], knee:[106,82], ankle:[140,66], shoulder:[60,74], elbow:[66,96], wrist:[78,102], neck:[56,68], head:[47,59] },
    b: { hip:[74,98], knee:[88,64],  ankle:[138,68], shoulder:[60,74], elbow:[66,96], wrist:[78,102], neck:[56,68], head:[47,59] }
  },
  legExtension: {
    kind: "none",
    equip: '<line x1="66" y1="102" x2="116" y2="102"/><line x1="76" y1="102" x2="76" y2="140"/><line x1="80" y1="54" x2="80" y2="102"/>',
    a: { hip:[88,98], knee:[112,100], ankle:[112,128], shoulder:[88,58], elbow:[90,82], wrist:[94,102], neck:[88,52], head:[88,40] },
    b: { hip:[88,98], knee:[112,100], ankle:[142,94],  shoulder:[88,58], elbow:[90,82], wrist:[94,102], neck:[88,52], head:[88,40] }
  },
  legCurlSeated: {
    kind: "none",
    equip: '<line x1="66" y1="102" x2="116" y2="102"/><line x1="76" y1="102" x2="76" y2="140"/><line x1="80" y1="54" x2="80" y2="102"/>',
    a: { hip:[88,98], knee:[112,100], ankle:[116,128], shoulder:[88,58], elbow:[90,82], wrist:[94,102], neck:[88,52], head:[88,40] },
    b: { hip:[88,98], knee:[112,100], ankle:[94,126],  shoulder:[88,58], elbow:[90,82], wrist:[94,102], neck:[88,52], head:[88,40] }
  },
  legCurlLying: {
    kind: "none",
    equip: '<line x1="24" y1="110" x2="166" y2="110"/><line x1="40" y1="110" x2="40" y2="140"/><line x1="150" y1="110" x2="150" y2="140"/>',
    a: { hip:[98,104], knee:[126,104], ankle:[154,106], shoulder:[58,104], elbow:[66,112], wrist:[82,112], neck:[50,104], head:[38,104] },
    b: { hip:[98,104], knee:[126,104], ankle:[130,74],  shoulder:[58,104], elbow:[66,112], wrist:[82,112], neck:[50,104], head:[38,104] }
  },
  hinge: {
    kind: "bar",
    equip: "",
    a: { hip:[98,90], knee:[100,114], ankle:[100,138], shoulder:[100,56], elbow:[102,82], wrist:[104,104], neck:[100,51], head:[101,39] },
    b: { hip:[82,84], knee:[90,110],  ankle:[96,138],  shoulder:[120,70], elbow:[118,94], wrist:[116,120], neck:[126,66], head:[137,60] }
  },
  lunge: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], knee2:[99,118], ankle2:[97,140], shoulder:[100,58], elbow:[102,84], wrist:[104,106], neck:[100,53], head:[100,41] },
    b: { hip:[98,102], knee:[122,106], ankle:[126,138], knee2:[82,118], ankle2:[66,138], shoulder:[100,64], elbow:[102,88], wrist:[104,108], neck:[100,59], head:[100,47] }
  },
  calfRaiseStanding: {
    kind: "none",
    equip: '<rect x="82" y="132" width="38" height="8"/><line x1="84" y1="46" x2="118" y2="46"/>',
    a: { hip:[100,94], knee:[100,116], ankle:[100,132], shoulder:[100,60], elbow:[102,84], wrist:[104,104], neck:[100,55], head:[100,43] },
    b: { hip:[100,86], knee:[100,108], ankle:[100,126], shoulder:[100,52], elbow:[102,78], wrist:[104,98],  neck:[100,47], head:[100,35] }
  },
  calfRaiseSeated: {
    kind: "none",
    equip: '<line x1="66" y1="100" x2="118" y2="100"/><line x1="76" y1="100" x2="76" y2="140"/><rect x="98" y="86" width="26" height="7"/>',
    a: { hip:[88,96], knee:[110,96], ankle:[110,124], shoulder:[88,56], elbow:[92,78], wrist:[100,94], neck:[88,50], head:[88,38] },
    b: { hip:[88,92], knee:[110,92], ankle:[110,118], shoulder:[88,52], elbow:[92,74], wrist:[100,90], neck:[88,46], head:[88,34] }
  },
  gluteBridge: {
    kind: "db",
    equip: "",
    a: { hip:[82,118], knee:[110,100], ankle:[126,124], shoulder:[50,120], elbow:[58,126], wrist:[72,126], neck:[44,120], head:[32,120], weight:[82,110] },
    b: { hip:[82,94],  knee:[110,98],  ankle:[126,124], shoulder:[50,120], elbow:[58,126], wrist:[72,126], neck:[44,120], head:[32,120], weight:[82,86] }
  },
  crunch: {
    kind: "none",
    equip: "",
    a: { hip:[90,120], knee:[116,104], ankle:[132,124], shoulder:[54,118], elbow:[70,104], wrist:[84,96],  neck:[48,117], head:[37,115] },
    b: { hip:[90,120], knee:[116,104], ankle:[132,124], shoulder:[62,100], elbow:[76,88],  wrist:[88,84],  neck:[56,98],  head:[46,93] }
  },
  legRaiseLying: {
    kind: "none",
    equip: "",
    a: { hip:[86,120], knee:[116,118], ankle:[146,116], shoulder:[52,120], elbow:[64,126], wrist:[82,126], neck:[46,120], head:[34,120] },
    b: { hip:[86,120], knee:[110,86],  ankle:[122,54],  shoulder:[52,120], elbow:[64,126], wrist:[82,126], neck:[46,120], head:[34,120] }
  },
  hangingLegRaise: {
    kind: "none",
    equip: '<line x1="36" y1="16" x2="164" y2="16"/><line x1="44" y1="16" x2="44" y2="44"/><line x1="156" y1="16" x2="156" y2="44"/>',
    a: { hip:[100,100], knee:[100,122], ankle:[100,146], shoulder:[100,62], elbow:[98,40], wrist:[100,18], neck:[100,56], head:[100,47] },
    b: { hip:[100,100], knee:[120,102], ankle:[144,106], shoulder:[100,62], elbow:[98,40], wrist:[100,18], neck:[100,56], head:[100,47] }
  },
  plank: {
    kind: "none",
    equip: "",
    a: { hip:[102,98], knee:[130,106], ankle:[154,114], shoulder:[56,94], elbow:[56,114], wrist:[70,116], neck:[50,90], head:[39,86] },
    b: { hip:[102,101], knee:[130,108], ankle:[154,115], shoulder:[56,94], elbow:[56,114], wrist:[70,116], neck:[50,90], head:[39,86] }
  },
  sidePlank: {
    kind: "none",
    equip: "",
    a: { hip:[104,92], knee:[132,100], ankle:[156,108], shoulder:[60,88], elbow:[60,112], wrist:[72,114], neck:[54,84], head:[43,79] },
    b: { hip:[104,95], knee:[132,102], ankle:[156,109], shoulder:[60,88], elbow:[60,112], wrist:[72,114], neck:[54,84], head:[43,79] }
  },
  russianTwist: {
    kind: "db",
    equip: "",
    a: { hip:[90,114], knee:[114,104], ankle:[128,120], shoulder:[86,72], elbow:[100,82], wrist:[120,80], neck:[85,66], head:[84,53] },
    b: { hip:[90,114], knee:[114,104], ankle:[128,120], shoulder:[88,70], elbow:[98,74],  wrist:[106,62], neck:[87,64], head:[86,51] }
  },
  deadBug: {
    kind: "none",
    equip: "",
    a: { hip:[88,118], knee:[104,86], ankle:[126,90],  shoulder:[54,118], elbow:[60,92],  wrist:[58,68],  neck:[48,118], head:[36,118] },
    b: { hip:[88,118], knee:[122,104], ankle:[152,108], shoulder:[54,118], elbow:[44,100], wrist:[26,92],  neck:[48,118], head:[36,118] }
  },
  birdDog: {
    kind: "none",
    equip: "",
    a: { hip:[98,90], knee:[98,114], ankle:[112,124], shoulder:[64,90], elbow:[64,110], wrist:[64,124], neck:[58,88], head:[46,84] },
    b: { hip:[98,90], knee:[116,90], ankle:[142,88],  shoulder:[64,90], elbow:[48,84],  wrist:[30,80],  neck:[58,88], head:[46,84] }
  },
  kneelingCrunch: {
    kind: "cable", anchor: [140,16],
    equip: '<line x1="140" y1="8" x2="140" y2="140"/>',
    a: { hip:[94,102], knee:[94,128], ankle:[110,134], shoulder:[94,62], elbow:[86,42], wrist:[102,26], neck:[94,56], head:[94,43] },
    b: { hip:[94,102], knee:[94,128], ankle:[110,134], shoulder:[104,78], elbow:[94,60], wrist:[108,44], neck:[107,72], head:[111,83] }
  },
  machineCrunch: {
    kind: "none",
    equip: '<line x1="66" y1="104" x2="118" y2="104"/><line x1="76" y1="104" x2="76" y2="140"/><line x1="78" y1="50" x2="78" y2="104"/>',
    a: { hip:[88,100], knee:[112,102], ankle:[112,128], shoulder:[88,58], elbow:[96,78], wrist:[104,92],  neck:[88,52], head:[88,40] },
    b: { hip:[88,100], knee:[112,102], ankle:[112,128], shoulder:[96,72], elbow:[102,88], wrist:[108,100], neck:[95,66], head:[96,55] }
  },
  wristCurl: {
    kind: "db",
    equip: '<line x1="66" y1="102" x2="118" y2="102"/><line x1="76" y1="102" x2="76" y2="140"/>',
    a: { hip:[88,98], knee:[114,100], ankle:[114,126], shoulder:[88,58], elbow:[110,92], wrist:[128,92], neck:[88,52], head:[88,40] },
    b: { hip:[88,98], knee:[114,100], ankle:[114,126], shoulder:[88,58], elbow:[110,92], wrist:[126,78], neck:[88,52], head:[88,40] }
  },
  farmersCarry: {
    kind: "db",
    equip: "",
    a: { hip:[100,92], knee:[101,116], ankle:[101,140], knee2:[99,118], ankle2:[97,140], shoulder:[100,58], elbow:[102,84], wrist:[104,106], neck:[100,53], head:[100,41] },
    b: { hip:[100,90], knee:[103,114], ankle:[105,138], knee2:[97,120], ankle2:[95,140], shoulder:[100,56], elbow:[102,82], wrist:[104,104], neck:[100,51], head:[100,39] }
  }
};

/* ---------- Exercise library ----------
   m = muscle group (one of the 11), p = mannequin pattern.
   wk/anchor override how the weight is drawn.
   setup / steps / key (the numbers that matter) / mistakes. */
const EXERCISES = {
  /* ----- Legs + Shoulders ----- */
  "Barbell back squat": { m:"Quads", p:"squat", wk:"bar",
    setup:"Bar on your upper back (not your neck), feet shoulder-width, toes turned out slightly.",
    steps:["Unrack and take two steps back, brace your core.","Sit your hips down and back, knees tracking over your toes.","Drive up through your whole foot, chest tall."],
    key:"Thighs at least parallel to the floor — the deeper you go with control, the harder the quads work. Keep the bar over the middle of your foot.",
    mistakes:["Knees caving inward on the way up","Heels lifting off the floor","Rounding the lower back at the bottom"] },
  "Leg press": { m:"Quads", p:"legPress",
    setup:"Sit with your back flat against the pad, feet shoulder-width on the middle of the platform.",
    steps:["Release the safeties and lower the platform under control.","Stop when your knees are at about 90 degrees.","Push through your whole foot to extend, without locking the knees hard."],
    key:"Feet higher on the platform = more glutes/hamstrings; feet lower = more quads. Never let your lower back curl off the pad at the bottom.",
    mistakes:["Locking knees out violently at the top","Half reps — not lowering deep enough","Lower back rounding off the pad"] },
  "Lying leg curl": { m:"Hamstrings", p:"legCurlLying",
    setup:"Lie face down, pad just above your heels, knees at the edge of the bench.",
    steps:["Curl your heels up toward your glutes.","Squeeze the hamstrings at the top for a second.","Lower slowly until your legs are almost straight."],
    key:"This trains the hamstrings' knee-bending job. Full stretch at the bottom, full squeeze at the top — don't swing the weight.",
    mistakes:["Hips lifting off the bench","Using momentum to throw the weight up","Cutting the range of motion short"] },
  "Dumbbell glute bridge": { m:"Glutes", p:"gluteBridge",
    setup:"Lie on your back, knees bent, feet flat close to your glutes. Rest a dumbbell across your hips.",
    steps:["Push through your heels and lift your hips.","Squeeze your glutes hard at the top, ribs down.","Lower slowly until your hips nearly touch the floor."],
    key:"Top position: knees, hips and shoulders in one straight line. This is the one direct glute exercise in Venkat's whole library — make every rep count.",
    mistakes:["Arching the lower back instead of using the glutes","Pushing through the toes","Rushing the lowering phase"] },
  "Standing calf raise machine": { m:"Calves", p:"calfRaiseStanding",
    setup:"Shoulders under the pads, balls of your feet on the edge of the step, legs straight.",
    steps:["Lower your heels below the step for a full stretch.","Push up onto your toes as high as you can.","Pause at the top, lower slowly."],
    key:"Straight knees = mostly the gastrocnemius (the visible diamond-shaped calf muscle). Pause 1 second at the top and bottom of every rep.",
    mistakes:["Bouncing out of the stretch","Bending the knees during the set","Short, rushed reps"] },
  "Seated dumbbell shoulder press": { m:"Shoulders", p:"overheadPress", wk:"db",
    setup:"Sit tall on a bench with back support, a dumbbell in each hand at shoulder height, palms forward.",
    steps:["Press both dumbbells up until your arms are nearly straight.","Keep your ribs down — don't lean back.","Lower under control to ear level."],
    key:"Dumbbells at shoulder height to full extension overhead. The front deltoid does most of the work here — it also gets hit by every chest press.",
    mistakes:["Arching the back to push the weight up","Clanking the dumbbells together at the top","Lowering only halfway"] },
  "Dumbbell lateral raise": { m:"Shoulders", p:"lateralRaise", wk:"db",
    setup:"Stand tall, a light dumbbell in each hand at your sides, slight bend in the elbows.",
    steps:["Raise your arms out to the sides, leading with your elbows.","Stop when your arms are at shoulder height.","Lower slowly — take 2-3 seconds down."],
    key:"Arms stop at shoulder height, no higher. This builds the side deltoid — the head that makes shoulders look wide. Go lighter than you think.",
    mistakes:["Swinging the body to lift the weight","Raising the dumbbells above shoulder height","Shrugging the weight up with the traps"] },
  "Rear-delt machine fly": { m:"Shoulders", p:"flySeated", wk:"db",
    setup:"Sit facing the pad on the pec deck, chest against it, handles at shoulder height.",
    steps:["Push the handles back in an arc, opening your arms wide.","Squeeze your shoulder blades at the back.","Return slowly to the stretch."],
    key:"This trains the rear deltoid — the head people forget most. Keep a slight bend in the elbows and think 'elbows back', not 'hands back'.",
    mistakes:["Using so much weight the traps take over","Jerking the handles back","Letting the weight stack slam on the return"] },
  "Hack squat": { m:"Quads", p:"legPress",
    setup:"Back and shoulders against the pads, feet shoulder-width on the platform.",
    steps:["Release the safeties and lower by bending your knees.","Go as deep as you can with your back staying on the pad.","Drive up through your whole foot."],
    key:"Like a leg press but more upright — a pure quad builder. Keep your whole back glued to the pad through the whole rep.",
    mistakes:["Knees collapsing inward","Coming up on your toes","Stopping well short of depth"] },
  "Leg extension": { m:"Quads", p:"legExtension",
    setup:"Sit with the pad on your shins just above the ankles, knees at the edge of the seat.",
    steps:["Straighten your legs until your knees are fully extended.","Squeeze the quads hard at the top.","Lower slowly to the full stretch."],
    key:"The quads' only job is straightening the knee — this isolates exactly that. Control the way down; don't let the weight drop.",
    mistakes:["Kicking the weight up with momentum","Not reaching full extension","Lifting your hips off the seat"] },
  "Dumbbell Romanian deadlift": { m:"Hamstrings", p:"hinge", wk:"db",
    setup:"Stand tall holding dumbbells in front of your thighs, feet hip-width, knees soft.",
    steps:["Push your hips back, sliding the dumbbells down the front of your legs.","Keep your back flat until you feel a deep hamstring stretch.","Drive your hips forward to stand tall and squeeze your glutes."],
    key:"This trains the hamstrings' hip job (the opposite of the leg curl). Dumbbells stay touching your legs the whole way; stop when your hips can't go back further — usually mid-shin.",
    mistakes:["Rounding the lower back","Bending the knees into a squat","Letting the dumbbells drift away from the legs"] },
  "Walking lunges": { m:"Quads", p:"lunge", wk:"db",
    setup:"Stand tall, dumbbells at your sides (or bodyweight), space to walk ahead.",
    steps:["Take a long step forward and lower your back knee toward the floor.","Keep your torso tall and front knee tracking over your toes.","Push through the front foot and step straight into the next lunge."],
    key:"Both knees at about 90 degrees at the bottom. Lunges hit quads and glutes together — take a long enough step that your front shin stays near vertical.",
    mistakes:["Front knee caving inward","Leaning the torso far forward","Steps so short the front knee shoots past the toes"] },
  "Seated calf raise machine": { m:"Calves", p:"calfRaiseSeated",
    setup:"Sit with the pads on your knees, balls of your feet on the step, knees bent at 90 degrees.",
    steps:["Lower your heels for a full stretch.","Push up onto your toes as high as possible.","Pause at the top, lower slowly."],
    key:"Bent knees shift the work to the soleus, the deep calf muscle under the gastrocnemius. Pair this with standing calf raises to train both calf muscles.",
    mistakes:["Bouncing the weight on your knees","Tiny range of motion","Rushing through the set"] },
  "Machine shoulder press": { m:"Shoulders", p:"overheadPress", wk:"db",
    setup:"Adjust the seat so the handles start at shoulder height, back flat on the pad.",
    steps:["Press the handles up until your arms are nearly straight.","Keep your back pressed into the pad.","Lower slowly back to shoulder height."],
    key:"Handles start at shoulder height — set the seat before you start. The machine fixes the path, so focus on pressing hard and controlling the return.",
    mistakes:["Seat too low so the handles start below the shoulders","Arching off the pad","Half reps at the bottom"] },
  "Seated dumbbell lateral raise": { m:"Shoulders", p:"lateralRaise", wk:"db",
    setup:"Sit on the edge of a bench, dumbbells at your sides, slight bend in the elbows.",
    steps:["Raise your arms out to the sides, leading with the elbows.","Stop at shoulder height.","Lower slowly."],
    key:"Seated takes the body swing out of the lateral raise — same shoulder-height target, stricter form. The side deltoid builds shoulder width.",
    mistakes:["Leaning back to swing the weight","Going above shoulder height","Dropping the dumbbells down fast"] },
  "Cable face pull": { m:"Shoulders", p:"facePull",
    setup:"Cable at face height with a rope attachment. Stand back so there's tension at arm's length.",
    steps:["Pull the rope toward your face, splitting it either side of your head.","Keep your elbows high, thumbs pointing back.","Return slowly to full stretch."],
    key:"Elbows finish high and wide, hands beside your ears. This trains the rear deltoids and the small shoulder stabilisers — key for healthy shoulders with all the pressing in this plan.",
    mistakes:["Pulling to the chest instead of the face","Elbows dropping low","Leaning back to use body weight"] },

  /* ----- Chest + Triceps ----- */
  "Barbell bench press": { m:"Chest", p:"benchPress", wk:"bar",
    setup:"Lie on the bench, eyes under the bar, feet flat on the floor, shoulder blades pinched into the bench.",
    steps:["Unrack and hold the bar over your chest with straight arms.","Lower the bar to your mid-chest, elbows at about 45-75 degrees from your body.","Press up until your arms are straight."],
    key:"Grip: hands just outside shoulder width, bar touching mid-chest on every rep. Lower for 2 seconds, press hard. Keep your whole back tight on the bench.",
    mistakes:["Bouncing the bar off the chest","Elbows flaring straight out to 90 degrees","Lifting the hips off the bench"] },
  "Incline dumbbell press": { m:"Chest", p:"inclinePress", wk:"db",
    setup:"Set the bench to an incline of 30-45 degrees. Dumbbells at shoulder height, palms forward.",
    steps:["Press the dumbbells up and slightly together.","Lower slowly until you feel a stretch across your upper chest.","Keep your back pressed into the bench."],
    key:"Bench angle 30-45 degrees — steeper than 45 turns it into a shoulder press. This targets the upper chest, the part flat pressing misses.",
    mistakes:["Bench set too steep (shoulders take over)","Dropping the dumbbells deep and loose at the bottom","Banging the dumbbells together at the top"] },
  "Pec deck fly": { m:"Chest", p:"flySeated", wk:"db",
    setup:"Sit with your back on the pad, handles at chest height, arms open with a slight elbow bend.",
    steps:["Bring the handles together in a wide arc in front of your chest.","Squeeze your chest hard when the handles meet.","Open back up slowly to a stretch."],
    key:"Keep the same slight elbow bend through the whole rep — think 'hugging a tree'. The squeeze in the middle is the point of the exercise.",
    mistakes:["Straightening and bending the arms like a press","Letting the stack slam back","Shoulders rolling forward at the squeeze"] },
  "Cable rope pushdown": { m:"Triceps", p:"pushdown",
    setup:"Cable high with a rope. Stand close, elbows pinned at your sides, grip the rope ends.",
    steps:["Push the rope down until your arms are fully straight.","Split the rope ends apart at the bottom.","Let the rope rise back up only until your forearms are parallel to the floor."],
    key:"Elbows stay locked at your sides — only the forearms move. The triceps' job is straightening the elbow; full lockout on every rep.",
    mistakes:["Elbows swinging forward and back","Leaning over the rope to push with body weight","Not fully straightening the arms"] },
  "EZ-bar skull crusher": { m:"Triceps", p:"skullCrusher", wk:"bar",
    setup:"Lie on a bench holding the EZ bar above your chest, hands on the angled grips.",
    steps:["Keeping your upper arms vertical, bend your elbows to lower the bar toward your forehead.","Stop just above your forehead.","Extend your elbows to press the bar back up."],
    key:"Upper arms stay vertical and still — only the forearms move. Lower the bar to just above your forehead, not behind your head.",
    mistakes:["Elbows flaring out wide","Upper arms rocking back and forth","Dropping the bar down too fast"] },
  "Overhead cable rope extension": { m:"Triceps", p:"overheadExtension",
    setup:"Cable low or mid-height with a rope. Face away from the machine, rope behind your head, elbows up by your ears.",
    steps:["Extend your arms up and forward until straight.","Keep your elbows pointing forward and close together.","Lower slowly until you feel a deep triceps stretch."],
    key:"Arms overhead is the only way to fully stretch the triceps' long head — the biggest of the three heads. Keep the elbows in; don't let them flare.",
    mistakes:["Elbows flaring wide","Arching the back as you extend","Cutting the stretch short at the bottom"] },
  "Machine chest press": { m:"Chest", p:"benchPress", wk:"bar",
    setup:"Adjust the seat so the handles are at mid-chest height, back flat on the pad.",
    steps:["Press the handles forward until your arms are nearly straight.","Squeeze your chest at the front.","Return slowly until you feel a stretch."],
    key:"Handles at mid-chest — set the seat height first. Same pushing job as the bench press, with the machine guiding the path.",
    mistakes:["Seat set so handles are at neck height","Shoulders shrugging up during the press","Letting the weight slam back"] },
  "Dumbbell fly": { m:"Chest", p:"flyLying", wk:"db",
    setup:"Lie on a flat bench, dumbbells above your chest, palms facing each other, slight bend in the elbows.",
    steps:["Open your arms wide in an arc, keeping the elbow bend fixed.","Lower until you feel a good chest stretch.","Bring the dumbbells back together over your chest."],
    key:"Same elbow angle from start to finish — imagine hugging a big barrel. Go lighter than your presses; the stretch position is where the chest works hardest.",
    mistakes:["Bending and straightening the arms like a press","Lowering the dumbbells too deep and straining the shoulder","Using dumbbells so heavy the form breaks"] },
  "Cable crossover": { m:"Chest", p:"flyStanding",
    setup:"Both cables set high, one handle in each hand. Step forward into a staggered stance, lean slightly forward.",
    steps:["Sweep the handles down and together in an arc in front of your waist.","Squeeze your chest when the hands meet.","Return slowly to the stretch with control."],
    key:"Slight fixed bend in the elbows throughout. Hands meet in front of your waist — that low finish is what makes the crossover different from a fly.",
    mistakes:["Turning it into a press by bending the elbows a lot","Standing too upright so the cables pull you back","Letting the weight yank your arms back"] },
  "Close-grip bench press": { m:"Triceps", p:"benchPress", wk:"bar",
    setup:"Lie on the bench like a normal bench press, but grip the bar at shoulder width.",
    steps:["Lower the bar to your lower chest, elbows close to your body.","Press up until your arms are straight.","Keep your shoulder blades pinched into the bench."],
    key:"Grip at shoulder width — narrower stresses the wrists without adding triceps work. Elbows track close to the ribs, which shifts work from chest to triceps.",
    mistakes:["Grip far too narrow, hurting the wrists","Elbows flaring out wide","Bouncing the bar off the chest"] },
  "Dumbbell skull crusher": { m:"Triceps", p:"skullCrusher", wk:"db",
    setup:"Lie on a bench, a dumbbell in each hand above your chest, palms facing each other.",
    steps:["Keeping your upper arms vertical, lower the dumbbells beside your ears.","Extend your elbows to press them back up.","Keep your elbows pointing at the ceiling throughout."],
    key:"Upper arms vertical and still — only the forearms move. Dumbbells pass beside your ears, not over your face.",
    mistakes:["Elbows drifting apart","Upper arms tipping back","Rushing the lowering phase"] },
  "Dumbbell kickback": { m:"Triceps", p:"kickback", wk:"db",
    setup:"Hinge forward with a flat back (other hand on a bench if you like), upper arm parallel to the floor, elbow bent 90 degrees.",
    steps:["Keeping the upper arm still, straighten your elbow to swing the dumbbell back.","Squeeze the triceps when the arm is straight.","Lower slowly to 90 degrees."],
    key:"The upper arm never moves — it stays parallel to the floor. If your elbow drops, the triceps stop working. Use a light weight and a hard squeeze.",
    mistakes:["Swinging the whole arm from the shoulder","Elbow dropping below parallel","Using momentum instead of squeezing"] }
};

/* ---------- Exercise library, part 2 (merged in) ---------- */
Object.assign(EXERCISES, {
  /* ----- Back + Biceps + Forearms ----- */
  "Wide-grip lat pulldown": { m:"Back", p:"pulldown",
    setup:"Sit at the pulldown, thighs under the pads, grip the bar wide — well outside your shoulders.",
    steps:["Pull the bar down to your upper chest, driving your elbows down and back.","Squeeze your shoulder blades together at the bottom.","Let the bar rise slowly to a full stretch."],
    key:"Pulling down from above builds the lats — the wide 'wings' that give the back its V shape. Chest up, slight lean back, bar to upper chest (not behind the neck).",
    mistakes:["Pulling the bar behind the neck","Swinging the torso to yank the weight down","Using a grip so wide the range is tiny"] },
  "Seated cable row": { m:"Back", p:"rowSeated",
    setup:"Sit tall, feet on the plates, knees slightly bent, grip the handle with arms extended.",
    steps:["Pull the handle to your stomach, driving your elbows back.","Squeeze your shoulder blades together hard.","Extend your arms back out slowly, keeping your torso still."],
    key:"Pulling in toward your stomach builds the middle back — thickness, where the pulldown builds width. Torso stays still; the arms and shoulder blades do the moving.",
    mistakes:["Rocking the torso back and forth","Shrugging the weight up","Rounding the shoulders forward at the stretch"] },
  "One-arm dumbbell row": { m:"Back", p:"rowBent", wk:"db",
    setup:"One knee and hand on a bench, other foot on the floor, dumbbell hanging below your shoulder.",
    steps:["Pull the dumbbell up to your hip, elbow driving back.","Squeeze your back at the top.","Lower slowly to a full stretch."],
    key:"Elbow travels back toward your hip, not up to the ceiling. Keep your back flat and parallel to the floor — no twisting as you pull.",
    mistakes:["Rotating the torso to lift the weight","Pulling the dumbbell to the chest instead of the hip","Dropping the weight down fast"] },
  "Barbell curl": { m:"Biceps", p:"curl", wk:"bar",
    setup:"Stand tall, barbell with an underhand grip at shoulder width, arms straight.",
    steps:["Curl the bar up, keeping your elbows pinned at your sides.","Squeeze the biceps at the top.","Lower slowly all the way down."],
    key:"Palms-up curls are the main biceps builder. Elbows stay at your sides — if they drift forward, the shoulders take over.",
    mistakes:["Swinging the back to lift the bar","Elbows travelling forward at the top","Not straightening the arms at the bottom"] },
  "Preacher curl (EZ bar)": { m:"Biceps", p:"preacherCurl", wk:"bar",
    setup:"Sit at the preacher bench, upper arms flat on the pad, EZ bar in an underhand grip.",
    steps:["Curl the bar up until your forearms are vertical.","Squeeze at the top.","Lower slowly — fight gravity all the way down, but don't fully lock out under load."],
    key:"The pad locks your upper arms in place, so the biceps do all the work with no swing. The slow lowering is where much of the growth stimulus is.",
    mistakes:["Lifting the arms off the pad","Dropping the weight quickly at the bottom","Fully straightening the elbow hard under a heavy load"] },
  "Dumbbell hammer curl": { m:"Biceps", p:"curl", wk:"db",
    setup:"Stand tall, a dumbbell in each hand, palms facing each other (neutral grip).",
    steps:["Curl the dumbbells up keeping your palms facing each other the whole way.","Keep your elbows pinned at your sides.","Lower slowly."],
    key:"Palms facing each other changes the target: hammer curls also train the brachialis, the muscle under the biceps that pushes them up and makes the arm look thicker.",
    mistakes:["Twisting the wrists as you curl","Swinging the body","Elbows drifting forward"] },
  "Seated barbell wrist curl": { m:"Forearms", p:"wristCurl", wk:"bar",
    setup:"Sit with your forearms resting on your thighs, wrists at your knees, barbell in your fingers, palms up.",
    steps:["Let the bar roll down to your fingertips.","Curl your wrists up as high as they go.","Lower slowly."],
    key:"Only the wrists move — forearms stay glued to your thighs. This trains the forearm flexors, the grip muscles on the inside of the forearm.",
    mistakes:["Lifting the forearms off the thighs","Using a heavy weight and tiny range","Rushing the reps"] },
  "Farmer's carry": { m:"Forearms", p:"farmersCarry", wk:"db",
    setup:"Pick up a heavy dumbbell in each hand, stand tall, shoulders back and down.",
    steps:["Walk slowly in a straight line with short, controlled steps.","Keep your torso upright — don't lean away from either weight.","Set the dumbbells down under control when your grip is nearly done."],
    key:"Grip strength and the forearm flexors do the work. Walk tall like you're carrying two full suitcases — no leaning, no rushing.",
    mistakes:["Leaning sideways away from the weight","Shoulders creeping up to the ears","Walking too fast and swinging the dumbbells"] },
  "Assisted pull-ups": { m:"Back", p:"pullup",
    setup:"Set the assist weight (more assist = easier), grip the bar just outside shoulder width, palms forward.",
    steps:["Pull your chest up toward the bar, elbows driving down.","Squeeze your back at the top.","Lower slowly to straight arms."],
    key:"Pulling up from above builds the lats for back width. Use only as much assistance as you need to complete the reps with a full range.",
    mistakes:["Kicking or swinging to get up","Stopping halfway down","Too much assistance so the back barely works"] },
  "Chest-supported T-bar row": { m:"Back", p:"rowBent", wk:"bar",
    setup:"Lie chest-down on the incline pad, feet braced, grip the T-bar handles.",
    steps:["Row the bar up toward your stomach, elbows driving back.","Squeeze your shoulder blades together.","Lower slowly to a full stretch."],
    key:"Your chest on the pad means your lower back does nothing — all mid-back. Pulling to the stomach builds back thickness.",
    mistakes:["Lifting your chest off the pad to swing","Pulling with the arms only, no shoulder-blade squeeze","Cutting the stretch short"] },
  "Bent-over barbell row": { m:"Back", p:"rowBent", wk:"bar",
    setup:"Hinge forward until your torso is at about 45 degrees, bar hanging below your chest, back flat.",
    steps:["Row the bar to your stomach, elbows driving back.","Squeeze your shoulder blades.","Lower slowly without your torso standing up."],
    key:"Keep the same torso angle for the whole set — that's what makes it hard. Bar to the stomach for mid-back thickness.",
    mistakes:["Standing more upright with every rep","Rounding the lower back","Bouncing the bar up with the hips"] },
  "EZ-bar curl": { m:"Biceps", p:"curl", wk:"bar",
    setup:"Stand tall, EZ bar in an underhand grip on the angled sections, arms straight.",
    steps:["Curl up with your elbows pinned at your sides.","Squeeze at the top.","Lower slowly to straight arms."],
    key:"The angled grip is easier on the wrists than a straight bar — same biceps work. Elbows stay still; only the forearms travel.",
    mistakes:["Swinging the torso","Elbows drifting forward","Half reps at the bottom"] },
  "Spider curl": { m:"Biceps", p:"preacherCurl", wk:"db",
    setup:"Lie chest-down on an incline bench, arms hanging straight down, dumbbells in hand.",
    steps:["Curl the dumbbells up without your upper arms swinging.","Squeeze hard at the top.","Lower slowly to straight arms."],
    key:"Hanging arms can't swing, so the biceps do everything. Keep the upper arms vertical the whole set.",
    mistakes:["Swinging the arms back to start the curl","Lifting the chest off the bench","Dropping the weight down"] },
  "Cable curl": { m:"Biceps", p:"curl", wk:"cable", anchor:[104,146],
    setup:"Cable set low with a straight bar or EZ attachment. Stand close, elbows at your sides.",
    steps:["Curl the bar up, elbows pinned.","Squeeze at the top.","Lower slowly — the cable keeps tension on the way down too."],
    key:"Unlike a barbell, the cable keeps constant tension through the whole rep, including at the top. Stand far enough back that there's tension at the start.",
    mistakes:["Standing so close the cable goes slack at the bottom","Elbows swinging","Leaning back to lift"] },

  /* ----- Abs / core finishers ----- */
  "Crunch": { m:"Abs / core", p:"crunch",
    setup:"Lie on your back, knees bent, feet flat, fingertips behind your ears.",
    steps:["Curl your shoulders off the floor, ribs toward your pelvis.","Exhale fully at the top.","Lower slowly — don't fully relax between reps."],
    key:"It's a small movement: your lower back stays on the floor, your ribs curl toward your hips. Pulling on your neck means your abs have stopped doing the work.",
    mistakes:["Pulling the head forward with the hands","Sitting all the way up (that's a sit-up, mostly hip flexors)","Holding your breath"] },
  "Decline crunch": { m:"Abs / core", p:"crunch",
    setup:"Lie on a decline bench, feet hooked under the pads, fingertips behind your ears.",
    steps:["Curl your shoulders up, ribs toward your pelvis.","Exhale at the top.","Lower slowly until your shoulder blades touch."],
    key:"The decline angle makes the top of the movement harder than a floor crunch. Same rule: curl the ribs down, don't yank on your neck.",
    mistakes:["Pulling on the neck","Dropping back down fast","Coming up by swinging the arms"] },
  "Ab-bench crunch": { m:"Abs / core", p:"crunch",
    setup:"Set the ab bench to a comfortable angle, feet hooked, fingertips behind your ears.",
    steps:["Curl your torso up, ribs toward your pelvis.","Pause and exhale at the top.","Lower under control."],
    key:"Same curl pattern as the floor crunch — the bench angle just changes the resistance curve. Small, controlled curls beat big swings.",
    mistakes:["Using momentum to sit up","Pulling the head forward","Dropping down without control"] },
  "Lying leg raise": { m:"Abs / core", p:"legRaiseLying",
    setup:"Lie on your back, legs straight, hands under your glutes for support.",
    steps:["Raise your legs until they're vertical, keeping them straight.","Lower slowly until your heels nearly touch the floor.","Keep your lower back pressed into the floor the whole time."],
    key:"If your lower back arches off the floor, your hip flexors have taken over from your abs. Slow lowering is where the abs work hardest.",
    mistakes:["Lower back arching off the floor","Bending the knees to make it easier","Dropping the legs down fast"] },
  "Hanging leg raise": { m:"Abs / core", p:"hangingLegRaise",
    setup:"Hang from a bar with a firm grip, body still, legs straight.",
    steps:["Raise your legs until they're at least parallel to the floor.","Curl your pelvis up slightly at the top.","Lower slowly without swinging."],
    key:"Stop all swing before you start — a swinging body does the work instead of your abs. The small pelvis curl at the top is what brings the abs in fully.",
    mistakes:["Swinging the legs up with momentum","Only lifting with the hip flexors, no pelvis curl","Dropping the legs down"] },
  "Seated machine crunch": { m:"Abs / core", p:"machineCrunch",
    setup:"Sit in the machine, pad on your chest/shoulders, feet hooked, light weight to start.",
    steps:["Curl your torso down, ribs toward your pelvis.","Exhale at the bottom of the curl.","Return slowly."],
    key:"It's a curl, not a bow — your hips stay still and your spine rounds. If your whole body tips forward from the hips, the weight is too heavy.",
    mistakes:["Hinging from the hips instead of curling the spine","Too much weight, no control","Bouncing at the bottom"] },
  "Kneeling cable crunch": { m:"Abs / core", p:"kneelingCrunch",
    setup:"Kneel facing the cable machine, rope held behind your head, hips locked in place.",
    steps:["Curl your elbows down toward your knees by rounding your spine.","Exhale fully at the bottom.","Uncurl slowly."],
    key:"Your hips do not move — the crunch happens in your spine. If your butt travels back to your heels, your hip flexors are doing the work.",
    mistakes:["Sitting back toward the heels","Pulling the rope with the arms","Weight so heavy the form breaks"] },
  "Dead bug": { m:"Abs / core", p:"deadBug",
    setup:"Lie on your back, arms pointing at the ceiling, knees bent up over your hips.",
    steps:["Slowly extend one leg and the opposite arm away from you.","Keep your lower back glued to the floor.","Return and switch sides."],
    key:"This trains the deep core (transverse abdominis) — the muscle that works like a weight belt. If your back arches, you've gone too far: shorten the reach.",
    mistakes:["Lower back arching off the floor","Moving too fast","Holding your breath"] },
  "Forearm plank": { m:"Abs / core", p:"plank",
    setup:"Forearms on the floor, elbows under your shoulders, legs extended behind you.",
    steps:["Hold one straight line from head to heels.","Brace your abs and squeeze your glutes.","Breathe steadily — don't hold your breath."],
    key:"The core's real job is keeping the spine steady, and the plank trains exactly that. If your hips sag, the set is over — rest and reset.",
    mistakes:["Hips sagging down","Butt piked up in the air","Holding your breath"] },
  "Russian twist": { m:"Abs / core", p:"russianTwist", wk:"db",
    setup:"Sit on the floor, knees bent, lean back slightly with a tall chest. Hold a light weight or no weight.",
    steps:["Rotate your whole torso to one side, moving the weight with it.","Rotate to the other side.","Keep your chest tall and move under control."],
    key:"The rotation comes from the torso, not the arms — your shoulders and hands move as one unit. This trains the obliques, the muscles down your sides.",
    mistakes:["Just waving the arms side to side without rotating","Rounding the back","Going so fast you lose control"] },
  "Side plank": { m:"Abs / core", p:"sidePlank",
    setup:"Lie on your side, forearm on the floor with the elbow under your shoulder, feet stacked.",
    steps:["Lift your hips until your body is one straight line.","Hold, breathing steadily.","Don't let the hips drop or roll forward."],
    key:"Trains the obliques and the deep core on one side at a time. Do equal time on both sides.",
    mistakes:["Hips sagging","Rolling the chest toward the floor","Holding your breath"] },
  "Oblique crunch": { m:"Abs / core", p:"crunch",
    setup:"Lie on your back, one ankle crossed over the opposite knee, hand behind your ear.",
    steps:["Curl the opposite shoulder toward the raised knee.","Exhale at the top.","Lower slowly and finish all reps before switching sides."],
    key:"Aim the shoulder, not the elbow — the elbow cheats by just crossing the body. The rotation is small; the oblique squeeze is the point.",
    mistakes:["Pulling the neck","Touching elbow to knee by twisting the arm across","Rushing through both sides"] },
  "Side-lying oblique crunch": { m:"Abs / core", p:"sidePlank",
    setup:"Lie on your side, legs extended, bottom arm out for balance, top hand behind your ear.",
    steps:["Crunch up sideways, bringing your top elbow toward your hip.","Squeeze the side of your waist.","Lower slowly and finish all reps before switching."],
    key:"A short, hard squeeze in the obliques. If you feel it mostly in your neck or hip, slow down and make the movement smaller.",
    mistakes:["Pulling on the head","Using the bottom arm to push up","Big uncontrolled movements"] },
  "Bird dog": { m:"Abs / core", p:"birdDog",
    setup:"On all fours, hands under shoulders, knees under hips, back flat.",
    steps:["Extend one arm forward and the opposite leg back.","Hold for a second — body level, hips square.","Return and switch sides."],
    key:"Anti-rotation core work: your pelvis should not tilt or sway at all. Imagine balancing a glass of water on your lower back.",
    mistakes:["Hips rotating open as the leg lifts","Arching the back","Moving too fast"] },

  /* ----- Variant-rotation exercises (mesocycle 3+ pool) ----- */
  "Smith machine squat": { m:"Quads", p:"squat", wk:"bar",
    setup:"Bar on your upper back in the Smith machine, feet slightly forward of the bar.",
    steps:["Unlock the bar and squat down, knees tracking over toes.","Go to at least parallel.","Drive up through your whole foot."],
    key:"Feet a step forward of the bar lets you sit deeper with an upright torso. Same depth rule as the barbell squat: thighs at least parallel.",
    mistakes:["Feet directly under the bar, forcing a awkward lean","Knees caving in","Half depth"] },
  "Goblet squat": { m:"Quads", p:"squat", wk:"db",
    setup:"Hold one dumbbell vertically at your chest with both hands, feet shoulder-width.",
    steps:["Squat down between your heels, chest tall.","Elbows track inside your knees at the bottom.","Stand up through your whole foot."],
    key:"The weight at your chest acts as a counterbalance — this is the easiest squat pattern to keep upright and deep. Great for the heavy block warm-up sets.",
    mistakes:["Chest collapsing forward","Heels lifting","Knees caving inward"] },
  "Seated leg curl": { m:"Hamstrings", p:"legCurlSeated",
    setup:"Sit in the machine, pad just above your heels, thigh pad locked down.",
    steps:["Curl your heels down and back under the seat.","Squeeze the hamstrings at the bottom.","Return slowly to the stretch."],
    key:"Same knee-bending job as the lying curl, from a seated start — the hamstrings are stretched at the hip here, so the feel is different. Full range, no swinging.",
    mistakes:["Thighs lifting against the pad","Partial range of motion","Letting the weight snap back"] },
  "Smith machine calf raise": { m:"Calves", p:"calfRaiseStanding",
    setup:"Bar across your upper back in the Smith machine, balls of your feet on a step or plate.",
    steps:["Lower your heels below the step for a stretch.","Push up onto your toes as high as possible.","Pause top and bottom."],
    key:"Straight knees target the gastrocnemius. The Smith machine keeps your balance so you can load the calves heavy — pause a full second at the top.",
    mistakes:["Bouncing reps","Bending the knees","Short range of motion"] },
  "Barbell overhead press": { m:"Shoulders", p:"overheadPress", wk:"bar",
    setup:"Bar at upper-chest height in the rack, grip just outside shoulder width.",
    steps:["Unrack onto your upper chest, brace your core and glutes.","Press the bar up, moving your head back slightly as it passes.","Lock out overhead with the bar over the middle of your foot."],
    key:"Bar path is nearly straight: chin tucks back, then your head comes 'through the window' at the top. Squeeze your glutes to stop your back arching.",
    mistakes:["Arching the lower back hard","Pressing the bar out in front instead of up","Half-locking the elbows at the top"] },
  "Dumbbell front raise": { m:"Shoulders", p:"frontRaise", wk:"db",
    setup:"Stand tall, dumbbells in front of your thighs, palms facing your legs.",
    steps:["Raise one or both dumbbells forward to shoulder height.","Keep a slight bend in the elbow.","Lower slowly."],
    key:"Stop at shoulder height. The front deltoid already gets heavy work from pressing — this is a light finisher, not a max-effort lift.",
    mistakes:["Swinging the torso","Raising above shoulder height","Using heavy dumbbells and leaning back"] },
  "Cable upright row": { m:"Shoulders", p:"uprightRow", wk:"cable", anchor:[102,146],
    setup:"Cable set low with a straight bar. Grip at shoulder width, stand tall.",
    steps:["Pull the bar up the front of your body, elbows leading.","Stop when your elbows reach shoulder height.","Lower slowly."],
    key:"Elbows lead and stop at shoulder height — going higher jams the shoulder. The cable keeps tension smooth through the whole pull.",
    mistakes:["Pulling the bar to the chin","Wrists bending under the load","Leaning back to hoist the weight"] },
  "Incline barbell press": { m:"Chest", p:"inclinePress", wk:"bar",
    setup:"Bench at 30-45 degrees. Grip just outside shoulder width, shoulder blades pinched.",
    steps:["Unrack and lower the bar to your upper chest.","Keep your elbows at about 45-75 degrees.","Press up to straight arms."],
    key:"Bench angle 30-45 degrees for upper chest. The bar touches the upper chest, higher than on a flat press — adjust your touch point, not your grip.",
    mistakes:["Bench too steep, turning it into a shoulder press","Bouncing off the chest","Elbows flaring to 90 degrees"] },
  "Dumbbell bench press": { m:"Chest", p:"benchPress", wk:"db",
    setup:"Lie on the bench, dumbbells at chest height, palms forward, feet flat.",
    steps:["Press the dumbbells up until your arms are nearly straight.","Lower slowly until the dumbbells are level with your chest.","Keep your shoulder blades pinched into the bench."],
    key:"Dumbbells allow a deeper stretch and a straighter press path than a bar. Control the bottom — no dropping into the stretch.",
    mistakes:["Letting the dumbbells drift wide at the bottom","Clashing them together at the top","Half reps"] },
  "One-arm cable fly": { m:"Chest", p:"flyStanding",
    setup:"Cable set high, one handle. Stand side-on, step into a staggered stance, arm out wide with a slight elbow bend.",
    steps:["Sweep the handle across your body in an arc.","Squeeze your chest when your hand passes your midline.","Return slowly to the stretch."],
    key:"One arm at a time lets you cross the body's midline, which a two-arm fly can't — a bigger chest squeeze. Keep the elbow angle fixed.",
    mistakes:["Rotating the whole torso to pull the weight","Bending the elbow into a press","Letting the cable snap the arm back"] },
  "Cable bar pushdown": { m:"Triceps", p:"pushdown",
    setup:"Cable high with a straight bar. Grip at shoulder width, elbows pinned at your sides.",
    steps:["Push the bar down to full lockout.","Control the rise until your forearms are parallel to the floor.","Keep your upper arms completely still."],
    key:"Same job as the rope pushdown — straightening the elbow — with a bar that lets you load a little heavier. Elbows pinned is the whole exercise.",
    mistakes:["Elbows drifting forward","Using body weight to press down","Incomplete lockout"] },
  "Close-grip Smith press": { m:"Triceps", p:"benchPress", wk:"bar",
    setup:"Lie under the Smith bar, grip at shoulder width, shoulder blades pinched.",
    steps:["Lower the bar to your lower chest, elbows close to your body.","Press up to straight arms.","Keep the elbows tracking tight the whole set."],
    key:"Shoulder-width grip and elbows close to the ribs shift the work to the triceps. The Smith path is fixed — focus on pressing hard and controlling the descent.",
    mistakes:["Grip too narrow, straining the wrists","Elbows flaring wide","Bouncing off the chest"] },
  "Kneeling overhead cable extension": { m:"Triceps", p:"overheadExtension",
    setup:"Kneel facing away from a low cable with a rope, rope behind your head, elbows up by your ears.",
    steps:["Extend your arms up and forward to straight.","Keep the elbows pointing forward.","Lower slowly into a deep stretch."],
    key:"Kneeling locks your hips so your back can't cheat by arching. Arms overhead fully stretch the triceps' long head — the biggest head.",
    mistakes:["Elbows flaring wide","Arching the back","Cutting the stretch short"] },
  "Lat pulldown machine": { m:"Back", p:"pulldown",
    setup:"Sit in the machine, thighs under the pads, grip the handles at the width set by the machine.",
    steps:["Pull the handles down to your upper chest, elbows driving down.","Squeeze your shoulder blades.","Return slowly to a full stretch."],
    key:"Pulling down from above builds lat width. Chest tall, slight lean back — let the lats pull, not your arms or momentum.",
    mistakes:["Swinging to start each rep","Pulling with mostly arms","Letting the weight slam up"] },
  "Chest-supported dumbbell row": { m:"Back", p:"rowBent", wk:"db",
    setup:"Lie chest-down on an incline bench, dumbbells hanging below you.",
    steps:["Row both dumbbells up to your ribs, elbows driving back.","Squeeze your shoulder blades together.","Lower slowly to a full stretch."],
    key:"Chest on the bench removes the lower back entirely — pure mid-back work. Pull to the ribs for thickness.",
    mistakes:["Lifting the chest off the bench","Shrugging instead of rowing","Short range of motion"] },
  "Straight-arm cable pulldown": { m:"Back", p:"straightArmPulldown",
    setup:"Cable set high with a straight bar. Stand back, arms up in front holding the bar, slight hinge at the hips.",
    steps:["Keeping your arms nearly straight, sweep the bar down to your thighs.","Squeeze your lats at the bottom.","Let the bar rise slowly back up."],
    key:"This isolates the lats — no biceps help. Arms stay almost straight with just a soft elbow bend; think of pushing the bar down with your back.",
    mistakes:["Bending the elbows into a pushdown","Standing too close so tension drops off","Using the torso to swing"] },
  "Dumbbell curl": { m:"Biceps", p:"curl", wk:"db",
    setup:"Stand tall, a dumbbell in each hand at your sides, palms forward (or turn them up as you curl).",
    steps:["Curl the dumbbells up, elbows pinned at your sides.","Turn the palms up fully by the top for a stronger contraction.","Lower slowly."],
    key:"Turning the palm up (supination) is part of the biceps' job — dumbbells let you add that twist, which a bar can't. Elbows stay still.",
    mistakes:["Swinging the dumbbells up","Elbows drifting forward","Dropping the weight down"] },
  "Concentration curl": { m:"Biceps", p:"curl", wk:"db",
    setup:"Sit on a bench, elbow braced against your inner thigh, dumbbell hanging down.",
    steps:["Curl the dumbbell up without moving your upper arm.","Squeeze hard at the top.","Lower slowly."],
    key:"The thigh brace makes swinging impossible — pure biceps. It's a light-weight, hard-squeeze exercise; don't load it like a barbell curl.",
    mistakes:["Lifting the elbow off the thigh","Swinging the shoulder","Rushing the negative"] },
  "Cable rope hammer curl": { m:"Biceps", p:"curl", wk:"cable", anchor:[104,146],
    setup:"Cable set low with a rope. Grip the rope ends, palms facing each other, elbows at your sides.",
    steps:["Curl the rope up keeping your palms facing each other.","Squeeze at the top.","Lower slowly against the cable's pull."],
    key:"Neutral grip = hammer curl mechanics: biceps plus the brachialis underneath, which pushes the biceps up and adds arm thickness. The cable keeps tension constant.",
    mistakes:["Elbows swinging forward","Letting the cable snap down","Leaning back"] },
  "Plate curl": { m:"Forearms", p:"curl", wk:"db",
    setup:"Hold a weight plate by its edge with both hands (or one hand for a harder grip challenge), arms down.",
    steps:["Curl the plate up like a barbell curl.","Keep your elbows at your sides.","Lower slowly — don't let it slip."],
    key:"Gripping the plate's edge while curling loads the forearms and grip along with the biceps — Venkat uses this as the back/biceps day finisher.",
    mistakes:["Letting the plate tip and swing","Elbows drifting","Using a plate too heavy to hold securely"] }
});

/* ---------- Plan constants ---------- */
const START_DATE = "2026-12-14"; /* Monday of Week 1 */
const TOTAL_WEEKS = 26;

/* Venkat's rep/intensity blocks, cycled inside every 4-week mesocycle:
   weeks 1-2 lean, week 3 high-rep, week 4 heavy. */
const BLOCKS = [
  { name:"Lean block",    scheme:"3 sets × 10–12 reps", pct:"60–65% of your max", rest:"30–45 sec", drop:true,  cardio:100, day6:"300–350 cal" },
  { name:"Lean block",    scheme:"3 sets × 10–12 reps", pct:"60–65% of your max", rest:"30–45 sec", drop:true,  cardio:100, day6:"300–350 cal" },
  { name:"High-rep block", scheme:"3 sets × 15–20 reps", pct:"50–55% of your max", rest:"30 sec",    drop:false, cardio:100, day6:"250 cal" },
  { name:"Heavy block",   scheme:"3 sets × 6–8 reps",   pct:"80–85% of your max", rest:"60–90 sec", drop:false, cardio:100, day6:"300 cal" }
];

/* Day templates. Each pairing has 3 variants (A/B/C) built only from
   Venkat's exercise pool. Mesocycles rotate the variants so the lifts
   change every 4 weeks. "drop" marks the 3rd exercise of a muscle —
   a drop set on its final set, in lean-block weeks only. */
const DAY_VARIANTS = {
  LS: [
    { label:"Legs + Shoulders",
      exercises:[
        { n:"Barbell back squat" }, { n:"Leg press" }, { n:"Lying leg curl", drop:true },
        { n:"Dumbbell glute bridge" }, { n:"Standing calf raise machine" },
        { n:"Seated dumbbell shoulder press" }, { n:"Dumbbell lateral raise" }, { n:"Rear-delt machine fly", drop:true } ],
      abs:["Crunch","Lying leg raise"], obliques:["Russian twist","Side plank"] },
    { label:"Legs + Shoulders",
      exercises:[
        { n:"Hack squat" }, { n:"Leg extension" }, { n:"Dumbbell Romanian deadlift", drop:true },
        { n:"Walking lunges" }, { n:"Seated calf raise machine" },
        { n:"Machine shoulder press" }, { n:"Seated dumbbell lateral raise" }, { n:"Cable face pull", drop:true } ],
      abs:["Ab-bench crunch","Forearm plank"], obliques:["Oblique crunch","Side plank"] },
    { label:"Legs + Shoulders",
      exercises:[
        { n:"Smith machine squat" }, { n:"Goblet squat" }, { n:"Seated leg curl", drop:true },
        { n:"Dumbbell glute bridge" }, { n:"Smith machine calf raise" },
        { n:"Barbell overhead press" }, { n:"Dumbbell front raise" }, { n:"Cable upright row", drop:true } ],
      abs:["Seated machine crunch","Hanging leg raise"], obliques:["Russian twist","Side plank"] }
  ],
  CT: [
    { label:"Chest + Triceps",
      exercises:[
        { n:"Barbell bench press" }, { n:"Incline dumbbell press" }, { n:"Pec deck fly", drop:true },
        { n:"Cable rope pushdown" }, { n:"EZ-bar skull crusher" }, { n:"Overhead cable rope extension", drop:true } ],
      abs:["Decline crunch","Hanging leg raise"], obliques:["Oblique crunch","Side plank"] },
    { label:"Chest + Triceps",
      exercises:[
        { n:"Machine chest press" }, { n:"Dumbbell fly" }, { n:"Cable crossover", drop:true },
        { n:"Close-grip bench press" }, { n:"Dumbbell skull crusher" }, { n:"Dumbbell kickback", drop:true } ],
      abs:["Crunch","Lying leg raise"], obliques:["Russian twist","Side-lying oblique crunch"] },
    { label:"Chest + Triceps",
      exercises:[
        { n:"Incline barbell press" }, { n:"Dumbbell bench press" }, { n:"One-arm cable fly", drop:true },
        { n:"Cable bar pushdown" }, { n:"Close-grip Smith press" }, { n:"Kneeling overhead cable extension", drop:true } ],
      abs:["Ab-bench crunch","Lying leg raise"], obliques:["Oblique crunch","Side plank"] }
  ],
  BB: [
    { label:"Back + Biceps + Forearms",
      exercises:[
        { n:"Wide-grip lat pulldown" }, { n:"Seated cable row" }, { n:"One-arm dumbbell row", drop:true },
        { n:"Barbell curl" }, { n:"Preacher curl (EZ bar)" }, { n:"Dumbbell hammer curl", drop:true },
        { n:"Seated barbell wrist curl" }, { n:"Farmer's carry" } ],
      abs:["Crunch","Dead bug"], obliques:["Russian twist","Bird dog"] },
    { label:"Back + Biceps",
      exercises:[
        { n:"Assisted pull-ups" }, { n:"Chest-supported T-bar row" }, { n:"Bent-over barbell row", drop:true },
        { n:"EZ-bar curl" }, { n:"Spider curl" }, { n:"Cable curl", drop:true } ],
      abs:["Decline crunch","Kneeling cable crunch"], obliques:["Oblique crunch","Side plank"] },
    { label:"Back + Biceps + Forearms",
      exercises:[
        { n:"Lat pulldown machine" }, { n:"Chest-supported dumbbell row" }, { n:"Straight-arm cable pulldown", drop:true },
        { n:"Dumbbell curl" }, { n:"Concentration curl" }, { n:"Cable rope hammer curl", drop:true },
        { n:"Plate curl" }, { n:"Farmer's carry" } ],
      abs:["Seated machine crunch","Dead bug"], obliques:["Russian twist","Bird dog"] }
  ]
};

/* The two rotations Venkat has alternated week to week since Sep 2026.
   session 0 = first session of that pairing in the week, 1 = second. */
const ROTATIONS = {
  A: [ {pair:"LS",session:0}, {pair:"CT",session:0}, {pair:"BB",session:0},
       {pair:"LS",session:1}, {pair:"CT",session:1}, "cardio", "rest" ],
  B: [ {pair:"CT",session:0}, {pair:"BB",session:0}, {pair:"LS",session:0},
       {pair:"CT",session:1}, {pair:"BB",session:1}, "cardio", "rest" ]
};
const PAIR_NAMES = { LS:"Legs + Shoulders", CT:"Chest + Triceps", BB:"Back + Biceps" };
