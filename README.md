# Mothmatics

A math-munching game built with React. You are a moth in a wardrobe: move across a knitted garment, eat every patch that fits the rule, and stay away from the pests.

Topics: multiplication, division, multiples, factors, fraction types, equivalent fractions and fraction expressions, plus a mix of all seven. Each has three difficulties, which set the numbers and the largest garment: 6 × 6 on easy, 7 × 7 on medium and 8 × 8 on hard. Each difficulty has five levels, each a different garment picked at random from seven. Finishing all five moves you up a difficulty and adds a life, though you can never have more than five.

Losing every life doesn't have to end the game. A short lesson on the rule, then a check (4 of 5 questions right), lets the player carry on from the same level with three lives and a score of zero.

## Run it

Needs Node.js 20.19 or later in the 20 series, or 22.12 or later.

```sh
npm install
npm run dev      # play at the address it prints
npm test         # check the questions and the game rules
npm run build    # write the static site to dist/
```

## Put it on GitHub Pages

1. Push this folder to a GitHub repository, on `main` or `master`.
2. In the repository, open Settings, then Pages, and set Source to "GitHub Actions".
3. Push again, or run "Deploy to GitHub Pages" from the Actions tab.

The workflow in `.github/workflows/deploy.yml` tests, builds and publishes the site. Asset paths are relative, so the repository can have any name.

## Where things are

| File | What it holds |
| --- | --- |
| `src/topics.js` | The question makers. Add or change topics and number ranges here. |
| `src/engine.js` | Game rules: board sizes, garment shapes (levels), pests, scoring. No React. |
| `src/lesson.js` | The lesson and check that let a player continue. Each topic's teaching text is in `src/topics.js`. |
| `src/App.jsx` | Clock, keyboard, sound and saved scores. |
| `src/Board.jsx`, `Menu.jsx`, `Overlay.jsx`, `Lesson.jsx`, `Sprites.jsx` | What you see. |
| `src/freshness.js` | Reloads the menu when a newer version has been published. |
| `src/sound.js` | Sounds, made in code. |
| `tests/` | Checks on every topic and on the rules. |

Best scores and settings stay in the player's own browser.

Fonts: Bagel Fat One and Atkinson Hyperlegible, both under the SIL Open Font License.
