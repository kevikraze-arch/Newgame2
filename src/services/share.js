// Native Android share sheet via Capacitor, with a web fallback.
import { Capacitor } from '@capacitor/core';
import { PLAY_STORE_URL, SHARE_DIALOG_TITLE, SHARE_TEXT, SHARE_TITLE } from './shareReward.js';

function isCancel(error) {
  const message = String(error?.message || error || '').toLowerCase();
  return message.includes('cancel') || message.includes('abort') || error?.name === 'AbortError';
}

/**
 * Open the platform share sheet with the Astra Sling Play Store link.
 * @returns {Promise<'shared'|'cancelled'|'copied'|'unavailable'>}
 */
export async function presentAstraShare() {
  const payload = {
    title: SHARE_TITLE,
    text: SHARE_TEXT,
    url: PLAY_STORE_URL,
    dialogTitle: SHARE_DIALOG_TITLE
  };

  if (Capacitor.isNativePlatform()) {
    try {
      const { Share } = await import('@capacitor/share');
      await Share.share(payload);
      return 'shared';
    } catch (error) {
      if (isCancel(error)) return 'cancelled';
      return 'unavailable';
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: SHARE_TITLE, text: `${SHARE_TEXT} ${PLAY_STORE_URL}`, url: PLAY_STORE_URL });
      return 'shared';
    } catch (error) {
      if (isCancel(error)) return 'cancelled';
    }
  }

  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(`${SHARE_TEXT} ${PLAY_STORE_URL}`);
      return 'copied';
    }
  } catch {
    // clipboard can be blocked; fall through
  }

  return 'unavailable';
}
