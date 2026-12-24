import { Capacitor } from '@capacitor/core';
import { PLAY_STORE_URL } from './shareReward.js';

/**
 * Review prompts for the Android app.
 *
 * Google's in-app review card cannot tell the app whether a review was left,
 * so "already reviewed" is tracked two ways: Google itself stops showing the
 * card to people who have reviewed, and tapping "Rate Astra Sling" in the menu
 * marks the player as done here so the automatic prompt never fires again.
 */

export const REVIEW_KEY = 'astra_sling_review_v1';
export const MIN_WINS_BEFORE_FIRST_ASK = 5;
export const WINS_BETWEEN_ASKS = 10;
export const DAYS_BETWEEN_ASKS = 30;
export const MAX_ASKS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

function defaultStorage() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

export function readReviewState(storage = defaultStorage()) {
  const blank = { done: false, asks: 0, lastAskAt: 0, wins: 0, winsAtLastAsk: 0 };
  try {
    const raw = JSON.parse(storage?.getItem(REVIEW_KEY) || 'null');
    return raw && typeof raw === 'object' ? { ...blank, ...raw } : blank;
  } catch {
    return blank;
  }
}

function writeReviewState(state, storage = defaultStorage()) {
  try {
    storage?.setItem(REVIEW_KEY, JSON.stringify(state));
  } catch {
    /* storage full or blocked: prompts just stay eligible */
  }
}

/** Pure rule: is this win a good moment to ask? */
export function shouldAskForReview(state, { stars, now = Date.now() } = {}) {
  if (state.done || state.asks >= MAX_ASKS) return false;
  if (stars < 2) return false; // only ask after a win that felt good
  if (state.wins < MIN_WINS_BEFORE_FIRST_ASK) return false;
  if (state.asks === 0) return true;
  if (state.wins - state.winsAtLastAsk < WINS_BETWEEN_ASKS) return false;
  return now - state.lastAskAt >= DAYS_BETWEEN_ASKS * DAY_MS;
}

/**
 * Call once per campaign win. Counts the win and, when the rules allow,
 * asks Google Play to show its review card. Resolves true if a request was made.
 */
export async function recordWinAndMaybeAsk({ stars, now = Date.now(), storage = defaultStorage() } = {}) {
  const state = readReviewState(storage);
  state.wins += 1;
  const ask = Capacitor.isNativePlatform() && shouldAskForReview(state, { stars, now });
  if (ask) {
    state.asks += 1;
    state.lastAskAt = now;
    state.winsAtLastAsk = state.wins;
  }
  writeReviewState(state, storage);
  if (!ask) return false;
  try {
    const { InAppReview } = await import('@capacitor-community/in-app-review');
    await InAppReview.requestReview();
    return true;
  } catch (err) {
    console.warn('[review] request failed', err);
    return false;
  }
}

/** "Rate Astra Sling" in the menu: open the Play listing and stop auto-prompting. */
export function openStoreListingForReview(storage = defaultStorage()) {
  const state = readReviewState(storage);
  state.done = true;
  writeReviewState(state, storage);
  globalThis.open?.(PLAY_STORE_URL, '_blank', 'noopener');
}
