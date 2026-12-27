import { describe, expect, it } from 'vitest';
import { garmentFor, newGame, reducer, remaining } from '../src/engine.js';
import { isPassed } from '../src/lesson.js';
import { TOPICS, toText } from '../src/topics.js';

const start = (over = {}) => newGame({ topic: 'factors', difficulty: 0, seed: 7, ...over });
const go = (s, ...types) => types.reduce((x, type) => reducer(x, { type }), s);
const bite = (s, ok) => {
  const cell = s.cells.find((x) => x.item.ok === ok && !x.eaten);
  return reducer({ ...s, moth: { ...s.moth, r: cell.r, c: cell.c } }, { type: 'munch' });
};
const loseByBites = (s) => {
  while (s.phase !== 'over') s = bite(go(s, 'resume'), false);
  return s;
};
const loseToPest = (s) => {
  const { r, c } = s.moth;
  const pests = [{ id: 1, kind: 'kitten', r, c, dir: 'up', warn: 0, wait: 900, steps: 9 }];
  return reducer({ ...s, moths: 1, grace: 0, pocket: null, pests }, { type: 'tick', ms: 10 });
};
const clear = (s) => {
  while (s.phase === 'playing') s = bite(s, true);
  return s;
};
const reply = (s, ok) => reducer(s, { type: 'answer', index: s.lesson.choices.findIndex((x) => x.ok === ok) });
/** Answers in order, moving on after each but the last. */
const replies = (s, answers) => answers.reduce((x, ok, i) => reply(i ? go(x, 'question') : x, ok), s);

describe('losing the last moth', () => {
  it('teaches first after wrong bites, starting from them', () => {
    const s = go(loseByBites(start()), 'learn');
    expect(s).toMatchObject({ phase: 'lesson', lesson: { step: 'teach' } });
    expect(s.lesson.misses).toHaveLength(5);
    expect(go(s, 'question').lesson.step).toBe('check');
  });

  it('goes straight to the check when only pests were to blame, and teaches after a miss', () => {
    let s = loseToPest(start());
    expect(s.phase).toBe('over');
    s = go(s, 'learn');
    expect(s.lesson.step).toBe('check');
    s = go(reply(s, false), 'teach');
    expect(s.lesson).toMatchObject({ step: 'teach', answers: [false] });
    expect(go(s, 'question').lesson).toMatchObject({ step: 'check', answers: [false], picked: null });
  });

  it('asks first about the bites that went wrong, and the answers not found yet', () => {
    let s = start({ topic: 'multiples', difficulty: 1 });
    const eaten = toText(s.cells.find((x) => x.item.ok).item.parts);
    s = go(loseByBites(bite(s, true)), 'learn', 'question');
    const missed = s.lesson.misses.map((x) => toText(x.parts));
    for (const x of s.lesson.choices.filter((x) => !x.ok)) expect(missed).toContain(toText(x.parts));
    expect(toText(s.lesson.choices.find((x) => x.ok).parts)).not.toBe(eaten);
  });

  it('ignores wrong bites from earlier garments', () => {
    let s = go(clear(go(bite(start(), false), 'resume')), 'next');
    expect(s.misses).toHaveLength(1);
    s = go(loseToPest(s), 'learn');
    expect(s.lesson.step).toBe('check');
  });
});

describe('the check', () => {
  const check = () => go(loseToPest(start()), 'learn');

  it.each([
    [[true, true, true, true], false],
    [[true, true, true, true, true], true],
    [[true, false, true, true, true], true],
    [[true, false, false, true, true], false],
    [[false, false, true, true, true, true], true],
    [[true, false, true, false, true, true, true], true],
  ])('answers %j, passed: %s', (answers, passed) => {
    const s = replies(check(), answers);
    expect(isPassed(s.lesson)).toBe(passed);
    expect(go(s, 'continue').phase).toBe(passed ? 'playing' : 'lesson');
  });

  it('takes one answer per question', () => {
    const s = reply(check(), false);
    expect(reply(s, true)).toBe(s);
    const fresh = check();
    expect(go(fresh, 'question')).toBe(fresh); // can't skip one
  });
});

describe('continuing', () => {
  const passed = (s) => replies(go(loseToPest(s), 'learn'), Array(5).fill(true));

  it('brings back the same garment and rule with fresh patches, three moths and no score', () => {
    const before = go(clear(go(clear(start()), 'next')), 'next');
    const s = go(passed(before), 'continue');
    expect(s).toMatchObject({ phase: 'playing', level: 3, tier: 0, moths: 3, score: 0, misses: [], pests: [] });
    expect(s.garment).toBe(before.garment);
    expect(s.moth).toMatchObject({ r: before.moth.r, c: before.moth.c });
    expect(s.rule).toBe(before.rule);
    expect(remaining(s)).toBeGreaterThan(0);
    const labels = (x) => x.cells.map((c) => toText(c.item.parts)).join();
    expect(labels(s)).not.toBe(labels(before));
    expect(go(clear(s), 'next').garment).toBe(garmentFor(before, 4));
  });
});

describe.each(TOPICS.map((t) => t.id))('%s', (topic) => {
  it('has a lesson and fair questions at every difficulty', () => {
    for (const difficulty of [0, 1, 2]) {
      for (let seed = 1; seed <= 60; seed++) {
        let s = go(loseByBites(start({ topic, difficulty, seed })), 'learn');
        const { idea, examples = [], tip = [] } = s.rule.lesson;
        const onBoard = new Set(s.cells.map((x) => toText(x.item.parts)));
        expect(s.lesson.fits.length).toBeGreaterThan(1);
        for (const parts of [idea, tip, ...examples]) expect(toText(parts)).not.toMatch(/undefined|NaN|Infinity|\.\d/);
        for (let i = 0; i < 8; i++) {
          s = go(s, 'question');
          const { choices } = s.lesson;
          for (const x of choices) expect(onBoard).toContain(toText(x.parts));
          expect(choices.filter((x) => x.ok)).toHaveLength(1);
          expect(new Set(choices.map((x) => toText(x.parts))).size, `${s.rule.text} ${seed}`).toBe(4);
          s = reply(s, false);
        }
      }
    }
  });
});

it('shows correct working for fraction expressions', () => {
  const value = (f) => (typeof f === 'string' ? Number(f) : f.n / f.d);
  const apply = { '+': (a, b) => a + b, '−': (a, b) => a - b, '×': (a, b) => a * b, '÷': (a, b) => a / b };
  for (const difficulty of [0, 1, 2]) {
    for (let seed = 1; seed <= 40; seed++) {
      for (const { item } of start({ topic: 'expressions', difficulty, seed }).cells) {
        const sides = [[]];
        for (const p of item.work) p === '=' ? sides.push([]) : sides.at(-1).push(p);
        const totals = sides.map((x) => (x.length === 1 ? value(x[0]) : apply[x[1]](value(x[0]), value(x[2]))));
        for (const t of totals) expect(t, toText(item.work)).toBeCloseTo(totals[0], 9);
      }
    }
  }
});
