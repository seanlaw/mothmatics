import { useEffect, useRef } from 'react';
import { PESTS, SIZES, garmentFor } from './engine.js';
import { LEVELS } from './Menu.jsx';
import Parts from './Parts.jsx';
import { Moth, Pest } from './Sprites.jsx';

function Actions({ primary, onPrimary, onQuit }) {
  const ref = useRef(null);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
    ref.current.focus();
  }, []);
  return (
    <div className="actions">
      {/* Ignore the first moment, so mashing the munch key can't skip the explanation. */}
      <button ref={ref} type="button" className="primary" onClick={() => performance.now() - shownAt.current > 500 && onPrimary()}>
        {primary}
      </button>
      {onQuit && <button type="button" className="plain" onClick={onQuit}>Back to the wardrobe</button>}
    </div>
  );
}

const moths = (n) => `${n} ${n === 1 ? 'moth' : 'moths'} left`;

function Mistake({ oops }) {
  if (oops.type === 'caught') {
    return (
      <>
        <div className="dialog-art"><Pest kind={oops.pest} /></div>
        <h2>The {PESTS[oops.pest].name.toLowerCase()} got you</h2>
      </>
    );
  }
  return (
    <>
      <h2>Not that one</h2>
      <p className="why"><Parts parts={oops.why} /></p>
      <p>The rule is: <Parts parts={oops.rule} /></p>
    </>
  );
}

export default function Overlay({ game, best, dispatch, onQuit, onRestart }) {
  const { phase } = game;
  if (phase === 'playing') return null;

  let body;
  if (phase === 'paused') {
    body = (
      <>
        <h2>Paused</h2>
        <Actions primary="Keep munching" onPrimary={() => dispatch({ type: 'pause' })} onQuit={onQuit} />
      </>
    );
  } else if (phase === 'oops') {
    body = (
      <>
        <Mistake oops={game.oops} />
        <p>{moths(game.moths)}.</p>
        <Actions primary="Try again" onPrimary={() => dispatch({ type: 'resume' })} />
      </>
    );
  } else if (phase === 'cleared') {
    const { name, inText = name.toLowerCase() } = garmentFor(game, game.level + 1);
    body = (
      <>
        <div className="dialog-art"><Moth /></div>
        <h2>{game.garment.name} finished!</h2>
        <p>
          50 bonus points{game.spare ? ', and a spare moth joins you' : ''}. Next up: the {inText}.
        </p>
        {game.stepUp && (
          <p>
            <strong>You've reached {LEVELS[game.tier + 1].toLowerCase()}!</strong> You get an extra moth, the numbers get
            bigger, and garments can now be up to {SIZES[game.tier + 1]} × {SIZES[game.tier + 1]}.
          </p>
        )}
        <Actions primary={`On to the ${inText}`} onPrimary={() => dispatch({ type: 'next' })} />
      </>
    );
  } else {
    body = (
      <>
        <Mistake oops={game.oops} />
        <p className="final">
          Final score <strong>{game.score}</strong>
          {game.score > 0 && game.score >= best ? ', your best yet' : best ? `. Your best is ${best}` : ''}
        </p>
        {game.misses.length > 1 && (
          <div className="review">
            <h3>Worth another look</h3>
            <ul>
              {game.misses.slice(0, -1).map((m, i) => <li key={i}><Parts parts={m.why} /></li>)}
            </ul>
          </div>
        )}
        <Actions primary="Play again" onPrimary={onRestart} onQuit={onQuit} />
      </>
    );
  }

  return (
    <div className="veil">
      <div className="dialog" role="dialog" aria-modal="true" aria-live="assertive" key={phase}>{body}</div>
    </div>
  );
}
