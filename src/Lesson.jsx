import { useEffect, useRef } from 'react';
import Actions from './Actions.jsx';
import { CONTINUE_MOTHS } from './engine.js';
import { CHECK_LENGTH, PASS_RIGHT, isPassed } from './lesson.js';
import Parts from './Parts.jsx';

function Teach({ game, dispatch, onRestart }) {
  const { fits, misses } = game.lesson;
  const { idea, examples = [], tip } = game.rule.lesson;
  return (
    <>
      <h2><Parts parts={game.rule.parts} /></h2>
      <div className="teach">
        {misses.length > 0 && (
          <section>
            <h3>What went wrong</h3>
            <ul>
              {misses.slice(-3).map((m, i) => <li key={i}><Parts parts={m.work} /></li>)}
            </ul>
          </section>
        )}
        <section>
          <h3>How it works</h3>
          <p><Parts parts={idea} /></p>
          {examples.length > 0 && (
            <ul>
              {examples.map((parts, i) => <li key={i}><Parts parts={parts} /></li>)}
            </ul>
          )}
          {tip && <p><Parts parts={tip} /></p>}
        </section>
        <section>
          <h3>Patches on your board that fit</h3>
          <ul>
            {fits.map(({ why, work = why }, i) => <li key={i}><Parts parts={work} /></li>)}
          </ul>
        </section>
      </div>
      <Actions
        primary="I'm ready"
        onPrimary={() => dispatch({ type: 'question' })}
        others={[['Start over instead', onRestart]]}
      />
    </>
  );
}

function Progress({ answers }) {
  const last = answers.slice(-CHECK_LENGTH);
  return (
    <div className="progress" role="img" aria-label={`${last.filter(Boolean).length} right out of the last ${last.length}`}>
      {Array.from({ length: CHECK_LENGTH }, (_, i) => (
        <span key={i} className={last[i] === undefined ? '' : last[i] ? 'is-right' : 'is-wrong'}>
          {last[i] === undefined ? '' : last[i] ? '✓' : '✕'}
        </span>
      ))}
    </div>
  );
}

function Feedback({ game, dispatch, onRestart }) {
  const { lesson, garment } = game;
  const { choices } = lesson;
  const picked = choices[lesson.picked];
  const right = choices.find((x) => x.ok);
  const { inText = garment.name.toLowerCase() } = garment;

  if (isPassed(lesson)) {
    return (
      <>
        <p aria-live="assertive">
          <strong>You passed!</strong> You're back on the {inText} with {CONTINUE_MOTHS} moths and a score of zero.
        </p>
        <Actions primary={`Back to the ${inText}`} onPrimary={() => dispatch({ type: 'continue' })} />
      </>
    );
  }
  const next = () => dispatch({ type: 'question' });
  const show = () => dispatch({ type: 'teach' });
  if (picked.ok) {
    return (
      <>
        <p className="why" aria-live="assertive"><span className="sr-only">Right. </span><Parts parts={picked.why} /></p>
        <Actions primary="Next question" onPrimary={next} />
      </>
    );
  }
  return (
    <>
      <div className="explain" aria-live="assertive">
        <p>Your pick: <Parts parts={picked.work ?? picked.why} /></p>
        <p>This one fits: <Parts parts={right.work ?? right.why} /></p>
      </div>
      {lesson.fits
        ? <Actions primary="Try a similar one" onPrimary={next} others={[['See the lesson again', show], ['Start over instead', onRestart]]} />
        : <Actions primary="Show me how it works" onPrimary={show} others={[['Start over instead', onRestart]]} />}
    </>
  );
}

function Check({ game, dispatch, onRestart }) {
  const { choices, picked, answers } = game.lesson;
  const done = picked !== null;
  const number = answers.length + (done ? 0 : 1);
  const ref = useRef(null);
  // Focus the question, not a choice, so a stray key press can't answer it.
  useEffect(() => ref.current.focus({ preventScroll: true }), []);
  return (
    <>
      <p>
        {number <= CHECK_LENGTH
          ? `Question ${number} of ${CHECK_LENGTH}. Get ${PASS_RIGHT} right to carry on.`
          : `Keep going until ${PASS_RIGHT} of your last ${CHECK_LENGTH} are right.`}
      </p>
      <Progress answers={answers} />
      <h2 ref={ref} tabIndex={-1}><Parts parts={game.rule.parts} /></h2>
      <div className={`choices yarn-${game.garment.yarn}`} role="group" aria-label="Which one fits?">
        {choices.map((item, i) => {
          const mark = done && (item.ok ? 'right' : i === picked ? 'wrong' : 'other');
          return (
            <button
              key={i}
              type="button"
              className={`choice knit ${mark ? `is-${mark}` : ''}`}
              disabled={done}
              onClick={() => dispatch({ type: 'answer', index: i })}
            >
              <span><Parts parts={item.parts} /></span>
              {mark && mark !== 'other' && <b aria-label={mark}>{mark === 'right' ? '✓' : '✕'}</b>}
            </button>
          );
        })}
      </div>
      {done
        ? <Feedback game={game} dispatch={dispatch} onRestart={onRestart} />
        : <div className="actions"><button type="button" className="plain" onClick={onRestart}>Start over instead</button></div>}
    </>
  );
}

export default function Lesson(props) {
  return props.game.lesson.step === 'teach' ? <Teach {...props} /> : <Check {...props} />;
}
