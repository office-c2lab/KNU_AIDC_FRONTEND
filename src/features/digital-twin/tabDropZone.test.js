import assert from 'node:assert/strict';
import test from 'node:test';
import { isInDropZone } from './tabDropZone.js';

test('the drop zone is the top strip of a window, at any browser zoom', () => {
  // A 60px title bar above the page; the tab bar ends 110 CSS px down the page.
  const frame = { screenX: 200, screenY: 100, outerWidth: 1100, outerHeight: 780 };
  const normal = { ...frame, innerWidth: 1100, innerHeight: 720 };
  const zoomed = { ...frame, innerWidth: 550, innerHeight: 360 };

  assert.equal(isInDropZone({ x: 300, y: 110 }, normal, 110), true);
  assert.equal(isInDropZone({ x: 300, y: 265 }, normal, 110), true);
  assert.equal(isInDropZone({ x: 300, y: 300 }, normal, 110), false);
  assert.equal(isInDropZone({ x: 190, y: 200 }, normal, 110), false);
  assert.equal(isInDropZone({ x: 300, y: 90 }, normal, 110), false);
  assert.equal(isInDropZone({ x: 300, y: 370 }, zoomed, 110), true);
  assert.equal(isInDropZone({ x: 300, y: 400 }, zoomed, 110), false);
});
