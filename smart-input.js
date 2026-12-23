// ==========================================
// smart-input.js - ماژول ورودی‌های هوشمند (صوتی، پیامک قبوض آب/برق/گاز/تلفن ثابت، انتخاب خودکار چیپس دسته، بارکدخوان دوربین، اکسل و همگام‌سازی زبان)
// ==========================================

// --- ۱. ورودی صوتی هوشمند (با پشتیبانی از فارسی و انگلیسی) ---
function initVoiceInput(targetInputId, btnElement) {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  // در نسخهٔ اندروید ورودی صوتی خود برنامه (پنجرهٔ گفتار گوگل) اولویت دارد، نه ورودی داخلی وب‌ویو
  const SpeechRecognition = window.__NativeSpeechRecognition || window.SpeechRecognition || window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    alert(isEn
      ? 'Voice recognition is not supported on this browser/device. Please use Chrome or type manually.'
      : 'تشخیص گفتار صوتی در این مرورگر یا دستگاه پشتیبانی نمی‌شود. لطفاً از مرورگر کروم استفاده کنید یا دستی بنویسید.');
    return;
  }

  const targetInput = document.getElementById(targetInputId);
  if (!targetInput) return;

  const recognition = new SpeechRecognition();
  recognition.lang = isEn ? 'en-US' : 'fa-IR';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  const origHtml = btnElement ? btnElement.innerHTML : '';
  if (btnElement) {
    btnElement.disabled = true;
    btnElement.innerHTML = '<i class="fas fa-spinner fa-spin" style="color:var(--danger);"></i>';
  }

  recognition.onresult = function(event) {
    const transcript = event.results[0][0].transcript;
    if (transcript) {
      targetInput.value = transcript.trim();
      targetInput.dispatchEvent(new Event('input', { bubbles: true }));
      targetInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  recognition.onerror = function(event) {
    console.warn('Speech recognition error:', event.error);
    if (event.error !== 'no-speech' && event.error !== 'aborted') {
      alert(isEn
        ? 'Could not capture voice input. Please check microphone permission.'
        : 'امکان دریافت صدا وجود نداشت. لطفاً دسترسی میکروفون را بررسی کنید.');
    }
  };

  recognition.onend = function() {
    if (btnElement) {
      btnElement.disabled = false;
      btnElement.innerHTML = origHtml;
    }
  };

  try {
    recognition.start();
  } catch (e) {
    if (btnElement) {
      btnElement.disabled = false;
      btnElement.innerHTML = origHtml;
    }
  }
}

// --- ۲. استخراج هزینه از متن پیامک (قبوض، شارژ و اینترنت، پیامک بانکی، عوارض، جریمه، قسط و ...) ---
// نکته: مبلغ پیامک‌ها معمولاً «ریال» است و برنامه با «تومان» کار می‌کند؛ پس تبدیل خودکار انجام می‌شود.
// اعداد «مانده / موجودی»، تاریخ، ساعت، شماره کارت، شناسه‌ها و تلفن هیچ‌وقت به‌عنوان مبلغ انتخاب نمی‌شوند.

function _smsToLatinDigits(s) {
  return String(s === undefined || s === null ? '' : s)
    .replace(/[۰-۹]/g, function(d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
    .replace(/[٠-٩]/g, function(d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
}

function _smsClean(raw) {
  return _smsToLatinDigits(raw)
    .replace(/[\u200c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, ' ')   // نیم‌فاصله و نشانه‌های جهت متن
    .replace(/ي/g, 'ی').replace(/ك/g, 'ک').replace(/ۀ/g, 'ه')
    .replace(/[٬،]/g, ',')
    .replace(/\r/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim();
}

// مرز کلمه برای حروف فارسی (در جاوااسکریپت \b برای فارسی کار نمی‌کند)
function _smsWord(words) {
  return new RegExp('(?:^|[^\\u0600-\\u06FFa-zA-Z])(?:' + words + ')(?![\\u0600-\\u06FFa-zA-Z])', 'i');
}

var SMS_UNIT_OPT = '(?:\\s*\\(?\\s*(?:ریال|تومان)\\s*\\)?)?';
function _smsLabelRe(core) {
  return new RegExp('(?:' + core + ')' + SMS_UNIT_OPT + '\\s*[:：=\\-]?\\s*$');
}

var SMS_RE_BALANCE_BEFORE = /(?:مانده|موجودی|باقی\s*مانده|اعتبار|سقف)(?:\s+[^\s\d:：]+){0,2}\s*[:：]?\s*$/;
var SMS_RE_ID_BEFORE = /(?:شناسه|شماره|پیگیری|مرجع|رهگیری|کد|سریال|مشترک|اشتراک|رمز|پویا)(?:\s+(?!مبلغ)[^\s\d:：]+){0,2}\s*[:：]?\s*$/;
var SMS_RE_ID_BEFORE_EN = /\b(?:ref|id|tel|no|code)\s*[:.]?\s*$/i;

var SMS_LABELS = [
  _smsLabelRe('مبلغ\\s*قابل\\s*پرداخت|قابل\\s*پرداخت|مبلغ\\s*پرداخت(?:ی)?|پرداختی'),
  _smsLabelRe('مبلغ\\s*(?:بدهی|صورت\\s*حساب|قبض|کل|فاکتور)|بدهی|صورت\\s*حساب'),
  _smsLabelRe('(?:برداشت|خرید|پرداخت|انتقال|کسر|هزینه|کارت\\s*به\\s*کارت|پایا|ساتنا|شارژ)(?:\\s+(?:اینترنتی|نقدی|وجه|از\\s*حساب|از\\s*کارت|کالا|قبض))?'),
  _smsLabelRe('مبلغ')
];

// همه عددهای محتمل مبلغ را (بدون تاریخ، ساعت، شماره کارت، تلفن، شناسه و مانده) پیدا می‌کند
function _smsFindAmountCandidates(flat) {
  var out = [];
  var re = /(\d{1,3}(?:,\d{3})+|\d+)/g;
  var m;
  while ((m = re.exec(flat)) !== null) {
    var raw = m[1], start = m.index, end = start + raw.length;
    var digits = raw.replace(/,/g, '');
    var prev = flat.charAt(start - 1), prev2 = flat.charAt(start - 2);
    var next = flat.charAt(end), next2 = flat.charAt(end + 1);

    // تاریخ، ساعت و اعشار: عدد چسبیده به  /  :  .  و رقم دیگر
    if ((prev === '/' || prev === ':' || prev === '.') && /\d/.test(prev2)) continue;
    if ((next === '/' || next === ':' || next === '.') && /\d/.test(next2)) continue;
    // شماره کارت و حساب (۶۰۳۷-۹۹**-****-۱۲۳۴)
    if ((prev === '-' && /[\d*xX]/.test(prev2)) || (next === '-' && /[\d*xX]/.test(next2))) continue;
    if (prev === '*' || next === '*') continue;
    if (digits.length > 12) continue;
    if (/^0\d{9,10}$/.test(digits)) continue;                 // شماره تلفن
    var value = Number(digits);
    if (!isFinite(value) || value <= 0) continue;

    var before = flat.slice(Math.max(0, start - 36), start);
    var after = flat.slice(end, end + 16);
    var excluded = SMS_RE_BALANCE_BEFORE.test(before) || SMS_RE_ID_BEFORE.test(before) || SMS_RE_ID_BEFORE_EN.test(before);
    out.push({
      value: value, start: start, end: end, before: before, after: after, excluded: excluded,
      signBefore: (prev === '-' || prev === '+') ? prev : '',
      signAfter: (next === '-' || next === '+') ? next : '',
      hasUnit: /^\s*[+-]?\s*\)?\s*(?:ریال|تومان)/.test(after)
    });
  }
  return out;
}

function _smsUnitOf(c, flat) {
  var m = /^\s*[+-]?\s*\)?\s*(ریال|تومان)/.exec(c.after);
  if (m) return m[1] === 'تومان' ? 'toman' : 'rial';
  var hasT = /تومان/.test(flat), hasR = /ریال/.test(flat);
  if (hasT && !hasR) return 'toman';
  return 'rial';                                              // پیامک بانک‌ها و قبوض معمولاً به ریال است
}

function _smsToToman(c, flat) {
  return _smsUnitOf(c, flat) === 'toman' ? c.value : Math.round(c.value / 10);
}

// مبلغ اصلی تراکنش + چند مبلغ جایگزین (برای انتخاب دستی کاربر)
function _smsPickAmount(flat) {
  var cands = _smsFindAmountCandidates(flat).filter(function(c) { return !c.excluded; });
  var chosen = null;
  for (var p = 0; p < SMS_LABELS.length && !chosen; p++) {
    for (var i = 0; i < cands.length; i++) {
      if (cands[i].value >= 100 && SMS_LABELS[p].test(cands[i].before)) { chosen = cands[i]; break; }
    }
  }
  if (!chosen) chosen = cands.find(function(c) { return c.hasUnit && c.value >= 1000; }) || null;
  if (!chosen) chosen = cands.find(function(c) { return (c.signBefore === '-' || c.signAfter === '-') && c.value >= 1000; }) || null;
  var alternatives = [];
  if (chosen) {
    var chosenToman = _smsToToman(chosen, flat);
    cands.forEach(function(c) {
      if (c === chosen || c.value < 1000) return;
      var labeled = SMS_LABELS.some(function(re) { return re.test(c.before); });
      if (!(c.hasUnit || labeled)) return;
      var t = _smsToToman(c, flat);
      if (t !== chosenToman && alternatives.indexOf(t) === -1) alternatives.push(t);
    });
  }
  return { chosen: chosen, amount: chosen ? _smsToToman(chosen, flat) : 0, alternatives: alternatives.slice(0, 3) };
}

function _smsDirection(flat, cand) {
  if (cand && (cand.signBefore === '-' || cand.signAfter === '-')) return 'debit';
  if (cand && (cand.signBefore === '+' || cand.signAfter === '+')) return 'credit';
  var d = /برداشت|خرید|پرداخت|انتقال|کسر|کارت\s*به\s*کارت|پایا|ساتنا|هزینه|شارژ|قبض|عوارض|جریمه/.exec(flat);
  var c = /واریز|دریافت|بستانکار|سپرده|برگشت|بازگشت\s*وجه/.exec(flat);
  if (c && !d) return 'credit';
  if (d && !c) return 'debit';
  if (c && d) return c.index < d.index ? 'credit' : 'debit';
  return 'unknown';
}

// نام فروشگاه یا گیرنده (در صورت وجود صریح در پیامک)
function _smsMerchant(flat, rawClean) {
  var pats = [
    /(?:پذیرنده|فروشگاه|فروشنده|مغازه|پایانه)\s*[:：]\s*([^\n\d,;|:]{2,28})/,
    /خرید\s*(?:از|در)\s+([^\n\d,;|:]{2,28})/,
    /(?:گیرنده|به\s*نام)\s*[:：]?\s*([^\n\d,;|:]{2,24})/
  ];
  for (var i = 0; i < pats.length; i++) {
    var m = pats[i].exec(rawClean);
    if (m && m[1]) {
      var name = m[1].replace(/\s*(?:مبلغ|تاریخ|مانده|موجودی|ساعت|شماره)\b.*$/, '').replace(/[\s\-_.:،,]+$/g, '').trim();
      if (name.length >= 2 && !/^(?:حساب|کارت|شما)$/.test(name)) return name.slice(0, 28);
    }
  }
  return '';
}

// نوع تراکنش ← عنوان و دسته‌بندی  (categoryKey: utilities | transport | rent | salary | misc)
function _smsDetectKind(flat) {
  var billCtx = /قبض|شناسه\s*قبض|شناسه\s*پرداخت|سررسید|مشترک|دوره|بدهی|قابل\s*پرداخت/.test(flat);
  var K = function(key, fa, en, cat, withMerchant) { return { key: key, fa: fa, en: en, cat: cat, merchant: !!withMerchant }; };

  if (/مخابرات|تلفن\s*ثابت|قبض\s*تلفن|my\.tci\.ir/i.test(flat)) return K('bill_landline', 'قبض تلفن ثابت', 'Landline bill', 'utilities');
  if (/توزیع\s*برق|نیروی\s*برق|توانیر|برق\s*من|bargheman|قبض\s*برق/i.test(flat) || (billCtx && _smsWord('برق').test(flat))) return K('bill_power', 'قبض برق', 'Electricity bill', 'utilities');
  if (/آب\s*و\s*فاضلاب|آبفا|abfa|قبض\s*آب/i.test(flat) || (billCtx && _smsWord('آب').test(flat))) return K('bill_water', 'قبض آب', 'Water bill', 'utilities');
  if (/قبض\s*گاز|شرکت\s*گاز|گازرسانی|nigc/i.test(flat) || (billCtx && _smsWord('گاز').test(flat))) return K('bill_gas', 'قبض گاز', 'Gas bill', 'utilities');
  if (/(?:قبض|صورت\s*حساب)\s*(?:همراه|ایرانسل|رایتل|موبایل)|(?:همراه\s*اول|ایرانسل|رایتل)[^\n]{0,30}(?:قبض|صورت\s*حساب|بدهی)/.test(flat)) return K('bill_mobile', 'قبض موبایل', 'Mobile bill', 'utilities');
  if (/شهرداری|عوارض\s*نوسازی/.test(flat)) return K('municipality', 'عوارض شهرداری', 'Municipality fee', 'misc');

  if (/بسته\s*(?:اینترنت|مکالمه)|اینترنت|adsl|شاتل|های\s*وب|پارس\s*آنلاین/i.test(flat)) return K('internet', 'اینترنت', 'Internet', 'utilities');
  if (/شارژ|همراه\s*اول|ایرانسل|رایتل/.test(flat)) return K('topup', 'شارژ موبایل', 'Mobile top-up', 'utilities');

  if (/اسنپ|snapp|تپسی|tapsi|تاکسی/i.test(flat)) return K('taxi', 'تاکسی اینترنتی', 'Taxi', 'transport');
  if (/بنزین|سوخت|پمپ\s*بنزین/.test(flat)) return K('fuel', 'سوخت', 'Fuel', 'transport');
  if (/عوارض|آزادراه|بزرگراه|پارکینگ/.test(flat)) return K('toll', 'عوارض / پارکینگ', 'Toll / parking', 'transport');
  if (/جریمه|خلافی|راهور/.test(flat)) return K('fine', 'جریمه', 'Fine', 'misc');

  if (/اجاره/.test(flat)) return K('rent', 'اجاره', 'Rent', 'rent');
  if (/حقوق|دستمزد/.test(flat)) return K('salary', 'حقوق و دستمزد', 'Salary', 'salary');
  if (/بیمه/.test(flat)) return K('insurance', 'بیمه', 'Insurance', 'misc');
  if (/قسط|وام|تسهیلات/.test(flat)) return K('loan', 'قسط وام', 'Loan installment', 'misc');
  if (/مالیات|سازمان\s*امور\s*مالیاتی|دارایی/.test(flat)) return K('tax', 'مالیات', 'Tax', 'misc');

  if (/کارت\s*به\s*کارت/.test(flat)) return K('card_transfer', 'کارت به کارت', 'Card to card', 'misc', true);
  if (/پرداخت\s*قبض/.test(flat)) return K('bill_payment', 'پرداخت قبض', 'Bill payment', 'utilities');
  if (/انتقال|پایا|ساتنا|حواله/.test(flat)) return K('transfer', 'انتقال وجه', 'Bank transfer', 'misc', true);
  if (/رمز\s*(?:پویا|یکبار\s*مصرف|دوم)/.test(flat)) return K('online_pay', 'پرداخت اینترنتی', 'Online payment', 'misc', true);
  if (/خرید/.test(flat)) return K('purchase', 'خرید با کارت', 'Card purchase', 'misc', true);
  if (/برداشت/.test(flat)) return K('withdraw', 'برداشت از حساب', 'Account withdrawal', 'misc', true);
  if (/کسر/.test(flat)) return K('deduct', 'کسر از حساب', 'Account deduction', 'misc');
  if (/پرداخت/.test(flat)) return K('payment', 'پرداخت', 'Payment', 'misc', true);
  return null;
}

function _smsCategoryName(catKey) {
  var idx = { rent: 0, salary: 1, transport: 2, utilities: 3, misc: 4 }[catKey];
  var list = (typeof getDefaultExpenseCategories === 'function')
    ? getDefaultExpenseCategories()
    : ['اجاره', 'حقوق و دستمزد', 'حمل و نقل', 'قبوض و اینترنت', 'متفرقه'];
  return list[idx === undefined ? 4 : idx] || list[list.length - 1];
}

// خروجی: { title, amount (تومان، رشته), categoryHint, categoryKey, kind, direction, alternatives:[...], detected }
function parseSmsExpenseString(rawText) {
  var empty = { title: '', amount: '', categoryHint: '', categoryKey: '', kind: '', direction: 'unknown', alternatives: [], detected: false };
  if (!rawText || typeof rawText !== 'string') return empty;
  var rawClean = _smsClean(rawText);
  if (!rawClean) return empty;
  var flat = rawClean.replace(/\s+/g, ' ');
  var isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');

  var kind = _smsDetectKind(flat);
  var pick = _smsPickAmount(flat);
  var isBill = !!(kind && /^bill_|^municipality$/.test(kind.key));
  var direction = isBill ? 'debit' : _smsDirection(flat, pick.chosen);

  if (direction === 'credit') {
    var cr = Object.assign({}, empty); cr.direction = 'credit'; cr.kind = 'credit'; cr.detected = true; return cr;
  }
  if (!kind && !pick.chosen) return empty;

  var title, catKey;
  if (kind) {
    title = isEn ? kind.en : kind.fa;
    catKey = kind.cat;
    if (kind.merchant) {
      var mer = _smsMerchant(flat, rawClean);
      if (mer) title += ' - ' + mer;
    }
  } else {
    title = isEn ? 'Expense (from SMS)' : 'هزینه (از پیامک)';
    catKey = 'misc';
  }

  return {
    title: title,
    amount: pick.chosen ? String(pick.amount) : '',
    categoryHint: _smsCategoryName(catKey),
    categoryKey: catKey,
    kind: kind ? kind.key : 'generic',
    direction: direction,
    alternatives: pick.alternatives,
    detected: true
  };
}

// --- انتخاب خودکار دسته‌بندی هزینه در صورت وجود در چیپس‌ها ---
function selectMatchingExpenseCategoryChip(categoryHint) {
  const catInput = document.getElementById('exp-new-cat') ||
                   document.getElementById('expense-category') ||
                   document.getElementById('exp-category');
  const chipsContainer = document.getElementById('expense-category-chips');
  if (!catInput || !chipsContainer) return;

  const normalizeCat = function(s) {
    const base = String(s || '').trim().toLowerCase();
    return (typeof normalizeText === 'function') ? normalizeText(base) : base;
  };

  const hintNorm = normalizeCat(categoryHint);
  const chips = Array.from(chipsContainer.querySelectorAll('.category-chip:not(.add-category-chip)'));
  if (!chips.length || !hintNorm) return;
  const catOf = function(chip) { return normalizeCat(chip.getAttribute('data-cat') || chip.textContent || ''); };

  // اول تطابق کامل، بعد تطابق جزئی
  let matchedChip = chips.find(function(chip) { return catOf(chip) === hintNorm; }) ||
    chips.find(function(chip) { const c = catOf(chip); return c.length >= 3 && (c.includes(hintNorm) || hintNorm.includes(c)); });

  // فقط برای قبوض: اگر دسته‌ی دقیق نبود، نزدیک‌ترین دسته‌ی «قبوض/اینترنت»
  if (!matchedChip && /قبض|قبوض|اینترنت|utilit|bill/i.test(String(categoryHint))) {
    const fallbackTerms = ['قبض', 'قبوض', 'اینترنت', 'utilities', 'utility', 'bill', 'bills'];
    matchedChip = chips.find(function(chip) {
      const c = catOf(chip);
      return fallbackTerms.some(function(term) { return c.includes(term); });
    });
  }

  if (matchedChip) {
    const chosenCat = (matchedChip.getAttribute('data-cat') || matchedChip.textContent || '').trim();
    if (typeof selectExpenseCategoryChip === 'function') {
      selectExpenseCategoryChip(chosenCat);
    } else {
      catInput.value = chosenCat;
      chips.forEach(function(c) { c.classList.remove('active'); });
      matchedChip.classList.add('active');
      catInput.dispatchEvent(new Event('input', { bubbles: true }));
      catInput.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }
}

// ==========================================================
// پنجره «الصاق پیامک»: چسباندن دستی، پیش‌نمایش تشخیص، سپس اعمال در فرم
// - اپ پیامک باز نمی‌شود و کلیپ‌بورد به‌صورت خودکار خوانده نمی‌شود.
// - کاربر پیامک را کپی می‌کند و خودش داخل کادر می‌چسباند.
// ==========================================================
var _smsPasteTargets = { title: 'exp-new-title', amount: 'exp-new-amount' };
var _smsPasteState = { parsed: null, amountOverride: null };
var _smsPasteTimer = null;

function _smsPasteIsEn() { return (typeof currentLang !== 'undefined' && currentLang === 'en'); }

function _smsEsc(v) {
  if (typeof escHtml === 'function') return escHtml(v);
  return String(v === undefined || v === null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function _smsPasteText() {
  var en = _smsPasteIsEn();
  return en ? {
    title: 'Paste SMS', close: 'Close',
    steps: '1) Copy the SMS in your messages app (long-press → Copy).  2) Come back here and <b>paste</b> it in the box below (long-press the box → Paste).',
    placeholder: 'Paste the SMS text here...',
    hint: 'After you paste the SMS, the detected result appears here.',
    apply: 'Apply to form', clear: 'Clear',
    kind: 'Type', ttl: 'Title', amt: 'Amount', cat: 'Category',
    unit: (typeof translations !== 'undefined' && translations.en && translations.en.unit_currency) || 'Toman',
    noAmount: 'No amount found. Apply the title, then type the amount yourself.',
    credit: 'This SMS looks like an incoming deposit, not an expense, so it will not be filled in.',
    unknown: 'This SMS type was not recognized. Check the text, or enter the title and amount manually.',
    others: 'Other amounts in the SMS (tap to use):',
    supported: 'Supported: utility bills (water, electricity, gas, landline, mobile), top-up & internet, bank SMS (purchase, withdrawal, card-to-card, transfer, bill payment), tolls, fines, installments. One SMS at a time.'
  } : {
    title: 'الصاق پیامک', close: 'بستن',
    steps: '۱) پیامک را در برنامه پیامک‌ها <b>کپی</b> کنید (نگه‌داشتن انگشت روی پیامک ← Copy).  ۲) به اینجا برگردید و متن را در کادر زیر <b>بچسبانید</b> (نگه‌داشتن انگشت روی کادر ← Paste).',
    placeholder: 'متن پیامک را اینجا بچسبانید...',
    hint: 'پس از چسباندن پیامک، نتیجه‌ی تشخیص اینجا نمایش داده می‌شود.',
    apply: 'اعمال در فرم', clear: 'پاک‌کردن',
    kind: 'نوع', ttl: 'عنوان', amt: 'مبلغ', cat: 'دسته‌بندی',
    unit: (typeof translations !== 'undefined' && translations.fa && translations.fa.unit_currency) || 'تومان',
    noAmount: 'مبلغی پیدا نشد. عنوان را اعمال کنید و مبلغ را خودتان بنویسید.',
    credit: 'این پیامک شبیه «واریز» (دریافتی) است و هزینه نیست؛ بنابراین در فرم پر نمی‌شود.',
    unknown: 'نوع این پیامک شناسایی نشد. متن را بررسی کنید یا عنوان و مبلغ را دستی وارد کنید.',
    others: 'مبلغ‌های دیگر در پیامک (برای استفاده لمس کنید):',
    supported: 'پشتیبانی: قبوض (آب، برق، گاز، تلفن ثابت، موبایل)، شارژ و اینترنت، پیامک بانکی (خرید، برداشت، کارت‌به‌کارت، انتقال، پرداخت قبض)، عوارض، جریمه و قسط. هر بار یک پیامک.'
  };
}

function ensureSmsPasteModal() {
  if (document.getElementById('modal-sms-paste')) return;
  var modal = document.createElement('div');
  modal.id = 'modal-sms-paste';
  modal.className = 'modal';
  modal.innerHTML =
    '<div class="modal-content">' +
      '<div class="card-title"><span><i class="fas fa-paste text-primary"></i> <span id="sms-paste-title"></span></span>' +
      '<i class="fas fa-times" style="cursor:pointer;" id="sms-paste-x"></i></div>' +
      '<div id="sms-paste-steps" style="font-size:0.78rem; color:var(--text-secondary); line-height:1.8; margin-bottom:8px;"></div>' +
      '<textarea id="sms-paste-text" class="form-input" rows="5" dir="auto" style="width:100%; resize:vertical; line-height:1.7;"></textarea>' +
      '<div id="sms-paste-preview" style="margin-top:10px;"></div>' +
      '<div id="sms-paste-supported" style="font-size:0.68rem; color:#94a3b8; line-height:1.7; margin-top:8px;"></div>' +
      '<div style="display:flex; gap:8px; margin-top:12px;">' +
        '<button type="button" class="btn btn-primary" id="sms-paste-apply" style="flex:2;"></button>' +
        '<button type="button" class="btn btn-outline" id="sms-paste-clear" style="flex:1;"></button>' +
      '</div>' +
      '<button type="button" class="btn btn-outline" id="sms-paste-close" style="margin-top:8px; width:100%;"></button>' +
    '</div>';
  (document.body || document.documentElement).appendChild(modal);

  document.getElementById('sms-paste-x').addEventListener('click', closeSmsPasteModal);
  document.getElementById('sms-paste-close').addEventListener('click', closeSmsPasteModal);
  document.getElementById('sms-paste-apply').addEventListener('click', applySmsPasteToForm);
  document.getElementById('sms-paste-clear').addEventListener('click', function() {
    var ta = document.getElementById('sms-paste-text');
    if (ta) { ta.value = ''; ta.focus(); }
    _smsPasteState.amountOverride = null;
    _smsPasteAnalyze();
  });
  var ta = document.getElementById('sms-paste-text');
  ta.addEventListener('input', function() {
    _smsPasteState.amountOverride = null;
    clearTimeout(_smsPasteTimer);
    _smsPasteTimer = setTimeout(_smsPasteAnalyze, 120);
  });
}

function _smsPasteApplyLang() {
  var T = _smsPasteText();
  var set = function(id, html, prop) { var el = document.getElementById(id); if (el) el[prop || 'innerHTML'] = html; };
  set('sms-paste-title', T.title, 'textContent');
  set('sms-paste-steps', T.steps);
  set('sms-paste-supported', T.supported, 'textContent');
  set('sms-paste-apply', '<i class="fas fa-check"></i> ' + T.apply);
  set('sms-paste-clear', T.clear, 'textContent');
  set('sms-paste-close', T.close, 'textContent');
  var ta = document.getElementById('sms-paste-text');
  if (ta) ta.setAttribute('placeholder', T.placeholder);
}

function _smsFmtAmount(n) {
  return (typeof fmt === 'function') ? fmt(Number(n)) : String(Number(n).toLocaleString('en-US'));
}

function _smsPasteAnalyze() {
  var ta = document.getElementById('sms-paste-text');
  var prev = document.getElementById('sms-paste-preview');
  var applyBtn = document.getElementById('sms-paste-apply');
  if (!prev) return;
  var T = _smsPasteText();
  var raw = ta ? ta.value : '';

  if (!raw || !raw.trim()) {
    _smsPasteState.parsed = null;
    prev.innerHTML = '<div style="font-size:0.78rem; color:#94a3b8; text-align:center; padding:10px; border:1px dashed #e2e8f0; border-radius:10px;">' + T.hint + '</div>';
    if (applyBtn) applyBtn.disabled = true;
    return;
  }

  var parsed = parseSmsExpenseString(raw);
  _smsPasteState.parsed = parsed;
  var box = function(bg, bd, col, html) { return '<div style="background:' + bg + '; border:1px solid ' + bd + '; color:' + col + '; border-radius:10px; padding:9px 11px; font-size:0.8rem; line-height:1.8;">' + html + '</div>'; };

  if (parsed.direction === 'credit') {
    prev.innerHTML = box('#fffbeb', '#fde68a', '#92400e', '⚠️ ' + T.credit);
    if (applyBtn) applyBtn.disabled = true;
    return;
  }
  if (!parsed.detected) {
    prev.innerHTML = box('#f8fafc', '#e2e8f0', '#475569', 'ℹ️ ' + T.unknown);
    if (applyBtn) applyBtn.disabled = true;
    return;
  }

  var amount = _smsPasteState.amountOverride !== null ? String(_smsPasteState.amountOverride) : parsed.amount;
  var row = function(label, value) { return '<div><span style="color:#64748b;">' + label + ':</span> <b>' + value + '</b></div>'; };
  var html = row(T.ttl, _smsEsc(parsed.title)) +
    row(T.amt, amount ? (_smsFmtAmount(amount) + ' ' + T.unit) : '—') +
    row(T.cat, _smsEsc(parsed.categoryHint));
  if (!amount) html += '<div style="color:#b45309; margin-top:4px;">⚠️ ' + T.noAmount + '</div>';

  var alts = (parsed.alternatives || []).filter(function(a) { return String(a) !== amount; });
  if (_smsPasteState.amountOverride !== null && parsed.amount && String(parsed.amount) !== amount) alts.unshift(Number(parsed.amount));
  if (alts.length) {
    html += '<div style="margin-top:6px; font-size:0.72rem; color:#64748b;">' + T.others + '</div><div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:4px;">';
    alts.forEach(function(a) {
      html += '<button type="button" data-sms-alt="' + _smsEsc(a) + '" style="padding:4px 10px; border:1px solid #bae6fd; background:#fff; color:#0369a1; border-radius:999px; font-family:inherit; font-size:0.74rem; cursor:pointer;">' + _smsFmtAmount(a) + '</button>';
    });
    html += '</div>';
  }
  prev.innerHTML = box('#f0f9ff', '#bae6fd', '#0c4a6e', html);
  if (applyBtn) applyBtn.disabled = false;

  Array.prototype.forEach.call(prev.querySelectorAll('[data-sms-alt]'), function(b) {
    b.addEventListener('click', function() {
      _smsPasteState.amountOverride = Number(b.getAttribute('data-sms-alt'));
      _smsPasteAnalyze();
    });
  });
}

function pasteSmsExpenseText(titleInputId, amountInputId) {
  _smsPasteTargets = { title: titleInputId || 'exp-new-title', amount: amountInputId || 'exp-new-amount' };
  _smsPasteState = { parsed: null, amountOverride: null };
  ensureSmsPasteModal();
  _smsPasteApplyLang();
  var ta = document.getElementById('sms-paste-text');
  if (ta) ta.value = '';                              // عمداً هیچ چیزی از کلیپ‌بورد خوانده نمی‌شود
  _smsPasteAnalyze();
  if (typeof openModal === 'function') openModal('modal-sms-paste');
  else { var m = document.getElementById('modal-sms-paste'); if (m) m.style.display = 'flex'; }
  setTimeout(function() { var t = document.getElementById('sms-paste-text'); if (t && t.focus) t.focus(); }, 80);
}

function closeSmsPasteModal() {
  if (typeof closeModal === 'function') closeModal('modal-sms-paste');
  else { var m = document.getElementById('modal-sms-paste'); if (m) m.style.display = 'none'; }
}

function applySmsPasteToForm() {
  var parsed = _smsPasteState.parsed;
  if (!parsed || !parsed.detected || parsed.direction === 'credit') return;
  var titleEl = document.getElementById(_smsPasteTargets.title);
  var amountEl = document.getElementById(_smsPasteTargets.amount);
  var amount = _smsPasteState.amountOverride !== null ? String(_smsPasteState.amountOverride) : parsed.amount;

  var setVal = function(el, val) {
    if (!el) return;
    el.value = val;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  if (parsed.title) setVal(titleEl, parsed.title);
  if (amount) setVal(amountEl, amount);
  selectMatchingExpenseCategoryChip(parsed.categoryHint);
  closeSmsPasteModal();
  if (!amount && amountEl && amountEl.focus) setTimeout(function() { amountEl.focus(); }, 120);
}

// --- ۳. اسکنر زنده بارکد با دوربین (Html5Qrcode) ---
var activeBarcodeTargetId = null;
var html5QrCodeInstance = null;

function initImageOrBarcodePicker(targetInputId, mode) {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  activeBarcodeTargetId = targetInputId;

  const modalEl = document.getElementById('modal-barcode-scanner');
  const readerEl = document.getElementById('interactive-reader');

  if (!modalEl || !readerEl || typeof Html5Qrcode === 'undefined') {
    const manualCode = prompt(isEn
      ? 'Enter or scan barcode manually:'
      : 'کد بارکد را وارد یا تایپ کنید:');
    if (manualCode && manualCode.trim() !== '') {
      setScannedBarcodeValue(targetInputId, manualCode.trim());
    }
    return;
  }

  modalEl.style.display = 'flex';
  modalEl.classList.add('active');
  readerEl.innerHTML = '';

  if (html5QrCodeInstance) {
    try {
      html5QrCodeInstance.stop().catch(() => {});
    } catch (e) {}
    html5QrCodeInstance = null;
  }

  html5QrCodeInstance = new Html5Qrcode('interactive-reader');
  const config = {
    fps: 10,
    qrbox: { width: 250, height: 140 },
    rememberLastUsedCamera: true
  };

  html5QrCodeInstance.start(
    { facingMode: 'environment' },
    config,
    function(decodedText) {
      if (decodedText) {
        setScannedBarcodeValue(activeBarcodeTargetId, decodedText.trim());
        closeBarcodeScannerModal();
      }
    },
    function() {}
  ).catch(function(err) {
    console.warn('Camera start error:', err);
    closeBarcodeScannerModal();
    const manualCode = prompt(isEn
      ? 'Camera unavailable. Enter barcode manually:'
      : 'دسترسی به دوربین در دسترس نیست. بارکد را دستی وارد کنید:');
    if (manualCode && manualCode.trim() !== '') {
      setScannedBarcodeValue(targetInputId, manualCode.trim());
    }
  });
}

function setScannedBarcodeValue(inputId, codeVal) {
  const el = document.getElementById(inputId);
  if (!el) return;
  el.value = codeVal;
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

function closeBarcodeScannerModal() {
  const modalEl = document.getElementById('modal-barcode-scanner');
  if (html5QrCodeInstance) {
    html5QrCodeInstance.stop()
      .then(() => {
        try { html5QrCodeInstance.clear(); } catch (e) {}
        html5QrCodeInstance = null;
      })
      .catch(() => {
        html5QrCodeInstance = null;
      });
  }
  if (modalEl) {
    modalEl.classList.remove('active');
    modalEl.style.display = 'none';
  }
}

// --- ۴. ورود دسته‌جمعی کالاها از اکسل در فرم کالا جدید ---
function importProductsFromExcel() {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');

  const fileInput = document.createElement('input');
  fileInput.type = 'file';
  fileInput.accept = '.xlsx, .xls, .csv';
  fileInput.style.display = 'none';
  document.body.appendChild(fileInput);

  fileInput.onchange = function(e) {
    const file = e.target.files[0];
    if (!file) {
      document.body.removeChild(fileInput);
      return;
    }

    const reader = new FileReader();
    reader.onload = function(event) {
      try {
        const data = new Uint8Array(event.target.result);
        if (typeof XLSX === 'undefined') {
          alert(isEn
            ? 'Excel library is not loaded.'
            : 'کتابخانه اکسل بارگذاری نشده است.');
          document.body.removeChild(fileInput);
          return;
        }

        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(firstSheet, { defval: '' });

        if (!rows || rows.length === 0) {
          alert(isEn ? 'Excel file is empty.' : 'فایل اکسل خالی است.');
          document.body.removeChild(fileInput);
          return;
        }

        let addedCount = 0;
        if (!Array.isArray(db.products)) db.products = [];

        rows.forEach(function(row, idx) {
          const keys = Object.keys(row);
          const name = String(row['نام کالا'] || row['نام_کالا'] || row['name'] || row['Product'] || row[keys[0]] || '').trim();
          if (!name) return;

          const category = String(row['دسته‌بندی'] || row['دسته'] || row['category'] || '').trim();
          const factoryBarcode = String(row['بارکد'] || row['بارکد شرکتی'] || row['factoryBarcode'] || row['barcode'] || '').trim();
          const qtyRaw = Number(row['موجودی انبار'] || row['موجودی'] || row['تعداد'] || row['qty'] || row['stock'] || row[keys[1]] || 0);
          const buyRaw = Number(row['قیمت خرید'] || row['خرید'] || row['buyPrice'] || row[keys[2]] || 0);
          const sellRaw = Number(row['قیمت فروش'] || row['فروش'] || row['price'] || row['sellPrice'] || row[keys[3]] || 0);

          const qty = isNaN(qtyRaw) ? 0 : qtyRaw;
          const buyPrice = isNaN(buyRaw) ? 0 : buyRaw;
          const price = !isNaN(sellRaw) && sellRaw > 0 ? sellRaw : Math.round(buyPrice * 1.3);

          if (category) {
            if (!Array.isArray(db.customProductCategories)) db.customProductCategories = [];
            const defCats = typeof DEFAULT_PRODUCT_CATEGORIES !== 'undefined' ? DEFAULT_PRODUCT_CATEGORIES : [];
            if (!db.customProductCategories.includes(category) && !defCats.includes(category)) {
              db.customProductCategories.push(category);
            }
          }

          const serialIdx = Math.min(999, (db.products.length + idx + 1));
          const sysCode = typeof generate15DigitCode === 'function'
            ? generate15DigitCode(serialIdx, currentLang)
            : String(Date.now() + idx);

          db.products.push({
            id: Date.now() + idx + Math.random(),
            name: name,
            category: category,
            barcode: sysCode,
            factoryBarcode: factoryBarcode,
            qty: qty,
            buyPrice: buyPrice,
            price: price
          });
          addedCount++;
        });

        if (addedCount > 0) {
          if (typeof saveDb === 'function') saveDb();
          if (typeof renderProducts === 'function') renderProducts();
          if (typeof renderStock === 'function') renderStock();
          alert(isEn
            ? `Imported ${addedCount} products successfully.`
            : `${addedCount} قلم کالا با موفقیت از اکسل وارد شد.`);
        } else {
          alert(isEn ? 'No valid products found.' : 'هیچ کالای معتبری در فایل یافت نشد.');
        }
      } catch (err) {
        console.error('Excel import error:', err);
        alert(isEn ? 'Failed to read Excel file.' : 'خطا در خواندن فایل اکسل.');
      } finally {
        document.body.removeChild(fileInput);
      }
    };
    reader.readAsArrayBuffer(file);
  };

  fileInput.click();
}

// --- ۵. همگام‌سازی متن‌های اختصاصی با تغییر زبان ---
function syncSmartInputI18n(lang) {
  const isEn = (lang === 'en');

  const placeholdersMap = {
    'prod-name': isEn ? 'Product name *' : 'نام کالا *',
    'prod-factory-barcode': isEn ? 'Factory barcode or scan...' : 'بارکد یا اسکن...',
    'prod-category': isEn ? 'Category or pick below...' : 'دسته یا انتخاب از لیست',
    'pur-input-name': isEn ? 'Product name *' : 'نام کالا *',
    'pur-input-factory-barcode': isEn ? 'Factory barcode...' : 'بارکد کارخانه‌ای...',
    'pur-input-category': isEn ? 'Category or type new...' : 'دسته یا تایپ جدید...',
    'pur-input-qty': isEn ? 'Qty' : 'تعداد',
    'pur-input-price': isEn ? 'Unit price' : 'قیمت واحد',
    'sale-barcode-scanner-input': isEn ? 'Scan barcode or search...' : 'بارکد یا نام کالا...',
    'exp-new-title': isEn ? 'Expense title / note...' : 'شرح / عنوان هزینه...',
    'exp-new-cat': isEn ? 'Category or type new...' : 'دسته یا تایپ جدید...',
    'exp-new-amount': isEn ? 'Expense amount (Toman)...' : 'مبلغ هزینه (تومان)...'
  };

  Object.keys(placeholdersMap).forEach(function(id) {
    const el = document.getElementById(id);
    if (el) {
      el.setAttribute('placeholder', placeholdersMap[id]);
    }
  });

  if (typeof updateSaleSelectedStockBadge === 'function') {
    updateSaleSelectedStockBadge();
  }
  if (typeof shortenLongPlaceholders === 'function') {
    shortenLongPlaceholders();
  }
  if (typeof updateSmsExpenseInlineGuideLang === 'function') {
    updateSmsExpenseInlineGuideLang();
  }
}

// --- دکمه علامت راهنما کنار دکمه «الصاق پیامک» و نمایش/مخفی‌سازی تاشو ---
function toggleSmsExpenseInlineGuide() {
  const guideEl = document.getElementById('sms-expense-inline-guide');
  const btnEl = document.getElementById('sms-expense-help-toggle-btn');
  if (!guideEl) return;

  const isHidden = guideEl.style.display === 'none' || window.getComputedStyle(guideEl).display === 'none';
  guideEl.style.display = isHidden ? 'block' : 'none';

  if (btnEl) {
    btnEl.setAttribute('aria-expanded', isHidden ? 'true' : 'false');
    btnEl.style.background = isHidden ? 'var(--primary)' : '#fff';
    btnEl.style.color = isHidden ? '#fff' : 'var(--primary)';
    btnEl.style.borderColor = 'var(--primary)';
  }
}

function findPasteSmsButtonInExpenseModal(modal) {
  if (!modal) return null;
  const candidates = Array.from(modal.querySelectorAll('button, [role="button"], a'));
  return candidates.find(function(el) {
    if (el.id === 'sms-expense-help-toggle-btn') return false;
    const onclickAttr = String(el.getAttribute('onclick') || '');
    const txt = String(el.textContent || '');
    return onclickAttr.includes('pasteSmsExpenseText') ||
           txt.includes('الصاق پیامک') ||
           /paste\s*sms/i.test(txt);
  }) || null;
}

function injectSmsExpenseInlineGuide() {
  const modal = document.getElementById('modal-expense-manager');
  const titleInp = document.getElementById('exp-new-title');
  if (!modal || !titleInp) return;

  const pasteBtn = findPasteSmsButtonInExpenseModal(modal);

  let btnEl = document.getElementById('sms-expense-help-toggle-btn');
  if (!btnEl) {
    btnEl = document.createElement('button');
    btnEl.type = 'button';
    btnEl.id = 'sms-expense-help-toggle-btn';
    btnEl.setAttribute('aria-expanded', 'false');
    btnEl.style.cssText = [
      'display:inline-flex',
      'align-items:center',
      'justify-content:center',
      'min-width:34px',
      'height:34px',
      'padding:0 8px',
      'border-radius:10px',
      'border:1.5px solid var(--primary)',
      'background:#fff',
      'color:var(--primary)',
      'font-size:0.92rem',
      'font-weight:bold',
      'cursor:pointer',
      'flex-shrink:0',
      'line-height:1'
    ].join(';');
    btnEl.innerHTML = '<i class="fas fa-question-circle"></i>';
    btnEl.addEventListener('click', function(ev) {
      ev.preventDefault();
      ev.stopPropagation();
      toggleSmsExpenseInlineGuide();
    });
  }

  if (pasteBtn && pasteBtn.parentNode) {
    const parent = pasteBtn.parentNode;
    const parentStyle = window.getComputedStyle(parent);
    if (parentStyle.display !== 'flex') {
      parent.style.display = 'flex';
      parent.style.alignItems = 'center';
      parent.style.gap = '6px';
    } else if (!parent.style.gap) {
      parent.style.gap = '6px';
    }
    pasteBtn.style.flex = '1 1 auto';
    pasteBtn.style.minWidth = '0';
    if (pasteBtn.nextElementSibling !== btnEl) {
      pasteBtn.insertAdjacentElement('afterend', btnEl);
    }
  }

  let guideEl = document.getElementById('sms-expense-inline-guide');
  if (!guideEl) {
    guideEl = document.createElement('div');
    guideEl.id = 'sms-expense-inline-guide';
    guideEl.style.cssText = 'display:none; font-size:0.74rem; color:var(--text-secondary); background:#fff; border:1px dashed #cbd5e1; border-radius:10px; padding:8px 10px; margin:6px 0 10px 0; line-height:1.65;';

    const anchorRow = (pasteBtn && pasteBtn.closest('.form-group')) || (pasteBtn && pasteBtn.parentNode);
    if (anchorRow && anchorRow.parentNode) {
      anchorRow.parentNode.insertBefore(guideEl, anchorRow.nextSibling);
    } else {
      const targetParent = titleInp.closest('.form-group') || titleInp.parentNode;
      if (targetParent && targetParent.parentNode) {
        targetParent.parentNode.insertBefore(guideEl, targetParent);
      } else {
        titleInp.parentNode.insertBefore(guideEl, titleInp);
      }
    }
  }

  updateSmsExpenseInlineGuideLang();
}

function updateSmsExpenseInlineGuideLang() {
  const guideEl = document.getElementById('sms-expense-inline-guide');
  const btnEl = document.getElementById('sms-expense-help-toggle-btn');
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');

  if (btnEl) {
    btnEl.title = isEn ? 'Bill SMS Paste Help' : 'راهنمای الصاق پیامک';
    btnEl.setAttribute('aria-label', isEn ? 'Bill SMS Paste Help' : 'راهنمای الصاق پیامک');
  }

  if (!guideEl) return;

  if (isEn) {
    guideEl.innerHTML =
      '<b>Paste SMS Guide:</b> ' +
      '1) <b>Copy</b> the SMS in your messages app (long-press → Copy). ' +
      '2) Come back and tap \"Paste SMS\" (nothing opens, and the clipboard is never read automatically). ' +
      '3) <b>Paste</b> the text into the box (long-press the box → Paste); the detected title, category and amount (in <b>Toman</b>) appear instantly. ' +
      '4) Tap <b>Apply to form</b>, review, then save. ' +
      '<i>Supported: utility bills, top-up &amp; internet, bank SMS (purchase, withdrawal, card-to-card, transfer, bill payment), tolls, fines and installments. Deposits are not expenses and are ignored.</i>';
  } else {
    guideEl.innerHTML =
      '<b>راهنمای الصاق پیامک:</b> ' +
      '۱) پیامک را در برنامه پیامک‌ها <b>کپی</b> کنید (نگه‌داشتن انگشت روی پیامک ← Copy). ' +
      '۲) به برنامه برگردید و «الصاق پیامک» را بزنید (هیچ برنامه‌ی دیگری باز نمی‌شود و کلیپ‌بورد خودکار خوانده نمی‌شود). ' +
      '۳) متن را در کادر بازشده <b>بچسبانید</b> (نگه‌داشتن انگشت روی کادر ← Paste)؛ عنوان، دسته‌بندی و مبلغ (به <b>تومان</b>) همان لحظه تشخیص داده می‌شود. ' +
      '۴) «اعمال در فرم» را بزنید، بررسی کنید و ثبت کنید. ' +
      '<i>پشتیبانی: قبوض، شارژ و اینترنت، پیامک بانکی (خرید، برداشت، کارت‌به‌کارت، انتقال، پرداخت قبض)، عوارض، جریمه و قسط. پیامک «واریز» هزینه نیست و نادیده گرفته می‌شود.</i>';
  }
}

(function() {
  const origOpenModalGuide = window.openModal;
  if (typeof origOpenModalGuide === 'function' && !origOpenModalGuide._wrappedForSmsGuide) {
    const wrapped = function(modalId) {
      origOpenModalGuide.apply(this, arguments);
      if (modalId === 'modal-expense-manager') {
        setTimeout(injectSmsExpenseInlineGuide, 30);
      }
    };
    wrapped._wrappedForSmsGuide = true;
    window.openModal = wrapped;
  }

  document.addEventListener('click', function(e) {
    if (e.target.closest('[onclick*="modal-expense-manager"]')) {
      setTimeout(injectSmsExpenseInlineGuide, 50);
    }
  });

  setTimeout(injectSmsExpenseInlineGuide, 200);
})();
