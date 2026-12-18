// HQ app: opens the HQ page (inside Claude), service worker updates, install button.
const HQ = 'https://claude.ai/artifact/YQUe6mohnHxKyNPAhLchT9';
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;

// Opened from the home screen: go straight to the HQ, once per launch.
if (standalone && navigator.onLine) {
  try {
    if (!sessionStorage.getItem('hq-opened')) {
      sessionStorage.setItem('hq-opened', '1');
      setTimeout(() => location.assign(HQ), 600);
    }
  } catch (e) { /* storage blocked: the button still works */ }
}

const installBtn = document.getElementById('install');
let deferred = null;
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; installBtn.hidden = false; });
installBtn.addEventListener('click', async () => {
  if (!deferred) return;
  deferred.prompt(); await deferred.userChoice; deferred = null; installBtn.hidden = true;
});
window.addEventListener('appinstalled', () => { installBtn.hidden = true; });

// iPhone and iPad: no install prompt; show the two-tap hint in Safari only.
const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
if (ios && !standalone) document.getElementById('ios').hidden = false;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', async () => {
    try {
      const reg = await navigator.serviceWorker.register('sw.js');
      const bar = document.getElementById('update');
      const show = (w) => { bar.hidden = false; document.getElementById('reload').onclick = () => w.postMessage({ type: 'SKIP_WAITING' }); };
      if (reg.waiting) show(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) show(w); });
      });
      let done = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (!done) { done = true; location.reload(); } });
    } catch (e) { console.warn('Service worker registration failed', e); }
  });
}
