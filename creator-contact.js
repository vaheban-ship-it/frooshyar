// ==========================================
// creator-contact.js - ماژول مستقل ارتباط با سازنده نرم‌افزار (فروش‌یار)
// طراح و مالک معنوی: علی نصیری صومعه علیا
// ==========================================

(function() {
  const CREATOR_INFO = {
    nameFa: 'علی نصیری صومعه علیا',
    nameEn: 'Ali Nasiri Someh Olia',
    roleFa: 'طراح و توسعه‌دهنده سیستم جامع فروش‌یار',
    roleEn: 'Designer & Developer of Frooshyar System',
    socials: [
      {
        id: 'telegram',
        labelFa: 'تلگرام',
        labelEn: 'Telegram',
        handle: 'pvmyan',
        url: 'https://t.me/pvmyan',
        icon: 'fab fa-telegram',
        badgeIcon: 'fas fa-external-link-alt',
        bg: '#e3f2fd',
        border: '#90caf9',
        color: '#1565c0'
      },
      {
        id: 'instagram',
        labelFa: 'اینستاگرام',
        labelEn: 'Instagram',
        handle: 'ali__nasiri100',
        url: 'https://instagram.com/ali__nasiri100',
        icon: 'fab fa-instagram',
        badgeIcon: 'fas fa-external-link-alt',
        bg: '#fce4ec',
        border: '#f48fb1',
        color: '#c2185b'
      },
      {
        id: 'eitaa',
        labelFa: 'ایتا',
        labelEn: 'Eitaa',
        handle: 'Alin100',
        url: 'https://eitaa.com/Alin100',
        icon: 'fas fa-comment-dots',
        img: 'images/eitaa.png',
        badgeIcon: 'fas fa-external-link-alt',
        bg: '#fff3e0',
        border: '#ffcc80',
        color: '#ef6c00'
      },
      {
        id: 'email',
        labelFa: 'جیمیل',
        labelEn: 'Gmail',
        handle: 'vaheban@gmail.com',
        url: 'mailto:vaheban@gmail.com',
        icon: 'fas fa-envelope',
        badgeIcon: 'fas fa-paper-plane',
        bg: '#f5f5f5',
        border: '#cfd8dc',
        color: '#37474f'
      }
    ],
    bioFa: 'بهره‌گیری از قابلیت‌های نرم‌افزاری، ضمن بالا بردن سرعت و دقت، موجب صرفه‌جویی در وقت و هزینه نیز می‌گردد.\nبه دلیل پیچیدگی و هزینه بالای نرم‌افزارهای حسابداری و نیز نیاز کسب‌وکارهای کوچک و متوسط (ثابت و سیار) به قابلیت‌های نرم‌افزاری، اینجانب علی نصیری بر آن شدم جهت رفع نیاز این اقشار عزیز، نرم‌افزاری که ضمن سادگی و در عین حال اصولی باشد را تولید و تقدیم نمایم.\nاز شما عزیزان انتظار دارم با نظرات، پیشنهادات و نیز گزارش خطاها و نواقص، در هرچه بهتر و غنی‌تر شدن نرم‌افزار «فروش‌یار» مرا یاری فرمایید.',
    bioEn: 'Leveraging software capabilities increases speed and accuracy while saving time and cost.\nGiven the complexity and high cost of accounting software—and the practical needs of small and medium businesses (both fixed and mobile)—I, Ali Nasiri, set out to build a simple yet structured accounting tool tailored for them.\nI warmly welcome your feedback, suggestions, and bug reports to help make Frooshyar even better and more complete.'
  };

  // اگر فایل تصویر آیکون موجود باشد نمایش داده می‌شود؛ در غیر این صورت آیکون فونت
  function _iconHtml(item) {
    var fallback = '<i class="' + item.icon + '"></i>';
    if (!item.img) return fallback;
    return '<img src="' + item.img + '" alt="" style="width:1.1em; height:1.1em; vertical-align:-0.15em; object-fit:contain;" ' +
      'onerror="this.outerHTML=this.getAttribute(\'data-fb\')" data-fb="' + fallback.replace(/"/g, '&quot;') + '">';
  }

  function _isEn() { return (typeof currentLang !== 'undefined' && currentLang === 'en'); }

  function _social(id) {
    return CREATOR_INFO.socials.find(function(s) { return s.id === id; });
  }

  // خط پشتیبانی که انتهای پیام‌های متنی فاکتور و دفتر حساب اضافه می‌شود (یک منبع واحد)
  function getCreatorSupportLine(isEn) {
    var tg = _social('telegram'), et = _social('eitaa'), em = _social('email');
    if (isEn) return '🛠️ **Support:** Telegram(' + tg.url + ') • Email(' + em.handle + ')';
    return '🛠️ **ارتباط با پشتیبانی برنامه:** تلگرام(' + tg.url + ') • ایتا(' + et.url + ') • جیمیل(' + em.handle + ')';
  }

  // شماره نسخه‌ی نصب‌شده (از نام حافظه‌ی سرویس‌ورکر)؛ بدون نیاز به ثابت دستی
  function _getAppVersion() {
    try {
      if (typeof caches !== 'undefined' && caches && typeof caches.keys === 'function') {
        return caches.keys().then(function(keys) {
          var best = 0;
          keys.forEach(function(k) {
            var m = /^frooshyar-cache-v(\d+)$/.exec(k);
            if (m && Number(m[1]) > best) best = Number(m[1]);
          });
          return best ? ('b' + best) : 'unknown';
        }).catch(function() { return 'unknown'; });
      }
    } catch (e) {}
    return Promise.resolve('unknown');
  }

  // ایمیل آماده با موضوع و اطلاعات فنی (بدون هیچ اطلاعات فروشگاه یا مشتری)
  function buildSupportMailto(version, isEn) {
    var email = _social('email').handle;
    var ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '-';
    var d = new Date();
    var iso = d.toISOString().slice(0, 10);
    var subject = isEn ? 'Frooshyar - Feedback / Bug report' : 'فروش‌یار - نظر یا گزارش خطا';
    var lines = isEn
      ? ['', '', '---', 'Please write your feedback or the problem above this line.', 'App version: ' + version, 'Language: en', 'Browser: ' + ua, 'Date: ' + iso]
      : ['', '', '---', 'لطفاً نظر یا مشکل خود را بالای این خط بنویسید.', 'نسخه برنامه: ' + version, 'زبان: fa', 'مرورگر: ' + ua, 'تاریخ: ' + iso];
    return 'mailto:' + email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(lines.join('\r\n'));
  }

  function renderCreatorModal() {
    var container = document.getElementById('creator-social-links-container');
    if (!container) return;

    var isEn = _isEn();

    var nameEl = document.getElementById('creator-name-display');
    if (nameEl) nameEl.textContent = isEn ? CREATOR_INFO.nameEn : CREATOR_INFO.nameFa;

    var descEl = document.querySelector('#modal-creator [data-i18n="creator_desc"]');
    if (descEl) descEl.textContent = isEn ? CREATOR_INFO.roleEn : CREATOR_INFO.roleFa;

    var html = '';
    CREATOR_INFO.socials.forEach(function(item) {
      var labelText = isEn ? item.labelEn : item.labelFa;
      var isMail = item.url.indexOf('mailto:') === 0;
      // ایمیل در همان صفحه باز می‌شود (بدون تب خالی)؛ بقیه در تب جدید
      var attrs = isMail ? ' data-support-mail="1"' : ' target="_blank" rel="noopener noreferrer"';
      html += '<a href="' + item.url + '"' + attrs +
        ' style="display:flex; align-items:center; justify-content:space-between; padding:10px 14px; background:' + item.bg + '; border:1px solid ' + item.border + '; border-radius:12px; text-decoration:none; color:' + item.color + '; font-weight:bold; font-size:0.84rem;">' +
        '<span>' + _iconHtml(item) + ' ' + labelText + ' (<bdi dir="ltr">' + item.handle + '</bdi>)</span>' +
        '<i class="' + item.badgeIcon + '"></i></a>';
    });
    container.innerHTML = html;

    var bioBox = document.getElementById('creator-bio-box') || container.nextElementSibling;
    if (bioBox) {
      var bioText = isEn ? CREATOR_INFO.bioEn : CREATOR_INFO.bioFa;
      bioBox.innerHTML = bioText.split('\n').map(function(line) { return '<p style="margin:0 0 6px 0;">' + line + '</p>'; }).join('');
    }

    // نمایش شماره‌ی نسخه‌ی فعال برنامه (برای اطمینان از به‌روز بودن فایل‌ها)
    var verEl = document.getElementById('creator-app-version');
    if (verEl) {
      _getAppVersion().then(function(v) {
        verEl.textContent = (isEn ? 'App version: ' : 'نسخه برنامه: ') + (v === 'unknown' ? '—' : v);
      });
    }

    // پس از دانستن نسخه، لینک ایمیل با موضوع و اطلاعات فنی آماده می‌شود
    _getAppVersion().then(function(v) {
      var a = container.querySelector('[data-support-mail]');
      if (a) a.setAttribute('href', buildSupportMailto(v, isEn));
    });
  }

  window.getCreatorSupportLine = getCreatorSupportLine;
  window.buildSupportMailto = buildSupportMailto;
  window.renderCreatorModal = renderCreatorModal;

  document.addEventListener('DOMContentLoaded', function() {
    renderCreatorModal();
  });
})();
