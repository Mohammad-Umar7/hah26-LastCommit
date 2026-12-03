import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  TAU, clamp, lerp, invLerp, smooth, smoothstep, deg, rad, damp, ease, mulberry32, sig, sup, tween, wait, updateTweens,
} from '../src/engine/util.js';

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} is not within ${eps} of ${b}`);

test('clamp defaults to [0, 1] and honours custom bounds', () => {
  assert.equal(clamp(-3), 0);
  assert.equal(clamp(0.4), 0.4);
  assert.equal(clamp(7), 1);
  assert.equal(clamp(15, 10, 20), 15);
  assert.equal(clamp(5, 10, 20), 10);
  assert.equal(clamp(25, 10, 20), 20);
});

test('lerp and invLerp are inverses on the interior', () => {
  assert.equal(lerp(10, 20, 0), 10);
  assert.equal(lerp(10, 20, 1), 20);
  assert.equal(lerp(10, 20, 0.25), 12.5);
  near(invLerp(10, 20, lerp(10, 20, 0.3)), 0.3);
  // invLerp clamps, lerp extrapolates
  assert.equal(invLerp(10, 20, 99), 1);
  assert.equal(invLerp(10, 20, -99), 0);
  assert.equal(lerp(0, 10, 2), 20);
});

test('smooth and smoothstep have flat ends and a fixed midpoint', () => {
  assert.equal(smooth(0), 0);
  assert.equal(smooth(1), 1);
  assert.equal(smooth(0.5), 0.5);
  assert.equal(smoothstep(2, 4, 1), 0);
  assert.equal(smoothstep(2, 4, 5), 1);
  assert.equal(smoothstep(2, 4, 3), 0.5);
});

test('deg and rad convert both ways', () => {
  near(deg(Math.PI), 180);
  near(rad(180), Math.PI);
  near(rad(deg(1.234)), 1.234);
  near(TAU, 2 * Math.PI);
});

test('damp approaches its target without overshooting and is frame-rate independent', () => {
  assert.equal(damp(0, 10, 5, 0), 0);
  const one = damp(0, 10, 5, 0.2);
  assert.ok(one > 0 && one < 10);
  // two 0.1 s steps land where one 0.2 s step does
  const two = damp(damp(0, 10, 5, 0.1), 10, 5, 0.1);
  near(one, two);
  assert.ok(damp(0, 10, 5, 100) > 9.999);
});

test('every easing curve starts at 0 and ends at 1', () => {
  for (const [name, fn] of Object.entries(ease)) {
    near(fn(0), 0, 1e-9);
    near(fn(1), 1, 1e-9);
    assert.ok(Number.isFinite(fn(0.5)), `${name} is finite at 0.5`);
  }
});

test('in/out easings are ordered against linear', () => {
  assert.ok(ease.in(0.5) < 0.5, 'ease-in lags behind linear');
  assert.ok(ease.out(0.5) > 0.5, 'ease-out runs ahead of linear');
  near(ease.inOut(0.5), 0.5);
  near(ease.inOutSine(0.5), 0.5);
});

test('outBack overshoots 1 before settling', () => {
  const peak = Math.max(...Array.from({ length: 101 }, (_, i) => ease.outBack(i / 100)));
  assert.ok(peak > 1 && peak < 1.2);
});

test('mulberry32 is deterministic and stays in [0, 1)', () => {
  const a = mulberry32(42);
  const b = mulberry32(42);
  const xs = Array.from({ length: 200 }, () => a());
  const ys = Array.from({ length: 200 }, () => b());
  assert.deepEqual(xs, ys);
  assert.ok(xs.every((x) => x >= 0 && x < 1));
  assert.notDeepEqual(xs, Array.from({ length: 200 }, ((r) => () => r())(mulberry32(43))));
});

test('mulberry32 is roughly uniform', () => {
  const r = mulberry32(7);
  const n = 20000;
  let sum = 0;
  for (let i = 0; i < n; i++) sum += r();
  near(sum / n, 0.5, 0.01);
});

test('sig writes numbers the way a margin note would', () => {
  assert.equal(sig(3.14159), '3.14');
  assert.equal(sig(0.5, 2), '0.50');
  assert.equal(sig(-2.5), '-2.50');
  assert.equal(sig(0), '0');
  assert.equal(sig(Infinity), '∞');
  assert.equal(sig(NaN), '∞');
});

test('sig switches to scientific notation for large and small values', () => {
  assert.equal(sig(1234.5), '1.23×10³');
  assert.equal(sig(0.00123), '1.23×10⁻³');
});

test('sup renders digits and minus signs as superscripts', () => {
  assert.equal(sup(-12), '⁻¹²');
  assert.equal(sup(0), '⁰');
  assert.equal(sup(9), '⁹');
});

test('tween runs from 0 to 1 and resolves true', async () => {
  const seen = [];
  const p = tween(1, (k, raw) => seen.push([k, raw]), ease.linear);
  assert.deepEqual(seen[0], [0, 0], 'fn is called once straight away');
  updateTweens(0.5);
  assert.equal(seen.at(-1)[1], 0.5);
  updateTweens(0.6);
  assert.equal(await p, true);
  assert.equal(seen.at(-1)[1], 1);
});

test('tween delay holds the animation back', () => {
  const seen = [];
  tween(1, (_, raw) => seen.push(raw), ease.linear, 0.5);
  assert.equal(seen.length, 0, 'nothing fires while delayed');
  updateTweens(0.4);
  assert.equal(seen.length, 0);
  updateTweens(0.6); // 0.5 s past the delay is 0.5 into the tween
  assert.ok(seen.at(-1) > 0);
  updateTweens(2);
});

test('cancel resolves false and stops further frames', async () => {
  let frames = 0;
  const p = tween(1, () => frames++, ease.linear);
  const before = frames;
  p.cancel();
  updateTweens(1);
  assert.equal(frames, before);
  assert.equal(await p, false);
});

test('wait resolves after its duration', async () => {
  const p = wait(0.25);
  updateTweens(0.3);
  assert.equal(await p, true);
});
