// ==========================================================
// native-bridge.js - سازگاری با نسخهٔ اندروید (APK)
// فقط داخل APK فعال می‌شود؛ در مرورگر هیچ تغییری در رفتار برنامه ایجاد نمی‌کند.
// - ذخیره/اشتراک فایل‌های دانلودی (پشتیبان، تصویر فاکتور) با پنجرهٔ اشتراک‌گذاری اندروید
// - navigator.share برای متن و فایل
// - چاپ با سرویس چاپ اندروید
// ==========================================================
(function () {
  function isNative() {
    try { return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()); }
    catch (e) { return false; }
  }
  function plug(name) {
    try { return window.Capacitor.Plugins[name] || null; } catch (e) { return null; }
  }
  function isEn() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }
  function fail(e) {
    var msg = String((e && (e.message || e)) || '');
    if (/cancel/i.test(msg)) return;            // انصراف کاربر از پنجرهٔ اشتراک
    console.error(e);
    alert(isEn() ? 'Saving the file failed.' : 'ذخیرهٔ فایل ناموفق بود.');
  }

  // --- نگه‌داشتن Blobها تا پس از revokeObjectURL هم قابل خواندن باشند ---
  var blobs = {};
  var origCreate = URL.createObjectURL.bind(URL);
  var origRevoke = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = function (obj) {
    var u = origCreate(obj);
    if (typeof Blob !== 'undefined' && obj instanceof Blob) blobs[u] = obj;
    return u;
  };
  URL.revokeObjectURL = function (u) {
    if (!isNative()) return origRevoke(u);
    setTimeout(function () { delete blobs[u]; origRevoke(u); }, 60000);
  };

  function blobToBase64(blob) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(String(r.result).split(',')[1] || ''); };
      r.onerror = function () { reject(r.error); };
      r.readAsDataURL(blob);
    });
  }
  function dataUrlToBase64(u) {
    var i = u.indexOf(',');
    return (u.slice(0, i).indexOf(';base64') !== -1) ? u.slice(i + 1) : btoa(unescape(decodeURIComponent(u.slice(i + 1))));
  }
  function safeName(n) { return String(n || 'file').replace(/[\\/:*?"<>|]/g, '_'); }

  function writeCache(name, base64) {
    var fs = plug('Filesystem');
    if (!fs) return Promise.reject(new Error('Filesystem plugin missing'));
    return fs.writeFile({ path: safeName(name), data: base64, directory: 'CACHE' });
  }
  function shareFiles(uris, title, text) {
    var sh = plug('Share');
    if (!sh) return Promise.reject(new Error('Share plugin missing'));
    return sh.share({ title: title, text: text, files: uris, dialogTitle: title });
  }

  // --- دانلود با <a download> ---
  function handleDownload(href, name) {
    var p;
    if (blobs[href]) p = blobToBase64(blobs[href]);
    else if (/^data:/i.test(href)) p = Promise.resolve(dataUrlToBase64(href));
    else return false;
    p.then(function (b64) { return writeCache(name, b64); })
      .then(function (r) { return shareFiles([r.uri], safeName(name)); })
      .catch(fail);
    return true;
  }
  var origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (isNative() && this.hasAttribute('download') && handleDownload(this.href || '', this.getAttribute('download') || 'file')) return;
    return origClick.apply(this, arguments);
  };
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[download]') : null;
    if (a && isNative() && handleDownload(a.href || '', a.getAttribute('download') || 'file')) e.preventDefault();
  }, true);

  // --- چاپ با سرویس چاپ اندروید ---
  var origOpen = window.open.bind(window);
  window.open = function (url, target, features) {
    if (isNative() && window.AndroidPrint && (!url || url === '')) {
      var buf = '';
      var doc = {
        open: function () { buf = ''; return doc; },
        write: function (s) { buf += s; },
        writeln: function (s) { buf += s + '\n'; },
        close: function () {}
      };
      return { document: doc, focus: function () {}, blur: function () {}, close: function () {}, closed: false,
        print: function () { window.AndroidPrint.printHtml(buf); } };
    }
    return origOpen(url, target, features);
  };
  var origPrint = window.print.bind(window);
  window.print = function () {
    if (isNative() && window.AndroidPrint) window.AndroidPrint.printPage();
    else origPrint();
  };

  // --- navigator.share (فقط در APK تعریف می‌شود تا مسیر جایگزین مرورگر سالم بماند) ---
  function installShare() {
    if (!isNative() || navigator.__nativeShareInstalled) return;
    navigator.__nativeShareInstalled = true;
    navigator.canShare = function () { return true; };
    navigator.share = function (data) {
      data = data || {};
      var files = data.files || [];
      if (files.length) {
        return Promise.all(files.map(function (f) {
          return blobToBase64(f).then(function (b64) { return writeCache(f.name || 'file', b64); });
        })).then(function (rs) {
          return shareFiles(rs.map(function (r) { return r.uri; }), data.title, data.text);
        });
      }
      var sh = plug('Share');
      if (!sh) return Promise.reject(new Error('Share plugin missing'));
      return sh.share({ title: data.title, text: data.text, url: data.url, dialogTitle: data.title });
    };
  }
  installShare();
  document.addEventListener('DOMContentLoaded', installShare);
  window.addEventListener('load', installShare);

  // --- انتخاب مخاطب از دفترچه تلفن (انتخاب‌گر خود اندروید؛ بدون نیاز به مجوز) ---
  var pendingContact = null;
  window.__onNativeContact = function (c) {
    if (pendingContact) { var done = pendingContact; pendingContact = null; done(c); }
  };
  function pickOneContact() {
    return new Promise(function (resolve) { pendingContact = resolve; window.AndroidContacts.pick(); });
  }
  function installContacts() {
    if (!isNative() || !window.AndroidContacts || navigator.__nativeContacts) return;
    navigator.__nativeContacts = true;
    var select = function (props, opts) {
      var out = [], multiple = !!(opts && opts.multiple);
      function next() {
        return pickOneContact().then(function (c) {
          if (!c) return out;                                  // انصراف کاربر
          out.push({ name: [c.name || ''], tel: [c.tel || ''] });
          if (!multiple || out.length >= 50) return out;
          return confirm(isEn() ? 'Add another contact?' : 'مخاطب دیگری هم اضافه شود؟') ? next() : out;
        });
      }
      return next();
    };
    try { Object.defineProperty(navigator, 'contacts', { value: { select: select }, configurable: true }); }
    catch (e) { navigator.contacts = { select: select }; }
  }
  installContacts();
  document.addEventListener('DOMContentLoaded', installContacts);
  window.addEventListener('load', installContacts);

  // --- ورودی صوتی: پنجرهٔ تشخیص گفتار خود اندروید (بدون نیاز به مجوز میکروفن) ---
  var pendingSpeech = null;
  window.__onNativeSpeech = function (text) {
    if (pendingSpeech) { var f = pendingSpeech; pendingSpeech = null; f(text); }
  };
  function installSpeech() {
    if (!isNative() || !window.AndroidSpeech || window.__nativeSpeechInstalled) return;
    window.__nativeSpeechInstalled = true;
    function NativeRecognition() {
      this.lang = 'fa-IR'; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1;
      this.onstart = null; this.onresult = null; this.onerror = null; this.onend = null;
    }
    NativeRecognition.prototype.start = function () {
      var self = this;
      pendingSpeech = function (text) {
        if (text === null) {                                   // سرویس گفتار گوگل در دسترس نیست
          alert(isEn() ? 'Speech recognition is not available on this phone.' : 'سرویس تشخیص گفتار در این گوشی در دسترس نیست.');
          if (self.onerror) self.onerror({ error: 'aborted' });
        } else if (text) {
          if (self.onresult) self.onresult({ resultIndex: 0, results: [[{ transcript: text, confidence: 1 }]] });
        } else if (self.onerror) {
          self.onerror({ error: 'no-speech' });
        }
        if (self.onend) self.onend();
      };
      if (self.onstart) self.onstart();
      window.AndroidSpeech.listen(self.lang || 'fa-IR');
    };
    NativeRecognition.prototype.stop = function () {};
    NativeRecognition.prototype.abort = function () {};
    window.SpeechRecognition = NativeRecognition;
    window.webkitSpeechRecognition = NativeRecognition;
  }
  installSpeech();
  document.addEventListener('DOMContentLoaded', installSpeech);
  window.addEventListener('load', installSpeech);

})();
