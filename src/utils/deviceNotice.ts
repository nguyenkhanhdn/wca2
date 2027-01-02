// Realtime notices while the app is running. No private details on the lock screen.
let hasActivePushSubscription = false;

export function setActivePushSubscription(active: boolean) {
  hasActivePushSubscription = active;
}

export function getActivePushSubscription() {
  return hasActivePushSubscription;
}

export function playSosAlertChime() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([250, 100, 250, 100, 400]);
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    const start = ctx.currentTime;
    const tones = [
      { freq: 880, offset: 0, dur: 0.16 },
      { freq: 1174, offset: 0.2, dur: 0.16 },
      { freq: 880, offset: 0.44, dur: 0.16 },
      { freq: 1174, offset: 0.64, dur: 0.24 },
    ];
    for (const tone of tones) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(tone.freq, start + tone.offset);
      gain.gain.setValueAtTime(0.0001, start + tone.offset);
      gain.gain.exponentialRampToValueAtTime(0.22, start + tone.offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + tone.offset + tone.dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start + tone.offset);
      osc.stop(start + tone.offset + tone.dur + 0.02);
    }
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1500);
  } catch {
    // Ignore autoplay or Web Audio restrictions on locked devices.
  }
}

export async function deviceNotice(
  title: string,
  body: string,
  tag: string,
  opts?: { force?: boolean; urgent?: boolean }
) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    // Only skip local OS notice when THIS device already has an active Web Push subscription
    // (avoid duplicate alerts while ensuring devices without background push still get notified).
    if (!opts?.force && (tag === 'wca-support' || tag === 'wca-sos') && hasActivePushSubscription) return;
    const urgent = opts?.urgent ?? tag === 'wca-sos';
    const options: NotificationOptions & { renotify?: boolean; vibrate?: number[] } = {
      body,
      tag,
      icon: '/wca-192.png',
      badge: '/wca-192.png',
      requireInteraction: urgent,
      renotify: urgent,
      vibrate: urgent ? [250, 100, 250, 100, 400] : undefined,
    };
    const registration = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (registration && registration.active && registration.showNotification) {
      await registration.showNotification(title, options);
    } else {
      const notice = new Notification(title, options);
      notice.onclick = () => {
        window.focus();
        notice.close();
      };
    }
  } catch {
    // Keep the existing in-app alert when OS notifications are unavailable.
  }
}
