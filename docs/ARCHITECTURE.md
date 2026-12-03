# Architecture at a glance

A short map of the code for anyone opening the repo for the first time. The full write-up, with
the reasoning behind each choice, is in the [README](../README.md#2-our-solution-and-its-architecture).

## Layout

| Path | What lives there |
| --- | --- |
| `src/main.js` | Entry point. Builds the scene, wires the book, the tutor and the UI together. |
| `src/engine/` | The 3D book and everything that draws it: `book.js` (boards, pages, page turns), `pages.js` (page textures), `ink.js` and `pipeline.js` (the pencil-ink look), `camera.js`, `stage.js`, `audio.js`, `voice.js`, `util.js` (maths, easing, tweens). |
| `src/lessons/` | One file per lesson (projectile, orbit, pendulum, charges, induction, lens) plus `index.js`, the table of contents. |
| `src/tutor/` | The learner model: `bkt.js` (Bayesian Knowledge Tracing), `misconceptions.js` (the catalogue and belief updates), `items.js` (the item bank), `engine.js` (the `Tutor` that ties them together), `sim.js` (synthetic learners for evaluation). |
| `src/ai/` | Browser side of the Claude-backed tutor: `client.js` sends what happened to the server and returns the reply; `actions.js` is plain data describing each figure and the few things the tutor may ask it to do (shared by the page and the server). |
| `server/tutor.js`, `api/tutor.js` | The only place the API key exists. `api/tutor.js` is the Vercel function that reads the request; `server/tutor.js` holds all the logic and rules. |
| `tests/` | `node --test` suites for the tutor model, the server and the shared helpers. |
| `pitch/` | Source of the pitch deck. |

## Data flow

1. The reader answers a prediction or quiz question.
2. `Tutor` (in `src/tutor/engine.js`) updates mastery with BKT and belief in each catalogued
   misconception, then picks the next item with the highest expected information gain.
3. For the pencilled reply and "Ask the book", the browser calls the server endpoint, which builds
   the prompt from the book's own item bank and returns text plus figure actions.
4. The reply is shown in the margin, and any figure steps it carries are run on the live 3D figure.

## Commands

```
npm run dev      # Vite dev server
npm test         # unit tests for the tutor, the server and the helpers
npm run eval     # simulated-learner evaluation (writes docs/eval-results.json)
npm run build    # production build into dist/
```
