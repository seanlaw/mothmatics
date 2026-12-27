// Question makers.
//
// Each topic has rule(rng, tier) which returns:
//   text    the instruction shown above the board
//   parts   the same instruction as display parts (so fractions can be stacked)
//   item(rng, ok) -> { parts, ok, why, work? }   one patch, right or wrong on purpose,
//           with a one-line reason and, where it helps, the full working
//   lesson  { idea, examples?, tip? }   how the rule works, each shown as parts
//
// `parts` is a list of strings and fractions. A fraction is { w?, n, d }.
// tier is 0 (easy), 1 (medium) or 2 (hard).

export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const frac = (n, d, w) => (w ? { w, n, d } : { n, d });
export const reduce = ({ n, d }) => {
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
};
export const same = (a, b) => a.n * b.d === b.n * a.d;

const add = (a, b) => reduce({ n: a.n * b.d + b.n * a.d, d: a.d * b.d });
const sub = (a, b) => reduce({ n: a.n * b.d - b.n * a.d, d: a.d * b.d });
const mul = (a, b) => reduce({ n: a.n * b.n, d: a.d * b.d });
const div = (a, b) => reduce({ n: a.n * b.d, d: a.d * b.n });

const partText = (p) =>
  typeof p === 'string' ? p : p.d === 1 && !p.w ? String(p.n) : `${p.w ? `${p.w} ` : ''}${p.n}/${p.d}`;
export const toText = (parts) => parts.map(partText).join(' ');

/** Show a fraction, but show whole numbers as plain digits. */
const show = (f) => (f.d === 1 ? String(f.n) : frac(f.n, f.d));

/** Retry a random maker until it gives a usable value. */
function attempt(make) {
  for (let i = 0; i < 2000; i++) {
    const v = make();
    if (v) return v;
  }
  throw new Error('No question found');
}

const rule = (parts, item, lesson) => ({ parts, text: toText(parts), item, lesson });

/* ---------- Whole numbers ---------- */

function multiplication(rng, tier) {
  const target = rng.pick(
    [
      [8, 10, 12, 18, 20, 24, 30, 40],
      [24, 36, 40, 48, 60, 72],
      [72, 84, 90, 96, 108, 120, 132, 144],
    ][tier],
  );
  const max = [10, 12, 24][tier];
  const pairs = [];
  for (let a = 1; a <= max; a++) if (target % a === 0 && target / a <= max) pairs.push([a, target / a]);

  return rule([`Products equal to ${target}`], (r, ok) => {
    const [a, b] = ok
      ? r.pick(pairs)
      : attempt(() => {
          const [x, y] = r.pick(pairs);
          const step = r.pick([-2, -1, 1, 2]);
          const p = r.chance(0.5) ? [x + step, y] : [x, y + step];
          return p[0] > 0 && p[1] > 0 && p[0] * p[1] !== target && p;
        });
    return { parts: [`${a} × ${b}`], ok, why: [`${a} × ${b} = ${a * b}`] };
  }, {
    idea: [`A product is what you get when you multiply. Work up through the numbers to find the pairs that make ${target}.`],
    examples: pairs.filter(([x, y]) => x <= y).map(([x, y]) => [`${x} × ${y} = ${target}`]),
    tip: ['Pairs work both ways round, so swap the numbers and it still fits.'],
  });
}

function division(rng, tier) {
  const target = rng.int(...[[2, 6], [3, 9], [6, 12]][tier]);
  const max = [10, 12, 12][tier];
  return rule([`Quotients equal to ${target}`], (r, ok) => {
    const divisor = r.int(tier === 0 ? 1 : 2, max);
    const q = ok ? target : attempt(() => {
      const v = target + r.pick([-2, -1, 1, 2]);
      return v > 0 && v;
    });
    return { parts: [`${q * divisor} ÷ ${divisor}`], ok, why: [`${q * divisor} ÷ ${divisor} = ${q}`] };
  }, {
    idea: [`A quotient is the answer to a division. To check one, multiply the second number by ${target}. If you get the first number, it fits.`],
    examples: [[`${[1, 2, 3, 4, 5].map((i) => `${target * i} ÷ ${i}`).join(', ')} and so on`]],
  });
}

const MULTIPLE_TIPS = {
  2: 'Multiples of 2 end in 0, 2, 4, 6 or 8.',
  3: 'Add up the digits. If that makes a multiple of 3, so is the number.',
  4: 'Or halve it twice. If you get a whole number, it fits.',
  5: 'Multiples of 5 end in 0 or 5.',
  6: 'It must be even, and its digits must add up to a multiple of 3.',
  9: 'Add up the digits. If that makes a multiple of 9, so is the number.',
  10: 'Multiples of 10 end in 0.',
};

function multiples(rng, tier) {
  const base = rng.pick([[2, 3, 4, 5, 10], [3, 4, 6, 7, 8, 9], [6, 7, 8, 9, 11, 12, 13, 14, 15]][tier]);
  const max = [10, 12, 14][tier];
  return rule([`Multiples of ${base}`], (r, ok) => {
    const n = ok ? base * r.int(1, max) : attempt(() => {
      const v = r.int(1, base * max);
      return v % base !== 0 && v;
    });
    const k = Math.floor(n / base);
    const why = ok
      ? [`${n} = ${base} × ${k}`]
      : k === 0
        ? [`${n} is smaller than ${base}, the first multiple of ${base}`]
        : [`${n} falls between ${base} × ${k} = ${base * k} and ${base} × ${k + 1} = ${base * (k + 1)}`];
    return { parts: [String(n)], ok, why };
  }, {
    idea: [`Multiples of ${base} are the numbers you land on when you count up in ${base}s.`],
    examples: [[`${[1, 2, 3, 4, 5].map((i) => base * i).join(', ')} and so on`]],
    tip: [`To check a number, divide it by ${base}. If nothing is left over, it fits.`, MULTIPLE_TIPS[base]].filter(Boolean),
  });
}

function factors(rng, tier) {
  const target = rng.pick(
    [
      [12, 16, 18, 20, 24, 30],
      [28, 32, 36, 40, 42, 45, 48, 54],
      [60, 64, 72, 80, 84, 90, 96, 100],
    ][tier],
  );
  const good = [];
  for (let i = 1; i <= target; i++) if (target % i === 0) good.push(i);
  return rule([`Factors of ${target}`], (r, ok) => {
    const n = ok ? r.pick(good) : attempt(() => {
      // Mostly numbers near a real factor, plus an occasional multiple, a common mix-up.
      const v = r.chance(0.12) ? target * r.int(2, 3) : r.pick(good) + r.int(1, 4);
      return target % v !== 0 && v;
    });
    const why = ok
      ? [`${n} × ${target / n} = ${target}`]
      : n > target
        ? [`${n} is bigger than ${target}, so it can't be a factor of ${target}`]
        : [`${target} ÷ ${n} leaves a remainder of ${target % n}`];
    return { parts: [String(n)], ok, why };
  }, {
    idea: [`A factor of ${target} divides into it with nothing left over. Factors come in pairs, so work up from 1.`],
    examples: good.filter((n) => n * n <= target).map((n) => [`${n} × ${target / n} = ${target}`]),
    tip: [`Every number in those pairs is a factor. ${target * 2} isn't one: it's a multiple, and a factor is never bigger than the number.`],
  });
}

/* ---------- Fractions ---------- */

const makeKind = {
  proper: (r, max) => {
    const d = r.int(2, max);
    return frac(r.int(1, d - 1), d);
  },
  // Greater than 1 and not a whole number.
  improper: (r, max) => attempt(() => {
    const d = r.int(2, max);
    const n = r.int(d + 1, d * 3);
    return n % d !== 0 && frac(n, d);
  }),
  whole: (r, max) => {
    const d = r.int(2, max);
    return frac(d * r.int(1, 4), d);
  },
  mixed: (r, max) => {
    const d = r.int(2, max);
    return frac(r.int(1, d - 1), d, r.int(1, 5));
  },
};

const describeKind = {
  proper: (f) => [f, `is a proper fraction: ${f.n} is less than ${f.d}`],
  improper: (f) => [f, `is an improper fraction: ${f.n} is more than ${f.d}`],
  whole: (f) => [f, `equals ${f.n / f.d}, so it is improper and equal to a whole number`],
  mixed: (f) => [f, 'is a mixed number: a whole number and a fraction'],
};

const TYPE_RULES = [
  {
    text: 'Proper fractions',
    kinds: ['proper'],
    idea: 'A proper fraction is less than 1, so its top number is smaller than its bottom number.',
  },
  {
    text: 'Improper fractions',
    kinds: ['improper', 'improper', 'whole'],
    idea: 'An improper fraction is 1 or more, so its top number is the same as its bottom number or bigger.',
  },
  {
    text: 'Mixed numbers',
    kinds: ['mixed'],
    idea: 'A mixed number has a whole number with a fraction beside it.',
  },
  {
    text: 'Fractions equal to a whole number',
    kinds: ['whole'],
    idea: 'A fraction is a division: top divided by bottom. It equals a whole number when nothing is left over.',
  },
];

function fractionTypes(rng, tier) {
  const max = [6, 10, 15][tier];
  const chosen = rng.pick(tier === 0 ? TYPE_RULES.slice(0, 3) : TYPE_RULES);
  const wrong = Object.keys(makeKind).filter((k) => !chosen.kinds.includes(k));
  return rule([chosen.text], (r, ok) => {
    const kind = r.pick(ok ? chosen.kinds : wrong);
    const f = makeKind[kind](r, max);
    return { parts: [f], ok, why: describeKind[kind](f) };
  }, { idea: [chosen.idea] });
}

function equivalents(rng, tier) {
  const [n, d] = rng.pick(
    [
      [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4]],
      [[2, 3], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6]],
      [[3, 8], [5, 8], [7, 8], [4, 7], [5, 9], [3, 2], [5, 3], [7, 4]],
    ][tier],
  );
  const base = { n, d };
  // On harder tiers the target itself may need simplifying first.
  const scale = tier === 0 ? 1 : rng.pick([1, 2, 3]);
  const target = frac(n * scale, d * scale);
  const maxK = [6, 8, 9][tier];
  const simplest = reduce(base);

  return rule(['Fractions equal to', target], (r, ok) => {
    const f = attempt(() => {
      const k = r.int(1, maxK);
      if (ok) return k !== scale && frac(n * k, d * k);
      const style = r.int(0, 3);
      let v;
      if (style === 0) v = frac(n * k + r.pick([-1, 1]), d * k);
      else if (style === 1) v = frac(n * k, d * k + r.pick([-1, 1]));
      else if (style === 2) v = frac(n + k, d + k); // adding instead of multiplying
      else v = frac(d * k, n * k); // upside down
      return v.n > 0 && v.d > 1 && !same(v, base) && v;
    });
    const s = reduce(f);
    const why = s.d === f.d ? [f, 'is already in simplest form'] : [f, 'simplifies to', show(s)];
    if (!ok) why.push('and the target is', frac(simplest.n, simplest.d));
    return { parts: [f], ok, why };
  }, {
    idea: ['Multiply or divide the top and bottom by the same number, and the fraction stays the same size.'],
    examples: [
      ...(scale > 1 ? [[target, '=', base, `(both ÷ ${scale})`]] : []),
      ...[2, 3, 4].filter((k) => k !== scale).slice(0, 2).map((k) => [base, '=', frac(n * k, d * k), `(both × ${k})`]),
    ],
    tip: ['Adding the same number to both changes the size:', frac(n + 1, d + 1), 'is not equal to', base],
  });
}

const EXPRESSION_TARGETS = [
  [[1, 2], [2, 3], [3, 4], [3, 5], [4, 5], [5, 6], [1, 1]],
  [[1, 2], [2, 3], [3, 4], [5, 6], [7, 12], [5, 12], [1, 1], [5, 4]],
  [[1, 2], [2, 3], [3, 4], [1, 3], [3, 8], [5, 6], [3, 2], [1, 1]],
];

function solveFor(r, target, tier) {
  return attempt(() => {
    if (tier === 0) {
      // Same denominator, adding or subtracting.
      const d = target.d * r.int(1, Math.floor(12 / target.d));
      const t = (target.n * d) / target.d;
      if (d < 3) return null;
      if (r.chance(0.5)) {
        if (t < 2) return null;
        const k = r.int(1, t - 1);
        return { a: frac(k, d), op: '+', b: frac(t - k, d) };
      }
      const k = r.int(1, d - 1);
      return { a: frac(t + k, d), op: '−', b: frac(k, d) };
    }
    const op = r.pick(tier === 1 ? ['+', '−'] : ['+', '−', '×', '×', '÷', '÷']);
    const d = r.int(2, tier === 1 ? 8 : 10);
    const a = reduce({ n: r.int(1, d * 2 - 1), d });
    const b = { '+': sub, '−': (t, x) => sub(x, t), '×': div, '÷': (t, x) => div(x, t) }[op](target, a);
    if (a.d === 1 || b.n <= 0 || b.d > 12 || b.n > 12 || b.d < 2) return null;
    return { a, op, b };
  });
}

/** a op b with every step shown. */
function workOut({ a, op, b }) {
  const steps = [a, op, b];
  let raw;
  if (op === '+' || op === '−') {
    const d = (a.d * b.d) / gcd(a.d, b.d);
    const [x, y] = [a, b].map((f) => (f.n * d) / f.d);
    if (a.d !== b.d) steps.push('=', frac(x, d), op, frac(y, d));
    raw = frac(op === '+' ? x + y : x - y, d);
  } else {
    const by = op === '×' ? b : frac(b.d, b.n);
    if (op === '÷') steps.push('=', a, '×', by);
    raw = frac(a.n * by.n, a.d * by.d);
  }
  steps.push('=', raw);
  const simple = reduce(raw);
  if (simple.d !== raw.d) steps.push('=', show(simple));
  return steps;
}

const EXPRESSION_LESSONS = [
  { idea: ['When the bottom numbers match, add or subtract the top numbers and keep the bottom. Then simplify.'] },
  {
    idea: ['Make the bottom numbers match first. Then add or subtract the top numbers, and simplify.'],
    tip: ['Whatever you multiply the bottom by, multiply the top by it too.'],
  },
  {
    idea: ['To add or subtract, make the bottom numbers match first. To multiply, multiply the tops and multiply the bottoms. To divide, flip the second fraction and multiply.'],
  },
];

function expressions(rng, tier) {
  const pool = EXPRESSION_TARGETS[tier].map(([n, d]) => ({ n, d }));
  const target = rng.pick(pool);
  const others = pool.filter((t) => !same(t, target));
  return rule(['Expressions equal to', show(target)], (r, ok) => {
    const value = ok ? target : r.pick(others);
    const { a, op, b } = solveFor(r, value, tier);
    return { parts: [a, op, b], ok, why: [a, op, b, '=', show(value)], work: workOut({ a, op, b }) };
  }, EXPRESSION_LESSONS[tier]);
}

export const TOPICS = [
  { id: 'multiplication', name: 'Multiplication', sample: ['6 × 4'], rule: multiplication },
  { id: 'division', name: 'Division', sample: ['42 ÷ 7'], rule: division },
  { id: 'multiples', name: 'Multiples', sample: ['7, 14, 21'], rule: multiples },
  { id: 'factors', name: 'Factors', sample: ['1, 2, 3, 6'], rule: factors },
  { id: 'types', name: 'Fraction types', sample: [frac(1, 3, 2)], rule: fractionTypes },
  { id: 'equivalents', name: 'Equivalent fractions', sample: [frac(1, 2), '=', frac(3, 6)], rule: equivalents },
  { id: 'expressions', name: 'Fraction expressions', sample: [frac(1, 4), '+', frac(2, 4)], rule: expressions },
];

/** "mix" picks a different topic for each garment. */
export function ruleFor(topicId, rng, tier) {
  const topic = topicId === 'mix' ? rng.pick(TOPICS) : TOPICS.find((t) => t.id === topicId);
  return topic.rule(rng, tier);
}
