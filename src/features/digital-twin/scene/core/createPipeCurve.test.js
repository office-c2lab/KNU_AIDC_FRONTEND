import assert from 'node:assert/strict';
import test from 'node:test';
import { createPipeCurve } from './createPipeCurve.js';

test('pipe runs stay straight between rounded elbows and keep both ends', () => {
  const curve = createPipeCurve(
    [
      [0, 0, 0],
      [0, 3, 0],
      [5, 3, 0],
    ],
    0.2
  );
  assert.deepEqual(curve.getPoint(0).toArray(), [0, 0, 0]);
  assert.ok(curve.getPoint(1).distanceTo({ x: 5, y: 3, z: 0 }) < 1e-6);
  for (let i = 0; i <= 100; i++) {
    const { x, y, z } = curve.getPoint(i / 100);
    assert.equal(z, 0);
    assert.ok(x < 1e-6 || Math.abs(y - 3) < 1e-6 || (x <= 0.2 && y >= 2.8));
  }
});

test('elbows shrink to fit short segments', () => {
  const curve = createPipeCurve(
    [
      [0, 0, 0],
      [0, 0.1, 0],
      [1, 0.1, 0],
    ],
    0.5
  );
  assert.ok(curve.getLength() < 1.1);
  assert.ok(curve.getPoint(0.5).y <= 0.1 + 1e-6);
});
