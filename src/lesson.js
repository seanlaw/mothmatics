// The way back in after the last moth is lost: a short lesson on the rule, then
// a quick check with no pests and no clock. Like engine.js, there is no React
// here, and every function takes a game state and returns a new one.
import { makeRng } from './random.js';
import { toText } from './topics.js';

/** Pass by getting PASS_RIGHT of the last CHECK_LENGTH questions right. */
export const CHECK_LENGTH = 5;
export const PASS_RIGHT = 4;
const CHOICES = 4;

const lastAnswers = (answers) => answers.slice(-CHECK_LENGTH);
export const isPassed = ({ answers }) =>
  answers.length >= CHECK_LENGTH && lastAnswers(answers).filter(Boolean).length >= PASS_RIGHT;

/** Wrong bites on the garment being played, which the lesson starts from. */
export const missesHere = (s) => s.misses.filter((m) => m.level === s.level);

const textOf = (item) => toText(item.parts);

/** The failed level's own patches, each different one listed once. */
function patches(s) {
  const found = new Map();
  // Uneaten ones first: those are the answers the player hadn't found.
  for (const { item, eaten } of [...s.cells].sort((a, b) => a.eaten - b.eaten)) {
    if (!found.has(textOf(item))) found.set(textOf(item), { ...item, eaten });
  }
  return [...found.values()];
}

/** One patch that fits among others that don't, all from the failed level. */
function ask(s, lesson) {
  const rng = makeRng(s.seed);
  const { seen } = lesson;
  const missed = new Set(lesson.misses.map(textOf));
  const times = (item) => seen[textOf(item)] ?? 0;
  const pool = rng.shuffle(patches(s));
  // Least seen first. Then answers the player hadn't found, and bites they got wrong.
  const right = pool.filter((x) => x.ok).sort((a, b) => times(a) - times(b) || a.eaten - b.eaten)[0];
  const wrong = pool
    .filter((x) => !x.ok)
    .sort((a, b) => times(a) - times(b) || missed.has(textOf(b)) - missed.has(textOf(a)))
    .slice(0, CHOICES - 1);
  const choices = rng.shuffle([right, ...wrong]);
  return {
    ...s,
    phase: 'lesson',
    seed: rng.seed(),
    lesson: { ...lesson, step: 'check', choices, picked: null, seen: count(seen, choices) },
  };
}

const count = (seen, items) => {
  const next = { ...seen };
  for (const text of items.map(textOf)) next[text] = (next[text] ?? 0) + 1;
  return next;
};

function teach(s, lesson) {
  const fits = lesson.fits ?? patches(s).filter((x) => x.ok).slice(0, 3);
  const seen = lesson.fits ? lesson.seen : count(lesson.seen, fits);
  return { ...s, phase: 'lesson', lesson: { ...lesson, step: 'teach', fits, seen } };
}

/** Losing to pests alone isn't a math problem, so that goes straight to the check. */
export function startLesson(s) {
  if (s.phase !== 'over') return s;
  const lesson = { answers: [], seen: {}, fits: null, misses: missesHere(s) };
  return lesson.misses.length ? teach(s, lesson) : ask(s, lesson);
}

export function answer(s, index) {
  if (s.phase !== 'lesson' || s.lesson.step !== 'check' || s.lesson.picked !== null) return s;
  const { ok, parts, why, work = why } = s.lesson.choices[index];
  const lesson = {
    ...s.lesson,
    picked: index,
    answers: [...s.lesson.answers, ok],
    misses: ok ? s.lesson.misses : [...s.lesson.misses, { parts, work }],
  };
  return { ...s, lesson, fx: { n: s.fx.n + 1, type: isPassed(lesson) ? 'clear' : ok ? 'munch' : 'oops' } };
}

/** On to the next question, from the lesson or from an answered question. */
export function nextQuestion(s) {
  if (s.phase !== 'lesson') return s;
  if (s.lesson.step === 'check' && (s.lesson.picked === null || isPassed(s.lesson))) return s;
  return ask(s, s.lesson);
}

/** Open the lesson after a wrong answer in the check. */
export function showLesson(s) {
  if (s.phase !== 'lesson' || s.lesson.step !== 'check' || s.lesson.picked === null) return s;
  return teach(s, s.lesson);
}
