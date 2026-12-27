import { memo } from 'react';
import { DIRS } from './engine.js';
import Parts from './Parts.jsx';
import { Hole, Moth, Pest } from './Sprites.jsx';
import { toText } from './topics.js';

const Patch = memo(function Patch({ cell, active, pocket, onTap }) {
  const { parts } = cell.item;
  const stacked = parts.some((p) => typeof p !== 'string');
  const size = stacked ? (parts.length > 1 ? 'sum' : 'fraction') : toText(parts).length > 4 ? 'text' : 'number';
  return (
    <div
      className={`patch ${active ? 'is-active' : ''} ${pocket ? 'has-pocket' : ''} ${(cell.r + cell.c) % 2 ? 'is-odd' : ''}`}
      style={{ gridRow: cell.r + 1, gridColumn: cell.c + 1 }}
      data-cell={cell.id}
      onPointerDown={(e) => {
        e.preventDefault(); // keep keyboard focus where it is
        onTap(cell.r, cell.c);
      }}
    >
      {cell.eaten ? <Hole /> : (
        <span className={`label is-${size}`}><Parts parts={parts} /></span>
      )}
    </div>
  );
});

const at = (r, c) => ({ transform: `translate(calc(var(--cw) * ${c}), calc(var(--ch) * ${r}))` });

export default function Board({ game, onTap }) {
  const { garment, moth, cells, pocket, pests } = game;
  return (
    <div className={`board yarn-${garment.yarn}`} style={{ '--rows': game.rows, '--cols': game.cols }}>
      {cells.map((cell) => (
        <Patch
          key={cell.id}
          cell={cell}
          active={cell.r === moth.r && cell.c === moth.c}
          pocket={cell.id === pocket}
          onTap={onTap}
        />
      ))}
      <div className={`actor ${game.grace > 0 ? 'is-safe' : ''}`} style={at(moth.r, moth.c)}>
        <div key={game.munched} className={`moth ${game.munched ? 'just-ate' : ''}`}><Moth /></div>
      </div>
      {pests.map((p) => {
        const [dr, dc] = DIRS[p.dir];
        const peeking = p.warn > 0;
        return (
          <div key={p.id} className={`actor pest ${peeking ? 'is-peeking' : ''}`} style={at(p.r - (peeking ? dr * 0.6 : 0), p.c - (peeking ? dc * 0.6 : 0))}>
            <Pest kind={p.kind} />
            {peeking && <span className="alert">!</span>}
          </div>
        );
      })}
    </div>
  );
}
