// Game rules. No React and no timers in here: every function takes a state and
// returns a new one, and time only moves when tick() is called.
import { answer, isPassed, nextQuestion, showLesson, startLesson } from './lesson.js';
import { makeRng } from './random.js';
import { ruleFor } from './topics.js';

/** The largest grid a garment may use on easy, medium and hard. */
export const SIZES = [6, 7, 8];

/** Levels in each difficulty. Every one gets a different garment, picked at random. */
export const LEVELS_PER_TIER = 5;

// Garments are the levels, drawn once each for easy, medium and hard.
// "x" is a knitted patch and "." is empty air. A drawing may be smaller than the
// largest grid, in either direction, but every patch must connect to the rest.
export const GARMENTS = [
  {
    // The one garment that fills the whole grid.
    name: 'Scarf',
    yarn: 'mustard',
    shapes: SIZES.map((n) => Array(n).fill('x'.repeat(n))),
  },
  {
    name: 'Shirt',
    yarn: 'tomato',
    shapes: [
      [
        'xx..xx',
        'xxxxxx',
        '.xxxx.',
        '.xxxx.',
        '.xxxx.',
      ],
      [
        'xxx.xxx',
        'xxxxxxx',
        'xxxxxxx',
        '..xxx..',
        '..xxx..',
        '..xxx..',
      ],
      [
        'xxx..xxx',
        'xxxxxxxx',
        'xxxxxxxx',
        '..xxxx..',
        '..xxxx..',
        '..xxxx..',
        '..xxxx..',
      ],
    ],
  },
  {
    name: 'Sock',
    yarn: 'berry',
    shapes: [
      [
        'xxx..',
        'xxx..',
        'xxx..',
        'xxxxx',
        'xxxxx',
      ],
      [
        'xxx...',
        'xxx...',
        'xxx...',
        'xxx...',
        'xxxxx.',
        'xxxxxx',
        '.xxxxx',
      ],
      [
        'xxxx...',
        'xxxx...',
        'xxxx...',
        'xxxx...',
        'xxxx...',
        'xxxxxx.',
        'xxxxxxx',
        '.xxxxxx',
      ],
    ],
  },
  {
    name: 'Canadian Touque',
    inText: 'Canadian Touque', // keeps its capitals mid-sentence
    yarn: 'sky',
    shapes: [
      [
        '..xx..',
        '.xxxx.',
        '.xxxx.',
        '.xxxx.',
        'xxxxxx',
      ],
      [
        '...x...',
        '..xxx..',
        '.xxxxx.',
        '.xxxxx.',
        '.xxxxx.',
        'xxxxxxx',
      ],
      [
        '...xx...',
        '..xxxx..',
        '.xxxxxx.',
        '.xxxxxx.',
        '.xxxxxx.',
        'xxxxxxxx',
        'xxxxxxxx',
      ],
    ],
  },
  {
    name: 'Trousers',
    yarn: 'lilac',
    shapes: [
      [
        'xxxxx',
        'xxxxx',
        'xx.xx',
        'xx.xx',
        'xx.xx',
        'xx.xx',
      ],
      [
        'xxxxxxx',
        'xxxxxxx',
        'xxx.xxx',
        'xx...xx',
        'xx...xx',
        'xx...xx',
        'xx...xx',
      ],
      [
        'xxxxxxx',
        'xxxxxxx',
        'xxxxxxx',
        'xxx.xxx',
        'xxx.xxx',
        'xx...xx',
        'xx...xx',
        'xx...xx',
      ],
    ],
  },
  {
    name: 'Mitten',
    yarn: 'cocoa',
    shapes: [
      [
        '..xxx',
        '..xxx',
        'x.xxx',
        'xxxxx',
        '.xxxx',
        '..xxx',
      ],
      [
        '..xxx.',
        '..xxxx',
        'x.xxxx',
        'xxxxxx',
        '.xxxxx',
        '..xxxx',
        '..xxxx',
      ],
      [
        '..xxxx.',
        '..xxxxx',
        '..xxxxx',
        'x.xxxxx',
        'xxxxxxx',
        '.xxxxxx',
        '..xxxxx',
        '..xxxxx',
      ],
    ],
  },
  {
    name: 'Dress',
    yarn: 'mint',
    shapes: [
      [
        '.x..x.',
        '.xxxx.',
        '..xx..',
        '..xx..',
        '.xxxx.',
        'xxxxxx',
      ],
      [
        '.xx.xx.',
        '.xxxxx.',
        '..xxx..',
        '..xxx..',
        '.xxxxx.',
        'xxxxxxx',
        'xxxxxxx',
      ],
      [
        '.xx..xx.',
        '.xxxxxx.',
        '..xxxx..',
        '...xx...',
        '..xxxx..',
        '.xxxxxx.',
        'xxxxxxxx',
        'xxxxxxxx',
      ],
    ],
  },
];

export const DIRS = { up: [-1, 0], down: [1, 0], left: [0, -1], right: [0, 1] };
const DIR_NAMES = Object.keys(DIRS);
const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

export const PESTS = {
  mothball: { name: 'Mothball', from: 1, step: 620, life: 99, about: 'Rolls in a straight line.' },
  needle: { name: 'Needle', from: 2, step: 900, life: 9, about: 'Mends the holes you made.' },
  spider: { name: 'Spider', from: 3, step: 760, life: 18, about: 'Turns without warning.' },
  kitten: { name: 'Kitten', from: 4, step: 1500, life: 9, about: 'Slow, but it chases you.' },
};

const WARNING_MS = 1300;
const GRACE_MS = 2200;
const START_MOTHS = 5;
const MAX_MOTHS = 5;
/** Moths a player comes back with after passing the check. */
export const CONTINUE_MOTHS = 3;
const FLUTTER_MS = 110; // time per patch when flying to a tapped patch

export const garmentFor = (s, level) => GARMENTS[s.order[level - 1]];
const pickGarments = (rng) => rng.shuffle(GARMENTS.map((_, i) => i)).slice(0, LEVELS_PER_TIER);
export const cellAt = (s, r, c) => (c >= 0 && c < s.cols ? s.cells[s.lookup[r * s.cols + c]] : undefined);
export const remaining = (s) => s.cells.filter((x) => x.item.ok && !x.eaten).length;

/** 0 easy, 1 medium, 2 hard. A game steps up after every LEVELS_PER_TIER levels. */
const tierFor = (difficulty, level) => Math.min(2, difficulty + Math.floor((level - 1) / LEVELS_PER_TIER));

/** `kept` carries the rule and the moth over when a lost level is played again. */
function buildLevel(s, rng, kept = {}) {
  const garment = garmentFor(s, s.level);
  const tier = tierFor(s.difficulty, s.level);
  const shape = garment.shapes[tier];
  const rows = shape.length;
  const cols = shape[0].length;
  const rule = kept.rule ?? ruleFor(s.topic, rng, tier);
  const spots = [];
  const lookup = []; // grid position -> index in cells, for cellAt()
  shape.forEach((row, r) => [...row].forEach((ch, c) => {
    if (ch !== 'x') return;
    lookup[r * cols + c] = spots.length;
    spots.push([r, c]);
  }));

  const rightShare = 0.4 - tier * 0.04; // small boards need more to eat
  const right = Math.round(spots.length * (rightShare + rng.next() * 0.08));
  const flags = rng.shuffle(spots.map((_, i) => i < right));
  const cells = spots.map(([r, c], i) => ({ id: `${r}-${c}`, r, c, eaten: false, item: rule.item(rng, flags[i]) }));

  // A new garment starts on the patch nearest the middle.
  const far = ([r, c]) => Math.hypot(r - (rows - 1) / 2, c - (cols - 1) / 2);
  const [r0, c0] = spots.reduce((a, b) => (far(b) < far(a) ? b : a));
  const moth = kept.moth ?? { r: r0, c: c0, facing: 'up' };
  const pocket = s.level > 1 ? rng.pick(cells.filter((x) => x.r !== moth.r || x.c !== moth.c)).id : null;

  return {
    ...s,
    phase: 'playing',
    tier,
    rows,
    cols,
    garment,
    rule,
    cells,
    lookup,
    pocket,
    moth,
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
  const rng = makeRng(seed);
  return buildLevel(
    {
      topic,
      difficulty,
      pestsOn: pests,
      order: pickGarments(rng),
      level: 1,
      score: 0,
      moths: START_MOTHS,
      misses: [],
      munched: 0,
      nextId: 1,
      fx: { n: 0, type: null },
    },
    rng,
  );
}

export function nextLevel(s) {
  if (s.phase !== 'cleared') return s;
  return buildLevel({ ...s, level: s.level + 1 }, makeRng(s.seed));
}

/** Passed the check: the same garment and rule with fresh patches, and no score. */
export function continueGame(s) {
  if (s.phase !== 'lesson' || !isPassed(s.lesson)) return s;
  const back = { ...s, lesson: null, moths: CONTINUE_MOTHS, score: 0, misses: [] };
  return buildLevel(back, makeRng(s.seed), { rule: s.rule, moth: s.moth });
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
    const { parts, why, work = why } = cell.item;
    const miss = { level: s.level, rule: s.rule.parts, parts, why, work };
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

  // Every third garment earns a moth, and so does stepping up to medium or hard,
  // but a player never has more than MAX_MOTHS.
  const stepUp = tierFor(s.difficulty, s.level + 1) > s.tier;
  const spare = (stepUp || s.level % 3 === 0) && s.moths < MAX_MOTHS;
  // The next five garments are picked now, so the player can be told what's next.
  const rng = makeRng(s.seed);
  const order = s.level % LEVELS_PER_TIER === 0 ? [...s.order, ...pickGarments(rng)] : s.order;
  return {
    ...next,
    goal: null,
    phase: 'cleared',
    score: next.score + 50,
    moths: s.moths + spare,
    spare,
    stepUp,
    order,
    seed: rng.seed(),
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

/** After a mistake: carry on from the same patch, with the pests shooed away. */
export function resume(s) {
  if (s.phase !== 'oops') return s;
  return {
    ...s,
    phase: 'playing',
    oops: null,
    pests: [],
    spawnIn: 3000,
    grace: GRACE_MS,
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

const speedUp = (s) => Math.max(0.6, 1.25 - s.tier * 0.15 - s.level * 0.04);
/** How many pests may be out at once: never more than two. */
const crowd = (s) => (s.tier === 0 && s.level < 3 ? 1 : 2);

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
    if (pests.length < crowd(s)) {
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
    case 'learn': return startLesson(s);
    case 'teach': return showLesson(s);
    case 'question': return nextQuestion(s);
    case 'answer': return answer(s, action.index);
    case 'continue': return continueGame(s);
    default: return s;
  }
}
