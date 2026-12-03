# Contributing

Thanks for taking a look at Prayog. Small, focused changes are the easiest to review.

## Setup

```
npm ci
npm run dev
```

The AI tutor needs `ANTHROPIC_API_KEY` in your environment (see the README). The book, the lessons
and the learner model all work without it.

## Before you open a pull request

- `npm test` passes.
- `npm run build` succeeds.
- New logic in `src/tutor/` or `src/engine/util.js` comes with a test in `tests/`.
- Keep commits small, with a message that says what changed and why.

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for a map of the code.
