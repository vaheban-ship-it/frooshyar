// اطلاعات نمونه برای اولین اجرای برنامه (بدون هیچ فاکتور و تراکنشی)
var SAMPLE_BASE_ID = 990000000000;
var SAMPLE_MARK = '(نمونه)';

function seedSampleData() {
  if (!_storageReady || db.settings.sampleSeeded) return;
  var empty = [db.products, db.customers, db.suppliers, db.sales, db.purchases]
    .every(function (a) { return a.length === 0; });
  if (!empty) return;

  // نام، دسته، موجودی، قیمت خرید، قیمت فروش (تومان)
  [['برنج ایرانی ۵ کیلویی', 'خواربار', 10, 850000, 980000],
   ['روغن مایع ۱ لیتری', 'خواربار', 24, 120000, 140000],
   ['چای ۴۵۰ گرمی', 'خواربار', 15, 210000, 250000],
   ['ماکارونی ۵۰۰ گرمی', 'خواربار', 40, 28000, 35000],
   ['مایع ظرفشویی', 'بهداشتی', 20, 55000, 70000],
   ['شامپو', 'بهداشتی', 12, 95000, 120000],
   ['دفتر ۱۰۰ برگ', 'لوازم‌التحریر', 30, 45000, 60000],
   ['خودکار آبی', 'لوازم‌التحریر', 100, 8000, 12000],
   ['تی‌شرت مردانه', 'پوشاک', 8, 250000, 350000],
   ['لامپ LED', 'لوازم برقی', 25, 60000, 80000]
  ].forEach(function (p, i) {
    db.products.push({ id: SAMPLE_BASE_ID + i + 1, name: p[0] + ' ' + SAMPLE_MARK,
      barcode: generate15DigitCode(1, currentLang), factoryBarcode: '', category: p[1],
      qty: p[2], buyPrice: p[3], price: p[4] });
    var defaults = getDefaultProductCategories();
    if (defaults.indexOf(p[1]) === -1 && db.customProductCategories.indexOf(p[1]) === -1) {
      db.customProductCategories.push(p[1]);
    }
  });

  function party(type, id, name) {
    return { id: id, code: _nextPartyCode(type), name: name + ' ' + SAMPLE_MARK,
      address: '', phones: [], avatar: '', debt: 0 };
  }
  db.customers.push(party('customer', SAMPLE_BASE_ID + 101, 'ناصری'));
  db.suppliers.push(party('supplier', SAMPLE_BASE_ID + 201, 'احمدی'));
  db.settings.sampleSeeded = true;
  saveDb();
}

function _isSample(x) {
  return Number(x.id) > SAMPLE_BASE_ID && Number(x.id) < SAMPLE_BASE_ID + 1000 &&
    String(x.name).indexOf(SAMPLE_MARK) !== -1;
}

function removeSampleData() {
  var samples = db.products.concat(db.customers, db.suppliers).filter(_isSample);
  var records = JSON.stringify([db.sales, db.purchases, db.proformas, db.ledgerTransactions]);
  var used = records.indexOf(SAMPLE_MARK) !== -1 ||
    samples.some(function (s) { return records.indexOf(String(s.id)) !== -1; });
  if (used) {
    alert('اطلاعات نمونه در فاکتور، پیش‌فاکتور یا تسویه استفاده شده است. اول آن موارد آزمایشی را حذف کنید و دوباره این دکمه را بزنید.');
    return;
  }
  if (!confirm('کالاها، مشتری و تأمین‌کنندهٔ نمونه حذف شوند؟')) return;
  var keep = function (x) { return !_isSample(x); };
  db.products = db.products.filter(keep);
  db.customers = db.customers.filter(keep);
  db.suppliers = db.suppliers.filter(keep);
  saveDb();
}

function renderSampleCard() {
  var dash = document.getElementById('sec-dashboard');
  if (!dash) return;
  var card = document.getElementById('sample-card');
  var has = db.products.concat(db.customers, db.suppliers).some(_isSample);
  if (!has) { if (card) card.remove(); return; }
  if (card) return;
  card = document.createElement('div');
  card.id = 'sample-card';
  card.className = 'card';
  card.innerHTML = '<p style="margin:0 0 8px; font-size:0.82rem;">برای آشنایی، چند کالا، یک مشتری و یک تأمین‌کنندهٔ نمونه اضافه شده است.</p>' +
    '<button type="button" class="btn btn-danger" onclick="removeSampleData()">حذف اطلاعات نمونه</button>';
  dash.insertBefore(card, dash.firstChild);
}
