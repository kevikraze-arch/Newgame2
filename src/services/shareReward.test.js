import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_FREE_MS,
  PLAY_STORE_URL,
  SHARE_COOLDOWN_MS,
  SHARE_TEXT,
  formatRemaining,
  getShareRewardState,
  grantShareReward,
  shareStatusCopy
} from './shareReward.js';

function memoryStorage(seed = {}) {
  const data = { ...seed };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    }
  };
}

describe('share reward clock', () => {
  it('starts eligible with no stored timestamps', () => {
    const state = getShareRewardState(1_000, memoryStorage());
    assert.equal(state.adFreeActive, false);
    assert.equal(state.onCooldown, false);
    assert.equal(state.canEarnReward, true);
  });

  it('grants 24 hours of ad-free time and starts the 7-day cooldown', () => {
    const storage = memoryStorage();
    const now = 1_700_000_000_000;
    const result = grantShareReward(now, storage);
    assert.equal(result.granted, true);
    assert.equal(result.state.adFreeActive, true);
    assert.equal(result.state.adFreeUntil, now + AD_FREE_MS);
    assert.equal(result.state.cooldownUntil, now + SHARE_COOLDOWN_MS);

    const during = getShareRewardState(now + AD_FREE_MS - 1, storage);
    assert.equal(during.adFreeActive, true);
    assert.equal(during.onCooldown, true);

    const afterDay = getShareRewardState(now + AD_FREE_MS + 1, storage);
    assert.equal(afterDay.adFreeActive, false);
    assert.equal(afterDay.onCooldown, true);
    assert.equal(afterDay.canEarnReward, false);

    const afterWeek = getShareRewardState(now + SHARE_COOLDOWN_MS + 1, storage);
    assert.equal(afterWeek.onCooldown, false);
    assert.equal(afterWeek.canEarnReward, true);
  });

  it('refuses a second grant while the cooldown is running', () => {
    const storage = memoryStorage();
    const now = 50_000;
    grantShareReward(now, storage);
    const again = grantShareReward(now + 60_000, storage);
    assert.equal(again.granted, false);
    assert.equal(again.state.adFreeUntil, now + AD_FREE_MS);
  });

  it('formats countdowns for hours and days', () => {
    assert.equal(formatRemaining(23 * 60 * 60 * 1000), '23h');
    assert.equal(formatRemaining((6 * 24 + 2) * 60 * 60 * 1000), '6d 2h');
    assert.equal(formatRemaining(12 * 60 * 1000), '12m');
  });

  it('keeps share copy free of review asks and uses the Play Store URL', () => {
    assert.match(PLAY_STORE_URL, /com\.appychappy\.astrasling/);
    assert.doesNotMatch(SHARE_TEXT.toLowerCase(), /review|rating|rate us/);
    const offer = shareStatusCopy(getShareRewardState(0, memoryStorage()), { native: true, adsRemoved: false });
    assert.equal(offer.button, 'SHARE FOR 24H AD-FREE');
    const web = shareStatusCopy(getShareRewardState(0, memoryStorage()), { native: false });
    assert.equal(web.mode, 'web');
  });
});
