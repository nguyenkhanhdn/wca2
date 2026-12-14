// Realtime notices while the app is running. No private details on the lock screen.
export async function deviceNotice(title: string, body: string, tag: string) {
  try {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const options = {body, tag, icon: '/wca-192.png'};
    const registration = 'serviceWorker' in navigator && await navigator.serviceWorker.getRegistration();
    if (registration && registration.active && registration.showNotification) {
      await registration.showNotification(title, options);
    } else {
      const notice = new Notification(title, options);
      notice.onclick = () => { window.focus(); notice.close(); };
    }
  } catch {
    // Keep the existing in-app alert when OS notifications are unavailable.
  }
}
