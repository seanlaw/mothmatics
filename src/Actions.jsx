import { useEffect, useRef } from 'react';

/** Dialog buttons: one main button, then plain ones given as [label, onClick]. */
export default function Actions({ primary, onPrimary, others = [] }) {
  const ref = useRef(null);
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = performance.now();
    ref.current.focus({ preventScroll: true }); // long dialogs open at the top
  }, []);
  return (
    <div className="actions">
      {/* Ignore the first moment, so mashing the munch key can't skip the explanation. */}
      <button ref={ref} type="button" className="primary" onClick={() => performance.now() - shownAt.current > 500 && onPrimary()}>
        {primary}
      </button>
      {others.map(([label, onClick]) => (
        <button key={label} type="button" className="plain" onClick={onClick}>{label}</button>
      ))}
    </div>
  );
}
