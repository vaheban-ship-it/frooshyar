// اطلاعات نمونه برای اولین اجرای برنامه (بدون هیچ فاکتور و تراکنشی) - دو زبانه
var SAMPLE_BASE_ID = 990000000000;
var SAMPLE_MARK = '(نمونه)';
var SAMPLE_MARK_EN = '(Sample)';

// نام فارسی، نام انگلیسی، دسته فارسی، دسته انگلیسی، موجودی، قیمت خرید، قیمت فروش (تومان)
var SAMPLE_PRODUCTS = [
  ['برنج ایرانی ۵ کیلویی', 'Iranian Rice 5 kg', 'خواربار', 'Groceries', 10, 850000, 980000],
  ['روغن مایع ۱ لیتری', 'Liquid Oil 1 L', 'خواربار', 'Groceries', 24, 120000, 140000],
  ['چای ۴۵۰ گرمی', 'Tea 450 g', 'خواربار', 'Groceries', 15, 210000, 250000],
  ['ماکارونی ۵۰۰ گرمی', 'Pasta 500 g', 'خواربار', 'Groceries', 40, 28000, 35000],
  ['مایع ظرفشویی', 'Dish Soap', 'بهداشتی', 'Hygiene', 20, 55000, 70000],
  ['شامپو', 'Shampoo', 'بهداشتی', 'Hygiene', 12, 95000, 120000],
  ['دفتر ۱۰۰ برگ', 'Notebook 100 Pages', 'لوازم‌التحریر', 'Stationery', 30, 45000, 60000],
  ['خودکار آبی', 'Blue Pen', 'لوازم‌التحریر', 'Stationery', 100, 8000, 12000],
  ['تی‌شرت مردانه', "Men's T-Shirt", 'پوشاک', 'Apparel', 8, 250000, 350000],
  ['لامپ LED', 'LED Bulb', 'لوازم برقی', 'Electrical', 25, 60000, 80000]
];
var SAMPLE_CUSTOMER = ['ناصری', 'Naseri'];
var SAMPLE_SUPPLIER = ['احمدی', 'Ahmadi'];

function _sampleEn() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }
function _sampleMark(en) { return en ? SAMPLE_MARK_EN : SAMPLE_MARK; }

function seedSampleData() {
  if (!_storageReady || db.settings.sampleSeeded) return;
  var empty = [db.products, db.customers, db.suppliers, db.sales, db.purchases]
    .every(function (a) { return a.length === 0; });
  if (!empty) return;

  var en = _sampleEn(), mark = _sampleMark(en);
  SAMPLE_PRODUCTS.forEach(function (p, i) {
    var cat = en ? p[3] : p[2];
    db.products.push({ id: SAMPLE_BASE_ID + i + 1, name: (en ? p[1] : p[0]) + ' ' + mark,
      barcode: generate15DigitCode(i + 1, currentLang), factoryBarcode: '', category: cat,
      qty: p[4], buyPrice: p[5], price: p[6] });
    var defaults = getDefaultProductCategories();
    if (defaults.indexOf(cat) === -1 && db.customProductCategories.indexOf(cat) === -1) {
      db.customProductCategories.push(cat);
    }
  });

  function party(type, id, names) {
    return { id: id, code: _nextPartyCode(type), name: names[en ? 1 : 0] + ' ' + mark,
      address: '', phones: [], avatar: '', debt: 0 };
  }
  db.customers.push(party('customer', SAMPLE_BASE_ID + 101, SAMPLE_CUSTOMER));
  db.suppliers.push(party('supplier', SAMPLE_BASE_ID + 201, SAMPLE_SUPPLIER));
  db.settings.sampleSeeded = true;
  saveDb();
}

function _isSample(x) {
  return Number(x.id) > SAMPLE_BASE_ID && Number(x.id) < SAMPLE_BASE_ID + 1000 &&
    (String(x.name).indexOf(SAMPLE_MARK) !== -1 || String(x.name).indexOf(SAMPLE_MARK_EN) !== -1);
}

// با تغییر زبان، نام و دستهٔ اطلاعات نمونه (که کاربر تغییرشان نداده) به زبان جدید برمی‌گردد
function localizeSampleData() {
  if (typeof db === 'undefined' || !db || !Array.isArray(db.products)) return false;
  var en = _sampleEn(), mark = _sampleMark(en), changed = false;

  function nameFor(old, fa, enName) {
    var faFull = fa + ' ' + SAMPLE_MARK, enFull = enName + ' ' + SAMPLE_MARK_EN;
    if (old !== faFull && old !== enFull) return old;           // کاربر نام را عوض کرده است
    return en ? enFull : faFull;
  }
  var usedOldCats = {};
  SAMPLE_PRODUCTS.forEach(function (sp, i) {
    var p = db.products.filter(function (x) { return Number(x.id) === SAMPLE_BASE_ID + i + 1; })[0];
    if (!p) return;
    var nn = nameFor(p.name, sp[0], sp[1]);
    if (nn !== p.name) { p.name = nn; changed = true; }
    if (p.category === sp[2] || p.category === sp[3]) {
      var target = en ? sp[3] : sp[2];
      if (p.category !== target) { p.category = target; changed = true; }
      if (getDefaultProductCategories().indexOf(target) === -1 && db.customProductCategories.indexOf(target) === -1) {
        db.customProductCategories.push(target); changed = true;
      }
    }
  });
  // دسته‌های قدیمیِ بدون کالا از فهرست دسته‌های سفارشی حذف می‌شوند
  var inUse = {};
  db.products.forEach(function (p) { if (p.category) inUse[p.category] = true; });
  SAMPLE_PRODUCTS.forEach(function (sp) {
    [sp[2], sp[3]].forEach(function (c) {
      var idx = db.customProductCategories.indexOf(c);
      if (idx !== -1 && !inUse[c] && c !== (en ? sp[3] : sp[2])) { db.customProductCategories.splice(idx, 1); changed = true; }
    });
  });
  [[db.customers, SAMPLE_BASE_ID + 101, SAMPLE_CUSTOMER], [db.suppliers, SAMPLE_BASE_ID + 201, SAMPLE_SUPPLIER]].forEach(function (g) {
    var p = g[0].filter(function (x) { return Number(x.id) === g[1]; })[0];
    if (!p) return;
    var nn = nameFor(p.name, g[2][0], g[2][1]);
    if (nn !== p.name) { p.name = nn; changed = true; }
  });
  return changed;
}

function removeSampleData() {
  var en = _sampleEn();
  var samples = db.products.concat(db.customers, db.suppliers).filter(_isSample);
  var records = JSON.stringify([db.sales, db.purchases, db.proformas, db.ledgerTransactions]);
  var used = records.indexOf(SAMPLE_MARK) !== -1 || records.indexOf(SAMPLE_MARK_EN) !== -1 ||
    samples.some(function (s) { return records.indexOf(String(s.id)) !== -1; });
  if (used) {
    alert(en
      ? 'Sample data is used in an invoice, quotation or settlement. Delete those test records first, then press this button again.'
      : 'اطلاعات نمونه در فاکتور، پیش‌فاکتور یا تسویه استفاده شده است. اول آن موارد آزمایشی را حذف کنید و دوباره این دکمه را بزنید.');
    return;
  }
  if (!confirm(en ? 'Delete the sample products, customer and supplier?' : 'کالاها، مشتری و تأمین‌کنندهٔ نمونه حذف شوند؟')) return;
  var keep = function (x) { return !_isSample(x); };
  db.products = db.products.filter(keep);
  db.customers = db.customers.filter(keep);
  db.suppliers = db.suppliers.filter(keep);
  saveDb();
}

function renderSampleCard(force) {
  var dash = document.getElementById('sec-dashboard');
  if (!dash) return;
  var card = document.getElementById('sample-card');
  var has = db.products.concat(db.customers, db.suppliers).some(_isSample);
  if (!has) { if (card) card.remove(); return; }
  if (card && !force) return;
  if (card) card.remove();
  var en = _sampleEn();
  card = document.createElement('div');
  card.id = 'sample-card';
  card.className = 'card';
  card.innerHTML = '<p style="margin:0 0 8px; font-size:0.82rem;">' +
    (en ? 'A few sample products, a customer and a supplier have been added so you can try the app.'
        : 'برای آشنایی، چند کالا، یک مشتری و یک تأمین‌کنندهٔ نمونه اضافه شده است.') + '</p>' +
    '<button type="button" class="btn btn-danger" onclick="removeSampleData()">' +
    (en ? 'Delete sample data' : 'حذف اطلاعات نمونه') + '</button>';
  dash.insertBefore(card, dash.firstChild);
}

// نسخه‌های قبلی همهٔ کالاهای نمونه را با یک کد سیستمی یکسان می‌ساختند (اسکن بارکد را مبهم می‌کرد).
// فقط کدهای تکراری عوض می‌شوند: اولین کالا با هر کد همان را نگه می‌دارد و بقیه به کد ترتیبی تازه می‌رسند.
// کدی که کاربر دستی نوشته یا یکتاست، دست نمی‌خورد.
function repairSampleBarcodes() {
  if (typeof db === 'undefined' || !db || !Array.isArray(db.products)) return;
  var all = {};
  db.products.forEach(function (p) { all[String(p.barcode)] = true; });
  var seen = {}, changed = false;
  SAMPLE_PRODUCTS.forEach(function (sp, i) {
    var p = db.products.filter(function (x) { return Number(x.id) === SAMPLE_BASE_ID + i + 1; })[0];
    if (!p) return;
    var b = String(p.barcode || '');
    if (!seen[b]) { seen[b] = true; return; }                    // اولین مورد این کد: بدون تغییر
    var stem = (b.length === 17) ? b.slice(0, 14) : generate15DigitCode(1, currentLang).slice(0, 14);
    var n = i + 1, code = stem + String(n).padStart(3, '0');
    while (all[code]) { n += 10; code = stem + String(n % 1000).padStart(3, '0'); }   // در برخورد با کد دیگر، شمارهٔ بعدی
    p.barcode = code; all[code] = true; seen[code] = true; changed = true;
  });
  if (changed && typeof _persistDb === 'function') _persistDb();
}
