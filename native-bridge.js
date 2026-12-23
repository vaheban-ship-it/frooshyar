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

  // پنجرهٔ پرسش بله/خیر داخل خود برنامه (پنجرهٔ confirm اندروید دکمه‌های انگلیسی OK/CANCEL دارد)
  function askYesNo(message, yesLabel, noLabel) {
    return new Promise(function (resolve) {
      var back = document.createElement('div');
      back.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:100000;display:flex;align-items:center;justify-content:center;padding:20px;';
      var box = document.createElement('div');
      box.style.cssText = 'background:#fff;color:#222;border-radius:16px;padding:20px;width:100%;max-width:340px;box-shadow:0 10px 30px rgba(0,0,0,.3);text-align:center;font-family:inherit;';
      var msg = document.createElement('div');
      msg.style.cssText = 'font-size:0.95rem;line-height:1.9;margin-bottom:16px;white-space:pre-line;';
      msg.textContent = message;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;';
      function mk(label, primary, value) {
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.style.cssText = 'flex:1;padding:11px 8px;border-radius:12px;font-family:inherit;font-size:0.9rem;font-weight:bold;cursor:pointer;' +
          (primary ? 'background:#d81b60;color:#fff;border:1px solid #d81b60;' : 'background:#fff;color:#444;border:1px solid #bbb;');
        b.onclick = function () { if (back.parentNode) back.parentNode.removeChild(back); resolve(value); };
        return b;
      }
      row.appendChild(mk(yesLabel, true, true));
      row.appendChild(mk(noLabel, false, false));
      box.appendChild(msg); box.appendChild(row); back.appendChild(box);
      document.body.appendChild(back);
    });
  }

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
          var n = out.length;
          var q = isEn()
            ? (n + ' contact(s) selected.\nAdd another contact?')
            : ((typeof toPersianDigits === 'function' ? toPersianDigits(n) : n) + ' مخاطب انتخاب شد.\nمخاطب دیگری هم اضافه شود؟');
          return askYesNo(q, isEn() ? 'Yes' : 'بله', isEn() ? 'Done' : 'پایان').then(function (yes) { return yes ? next() : out; });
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
  window.__onNativeSpeech = function (text, code) {
    if (pendingSpeech) { var f = pendingSpeech; pendingSpeech = null; f(text, code); }
  };
  function installSpeech() {
    if (!isNative()) return;
    if (window.SpeechRecognition && window.SpeechRecognition.__isNativeShim) return;   // قبلاً نصب شده
    function NativeRecognition() {
      this.lang = 'fa-IR'; this.continuous = false; this.interimResults = false; this.maxAlternatives = 1;
      this.onstart = null; this.onresult = null; this.onerror = null; this.onend = null;
    }
    NativeRecognition.prototype.start = function () {
      var self = this;
      pendingSpeech = function (text, code) {
        var en = isEn();
        if (text === null) {                                   // سرویس گفتار گوگل در دسترس نیست
          alert(en ? 'Speech recognition is not available on this phone.' : 'سرویس تشخیص گفتار در این گوشی در دسترس نیست.');
          if (self.onerror) self.onerror({ error: 'aborted' });
        } else if (text) {
          if (self.onresult) self.onresult({ resultIndex: 0, results: [[{ transcript: text, confidence: 1 }]] });
        } else {
          // پنجرهٔ گوگل بدون متن بسته شد: اگر با خطا بوده، علتش به کاربر گفته می‌شود (کد 0 = انصراف کاربر)
          var msg = null;
          if (code === 2 || code === 4) msg = en ? 'Could not reach the speech service. Check your internet (or turn off VPN) and try again.' : 'اتصال به سرویس گفتار برقرار نشد. اینترنت را بررسی کنید (یا VPN را خاموش کنید) و دوباره امتحان کنید.';
          else if (code === 3) msg = en ? 'Microphone problem. Check that no other app is using the microphone.' : 'مشکل در میکروفن. بررسی کنید برنامهٔ دیگری از میکروفن استفاده نکند.';
          else if (code === 5) msg = en ? 'The Google speech service reported an error. Update the Google app and try again.' : 'سرویس گفتار گوگل خطا داد. برنامهٔ Google را به‌روز کنید و دوباره امتحان کنید.';
          else if (code === 1) msg = en ? 'Speech was not recognized. Please speak clearly and try again.' : 'صدا تشخیص داده نشد. واضح‌تر بگویید و دوباره امتحان کنید.';
          if (msg) alert(msg);
          if (self.onerror) self.onerror({ error: msg ? 'aborted' : 'no-speech' });
        }
        if (self.onend) self.onend();
      };
      if (self.onstart) self.onstart();
      if (!window.AndroidSpeech) {                           // رابط اندروید آماده نیست (نسخهٔ قدیمی APK)
        window.__onNativeSpeech(null, -1);
        return;
      }
      window.AndroidSpeech.listen(self.lang || 'fa-IR');
    };
    NativeRecognition.prototype.stop = function () {};
    NativeRecognition.prototype.abort = function () {};
    NativeRecognition.__isNativeShim = true;
    window.__NativeSpeechRecognition = NativeRecognition;   // برنامه مستقیماً از همین نام استفاده می‌کند
    // با defineProperty جایگزین می‌شود تا حتی اگر وب‌ویو این ویژگی را فقط‌خواندنی تعریف کرده باشد، ورودی داخلی وب‌ویو استفاده نشود
    ['SpeechRecognition', 'webkitSpeechRecognition'].forEach(function (name) {
      try { Object.defineProperty(window, name, { value: NativeRecognition, writable: true, configurable: true }); }
      catch (e) { try { window[name] = NativeRecognition; } catch (e2) {} }
    });
  }
  installSpeech();
  document.addEventListener('DOMContentLoaded', installSpeech);
  window.addEventListener('load', installSpeech);
  // چند تلاش دوباره در ثانیه‌های اول (اگر Capacitor کمی دیرتر آماده شد)
  (function () {
    var tries = 0;
    var t = setInterval(function () {
      installSpeech(); installShare(); installContacts();
      if (++tries >= 30 || (window.SpeechRecognition && window.SpeechRecognition.__isNativeShim)) clearInterval(t);
    }, 250);
  })();

})();
