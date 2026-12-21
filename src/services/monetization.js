// Ads (AdMob) + one-time "Remove Ads" purchase (Google Play Billing).
// Everything here is a no-op on the web build: ads and billing only exist in the
// Capacitor Android app. Every public call resolves even when the SDKs fail, so
// the game can never get stuck behind an ad or a purchase sheet.
import { Capacitor } from '@capacitor/core';
import { isShareAdFreeActive, onShareRewardChange } from './shareReward.js';

export const REMOVE_ADS_PRODUCT_ID = 'remove_ads';
const FALLBACK_PRICE = '£2.99';

// Google's public sample ad units. Real units come from the build environment
// (VITE_ADMOB_INTERSTITIAL_ID / VITE_ADMOB_REWARDED_ID); without them we stay in test mode.
const TEST_INTERSTITIAL_ID = 'ca-app-pub-3940256099942544/1033173712';
const TEST_REWARDED_ID = 'ca-app-pub-3940256099942544/5224354917';
const INTERSTITIAL_ID = import.meta.env.VITE_ADMOB_INTERSTITIAL_ID || TEST_INTERSTITIAL_ID;
const REWARDED_ID = import.meta.env.VITE_ADMOB_REWARDED_ID || TEST_REWARDED_ID;
const INTERSTITIAL_TESTING = INTERSTITIAL_ID === TEST_INTERSTITIAL_ID;
const REWARDED_TESTING = REWARDED_ID === TEST_REWARDED_ID;

const INTERSTITIAL_COOLDOWN_MS = 60_000; // never more than one forced ad a minute
const FIRST_AD_GRACE_MS = 60_000; // and none in the first minute of a session
const AD_STUCK_TIMEOUT_MS = 4_000; // if an ad never appears, carry on with the game
const OWNED_KEY = 'astra_sling_remove_ads_v1';

const native = Capacitor.isNativePlatform();
const sessionStart = Date.now();

let AdMob = null;
let Billing = null;
let adsRemoved = readOwnedFlag();
let adsReady = false;
let canRequestAds = false;
let privacyOptionsRequired = false;
let interstitialLoaded = false;
let interstitialLoading = false;
let rewardedLoaded = false;
let rewardedLoading = false;
let lastInterstitialAt = 0;
let priceLabel = FALLBACK_PRICE;
let billingAvailable = false;
const listeners = new Set();

function readOwnedFlag() {
  try {
    return localStorage.getItem(OWNED_KEY) === '1';
  } catch {
    return false;
  }
}

function setAdsRemoved(value) {
  if (adsRemoved === value) return;
  adsRemoved = value;
  try {
    if (value) localStorage.setItem(OWNED_KEY, '1');
    else localStorage.removeItem(OWNED_KEY);
  } catch {
    // storage unavailable: the Play purchase check on next launch still applies
  }
  emit();
}

function emit() {
  listeners.forEach((fn) => {
    try {
      fn(getState());
    } catch {
      // a UI listener must never break monetization state
    }
  });
}

function forcedAdsPaused() {
  return adsRemoved || isShareAdFreeActive();
}

export function getState() {
  return {
    native,
    adsRemoved,
    billingAvailable,
    priceLabel,
    rewardedReady: native && adsReady && rewardedLoaded && !adsRemoved,
    privacyOptionsRequired,
    shareAdFreeActive: isShareAdFreeActive(),
    forcedAdsPaused: forcedAdsPaused()
  };
}

export function onChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const isOwnedPurchase = (p) =>
  p?.productIdentifier === REMOVE_ADS_PRODUCT_ID && (p.purchaseState == null || String(p.purchaseState) === '1');

// ---------------------------------------------------------------- billing
async function initBilling() {
  try {
    const mod = await import('@capgo/native-purchases');
    Billing = mod.NativePurchases;
    const inapp = mod.PURCHASE_TYPE.INAPP;
    const { isBillingSupported } = await Billing.isBillingSupported();
    billingAvailable = Boolean(isBillingSupported);
    if (!billingAvailable) return;

    try {
      const { product } = await Billing.getProduct({ productIdentifier: REMOVE_ADS_PRODUCT_ID, productType: inapp });
      if (product?.priceString) priceLabel = product.priceString;
    } catch {
      // product not live in Play Console yet: keep the fallback label
    }
    await refreshOwnership(inapp);
  } catch {
    billingAvailable = false;
  } finally {
    emit();
  }
}

async function refreshOwnership(inapp) {
  const { purchases } = await Billing.getPurchases({ productType: inapp });
  // Play is the source of truth: this also clears the flag after a refund.
  setAdsRemoved((purchases || []).some(isOwnedPurchase));
}

/** @returns {Promise<'purchased'|'pending'|'cancelled'|'unavailable'>} */
export async function purchaseRemoveAds() {
  if (!native || !Billing || !billingAvailable) return 'unavailable';
  try {
    const { PURCHASE_TYPE } = await import('@capgo/native-purchases');
    const tx = await Billing.purchaseProduct({
      productIdentifier: REMOVE_ADS_PRODUCT_ID,
      productType: PURCHASE_TYPE.INAPP,
      quantity: 1,
      isConsumable: false,
      autoAcknowledgePurchases: true
    });
    if (isOwnedPurchase(tx)) {
      setAdsRemoved(true);
      return 'purchased';
    }
    return 'pending'; // e.g. cash / slow payment methods: unlocks on a later launch
  } catch {
    // A cancelled sheet and "already owned" both land here; re-check with Play.
    try {
      const { PURCHASE_TYPE } = await import('@capgo/native-purchases');
      await refreshOwnership(PURCHASE_TYPE.INAPP);
    } catch {
      // keep current state
    }
    return adsRemoved ? 'purchased' : 'cancelled';
  }
}

/** @returns {Promise<'restored'|'none'|'unavailable'>} */
export async function restorePurchases() {
  if (!native || !Billing || !billingAvailable) return 'unavailable';
  try {
    const { PURCHASE_TYPE } = await import('@capgo/native-purchases');
    await Billing.restorePurchases().catch(() => {});
    await refreshOwnership(PURCHASE_TYPE.INAPP);
    return adsRemoved ? 'restored' : 'none';
  } catch {
    return 'unavailable';
  }
}

// ---------------------------------------------------------------- ads
async function initAds() {
  try {
    const mod = await import('@capacitor-community/admob');
    AdMob = mod.AdMob;

    // UMP consent (required for UK/EEA). Ads are only requested once the SDK says we may.
    try {
      let info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === mod.AdmobConsentStatus.REQUIRED) {
        info = await AdMob.showConsentForm();
      }
      canRequestAds = Boolean(info.canRequestAds);
      privacyOptionsRequired = info.privacyOptionsRequirementStatus === mod.PrivacyOptionsRequirementStatus.REQUIRED;
    } catch {
      canRequestAds = false; // offline at first launch: retried next launch
    }
    if (!canRequestAds) return;

    await AdMob.initialize({
      initializeForTesting: INTERSTITIAL_TESTING && REWARDED_TESTING,
      maxAdContentRating: mod.MaxAdContentRating.General
    });

    AdMob.addListener(mod.InterstitialAdPluginEvents.Loaded, () => {
      interstitialLoaded = true;
      interstitialLoading = false;
    });
    AdMob.addListener(mod.InterstitialAdPluginEvents.FailedToLoad, () => {
      interstitialLoaded = false;
      interstitialLoading = false;
    });
    AdMob.addListener(mod.RewardAdPluginEvents.Loaded, () => {
      rewardedLoaded = true;
      rewardedLoading = false;
      emit();
    });
    AdMob.addListener(mod.RewardAdPluginEvents.FailedToLoad, () => {
      rewardedLoaded = false;
      rewardedLoading = false;
      emit();
    });

    adsReady = true;
    preloadInterstitial();
    preloadRewarded();
  } catch {
    adsReady = false;
  } finally {
    emit();
  }
}

function hideForcedBanner() {
  if (!AdMob) return;
  AdMob.hideBanner?.().catch(() => {});
}

function preloadInterstitial() {
  if (!adsReady || forcedAdsPaused() || interstitialLoaded || interstitialLoading) return;
  interstitialLoading = true;
  AdMob.prepareInterstitial({ adId: INTERSTITIAL_ID, isTesting: INTERSTITIAL_TESTING, immersiveMode: true }).catch(() => {
    interstitialLoading = false;
  });
}

function preloadRewarded() {
  if (!adsReady || adsRemoved || rewardedLoaded || rewardedLoading) return;
  rewardedLoading = true;
  AdMob.prepareRewardVideoAd({ adId: REWARDED_ID, isTesting: REWARDED_TESTING, immersiveMode: true }).catch(() => {
    rewardedLoading = false;
  });
}

/**
 * Show the interstitial between a failed attempt and the retry, if one is due.
 * Always resolves: `true` if an ad was shown, `false` if skipped or failed.
 */
export async function maybeShowInterstitial() {
  if (!native || !adsReady || forcedAdsPaused()) return false;
  const now = Date.now();
  if (now - sessionStart < FIRST_AD_GRACE_MS || now - lastInterstitialAt < INTERSTITIAL_COOLDOWN_MS) return false;
  if (!interstitialLoaded) {
    preloadInterstitial(); // offline or no fill: try again for next time, never block
    return false;
  }

  const { InterstitialAdPluginEvents } = await import('@capacitor-community/admob');
  interstitialLoaded = false;
  return new Promise((resolve) => {
    const handles = [];
    let settled = false;
    let showed = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(stuckTimer);
      handles.forEach((h) => h.then((x) => x.remove()).catch(() => {}));
      if (result) lastInterstitialAt = Date.now();
      preloadInterstitial();
      resolve(result);
    };
    const stuckTimer = setTimeout(() => {
      if (!showed) finish(false);
    }, AD_STUCK_TIMEOUT_MS);
    handles.push(
      AdMob.addListener(InterstitialAdPluginEvents.Showed, () => {
        showed = true;
      })
    );
    handles.push(AdMob.addListener(InterstitialAdPluginEvents.Dismissed, () => finish(true)));
    handles.push(AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, () => finish(false)));
    AdMob.showInterstitial().catch(() => finish(false));
  });
}

/**
 * Show a rewarded video. Resolves `true` only if the player earned the reward.
 */
export async function showRewarded() {
  if (!native || !adsReady || adsRemoved || !rewardedLoaded) {
    preloadRewarded();
    return false;
  }
  const { RewardAdPluginEvents } = await import('@capacitor-community/admob');
  rewardedLoaded = false;
  emit();
  return new Promise((resolve) => {
    const handles = [];
    let settled = false;
    let earned = false;
    let showed = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      clearTimeout(stuckTimer);
      handles.forEach((h) => h.then((x) => x.remove()).catch(() => {}));
      preloadRewarded();
      resolve(earned);
    };
    const stuckTimer = setTimeout(() => {
      if (!showed) finish();
    }, AD_STUCK_TIMEOUT_MS);
    handles.push(
      AdMob.addListener(RewardAdPluginEvents.Showed, () => {
        showed = true;
      })
    );
    handles.push(
      AdMob.addListener(RewardAdPluginEvents.Rewarded, () => {
        earned = true;
      })
    );
    handles.push(AdMob.addListener(RewardAdPluginEvents.Dismissed, finish));
    handles.push(AdMob.addListener(RewardAdPluginEvents.FailedToShow, finish));
    AdMob.showRewardVideoAd().catch(finish);
  });
}

/** Re-open the consent choices (must stay reachable wherever the consent form applied). */
export async function showPrivacyOptions() {
  if (!native || !AdMob) return;
  try {
    await AdMob.showPrivacyOptionsForm();
  } catch {
    // nothing to show
  }
}

export function syncShareAdFree() {
  if (forcedAdsPaused()) hideForcedBanner();
  else if (adsReady && !adsRemoved) preloadInterstitial();
  emit();
}

let started = false;
export async function init() {
  if (!native || started) return;
  started = true;
  onShareRewardChange(() => syncShareAdFree());
  await initBilling(); // ownership first, so buyers never see the consent form or an ad
  // Share-for-ad-free only pauses forced ads; rewarded videos still need the SDK.
  if (!adsRemoved) await initAds();
  if (forcedAdsPaused()) hideForcedBanner();
}
