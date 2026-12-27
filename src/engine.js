// Game rules. No React and no timers in here: every function takes a state and
// returns a new one, and time only moves when tick() is called.
import { makeRng } from './random.js';
import { ruleFor } from './topics.js';

/** Every board is SIZE × SIZE patches. */
export const SIZE = 8;

// Garments are the levels. Each one brings a new rule and a new yarn.
export const GARMENTS = [
  { name: 'Scarf', yarn: 'mustard' },
  { name: 'Sock', yarn: 'berry' },
  { name: 'Beanie', yarn: 'sky' },
  { name: 'Sweater', yarn: 'tomato' },
  { name: 'Mitten', yarn: 'lilac' },
  { name: 'Blanket', yarn: 'mint' },
];

export const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const DIR_NAMES = Object.keys(DIRS);
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const PESTS = {
  mothball: { name: 'Mothball', from: 1, step: 620, life: 99, about: 'Rolls in a straight line.' },
  needle: { name: 'Needle', from: 2, step: 900, life: 9, about: 'Mends the holes you made.' },
  spider: { name: 'Spider', from: 3, step: 760, life: 18, about: 'Turns without warning.' },
  kitten: { name: 'Kitten', from: 4, step: 980, life: 12, about: 'Chases you.' },
};

const WARNING_MS = 1300;
const GRACE_MS = 2200;
const MAX_MOTHS = 5;
const FLUTTER_MS = 110; // time per patch when flying to a tapped patch

export const garmentFor = (level) => GARMENTS[(level - 1) % GARMENTS.length];
export const cellAt = (s, r, c) => (r >= 0 && r < SIZE && c >= 0 && c < SIZE ? s.cells[r * SIZE + c] : undefined);
export const remaining = (s) => s.cells.filter((x) => x.item.ok && !x.eaten).length;

function buildLevel(s, rng) {
  const garment = garmentFor(s.level);
  const tier = Math.min(2, s.difficulty + Math.floor((s.level - 1) / GARMENTS.length));
  const rule = ruleFor(s.topic, rng, tier);
  const spots = Array.from({ length: SIZE * SIZE }, (_, i) => [Math.floor(i / SIZE), i % SIZE]);

  const right = Math.round(spots.length * (0.32 + rng.next() * 0.08));
  const flags = rng.shuffle(spots.map((_, i) => i < right));
  const cells = spots.map(([r, c], i) => ({ id: `${r}-${c}`, r, c, eaten: false, item: rule.item(rng, flags[i]) }));

  const start = [SIZE / 2 - 1, SIZE / 2 - 1];
  const pocket = s.level > 1 ? rng.pick(cells.filter((x) => x.r !== start[0] || x.c !== start[1])).id : null;

  return {
    ...s,
    phase: 'playing',
    garment,
    rule,
    cells,
    start,
    pocket,
    moth: { r: start[0], c: start[1], facing: 'up' },
    goal: null,
    pests: [],
    spawnIn: 3500,
    grace: GRACE_MS,
    streak: 0,
    oops: null,
    seed: rng.seed(),
  };
}

export function newGame({ topic, difficulty, pests = true, seed }) {
  return buildLevel(
    {
      topic,
      difficulty,
      pestsOn: pests,
      level: 1,
      score: 0,
      moths: 3,
      misses: [],
      munched: 0,
      nextId: 1,
      fx: { n: 0, type: null },
    },
    makeRng(seed),
  );
}

export function nextLevel(s) {
  if (s.phase !== 'cleared') return s;
  return buildLevel({ ...s, level: s.level + 1 }, makeRng(s.seed));
}

const fx = (s, type) => ({ n: s.fx.n + 1, type });

function loseMoth(s, oops) {
  const moths = s.moths - 1;
  return { ...s, moths, goal: null, streak: 0, phase: moths > 0 ? 'oops' : 'over', oops, fx: fx(s, 'oops') };
}

function checkCaught(s) {
  if (s.phase !== 'playing' || s.grace > 0) return s;
  const { r, c } = s.moth;
  if (s.pocket === `${r}-${c}`) return s;
  const hit = s.pests.find((p) => p.warn <= 0 && p.r === r && p.c === c);
  return hit ? loseMoth(s, { type: 'caught', pest: hit.kind }) : s;
}

export function move(s, dir) {
  if (s.phase !== 'playing') return s;
  const [dr, dc] = DIRS[dir];
  const r = s.moth.r + dr;
  const c = s.moth.c + dc;
  if (!cellAt(s, r, c)) return { ...s, moth: { ...s.moth, facing: dir } };
  return checkCaught({ ...s, moth: { r, c, facing: dir }, fx: fx(s, 'move') });
}

export function munch(s) {
  if (s.phase !== 'playing') return s;
  const cell = cellAt(s, s.moth.r, s.moth.c);
  if (cell.eaten) return s;
  const cells = s.cells.map((x) => (x === cell ? { ...x, eaten: true } : x));

  if (!cell.item.ok) {
    const miss = { rule: s.rule.parts, parts: cell.item.parts, why: cell.item.why };
    return loseMoth({ ...s, cells, misses: [...s.misses, miss] }, { type: 'wrong', ...miss });
  }

  const streak = s.streak + 1;
  const next = {
    ...s,
    cells,
    streak,
    munched: s.munched + 1,
    score: s.score + 10 + Math.min(streak - 1, 10),
    fx: fx(s, 'munch'),
  };
  if (remaining(next) > 0) return next;

  // Every third garment earns a spare moth.
  const spare = s.level % 3 === 0 && s.moths < MAX_MOTHS;
  return {
    ...next,
    goal: null,
    phase: 'cleared',
    score: next.score + 50,
    moths: spare ? s.moths + 1 : s.moths,
    spare,
    fx: fx(s, 'clear'),
  };
}

/** Tap a patch to fly there. Tap the moth's own patch to munch. */
export function tap(s, r, c) {
  if (s.phase !== 'playing') return s;
  if (s.moth.r === r && s.moth.c === c) return munch({ ...s, goal: null });
  return flyOn({ ...s, goal: { r, c, wait: 0 } }, 0);
}

function flyOn(s, ms) {
  if (!s.goal) return s;
  const wait = s.goal.wait - ms;
  if (wait > 0) return { ...s, goal: { ...s.goal, wait } };
  const { r, c } = s.goal;
  const next = move(s, stepToward(s, r, c));
  if (next.phase !== 'playing') return next;
  const there = next.moth.r === r && next.moth.c === c;
  return { ...next, goal: there ? null : { r, c, wait: FLUTTER_MS } };
}

/** After a mistake: same garment, back to the start, pests shooed away. */
export function resume(s) {
  if (s.phase !== 'oops') return s;
  return {
    ...s,
    phase: 'playing',
    oops: null,
    pests: [],
    spawnIn: 3000,
    grace: GRACE_MS,
    moth: { r: s.start[0], c: s.start[1], facing: 'up' },
  };
}

export function togglePause(s) {
  if (s.phase === 'playing') return { ...s, phase: 'paused' };
  if (s.phase === 'paused') return { ...s, phase: 'playing' };
  return s;
}

/** First step of the shortest path to a patch, used by taps and by the kitten. */
export function stepToward(s, r, c) {
  const seen = new Set([`${s.moth.r}-${s.moth.c}`]);
  let edge = [{ r: s.moth.r, c: s.moth.c, first: null }];
  while (edge.length) {
    const next = [];
    for (const at of edge) {
      if (at.r === r && at.c === c) return at.first;
      for (const d of DIR_NAMES) {
        const nr = at.r + DIRS[d][0];
        const nc = at.c + DIRS[d][1];
        const id = `${nr}-${nc}`;
        if (seen.has(id) || !cellAt(s, nr, nc)) continue;
        seen.add(id);
        next.push({ r: nr, c: nc, first: at.first ?? d });
      }
    }
    edge = next;
  }
  return null;
}

const speedUp = (s) => Math.max(0.6, 1.25 - s.difficulty * 0.15 - s.level * 0.04);
const crowd = (level) => (level < 3 ? 2 : level < 6 ? 3 : 4);

function spawn(s, rng) {
  const kinds = Object.keys(PESTS).filter((k) => PESTS[k].from <= s.level);
  // Come in from any open edge, but never right on top of the moth.
  const doors = [];
  for (const x of s.cells) {
    if (Math.abs(x.r - s.moth.r) + Math.abs(x.c - s.moth.c) < 2) continue;
    for (const d of DIR_NAMES) {
      const back = DIRS[OPPOSITE[d]];
      const ahead = DIRS[d];
      if (!cellAt(s, x.r + back[0], x.c + back[1]) && cellAt(s, x.r + ahead[0], x.c + ahead[1])) {
        doors.push({ r: x.r, c: x.c, dir: d });
      }
    }
  }
  const kind = rng.pick(kinds);
  return { id: s.nextId, kind, ...rng.pick(doors), warn: WARNING_MS, wait: PESTS[kind].step, steps: PESTS[kind].life };
}

/** Pick where a pest goes next, or null when it leaves the garment. */
function steer(s, p, rng) {
  const open = (d) => cellAt(s, p.r + DIRS[d][0], p.c + DIRS[d][1]);
  if (p.steps <= 0) return null;
  if (p.kind === 'mothball' || p.kind === 'needle') return open(p.dir) ? p.dir : null;
  const ways = DIR_NAMES.filter(open);
  if (p.kind === 'spider') {
    if (open(p.dir) && rng.chance(0.5)) return p.dir;
    const turns = ways.filter((d) => d !== OPPOSITE[p.dir]);
    return rng.pick(turns.length ? turns : ways);
  }
  return stepToward({ ...s, moth: p }, s.moth.r, s.moth.c) ?? rng.pick(ways);
}

export function tick(before, ms) {
  if (before.phase !== 'playing') return before;
  const s = flyOn(before, ms);
  if (s.phase !== 'playing') return s;
  if (!s.pestsOn) return s.grace > 0 ? { ...s, grace: Math.max(0, s.grace - ms) } : s;

  const rng = makeRng(s.seed);
  let { cells, nextId, spawnIn } = s;
  let sound = s.fx;
  const pests = [];

  for (const old of s.pests) {
    if (old.warn > 0) {
      pests.push({ ...old, warn: old.warn - ms });
      continue;
    }
    const p = { ...old, wait: old.wait - ms };
    if (p.wait <= 0) {
      const dir = steer({ ...s, cells }, p, rng);
      if (!dir) continue;
      p.dir = dir;
      p.r += DIRS[dir][0];
      p.c += DIRS[dir][1];
      p.steps -= 1;
      p.wait += PESTS[p.kind].step * speedUp(s);
      const under = cells.find((x) => x.r === p.r && x.c === p.c);
      const mothHere = s.moth.r === p.r && s.moth.c === p.c;
      if (p.kind === 'needle' && under.eaten && !mothHere) {
        const mended = { ...under, eaten: false, item: s.rule.item(rng, rng.chance(0.35)) };
        cells = cells.map((x) => (x === under ? mended : x));
        sound = fx(s, 'mend');
      }
    }
    pests.push(p);
  }

  spawnIn -= ms;
  if (spawnIn <= 0) {
    if (pests.length < crowd(s.level)) {
      pests.push(spawn({ ...s, nextId }, rng));
      nextId += 1;
      sound = fx(s, 'warn');
    }
    spawnIn = (rng.int(3200, 5600) * speedUp(s)) | 0;
  }

  return checkCaught({
    ...s,
    cells,
    pests,
    nextId,
    spawnIn,
    grace: Math.max(0, s.grace - ms),
    seed: rng.seed(),
    fx: sound,
  });
}

export function reducer(s, action) {
  switch (action.type) {
    case 'new': return newGame(action.options);
    case 'quit': return null;
    default:
  }
  if (!s) return s;
  switch (action.type) {
    case 'tick': return tick(s, action.ms);
    case 'move': return move({ ...s, goal: null }, action.dir);
    case 'munch': return munch(s);
    case 'tap': return tap(s, action.r, action.c);
    case 'pause': return togglePause(s);
    case 'hide': return s.phase === 'playing' ? togglePause(s) : s;
    case 'resume': return resume(s);
    case 'next': return nextLevel(s);
    default: return s;
  }
}
