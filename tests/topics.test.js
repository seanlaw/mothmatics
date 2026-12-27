import { describe, expect, it } from 'vitest';
import { makeRng } from '../src/random.js';
import { TOPICS, toText } from '../src/topics.js';

// Works out each patch from the text a player sees, without using the game's own
// arithmetic, so a bug in the question maker can't hide itself.
const num = (t) => {
  const mixed = t.match(/^(\d+) (\d+)\/(\d+)$/);
  if (mixed) return +mixed[1] + mixed[2] / mixed[3];
  const [n, d = 1] = t.split('/').map(Number);
  return n / d;
};
const calc = (t) => {
  const m = t.match(/^(\S+) ([+−×÷]) (\S+)$/);
  if (!m) return num(t);
  const [a, b] = [num(m[1]), num(m[3])];
  return { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]];
};
const near = (a, b) => Math.abs(a - b) < 1e-9;

function truth(rule, patch) {
  const target = num(rule.split(' ').pop());
  if (/^(Products|Quotients|Fractions equal to \d|Expressions)/.test(rule)) return near(calc(patch), target);
  if (rule.startsWith('Multiples')) return +patch % target === 0;
  if (rule.startsWith('Factors')) return target % +patch === 0;
  const isMixed = patch.includes(' ');
  const [n, d] = patch.split(' ').pop().split('/').map(Number);
  if (rule === 'Mixed numbers') return isMixed && n < d;
  if (rule === 'Proper fractions') return !isMixed && n < d;
  if (rule === 'Improper fractions') return !isMixed && n >= d;
  if (rule === 'Fractions equal to a whole number') return !isMixed && n % d === 0;
  throw new Error(`Unknown rule: ${rule}`);
}

describe.each(TOPICS.map((t) => [t.name, t]))('%s', (_, topic) => {
  it.each([0, 1, 2])('marks every patch correctly at tier %i', (tier) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = makeRng(seed);
      const rule = topic.rule(rng, tier);
      for (let i = 0; i < 24; i++) {
        const ok = i % 2 === 0;
        const item = rule.item(rng, ok);
        const text = toText(item.parts);
        expect(item.ok).toBe(ok);
        expect(truth(rule.text, text), `"${text}" for "${rule.text}"`).toBe(ok);
        expect(text).not.toMatch(/NaN|undefined|-|\/0|\/1\b/);
        const why = toText(item.why);
        expect(why).not.toMatch(/NaN|undefined/);
        // An explanation that ends in "= value" must be true.
        const eq = why.match(/^(\S+ [+−×÷] \S+) = (\S+)$/);
        if (eq) expect(near(calc(eq[1]), num(eq[2])), why).toBe(true);
      }
    }
  });

  it.each([0, 1, 2])('has enough variety at tier %i', (tier) => {
    for (let seed = 1; seed <= 150; seed++) {
      const rng = makeRng(seed);
      const rule = topic.rule(rng, tier);
      const seen = new Set();
      for (let i = 0; i < 60; i++) seen.add(toText(rule.item(rng, true).parts));
      expect(seen.size, rule.text).toBeGreaterThanOrEqual(4);
    }
  });
});
