// ==========================================================================
// service-worker.js - کارکرد آفلاین فروش‌یار
// نکته مهم: هر بار که فایل‌های برنامه را تغییر می‌دهید، عدد CACHE_VERSION را یکی زیاد کنید
// تا کاربران نسخه جدید را دریافت کنند.
// ==========================================================================
const CACHE_VERSION = 58;
const CACHE_NAME = 'frooshyar-cache-v' + CACHE_VERSION;

// فایل‌های خود برنامه (هم‌دامنه)
const LOCAL_FILES = [
  './',
  './index.html',
  './style.css',
  './smart-input.css',
  './timer.js',
  './native-bridge.js',
  './core.js',
  './inventory.js',
  './expenses.js',
  './smart-input.js',
  './invoices.js',
  './split-payment.js',
  './people.js',
  './settings-reports.js',
  './sample-data.js',
  './lang-refresh.js',
  './theme.js',
  './alerts.js',
  './help-hints.js',
  './ambiance.js',
  './help.js',
  './creator-contact.js',
  './manifest.json',
  './images/icon-192.png',
  './images/icon-512.png',
  './images/icon-maskable-512.png',
  './images/apple-touch-icon.png',
  './images/ALI-NASIRI.jpg',
  './xlsx.full.min.js',
  './fonts/vazirmatn.css',
  './fonts/Vazirmatn-Variable.ttf',
  './fonts/fontawesome.min.css',
  './fonts/fa-solid-900.woff2',
  './fonts/fa-regular-400.woff2',
  './fonts/fa-brands-400.woff2',
  './fonts/fa-v4compatibility.woff2',
  './html5-qrcode.min.js',
  './html2canvas.min.js'
];

// کتابخانه‌های بیرونی که برنامه به آن‌ها نیاز دارد
// همه کتابخانه‌ها اکنون محلی هستند؛ در صورت نیاز آدرس‌های بیرونی را اینجا اضافه کنید
const CDN_FILES = [];

const CDN_HOSTS = ['cdn.jsdelivr.net', 'cdnjs.cloudflare.com', 'fonts.gstatic.com', 'fonts.googleapis.com'];
const NETWORK_TIMEOUT_MS = 4000;

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function (cache) {
      var jobs = [];
      // اگر یک فایل پیدا نشد، بقیه همچنان ذخیره می‌شوند
      // cache:'reload' = همیشه از سرور بگیر (نه از حافظه‌ی HTTP مرورگر) تا نسخه‌ی قدیمی ذخیره نشود
      LOCAL_FILES.forEach(function (url) {
        jobs.push(
          fetch(new Request(url, { cache: 'reload' }))
            .then(function (res) { if (res && res.ok) return cache.put(url, res); })
            .catch(function () {})
        );
      });
      CDN_FILES.forEach(function (url) {
        jobs.push(
          fetch(new Request(url, { mode: 'no-cors' }))
            .then(function (res) { return cache.put(url, res); })
            .catch(function () {})
        );
      });
      return Promise.all(jobs);
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) {
        return k.indexOf('frooshyar-cache-') === 0 && k !== CACHE_NAME;
      }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

// درخواست «تازه»: همیشه با سرور راستی‌آزمایی شود (حافظه‌ی HTTP مرورگر نسخه‌ی قدیمی نگه ندارد)
function freshRequest(request) {
  try {
    if (request.mode === 'navigate') return new Request(request.url, { cache: 'no-cache', credentials: 'same-origin' });
    return new Request(request, { cache: 'no-cache' });
  } catch (e) { return request; }
}

// برای فایل‌های برنامه: اول شبکه (برای دریافت آخرین نسخه)، اگر نبود یا کند بود، حافظه
function networkFirst(request) {
  return new Promise(function (resolve) {
    var settled = false;
    var timer = setTimeout(function () {
      caches.match(request, { ignoreSearch: true }).then(function (hit) {
        if (hit && !settled) { settled = true; resolve(hit); }
      });
    }, NETWORK_TIMEOUT_MS);

    fetch(freshRequest(request)).then(function (res) {
      clearTimeout(timer);
      if (res && res.ok) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(request, copy); });
      }
      if (!settled) { settled = true; resolve(res); }
    }).catch(function () {
      clearTimeout(timer);
      caches.match(request, { ignoreSearch: true }).then(function (hit) {
        if (settled) return;
        settled = true;
        if (hit) return resolve(hit);
        if (request.mode === 'navigate') {
          return caches.match('./index.html').then(function (idx) {
            resolve(idx || new Response('آفلاین هستید و این صفحه ذخیره نشده است.', {
              status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' }
            }));
          });
        }
        resolve(new Response('', { status: 504 }));
      });
    });
  });
}

// برای کتابخانه‌ها، فونت‌ها و آیکون‌های بیرونی: اول حافظه، همزمان به‌روزرسانی در پس‌زمینه
function cacheFirst(request) {
  return caches.match(request).then(function (hit) {
    var refresh = fetch(request).then(function (res) {
      if (res && (res.ok || res.type === 'opaque')) {
        var copy = res.clone();
        caches.open(CACHE_NAME).then(function (c) { c.put(request, copy); });
      }
      return res;
    }).catch(function () { return hit; });
    return hit || refresh;
  });
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') return;
  var url;
  try { url = new URL(req.url); } catch (e) { return; }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return;

  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req));
  } else if (CDN_HOSTS.indexOf(url.hostname) !== -1) {
    event.respondWith(cacheFirst(req));
  }
});
