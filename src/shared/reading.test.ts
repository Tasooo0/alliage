import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateReadingProgress,
  calculateRemainingReadingMinutes,
  formatReadingRemainingLabel,
} from './reading';

test('calculateReadingProgress returns 0 at top and clamps to [0, 1]', () => {
  assert.equal(
    calculateReadingProgress({
      scrollY: 0,
      viewportHeight: 900,
      docScrollHeight: 2700,
    }),
    0
  );

  assert.equal(
    calculateReadingProgress({
      scrollY: -40,
      viewportHeight: 900,
      docScrollHeight: 2700,
    }),
    0
  );

  assert.equal(
    calculateReadingProgress({
      scrollY: 900,
      viewportHeight: 900,
      docScrollHeight: 2700,
    }),
    0.5
  );

  assert.equal(
    calculateReadingProgress({
      scrollY: 3000,
      viewportHeight: 900,
      docScrollHeight: 2700,
    }),
    1
  );
});

test('calculateReadingProgress scopes progress accurately to an article container', () => {
  assert.equal(
    calculateReadingProgress({
      scrollY: 500,
      containerTop: 65,
      containerHeight: 1835,
      viewportHeight: 900,
      docScrollHeight: 3200,
    }),
    0.5
  );

  assert.equal(
    calculateReadingProgress({
      scrollY: 1000,
      containerTop: 65,
      containerHeight: 1835,
      viewportHeight: 900,
      docScrollHeight: 3200,
    }),
    1
  );
});

test('calculateRemainingReadingMinutes and formatReadingRemainingLabel compute accurate French labels', () => {
  assert.equal(calculateRemainingReadingMinutes(6, 0), 6);
  assert.equal(calculateRemainingReadingMinutes(6, 0.5), 3);
  assert.equal(calculateRemainingReadingMinutes(6, 0.9), 1);
  assert.equal(calculateRemainingReadingMinutes(6, 0.99), 0);

  assert.equal(formatReadingRemainingLabel(4, 0), '4 min restantes');
  assert.equal(formatReadingRemainingLabel(4, 0.76), '1 min restante');
  assert.equal(formatReadingRemainingLabel(4, 1), 'Lecture terminée');
});
