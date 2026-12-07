// Mobile Device Notification & Player Retention Manager

const RETENTION_MESSAGES = [
  {
    title: '🏛️ Olympus Chest Ready! (+75 🪙)',
    body: 'Zeus left a Golden Jackpot stash for you — tap to sling & claim!'
  },
  {
    title: '🔥 Keep Your Win Streak Alive!',
    body: 'The 3D Boss Relic is weakening! Come back & smash through the next ring!'
  },
  {
    title: '🌈 Free Booster Recharged!',
    body: 'Jump back into Astra Sling — new realms & shiny bonus coins await!'
  }
];

export class RetentionNotifier {
  constructor({ onRewardClaimed, onToast }) {
    this.onRewardClaimed = onRewardClaimed;
    this.onToast = onToast;
    this.swReg = null;
    this.enabled = this.isGranted();
    this.bgTimer = null;
  }

  isSupported() {
    return typeof window !== 'undefined' && 'Notification' in window;
  }

  isGranted() {
    return this.isSupported() && Notification.permission === 'granted';
  }

  async init() {
    if ('serviceWorker' in navigator) {
      try {
        this.swReg = await navigator.serviceWorker.register('./sw.js');
      } catch {
        this.swReg = null;
      }

      navigator.serviceWorker.addEventListener('message', (event) => {
        if (event.data && event.data.type === 'CLAIM_NOTIFICATION_REWARD') {
          this.onRewardClaimed?.(event.data.coins || 75);
        }
      });
    }

    // Check URL query if user tapped a notification when app was closed
    const params = new URLSearchParams(window.location.search);
    const claimAmt = Number(params.get('claim') || 0);
    if (claimAmt > 0) {
      const lastClaim = Number(sessionStorage.getItem('astra_claimed_notif') || 0);
      if (!lastClaim) {
        sessionStorage.setItem('astra_claimed_notif', '1');
        setTimeout(() => this.onRewardClaimed?.(claimAmt), 600);
      }
    }

    // Automatically schedule/cancel come-back notifications when player leaves/returns on mobile
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        this.scheduleComebackReminder();
      } else {
        this.cancelReminders();
      }
    });

    this.enabled = this.isGranted();
    return this.enabled;
  }

  async requestAndEnable(currentLevel = 1) {
    if (!this.isSupported()) {
      // Android WebView does not implement the Web Notifications API.
      // iOS Safari inside a browser tab needs Add to Home Screen for Web Push.
      const inNativeApp = window.Capacitor?.isNativePlatform?.() === true;
      this.onToast?.(
        inNativeApp
          ? '🔔 Device alerts are not included in this app build.'
          : '📲 Add to Home Screen on iPhone for Alerts!',
        '#ffe066'
      );
      return { granted: false, reason: 'unsupported' };
    }

    if (Notification.permission === 'granted') {
      this.enabled = true;
      await this.sendImmediateNotification({
        title: `🎯 Level ${currentLevel} Bonus Alert!`,
        body: 'Notifications are active! We will ping you when Bonus Chests recharge.',
        tag: 'astra-test-ping',
        rewardCoins: 50
      });
      return { granted: true, alreadyGranted: true };
    }

    if (Notification.permission === 'denied') {
      this.onToast?.('🔕 Enable Notifications in Browser Settings!', '#ff8fa3');
      return { granted: false, reason: 'denied' };
    }

    try {
      const perm = await Notification.requestPermission();
      this.enabled = perm === 'granted';
      if (this.enabled) {
        await this.sendImmediateNotification({
          title: '🔔 Astra Sling Alerts Unlocked!',
          body: 'Awesome! Watch for Daily Coins, Free Boosters & Boss Events!',
          tag: 'astra-welcome-ping',
          rewardCoins: 75
        });
        return { granted: true, firstTime: true };
      }
      return { granted: false, reason: perm };
    } catch {
      return { granted: false, reason: 'error' };
    }
  }

  async sendImmediateNotification(payload) {
    if (!this.isGranted()) return;
    if (this.swReg && this.swReg.active) {
      this.swReg.active.postMessage({ type: 'SHOW_NOW', payload });
      return;
    }
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg) {
        await reg.showNotification(payload.title, {
          body: payload.body,
          icon: './icon.jpg',
          badge: './icon.jpg',
          tag: payload.tag || 'astra-now'
        });
        return;
      }
    } catch {
      // Fallback to standard Notification constructor
    }
    try {
      new Notification(payload.title, { body: payload.body, icon: './icon.jpg' });
    } catch {
      // Ignore if blocked
    }
  }

  scheduleComebackReminder(context = {}) {
    if (!this.isGranted()) return;
    const pick = RETENTION_MESSAGES[Math.floor(Math.random() * RETENTION_MESSAGES.length)];
    const payload = {
      title: context.streak >= 2 ? `🔥 Protect Your x${context.streak} Streak!` : pick.title,
      body: context.level
        ? `Boss on Level ${context.level} is waiting — tap to play & claim +75 🪙!`
        : pick.body,
      tag: 'astra-comeback',
      rewardCoins: 75
    };

    // Schedule comeback ping (60s after backgrounding so players see re-engagement on phone)
    const delayMs = 60000;
    if (this.swReg && this.swReg.active) {
      this.swReg.active.postMessage({ type: 'SCHEDULE_REMINDER', delayMs, payload });
    } else {
      if (this.bgTimer) clearTimeout(this.bgTimer);
      this.bgTimer = setTimeout(() => this.sendImmediateNotification(payload), delayMs);
    }
  }

  cancelReminders() {
    if (this.bgTimer) {
      clearTimeout(this.bgTimer);
      this.bgTimer = null;
    }
    if (this.swReg && this.swReg.active) {
      this.swReg.active.postMessage({ type: 'CANCEL_REMINDERS' });
    }
  }
}
