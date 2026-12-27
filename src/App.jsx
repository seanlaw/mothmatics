import { useCallback, useEffect, useReducer, useState } from 'react';
import Board from './Board.jsx';
import { reducer, remaining } from './engine.js';
import { reloadIfOutdated } from './freshness.js';
import Menu, { LEVELS } from './Menu.jsx';
import Overlay from './Overlay.jsx';
import Parts from './Parts.jsx';
import { play } from './sound.js';
import { Moth } from './Sprites.jsx';
import { load, save } from './storage.js';

const KEYS = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
};
const TICK_MS = 50;

export default function App() {
  const [settings, setSettings] = useState(load);
  const [game, dispatch] = useReducer(reducer, null);
  const change = (patch) => setSettings((s) => ({ ...s, ...patch }));

  useEffect(() => save(settings), [settings]);

  // Only ever reload from the menu, never in the middle of a game.
  const onMenu = !game;
  useEffect(() => {
    if (!onMenu || !import.meta.env.PROD) return undefined;
    const check = () => !document.hidden && reloadIfOutdated();
    check();
    document.addEventListener('visibilitychange', check);
    return () => document.removeEventListener('visibilitychange', check);
  }, [onMenu]);

  const phase = game?.phase;
  const playing = phase === 'playing';

  // The clock.
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      dispatch({ type: 'tick', ms: Math.min(now - last, 200) });
      last = now;
    }, TICK_MS);
    return () => clearInterval(id);
  }, [playing]);

  // The keyboard.
  useEffect(() => {
    if (!phase) return undefined;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.code === 'Escape' || e.code === 'KeyP') && (phase === 'playing' || phase === 'paused')) {
        e.preventDefault();
        dispatch({ type: 'pause' });
      } else if (phase === 'playing' && KEYS[e.code]) {
        e.preventDefault();
        dispatch({ type: 'move', dir: KEYS[e.code] });
      } else if (phase === 'playing' && (e.code === 'Space' || e.code === 'Enter') && !e.target.closest?.('button')) {
        e.preventDefault();
        if (!e.repeat) dispatch({ type: 'munch' });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase]);

  // Pause when the player looks away.
  useEffect(() => {
    const hide = () => document.hidden && dispatch({ type: 'hide' });
    const blur = () => dispatch({ type: 'hide' });
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('blur', blur);
    return () => {
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('blur', blur);
    };
  }, []);

  // Sounds.
  const fxCount = game?.fx.n ?? 0;
  useEffect(() => {
    if (fxCount && settings.sound) play(game.fx.type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fxCount]);

  // Best scores.
  const bestKey = game && `${game.topic}-${game.difficulty}`;
  const best = settings.best[bestKey] ?? 0;
  useEffect(() => {
    if (game && game.score > best) change({ best: { ...settings.best, [bestKey]: game.score } });
    // Saved whenever a run pauses or ends, so quitting never loses a score.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const start = (topic) => {
    document.activeElement?.blur();
    window.scrollTo(0, 0);
    dispatch({
      type: 'new',
      options: { topic, difficulty: settings.difficulty, pests: settings.pests, seed: (Math.random() * 2 ** 32) >>> 0 },
    });
  };
  const tap = useCallback((r, c) => dispatch({ type: 'tap', r, c }), []);

  if (!game) return <Menu settings={settings} onChange={change} onStart={start} />;

  const press = (action) => ({
    onPointerDown: (e) => {
      e.preventDefault();
      dispatch(action);
    },
    // Keyboard and screen reader presses arrive as clicks with no pointer.
    onClick: (e) => e.detail === 0 && dispatch(action),
  });

  return (
    <main className="game">
      <header className="hud">
        <div className="stat"><span>{game.garment.name}</span><strong>Level {game.level}</strong></div>
        <div className="stat"><span>{LEVELS[game.tier]}</span><strong>{game.score} points</strong></div>
        <div className="lives" role="img" aria-label={`${game.moths} moths left`}>
          {Array.from({ length: game.moths > 4 ? 1 : game.moths }, (_, i) => <Moth key={i} />)}
          {game.moths > 4 && <strong>× {game.moths}</strong>}
        </div>
        <button type="button" className="pause" onClick={(e) => { e.currentTarget.blur(); dispatch({ type: 'pause' }); }}>
          Pause
        </button>
      </header>

      <div className="rule" aria-live="polite">
        <h1><Parts parts={game.rule.parts} /></h1>
        <p>{remaining(game)} left to eat</p>
      </div>

      <div className="stage">
        <Board game={game} onTap={tap} />
      </div>

      <div className="pad" aria-label="Touch controls" role="group">
        <div className="arrows">
          {['up', 'left', 'down', 'right'].map((dir) => (
            <button key={dir} type="button" className={`arrow ${dir}`} aria-label={`Move ${dir}`} {...press({ type: 'move', dir })}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5l8 12H4z" /></svg>
            </button>
          ))}
        </div>
        <button type="button" className="munch" {...press({ type: 'munch' })}>Munch</button>
      </div>
      <p className="keys">Arrow keys to move, Space to munch, P to pause</p>

      <Overlay
        game={game}
        best={best}
        dispatch={dispatch}
        onQuit={() => dispatch({ type: 'quit' })}
        onRestart={() => start(game.topic)}
      />
    </main>
  );
}
