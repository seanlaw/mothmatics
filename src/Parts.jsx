import { toText } from './topics.js';

/** Shows text and stacked fractions on one line, read out loud as plain text. */
export default function Parts({ parts }) {
  return (
    <span className="parts">
      <span className="sr-only">{toText(parts)}</span>
      <span className="parts-row" aria-hidden="true">
        {parts.map((p, i) =>
          typeof p === 'string' ? (
            <span key={i}>{p}</span>
          ) : (
            <span key={i} className="mixed">
              {p.w ? <span>{p.w}</span> : null}
              <span className="frac">
                <span>{p.n}</span>
                <span>{p.d}</span>
              </span>
            </span>
          ),
        )}
      </span>
    </span>
  );
}
