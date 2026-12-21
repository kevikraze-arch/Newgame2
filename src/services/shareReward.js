// Local share-reward clock: 24h of paused forced ads, then a 7-day cooldown
// before another share can earn the same reward. Android cannot prove a share
// was actually sent, so the cooldown is the anti-farming cap.

export const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.appychappy.astrasling';
export const SHARE_TITLE = 'Astra Sling';
export const SHARE_TEXT =
  'Sling cartoon orbs through orbital gravity and shatter the 3D Boss Core in Astra Sling!';
export const SHARE_DIALOG_TITLE = 'Share Astra Sling';

export const AD_FREE_MS = 24 * 60 * 60 * 1000;
export const SHARE_COOLDOWN_MS = 7 * 24 * 60 * 60 * 1000;

export const AD_FREE_UNTIL_KEY = 'astra_sling_share_ad_free_until_v1';
export const SHARE_REWARD_AT_KEY = 'astra_sling_share_reward_at_v1';

const listeners = new Set();

function defaultStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

function readNumber(storage, key) {
  if (!storage) return 0;
  try {
    const raw = storage.getItem(key);
    const value = Number(raw);
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeNumber(storage, key, value) {
  if (!storage) return;
  try {
    storage.setItem(key, String(value));
  } catch {
    // storage unavailable: the reward lasts only for this session via memory fallback
  }
}

let memoryUntil = 0;
let memoryRewardAt = 0;

function usesLiveStorage(storage) {
  try {
    return storage === globalThis.localStorage;
  } catch {
    return false;
  }
}

function readUntil(storage) {
  const stored = readNumber(storage, AD_FREE_UNTIL_KEY);
  return usesLiveStorage(storage) ? Math.max(stored, memoryUntil) : stored;
}

function readRewardAt(storage) {
  const stored = readNumber(storage, SHARE_REWARD_AT_KEY);
  return usesLiveStorage(storage) ? Math.max(stored, memoryRewardAt) : stored;
}

export function formatRemaining(ms) {
  const totalMin = Math.max(1, Math.ceil(Math.max(0, ms) / 60000));
  const days = Math.floor(totalMin / (60 * 24));
  const hours = Math.floor((totalMin % (60 * 24)) / 60);
  const mins = totalMin % 60;
  if (days > 0) return hours > 0 ? `${days}d ${hours}h` : `${days}d`;
  if (hours > 0) return `${hours}h`;
  return `${mins}m`;
}

export function getShareRewardState(now = Date.now(), storage = defaultStorage()) {
  const adFreeUntil = readUntil(storage);
  const lastRewardAt = readRewardAt(storage);
  const cooldownUntil = lastRewardAt > 0 ? lastRewardAt + SHARE_COOLDOWN_MS : 0;
  const adFreeActive = adFreeUntil > now;
  const onCooldown = cooldownUntil > now;
  return {
    adFreeUntil,
    lastRewardAt,
    cooldownUntil,
    adFreeActive,
    onCooldown,
    canEarnReward: !onCooldown,
    adFreeRemainingMs: adFreeActive ? adFreeUntil - now : 0,
    cooldownRemainingMs: onCooldown ? cooldownUntil - now : 0
  };
}

export function isShareAdFreeActive(now = Date.now(), storage = defaultStorage()) {
  return getShareRewardState(now, storage).adFreeActive;
}

export function grantShareReward(now = Date.now(), storage = defaultStorage()) {
  const state = getShareRewardState(now, storage);
  if (!state.canEarnReward) return { granted: false, state };
  const adFreeUntil = now + AD_FREE_MS;
  if (usesLiveStorage(storage) || !storage) {
    memoryUntil = adFreeUntil;
    memoryRewardAt = now;
  }
  writeNumber(storage, AD_FREE_UNTIL_KEY, adFreeUntil);
  writeNumber(storage, SHARE_REWARD_AT_KEY, now);
  const next = getShareRewardState(now, storage);
  emit(next);
  return { granted: true, state: next };
}

export function shareStatusCopy(state, { native, adsRemoved } = {}) {
  if (!native) {
    return {
      button: 'SHARE ASTRA SLING',
      detail: 'Send the Google Play link to a friend.',
      mode: 'web'
    };
  }
  if (adsRemoved) {
    return {
      button: 'SHARE ASTRA SLING',
      detail: 'Invite a friend to play.',
      mode: 'owned'
    };
  }
  if (state.adFreeActive) {
    return {
      button: 'SHARE ASTRA SLING',
      detail: `Ad-Free Active: ${formatRemaining(state.adFreeRemainingMs)} left`,
      mode: 'active'
    };
  }
  if (state.onCooldown) {
    return {
      button: 'SHARE ASTRA SLING',
      detail: `Next 24h ad-free share in ${formatRemaining(state.cooldownRemainingMs)}`,
      mode: 'cooldown'
    };
  }
  return {
    button: 'SHARE FOR 24H AD-FREE',
    detail: 'Invite a friend. Forced ads pause for 24 hours.',
    mode: 'offer'
  };
}

function emit(state) {
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {
      // a UI listener must never break share-reward state
    }
  });
}

export function onShareRewardChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function refreshShareReward(now = Date.now(), storage = defaultStorage()) {
  const state = getShareRewardState(now, storage);
  emit(state);
  return state;
}
