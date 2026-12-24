import test from 'node:test';
import assert from 'node:assert/strict';
import {
  shouldAskForReview,
  MIN_WINS_BEFORE_FIRST_ASK,
  WINS_BETWEEN_ASKS,
  DAYS_BETWEEN_ASKS,
  MAX_ASKS
} from './review.js';

const DAY = 24 * 60 * 60 * 1000;
const base = { done: false, asks: 0, lastAskAt: 0, wins: MIN_WINS_BEFORE_FIRST_ASK, winsAtLastAsk: 0 };

test('no prompt before enough wins', () => {
  assert.equal(shouldAskForReview({ ...base, wins: MIN_WINS_BEFORE_FIRST_ASK - 1 }, { stars: 3 }), false);
});

test('first prompt after enough wins on a good win', () => {
  assert.equal(shouldAskForReview(base, { stars: 3 }), true);
  assert.equal(shouldAskForReview(base, { stars: 1 }), false);
});

test('never prompts once marked done', () => {
  assert.equal(shouldAskForReview({ ...base, done: true, wins: 500 }, { stars: 3 }), false);
});

test('repeat prompts need both more wins and enough days', () => {
  const now = 1_000 * DAY;
  const asked = { ...base, asks: 1, lastAskAt: now - DAYS_BETWEEN_ASKS * DAY, winsAtLastAsk: 5, wins: 5 + WINS_BETWEEN_ASKS };
  assert.equal(shouldAskForReview(asked, { stars: 2, now }), true);
  assert.equal(shouldAskForReview({ ...asked, wins: asked.wins - 1 }, { stars: 2, now }), false);
  assert.equal(shouldAskForReview({ ...asked, lastAskAt: now - DAY }, { stars: 2, now }), false);
});

test('stops after the maximum number of prompts', () => {
  assert.equal(shouldAskForReview({ ...base, asks: MAX_ASKS, wins: 999 }, { stars: 3, now: 9_999 * DAY }), false);
});
