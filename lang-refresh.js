// ==========================================================
// lang-refresh.js - با هر تغییر زبان، بخش‌هایی که فقط یک‌بار ساخته می‌شوند دوباره ترجمه می‌شوند:
// واحدهای کالا، برچسب‌های فاکتور، ردیف‌های تنظیمات (بانک، رمزارز، تلفن، آدرس، شبکه‌های اجتماعی)
// و اطلاعات نمونه. متن‌هایی که کاربر خودش تغییر داده باشد دست‌نخورده می‌ماند.
// ==========================================================
(function () {
  var origSetLanguage = setLanguage;

  function isEn() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }

  // ---- واحدهای کالا و برچسب‌های فرم فاکتور ----
  function refreshUnitsUi() {
    if (typeof ensureProductUnitsInitialized === 'function') ensureProductUnitsInitialized();  // نام واحدهای پیش‌فرض
    if (typeof renderUnitsSettings === 'function') renderUnitsSettings();

    ['sale', 'pur'].forEach(function (mode) {
      var pur = (mode === 'pur');
      var grp = document.getElementById(pur ? 'pur-unit-group' : 'sale-unit-group');
      if (grp) { var l = grp.querySelector('label'); if (l) l.textContent = isEn() ? 'Unit' : 'واحد'; }

      var qty = document.getElementById(pur ? 'pur-input-qty' : 'sale-input-qty');
      if (qty) {
        var ql = document.querySelector('label[for="' + qty.id + '"]');
        var dict = (typeof translations !== 'undefined' && translations[currentLang]) || {};
        if (ql) ql.textContent = dict.quantity || (isEn() ? 'Quantity' : 'تعداد');
      }

      var sel = document.getElementById(pur ? 'pur-input-unit' : 'sale-input-unit');
      var cur = sel ? sel.value : '';
      var mapped = cur;
      if (typeof BUILTIN_UNIT_MAP !== 'undefined') {       // واحد انتخاب‌شده هم به زبان جدید برگردد
        Object.keys(BUILTIN_UNIT_MAP).forEach(function (k) {
          var u = BUILTIN_UNIT_MAP[k];
          if (cur === u.faName || cur === u.enName) mapped = isEn() ? u.enName : u.faName;
        });
      }
      if (typeof ensureInvoiceUnitControls === 'function') ensureInvoiceUnitControls(mode, mapped || null);
    });
  }

  // ---- ردیف‌های تنظیمات (بدون پاک شدن چیزی که کاربر تایپ کرده) ----
  var PLACEHOLDERS = {
    '.bank-name': ['Bank name (e.g. Melli)', 'نام بانک (مثلاً: ملت)'],
    '.bank-card': ['16-digit card number', 'شماره کارت ۱۶ رقمی'],
    '.bank-iban': ['IBAN (e.g. IR...)', 'شماره شبا (IR...)'],
    '.crypto-coin': ['Coin/Network (e.g. USDT TRC20)', 'نام رمزارز / شبکه (مثلاً: USDT TRC20)'],
    '.crypto-addr': ['Wallet address (e.g. T...)', 'آدرس کیف\u200cپول رمزارز (مثلاً: T...)'],
    '.store-phone-num': ['Phone number (e.g. 0912...)', 'شماره تماس (مثلاً: ۰۹۱۲...)'],
    '.standalone-addr-text': ['Full store address...', 'آدرس کامل فروشگاه...'],
    '.social-name': ['Display title', 'عنوان نمایشی'],
    '.social-link': ['ID or link (e.g. myshop)', 'شناسه یا لینک (مثلاً: myshop)']
  };
  function refreshSettingsRows() {
    var root = document.getElementById('sec-more');
    if (!root) return;
    var en = isEn();
    var show = en ? 'Show in invoice' : 'نمایش در فاکتور';
    Array.prototype.forEach.call(root.querySelectorAll('span'), function (s) {
      var t = (s.textContent || '').trim();
      if (t === 'Show in invoice' || t === 'نمایش در فاکتور') s.textContent = show;
    });
    Object.keys(PLACEHOLDERS).forEach(function (sel) {
      Array.prototype.forEach.call(root.querySelectorAll(sel), function (inp) { inp.setAttribute('placeholder', PLACEHOLDERS[sel][en ? 0 : 1]); });
    });
    if (typeof getSocialInfo === 'function' && typeof SOCIAL_TYPES !== 'undefined') {
      Array.prototype.forEach.call(root.querySelectorAll('.social-type'), function (sel) {
        Array.prototype.forEach.call(sel.options, function (o) { o.textContent = getSocialInfo(o.value).name; });
        var row = sel.closest ? sel.closest('.bank-account-row') : null;
        var nameInp = row ? row.querySelector('.social-name') : null;
        var def = SOCIAL_TYPES.filter(function (t) { return t.id === sel.value; })[0];
        if (nameInp && def && (nameInp.value === def.name || nameInp.value === def.nameEn)) nameInp.value = getSocialInfo(sel.value).name;
      });
    }
  }

  function afterLanguageChange() {
    var changed = false;
    try { if (typeof localizeSampleData === 'function') changed = localizeSampleData(); } catch (e) { console.error(e); }
    try { refreshUnitsUi(); } catch (e) { console.error(e); }
    try { refreshSettingsRows(); } catch (e) { console.error(e); }
    if (changed) {
      if (typeof _persistDb === 'function') _persistDb();
      if (typeof renderAll === 'function') { try { renderAll(); } catch (e) { console.error(e); } }
    }
    if (typeof renderSampleCard === 'function') { try { renderSampleCard(true); } catch (e) { console.error(e); } }
  }

  setLanguage = function (lang) {
    origSetLanguage(lang);
    afterLanguageChange();
  };
})();
