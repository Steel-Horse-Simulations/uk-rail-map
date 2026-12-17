// Inside the Android app only: save the website on the phone so it opens without a signal.
if ('serviceWorker' in navigator && navigator.userAgent.includes('RailMapApp')) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
}
