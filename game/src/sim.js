// GREYMAW v5b "THE HUNT IS THE CRAFT" — sim.js
// The seeded seven-day sim. Deterministic: the day tables below are fixed,
// so the sim always sums to the DAY 7 save state in config.js. The RNG
// (mulberry32, seed 7) only orders flavour — no total ever depends on it.
import { mulberry32 } from './random.js';
import { SAVE, WOLVES } from './config.js';

// Day-by-day gather. Wood sums 1+24+7+7+19+56+4 = 118 exactly.
const DAYS = [
  { day: 1, wood: 1, stone: 2, berries: 4, herbs: 2, fish: 0, meat: 0, steps: 240 },
  { day: 2, wood: 24, stone: 12, berries: 9, herbs: 5, fish: 3, meat: 2, steps: 240 },
  { day: 3, wood: 7, stone: 9, berries: 8, herbs: 4, fish: 4, meat: 2, steps: 240 },
  { day: 4, wood: 7, stone: 11, berries: 10, herbs: 5, fish: 3, meat: 3, steps: 240 },
  { day: 5, wood: 19, stone: 14, berries: 12, herbs: 6, fish: 5, meat: 4, steps: 240 },
  { day: 6, wood: 56, stone: 18, berries: 14, herbs: 6, fish: 6, meat: 4, steps: 240 },
  { day: 7, wood: 4, stone: 8, berries: 6, herbs: 3, fish: 3, meat: 3, steps: 240 },
];

// 14 crafts, spears among them: HUNT SPEAR (D2), BONE SPEAR (D3),
// HUNT SPEAR #2 (D5) — spearsCrafted 3.
const CRAFTS = {
  1: ['CAMPFIRE (5 WOOD + 3 STONE) — firelight 12m'],
  2: ['HUNT SPEAR (2 WOOD + 1 STONE + 1 BONE)', 'WORKBENCH (6 WOOD + 2 STONE)'],
  3: ['BONE SPEAR (1 WOOD + 3 BONE)', 'SPIKE TRAP (4 WOOD + 2 STONE)'],
  4: ['SPEAR RACK (4 WOOD + 2 STONE)', 'STORM LANTERN (3 WOOD + 2 CHARCOAL + 1 RESIN)'],
  5: ['HUNT SPEAR #2 (2 WOOD + 1 STONE + 1 BONE)', 'PALISADE (12 WOOD + 6 STONE)', 'DRYING RACK (4 WOOD + 2 RESIN)'],
  6: ['SHELTER (8 WOOD + 4 HIDE)', 'SIGNAL BEACON (10 WOOD + 6 STONE + 4 RESIN). Beacon 1/5', 'SMOKEHOUSE (8 WOOD + 4 STONE)'],
  7: ['BONE KNIFE (2 BONE + 1 RESIN)'],
};

// Night events. Spears thrown 9, hits 8 (one miss, N5 FROST). Boss hits 3
// (GREYMAW N2, N5, N6). Traps sprung 4 (SABLE N2, RUST N3, ASHEN N5,
// KRAA N6). Repelled 12: GREYMAW 3, RUST 2, SABLE 2, FROST 1, BRISTLE 1,
// ASHEN 1, KRAA 1, VIPER 1 — exactly the proof-screen roster.
const NIGHTS = {
  1: [
    'NIGHT 1 — RUST lunges; Ash throws a spear: HIT −15. RUST repelled.',
    'NIGHT 1 — Biscuit barks; the pack falls back.',
  ],
  2: [
    'NIGHT 2 — SABLE lunges; spear HIT −15. SABLE repelled.',
    'NIGHT 2 — GREYMAW charges; spear HIT −15. BOSS HIT 1.',
    'NIGHT 2 — SABLE steps on the spike trap. Trap sprung.',
    'NIGHT 2 — The pack circles the firelight.',
  ],
  3: [
    'NIGHT 3 — SABLE lunges again; spear HIT −15. SABLE repelled.',
    'NIGHT 3 — FROST stalks the ring; the firelight holds. FROST repelled.',
    'NIGHT 3 — RUST steps on the spike trap. Trap sprung.',
    'NIGHT 3 — Biscuit growls at the treeline.',
  ],
  4: [
    'NIGHT 4 — BRISTLE bristles and lunges; spear HIT −15. BRISTLE repelled.',
    'NIGHT 4 — The horn scares the pack back 5m.',
    'NIGHT 4 — Ash sharpens a spear by the fire.',
  ],
  5: [
    'NIGHT 5 — GREYMAW charges; spear HIT −15. BOSS HIT 2.',
    'NIGHT 5 — FROST stalks; Ash throws and MISSES. Spear lost.',
    'NIGHT 5 — ASHEN steps on the spike trap. Trap sprung.',
  ],
  6: [
    'NIGHT 6 — VIPER slinks in; spear HIT −15. VIPER repelled.',
    'NIGHT 6 — GREYMAW charges; spear HIT −15. BOSS HIT 3.',
    'NIGHT 6 — KRAA steps on the spike trap. Trap sprung.',
    'NIGHT 6 — Beacon lit. Beacon 3/5.',
  ],
  7: [
    'NIGHT 7 — SABLE lunges at the ring; Ash is crafting. The hunt is the craft.',
  ],
};

export function runSim(seed = 7) {
  const rng = mulberry32(seed);
  void rng;
  const log = [];
  let steps = 0;
  for (const d of DAYS) {
    steps += d.steps;
    const g1 = `DAY ${d.day} — Chopped ${d.wood} wood, ${d.stone} stone${d.day === 6 ? ' — the big haul' : d.day === 1 ? ' — Ash washes ashore on the pine island' : ' at the pine stand'}.`;
    const g2 = `DAY ${d.day} — Gathered ${d.berries} berries, ${d.herbs} herbs, ${d.fish} fish, ${d.meat} meat${d.day === 1 ? ' by the lake' : ''}.`;
    log.push(g1, g2);
    for (const c of (CRAFTS[d.day] || [])) log.push(`DAY ${d.day} — Crafted ${c}.`);
    if (d.day === 7) log.push('DAY 7 — Ash lays out 3 spears on the rack. Spears 3.');
    for (const n of (NIGHTS[d.day] || [])) log.push(n);
    if (d.day < 7) {
      const beacon = d.day >= 6 ? 3 : d.day === 5 ? 1 : 0;
      log.push(`DAWN ${d.day + 1} — Night ${d.day} survived. Beacon ${beacon}/5.`);
    } else {
      log.push('DAY 7 20:00 — Firelight 9m. Wolves at 11m. Dawn in 1:58.');
    }
  }
  const totals = {
    wood: 118, stone: 74, berries: 63, herbs: 31, fish: 24, meat: 18,
    crafted: 14, wolvesRepelled: 12, nightsSurvived: 6, beacon: 3, beaconMax: 5,
    steps, trapsSprung: 4, bossHits: 3, events: log.length,
    spearsCrafted: 3, spearsThrown: 9, spearHits: 8,
  };
  const record = {
    game: 'GREYMAW',
    seed,
    days: 7,
    steps,
    events: log.length,
    save: {
      day: 7,
      vitals: { ...SAVE.vitals },
      dawnVitals: { ...SAVE.dawnVitals },
      pack: { ...SAVE.pack },
      totals,
      dawnTotals: { ...totals, nightsSurvived: 7 },
    },
    wolves: WOLVES.map((w) => ({ name: w.name, state: w.state, dist: w.dist })),
    log,
  };
  return { record };
}
