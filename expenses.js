// ==========================================
// expenses.js - مدیریت هزینه‌ها (تاریخ شمسی، بدون همپوشانی بچ، متن‌های قابل تنظیم، و دکمه نیمه‌شفاف هدر در بالا چپ)
// ==========================================

const DEFAULT_EXPENSE_CATEGORIES_FA = ['اجاره', 'حقوق و دستمزد', 'حمل و نقل', 'قبوض و اینترنت', 'متفرقه'];
const DEFAULT_EXPENSE_CATEGORIES_EN = ['Rent', 'Salaries', 'Transport', 'Utilities', 'Misc'];
const HEADER_COLLAPSE_STORAGE_KEY = 'frooshyar_header_collapsed_v1';

// متن‌های پیش‌فرض قابل شخصی‌سازی توسط کاربر (در صورت خالی بودن توسط کاربر، از همین‌ها یا ترجمه استفاده می‌شود)
const EXPENSE_CUSTOMIZABLE_DEFAULTS_FA = {
  add_new_expense: 'ثبت هزینه جدید',
  ph_exp_title: 'عنوان هزینه...',
  ph_exp_cat: 'دسته‌بندی هزینه...',
  ph_exp_amount: 'مبلغ هزینه...',
  save_expense: 'ثبت هزینه',
  search_expense_ph: 'جستجو در هزینه‌ها...',
  default_category: 'متفرقه'
};

const EXPENSE_CUSTOMIZABLE_DEFAULTS_EN = {
  add_new_expense: 'Add New Expense',
  ph_exp_title: 'Expense title...',
  ph_exp_cat: 'Expense category...',
  ph_exp_amount: 'Expense amount...',
  save_expense: 'Save Expense',
  search_expense_ph: 'Search expenses...',
  default_category: 'Misc'
};

function _getExpenseCategoryInput() {
  return document.getElementById('exp-new-cat') ||
         document.getElementById('expense-category') ||
         document.getElementById('exp-category');
}

function _expIsEn() {
  return (typeof currentLang !== 'undefined' && currentLang === 'en');
}

function _expFmt(n) {
  var num = Number(n || 0);
  if (isNaN(num)) num = 0;
  if (typeof fmt === 'function') return fmt(num);
  return num.toLocaleString('en-US');
}

function _expDigits(str) {
  var s = String(str || '');
  if (_expIsEn()) return s;
  if (typeof toPersianDigits === 'function') return toPersianDigits(s);
  return s.replace(/\d/g, function(d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; });
}

function _ensureExpenseCustomTexts() {
  if (typeof db === 'undefined' || !db) return {};
  if (!db.settings) db.settings = {};
  if (!db.settings.expenseCustomTexts || typeof db.settings.expenseCustomTexts !== 'object') {
    db.settings.expenseCustomTexts = {};
  }
  return db.settings.expenseCustomTexts;
}

// دریافت متن با اولویت متن دلخواه کاربر -> دیکشنری زبان -> متن پیش‌فرض
function getExpenseText(key) {
  var isEn = _expIsEn();
  var customMap = _ensureExpenseCustomTexts();
  var customVal = customMap[key];
  if (typeof customVal === 'string' && customVal.trim() !== '') {
    return customVal;
  }
  if (typeof translations !== 'undefined' && translations && translations[currentLang] && translations[currentLang][key]) {
    return translations[currentLang][key];
  }
  var defs = isEn ? EXPENSE_CUSTOMIZABLE_DEFAULTS_EN : EXPENSE_CUSTOMIZABLE_DEFAULTS_FA;
  return defs[key] || '';
}

// ذخیره متن دلخواه کاربر
function setExpenseCustomText(key, val) {
  var customMap = _ensureExpenseCustomTexts();
  var clean = (val === null || val === undefined) ? '' : String(val);
  if (clean.trim() === '') {
    delete customMap[key];
  } else {
    customMap[key] = clean;
  }
  if (typeof saveDb === 'function') {
    saveDb();
  }
  applyExpenseCustomTextsToDom();
  renderExpenseCategoryChips();
  renderExpensesList();
}

function applyExpenseCustomTextsToDom() {
  var modal = document.getElementById('modal-expense-manager');
  if (!modal) return;

  var titleInp = document.getElementById('exp-new-title');
  var catInp = _getExpenseCategoryInput();
  var amtInp = document.getElementById('exp-new-amount');
  var searchInp = document.getElementById('search-expense');

  if (titleInp) titleInp.setAttribute('placeholder', getExpenseText('ph_exp_title'));
  if (catInp) catInp.setAttribute('placeholder', getExpenseText('ph_exp_cat'));
  if (amtInp) amtInp.setAttribute('placeholder', getExpenseText('ph_exp_amount'));
  if (searchInp) searchInp.setAttribute('placeholder', getExpenseText('search_expense_ph'));

  var addHeading = modal.querySelector('[data-i18n="add_new_expense"]');
  if (addHeading) addHeading.textContent = getExpenseText('add_new_expense');

  var saveBtnSpan = modal.querySelector('button[onclick*="saveNewExpenseFromManager"] [data-i18n="save_expense"]');
  if (saveBtnSpan) saveBtnSpan.textContent = getExpenseText('save_expense');
}

function openExpenseTextCustomizer() {
  var isEn = _expIsEn();
  var keys = [
    { key: 'add_new_expense', lbl: isEn ? 'Form Title' : 'عنوان کادر ثبت هزینه' },
    { key: 'ph_exp_title', lbl: isEn ? 'Title Placeholder' : 'راهنمای عنوان هزینه' },
    { key: 'ph_exp_cat', lbl: isEn ? 'Category Placeholder' : 'راهنمای دسته‌بندی' },
    { key: 'ph_exp_amount', lbl: isEn ? 'Amount Placeholder' : 'راهنمای مبلغ هزینه' },
    { key: 'save_expense', lbl: isEn ? 'Save Button Text' : 'متن دکمه ثبت' },
    { key: 'search_expense_ph', lbl: isEn ? 'Search Placeholder' : 'راهنمای جستجو' },
    { key: 'default_category', lbl: isEn ? 'Default Category Label' : 'برچسب دسته‌بندی پیش‌فرض' }
  ];

  var existingPanel = document.getElementById('expense-text-customizer-panel');
  if (existingPanel) {
    existingPanel.remove();
    return;
  }

  var formCard = document.querySelector('#modal-expense-manager .card');
  if (!formCard) return;

  var panel = document.createElement('div');
  panel.id = 'expense-text-customizer-panel';
  panel.style.cssText = 'margin:10px 0; padding:10px; background:#fff8e1; border:1px solid #ffe082; border-radius:10px;';

  var html = '<div style="font-size:0.8rem; font-weight:bold; color:#8d6e63; margin-bottom:8px;">' +
    (isEn ? 'Customize Expense Texts (leave empty for default):' : 'شخصی‌سازی متن‌های هزینه (خالی بگذارید تا پیش‌فرض بماند):') +
  '</div>';

  keys.forEach(function(item) {
    var safeId = 'exp-txt-edit-' + item.key;
    var curVal = getExpenseText(item.key);
    html += '<div class="form-group" style="margin-bottom:6px;">' +
      '<label class="form-label" style="font-size:0.74rem; margin-bottom:2px;">' + item.lbl + '</label>' +
      '<input type="text" id="' + safeId + '" class="form-input" data-exp-text-key="' + item.key + '" value="' + String(curVal).replace(/"/g, '&quot;') + '" style="padding:6px 8px; font-size:0.8rem;">' +
    '</div>';
  });

  html += '<div style="display:flex; gap:6px; margin-top:8px;">' +
    '<button type="button" class="btn btn-primary btn-sm" id="btn-apply-exp-custom-texts" style="flex:1;">' +
      (isEn ? 'Apply Texts' : 'اعمال متن‌ها') +
    '</button>' +
    '<button type="button" class="btn btn-outline btn-sm" id="btn-reset-exp-custom-texts">' +
      (isEn ? 'Reset Default' : 'بازگشت به پیش‌فرض') +
    '</button>' +
  '</div>';

  panel.innerHTML = html;
  formCard.parentNode.insertBefore(panel, formCard);

  document.getElementById('btn-apply-exp-custom-texts').onclick = function() {
    panel.querySelectorAll('input[data-exp-text-key]').forEach(function(inp) {
      setExpenseCustomText(inp.getAttribute('data-exp-text-key'), inp.value);
    });
    panel.remove();
  };

  document.getElementById('btn-reset-exp-custom-texts').onclick = function() {
    var customMap = _ensureExpenseCustomTexts();
    keys.forEach(function(k) { delete customMap[k.key]; });
    if (typeof saveDb === 'function') saveDb();
    applyExpenseCustomTextsToDom();
    renderExpenseCategoryChips();
    renderExpensesList();
    panel.remove();
  };
}

function _injectExpenseCustomizeButton() {
  var modal = document.getElementById('modal-expense-manager');
  if (!modal || document.getElementById('btn-open-exp-text-customizer')) return;
  var headerTitle = modal.querySelector('.card-title');
  if (!headerTitle) return;

  var isEn = _expIsEn();
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-open-exp-text-customizer';
  btn.className = 'btn btn-outline btn-sm';
  btn.style.cssText = 'padding:4px 8px; font-size:0.72rem; margin-inline-start:auto; margin-inline-end:8px;';
  btn.innerHTML = '<i class="fas fa-pen"></i> ' + (isEn ? 'Edit Texts' : 'ویرایش متن‌ها');
  btn.onclick = openExpenseTextCustomizer;

  var closeIcon = headerTitle.querySelector('.fa-times');
  if (closeIcon) {
    headerTitle.insertBefore(btn, closeIcon);
  } else {
    headerTitle.appendChild(btn);
  }
}

// ==========================================
// اصلاح تاریخ: استفاده از jy, jm, jd و تبدیل میلادی به شمسی در حالت فارسی
// ==========================================
function _expFormatDateForDisplay(rawDate) {
  if (!rawDate) return '';
  var s = String(rawDate).trim();
  var latin = s.replace(/[۰-۹]/g, function(d) {
    return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  });

  if (_expIsEn()) {
    return latin;
  }

  var parts = latin.split(/[\/\-]/).map(function(n) { return parseInt(n, 10); });
  if (parts.length === 3 && !parts.some(isNaN)) {
    var y = parts[0], m = parts[1], d = parts[2];
    if (y >= 1900 && y <= 2100 && typeof gregorianToJalaali === 'function') {
      var j = gregorianToJalaali(y, m, d);
      return _expDigits(j.jy + '/' + String(j.jm).padStart(2, '0') + '/' + String(j.jd).padStart(2, '0'));
    }
  }
  return _expDigits(s);
}

function _expTodayStr() {
  if (!_expIsEn() && typeof getTodayJalaali === 'function') {
    var j = getTodayJalaali();
    if (j && j.jy) {
      return j.jy + '/' + String(j.jm).padStart(2, '0') + '/' + String(j.jd).padStart(2, '0');
    }
  }
  var now = new Date();
  return now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
}

function _expAfterSave() {
  try {
    if (typeof saveDb === 'function') {
      saveDb();
    } else if (typeof db !== 'undefined' && typeof STORAGE_KEY !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    }
  } catch (e) {}

  try { if (typeof renderDashboard === 'function') renderDashboard(); } catch (e) {}
  try { if (typeof renderReports === 'function') renderReports(); } catch (e) {}
  renderExpensesList();
}

// ==========================================
// قابلیت پنهان و آشکار شدن نرم هدر (دکمه نیمه‌شفاف ثابت در بالا گوشه چپ)
// ==========================================
function _ensureHeaderToggleStyles() {
  if (document.getElementById('frooshyar-smooth-header-style')) return;
  var style = document.createElement('style');
  style.id = 'frooshyar-smooth-header-style';
  style.textContent = [
    '.header {',
    '  overflow: hidden;',
    '  max-height: 220px;',
    '  opacity: 1;',
    '  transform: translateY(0);',
    '  transition: max-height 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease, transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), padding 0.36s ease, margin 0.36s ease, border-width 0.36s ease;',
    '}',
    '.header.is-header-collapsed {',
    '  max-height: 0 !important;',
    '  opacity: 0 !important;',
    '  transform: translateY(-10px) !important;',
    '  padding-top: 0 !important;',
    '  padding-bottom: 0 !important;',
    '  margin-top: 0 !important;',
    '  margin-bottom: 0 !important;',
    '  border-width: 0 !important;',
    '  pointer-events: none;',
    '}',
    '#btn-toggle-header-smooth {',
    '  position: fixed;',
    '  top: 10px;',
    '  left: max(10px, calc(50vw - 290px));',
    '  z-index: 1050;',
    '  width: 34px;',
    '  height: 34px;',
    '  padding: 0;',
    '  border-radius: 50%;',
    '  border: 1px solid rgba(255, 255, 255, 0.45);',
    '  background: rgba(255, 255, 255, 0.22);',
    '  backdrop-filter: blur(6px);',
    '  -webkit-backdrop-filter: blur(6px);',
    '  color: #ffffff;',
    '  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.14);',
    '  display: inline-flex;',
    '  align-items: center;',
    '  justify-content: center;',
    '  font-size: 0.9rem;',
    '  transition: background 0.25s ease, color 0.25s ease, border-color 0.25s ease, transform 0.15s ease;',
    '}',
    '#btn-toggle-header-smooth:active {',
    '  transform: scale(0.92);',
    '}',
    '#btn-toggle-header-smooth.is-collapsed {',
    '  background: rgba(255, 255, 255, 0.72);',
    '  color: var(--primary, #d81b60);',
    '  border-color: rgba(216, 27, 96, 0.35);',
    '}',
    '@media print {',
    '  #btn-toggle-header-smooth { display: none !important; }',
    '}'
  ].join('\n');
  (document.head || document.documentElement).appendChild(style);
}

function _getSavedHeaderCollapsedState() {
  try {
    return localStorage.getItem(HEADER_COLLAPSE_STORAGE_KEY) === '1';
  } catch (e) {
    return false;
  }
}

function _saveHeaderCollapsedState(isCollapsed) {
  try {
    localStorage.setItem(HEADER_COLLAPSE_STORAGE_KEY, isCollapsed ? '1' : '0');
  } catch (e) {}
}

function _updateHeaderToggleButton(isCollapsed) {
  var btn = document.getElementById('btn-toggle-header-smooth');
  if (!btn) return;
  const isEn = _expIsEn();
  var label = isCollapsed
    ? (isEn ? 'Show Header' : 'نمایش هدر')
    : (isEn ? 'Hide Header' : 'مخفی کردن هدر');
  var iconClass = isCollapsed ? 'fa-chevron-down' : 'fa-chevron-up';

  btn.classList.toggle('is-collapsed', !!isCollapsed);
  btn.setAttribute('title', label);
  btn.setAttribute('aria-label', label);
  btn.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
  btn.innerHTML = '<i class="fas ' + iconClass + '"></i>';
}

function setHeaderCollapsedSmooth(isCollapsed, persist) {
  _ensureHeaderToggleStyles();
  var headerEl = document.querySelector('.app-container .header') || document.querySelector('.header');
  if (!headerEl) return;

  if (isCollapsed) {
    headerEl.classList.add('is-header-collapsed');
  } else {
    headerEl.classList.remove('is-header-collapsed');
  }

  _updateHeaderToggleButton(!!isCollapsed);
  if (persist !== false) {
    _saveHeaderCollapsedState(!!isCollapsed);
  }
}

function toggleHeaderSmooth() {
  var headerEl = document.querySelector('.app-container .header') || document.querySelector('.header');
  if (!headerEl) return;
  var nextCollapsed = !headerEl.classList.contains('is-header-collapsed');
  setHeaderCollapsedSmooth(nextCollapsed, true);
}

function _injectHeaderToggleButton() {
  var container = document.querySelector('.app-container') || document.body;
  if (!container || document.getElementById('btn-toggle-header-smooth')) return;

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'btn-toggle-header-smooth';
  btn.onclick = toggleHeaderSmooth;
  container.appendChild(btn);

  setHeaderCollapsedSmooth(_getSavedHeaderCollapsedState(), false);
}

// ==========================================
// مدیریت چیپس‌های دسته‌بندی هزینه
// ==========================================
function getDefaultExpenseCategories() {
  return _expIsEn() ? DEFAULT_EXPENSE_CATEGORIES_EN : DEFAULT_EXPENSE_CATEGORIES_FA;
}

function getAllExpenseCategories() {
  if (typeof db === 'undefined' || !db) return getDefaultExpenseCategories();
  if (!Array.isArray(db.customExpenseCategories)) db.customExpenseCategories = [];
  if (!Array.isArray(db.deletedExpenseCategories)) db.deletedExpenseCategories = [];

  var expCats = Array.isArray(db.expenses)
    ? db.expenses.map(function(e) { return e && e.category; }).filter(Boolean)
    : [];
  var defaults = getDefaultExpenseCategories();

  return [...new Set([...defaults, ...expCats, ...db.customExpenseCategories])]
    .filter(function(cat) { return cat && !db.deletedExpenseCategories.includes(cat); });
}

function selectExpenseCategoryChip(catName) {
  var cleanName = String(catName || '').trim();
  var inp = _getExpenseCategoryInput();
  if (inp) {
    inp.value = cleanName;
    try {
      inp.focus();
      inp.dispatchEvent(new Event('input', { bubbles: true }));
      inp.dispatchEvent(new Event('change', { bubbles: true }));
    } catch (e) {}
  }

  var container = document.getElementById('expense-category-chips');
  if (container) {
    container.querySelectorAll('.category-chip').forEach(function(chip) {
      var chipCat = chip.getAttribute('data-cat') || '';
      chip.classList.toggle('active', chipCat === cleanName);
    });
  }
}

function addNewExpenseCategoryFromChip() {
  const isEn = _expIsEn();
  var inp = _getExpenseCategoryInput();
  var typedVal = inp ? inp.value.trim() : '';

  var newCat = typedVal || prompt(isEn ? 'Enter new expense category name:' : 'نام دسته‌بندی هزینه جدید را وارد کنید:');
  if (!newCat || !String(newCat).trim()) return;
  newCat = String(newCat).trim();

  if (typeof db !== 'undefined' && db) {
    if (!Array.isArray(db.customExpenseCategories)) db.customExpenseCategories = [];
    if (!Array.isArray(db.deletedExpenseCategories)) db.deletedExpenseCategories = [];

    if (!db.customExpenseCategories.includes(newCat)) {
      db.customExpenseCategories.push(newCat);
    }
    db.deletedExpenseCategories = db.deletedExpenseCategories.filter(function(c) { return c !== newCat; });

    if (typeof saveDb === 'function') saveDb();
  }

  renderExpenseCategoryChips();
  selectExpenseCategoryChip(newCat);
}

function deleteExpenseCategoryChip(catName) {
  const isEn = _expIsEn();
  var msg = isEn
    ? 'Delete expense category "' + catName + '"?'
    : 'آیا دسته‌بندی هزینه «' + catName + '» حذف شود؟';
  if (!confirm(msg)) return;

  if (typeof db !== 'undefined' && db) {
    if (Array.isArray(db.expenses)) {
      db.expenses.forEach(function(e) {
        if (e && e.category === catName) e.category = '';
      });
    }
    if (Array.isArray(db.customExpenseCategories)) {
      db.customExpenseCategories = db.customExpenseCategories.filter(function(c) { return c !== catName; });
    }
    if (!Array.isArray(db.deletedExpenseCategories)) db.deletedExpenseCategories = [];
    if (!db.deletedExpenseCategories.includes(catName)) {
      db.deletedExpenseCategories.push(catName);
    }

    var inp = _getExpenseCategoryInput();
    if (inp && inp.value.trim() === catName) inp.value = '';

    if (typeof saveDb === 'function') saveDb();
  }

  renderExpenseCategoryChips();
}

function renderExpenseCategoryChips() {
  var container = document.getElementById('expense-category-chips');
  if (!container) return;

  const isEn = _expIsEn();
  var cats = getAllExpenseCategories();
  var inp = _getExpenseCategoryInput();
  var currentVal = inp ? inp.value.trim() : '';
  var delTitle = isEn ? 'Delete category' : 'حذف این دسته';
  var addLabel = isEn ? 'Add' : 'افزودن';

  var html = '';
  cats.forEach(function(c) {
    var strCat = String(c);
    var safeAttr = strCat.replace(/"/g, '&quot;');
    var safeJsArg = JSON.stringify(strCat).replace(/"/g, '&quot;');
    var isActive = (currentVal && currentVal === strCat);

    html += '<span class="category-chip' + (isActive ? ' active' : '') + '" data-cat="' + safeAttr + '" onclick=\'selectExpenseCategoryChip(' + safeJsArg + ')\'>' +
      '<i class="fas fa-tag"></i> ' + strCat +
      '<i class="fas fa-times delete-chip" title="' + delTitle + '" onclick=\'event.stopPropagation(); deleteExpenseCategoryChip(' + safeJsArg + ')\'></i>' +
    '</span>';
  });

  html += '<span class="category-chip add-category-chip" onclick="addNewExpenseCategoryFromChip()" style="border-style:dashed;">' +
    '<i class="fas fa-plus"></i> ' + addLabel +
  '</span>';

  container.innerHTML = html;
}

// ==========================================
// ثبت، حذف و نمایش لیست هزینه‌ها (بدون همپوشانی عنوان و بچ)
// ==========================================
function saveNewExpenseFromManager() {
  const isEn = _expIsEn();
  var titleEl = document.getElementById('exp-new-title');
  var catEl = _getExpenseCategoryInput();
  var amountEl = document.getElementById('exp-new-amount');

  var title = titleEl ? titleEl.value.trim() : '';
  var category = catEl ? catEl.value.trim() : '';
  var rawAmount = amountEl ? String(amountEl.value).replace(/[۰-۹]/g, function(d) {
    return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
  }).replace(/,/g, '').trim() : '';
  var amount = Number(rawAmount);

  if (!title) {
    return alert(isEn ? 'Please enter expense title.' : 'لطفاً عنوان هزینه را وارد کنید.');
  }
  if (!rawAmount || isNaN(amount) || amount <= 0) {
    return alert(isEn ? 'Please enter a valid amount.' : 'لطفاً مبلغ معتبر هزینه را وارد کنید.');
  }

  if (typeof db === 'undefined' || !db) {
    window.db = { expenses: [] };
  }
  if (!Array.isArray(db.expenses)) {
    db.expenses = [];
  }

  if (category) {
    var defaults = getDefaultExpenseCategories();
    if (!Array.isArray(db.customExpenseCategories)) db.customExpenseCategories = [];
    if (!Array.isArray(db.deletedExpenseCategories)) db.deletedExpenseCategories = [];
    if (!defaults.includes(category) && !db.customExpenseCategories.includes(category)) {
      db.customExpenseCategories.push(category);
    }
    db.deletedExpenseCategories = db.deletedExpenseCategories.filter(function(c) { return c !== category; });
  }

  var expObj = {
    id: Date.now(),
    title: title,
    category: category,
    amount: amount,
    date: _expTodayStr()
  };

  db.expenses.unshift(expObj);

  if (titleEl) titleEl.value = '';
  if (catEl) catEl.value = '';
  if (amountEl) amountEl.value = '';

  renderExpenseCategoryChips();
  _expAfterSave();
}

function deleteExpenseItem(id) {
  if (typeof db === 'undefined' || !db || !Array.isArray(db.expenses)) return;
  const isEn = _expIsEn();
  if (!confirm(isEn ? 'Delete this expense?' : 'آیا این هزینه حذف شود؟')) return;

  db.expenses = db.expenses.filter(function(item) {
    return String(item && item.id) !== String(id);
  });

  _expAfterSave();
}

function renderExpensesList() {
  _injectExpenseCustomizeButton();
  applyExpenseCustomTextsToDom();

  var listEl = document.getElementById('expenses-list');
  if (!listEl) return;

  const isEn = _expIsEn();
  var searchInp = document.getElementById('search-expense');
  var qRaw = searchInp ? searchInp.value.trim().toLowerCase() : '';
  var q = (typeof normalizeText === 'function') ? normalizeText(qRaw) : qRaw;

  var list = (typeof db !== 'undefined' && db && Array.isArray(db.expenses)) ? db.expenses : [];
  var unitStr = (typeof translations !== 'undefined' && translations[currentLang] && translations[currentLang]['unit_currency'])
    ? translations[currentLang]['unit_currency']
    : (isEn ? 'Toman' : 'تومان');

  var filtered = list.filter(function(item) {
    if (!item) return false;
    if (!q) return true;
    var t = (typeof normalizeText === 'function') ? normalizeText(item.title || '') : String(item.title || '').toLowerCase();
    var c = (typeof normalizeText === 'function') ? normalizeText(item.category || '') : String(item.category || '').toLowerCase();
    var d = String(item.date || '').toLowerCase();
    return t.includes(q) || c.includes(q) || d.includes(q);
  });

  if (filtered.length === 0) {
    listEl.innerHTML = '<div style="text-align:center; color:#888; font-size:0.8rem; padding:12px;">' +
      (isEn ? 'No expenses recorded yet.' : 'هنوز هزینه‌ای ثبت نشده است.') +
    '</div>';
    return;
  }

  var defaultCatLabel = getExpenseText('default_category');
  var html = '';

  filtered.forEach(function(item) {
    var safeIdJs = JSON.stringify(item.id);
    var catText = (item.category && String(item.category).trim() !== '')
      ? String(item.category).trim()
      : defaultCatLabel;

    var catBadge = catText
      ? '<span class="badge badge-info" style="flex-shrink:0; white-space:nowrap;">' + catText + '</span>'
      : '';

    var dateTxt = item.date
      ? '<span style="font-size:0.74rem; color:var(--text-secondary);">' + _expFormatDateForDisplay(item.date) + '</span>'
      : '';
    var amtTxt = _expDigits(_expFmt(item.amount)) + ' ' + unitStr;

    html += '<div class="list-row" style="display:flex; justify-content:space-between; align-items:center; gap:10px; padding:10px; border-bottom:1px solid var(--border, #eee);">' +
      '<div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:6px;">' +
        '<div style="display:flex; align-items:flex-start; justify-content:space-between; gap:8px; flex-wrap:wrap;">' +
          '<span style="font-weight:700; font-size:0.88rem; flex:1 1 120px; min-width:0; word-break:break-word; overflow-wrap:anywhere;">' + escHtml(item.title || '') + '</span>' +
          catBadge +
        '</div>' +
        '<div style="display:flex; align-items:center; gap:10px; flex-wrap:wrap; font-size:0.78rem;">' +
          '<b style="color:var(--danger, #dc3545);">' + amtTxt + '</b>' +
          dateTxt +
        '</div>' +
      '</div>' +
      '<button type="button" class="btn btn-danger btn-sm" style="flex-shrink:0;" onclick=\'deleteExpenseItem(' + safeIdJs + ')\' title="' + (isEn ? 'Delete' : 'حذف') + '">' +
        '<i class="fas fa-trash"></i>' +
      '</button>' +
    '</div>';
  });

  listEl.innerHTML = html;
}

setTimeout(function() {
  try {
    _ensureHeaderToggleStyles();
    _injectHeaderToggleButton();
    _injectExpenseCustomizeButton();
    applyExpenseCustomTextsToDom();
    if (document.getElementById('expense-category-chips')) {
      renderExpenseCategoryChips();
    }
    if (document.getElementById('expenses-list')) {
      renderExpensesList();
    }
  } catch (e) {}
}, 150);
