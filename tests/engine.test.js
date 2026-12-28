import { describe, expect, it } from 'vitest';
import * as g from '../src/engine.js';

// A game that opens on the scarf, so tests can count on a full grid.
const SCARF_FIRST = Array.from({ length: 100 }, (_, i) => i + 1).find(
  (seed) => g.newGame({ topic: 'multiples', difficulty: 0, seed }).garment.name === 'Scarf',
);

const start = (over = {}) => g.newGame({ topic: 'multiples', difficulty: 0, seed: SCARF_FIRST, ...over });
const put = (s, cell) => ({ ...s, moth: { ...s.moth, r: cell.r, c: cell.c } });
const clear = (s) => {
  while (s.phase === 'playing') s = g.munch(put(s, s.cells.find((x) => x.item.ok && !x.eaten)));
  return s;
};
const pest = (kind, r, c, dir, more = {}) => ({ id: 99, kind, r, c, dir, warn: 0, wait: 10, steps: 9, ...more });

describe('boards', () => {
  it.each([[0, 6], [1, 7], [2, 8]])('at difficulty %i every garment fits a grid of %i and is all reachable, and only the scarf is a full grid', (difficulty, size) => {
    const seen = new Set();
    for (let seed = 1; seed <= 20; seed++) {
      const s = start({ difficulty, seed });
      seen.add(s.garment.name);
      expect(Math.max(s.rows, s.cols), s.garment.name).toBeLessThanOrEqual(size);
      if (s.garment.name === 'Scarf') expect(s.cells).toHaveLength(size * size);
      else expect(s.cells.length, s.garment.name).toBeLessThan(s.rows * s.cols);
      for (const x of s.cells) {
        expect(g.cellAt(s, x.r, x.c)).toBe(x);
        if (x.r === s.moth.r && x.c === s.moth.c) continue;
        expect(g.stepToward(s, x.r, x.c), `${s.garment.name} ${x.id}`).toBeTruthy();
      }
    }
    expect(seen.size).toBe(g.GARMENTS.length);
  });
});

describe('garment order', () => {
  const names = (seed) => {
    let s = start({ seed });
    const seen = [];
    for (let i = 0; i < 15; i++) {
      seen.push(s.garment.name);
      s = clear(s);
      const promised = g.garmentFor(s, s.level + 1).name;
      s = g.nextLevel(s);
      expect(s.garment.name).toBe(promised);
    }
    return [seen.slice(0, 5), seen.slice(5, 10), seen.slice(10)];
  };
  const games = Array.from({ length: 30 }, (_, i) => names(i + 1));

  it('never repeats a garment within a difficulty', () => {
    for (const five of games.flat()) expect(new Set(five).size).toBe(5);
  });

  it('is random: any garment can come first, and each game and difficulty differs', () => {
    expect(new Set(games.map((x) => x[0][0])).size).toBe(g.GARMENTS.length);
    expect(new Set(games.map((x) => x[0].join())).size).toBeGreaterThan(20);
    expect(games.filter((x) => x[0].join() !== x[1].join()).length).toBeGreaterThan(20);
  });
});

describe('munching', () => {
  it('scores right patches and grows with the streak', () => {
    let s = start();
    const [a, b] = s.cells.filter((x) => x.item.ok);
    s = g.munch(put(s, a));
    expect(s.score).toBe(10);
    expect(g.munch(s)).toBe(s); // a hole can't be eaten twice
    s = g.munch(put(s, b));
    expect(s.score).toBe(21);
  });

  it('costs a moth for a wrong patch and records why', () => {
    let s = start();
    s = g.munch(put(s, s.cells.find((x) => !x.item.ok)));
    expect(s).toMatchObject({ phase: 'oops', moths: 4, oops: { type: 'wrong' } });
    expect(s.misses).toHaveLength(1);
    expect(g.resume(s).phase).toBe('playing');
  });

  it('keeps the moth where it lost its life, with the pests gone', () => {
    let s = start();
    const corner = { ...s.moth, r: 0, c: 0 };
    s = { ...s, moth: corner, grace: 0, pests: [pest('spider', 0, 0, 'up', { wait: 500 }), pest('kitten', 0, 1, 'left')] };
    s = g.tick(s, 50);
    expect(s.phase).toBe('oops');
    s = g.resume(s);
    expect(s).toMatchObject({ phase: 'playing', moth: corner, pests: [] });
    expect(s.grace).toBeGreaterThan(2000);
  });

  it('ends the game when the moths run out', () => {
    let s = start();
    for (let i = 0; i < 5; i++) s = g.munch(put(g.resume(s), s.cells.find((x) => !x.item.ok && !x.eaten)));
    expect(s).toMatchObject({ phase: 'over', moths: 0 });
  });

  it('clears the garment, then gives a spare moth on the third', () => {
    let s = clear({ ...start(), moths: 3 });
    expect(s.phase).toBe('cleared');
    s = clear(g.nextLevel(clear(g.nextLevel(s))));
    expect(s).toMatchObject({ level: 3, moths: 4, spare: true });
  });
});

describe('stepping up', () => {
  const finish = (s, levels) => {
    for (let i = 0; i < levels; i++) s = g.nextLevel(clear(s));
    return s;
  };

  it('moves to medium and then hard after every five levels, with a moth back each time', () => {
    const last = finish(start(), 4);
    expect(last).toMatchObject({ level: 5, tier: 0 });
    const medium = g.nextLevel(clear({ ...last, moths: 3 }));
    expect(medium).toMatchObject({ level: 6, tier: 1, moths: 4 });

    const hard = g.nextLevel(clear({ ...finish(medium, 4), moths: 2 }));
    expect(hard).toMatchObject({ level: 11, tier: 2, moths: 3 });

    // Nothing comes after hard.
    expect(clear({ ...finish(hard, 4), moths: 5 })).toMatchObject({ level: 15, stepUp: false });
  });

  it('never goes over five moths', () => {
    let s = start();
    for (let i = 0; i < 16; i++) {
      s = clear(s);
      expect(s).toMatchObject({ moths: 5, spare: false });
      s = g.nextLevel(s);
    }
  });
});

describe('tapping', () => {
  it('flies to a far patch, and an arrow key takes over', () => {
    let s = g.tap(start({ pests: false, difficulty: 2 }), 6, 5);
    const flying = s;
    for (let i = 0; i < 40; i++) s = g.tick(s, 50);
    expect(s).toMatchObject({ moth: { r: 6, c: 5 }, goal: null });
    s = g.reducer(flying, { type: 'move', dir: 'left' });
    const { r, c } = s.moth;
    for (let i = 0; i < 40; i++) s = g.tick(s, 50);
    expect(s.moth).toMatchObject({ r, c });
  });

  it('munches when the moth itself is tapped', () => {
    let s = start();
    s = put(s, s.cells.find((x) => x.item.ok));
    expect(g.tap(s, s.moth.r, s.moth.c).munched).toBe(1);
  });
});

describe('pests', () => {
  const ready = (over) => ({ ...start(), grace: 0, spawnIn: 1e9, ...over });

  it('catch the moth, but not during the grace period or in a pocket', () => {
    const s = ready();
    const on = { pests: [pest('spider', s.moth.r, s.moth.c, 'up', { wait: 500 })] };
    expect(g.tick({ ...s, ...on }, 50)).toMatchObject({ phase: 'oops', oops: { type: 'caught', pest: 'spider' } });
    expect(g.tick({ ...s, ...on, grace: 900 }, 50).phase).toBe('playing');
    expect(g.tick({ ...s, ...on, pocket: `${s.moth.r}-${s.moth.c}` }, 50).phase).toBe('playing');
  });

  it('a mothball rolls straight across and leaves', () => {
    let s = ready({ pests: [pest('mothball', 1, 0, 'right')] });
    const path = [];
    for (let i = 0; i < 200 && s.pests.length; i++) {
      path.push(s.pests[0].c);
      s = g.tick(s, 50);
    }
    expect([...new Set(path)]).toEqual([0, 1, 2, 3, 4, 5]);
    expect(s.pests).toEqual([]);
  });

  it('a needle mends holes', () => {
    let s = ready({ pests: [pest('needle', 1, 0, 'right')] });
    s = { ...s, cells: s.cells.map((x) => (x.id === '1-1' ? { ...x, eaten: true } : x)) };
    s = g.tick(s, 50);
    expect(g.cellAt(s, 1, 1).eaten).toBe(false);
  });

  it('a needle never costs a life, wherever it meets the moth', () => {
    let s = ready();
    const { r, c } = s.moth;
    s = { ...s, pests: [pest('needle', r, c - 1, 'right')] };
    let met = false;
    while (s.pests.length) {
      s = g.tick(s, 50);
      met ||= s.pests.some((p) => p.r === r && p.c === c);
    }
    expect(met).toBe(true);
    expect(s).toMatchObject({ phase: 'playing', moths: 5 });
    // Flying onto one is safe too.
    s = { ...s, pests: [pest('needle', r, c + 1, 'left', { wait: 500 })] };
    expect(g.move(s, 'right')).toMatchObject({ phase: 'playing', moths: 5, moth: { r, c: c + 1 } });
  });

  it('the kitten and spider share the slowest speed', () => {
    const { kitten, spider, ...others } = g.PESTS;
    expect(spider.step).toBe(kitten.step);
    for (const p of Object.values(others)) expect(kitten.step).toBeGreaterThan(p.step * 1.5);
  });

  it('keep one speed on every level and difficulty', () => {
    // A mothball crossing the same open row takes as long on level 15 as on level 1.
    const crossing = (s) => {
      const row = Array.from({ length: 5 }, (_, c) => ({ id: `0-${c}`, r: 0, c, eaten: false, item: { ok: false } }));
      s = { ...s, cols: 5, cells: row, lookup: [0, 1, 2, 3, 4], grace: 1e9, spawnIn: 1e9, pests: [pest('mothball', 0, 0, 'right')] };
      let ticks = 0;
      for (; s.pests.length; ticks++) s = g.tick(s, 50);
      return ticks;
    };
    const first = crossing(start());
    for (const difficulty of [0, 1, 2]) {
      let s = start({ difficulty });
      expect(crossing(s), `difficulty ${difficulty}`).toBe(first);
      for (let level = 2; level <= 15; level++) {
        s = g.nextLevel(clear(s));
        expect(crossing(s), `level ${level}`).toBe(first);
      }
    }
  });

  it('a kitten closes in on the moth', () => {
    let s = ready();
    s = { ...s, moth: { ...s.moth, r: 0, c: 1 }, pests: [pest('kitten', 3, 4, 'left')] };
    for (let i = 0; i < 400 && s.phase === 'playing'; i++) s = g.tick(s, 50);
    expect(s.oops).toEqual({ type: 'caught', pest: 'kitten' });
  });

  it('stay away when switched off', () => {
    let s = start({ pests: false });
    for (let i = 0; i < 2000; i++) s = g.tick(s, 50);
    expect(s.pests).toEqual([]);
  });

  it('come one at a time on every difficulty', () => {
    for (const difficulty of [0, 1, 2]) {
      let s = start({ difficulty });
      let most = 0;
      for (let level = 1; level < 12; level++) {
        for (let i = 0; i < 1200; i++) {
          s = g.tick({ ...s, grace: 1e6 }, 50);
          most = Math.max(most, s.pests.length);
        }
        s = g.nextLevel(clear(s));
      }
      expect(most).toBe(1);
    }
  });

  it('never leave the garment over a long random run', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s = start({ seed, topic: 'mix', difficulty: 2 });
      for (let level = 1; level < 7; level++) {
        for (let i = 0; i < 1500; i++) {
          s = g.tick({ ...s, grace: 1e6 }, 50);
          for (const p of s.pests) expect(g.cellAt(s, p.r, p.c)).toBeTruthy();
        }
        s = g.nextLevel(clear(s));
      }
    }
  });
});
