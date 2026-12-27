// پرداخت ترکیبی در فاکتور فروش و خرید (بعد از invoices.js بارگذاری می‌شود)
var CREDIT_ID = 'pt_default_credit_unpaid';
var SPLIT = {
  sale: { rows: null, paid: 'sale-received', total: 'sale-subtotal', excess: 'sale-excess', box: 'sale-payment-details-container', chips: 'sale-payment-chips-container', calc: 'calcSaleTotals' },
  ledger: { rows: null, paid: 'ledger-trans-amount', total: null, excess: 'ledger-trans-excess', box: 'ledger-payment-details-container', chips: 'ledger-payment-chips-container', calc: '_spNoop' },
  pur: { rows: null, paid: 'pur-paid', total: 'pur-receivable', excess: 'pur-excess', box: 'pur-payment-details-container', chips: 'pur-payment-chips-container', calc: 'calcPurTotals' }
};
function _spNoop() {}
function _spTypes(side) {
  if (side === 'ledger') {   // در تسویه حساب، «نسیه» معنی ندارد
    var all = db.settings.paymentTypes || [];
    var list = all.filter(function (t) { return t.id !== CREDIT_ID; });
    return list.length ? list : all;
  }
  return _getPaymentTypesList(side === 'sale' ? 'sale' : 'purchase');
}
function _spType(side, id) { return _spTypes(side).find(function (t) { return t.id === id; }); }
function _spEl(id) { return document.getElementById(id); }
function _spMoney(n) { return (typeof fmt === 'function') ? fmt(n) : Number(n || 0).toLocaleString('en-US'); }
function _spRows(side) {
  var s = SPLIT[side];
  if (!s.rows) s.rows = [{ id: _spTypes(side)[0].id, amount: 0, values: {} }];
  return s.rows;
}
function _spPaying(side) { return _spRows(side).filter(function (r) { return r.id !== CREDIT_ID; }); }

// مبلغ «دریافتی / پرداختی» در حالت ترکیبی از جمع ردیف‌ها ساخته می‌شود
function _spSync(side) {
  var s = SPLIT[side], paying = _spPaying(side), input = _spEl(s.paid);
  if (!input) return;
  input.readOnly = paying.length !== 1;
  if (paying.length === 1) return;
  input.value = paying.reduce(function (a, r) { return a + (Number(r.amount) || 0); }, 0);
  window[s.calc]();
}

function _spRender(side) {
  var s = SPLIT[side], chips = _spEl(s.chips), box = _spEl(s.box), rows = _spRows(side), isEn = _safeIsEn();
  if (!chips || !box) return;
  chips.innerHTML = _spTypes(side).map(function (t) {
    var on = rows.some(function (r) { return r.id === t.id; });
    return '<button type="button" class="btn btn-sm ' + (on ? '' : 'btn-outline') + '" style="margin:2px;' + (on ? 'background:var(--primary);color:#fff;' : '') +
      '" onclick="splitToggle(\'' + side + '\',\'' + t.id + '\')">' + (on ? '✓ ' : '') + escHtml(t.name) + '</button>';
  }).join('');
  var multi = _spPaying(side).length > 1;
  box.style.display = 'block';
  box.innerHTML = rows.map(function (r, i) {
    var t = _spType(side, r.id);
    if (!t) return '';
    var html = '<div style="margin-bottom:10px;"><b style="color:var(--primary);">' + escHtml(t.name) + '</b>';
    if (multi && r.id !== CREDIT_ID) {
      html += '<label class="form-label">' + (isEn ? 'Amount' : 'مبلغ') + '</label><input type="number" class="form-input" min="0" value="' + (r.amount || '') +
        '" oninput="splitAmount(\'' + side + '\',' + i + ',this.value)">';
    }
    (t.fields || []).forEach(function (f) {
      html += '<label class="form-label">' + escHtml(f.label || '') + '</label><input type="text" class="form-input" data-f="' + escHtml(f.id) +
        '" value="' + escHtml(r.values[f.id] || '') + '" placeholder="' + escHtml(f.placeholder || '') + '" oninput="splitValue(\'' + side + '\',' + i + ',this)">';
    });
    if (r.id === 'pt_check') {
      html += '<button type="button" class="btn btn-outline btn-sm" style="margin-top:6px;" onclick="splitAddCheck(\'' + side + '\')">' + (isEn ? '+ Another check' : '+ چک دیگر') + '</button> ';
      if (rows.filter(function (x) { return x.id === 'pt_check'; }).length > 1) {
        html += '<button type="button" class="btn btn-outline btn-sm" style="margin-top:6px;" onclick="splitRemove(\'' + side + '\',' + i + ')">' + (isEn ? 'Remove' : 'حذف این چک') + '</button>';
      }
    }
    return html + '</div>';
  }).join('');
  _spSync(side);
}

// هنگام رفتن از یک روش به چند روش، مبلغ واردشده به ردیف اول منتقل می‌شود
function _spKeepAmount(side) {
  var p = _spPaying(side);
  if (p.length === 1) p[0].amount = Number(_spEl(SPLIT[side].paid)?.value) || 0;
}
function splitToggle(side, id) {
  _spKeepAmount(side);
  var rows = _spRows(side), has = rows.some(function (r) { return r.id === id; });
  if (has) SPLIT[side].rows = rows.filter(function (r) { return r.id !== id; });
  else rows.push({ id: id, amount: 0, values: {} });
  if (!SPLIT[side].rows.length) SPLIT[side].rows = rows;
  _spRender(side);
}
function splitAddCheck(side) { _spKeepAmount(side); _spRows(side).push({ id: 'pt_check', amount: 0, values: {} }); _spRender(side); }
function splitRemove(side, i) { _spRows(side).splice(i, 1); _spRender(side); }
function splitAmount(side, i, v) { _spRows(side)[i].amount = Number(v) || 0; _spSync(side); }
function splitValue(side, i, el) { _spRows(side)[i].values[el.getAttribute('data-f')] = el.value; }

function splitValidate(side) {
  var paying = _spPaying(side), total = Number(_spEl(SPLIT[side].total)?.value) || 0;
  if (paying.length < 2) return true;
  if (side === 'ledger' && (Number(_spEl('ledger-trans-excess')?.value) || 0) > 0) {
    alert(_safeIsEn() ? 'Record the excess amount separately, with a single payment method.' : 'مبلغ مازاد را جداگانه و فقط با یک روش ثبت کنید.');
    return false;
  }
  _spSync(side);
  if (paying.some(function (r) { return !(r.amount > 0); })) {
    alert(_safeIsEn() ? 'Enter an amount for every payment method.' : 'برای همهٔ روش‌های انتخاب‌شده مبلغ وارد کنید.');
    return false;
  }
  if (side !== 'ledger' && paying.reduce(function (a, r) { return a + r.amount; }, 0) > total) {
    alert(_safeIsEn() ? 'Payments exceed the invoice total.' : 'جمع پرداخت‌ها از مبلغ فاکتور بیشتر است.');
    return false;
  }
  return true;
}

// ثبت فهرست پرداخت‌ها در فاکتور
function splitApply(obj, side, paid, remaining) {
  var rows = _spRows(side), paying = _spPaying(side), details = [], parts = [];
  obj.payments = rows.map(function (r) {
    var t = _spType(side, r.id) || { name: '', fields: [] };
    var amount = r.id === CREDIT_ID ? 0 : (paying.length === 1 ? paid : r.amount);
    (t.fields || []).forEach(function (f) {
      var same = rows.filter(function (x) { return x.id === r.id; });
      var prefix = rows.length > 1 ? t.name + (same.length > 1 ? ' ' + (same.indexOf(r) + 1) : '') + ' - ' : '';
      if (r.values[f.id]) details.push({ fieldId: f.id, label: prefix + f.label, value: r.values[f.id] });
    });
    if (amount > 0) parts.push(t.name + ': ' + _spMoney(amount));
    return { typeId: r.id, name: t.name, amount: amount, values: Object.assign({}, r.values) };
  });
  var main = paying[0] || rows[0];
  main = { id: main.id, name: (_spType(side, main.id) || {}).name };
  obj.paymentTypeId = main.id;
  if (parts.length > 1 || (parts.length === 1 && remaining > 0)) {
    if (remaining > 0) parts.push((_safeIsEn() ? 'Credit' : 'نسیه') + ': ' + _spMoney(remaining));
    obj.paymentTypeName = parts.join(' + ');
  } else {
    obj.paymentTypeName = (side === 'ledger') ? main.name
      : _resolveInvoicePaymentDisplayName(main.name, paid, remaining, side === 'sale' ? 'sale' : 'purchase');
  }
  obj.paymentDetails = details;
  // فاکتور بدون هیچ دریافتی/پرداختی نسیه است (چک استثناست تا سررسیدش حفظ شود)
  if (side !== 'ledger' && !(paid > 0) && remaining > 0 && !rows.some(function (r) { return r.id === 'pt_check'; })) {
    obj.paymentTypeId = CREDIT_ID;
    obj.paymentTypeName = _safeIsEn() ? 'Credit' : 'نسیه';
    obj.paymentDetails = [];
  }
}

// بازیابی هنگام ویرایش (فاکتورهای قدیمی فقط یک روش دارند) یا پاک کردن فرم
function splitLoad(side, inv) {
  var s = SPLIT[side];
  s.rows = null;
  if (inv) {
    if (inv.payments && inv.payments.length) {
      s.rows = inv.payments.map(function (p) { return { id: p.typeId, amount: p.amount, values: Object.assign({}, p.values) }; });
    } else {
      var values = {};
      (inv.paymentDetails || []).forEach(function (d) { values[d.fieldId] = d.value; });
      var id = _spType(side, inv.paymentTypeId) ? inv.paymentTypeId : _spTypes(side)[0].id;
      s.rows = [{ id: id, amount: 0, values: values }];
    }
  }
  _spRender(side);
}

renderSalePaymentChips = function () { _spRender('sale'); };
renderPurPaymentChips = function () { _spRender('pur'); };
renderSalePaymentDetailsBox = renderPurPaymentDetailsBox = function () {};
saveCurrentPaymentFieldsToState = saveCurrentPurPaymentFieldsToState = function () {};
renderLedgerPaymentChips = function () { _spRender('ledger'); };
renderLedgerPaymentDetailsBox = function () {};
saveCurrentLedgerPaymentFieldsToState = function () {};

// اصلاح نام روش در فاکتورهای ثبت‌شده با نسخهٔ قبلی (تک‌روشیِ غیرنقد که به‌اشتباه «نقد» ثبت شده بود)
function repairPaymentNames() {
  var fixed = false;
  [db.sales, db.purchases].forEach(function (list) {
    (list || []).forEach(function (inv) {
      var p = inv.payments;
      if (!p || p.length !== 1 || !p[0].typeId || p[0].typeId === 'pt_cash' || p[0].typeId === CREDIT_ID) return;
      if ((inv.paymentTypeName === 'نقد' || inv.paymentTypeName === 'Cash') && p[0].name && p[0].name !== inv.paymentTypeName) {
        inv.paymentTypeName = p[0].name;
        fixed = true;
      }
    });
  });
  if (fixed && typeof _persistDb === 'function') _persistDb();
}

// ---------- نمایش مرتب روش‌های ترکیبی (فاکتور، پیام متنی، لیست‌ها و دفتر حساب) ----------
function _payIsEn() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }
function payLocalName(name) {   // نام روش‌های پیش‌فرض به زبان فعلی؛ نام سفارشی کاربر دست‌نخورده می‌ماند
  var en = _payIsEn();
  var FA = (typeof DEFAULT_PAYMENT_TYPES_FA !== 'undefined') ? DEFAULT_PAYMENT_TYPES_FA : [];
  var EN = (typeof DEFAULT_PAYMENT_TYPES_EN !== 'undefined') ? DEFAULT_PAYMENT_TYPES_EN : [];
  for (var i = 0; i < FA.length && i < EN.length; i++) {
    if (name === FA[i].name || name === EN[i].name) return en ? EN[i].name : FA[i].name;
  }
  if (name === 'نسیه / بدون دریافتی' || name === 'نسیه / بدون پرداختی' || name === 'Credit / Unpaid') return en ? 'Credit' : 'نسیه';
  return name;
}
function payDigits(s) {         // رقم‌های مبلغ مطابق زبان فعلی
  s = String(s === undefined || s === null ? '' : s);
  return _payIsEn() ? s.replace(/[۰-۹]/g, function (d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
                    : s.replace(/[0-9]/g, function (d) { return '۰۱۲۳۴۵۶۷۸۹'[d]; });
}
function payClean(str) {   // جداکنندهٔ عربی هزارگان (٬) در فاکتورهای قبلی به ویرگول عادی تبدیل می‌شود
  var s = String(str || '').replace(/\u066C/g, ',').replace(/\u066B/g, '.');
  if (s.indexOf(' + ') === -1 && s.indexOf(': ') === -1) s = payLocalName(s.trim());
  return s;
}
function payParts(str) {   // «پوز: ۱,۰۰۰ + نقد: ۲۰۰» -> [{name, amount}] ؛ برای تک‌روشی null
  var s = payClean(str);
  if (s.indexOf(' + ') === -1) return null;
  return s.split(' + ').map(function (p) {
    var i = p.lastIndexOf(': ');
    return i > 0 ? { name: payLocalName(p.slice(0, i)), amount: payDigits(p.slice(i + 2)) } : { name: payLocalName(p), amount: '' };
  });
}
function payBadgeText(str) {   // در لیست‌ها فقط نام روش‌ها
  var p = payParts(str);
  return p ? p.map(function (x) { return x.name; }).join(' + ') : payClean(str);
}
function payBadgesHtml(str) {  // در دفتر حساب: هر روش در یک نشان جدا
  var p = payParts(str);
  if (!p) return str ? ' <span class="badge badge-info">' + escHtml(payClean(str)) + '</span>' : '';
  return '<br>' + p.map(function (x) {
    return '<span class="badge badge-info" style="display:inline-block; margin-top:3px;">' + escHtml(x.name + (x.amount ? ': ' + x.amount : '')) + '</span>';
  }).join('<br>');
}
