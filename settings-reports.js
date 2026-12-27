// ==========================================
// settings-reports.js - تنظیمات فروشگاه، واحدهای کالا، تقویم روزانه، گزارشات و دستیار هوش مصنوعی
// ==========================================

  // نگاشت کلیدهای پیش‌فرض انواع پرداخت برای همگام‌سازی خودکار بین فارسی و انگلیسی
  const BUILTIN_PT_MAP = {
    pt_cash: {
      faName: 'نقد',
      enName: 'Cash',
      fields: {}
    },
    pt_check: {
      faName: 'چک',
      enName: 'Check',
      fields: {
        f_chk_num: { faLbl: 'شماره چک', enLbl: 'Check Number', faPh: 'مثلاً: ۱۲۳۴۵۶', enPh: 'e.g. 123456' },
        f_chk_owner: { faLbl: 'صاحب حساب', enLbl: 'Account Owner', faPh: 'نام صادرکننده چک...', enPh: 'Check issuer name...' },
        f_chk_date: { faLbl: 'تاریخ سررسید', enLbl: 'Due Date', faPh: 'مثلاً: ۱۴۰۵/۰۲/۱۵', enPh: 'e.g. 2026-05-10' },
        f_chk_bank: { faLbl: 'بانک و شعبه', enLbl: 'Bank & Branch', faPh: 'بانک و شعبه صادرکننده', enPh: 'Issuing bank and branch' }
      }
    },
    pt_pos: {
      faName: 'کارت‌خوان (پوز)',
      enName: 'POS Terminal',
      fields: {
        f_pos_trace: { faLbl: 'کد رهگیری', enLbl: 'Tracking Code', faPh: 'مثلاً: ۹۸۷۶۵۴', enPh: 'e.g. 987654' },
        f_pos_bank: { faLbl: 'بانک / دستگاه', enLbl: 'Bank / Device', faPh: 'مثلاً: کارت‌خوان سامان', enPh: 'e.g. POS Terminal' }
      }
    },
    pt_card: {
      faName: 'کارت‌به‌کارت',
      enName: 'Card Transfer',
      fields: {
        f_card_ref: { faLbl: 'شماره پیگیری', enLbl: 'Reference No.', faPh: 'مثلاً: ۱۲۳۹۸۷', enPh: 'e.g. 123987' },
        f_card_dest: { faLbl: 'کارت مقصد', enLbl: 'Destination Card', faPh: 'شماره شبا یا شماره کارت مقصد', enPh: 'IBAN or destination card number' }
      }
    }
  };

  // نگاشت واحدهای پیش‌فرض برای همگام‌سازی زبان
  const BUILTIN_UNIT_MAP = {
    unit_pcs: { faName: 'عدد', enName: 'pcs' },
    unit_kg: { faName: 'کیلوگرم', enName: 'kg' }
  };

  function getDefaultProductUnits() {
    const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
    return [
      { id: 'unit_pcs', name: isEn ? 'pcs' : 'عدد', enabled: true },
      { id: 'unit_kg', name: isEn ? 'kg' : 'کیلوگرم', enabled: true }
    ];
  }

  function ensureProductUnitsInitialized() {
    if (typeof db === 'undefined' || !db) return [];
    if (!db.settings) db.settings = {};
    if (!Array.isArray(db.settings.productUnits)) {
      db.settings.productUnits = getDefaultProductUnits();
    }
    syncBuiltinUnitsLanguage();
    return db.settings.productUnits;
  }

  function syncBuiltinUnitsLanguage() {
    if (typeof db === 'undefined' || !db || !db.settings || !Array.isArray(db.settings.productUnits)) return;
    const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
    db.settings.productUnits.forEach(u => {
      const info = BUILTIN_UNIT_MAP[u.id];
      if (!info) return;
      if (isEn && u.name === info.faName) {
        u.name = info.enName;
      } else if (!isEn && u.name === info.enName) {
        u.name = info.faName;
      }
    });
  }

  function getEnabledProductUnits() {
    const units = ensureProductUnitsInitialized();
    const enabled = units.filter(u => u && u.enabled && String(u.name || '').trim() !== '');
    if (enabled.length === 0) {
      const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
      return [{ id: 'unit_pcs_fallback', name: isEn ? 'pcs' : 'عدد', enabled: true }];
    }
    return enabled;
  }

  function renderUnitsSettings() {
    const container = document.getElementById('units-settings-list');
    if (!container) return;
    const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
    const phText = isEn ? 'New unit' : 'واحد جدید';
    const units = ensureProductUnitsInitialized();

    if (units.length === 0) {
      container.innerHTML = '<div style="text-align:center; color:#888; font-size:0.8rem; padding:8px;">' +
        (isEn ? 'No units added yet.' : 'هنوز واحدی اضافه نشده است.') +
      '</div>';
      return;
    }

    var html = '';
    units.forEach((u, idx) => {
      var safeName = escHtml(u.name || '');
      html += '<div class="unit-setting-row" style="display:flex; align-items:center; gap:8px; padding:8px 10px; margin-bottom:8px; background:#fafafa; border:1.5px solid var(--border); border-radius:12px;">' +
        '<input type="checkbox" class="unit-setting-chk" style="width:18px; height:18px; accent-color:var(--primary); flex-shrink:0;" ' + (u.enabled ? 'checked' : '') + ' onchange="toggleUnitRowEnabled(' + idx + ', this.checked)">' +
        '<input type="text" class="form-input unit-setting-inp" value="' + safeName + '" placeholder="' + phText + '" style="flex:1; min-width:0;" oninput="updateUnitRowName(' + idx + ', this.value)">' +
        '<button type="button" class="btn btn-danger btn-sm" onclick="removeUnitRow(' + idx + ')" title="' + (isEn ? 'Delete' : 'حذف') + '"><i class="fas fa-trash"></i></button>' +
      '</div>';
    });

    container.innerHTML = html;
  }

  function addNewUnitRow() {
    const units = ensureProductUnitsInitialized();
    units.push({
      id: 'unit_' + Date.now() + '_' + Math.floor(Math.random() * 100),
      name: '',
      enabled: true
    });
    renderUnitsSettings();
    if (typeof refreshUnitSelectors === 'function') refreshUnitSelectors();
  }

  function removeUnitRow(idx) {
    const units = ensureProductUnitsInitialized();
    if (idx >= 0 && idx < units.length) {
      units.splice(idx, 1);
      renderUnitsSettings();
      if (typeof refreshUnitSelectors === 'function') refreshUnitSelectors();
    }
  }

  function toggleUnitRowEnabled(idx, checked) {
    const units = ensureProductUnitsInitialized();
    if (units[idx]) {
      units[idx].enabled = !!checked;
      if (typeof refreshUnitSelectors === 'function') refreshUnitSelectors();
    }
  }

  function updateUnitRowName(idx, val) {
    const units = ensureProductUnitsInitialized();
    if (units[idx]) {
      units[idx].name = val;
      if (typeof refreshUnitSelectors === 'function') refreshUnitSelectors();
    }
  }

  function collectUnitsFromSettingsDom() {
    const rows = document.querySelectorAll('#units-settings-list .unit-setting-row');
    if (!rows || rows.length === 0) return;
    const origUnits = ensureProductUnitsInitialized();
    const nextList = [];
    rows.forEach((row, idx) => {
      const chk = row.querySelector('.unit-setting-chk');
      const inp = row.querySelector('.unit-setting-inp');
      const orig = origUnits[idx] || { id: 'unit_' + Date.now() + '_' + idx };
      if (inp) {
        nextList.push({
          id: orig.id,
          name: inp.value.trim(),
          enabled: chk ? !!chk.checked : true
        });
      }
    });
    if (typeof db !== 'undefined' && db && db.settings) {
      db.settings.productUnits = nextList;
    }
  }

  // متن‌های پیش‌فرض (فعلی + نسخه‌های قدیمی برنامه) به زبان فعلی برنامه برگردانده می‌شوند.
  // متنی که کاربر خودش تغییر داده باشد دست‌نخورده می‌ماند.
  function syncBuiltinPaymentTypesLanguage() {
    if (!db || !db.settings || !Array.isArray(db.settings.paymentTypes)) return;
    var isEn = (currentLang === 'en');
    var changed = false;

    function find(list, id) { return (list || []).filter(function (x) { return x.id === id; })[0]; }
    function conv(cur, faVals, enVals) {
      var fa = faVals.filter(Boolean), en = enVals.filter(Boolean);
      if (isEn) return fa.indexOf(cur) !== -1 ? en[0] : cur;
      return en.indexOf(cur) !== -1 ? fa[0] : cur;
    }

    db.settings.paymentTypes.forEach(function (pt) {
      var faDef = find(DEFAULT_PAYMENT_TYPES_FA, pt.id);
      var enDef = find(DEFAULT_PAYMENT_TYPES_EN, pt.id);
      if (!faDef || !enDef) return;                        // نوع ساخته‌شده توسط کاربر
      var old = BUILTIN_PT_MAP[pt.id] || { fields: {} };

      var faNames = [faDef.name, old.faName], enNames = [enDef.name, old.enName];
      if (pt.id === 'pt_default_credit_unpaid') {
        faNames.push('نسیه / بدون دریافتی', 'نسیه / بدون پرداختی');
        enNames.push('Credit / Unpaid');
      }
      var nm = conv(pt.name, faNames, enNames);
      if (nm !== pt.name) { pt.name = nm; changed = true; }

      (pt.fields || []).forEach(function (f) {
        var fd = find(faDef.fields, f.id), ed = find(enDef.fields, f.id);
        if (!fd || !ed) return;                            // کادر ساخته‌شده توسط کاربر
        var o = old.fields[f.id] || {};
        var lb = conv(f.label, [fd.label, o.faLbl], [ed.label, o.enLbl]);
        var ph = conv(f.placeholder, [fd.placeholder, o.faPh], [ed.placeholder, o.enPh]);
        if (lb !== f.label) { f.label = lb; changed = true; }
        if (ph !== f.placeholder) { f.placeholder = ph; changed = true; }
      });
    });
    if (changed && typeof _persistDb === 'function') _persistDb();
  }

  function renderPaymentTypesSettings() {
    syncBuiltinPaymentTypesLanguage();
    var container = document.getElementById('payment-types-settings-list');
    if (!container) return;
    const isEn = (currentLang === 'en');

    var types = db.settings.paymentTypes || [];
    if (types.length === 0) {
      container.innerHTML = '<div style="text-align:center; color:#888; font-size:0.8rem; padding:10px;">' +
        (isEn ? 'No payment/receipt types defined yet.' : 'هنوز هیچ نوع دریافت یا پرداختی تعریف نشده است.') +
      '</div>';
      return;
    }

    var html = '';
    types.forEach((pt, tIdx) => {
      var fieldsHtml = '';
      var fields = pt.fields || [];
      if (fields.length === 0) {
        fieldsHtml = '<div style="font-size:0.75rem; color:var(--text-secondary); padding:4px 0;">' +
          (isEn ? 'No detail fields (simple amount only)' : 'بدون کادر جزئیات (فقط ثبت مبلغ ساده)') +
        '</div>';
      } else {
        fields.forEach((f, fIdx) => {
          var safeLbl = escHtml(f.label || '');
          var safePh = escHtml(f.placeholder || '');
          fieldsHtml += '<div class="input-row-group" style="margin-bottom:6px;">' +
            '<input type="text" class="form-input pt-field-label" value="' + safeLbl + '" placeholder="' + (isEn ? 'Field title...' : 'عنوان کادر...') + '" style="flex:1.15; min-width:0;" oninput="updatePaymentTypeField(' + tIdx + ', ' + fIdx + ', \'label\', this.value)">' +
            '<input type="text" class="form-input pt-field-ph" value="' + safePh + '" placeholder="' + (isEn ? 'Hint / example...' : 'راهنمای کادر...') + '" style="flex:1.15; min-width:0;" oninput="updatePaymentTypeField(' + tIdx + ', ' + fIdx + ', \'placeholder\', this.value)">' +
            '<button class="btn btn-danger btn-sm" type="button" onclick="removePaymentTypeField(' + tIdx + ', ' + fIdx + ')" title="' + (isEn ? 'Delete field' : 'حذف کادر') + '"><i class="fas fa-times"></i></button>' +
          '</div>';
        });
      }

      var safePtName = escHtml(pt.name || '');
      html += '<div class="card" style="margin: 0 0 12px 0; padding: 12px; background: #fafafa; border: 1.5px solid var(--border); border-radius: 14px;">' +
        '<div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">' +
          '<input type="text" class="form-input pt-name-inp" value="' + safePtName + '" placeholder="' + (isEn ? 'Payment/Receipt Type Name...' : 'نام نوع دریافت/پرداخت...') + '" style="flex:1; font-weight:bold; color:var(--primary);" oninput="updatePaymentTypeName(' + tIdx + ', this.value)">' +
          '<button class="btn btn-danger btn-sm" type="button" onclick="removePaymentType(' + tIdx + ')" title="' + (isEn ? 'Delete type' : 'حذف این نوع') + '"><i class="fas fa-trash"></i></button>' +
        '</div>' +
        '<div style="font-size:0.78rem; font-weight:bold; color:var(--text-secondary); margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">' +
          '<span><i class="fas fa-list-ul"></i> ' + (isEn ? 'Custom Detail Fields:' : 'کادرهای جزئیات اختصاصی:') + '</span>' +
          '<button class="btn btn-outline btn-sm" type="button" onclick="addPaymentTypeField(' + tIdx + ')" style="padding:3px 8px; font-size:0.72rem;"><i class="fas fa-plus"></i> ' + (isEn ? 'Add Field' : 'افزودن کادر جزئیات') + '</button>' +
        '</div>' +
        '<div>' + fieldsHtml + '</div>' +
      '</div>';
    });

    container.innerHTML = html;
  }

  function addNewPaymentType() {
    if (!db.settings.paymentTypes) db.settings.paymentTypes = [];
    var newId = 'pt_' + Date.now();
    db.settings.paymentTypes.push({
      id: newId,
      name: '',
      fields: []
    });
    renderPaymentTypesSettings();
    if (typeof renderSalePaymentChips === 'function') renderSalePaymentChips();
    if (typeof renderPurPaymentChips === 'function') renderPurPaymentChips();
    if (typeof renderLedgerPaymentChips === 'function') renderLedgerPaymentChips();
  }

  function removePaymentType(tIdx) {
    const isEn = (currentLang === 'en');
    if (!confirm(isEn ? 'Delete this payment/receipt type?' : 'آیا از حذف این نوع دریافت/پرداخت مطمئن هستید؟')) return;
    db.settings.paymentTypes.splice(tIdx, 1);
    renderPaymentTypesSettings();
    if (typeof renderSalePaymentChips === 'function') renderSalePaymentChips();
    if (typeof renderPurPaymentChips === 'function') renderPurPaymentChips();
    if (typeof renderLedgerPaymentChips === 'function') renderLedgerPaymentChips();
  }

  function updatePaymentTypeName(tIdx, newName) {
    if (db.settings.paymentTypes[tIdx]) {
      db.settings.paymentTypes[tIdx].name = newName;
      if (typeof renderSalePaymentChips === 'function') renderSalePaymentChips();
      if (typeof renderPurPaymentChips === 'function') renderPurPaymentChips();
      if (typeof renderLedgerPaymentChips === 'function') renderLedgerPaymentChips();
    }
  }

  function addPaymentTypeField(tIdx) {
    if (!db.settings.paymentTypes[tIdx]) return;
    if (!db.settings.paymentTypes[tIdx].fields) db.settings.paymentTypes[tIdx].fields = [];
    db.settings.paymentTypes[tIdx].fields.push({
      id: 'fld_' + Date.now() + '_' + Math.floor(Math.random()*100),
      label: '',
      placeholder: ''
    });
    renderPaymentTypesSettings();
    if (typeof renderSalePaymentDetailsBox === 'function') renderSalePaymentDetailsBox();
    if (typeof renderPurPaymentDetailsBox === 'function') renderPurPaymentDetailsBox();
    if (typeof renderLedgerPaymentDetailsBox === 'function') renderLedgerPaymentDetailsBox();
  }

  function removePaymentTypeField(tIdx, fIdx) {
    if (!db.settings.paymentTypes[tIdx] || !db.settings.paymentTypes[tIdx].fields) return;
    db.settings.paymentTypes[tIdx].fields.splice(fIdx, 1);
    renderPaymentTypesSettings();
    if (typeof renderSalePaymentDetailsBox === 'function') renderSalePaymentDetailsBox();
    if (typeof renderPurPaymentDetailsBox === 'function') renderPurPaymentDetailsBox();
    if (typeof renderLedgerPaymentDetailsBox === 'function') renderLedgerPaymentDetailsBox();
  }

  function updatePaymentTypeField(tIdx, fIdx, prop, val) {
    if (!db.settings.paymentTypes[tIdx] || !db.settings.paymentTypes[tIdx].fields || !db.settings.paymentTypes[tIdx].fields[fIdx]) return;
    db.settings.paymentTypes[tIdx].fields[fIdx][prop] = val;
    if (typeof renderSalePaymentDetailsBox === 'function') renderSalePaymentDetailsBox();
    if (typeof renderPurPaymentDetailsBox === 'function') renderPurPaymentDetailsBox();
    if (typeof renderLedgerPaymentDetailsBox === 'function') renderLedgerPaymentDetailsBox();
  }

  var SOCIAL_TYPES = [
    { id: 'telegram', name: 'تلگرام', nameEn: 'Telegram', icon: 'fab fa-telegram', prefix: 'https://t.me/' },
    { id: 'eitaa', name: 'ایتا', nameEn: 'Eitaa', icon: 'fas fa-comments', prefix: 'https://eitaa.com/' },
    { id: 'instagram', name: 'اینستاگرام', nameEn: 'Instagram', icon: 'fab fa-instagram', prefix: 'https://instagram.com/' },
    { id: 'whatsapp', name: 'واتساپ', nameEn: 'WhatsApp', icon: 'fab fa-whatsapp', prefix: 'https://wa.me/' },
    { id: 'rubika', name: 'روبیکا', nameEn: 'Rubika', icon: 'fas fa-comment-alt', prefix: 'https://rubika.ir/' },
    { id: 'email', name: 'ایمیل', nameEn: 'Email', icon: 'fas fa-envelope', prefix: 'mailto:' },
    { id: 'website', name: 'سایت', nameEn: 'Website', icon: 'fas fa-globe', prefix: 'https://' }
  ];

  function getSocialInfo(typeId) {
    const isEn = (currentLang === 'en');
    const found = SOCIAL_TYPES.find(t => t.id === typeId) || SOCIAL_TYPES[0];
    return Object.assign({}, found, { name: isEn ? found.nameEn : found.name });
  }

  function handleLogoFileChange(e) {
    var file = e && e.target && e.target.files ? e.target.files[0] : null;
    var labelEl = document.getElementById('logo-file-label');
    if (file) {
      if (labelEl) labelEl.innerText = file.name;
      uploadLogo(file);
    }
  }

  function handleRestoreFileChange(e) {
    var inputEl = e && e.target ? e.target : document.getElementById('restore-file-input');
    var file = inputEl && inputEl.files ? inputEl.files[0] : null;
    var labelEl = document.getElementById('restore-file-label');
    var statusEl = document.getElementById('restore-file-status');
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;

    if (file) {
      if (labelEl) labelEl.innerText = file.name;
      if (statusEl) statusEl.innerText = (isEn ? 'Selected file: ' : 'فایل انتخاب‌شده: ') + file.name;
      restoreBackup(file, function() {
        if (inputEl) inputEl.value = '';
        if (labelEl) labelEl.innerText = dict['choose_file'] || (isEn ? 'Choose File' : 'انتخاب فایل');
      });
    } else {
      if (statusEl) statusEl.innerText = '';
    }
  }

  function loadSettingsToUI() {
    syncBuiltinPaymentTypesLanguage();
    ensureProductUnitsInitialized();
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    if (document.getElementById('cfg-title')) document.getElementById('cfg-title').value = db.settings.title || '';
    if (document.getElementById('cfg-subtitle')) document.getElementById('cfg-subtitle').value = db.settings.subtitle || '';
    if (document.getElementById('logo-file-label')) document.getElementById('logo-file-label').innerText = dict['choose_file'] || 'Choose File';
    if (document.getElementById('restore-file-label')) document.getElementById('restore-file-label').innerText = dict['choose_file'] || 'Choose File';
    if (document.getElementById('restore-file-status')) document.getElementById('restore-file-status').innerText = '';

    var cfgFa = document.getElementById('cfg-lang-fa');
    var cfgEn = document.getElementById('cfg-lang-en');
    if (cfgFa) cfgFa.classList.toggle('active', currentLang === 'fa');
    if (cfgEn) cfgEn.classList.toggle('active', currentLang === 'en');

    renderPaymentTypesSettings();
    renderUnitsSettings();

    var bList = document.getElementById('bank-accounts-list');
    if (bList) {
      bList.innerHTML = '';
      (db.settings.banks || []).forEach(b => addBankInputRow(b.bankName, b.cardNumber, b.iban, b.enabled));
      if (bList.children.length === 0) addBankInputRow('', '', '', false);
    }

    var cList = document.getElementById('crypto-addresses-list');
    if (cList) {
      cList.innerHTML = '';
      (db.settings.cryptos || []).forEach(c => addCryptoAddressRow(c.coinName, c.walletAddress, c.enabled));
      if (cList.children.length === 0) addCryptoAddressRow('', '', false);
    }

    var pList = document.getElementById('store-phones-list');
    if (pList) {
      pList.innerHTML = '';
      (db.settings.phones || []).forEach(p => addStorePhoneRow(p.number, p.enabled));
      if (pList.children.length === 0) addStorePhoneRow('', false);
    }

    var aList = document.getElementById('store-addresses-standalone-list');
    if (aList) {
      aList.innerHTML = '';
      (db.settings.standaloneAddresses || []).forEach(a => addStoreStandaloneAddressRow(a.text, a.enabled));
      if (aList.children.length === 0) addStoreStandaloneAddressRow('', false);
    }

    var sList = document.getElementById('store-socials-list');
    if (sList) {
      sList.innerHTML = '';
      (db.settings.socials || []).forEach(s => addStoreSocialRow(s.type, s.name, s.link, s.enabled));
      if (sList.children.length === 0) addStoreSocialRow('telegram', isEn ? 'Telegram' : 'تلگرام', '', false);
    }
  }

  function addBankInputRow(bankName, cardNum, iban, enabled) {
    const isEn = (currentLang === 'en');
    var listEl = document.getElementById('bank-accounts-list');
    if (!listEl) return;
    var div = document.createElement('div'); div.className = 'bank-account-row';
    div.innerHTML = '<div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">' +
        '<input type="checkbox" class="bank-enabled" style="width:18px; height:18px; accent-color:var(--primary);" '+(enabled?'checked':'')+'>' +
        '<span style="font-size:0.8rem; font-weight:bold; color:var(--primary);">'+(isEn?'Show in invoice':'نمایش در فاکتور')+'</span>' +
        '<button class="btn btn-danger btn-sm" type="button" style="margin-right:auto;" onclick="this.closest(\'.bank-account-row\').remove()"><i class="fas fa-trash"></i></button>' +
      '</div>' +
      '<div class="row-2" style="margin-bottom:6px;"><input type="text" class="form-input bank-name" value="'+escHtml(bankName||'')+'" placeholder="'+(isEn?'Bank name (e.g. Melli)':'نام بانک (مثلاً: ملت)')+'"><input type="text" class="form-input bank-card" value="'+escHtml(cardNum||'')+'" placeholder="'+(isEn?'16-digit card number':'شماره کارت ۱۶ رقمی')+'"></div>' +
      '<input type="text" class="form-input bank-iban" value="'+escHtml(iban||'')+'" placeholder="'+(isEn?'IBAN (e.g. IR...)':'شماره شبا (IR...)')+'">';
    listEl.appendChild(div);
  }

  function addCryptoAddressRow(coinName, address, enabled) {
    const isEn = (currentLang === 'en');
    var listEl = document.getElementById('crypto-addresses-list');
    if (!listEl) return;
    var div = document.createElement('div'); div.className = 'bank-account-row';
    div.innerHTML = '<div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">' +
        '<input type="checkbox" class="crypto-enabled" style="width:18px; height:18px; accent-color:var(--primary);" '+(enabled?'checked':'')+'>' +
        '<span style="font-size:0.8rem; font-weight:bold; color:var(--primary);">'+(isEn?'Show in invoice':'نمایش در فاکتور')+'</span>' +
        '<button class="btn btn-danger btn-sm" type="button" style="margin-right:auto;" onclick="this.closest(\'.bank-account-row\').remove()"><i class="fas fa-trash"></i></button>' +
      '</div>' +
      '<div class="row-2" style="margin-bottom:6px;"><input type="text" class="form-input crypto-coin" value="'+escHtml(coinName||'')+'" placeholder="'+(isEn?'Coin/Network (e.g. USDT TRC20)':'نام رمزارز / شبکه (مثلاً: USDT TRC20)')+'"></div>' +
      '<input type="text" class="form-input crypto-addr" value="'+escHtml(address||'')+'" placeholder="'+(isEn?'Wallet address (e.g. T...)':'آدرس کیف‌پول رمزارز (مثلاً: T...)')+'" style="font-family:monospace;">';
    listEl.appendChild(div);
  }

  function addStorePhoneRow(num, enabled) {
    const isEn = (currentLang === 'en');
    var listEl = document.getElementById('store-phones-list');
    if (!listEl) return;
    var div = document.createElement('div'); div.className = 'input-row-group';
    div.innerHTML = '<input type="checkbox" class="phone-enabled" style="width:18px; height:18px; accent-color:var(--primary);" '+(enabled?'checked':'')+'>' +
      '<input type="text" class="form-input store-phone-num" value="'+escHtml(num||'')+'" placeholder="'+(isEn?'Phone number (e.g. 0912...)':'شماره تماس (مثلاً: ۰۹۱۲...)')+'" style="flex:2;">' +
      '<button class="btn btn-danger btn-sm" type="button" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>';
    listEl.appendChild(div);
  }

  function addStoreStandaloneAddressRow(addrText, enabled) {
    const isEn = (currentLang === 'en');
    var listEl = document.getElementById('store-addresses-standalone-list');
    if (!listEl) return;
    var div = document.createElement('div'); div.className = 'bank-account-row';
    div.innerHTML = '<div style="display:flex; align-items:center; gap:8px; margin-bottom:6px;">' +
        '<input type="checkbox" class="standalone-addr-enabled" style="width:18px; height:18px; accent-color:var(--primary);" '+(enabled?'checked':'')+'>' +
        '<span style="font-size:0.8rem; font-weight:bold; color:var(--primary);">'+(isEn?'Show in invoice':'نمایش در فاکتور')+'</span>' +
        '<button class="btn btn-danger btn-sm" type="button" style="margin-right:auto;" onclick="this.closest(\'.bank-account-row\').remove()"><i class="fas fa-trash"></i></button>' +
      '</div>' +
      '<input type="text" class="form-input standalone-addr-text" value="'+escHtml(addrText||'')+'" placeholder="'+(isEn?'Full store address...':'آدرس کامل فروشگاه...')+'">';
    listEl.appendChild(div);
  }

  function addStoreSocialRow(type, name, link, enabled) {
    const isEn = (currentLang === 'en');
    var listEl = document.getElementById('store-socials-list');
    if (!listEl) return;
    var div = document.createElement('div'); div.className = 'bank-account-row';
    var selHtml = '<select class="form-select social-type" style="flex:1; margin-bottom:6px;" onchange="onSocialTypeChange(this)">';
    SOCIAL_TYPES.forEach(t => {
      var tLbl = isEn ? t.nameEn : t.name;
      selHtml += '<option value="'+escHtml(t.id)+'" '+(type===t.id?'selected':'')+'>'+escHtml(tLbl)+'</option>';
    });
    selHtml += '</select>';
    var defaultName = name || (getSocialInfo(type || 'telegram').name);

    div.innerHTML = '<div style="display:flex; align-items:center; gap:8px; margin-bottom:8px;">' +
        '<input type="checkbox" class="social-enabled" style="width:18px; height:18px; accent-color:var(--primary);" '+(enabled?'checked':'')+'>' +
        '<span style="font-size:0.8rem; font-weight:bold; color:var(--primary);">'+(isEn?'Show in invoice':'نمایش در فاکتور')+'</span>' +
        '<button class="btn btn-danger btn-sm" type="button" style="margin-right:auto;" onclick="this.closest(\'.bank-account-row\').remove()"><i class="fas fa-trash"></i></button>' +
      '</div>' +
      '<div class="row-2" style="margin-bottom:6px;">' + selHtml + '<input type="text" class="form-input social-name" value="'+escHtml(defaultName)+'" placeholder="'+(isEn?'Display title':'عنوان نمایشی')+'" style="flex:1.2;"></div>' +
      '<input type="text" class="form-input social-link" value="'+escHtml(link||'')+'" placeholder="'+(isEn?'ID or link (e.g. myshop)':'شناسه یا لینک (مثلاً: myshop)')+'">';
    listEl.appendChild(div);
  }

  function onSocialTypeChange(sel) {
    var row = sel.closest('.bank-account-row');
    var info = getSocialInfo(sel.value);
    var nameInp = row ? row.querySelector('.social-name') : null;
    if (nameInp) nameInp.value = info.name;
  }

  function uploadLogo(fileOrEvent) {
    var f = null;
    if (fileOrEvent && fileOrEvent.target && fileOrEvent.target.files) {
      f = fileOrEvent.target.files[0];
    } else if (fileOrEvent) {
      f = fileOrEvent;
    }
    if (!f) return;
    var r = new FileReader();
    r.onload = function(evt) {
      db.settings.logo = evt.target.result;
      saveDb();
    };
    r.readAsDataURL(f);
  }

  function saveSettings() {
    const isEn = (currentLang === 'en');
    try {
      if (document.activeElement && typeof document.activeElement.blur === 'function') {
        document.activeElement.blur();
      }

      if (!db.settings) db.settings = {};

      var titleInp = document.getElementById('cfg-title');
      var subtitleInp = document.getElementById('cfg-subtitle');
      if (titleInp) db.settings.title = titleInp.value;
      if (subtitleInp) db.settings.subtitle = subtitleInp.value;

      collectUnitsFromSettingsDom();

      var ptCards = document.querySelectorAll('#payment-types-settings-list .card');
      if (ptCards.length > 0) {
        var updatedTypes = [];
        ptCards.forEach((card, idx) => {
          var origPt = (db.settings.paymentTypes && db.settings.paymentTypes[idx]) ? db.settings.paymentTypes[idx] : { id: 'pt_' + Date.now() + '_' + idx, fields: [] };
          var ptNameInp = card.querySelector('.pt-name-inp');
          var ptName = ptNameInp ? ptNameInp.value.trim() : '';

          var fieldRows = card.querySelectorAll('.input-row-group');
          var ptFields = [];
          fieldRows.forEach((fRow, fIdx) => {
            var fLblInp = fRow.querySelector('.pt-field-label');
            var fPhInp = fRow.querySelector('.pt-field-ph');
            var origField = (origPt.fields && origPt.fields[fIdx]) ? origPt.fields[fIdx] : { id: 'fld_' + Date.now() + '_' + fIdx };
            var lblVal = fLblInp ? fLblInp.value.trim() : '';
            var phVal = fPhInp ? fPhInp.value.trim() : '';
            if (fLblInp || fPhInp) {
              ptFields.push({
                id: origField.id,
                label: lblVal,
                placeholder: phVal
              });
            }
          });

          if (ptNameInp) {
            updatedTypes.push({
              id: origPt.id,
              name: ptName,
              fields: ptFields
            });
          }
        });
        if (updatedTypes.length > 0) {
          db.settings.paymentTypes = updatedTypes;
        }
      }

      var bankRows = document.querySelectorAll('#bank-accounts-list .bank-account-row');
      if (bankRows.length > 0) {
        var banks = [];
        bankRows.forEach(r => {
          var bn = (r.querySelector('.bank-name')?.value || '').trim();
          var bc = (r.querySelector('.bank-card')?.value || '').trim();
          var bi = (r.querySelector('.bank-iban')?.value || '').trim();
          var en = !!r.querySelector('.bank-enabled')?.checked;
          if(bn || bc || bi) banks.push({ bankName: bn, cardNumber: bc, iban: bi, enabled: en });
        });
        db.settings.banks = banks;
      }

      var cryptoRows = document.querySelectorAll('#crypto-addresses-list .bank-account-row');
      if (cryptoRows.length > 0) {
        var cryptos = [];
        cryptoRows.forEach(r => {
          var coin = (r.querySelector('.crypto-coin')?.value || '').trim();
          var addr = (r.querySelector('.crypto-addr')?.value || '').trim();
          var en = !!r.querySelector('.crypto-enabled')?.checked;
          if(coin || addr) cryptos.push({ coinName: coin, walletAddress: addr, enabled: en });
        });
        db.settings.cryptos = cryptos;
      }

      var phoneRows = document.querySelectorAll('#store-phones-list .input-row-group');
      if (phoneRows.length > 0) {
        var phones = [];
        phoneRows.forEach(r => {
          var num = (r.querySelector('.store-phone-num')?.value || '').trim();
          var en = !!r.querySelector('.phone-enabled')?.checked;
          if(num) phones.push({ number: num, enabled: en });
        });
        db.settings.phones = phones;
      }

      var addrRows = document.querySelectorAll('#store-addresses-standalone-list .bank-account-row');
      if (addrRows.length > 0) {
        var sAddrs = [];
        addrRows.forEach(r => {
          var txt = (r.querySelector('.standalone-addr-text')?.value || '').trim();
          var en = !!r.querySelector('.standalone-addr-enabled')?.checked;
          if(txt) sAddrs.push({ text: txt, enabled: en });
        });
        db.settings.standaloneAddresses = sAddrs;
      }

      var socialRows = document.querySelectorAll('#store-socials-list .bank-account-row');
      if (socialRows.length > 0) {
        var socials = [];
        socialRows.forEach(r => {
          var sType = r.querySelector('.social-type')?.value || 'telegram';
          var sName = (r.querySelector('.social-name')?.value || '').trim();
          var sLink = (r.querySelector('.social-link')?.value || '').trim();
          var en = !!r.querySelector('.social-enabled')?.checked;
          if(sName || sLink) {
            var finalLink = sLink;
            var info = getSocialInfo(sType);
            if (sLink !== '' && !sLink.startsWith('http') && !sLink.startsWith('mailto:')) {
              finalLink = info.prefix + sLink.replace(/^@/, '');
            }
            socials.push({ type: sType, name: sName || info.name, link: finalLink, enabled: en });
          }
        });
        db.settings.socials = socials;
      }

      if (typeof saveDb === 'function') saveDb();
      renderUnitsSettings();
      if (typeof refreshUnitSelectors === 'function') refreshUnitSelectors();
      if (typeof renderSalePaymentChips === 'function') renderSalePaymentChips();
      if (typeof renderPurPaymentChips === 'function') renderPurPaymentChips();
      if (typeof renderLedgerPaymentChips === 'function') renderLedgerPaymentChips();
      alert(isEn ? 'All settings saved successfully.' : 'تمام تنظیمات با موفقیت ذخیره شد.');
    } catch (err) {
      alert((isEn ? 'Error saving settings: ' : 'خطا در ذخیره تنظیمات: ') + (err && err.message ? err.message : err));
    }
  }

  function exportBackup() {
    var dataStr = JSON.stringify(db, null, 2);
    var blob = new Blob([dataStr], {type: "application/json"});
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a'); a.href = url; a.download = "frooshyar_backup_" + getTodayDateStr().replace(/[/-]/g,'') + ".json";
    a.click(); URL.revokeObjectURL(url);
    _markBackupDone();
  }

  // ==========================================================
  // یادآوری پشتیبان‌گیری
  // - زمان آخرین پشتیبان ثبت می‌شود و در بخش تنظیمات (زیر دکمه پشتیبان) نمایش داده می‌شود.
  // - اگر اطلاعاتی در برنامه باشد و بیش از ۷ روز از آخرین پشتیبان گذشته باشد (یا هرگز نگرفته باشید)،
  //   هنگام باز کردن برنامه یک یادآوری نمایش داده می‌شود. «بعداً» یادآوری را ۱ روز عقب می‌اندازد.
  // ==========================================================
  var BACKUP_LAST_KEY = 'frooshyar_last_backup_v1';
  var BACKUP_SNOOZE_KEY = 'frooshyar_backup_snooze_v1';
  var BACKUP_INTERVAL_DAYS = 7;
  var DAY_MS = 24 * 60 * 60 * 1000;

  function _bkGet(key) { try { var v = parseInt(localStorage.getItem(key), 10); return isNaN(v) ? 0 : v; } catch (e) { return 0; } }
  function _bkSet(key, val) { try { localStorage.setItem(key, String(val)); } catch (e) {} }

  function _markBackupDone() {
    _bkSet(BACKUP_LAST_KEY, Date.now());
    _bkSet(BACKUP_SNOOZE_KEY, 0);
    var banner = document.getElementById('backup-reminder-banner');
    if (banner) banner.remove();
    updateBackupInfoLine();
  }

  function _formatBackupDate(ts) {
    var d = new Date(ts);
    if (currentLang === 'en') return d.toISOString().slice(0, 10);
    var j = gregorianToJalaali(d.getFullYear(), d.getMonth() + 1, d.getDate());
    return toPersianDigits(j.jy + '/' + String(j.jm).padStart(2, '0') + '/' + String(j.jd).padStart(2, '0'));
  }

  function _appHasData() {
    return ((db.sales || []).length + (db.purchases || []).length + (db.products || []).length +
            (db.customers || []).length + (db.suppliers || []).length + (db.expenses || []).length) > 0;
  }

  // نمایش «آخرین پشتیبان» زیر دکمه پشتیبان‌گیری در تنظیمات
  function updateBackupInfoLine() {
    try {
      var btn = document.querySelector('[onclick="exportBackup()"]');
      if (!btn || !btn.parentNode) return;
      var line = document.getElementById('backup-last-info');
      if (!line) {
        line = document.createElement('div');
        line.id = 'backup-last-info';
        line.style.cssText = 'font-size:0.78rem; margin:-2px 0 10px 0; color:var(--text-secondary);';
        btn.parentNode.insertBefore(line, btn.nextSibling);
      }
      var last = _bkGet(BACKUP_LAST_KEY);
      var isEn = (currentLang === 'en');
      if (!last) {
        line.textContent = isEn ? 'No backup taken yet.' : 'هنوز پشتیبانی گرفته نشده است.';
        line.style.color = '#b45309';
      } else {
        var days = Math.floor((Date.now() - last) / DAY_MS);
        line.textContent = (isEn ? 'Last backup: ' : 'آخرین پشتیبان: ') + _formatBackupDate(last) +
          (isEn ? ' (' + days + ' day(s) ago)' : ' (' + toPersianDigits(days) + ' روز پیش)');
        line.style.color = days >= BACKUP_INTERVAL_DAYS ? '#b45309' : 'var(--text-secondary)';
      }
    } catch (e) { console.error(e); }
  }

  function _backupReminderDue() {
    if (!_appHasData()) return false;
    var now = Date.now();
    if (_bkGet(BACKUP_SNOOZE_KEY) > now) return false;
    var last = _bkGet(BACKUP_LAST_KEY);
    return !last || (now - last) >= BACKUP_INTERVAL_DAYS * DAY_MS;
  }

  function checkBackupReminder() {
    try {
      updateBackupInfoLine();
      if (!_backupReminderDue() || document.getElementById('backup-reminder-banner')) return;
      var isEn = (currentLang === 'en');
      var last = _bkGet(BACKUP_LAST_KEY);
      var msg = !last
        ? (isEn ? 'You have not taken a backup yet. Your data lives only in this browser and can be lost.'
                : 'هنوز از اطلاعاتتان پشتیبان نگرفته‌اید. اطلاعات فقط داخل همین مرورگر است و ممکن است از بین برود.')
        : (isEn ? 'Your last backup is ' + Math.floor((Date.now() - last) / DAY_MS) + ' days old.'
                : 'آخرین پشتیبان شما ' + toPersianDigits(Math.floor((Date.now() - last) / DAY_MS)) + ' روز پیش بوده است.');
      var box = document.createElement('div');
      box.id = 'backup-reminder-banner';
      box.setAttribute('dir', isEn ? 'ltr' : 'rtl');
      box.style.cssText = 'position:fixed; top:8px; left:8px; right:8px; max-width:520px; margin:0 auto; z-index:9998;' +
        'background:#fff7ed; border:1px solid #fdba74; color:#7c2d12; border-radius:12px; padding:12px 14px;' +
        'box-shadow:0 6px 18px rgba(0,0,0,0.18); font-size:0.85rem; line-height:1.7;';
      var txt = document.createElement('div');
      txt.style.cssText = 'font-weight:700; margin-bottom:8px;';
      txt.textContent = '💾 ' + msg;
      var row = document.createElement('div');
      row.style.cssText = 'display:flex; gap:8px;';
      var b1 = document.createElement('button');
      b1.type = 'button'; b1.className = 'btn btn-warning btn-sm';
      b1.style.cssText = 'flex:1; font-weight:700;';
      b1.textContent = isEn ? 'Backup now' : 'پشتیبان‌گیری همین حالا';
      b1.onclick = function() { exportBackup(); };
      var b2 = document.createElement('button');
      b2.type = 'button'; b2.className = 'btn btn-sm';
      b2.style.cssText = 'flex:0 0 auto; background:#fff; border:1px solid #fdba74; color:#7c2d12;';
      b2.textContent = isEn ? 'Later' : 'بعداً';
      b2.onclick = function() { _bkSet(BACKUP_SNOOZE_KEY, Date.now() + DAY_MS); box.remove(); };
      row.appendChild(b1); row.appendChild(b2);
      box.appendChild(txt); box.appendChild(row);
      document.body.appendChild(box);
    } catch (e) { console.error(e); }
  }
  window.checkBackupReminder = checkBackupReminder;
  window.updateBackupInfoLine = updateBackupInfoLine;

  // پاک‌سازی فایل پشتیبان: حذف کاراکترهای < و > (جلوگیری از تزریق کد) و بررسی عکس‌های داخل فایل
  function _sanitizeImported(v, depth) {
    depth = depth || 0;
    if (depth > 30) return null;
    if (typeof v === 'string') {
      if (/^data:image\//i.test(v)) {
        return /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+\/=]+$/i.test(v) ? v : '';
      }
      return v.replace(/</g, '\uFF1C').replace(/>/g, '\uFF1E');
    }
    if (Array.isArray(v)) return v.map(function(x) { return _sanitizeImported(x, depth + 1); });
    if (v && typeof v === 'object') {
      var out = {};
      Object.keys(v).forEach(function(k) {
        if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
        out[k] = _sanitizeImported(v[k], depth + 1);
      });
      return out;
    }
    return v;
  }

  function restoreBackup(fileOrEvent, onDone) {
    const isEn = (currentLang === 'en');
    var f = null;
    if (fileOrEvent && fileOrEvent.target && fileOrEvent.target.files) {
      f = fileOrEvent.target.files[0];
    } else if (fileOrEvent instanceof File || (fileOrEvent && typeof fileOrEvent.text === 'function')) {
      f = fileOrEvent;
    } else {
      var inp = document.getElementById('restore-file-input');
      if (inp && inp.files) f = inp.files[0];
    }

    if (!f) {
      if (typeof onDone === 'function') onDone();
      return;
    }

    var r = new FileReader();
    r.onload = function(evt) {
      try {
        var parsed = JSON.parse(evt.target.result);
        var knownKeys = ['products', 'sales', 'purchases', 'expenses', 'customers', 'suppliers', 'ledgerTransactions', 'settings'];
        var looksLikeBackup = parsed && typeof parsed === 'object' && !Array.isArray(parsed) &&
          knownKeys.some(function(k) { return parsed[k] !== undefined; });
        if (looksLikeBackup) {
          ['products', 'sales', 'purchases', 'expenses', 'customers', 'suppliers', 'ledgerTransactions'].forEach(function(k) {
            if (parsed[k] !== undefined && !Array.isArray(parsed[k])) looksLikeBackup = false;
          });
        }
        if (!looksLikeBackup) {
          alert(isEn ? 'Invalid backup file' : 'فایل پشتیبان نامعتبر است');
          if (typeof onDone === 'function') onDone();
          return;
        }
        if (!confirm(isEn
          ? 'Restoring will replace your current data with the backup file. Continue?'
          : 'با بازیابی، اطلاعات فعلی شما با اطلاعات فایل پشتیبان جایگزین می‌شود. ادامه می‌دهید؟')) {
          if (typeof onDone === 'function') onDone();
          return;
        }
        parsed = _sanitizeImported(parsed);
        var prevDb = db;

        var mergedSettings = Object.assign({}, db.settings || {}, parsed.settings || {});
        db = Object.assign({}, db, parsed, { settings: mergedSettings });
        // شمارنده‌های شماره فاکتور فقط از خود فایل پشتیبان گرفته شود (نه از اطلاعات فعلی)
        db.counters = (parsed.counters && typeof parsed.counters === 'object') ? parsed.counters : {};
        db.proformas = Array.isArray(parsed.proformas) ? parsed.proformas : [];

        if (!Array.isArray(db.settings.paymentTypes) || db.settings.paymentTypes.length === 0) {
          db.settings.paymentTypes = JSON.parse(JSON.stringify(getDefaultPaymentTypes()));
        }
        if (!Array.isArray(db.settings.productUnits)) {
          db.settings.productUnits = getDefaultProductUnits();
        }
        if (!Array.isArray(db.settings.banks)) db.settings.banks = [];
        if (!Array.isArray(db.settings.cryptos)) db.settings.cryptos = [];
        if (!Array.isArray(db.settings.phones)) db.settings.phones = [];
        if (!Array.isArray(db.settings.standaloneAddresses)) db.settings.standaloneAddresses = [];
        if (!Array.isArray(db.settings.socials)) db.settings.socials = [];
        if (!Array.isArray(db.products)) db.products = [];
        if (!Array.isArray(db.sales)) db.sales = [];
        if (!Array.isArray(db.purchases)) db.purchases = [];
        if (!Array.isArray(db.expenses)) db.expenses = [];
        if (!Array.isArray(db.customers)) db.customers = [];
        if (!Array.isArray(db.suppliers)) db.suppliers = [];
        if (!Array.isArray(db.ledgerTransactions)) db.ledgerTransactions = [];
        if (!Array.isArray(db.customProductCategories)) db.customProductCategories = [];
        if (!Array.isArray(db.deletedProductCategories)) db.deletedProductCategories = [];
        if (!Array.isArray(db.customExpenseCategories)) db.customExpenseCategories = [];
        if (!Array.isArray(db.deletedExpenseCategories)) db.deletedExpenseCategories = [];

        if (typeof recalculateAllBalances === 'function') recalculateAllBalances();
        saveDb();
        loadSettingsToUI();
        if (typeof populateSelects === 'function') populateSelects();
        if (typeof renderReports === 'function') renderReports();

        alert(isEn ? 'Backup restored successfully.' : 'اطلاعات پشتیبان با موفقیت بازیابی شد.');
      } catch (err) {
        if (typeof prevDb !== 'undefined' && prevDb) db = prevDb;
        alert(isEn ? 'Invalid backup file' : 'فایل پشتیبان نامعتبر است');
      } finally {
        if (typeof onDone === 'function') onDone();
      }
    };
    r.onerror = function() {
      alert(isEn ? 'Error reading backup file' : 'خطا در خواندن فایل پشتیبان');
      if (typeof onDone === 'function') onDone();
    };
    r.readAsText(f);
  }

  function resetAppData() {
    const isEn = (currentLang === 'en');
    if(confirm(isEn ? 'Warning: All invoices, products, and customers will be deleted! Continue?' : 'هشدار: تمام فاکتورها، کالاها و مشتریان حذف خواهند شد! ادامه می‌دهید؟')) {
      var _afterReset = function() { location.reload(); };
      if (typeof clearAllStoredData === 'function') {
        clearAllStoredData().then(_afterReset, _afterReset);
      } else {
        localStorage.removeItem(STORAGE_KEY);
        _afterReset();
      }
    }
  }

  var calYear, calMonth;

  function _normalizeDateKey(raw) {
    if (!raw && raw !== 0) return '';
    var s = String(raw).trim()
      .replace(/[۰-۹]/g, function(d) { return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); })
      .replace(/[٠-٩]/g, function(d) { return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); });
    var parts = s.split(/[\/\-]/).map(function(p) { return parseInt(p, 10); });
    if (parts.length === 3 && !parts.some(isNaN)) {
      return parts[0] + '-' + parts[1] + '-' + parts[2];
    }
    return s;
  }

  function _isJalaaliLeap(jy) {
    var mod = ((parseInt(jy, 10) % 33) + 33) % 33;
    return [1, 5, 9, 13, 17, 22, 26, 30].indexOf(mod) !== -1;
  }

  function _getDaysInMonth(year, month, isEn) {
    if (isEn) {
      return new Date(year, month, 0).getDate();
    }
    if (month >= 1 && month <= 6) return 31;
    if (month >= 7 && month <= 11) return 30;
    if (month === 12) return _isJalaaliLeap(year) ? 30 : 29;
    return 30;
  }

  function _getStartWeekdayOffset(year, month, isEn) {
    if (isEn) {
      return new Date(year, month - 1, 1).getDay();
    }
    var g = _jalaaliToGregorian(year, month, 1);
    var gDay = new Date(g.gy, g.gm - 1, g.gd).getDay();
    return (gDay + 1) % 7;
  }

  function initCalendar() {
    const isEn = (currentLang === 'en');
    if (isEn) {
      var now = new Date();
      calYear = now.getFullYear();
      calMonth = now.getMonth() + 1;
    } else {
      var j = (typeof getTodayJalaali === 'function') ? getTodayJalaali() : { jy: 1405, jm: 9, jd: 6 };
      calYear = j.jy;
      calMonth = j.jm;
    }
    renderCalendarGrid();
  }

  function changeCalMonth(delta) {
    calMonth += delta;
    if(calMonth > 12) { calMonth = 1; calYear++; }
    if(calMonth < 1) { calMonth = 12; calYear--; }
    renderCalendarGrid();
  }

  function renderCalendarGrid() {
    const isEn = (currentLang === 'en');
    var titleElem = document.getElementById('cal-month-title');
    if (isEn) {
      var enMonths = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      if(titleElem) titleElem.innerText = enMonths[calMonth - 1] + ' ' + calYear;
      var heads = document.getElementById('calendar-week-heads');
      if(heads) heads.innerHTML = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(w => '<div class="calendar-day-head">'+w+'</div>').join('');
    } else {
      var faMonths = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
      if(titleElem) titleElem.innerText = faMonths[calMonth - 1] + ' ' + calYear;
      var heads = document.getElementById('calendar-week-heads');
      if(heads) heads.innerHTML = ['ش','ی','د','س','چ','پ','ج'].map(w => '<div class="calendar-day-head">'+w+'</div>').join('');
    }

    var daysInMonth = _getDaysInMonth(calYear, calMonth, isEn);
    var offset = _getStartWeekdayOffset(calYear, calMonth, isEn);
    var grid = document.getElementById('calendar-days-grid');
    if(!grid) return;

    var html = '';
    for (var emptyIdx = 0; emptyIdx < offset; emptyIdx++) {
      html += '<div class="calendar-day calendar-day-empty" style="visibility:hidden; pointer-events:none;"></div>';
    }

    for(var d = 1; d <= daysInMonth; d++) {
      var dStr = isEn
        ? calYear + '-' + String(calMonth).padStart(2,'0') + '-' + String(d).padStart(2,'0')
        : calYear + '/' + String(calMonth).padStart(2,'0') + '/' + String(d).padStart(2,'0');
      var targetKey = _normalizeDateKey(dStr);
      var hasActivity =
        (db.sales || []).some(s => _normalizeDateKey(s.date) === targetKey) ||
        (db.purchases || []).some(p => _normalizeDateKey(p.date) === targetKey) ||
        (db.expenses || []).some(e => _normalizeDateKey(e.date) === targetKey);
      html += '<div class="calendar-day '+(hasActivity?'has-activity':'')+'" onclick="selectCalendarDay(\''+dStr+'\', this)">'+d+'</div>';
    }
    grid.innerHTML = html;
  }

  function selectCalendarDay(dStr, elem) {
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    document.querySelectorAll('.calendar-day:not(.calendar-day-empty)').forEach(el => el.classList.remove('selected'));
    if(elem) elem.classList.add('selected');

    var detailsDiv = document.getElementById('cal-day-details');
    detailsDiv.style.display = 'block';
    document.getElementById('cal-selected-date-title').innerText = (isEn ? 'Report for: ' : 'گزارش روز: ') + dStr;

    var targetKey = _normalizeDateKey(dStr);
    var daySales = (db.sales || []).filter(s => _normalizeDateKey(s.date) === targetKey);
    var dayPurchases = (db.purchases || []).filter(p => _normalizeDateKey(p.date) === targetKey);
    var dayExpenses = (db.expenses || []).filter(e => _normalizeDateKey(e.date) === targetKey);

    var sSum = daySales.reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var pSum = dayPurchases.reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var eSum = dayExpenses.reduce((a,b) => a + Number(b.amount || 0), 0);

    var accHtml = '';
    accHtml += '<div class="accordion-item"><div class="accordion-header" style="display:flex; justify-content:space-between; align-items:center; gap:10px;" onclick="toggleAccordion(this)"><span><i class="fas fa-receipt text-success"></i> '+(isEn?'Sales Invoices':'فاکتورهای فروش')+' ('+daySales.length+')</span><b style="white-space:nowrap;">'+_fmtSignedAmount(sSum)+' '+unitStr+'</b></div><div class="accordion-body">' + (daySales.map(s => '<div>• '+escHtml(s.customer)+' ('+_fmtSignedAmount(s.subtotal)+' '+unitStr+')</div>').join('') || (isEn?'No sales':'فروشی ثبت نشده')) + '</div></div>';
    accHtml += '<div class="accordion-item"><div class="accordion-header" style="display:flex; justify-content:space-between; align-items:center; gap:10px;" onclick="toggleAccordion(this)"><span><i class="fas fa-shopping-bag text-danger"></i> '+(isEn?'Purchase Invoices':'فاکتورهای خرید')+' ('+dayPurchases.length+')</span><b style="white-space:nowrap;">'+_fmtSignedAmount(pSum)+' '+unitStr+'</b></div><div class="accordion-body">' + (dayPurchases.map(p => '<div>• '+escHtml(p.supplier)+' ('+_fmtSignedAmount(p.subtotal)+' '+unitStr+')</div>').join('') || (isEn?'No purchases':'خریدی ثبت نشده')) + '</div></div>';
    accHtml += '<div class="accordion-item"><div class="accordion-header" style="display:flex; justify-content:space-between; align-items:center; gap:10px;" onclick="toggleAccordion(this)"><span><i class="fas fa-wallet text-warning"></i> '+(isEn?'Expenses':'هزینه‌ها')+' ('+dayExpenses.length+')</span><b style="white-space:nowrap;">'+_fmtSignedAmount(eSum)+' '+unitStr+'</b></div><div class="accordion-body">' + (dayExpenses.map(e => '<div>• '+escHtml(e.title)+' ('+_fmtSignedAmount(e.amount)+' '+unitStr+')</div>').join('') || (isEn?'No expenses':'هزینه‌ای ثبت نشده')) + '</div></div>';

    document.getElementById('cal-accordion-list').innerHTML = accHtml;
  }

  function toggleAccordion(headerEl) {
    var body = headerEl.nextElementSibling;
    if(!body) return;
    body.style.display = (body.style.display === 'block') ? 'none' : 'block';
  }

  function _fmtSignedAmount(val) {
    var n = Number(val || 0);
    if (isNaN(n)) n = 0;
    var formattedAbs = fmt(Math.abs(n));
    if (n < 0) {
      return '<span dir="ltr" style="unicode-bidi:isolate;">-' + formattedAbs + '</span>';
    }
    return formattedAbs;
  }

  function _fmtSignedPlain(val) {
    var n = Number(val || 0);
    if (isNaN(n)) n = 0;
    var formattedAbs = fmt(Math.abs(n));
    return n < 0 ? ('-' + formattedAbs) : formattedAbs;
  }

  function _jalaaliToGregorian(jy, jm, jd) {
    jy = parseInt(jy, 10);
    jm = parseInt(jm, 10);
    jd = parseInt(jd, 10);
    var gy;
    if (jy > 979) {
      gy = 1600;
      jy -= 979;
    } else {
      gy = 621;
    }
    var days = (365 * jy) +
      (parseInt(jy / 33, 10) * 8) +
      parseInt(((jy % 33) + 3) / 4, 10) +
      78 + jd +
      ((jm < 7) ? (jm - 1) * 31 : ((jm - 7) * 30) + 186);
    gy += 400 * parseInt(days / 146097, 10);
    days %= 146097;
    if (days > 36524) {
      gy += 100 * parseInt(--days / 36524, 10);
      days %= 36524;
      if (days >= 365) days++;
    }
    gy += 4 * parseInt(days / 1461, 10);
    days %= 1461;
    if (days > 365) {
      gy += parseInt((days - 1) / 365, 10);
      days = (days - 1) % 365;
    }
    var gd = days + 1;
    var sal_a = [0, 31, ((gy % 4 === 0 && gy % 100 !== 0) || (gy % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    var gm;
    for (gm = 0; gm < 13 && gd > sal_a[gm]; gm++) {
      gd -= sal_a[gm];
    }
    return { gy: gy, gm: gm, gd: gd };
  }

  function _parseDateToDayStart(rawDate) {
    if (!rawDate && rawDate !== 0) return null;

    if (typeof rawDate === 'number') {
      var dNum = new Date(rawDate);
      if (!isNaN(dNum.getTime())) {
        return new Date(dNum.getFullYear(), dNum.getMonth(), dNum.getDate()).getTime();
      }
    }

    var str = String(rawDate).trim().replace(/[۰-۹]/g, function(d) {
      return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    });

    var parts = str.split(/[\/\-]/).map(function(p) { return parseInt(p, 10); });
    if (parts.length === 3 && !parts.some(isNaN)) {
      var y = parts[0], m = parts[1], d = parts[2];

      if (y >= 1300 && y <= 1500) {
        var g = _jalaaliToGregorian(y, m, d);
        return new Date(g.gy, g.gm - 1, g.gd).getTime();
      }

      return new Date(y, m - 1, d).getTime();
    }

    var parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime();
    }

    return null;
  }

  function _filterItemsByPeriod(list, period) {
    if (!Array.isArray(list)) return [];
    if (!period || period === 'all') return list;

    var now = new Date();
    var todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    var todayStr = (typeof getTodayDateStr === 'function') ? getTodayDateStr() : '';

    return list.filter(function(item) {
      if (!item) return false;
      var itemDayStart = _parseDateToDayStart(item.date || item.timestamp || item.createdAt);

      if (period === 'today') {
        if (itemDayStart !== null) {
          return itemDayStart === todayStart;
        }
        return todayStr ? String(item.date || '').trim() === String(todayStr).trim() : true;
      }

      if (itemDayStart === null) return false;
      var diffDays = Math.round((todayStart - itemDayStart) / 86400000);

      if (period === '7days') return diffDays >= 0 && diffDays < 7;
      if (period === '30days') return diffDays >= 0 && diffDays < 30;
      return true;
    });
  }

  function _unlockScrollContainers(el) {
    var cur = el;
    var depth = 0;
    while (cur && cur !== document.body && cur !== document.documentElement && depth < 6) {
      cur.style.maxHeight = 'none';
      cur.style.height = 'auto';
      cur.style.overflow = 'visible';
      cur.style.overflowY = 'visible';
      cur = cur.parentElement;
      depth++;
    }
  }

  function renderReports() {
    var period = document.getElementById('report-period') ? document.getElementById('report-period').value : 'all';
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var qtyStr = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');

    var sales = _filterItemsByPeriod(db.sales || [], period);
    var purchases = _filterItemsByPeriod(db.purchases || [], period);
    var expenses = _filterItemsByPeriod(db.expenses || [], period);

    var sTotal = sales.reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var pTotal = purchases.reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var eTotal = expenses.reduce((a,b) => a + Number(b.amount || 0), 0);
    var grossProf = sales.reduce((a,b) => a + Number(b.profit || 0), 0);
    var netProf = grossProf - eTotal;

    var sumCardsHtml = '<div class="stat-box sales"><div class="value">'+_fmtSignedAmount(sTotal)+' '+unitStr+'</div><div class="label">'+(isEn?'Period Sales':'فروش دوره')+'</div></div>' +
      '<div class="stat-box expense"><div class="value">'+_fmtSignedAmount(pTotal)+' '+unitStr+'</div><div class="label">'+(isEn?'Period Purchases':'خرید دوره')+'</div></div>' +
      '<div class="stat-box profit"><div class="value">'+_fmtSignedAmount(netProf)+' '+unitStr+'</div><div class="label">'+(isEn?'Net Profit (After Expenses)':'سود خالص (پس از هزینه)')+'</div></div>' +
      '<div class="stat-box stock"><div class="value">'+_fmtSignedAmount(eTotal)+' '+unitStr+'</div><div class="label">'+(isEn?'Period Expenses':'هزینه‌های دوره')+'</div></div>';
    if(document.getElementById('reports-summary-cards')) document.getElementById('reports-summary-cards').innerHTML = sumCardsHtml;

    if(document.getElementById('reports-detail')) {
      document.getElementById('reports-detail').innerHTML = '<div class="list-row"><span>'+(isEn?'Sales Invoices Count:':'تعداد فاکتورهای فروش:')+'</span><b>'+sales.length+'</b></div>' +
        '<div class="list-row"><span>'+(isEn?'Purchase Invoices Count:':'تعداد فاکتورهای خرید:')+'</span><b>'+purchases.length+'</b></div>' +
        '<div class="list-row"><span>'+(isEn?'Gross Profit:':'سود ناخالص:')+'</span><b style="color:var(--success);">'+_fmtSignedAmount(grossProf)+' '+unitStr+'</b></div>' +
        '<div class="list-row"><span>'+(isEn?'Total Expenses:':'مجموع هزینه‌ها:')+'</span><b style="color:var(--danger);">'+_fmtSignedAmount(eTotal)+' '+unitStr+'</b></div>';
    }

    var maxVal = Math.max(Math.abs(sTotal), Math.abs(pTotal), Math.abs(eTotal), Math.abs(grossProf), 1);
    var chartHtml = '';
    var bars = [
      { label: isEn ? 'Sales' : 'فروش کل', val: sTotal, color: '#d81b60' },
      { label: isEn ? 'Purchases' : 'خرید کل', val: pTotal, color: '#e53935' },
      { label: isEn ? 'Expenses' : 'هزینه‌ها', val: eTotal, color: '#fb8c00' },
      { label: isEn ? 'Gross Profit' : 'سود ناخالص', val: grossProf, color: '#2e7d32' }
    ];
    bars.forEach(b => {
      var rawPct = Math.max(0, Math.min(100, Math.round((Math.max(0, Number(b.val || 0)) / maxVal) * 100)));
      chartHtml += '<div class="chart-bar-wrap">' +
        '<div class="chart-bar-label" style="display:flex; justify-content:space-between; align-items:center; gap:8px;">' +
          '<span>' + escHtml(b.label) + '</span>' +
          '<b>' + _fmtSignedAmount(b.val) + ' ' + unitStr + '</b>' +
        '</div>' +
        '<div dir="ltr" style="display:flex; align-items:center; gap:8px;">' +
          '<span style="flex-shrink:0; min-width:44px; text-align:right; font-size:0.8rem; font-weight:bold; color:' + b.color + '; unicode-bidi:isolate;">' + rawPct + '%</span>' +
          '<div class="chart-bar-bg" style="flex:1; min-width:0; overflow:hidden;">' +
            '<div class="chart-bar-fill" style="width:' + rawPct + '%; background:' + b.color + ';"></div>' +
          '</div>' +
        '</div>' +
      '</div>';
    });
    if(document.getElementById('financial-chart-view')) document.getElementById('financial-chart-view').innerHTML = chartHtml;

    var itemMap = {};
    sales.forEach(s => {
      (s.items || []).forEach(it => {
        if(!itemMap[it.name]) itemMap[it.name] = { name: it.name, qty: 0, amount: 0, unit: it.unit || qtyStr };
        itemMap[it.name].qty += Number(it.qty || 0);
        itemMap[it.name].amount += Number(it.qty || 0) * Number(it.unitPrice || 0);
      });
    });

    var allItems = Object.values(itemMap);
    var topByAmount = allItems.slice().sort((a,b) => b.amount - a.amount).slice(0, 10);
    var topByQty = allItems.slice().sort((a,b) => b.qty - a.qty).slice(0, 10);

    var emptyMsg = '<div style="text-align:center; color:#888; font-size:0.8rem; padding:10px;">' +
      (isEn ? 'No sales items recorded in this period' : 'آیتم فروخته‌شده‌ای در این بازه ثبت نشده است') +
    '</div>';

    var amountRowsHtml = '';
    topByAmount.forEach((it, idx) => {
      var unitLbl = it.unit || qtyStr;
      amountRowsHtml += '<div class="list-row"><span><b>' + (idx+1) + '. ' + escHtml(it.name) + '</b> <small style="color:var(--text-secondary);">(' + fmt(it.qty) + ' ' + unitLbl + ')</small></span><b style="color:var(--success);">' + _fmtSignedAmount(it.amount) + ' ' + unitStr + '</b></div>';
    });

    var qtyRowsHtml = '';
    topByQty.forEach((it, idx) => {
      var unitLbl = it.unit || qtyStr;
      qtyRowsHtml += '<div class="list-row"><span><b>' + (idx+1) + '. ' + escHtml(it.name) + '</b> <small style="color:var(--text-secondary);">(' + _fmtSignedAmount(it.amount) + ' ' + unitStr + ')</small></span><b style="color:var(--primary);">' + fmt(it.qty) + ' ' + unitLbl + '</b></div>';
    });

    var amountBoxEl = document.getElementById('top-selling-products-view');
    var qtyBoxEl = document.getElementById('top-selling-by-qty-view');

    if (amountBoxEl) {
      _unlockScrollContainers(amountBoxEl);
      if (qtyBoxEl) {
        _unlockScrollContainers(qtyBoxEl);
        amountBoxEl.innerHTML = amountRowsHtml || emptyMsg;
        qtyBoxEl.innerHTML = qtyRowsHtml || emptyMsg;
      } else {
        var amountBoxTitle = isEn ? 'Top Selling by Amount (Top 10)' : 'پرفروش‌ترین اقلام بر اساس مبلغ (تا ۱۰ قلم)';
        var qtyBoxTitle = isEn ? 'Top Selling by Quantity (Top 10)' : 'پرفروش‌ترین اقلام بر اساس تعداد (تا ۱۰ قلم)';

        amountBoxEl.innerHTML =
          '<div style="margin-bottom:14px; max-height:none; height:auto; overflow:visible;">' +
            '<div style="font-size:0.84rem; font-weight:bold; color:#1b5e20; background:#e8f5e9; border-right:3px solid #2e7d32; padding:6px 10px; border-radius:8px; margin-bottom:6px; display:flex; align-items:center; gap:6px;"><i class="fas fa-coins" style="color:#2e7d32;"></i> <span>' + amountBoxTitle + '</span></div>' +
            '<div style="border:1px solid #c8e6c9; border-radius:10px; max-height:none; height:auto; overflow:visible;">' + (amountRowsHtml || emptyMsg) + '</div>' +
          '</div>' +
          '<div style="max-height:none; height:auto; overflow:visible;">' +
            '<div style="font-size:0.84rem; font-weight:bold; color:#880e4f; background:#fce4ec; border-right:3px solid #d81b60; padding:6px 10px; border-radius:8px; margin-bottom:6px; display:flex; align-items:center; gap:6px;"><i class="fas fa-boxes" style="color:#d81b60;"></i> <span>' + qtyBoxTitle + '</span></div>' +
            '<div style="border:1px solid #f8bbd0; border-radius:10px; max-height:none; height:auto; overflow:visible;">' + (qtyRowsHtml || emptyMsg) + '</div>' +
          '</div>';
      }
    }
  }

  function shareReportsAsText() {
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var totSales = (db.sales || []).reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var totProfit = (db.sales || []).reduce((a,b) => a + Number(b.profit || 0), 0);
    var totExpense = (db.expenses || []).reduce((a,b) => a + Number(b.amount || 0), 0);
    var text = '📊 **' + (db.settings.title || (isEn ? 'Frooshyar' : 'فروش‌یار')) + '**\n' +
      (isEn ? '📈 **Financial Report**\n' : '📈 **گزارش مالی**\n') +
      '━━━━━━ • ✿ • ━━━━━━\n' +
      (isEn ? '💵 Total Sales: ' : '💵 فروش کل: ') + _fmtSignedPlain(totSales) + ' ' + unitStr + '\n' +
      (isEn ? '💰 Gross Profit: ' : '💰 سود ناخالص: ') + _fmtSignedPlain(totProfit) + ' ' + unitStr + '\n' +
      (isEn ? '💸 Total Expenses: ' : '💸 هزینه‌ها: ') + _fmtSignedPlain(totExpense) + ' ' + unitStr + '\n' +
      (isEn ? '✨ Net Profit: ' : '✨ سود خالص: ') + _fmtSignedPlain(totProfit - totExpense) + ' ' + unitStr;

    if(navigator.share) navigator.share({ text: text });
    else { navigator.clipboard.writeText(text); alert(isEn ? 'Report copied to clipboard!' : 'گزارش کپی شد!'); }
  }

  function renderAiAssistant() {
    var body = document.getElementById('ai-content-body');
    if(!body) return;
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var lowStock = (db.products || []).filter(p => Number(p.qty || 0) <= 5);
    var debtors = (db.customers || []).filter(c => Number(c.debt || 0) > 0);
    var totSales = (db.sales || []).reduce((a,b) => a + Number(b.subtotal || b.total || 0), 0);
    var totExpense = (db.expenses || []).reduce((a,b) => a + Number(b.amount || 0), 0);

    var html = '<div style="background:#f3e5f5; padding:10px; border-radius:10px; margin-bottom:10px;"><b><i class="fas fa-lightbulb text-warning"></i> '+(isEn?'Smart Store Analysis:':'تحلیل هوشمند فروشگاه:')+'</b><br>';
    if(lowStock.length > 0) {
      html += (isEn ? '• ⚠️ <b>' + lowStock.length + ' items</b> have low stock (5 or less): ' + lowStock.map(x=>escHtml(x.name)+' ('+x.qty+' '+escHtml(x.unit||'pcs')+')').join(', ') + '<br>' : '• ⚠️ <b>' + lowStock.length + ' قلم کالا</b> موجودی رو به اتمام دارند (۵ یا کمتر): ' + lowStock.map(x=>escHtml(x.name)+' ('+x.qty+' '+escHtml(x.unit||'عدد')+')').join('، ') + '<br>');
    } else {
      html += isEn ? '• ✅ Stock levels are satisfactory.<br>' : '• ✅ موجودی کالاها در وضعیت مطلوب است.<br>';
    }
    if(debtors.length > 0) {
      var dSum = debtors.reduce((a,b) => a + Number(b.debt || 0), 0);
      html += isEn ? '• 💳 <b>' + debtors.length + ' customers</b> have open balances totaling <b>' + _fmtSignedAmount(dSum) + ' ' + unitStr + '</b>.<br>' : '• 💳 <b>' + debtors.length + ' مشتری</b> بدهکار هستند. مجموع مطالبات: <b>' + _fmtSignedAmount(dSum) + ' ' + unitStr + '</b>.<br>';
    }
    if(totSales > 0 && totExpense > totSales * 0.4) {
      html += isEn ? '• 💡 Expenses are high relative to sales; reviewing fixed costs is recommended.' : '• 💡 میزان هزینه‌ها نسبت به فروش بالا است؛ بازنگری در هزینه‌های جاری پیشنهاد می‌شود.';
    }
    html += '</div>';
    body.innerHTML = html;
  }

  setTimeout(function() {
    if (typeof ensureProductUnitsInitialized === 'function') ensureProductUnitsInitialized();
    if (typeof renderUnitsSettings === 'function') renderUnitsSettings();
  }, 80);
