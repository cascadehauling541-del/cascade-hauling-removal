/* Cascade Hauling & Removal — installable app (PWA) helper.
   Registers the service worker and shows a big, plain-words install
   banner: one tap on Android/Chrome, Share > Add to Home Screen on iPhone.
   Hidden when already installed, and stays dismissed for 14 days. */
(function () {
  'use strict';

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* site still works without it */ });
    });
  }

  var DISMISS_KEY = 'cascade-pwa-dismissed-at';
  var DISMISS_DAYS = 14;
  var standalone = window.matchMedia('(display-mode: standalone)').matches ||
                   window.navigator.standalone === true;
  if (standalone) return;

  try {
    var dismissedAt = parseInt(localStorage.getItem(DISMISS_KEY) || '0', 10);
    if (dismissedAt && (Date.now() - dismissedAt) < DISMISS_DAYS * 24 * 60 * 60 * 1000) return;
  } catch (e) { /* private mode etc. — banner can still show */ }

  var isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent) ||
              (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var deferredPrompt = null;

  function dismiss(banner) {
    try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {}
    if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
  }

  function showBanner(mode) {
    if (document.getElementById('cascade-pwa-banner')) return;
    var banner = document.createElement('div');
    banner.id = 'cascade-pwa-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-label', 'Install the Cascade Hauling app');
    banner.style.cssText =
      'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));' +
      'z-index:99999;background:#000;color:#fff;border:2px solid #1296e8;border-radius:16px;' +
      'padding:14px 16px;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;' +
      'box-shadow:0 8px 30px rgba(0,0,0,.55);max-width:520px;margin:0 auto;';

    var text = mode === 'ios'
      ? '<strong style="font-size:18px;">Put Cascade on your home screen</strong>' +
        '<div style="font-size:16px;line-height:1.45;margin-top:4px;">Tap <strong>Share</strong> ' +
        '(the square with the arrow), then tap <strong>Add to Home Screen</strong>. ' +
        'Prices and booking, one tap away.</div>'
      : '<strong style="font-size:18px;">Install the Cascade app</strong>' +
        '<div style="font-size:16px;line-height:1.45;margin-top:4px;">Prices, booking and ' +
        'call/text on your home screen. Free, no account.</div>';

    banner.innerHTML =
      '<div style="display:flex;gap:12px;align-items:flex-start;">' +
        '<img src="icons/icon-192.png" alt="" width="52" height="52" ' +
             'style="border-radius:12px;flex:0 0 auto;">' +
        '<div style="flex:1 1 auto;">' + text + '</div>' +
        '<button type="button" id="cascade-pwa-close" aria-label="Close" ' +
          'style="flex:0 0 auto;background:none;border:none;color:#fff;font-size:26px;' +
          'line-height:1;padding:2px 6px;cursor:pointer;">&times;</button>' +
      '</div>' +
      (mode === 'ios' ? '' :
        '<button type="button" id="cascade-pwa-install" ' +
          'style="display:block;width:100%;margin-top:12px;background:#1296e8;color:#fff;' +
          'border:none;border-radius:12px;padding:16px;font-size:19px;font-weight:700;cursor:pointer;">' +
          'Install app</button>');

    document.body.appendChild(banner);
    document.getElementById('cascade-pwa-close').addEventListener('click', function () {
      dismiss(banner);
    });
    var installBtn = document.getElementById('cascade-pwa-install');
    if (installBtn) {
      installBtn.addEventListener('click', function () {
        if (!deferredPrompt) { dismiss(banner); return; }
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () {
          deferredPrompt = null;
          dismiss(banner);
        });
      });
    }
  }

  window.addEventListener('beforeinstallprompt', function (event) {
    event.preventDefault();
    deferredPrompt = event;
    showBanner('prompt');
  });

  window.addEventListener('appinstalled', function () {
    var banner = document.getElementById('cascade-pwa-banner');
    if (banner) dismiss(banner);
  });

  if (isIOS) {
    // iPhone Safari has no install prompt event; show the plain steps.
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { showBanner('ios'); });
    } else {
      showBanner('ios');
    }
  }
})();
