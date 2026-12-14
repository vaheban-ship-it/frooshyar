// ==========================================================================
// timer.js - مهلت آزمایشی اختیاری (فروش‌یار)
//
// توضیح صادقانه: این فایل فقط یک «محدودیت ملایم» است. چون برنامه کاملاً داخل مرورگر کاربر
// اجرا می‌شود، هر کاربر باتجربه می‌تواند آن را دور بزند (مثلاً با پاک‌کردن اطلاعات مرورگر).
// حفاظت واقعی از کپی غیرمجاز فقط با یک سرور لایسنس ممکن است.
//
// قابلیت قبلی «تشخیص اشتراک‌گذاری غیرمجاز» حذف شد، چون عملاً هیچ‌وقت کار نمی‌کرد
// (هر دستگاه تازه، خودش را «صاحب اصلی» می‌دانست) و فقط توهم امنیت می‌داد.
//
// تنظیم: TRIAL_DAYS = 0  یعنی بدون محدودیت زمانی (حالت پیش‌فرض).
//        برای محدودیت، تعداد روز دلخواه (مثلاً 30) را بگذارید.
// ==========================================================================
(function () {
  'use strict';

  var TRIAL_DAYS = 0;
  var STORAGE_KEY = 'app_trial_start_timestamp';
  var SUPPORT_URL = 'https://t.me/pvmyan';

  function onReady(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
  }

  function showTrialEndedScreen(days) {
    onReady(function () {
      if (document.getElementById('trial-ended-overlay')) return;
      var box = document.createElement('div');
      box.id = 'trial-ended-overlay';
      box.setAttribute('dir', 'rtl');
      box.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(20,20,20,0.96);' +
        'display:flex;justify-content:center;align-items:center;font-family:Vazirmatn,Tahoma,sans-serif;' +
        'z-index:2147483647;padding:20px;box-sizing:border-box;';
      box.innerHTML =
        '<div style="background:#fff;padding:28px;border-radius:14px;text-align:center;max-width:420px;width:100%;box-shadow:0 10px 25px rgba(0,0,0,0.5);">' +
          '<div style="font-size:44px;margin-bottom:8px;">⏳</div>' +
          '<h2 style="color:#d9534f;margin:0 0 12px;font-size:19px;">مهلت نسخه آزمایشی به پایان رسید</h2>' +
          '<p style="color:#555;line-height:1.8;font-size:14px;margin:0 0 20px;">' +
            'مدت استفاده آزمایشی (' + days + ' روزه) این نرم‌افزار به پایان رسیده است. ' +
            'برای تمدید یا تهیه نسخه دائمی با سازنده تماس بگیرید. اطلاعات شما سالم است و پس از تمدید در دسترس خواهد بود.' +
          '</p>' +
          '<a href="' + SUPPORT_URL + '" target="_blank" rel="noopener noreferrer" ' +
             'style="display:block;background:#0275d8;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-size:14px;">ارتباط با پشتیبانی (تلگرام)</a>' +
        '</div>';
      document.body.appendChild(box);
    });
  }

  function checkTrial() {
    if (!(TRIAL_DAYS > 0)) return true;           // بدون محدودیت

    var now = Date.now();
    var start = null;
    try { start = parseInt(localStorage.getItem(STORAGE_KEY), 10); } catch (e) {}
    if (!start || isNaN(start)) {
      start = now;
      try { localStorage.setItem(STORAGE_KEY, String(start)); } catch (e) {}
    }
    var elapsedDays = (now - start) / (1000 * 60 * 60 * 24);
    if (elapsedDays > TRIAL_DAYS) {
      showTrialEndedScreen(TRIAL_DAYS);
      return false;
    }
    return true;
  }

  window.isAppTrialValid = checkTrial();
})();
