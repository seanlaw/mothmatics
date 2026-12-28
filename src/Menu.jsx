import { PESTS, SIZES } from './engine.js';
import Parts from './Parts.jsx';
import { Moth, Pest } from './Sprites.jsx';
import { TOPICS } from './topics.js';

export const LEVELS = ['Easy', 'Medium', 'Hard'];
const NUMBERS = ['Small numbers', 'Bigger numbers', 'Biggest numbers'];
const YARNS = ['mustard', 'berry', 'sky', 'tomato', 'lilac', 'mint', 'mustard', 'berry'];
const CHOICES = [...TOPICS, { id: 'mix', name: 'A bit of everything', sample: ['A new topic each garment'] }];

export default function Menu({ settings, onChange, onStart }) {
  return (
    <main className="menu">
      <header className="masthead">
        <Moth className="masthead-moth" />
        <div>
          <h1>Mothmatics</h1>
          <p>You are a hungry moth in a very well-stocked wardrobe. Eat every patch that fits the rule, and leave the rest.</p>
        </div>
      </header>

      <section className="options" aria-label="Game options">
        <div className="segmented" role="group" aria-label="Difficulty">
          {LEVELS.map((name, i) => (
            <button key={name} type="button" aria-pressed={settings.difficulty === i} onClick={() => onChange({ difficulty: i })}>
              {name}
            </button>
          ))}
        </div>
        <p>{NUMBERS[settings.difficulty]}, boards up to {SIZES[settings.difficulty]} × {SIZES[settings.difficulty]}</p>
        <label className="switch">
          <input type="checkbox" checked={settings.pests} onChange={(e) => onChange({ pests: e.target.checked })} />
          Pests
        </label>
        <label className="switch">
          <input type="checkbox" checked={settings.sound} onChange={(e) => onChange({ sound: e.target.checked })} />
          Sound
        </label>
      </section>

      <h2 className="sr-only">Pick a topic</h2>
      <ul className="rail">
        {CHOICES.map((t, i) => {
          const best = settings.best[`${t.id}-${settings.difficulty}`];
          return (
            <li key={t.id}>
              <button type="button" className={`tag knit yarn-${YARNS[i]}`} onClick={() => onStart(t.id)}>
                <span className="tag-label">
                  <span className="tag-name">{t.name}</span>
                  <span className="tag-sample"><Parts parts={t.sample} /></span>
                  <span className="tag-best">{best ? `Best ${best}` : 'Not played yet'}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>

      <section className="help">
        <div>
          <h2>How to play</h2>
          <p>Move with the arrow keys and press Space to munch. On a touch screen, tap a patch to fly there, then tap the moth to munch.</p>
          <p>You start with five moths. A wrong bite costs one, and so does bumping into any pest but the needle. From the second garment on, one patch has a pocket. Nothing can catch you in there.</p>
          <p>Out of moths? Pass a short lesson on the rule that stopped you, and you can carry on from the same garment.</p>
        </div>
        <ul className="pest-list">
          {Object.entries(PESTS).map(([kind, p]) => (
            <li key={kind}>
              <Pest kind={kind} />
              <span><strong>{p.name}</strong> {p.about}</span>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
