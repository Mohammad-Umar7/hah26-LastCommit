// Property-style checks for the pure BKT functions in src/tutor/bkt.js. The hand-computed cases
// live in tutor.test.js; these sweep a grid of inputs to catch anything the examples miss.

import { test } from 'node:test';
import assert from 'node:assert/strict';

import { clampP, posterior, learn, predictCorrect, update, entropy, expectedInfoGain } from '../src/tutor/bkt.js';

const GRID = [0, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 1];
const PARAMS_GRID = [
  { slip: 0.05, guess: 0.2 },
  { slip: 0.1, guess: 1 / 3 },
  { slip: 0.2, guess: 0.25 },
  { slip: 0.3, guess: 0.5 },
];
const inOpenUnit = (p) => p > 0 && p < 1;

test('clampP maps NaN, negatives and values above 1 into the open interval', () => {
  for (const bad of [NaN, undefined, -5, 0, 1, 7, Infinity, -Infinity]) {
    assert.ok(inOpenUnit(clampP(bad)), `clampP(${bad}) = ${clampP(bad)}`);
  }
  assert.equal(clampP(0.4), 0.4);
});

test('predictCorrect is a probability and rises with pL', () => {
  for (const params of PARAMS_GRID) {
    let last = -1;
    for (const pL of GRID) {
      const p = predictCorrect(pL, params);
      assert.ok(inOpenUnit(p), `p=${p}`);
      assert.ok(p > last, 'strictly increasing in pL');
      last = p;
    }
  }
});

test('posterior never leaves (0, 1), whatever the prior or the answer', () => {
  for (const params of PARAMS_GRID) {
    for (const pL of GRID) {
      for (const correct of [true, false]) {
        assert.ok(inOpenUnit(posterior(pL, correct, params)));
      }
    }
  }
});

test('a right answer raises pL and a wrong one lowers it when slip + guess < 1', () => {
  for (const params of PARAMS_GRID) {
    for (const pL of GRID.slice(1, -1)) {
      assert.ok(posterior(pL, true, params) > pL, `right answer at pL=${pL}`);
      assert.ok(posterior(pL, false, params) < pL, `wrong answer at pL=${pL}`);
    }
  }
});

test('an item with slip + guess = 1 carries no evidence', () => {
  const params = { slip: 0.4, guess: 0.6 };
  for (const pL of GRID.slice(1, -1)) {
    assert.ok(Math.abs(posterior(pL, true, params) - pL) < 1e-9);
    assert.ok(Math.abs(posterior(pL, false, params) - pL) < 1e-9);
    assert.ok(expectedInfoGain(pL, params) < 1e-9);
  }
});

test('learn is monotone in pT and never decreases pL', () => {
  for (const pL of GRID) {
    let last = clampP(pL) - 1e-12;
    for (const pT of [0, 0.05, 0.2, 0.5, 1]) {
      const next = learn(pL, pT);
      assert.ok(next >= last, `pL=${pL} pT=${pT}`);
      last = next;
    }
  }
});

test('update with pT = 0 (or omitted) is just the posterior', () => {
  for (const params of PARAMS_GRID) {
    for (const correct of [true, false]) {
      assert.equal(update(0.4, correct, { ...params, pT: 0 }), posterior(0.4, correct, params));
      assert.equal(update(0.4, correct, params), posterior(0.4, correct, params));
    }
  }
});

test('entropy is symmetric, zero at the ends and maximal at one half', () => {
  assert.equal(entropy(0), 0);
  assert.equal(entropy(1), 0);
  assert.equal(entropy(NaN), 0);
  assert.ok(Math.abs(entropy(0.5) - 1) < 1e-12);
  for (const p of [0.05, 0.2, 0.37, 0.49]) {
    assert.ok(Math.abs(entropy(p) - entropy(1 - p)) < 1e-12);
    assert.ok(entropy(p) < entropy(0.5));
  }
});

test('expected information gain is never negative and is largest near maximum uncertainty', () => {
  for (const params of PARAMS_GRID) {
    const gains = GRID.map((pL) => expectedInfoGain(pL, params));
    assert.ok(gains.every((g) => g >= 0));
    const best = GRID[gains.indexOf(Math.max(...gains))];
    assert.ok(best >= 0.25 && best <= 0.75, `peak at pL=${best}`);
  }
});
