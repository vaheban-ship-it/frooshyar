// ==========================================
// people.js - مشتریان، تأمین‌کنندگان و دفتر حساب مخاطبین
// ==========================================

  function handleCustAvatarFileChange(e) {
    var file = e.target.files[0];
    var labelEl = document.getElementById('cust-file-label');
    if (file) {
      if(labelEl) labelEl.innerText = file.name;
      uploadCustomerAvatar(e);
    }
  }

  function handleSuppAvatarFileChange(e) {
    var file = e.target.files[0];
    var labelEl = document.getElementById('supp-file-label');
    if (file) {
      if(labelEl) labelEl.innerText = file.name;
      uploadSupplierAvatar(e);
    }
  }

  function escapeJsArg(str) {
    return String(str || '').replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/"/g, '&quot;');
  }

  function _renderPersonActionRow(ledgerOnClick, editOnClick, deleteOnClick, ledgerLabel) {
    return '<div style="display:flex; align-items:center; gap:6px; width:100%; padding-top:6px; border-top:1px dashed rgba(0,0,0,0.08); margin-top:8px;">' +
      '<button type="button" class="btn btn-warning btn-sm" style="flex:1; display:inline-flex; align-items:center; justify-content:center; gap:6px; padding:6px 10px; font-size:0.8rem; font-weight:700;" onclick="' + ledgerOnClick + '">' +
        '<i class="fas fa-book"></i> <span>' + ledgerLabel + '</span>' +
      '</button>' +
      '<button type="button" class="btn btn-primary btn-sm" style="width:36px; height:32px; padding:0; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;" onclick="' + editOnClick + '">' +
        '<i class="fas fa-edit"></i>' +
      '</button>' +
      '<button type="button" class="btn btn-danger btn-sm" style="width:36px; height:32px; padding:0; display:inline-flex; align-items:center; justify-content:center; flex-shrink:0;" onclick="' + deleteOnClick + '">' +
        '<i class="fas fa-trash"></i>' +
      '</button>' +
    '</div>';
  }

  function formatDocCode(rawId) {
    var shortCode = String(rawId || '').slice(-6);
    var numCode = Number(shortCode);
    if (!isNaN(numCode) && shortCode !== '') {
      return typeof fmt === 'function' ? fmt(numCode).replace(/,/g, '') : shortCode;
    }
    return shortCode;
  }

  function normalizeLedgerTransTitle(rawDesc, isEn, isCust) {
    var clean = String(rawDesc || '').trim();
    var defaultFa = isCust ? 'تسویه/دریافت' : 'تسویه/پرداخت';
    var defaultEn = isCust ? 'Settlement/Receipt' : 'Settlement/Payment';
    var legacyVariants = [
      'تسویه حساب / دریافت وجه',
      'تسویه حساب / پرداخت وجه مازاد',
      'تسویه حساب / دریافت وجه مازاد',
      'تسویه حساب'
    ];
    if (!clean || legacyVariants.indexOf(clean) !== -1) {
      return isEn ? defaultEn : defaultFa;
    }
    // شرح پیش‌فرضی که با زبان دیگری ذخیره شده، به زبان فعلی نمایش داده شود
    var allFa = ['تسویه/دریافت', 'تسویه/پرداخت'], allEn = ['Settlement/Receipt', 'Settlement/Payment'];
    if (isEn && allFa.indexOf(clean) !== -1) return defaultEn;
    if (!isEn && allEn.indexOf(clean) !== -1) return defaultFa;
    if (!isEn) {
      clean = isCust ? clean.replace(/پرداخت/g, 'دریافت') : clean.replace(/دریافت/g, 'پرداخت');
    }
    return clean;
  }

  function formatAlignedLedgerLine(rightLabel, leftValue, isEn) {
    var rlm = isEn ? '' : '\u200F';
    var lrm = isEn ? '' : '\u200E';
    var cleanRight = String(rightLabel || '').trim();
    var cleanLeft = String(leftValue || '').trim();
    if (!cleanLeft) {
      return rlm + cleanRight;
    }
    return rlm + cleanRight + ' — ' + lrm + cleanLeft;
  }

  function _adaptPaymentSectionForParty(detailsText, isCust, isEn) {
    var out = String(detailsText || '');
    if (!out || !isCust) return out;
    if (isEn) {
      out = out.replace(/Payment Methods\s*&\s*Accounts/gi, 'Receipt Methods & Accounts');
      out = out.replace(/Payment Methods/gi, 'Receipt Methods');
    } else {
      out = out.replace(/روش‌ها و حساب‌های پرداخت/g, 'روش‌ها و حساب‌های دریافت');
      out = out.replace(/روش ها و حساب های پرداخت/g, 'روش‌ها و حساب‌های دریافت');
      out = out.replace(/حساب‌های پرداخت/g, 'حساب‌های دریافت');
      out = out.replace(/روش‌های پرداخت/g, 'روش‌های دریافت');
    }
    return out;
  }

  function getFilteredLedgerEntriesForParty(name, type) {
    const isEn = (currentLang === 'en');
    var isCust = (type === 'customer');
    var countFilter = document.getElementById('ledger-filter-count') ? document.getElementById('ledger-filter-count').value : 'all';
    var timeFilter = document.getElementById('ledger-filter-time') ? document.getElementById('ledger-filter-time').value : 'all';

    var entries = [];

    if (isCust) {
      (db.sales || []).filter(_partyMatcherByName('customer', name, 'customerId', 'customer')).forEach(s => {
        var netSaleRem = Number(s.subtotal || s.total || 0) - Number(s.received || 0);
        var excessText = (s.excess && Number(s.excess) > 0)
          ? ' | ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(s.excess)
          : '';
        entries.push({
          kind: 'doc',
          date: s.date || '',
          code: formatInvoiceNo(s) || formatDocCode(s.id),
          docLabel: isEn ? 'Invoice' : 'فاکتور',
          amountText: fmt(s.subtotal),
          remText: fmt(netSaleRem > 0 ? netSaleRem : 0) + excessText
        });
      });
    } else {
      (db.purchases || []).filter(_partyMatcherByName('supplier', name, 'supplierId', 'supplier')).forEach(p => {
        var netPurRem = Number(p.subtotal || p.total || 0) - Number(p.paid || 0);
        var excessText = (p.excess && Number(p.excess) > 0)
          ? ' | ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(p.excess)
          : '';
        entries.push({
          kind: 'doc',
          date: p.date || '',
          code: formatInvoiceNo(p) || formatDocCode(p.id),
          docLabel: isEn ? 'Invoice' : 'فاکتور',
          amountText: fmt(p.subtotal),
          remText: fmt(netPurRem > 0 ? netPurRem : 0) + excessText
        });
      });
    }

    (db.ledgerTransactions || []).filter(function(t) { return t.partyType === type && _partyMatcherByName(type, name, 'partyId', 'partyName')(t); }).forEach(t => {
      var excessDesc = (t.excess && Number(t.excess) > 0) ? ' + ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(t.excess) : '';
      entries.push({
        kind: 'trans',
        date: t.date || '',
        title: normalizeLedgerTransTitle(t.desc, isEn, isCust),
        paymentMethod: (typeof payClean === 'function' ? payClean(t.paymentTypeName) : (t.paymentTypeName || '')).trim() || (isEn ? 'Cash' : 'نقد'),
        amountText: fmt(t.amount) + excessDesc
      });
    });

    if (timeFilter === '7days' || timeFilter === '30days') {
      var todayStr = getTodayDateStr();
      entries = entries.filter(it => it.date === todayStr);
    }

    if (countFilter === '3') {
      entries = entries.slice(0, 3);
    } else if (countFilter === '7') {
      entries = entries.slice(0, 7);
    }

    return entries;
  }

  function shareLedgerAsText() {
    var name = document.getElementById('ledger-party-name').value;
    var type = document.getElementById('ledger-party-type').value;
    var isCust = (type === 'customer');
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    const rtl = isEn ? '' : '\u200F';

    recalculateAllBalances();
    var partyObj = isCust ? db.customers.find(x => x.name === name) : db.suppliers.find(x => x.name === name);
    var currentBalance = partyObj ? partyObj.debt : 0;

    var text = rtl + '🛍️ **' + (db.settings.title || (isEn ? 'Frooshyar' : 'فروش‌یار')) + '**\n';
    text += rtl + (isEn ? '📋 **Ledger Statement**\n' : '📋 **صورت‌حساب دفتر حساب**\n');
    text += '━━━━━━ • ✿ • ━━━━━━\n';
    text += rtl + (isEn ? '📅 **Date:** ' : '📅 **تاریخ گزارش:** ') + getTodayDateStr() + '\n';
    text += rtl + (isCust ? (isEn ? '👤 **Customer:** ' : '👤 **مشتری:** ') : (isEn ? '🏭 **Supplier:** ' : '🏭 **تأمین‌کننده:** ')) + name +
      ((partyObj && formatPartyCode(partyObj)) ? ' (' + (isEn ? 'ID ' : 'شناسه ') + formatPartyCode(partyObj) + ')' : '') + '\n';
    text += '━━━━━━ • ✿ • ━━━━━━\n\n';

    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    if (isCust) {
      text += rtl + (isEn ? '💰 **Account Status:** \n' : '💰 **وضعیت مانده حساب:** \n') + rtl + (currentBalance > 0 ? '🔸 ' + fmt(currentBalance) + ' ' + unitStr + (isEn ? ' (Debtor)' : ' (بدهکار)') : (currentBalance < 0 ? '🔸 ' + fmt(Math.abs(currentBalance)) + ' ' + unitStr + (isEn ? ' (Creditor)' : ' (بستانکار)') : (isEn ? '✨ Settled' : '✨ تسویه کامل'))) + '\n';
    } else {
      text += rtl + (isEn ? '💰 **Account Status:** \n' : '💰 **وضعیت مانده حساب:** \n') + rtl + (currentBalance > 0 ? '🔸 ' + fmt(currentBalance) + ' ' + unitStr + (isEn ? ' (Creditor)' : ' (طلبکار)') : (currentBalance < 0 ? '🔸 ' + fmt(Math.abs(currentBalance)) + ' ' + unitStr + (isEn ? ' (Prepaid)' : ' (پیش‌پرداخت)') : (isEn ? '✨ Settled' : '✨ تسویه کامل'))) + '\n';
    }

    var entries = getFilteredLedgerEntriesForParty(name, type);
    text += '\n' + rtl + (isEn ? '🧾 **Transactions (' + fmt(entries.length) + '):**\n' : '🧾 **ریز تراکنش‌ها (' + fmt(entries.length) + '):**\n');
    text += '──────────────────\n\n';

    if (entries.length === 0) {
      text += rtl + (isEn ? 'No transactions found.\n\n' : 'تراکنشی یافت نشد.\n\n');
    } else {
      entries.forEach((it, idx) => {
        var rowNum = fmt(idx + 1);
        if (it.kind === 'doc') {
          var docLbl = it.docLabel || (isEn ? 'Invoice' : 'فاکتور');
          var remLbl = isEn ? 'Remaining' : 'مانده';
          var headerRight = rowNum + '): ' + (it.date || '-');
          var headerLeft = it.code || '-';
          var amountLeft = it.amountText + ' ' + unitStr;
          var remLeft = it.remText + ' ' + unitStr;

          text += formatAlignedLedgerLine(headerRight, headerLeft, isEn) + '\n';
          text += formatAlignedLedgerLine(docLbl, amountLeft, isEn) + '\n';
          text += formatAlignedLedgerLine(remLbl, remLeft, isEn) + '\n\n';
        } else {
          var actionWord = isCust ? (isEn ? 'Receipt' : 'دریافت') : (isEn ? 'Payment' : 'پرداخت');
          var transRight = rowNum + '): ' + it.title;
          var transLeft = it.date || '-';
          var payLeft = it.amountText + ' ' + unitStr;
          var _pp = (typeof payParts === 'function') ? payParts(it.paymentMethod) : null;

          text += formatAlignedLedgerLine(transRight, transLeft, isEn) + '\n';
          if (_pp) {
            // چند روش: عنوان با جمع مبلغ، و هر روش در یک خط جدا
            text += formatAlignedLedgerLine(actionWord, payLeft, isEn) + '\n';
            _pp.forEach(function(p) {
              text += '   • ' + p.name + (p.amount ? ': ' + p.amount + ' ' + unitStr : '') + '\n';
            });
            text += '\n';
          } else {
            var payRight = actionWord + ' (' + (typeof payClean === 'function' ? payClean(it.paymentMethod) : it.paymentMethod) + ')';
            text += formatAlignedLedgerLine(payRight, payLeft, isEn) + '\n\n';
          }
        }
      });
    }

    text += '──────────────────\n';

    if (typeof generateInvoiceTextDetails === 'function') {
      text += _adaptPaymentSectionForParty(generateInvoiceTextDetails(null, null), isCust, isEn);
    }

    if (navigator.share) {
      navigator.share({ text: text });
    } else {
      navigator.clipboard.writeText(text);
      alert(isEn ? 'Ledger statement copied to clipboard!' : 'صورت‌حساب دفتر حساب به‌صورت متنی کپی شد!');
    }
  }

  function shareLedgerAsImage() {
    const isEn = (currentLang === 'en');
    var itemsCount = document.querySelectorAll('#ledger-content .list-row').length;
    if (itemsCount > 6) {
      alert(isEn ? '⚠️ System Limit:\nImage export is limited to 6 items. Please use text export or filter items.' : '⚠️ محدودیت سیستم:\nارسال تصویری به ( ۶ ) قلم محدود شده است. لطفاً از فاکتور متنی استفاده کنید یا از فیلتر، تعداد را محدود نمایید.');
      return;
    }
    var area = document.getElementById('ledger-printable-area');
    if (!area) return;

    var elementsToHide = area.querySelectorAll('.hide-on-capture');
    elementsToHide.forEach(el => el.style.display = 'none');

    html2canvas(area, { scale: 2, backgroundColor: '#ffffff' }).then(canvas => {
      elementsToHide.forEach(el => el.style.display = '');
      canvas.toBlob(blob => {
        var file = new File([blob], "ledger_statement.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file] });
        } else {
          var a = document.createElement('a');
          a.download = 'ledger_statement.png';
          a.href = canvas.toDataURL();
          a.click();
        }
      });
    });
  }

  function _buildCleanLedgerPrintHtml(name, type, isEn, unitStr, currentBalance, entries) {
    var dirAttr = isEn ? 'ltr' : 'rtl';
    var storeTitle = (db && db.settings && db.settings.title) ? db.settings.title : (isEn ? 'Frooshyar' : 'فروش‌یار');
    var partyRole = type === 'customer'
      ? (isEn ? 'Customer' : 'مشتری')
      : (isEn ? 'Supplier' : 'تأمین‌کننده');

    var statusText = '';
    if (type === 'customer') {
      statusText = currentBalance > 0
        ? fmt(currentBalance) + ' ' + unitStr + (isEn ? ' (Debtor)' : ' (بدهکار)')
        : (currentBalance < 0
          ? fmt(Math.abs(currentBalance)) + ' ' + unitStr + (isEn ? ' (Creditor)' : ' (بستانکار)')
          : (isEn ? 'Settled' : 'تسویه کامل'));
    } else {
      statusText = currentBalance > 0
        ? fmt(currentBalance) + ' ' + unitStr + (isEn ? ' (Creditor)' : ' (طلبکار)')
        : (currentBalance < 0
          ? fmt(Math.abs(currentBalance)) + ' ' + unitStr + (isEn ? ' (Prepaid)' : ' (پیش‌پرداخت)')
          : (isEn ? 'Settled' : 'تسویه کامل'));
    }

    var rowsHtml = '';
    if (!entries || entries.length === 0) {
      rowsHtml = '<div style="text-align:center; padding:16px; color:#666;">' + (isEn ? 'No transactions found.' : 'تراکنشی یافت نشد.') + '</div>';
    } else {
      entries.forEach(function(it, idx) {
        var rowNum = fmt(idx + 1);
        if (it.kind === 'doc') {
          var docLbl = it.docLabel || (isEn ? 'Invoice' : 'فاکتور');
          var remLbl = isEn ? 'Remaining' : 'مانده';
          rowsHtml += '<div style="border:1px solid #cbd5e1; border-radius:8px; padding:10px 12px; margin-bottom:10px; background:#ffffff;">' +
            '<div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:6px; border-bottom:1px dashed #e2e8f0; padding-bottom:4px;">' +
              '<span>' + rowNum + '): ' + (it.date || '-') + '</span>' +
              '<span>#' + (it.code || '-') + '</span>' +
            '</div>' +
            '<div style="display:flex; justify-content:space-between; margin-bottom:4px;">' +
              '<span>' + docLbl + '</span>' +
              '<b>' + it.amountText + ' ' + unitStr + '</b>' +
            '</div>' +
            '<div style="display:flex; justify-content:space-between; color:#475569;">' +
              '<span>' + remLbl + '</span>' +
              '<span>' + it.remText + ' ' + unitStr + '</span>' +
            '</div>' +
          '</div>';
        } else {
          var _act = (type === 'customer' ? (isEn ? 'Receipt' : 'دریافت') : (isEn ? 'Payment' : 'پرداخت'));
          var _ppH = (typeof payParts === 'function') ? payParts(it.paymentMethod) : null;
          var payLbl = _ppH ? _act : _act + ' (' + escHtml(typeof payClean === 'function' ? payClean(it.paymentMethod) : it.paymentMethod) + ')';
          var _partsHtml = _ppH ? _ppH.map(function(p) {
            return '<div style="display:flex; justify-content:space-between; color:#166534; font-size:0.9em; padding:3px 12px 0 0;"><span>• ' + escHtml(p.name) + '</span><span>' + escHtml(p.amount) + (p.amount ? ' ' + unitStr : '') + '</span></div>';
          }).join('') : '';
          rowsHtml += '<div style="border:1px solid #86efac; border-radius:8px; padding:10px 12px; margin-bottom:10px; background:#f0fdf4;">' +
            '<div style="display:flex; justify-content:space-between; font-weight:700; margin-bottom:6px; border-bottom:1px dashed #bbf7d0; padding-bottom:4px;">' +
              '<span>' + rowNum + '): ' + escHtml(it.title) + '</span>' +
              '<span>' + (it.date || '-') + '</span>' +
            '</div>' +
            '<div style="display:flex; justify-content:space-between; color:#15803d;">' +
              '<span>' + payLbl + '</span>' +
              '<b>' + it.amountText + ' ' + unitStr + '</b>' +
            '</div>' + _partsHtml +
          '</div>';
        }
      });
    }

    return '<!DOCTYPE html><html lang="' + (isEn ? 'en' : 'fa') + '" dir="' + dirAttr + '"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>' +
      (isEn ? 'Ledger Statement' : 'صورت‌حساب دفتر حساب') +
      '</title><style>body{font-family:Vazirmatn,Tahoma,sans-serif;color:#111827;background:#ffffff;margin:0;padding:16px;}@media print{body{padding:8px;}}</style></head><body>' +
      '<div style="max-width:720px;margin:0 auto;">' +
        '<div style="text-align:center;border-bottom:2px solid #1f2937;padding-bottom:10px;margin-bottom:14px;">' +
          '<div style="font-size:1.15rem;font-weight:800;">' + storeTitle + '</div>' +
          '<div style="font-size:0.95rem;color:#4b5563;margin-top:4px;">' + (isEn ? 'Ledger Account Statement' : 'صورت‌حساب دفتر حساب') + '</div>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px;margin-bottom:14px;font-size:0.9rem;">' +
          '<div><b>' + partyRole + ':</b> ' + name + '</div>' +
          '<div><b>' + (isEn ? 'Date:' : 'تاریخ گزارش:') + '</b> ' + getTodayDateStr() + '</div>' +
          '<div><b>' + (isEn ? 'Balance:' : 'وضعیت حساب:') + '</b> ' + statusText + '</div>' +
        '</div>' +
        '<div style="font-weight:700;margin-bottom:8px;font-size:0.95rem;">' + (isEn ? 'Transactions (' + fmt(entries.length) + ')' : 'ریز تراکنش‌ها (' + fmt(entries.length) + ')') + '</div>' +
        rowsHtml +
      '</div></body></html>';
  }

  function printLedgerStatement() {
    var nameEl = document.getElementById('ledger-party-name');
    var typeEl = document.getElementById('ledger-party-type');
    if (!nameEl || !typeEl) {
      window.print();
      return;
    }

    var name = nameEl.value;
    var type = typeEl.value;
    var isCust = (type === 'customer');
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');

    renderLedgerContentList();
    recalculateAllBalances();
    var partyObj = isCust ? db.customers.find(x => x.name === name) : db.suppliers.find(x => x.name === name);
    var currentBalance = partyObj ? partyObj.debt : 0;
    var entries = getFilteredLedgerEntriesForParty(name, type);

    var fullHtml = _buildCleanLedgerPrintHtml(name, type, isEn, unitStr, currentBalance, entries);

    var printWin = window.open('', '_blank', 'width=800,height=600');
    if (printWin && printWin.document) {
      printWin.document.open();
      printWin.document.write(fullHtml);
      printWin.document.close();
      setTimeout(function() {
        try {
          printWin.focus();
          printWin.print();
        } catch (err) {
          window.print();
        }
      }, 250);
    } else {
      var blob = new Blob([fullHtml], { type: 'text/html;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.click();
      setTimeout(function() { URL.revokeObjectURL(url); }, 2000);
    }
  }

  (function _hookLedgerPrintElement() {
    if (typeof window.printElement === 'function' && !window._frooshyarLedgerPrintHooked) {
      var origPrintElement = window.printElement;
      window.printElement = function(elementId) {
        if (elementId === 'ledger-printable-area' || elementId === 'modal-ledger') {
          printLedgerStatement();
          return;
        }
        return origPrintElement.apply(this, arguments);
      };
      window._frooshyarLedgerPrintHooked = true;
    }
  })();

  async function pickContact(targetType) {
    const isEn = (currentLang === 'en');
    try {
      if ('contacts' in navigator && 'select' in navigator.contacts) {
        const contacts = await navigator.contacts.select(['name', 'tel'], { multiple: true });
        if (contacts && contacts.length > 0) {
          contacts.forEach(c => {
            const name = (c.name && c.name.length > 0) ? c.name[0] : (isEn ? 'New Contact' : 'مخاطب جدید');
            const phone = (c.tel && c.tel.length > 0) ? c.tel[0].replace(/\s+/g, '') : '';
            if (targetType === 'customer') {
              if(!_partyNameExists('customer', name)) {
                db.customers.push({ id: Date.now() + Math.random(), code: _nextPartyCode('customer'), name: name, address: '', phones: [{ label: isEn ? 'Mobile' : 'همراه', number: phone }], avatar: '', debt: 0 });
              }
            } else {
              if(!_partyNameExists('supplier', name)) {
                db.suppliers.push({ id: Date.now() + Math.random(), code: _nextPartyCode('supplier'), name: name, address: '', phones: [{ label: isEn ? 'Office' : 'دفتر', number: phone }], avatar: '', debt: 0 });
              }
            }
          });
          saveDb();
          alert(isEn ? 'Contacts added successfully.' : 'مخاطبین با موفقیت انتخاب و اضافه شدند.');
        }
      } else {
        var manualName = prompt(isEn ? 'Enter contact name:' : 'نام مخاطب مورد نظر را وارد کنید:');
        if(manualName) {
          if (targetType === 'customer') {
            db.customers.push({ id: Date.now(), code: _nextPartyCode('customer'), name: manualName, address: '', phones: [{ label: isEn ? 'Mobile' : 'همراه', number: '' }], avatar: '', debt: 0 });
          } else {
            db.suppliers.push({ id: Date.now(), code: _nextPartyCode('supplier'), name: manualName, address: '', phones: [{ label: isEn ? 'Office' : 'دفتر', number: '' }], avatar: '', debt: 0 });
          }
          saveDb();
          alert(isEn ? 'Contact saved.' : 'مخاطب ثبت شد.');
        }
      }
    } catch (err) { alert(isEn ? 'Error accessing contacts.' : 'خطا در دسترسی به مخاطبین دستگاه.'); }
  }

  function renderLedgerPaymentChips() {
    var container = document.getElementById('ledger-payment-chips-container');
    var detailsContainer = document.getElementById('ledger-payment-details-container');
    if (!container || !detailsContainer) return;
    const isEn = (currentLang === 'en');

    var types = db.settings.paymentTypes || [];
    if (types.length === 0) {
      container.innerHTML = '<span style="font-size:0.75rem; color:#888;">' + (isEn ? 'No payment type defined.' : 'نوعی تعریف نشده است.') + '</span>';
      detailsContainer.style.display = 'none';
      return;
    }

    if (!selectedLedgerPaymentTypeId || !types.some(t => t.id === selectedLedgerPaymentTypeId)) {
      selectedLedgerPaymentTypeId = types[0].id;
    }

    var chipsHtml = '';
    types.forEach(pt => {
      var isActive = (pt.id === selectedLedgerPaymentTypeId);
      chipsHtml += '<span class="category-chip ' + (isActive ? 'active' : '') + '" onclick="selectLedgerPaymentType(\'' + pt.id + '\')">' +
        '<i class="fas ' + (isActive ? 'fa-check-circle' : 'fa-circle') + '"></i> ' + escHtml(pt.name || (isEn ? 'Untitled' : 'بدون عنوان')) +
      '</span>';
    });
    container.innerHTML = chipsHtml;

    renderLedgerPaymentDetailsBox();
  }

  function selectLedgerPaymentType(ptId) {
    saveCurrentLedgerPaymentFieldsToState();
    selectedLedgerPaymentTypeId = ptId;
    renderLedgerPaymentChips();
  }

  function saveCurrentLedgerPaymentFieldsToState() {
    var detailsContainer = document.getElementById('ledger-payment-details-container');
    if (!detailsContainer || !selectedLedgerPaymentTypeId) return;
    var inputs = detailsContainer.querySelectorAll('.ledger-pt-detail-inp');
    if (inputs.length > 0) {
      if (!currentLedgerPaymentDetails[selectedLedgerPaymentTypeId]) {
        currentLedgerPaymentDetails[selectedLedgerPaymentTypeId] = {};
      }
      inputs.forEach(inp => {
        var fId = inp.getAttribute('data-field-id');
        currentLedgerPaymentDetails[selectedLedgerPaymentTypeId][fId] = inp.value;
      });
    }
  }

  function renderLedgerPaymentDetailsBox() {
    var detailsContainer = document.getElementById('ledger-payment-details-container');
    if (!detailsContainer) return;
    const isEn = (currentLang === 'en');

    var types = db.settings.paymentTypes || [];
    var activePt = types.find(t => t.id === selectedLedgerPaymentTypeId);

    if (!activePt) {
      detailsContainer.style.display = 'none';
      return;
    }

    var fields = activePt.fields || [];
    if (fields.length === 0) {
      detailsContainer.style.display = 'block';
      detailsContainer.innerHTML = '<div style="font-size:0.78rem; color:var(--text-secondary); text-align:center; padding:4px;">' +
        '<i class="fas fa-info-circle text-primary"></i> ' +
        (isEn
          ? 'Payment method <b>"' + escHtml(activePt.name) + '"</b> does not require extra detail fields.'
          : 'روش دریافت/پرداخت <b>«' + escHtml(activePt.name) + '»</b> نیاز به کادر جزئیات اضافی ندارد.') +
      '</div>';
      return;
    }

    detailsContainer.style.display = 'block';
    var savedVals = currentLedgerPaymentDetails[activePt.id] || {};
    var html = '<div style="font-size:0.78rem; font-weight:bold; color:var(--primary); margin-bottom:8px;">' +
      '<i class="fas fa-edit"></i> ' + (isEn ? escHtml(activePt.name) + ' details:' : 'جزئیات ' + escHtml(activePt.name) + ':') +
    '</div>';

    fields.forEach(f => {
      var val = savedVals[f.id] || '';
      html += '<div class="form-group" style="margin-bottom:8px;">' +
        '<label class="form-label" style="font-size:0.76rem;">' + escHtml(f.label || '') + '</label>' +
        '<input type="text" class="form-input ledger-pt-detail-inp" data-field-id="' + f.id + '" value="' + escHtml(val) + '" placeholder="' + escHtml(f.placeholder || '') + '" oninput="saveCurrentLedgerPaymentFieldsToState()">' +
      '</div>';
    });

    detailsContainer.innerHTML = html;
  }

  function addCustPhoneRow(lbl, num) {
    const isEn = (currentLang === 'en');
    var div = document.createElement('div'); div.className = 'input-row-group';
    div.innerHTML = '<input type="text" class="form-input cust-phone-lbl" value="'+escHtml(lbl||(isEn?'Mobile':'همراه'))+'" placeholder="" style="flex:1;"><input type="text" class="form-input cust-phone-num" dir="ltr" inputmode="tel" value="'+escHtml(num||'')+'" placeholder="" style="flex:2; text-align:right;"><button class="btn btn-danger btn-sm" type="button" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>';
    document.getElementById('cust-phones-list').appendChild(div);
  }

  function addSuppPhoneRow(lbl, num) {
    const isEn = (currentLang === 'en');
    var div = document.createElement('div'); div.className = 'input-row-group';
    div.innerHTML = '<input type="text" class="form-input supp-phone-lbl" value="'+escHtml(lbl||(isEn?'Office':'دفتر'))+'" placeholder="" style="flex:1;"><input type="text" class="form-input supp-phone-num" dir="ltr" inputmode="tel" value="'+escHtml(num||'')+'" placeholder="" style="flex:2; text-align:right;"><button class="btn btn-danger btn-sm" type="button" onclick="this.parentElement.remove()"><i class="fas fa-trash"></i></button>';
    document.getElementById('supp-phones-list').appendChild(div);
  }

  function saveCustomerModal() {
    const isEn = (currentLang === 'en');
    var id = document.getElementById('cust-edit-id').value;
    var name = document.getElementById('cust-name').value.trim();
    if(!name) return alert(isEn ? 'Customer name is required' : 'نام مشتری الزامی است');
    var phones = [];
    document.querySelectorAll('#cust-phones-list .input-row-group').forEach(r => {
      var num = r.querySelector('.cust-phone-num').value.trim();
      if(num) phones.push({ label: r.querySelector('.cust-phone-lbl').value, number: num });
    });
    if (_partyNameExists('customer', name, id)) {
      return alert(isEn ? 'A customer with this name already exists. Use a different name (e.g. add a city or number).' : 'مشتری دیگری با این نام وجود دارد. نام متفاوتی انتخاب کنید (مثلاً شهر یا شماره اضافه کنید).');
    }
    var _oldC = id ? db.customers.find(x => x.id == id) : null;
    var cObj = {
      id: id ? Number(id) : Date.now(),
      code: (_oldC && Number(_oldC.code) > 0) ? _oldC.code : _nextPartyCode('customer'),
      name: name,
      address: document.getElementById('cust-address').value,
      phones: phones,
      avatar: tempCustAvatar || '',
      debt: 0
    };
    if(id) {
      var old = db.customers.find(x => x.id == id);
      if(old) cObj.debt = old.debt || 0;
      if(old && old.name !== name) _renameParty('customer', old, name);
      db.customers = db.customers.map(c => c.id == id ? cObj : c);
    } else { db.customers.push(cObj); }
    saveDb(); closeModal('modal-customer');
  }

  function saveSupplierModal() {
    const isEn = (currentLang === 'en');
    var id = document.getElementById('supp-edit-id').value;
    var name = document.getElementById('supp-name').value.trim();
    if(!name) return alert(isEn ? 'Supplier name is required' : 'نام تأمین‌کننده الزامی است');
    var phones = [];
    document.querySelectorAll('#supp-phones-list .input-row-group').forEach(r => {
      var num = r.querySelector('.supp-phone-num').value.trim();
      if(num) phones.push({ label: r.querySelector('.supp-phone-lbl').value, number: num });
    });
    if (_partyNameExists('supplier', name, id)) {
      return alert(isEn ? 'A supplier with this name already exists. Use a different name (e.g. add a city or number).' : 'تأمین‌کننده دیگری با این نام وجود دارد. نام متفاوتی انتخاب کنید (مثلاً شهر یا شماره اضافه کنید).');
    }
    var _oldS = id ? db.suppliers.find(x => x.id == id) : null;
    var sObj = {
      id: id ? Number(id) : Date.now(),
      code: (_oldS && Number(_oldS.code) > 0) ? _oldS.code : _nextPartyCode('supplier'),
      name: name,
      address: document.getElementById('supp-address').value,
      phones: phones,
      avatar: tempSuppAvatar || '',
      debt: 0
    };
    if(id) {
      var old = db.suppliers.find(x => x.id == id);
      if(old) sObj.debt = old.debt || 0;
      if(old && old.name !== name) _renameParty('supplier', old, name);
      db.suppliers = db.suppliers.map(s => s.id == id ? sObj : s);
    } else { db.suppliers.push(sObj); }
    saveDb(); closeModal('modal-supplier');
  }

  function openLedgerModal(name, type) {
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var titlePrefix = dict['ledger_account'] || (isEn ? 'Ledger Account: ' : 'دفتر حساب: ');
    document.getElementById('ledger-modal-title').innerText = titlePrefix + name;
    document.getElementById('ledger-party-name').value = name;
    document.getElementById('ledger-party-type').value = type;

    var isCust = (type === 'customer');
    var _lp = isCust ? db.customers.find(x => x.name === name) : db.suppliers.find(x => x.name === name);
    var _lpBox = document.getElementById('ledger-party-id-box');
    if (_lpBox) {
      var _lpCode = _lp ? formatPartyCode(_lp) : '';
      _lpBox.style.display = _lpCode ? 'flex' : 'none';
      var _lpLbl = document.getElementById('ledger-party-id-label');
      if (_lpLbl) _lpLbl.innerText = isCust ? (dict['customer_id_label'] || (isEn ? 'Customer ID' : 'شناسه مشتری')) : (dict['supplier_id_label'] || (isEn ? 'Supplier ID' : 'شناسه تأمین‌کننده'));
      var _lpVal = document.getElementById('ledger-party-id-value');
      if (_lpVal) _lpVal.innerText = _lpCode;
    }
    document.getElementById('ledger-total-label').innerText = isCust ? (isEn ? 'Customer Debt:' : 'بدهی مشتری:') : (isEn ? 'Creditor Balance:' : 'مانده بستانکار:');
    document.getElementById('ledger-trans-title').innerText = isCust ? (isEn ? 'Record Receipt / Excess Received' : 'ثبت تسویه / دریافت وجه مازاد') : (isEn ? 'Record Payment / Excess Paid' : 'ثبت تسویه / پرداخت وجه مازاد');
    document.getElementById('ledger-amount-label').innerText = isCust ? (isEn ? 'Amount Received' : 'مبلغ دریافتی') : (isEn ? 'Amount Paid' : 'مبلغ پرداختی');
    document.getElementById('ledger-excess-label').innerText = isCust ? (isEn ? 'Excess Received' : 'مازاد دریافت') : (isEn ? 'Excess Paid' : 'مازاد پرداخت');

    var descInput = document.getElementById('ledger-trans-desc');
    if (descInput) {
      descInput.value = '';
      descInput.placeholder = isCust ? (isEn ? 'Settlement/Receipt' : 'تسویه/دریافت') : (isEn ? 'Settlement/Payment' : 'تسویه/پرداخت');
    }

    currentLedgerPaymentDetails = {};
    selectedLedgerPaymentTypeId = (db.settings.paymentTypes && db.settings.paymentTypes[0]) ? db.settings.paymentTypes[0].id : null;

    renderLedgerContentList();
    splitLoad('ledger', null);
    openModal('modal-ledger');
  }

  function renderLedgerContentList() {
    const isEn = (currentLang === 'en');
    const dict = translations[currentLang] || translations.fa;
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var name = document.getElementById('ledger-party-name').value;
    var type = document.getElementById('ledger-party-type').value;
    var isCust = (type === 'customer');

    var countFilter = document.getElementById('ledger-filter-count') ? document.getElementById('ledger-filter-count').value : 'all';
    var timeFilter = document.getElementById('ledger-filter-time') ? document.getElementById('ledger-filter-time').value : 'all';

    var totalUnsettledExcess = 0;
    var html = '', count = 0;
    var itemsList = [];

    if(isCust) {
      (db.sales || []).filter(s => _partyMatcherByName('customer', name, 'customerId', 'customer')(s) && !s.excessSettled).forEach(s => {
        if (s.excess && Number(s.excess) > 0) { totalUnsettledExcess += Number(s.excess); }
      });

      var sales = (db.sales || []).filter(_partyMatcherByName('customer', name, 'customerId', 'customer'));
      sales.forEach(s => {
        var netSaleRem = Number(s.subtotal || s.total || 0) - Number(s.received || 0);
        var isSettled = netSaleRem <= 0;
        var excessText = (s.excess && s.excess > 0) ? ' | ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(s.excess) + (s.excessSettled ? (isEn ? ' (Settled)' : ' (ثبت‌شده)') : '') : '';
        itemsList.push({
          type: 'sale',
          date: s.date,
          html: '<div class="list-row"><div><b>'+invoiceLinkHtml('sale', s.id, (isEn?'Invoice #':'فاکتور #')+(formatInvoiceNo(s) || formatDocCode(s.id)))+'</b><small style="display:block; color:var(--text-secondary);">'+s.date+excessText+'</small></div><div><b>'+fmt(s.subtotal)+'</b><small style="display:block; color:'+(isSettled?'var(--success)':'var(--danger)')+';">'+(isEn?'Rem: ':'مانده: ')+fmt(netSaleRem>0?netSaleRem:0)+'</small></div></div>'
        });
      });
    } else {
      (db.purchases || []).filter(p => _partyMatcherByName('supplier', name, 'supplierId', 'supplier')(p) && !p.excessSettled).forEach(p => {
        if (p.excess && Number(p.excess) > 0) { totalUnsettledExcess += Number(p.excess); }
      });

      var purchases = (db.purchases || []).filter(_partyMatcherByName('supplier', name, 'supplierId', 'supplier'));
      purchases.forEach(p => {
        var netPurRem = Number(p.subtotal || p.total || 0) - Number(p.paid || 0);
        var isSettled = netPurRem <= 0;
        var excessText = (p.excess && p.excess > 0) ? ' | ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(p.excess) + (p.excessSettled ? (isEn ? ' (Settled)' : ' (ثبت‌شده)') : '') : '';
        itemsList.push({
          type: 'purchase',
          date: p.date,
          html: '<div class="list-row"><div><b>'+invoiceLinkHtml('purchase', p.id, (isEn?'Purchase #':'خرید #')+(formatInvoiceNo(p) || formatDocCode(p.id)))+'</b><small style="display:block; color:var(--text-secondary);">'+p.date+excessText+'</small></div><div><b>'+fmt(p.subtotal)+'</b><small style="display:block; color:'+(isSettled?'var(--success)':'var(--warning)')+';">'+(isEn?'Rem: ':'مانده: ')+fmt(netPurRem>0?netPurRem:0)+'</small></div></div>'
        });
      });
    }

    (db.ledgerTransactions || []).filter(function(t) { return t.partyType === type && _partyMatcherByName(type, name, 'partyId', 'partyName')(t); }).forEach(t => {
      var cleanTitle = normalizeLedgerTransTitle(t.desc, isEn, isCust);
      var excessDesc = (t.excess && t.excess > 0) ? ' + ' + (isEn ? 'Excess: ' : 'مازاد: ') + fmt(t.excess) : '';
      var ptBadge = (typeof payBadgesHtml === 'function') ? payBadgesHtml(t.paymentTypeName) : (t.paymentTypeName ? ' <span class="badge badge-info">' + t.paymentTypeName + '</span>' : '');
      itemsList.push({
        type: 'trans',
        date: t.date,
        html: '<div class="list-row" style="background:#e8f5e9;"><div><b>'+(isEn?'Trans: ':'تراکنش: ')+cleanTitle+'</b>'+ptBadge+'<small style="display:block; color:var(--text-secondary);">'+t.date+'</small></div><div><b style="color:var(--success);">'+fmt(t.amount)+excessDesc+'</b><small style="display:block; color:var(--success);">'+(isEn?'Recorded':'ثبت‌شده')+'</small></div></div>'
      });
    });

    if ((timeFilter === '7days' || timeFilter === '30days') && typeof _filterItemsByPeriod === 'function') {
      // فیلتر واقعی بازه (قبلاً فقط ردیف‌های «امروز» نمایش داده می‌شد)
      itemsList = _filterItemsByPeriod(itemsList, timeFilter);
    }

    if (countFilter === '3') { itemsList = itemsList.slice(0, 3); } 
    else if (countFilter === '7') { itemsList = itemsList.slice(0, 7); }

    itemsList.forEach(it => { count++; html += it.html; });

    document.getElementById('ledger-trans-amount').value = '';
    var excessInp = document.getElementById('ledger-trans-excess');
    excessInp.value = totalUnsettledExcess > 0 ? totalUnsettledExcess : '';

    onLedgerExcessChange();

    recalculateAllBalances();
    var partyObj = isCust ? db.customers.find(x => x.name === name) : db.suppliers.find(x => x.name === name);
    var currentBalance = partyObj ? partyObj.debt : 0;

    document.getElementById('ledger-summary-total').innerText = fmt(currentBalance) + ' ' + unitStr;
    document.getElementById('ledger-summary-count').innerText = (isEn ? 'Transactions: ' : 'تعداد تراکنش‌ها: ') + fmt(count);

    var statusElem = document.getElementById('ledger-summary-status');
    if(statusElem) {
      if(currentBalance <= 0) {
        statusElem.innerText = currentBalance < 0 ? (isCust ? (isEn?'Status: Creditor':'وضعیت: بستانکار') : (isEn?'Status: Prepaid':'وضعیت: پیش‌پرداخت')) : (isEn?'Status: Settled':'وضعیت: تسویه کامل');
        statusElem.className = 'badge badge-success';
      } else {
        statusElem.innerText = isCust ? (isEn?'Status: Debtor':'وضعیت: بدهکار') : (isEn?'Status: Creditor':'وضعیت: طلبکار');
        statusElem.className = 'badge badge-danger';
      }
    }

    document.getElementById('ledger-content').innerHTML = html || ('<div style="text-align:center; color:#888; padding:12px;">'+(isEn?'No transactions found':'تراکنشی یافت نشد')+'</div>');
  }

  function onLedgerExcessChange() {
    var excessVal = Number(document.getElementById('ledger-trans-excess').value) || 0;
    var amountInp = document.getElementById('ledger-trans-amount');
    if (excessVal > 0) {
      amountInp.disabled = true;
      amountInp.style.backgroundColor = '#f5f5f5';
      amountInp.value = '';
    } else {
      amountInp.disabled = false;
      amountInp.style.backgroundColor = '#ffffff';
    }
  }

  function checkLedgerInputRule() {
    const isEn = (currentLang === 'en');
    var excessVal = Number(document.getElementById('ledger-trans-excess').value) || 0;
    if (excessVal > 0) {
      alert(isEn ? '⚠️ System Message:\nPlease save and settle the excess amount in the ledger first.' : '⚠️ پیام سیستم:\nلطفاً ابتدا مبلغ مازاد را در دفتر حساب ثبت و تسویه نمایید.');
      document.getElementById('ledger-trans-amount').value = '';
    }
  }

  function saveLedgerTransaction() {
    const isEn = (currentLang === 'en');
    if (!splitValidate('ledger')) return;
    var name = document.getElementById('ledger-party-name').value;
    var type = document.getElementById('ledger-party-type').value;
    var isCust = (type === 'customer');
    var amount = Number(document.getElementById('ledger-trans-amount').value) || 0;
    var excess = Number(document.getElementById('ledger-trans-excess').value) || 0;
    var desc = document.getElementById('ledger-trans-desc').value.trim() || (isCust ? (isEn ? 'Settlement/Receipt' : 'تسویه/دریافت') : (isEn ? 'Settlement/Payment' : 'تسویه/پرداخت'));

    if(amount <= 0 && excess <= 0) return alert(isEn ? 'Enter a valid amount' : 'مبلغ معتبری وارد کنید');

    saveCurrentLedgerPaymentFieldsToState();
    var activePt = (db.settings.paymentTypes || []).find(t => t.id === selectedLedgerPaymentTypeId);
    var paymentDetailsArr = [];
    if (activePt && activePt.fields) {
      var savedVals = currentLedgerPaymentDetails[activePt.id] || {};
      activePt.fields.forEach(f => {
        paymentDetailsArr.push({
          fieldId: f.id,
          label: f.label,
          value: savedVals[f.id] || ''
        });
      });
    }

    var _ltx = {
      id: Date.now(),
      partyName: name,
      partyId: (_findPartyByName(type, name) || {}).id,
      partyType: type,
      amount: amount,
      excess: excess,
      desc: desc,
      paymentTypeId: activePt ? activePt.id : '',
      paymentTypeName: activePt ? activePt.name : '',
      paymentDetails: paymentDetailsArr,
      date: getTodayDateStr()
    };
    db.ledgerTransactions.push(_ltx);
    splitApply(_ltx, 'ledger', amount, 0);

    if(excess > 0) {
      if(type === 'customer') {
        (db.sales || []).filter(s => _partyMatcherByName('customer', name, 'customerId', 'customer')(s) && !s.excessSettled).forEach(s => { s.excessSettled = true; });
      } else {
        (db.purchases || []).filter(p => _partyMatcherByName('supplier', name, 'supplierId', 'supplier')(p) && !p.excessSettled).forEach(p => { p.excessSettled = true; });
      }
    }

    document.getElementById('ledger-trans-amount').value = '';
    document.getElementById('ledger-trans-excess').value = '';
    
    saveDb();
    openLedgerModal(name, type);
    alert(isEn ? 'Transaction recorded successfully.' : 'تراکنش با موفقیت ثبت شد.');
  }

  // حذف مشتری/تأمین‌کننده: با تأیید، و فقط اگر فاکتور یا تراکنشی نداشته باشد
  function deleteParty(type, id) {
    var isEn = (currentLang === 'en');
    var isCust = (type === 'customer');
    var list = isCust ? db.customers : db.suppliers;
    var party = (list || []).find(function(x) { return String(x.id) === String(id); });
    if (!party) return;
    if (_partyHasRecords(type, party)) {
      return alert(isEn
        ? 'This ' + (isCust ? 'customer' : 'supplier') + ' has invoices or ledger entries, so it cannot be deleted (it would break your accounts). You can rename it instead.'
        : 'برای این ' + (isCust ? 'مشتری' : 'تأمین‌کننده') + ' فاکتور یا تراکنش ثبت شده و حذف آن حساب‌ها را به‌هم می‌ریزد. به‌جای حذف می‌توانید نامش را ویرایش کنید.');
    }
    if (!confirm((isEn ? 'Delete "' : 'حذف «') + party.name + (isEn ? '"?' : '»؟'))) return;
    if (isCust) db.customers = db.customers.filter(function(x) { return String(x.id) !== String(id); });
    else db.suppliers = db.suppliers.filter(function(x) { return String(x.id) !== String(id); });
    saveDb();
  }

  function _partyCodeBadge(p) {
    var c = formatPartyCode(p);
    if (!c) return '';
    var lbl = (currentLang === 'en') ? 'ID ' : 'شناسه ';
    return ' <small style="color:#94a3b8; font-weight:normal;">· ' + lbl + c + '</small>';
  }

  function renderCustomers() {
    const dict = translations[currentLang] || translations.fa;
    const isEn = (currentLang === 'en');
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var qRaw = document.getElementById('search-customer') ? document.getElementById('search-customer').value : '';
    var q = normalizeText(qRaw), html = '';
    (db.customers || []).filter(c => normalizeText(c.name).includes(q) || _partyCodeMatches(c, qRaw)).forEach(c => {
      var av = c.avatar ? '<img src="'+c.avatar+'" style="width:34px; height:34px; border-radius:50%; object-fit:cover; margin-left:8px;">' : '';
      var debtText = c.debt < 0 ? (isEn?'Creditor: ':'بستانکار: ') + fmt(Math.abs(c.debt)) + ' ' + unitStr : (isEn?'Debt: ':'بدهی: ') + fmt(c.debt) + ' ' + unitStr;
      var actionsRow = _renderPersonActionRow(
        'openLedgerModal(\'' + escapeJsArg(c.name) + '\', \'customer\')',
        'editCustomer(' + c.id + ')',
        'deleteParty(\'customer\', ' + c.id + ')',
        (isEn ? 'Ledger' : 'دفتر')
      );
      html += '<div class="list-row" style="display:block;">' +
        '<div style="display:flex; align-items:center;">' + av + '<div><b>' + escHtml(c.name) + '</b>' + _partyCodeBadge(c) + '<small style="display:block; color:var(--text-secondary);">' + debtText + '</small></div></div>' +
        actionsRow +
      '</div>';
    });
    document.getElementById('customers-list').innerHTML = html || ('<div style="text-align:center; color:#888; padding:12px;">'+(dict['no_cust_found']||(isEn?'No customers found':'مشتری یافت نشد'))+'</div>');
  }

  // نمایش شناسه در پرونده مشتری/تأمین‌کننده (پیشوند: cust | supp)
  function _setPartyCodeBox(prefix, party) {
    var el = document.getElementById(prefix + '-code-display');
    if (!el) return;
    var dict = translations[currentLang] || translations.fa;
    var txt = party ? formatPartyCode(party) : '';
    el.textContent = txt || (dict['party_id_pending'] || (currentLang === 'en' ? 'Assigned after saving' : 'پس از ذخیره مشخص می‌شود'));
    el.style.fontSize = txt ? '0.95rem' : '0.74rem';
    el.style.color = txt ? 'var(--primary)' : '#94a3b8';
  }

  function openCustomerModal() { 
    const isEn = (currentLang === 'en');
    tempCustAvatar=''; 
    document.getElementById('cust-edit-id').value=''; 
    document.getElementById('cust-name').value=''; 
    document.getElementById('cust-address').value=''; 
    document.getElementById('cust-avatar-preview').style.display='none'; 
    document.getElementById('cust-phones-list').innerHTML=''; 
    const dict = translations[currentLang] || translations.fa;
    if(document.getElementById('cust-file-label')) document.getElementById('cust-file-label').innerText = dict['choose_file'] || 'Choose File';
    addCustPhoneRow(isEn?'Mobile':'همراه',''); 
    _setPartyCodeBox('cust', null);
    openModal('modal-customer'); 
  }

  function editCustomer(id) {
    var c = db.customers.find(x => x.id === id); if(!c) return;
    document.getElementById('cust-edit-id').value = c.id; document.getElementById('cust-name').value = c.name;
    document.getElementById('cust-address').value = c.address||''; tempCustAvatar = c.avatar||'';
    var img = document.getElementById('cust-avatar-preview'); if(tempCustAvatar) { img.src = tempCustAvatar; img.style.display = 'inline-block'; } else img.style.display = 'none';
    const dict = translations[currentLang] || translations.fa;
    if(document.getElementById('cust-file-label')) document.getElementById('cust-file-label').innerText = dict['choose_file'] || 'Choose File';
    var list = document.getElementById('cust-phones-list'); list.innerHTML = ''; (c.phones||[]).forEach(p => addCustPhoneRow(p.label, p.number));
    _setPartyCodeBox('cust', c);
    openModal('modal-customer');
  }

  function uploadCustomerAvatar(e) { var f = e.target.files[0]; if(!f) return; var r = new FileReader(); r.onload = function(evt) { tempCustAvatar = evt.target.result; var img = document.getElementById('cust-avatar-preview'); img.src = tempCustAvatar; img.style.display = 'inline-block'; }; r.readAsDataURL(f); }

  function renderSuppliers() {
    const dict = translations[currentLang] || translations.fa;
    const isEn = (currentLang === 'en');
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var qRaw = document.getElementById('search-supplier') ? document.getElementById('search-supplier').value : '';
    var q = normalizeText(qRaw), html = '';
    (db.suppliers || []).filter(s => normalizeText(s.name).includes(q) || _partyCodeMatches(s, qRaw)).forEach(s => {
      var av = s.avatar ? '<img src="'+s.avatar+'" style="width:34px; height:34px; border-radius:50%; object-fit:cover; margin-left:8px;">' : '';
      var debtText = s.debt < 0 ? (isEn?'Prepaid: ':'پیش‌پرداخت: ') + fmt(Math.abs(s.debt)) + ' ' + unitStr : (isEn?'Creditor: ':'طلبکار: ') + fmt(s.debt) + ' ' + unitStr;
      var actionsRow = _renderPersonActionRow(
        'openLedgerModal(\'' + escapeJsArg(s.name) + '\', \'supplier\')',
        'editSupplier(' + s.id + ')',
        'deleteParty(\'supplier\', ' + s.id + ')',
        (isEn ? 'Ledger' : 'دفتر')
      );
      html += '<div class="list-row" style="display:block;">' +
        '<div style="display:flex; align-items:center;">' + av + '<div><b>' + escHtml(s.name) + '</b>' + _partyCodeBadge(s) + '<small style="display:block; color:var(--text-secondary);">' + debtText + '</small></div></div>' +
        actionsRow +
      '</div>';
    });
    document.getElementById('suppliers-list').innerHTML = html || ('<div style="text-align:center; color:#888; padding:12px;">'+(dict['no_supp_found']||(isEn?'No suppliers found':'تأمین‌کننده‌ای یافت نشد'))+'</div>');
  }

  function openSupplierModal() { 
    const isEn = (currentLang === 'en');
    tempSuppAvatar=''; 
    document.getElementById('supp-edit-id').value=''; 
    document.getElementById('supp-name').value=''; 
    document.getElementById('supp-address').value=''; 
    document.getElementById('supp-avatar-preview').style.display='none'; 
    document.getElementById('supp-phones-list').innerHTML=''; 
    const dict = translations[currentLang] || translations.fa;
    if(document.getElementById('supp-file-label')) document.getElementById('supp-file-label').innerText = dict['choose_file'] || 'Choose File';
    addSuppPhoneRow(isEn?'Office':'دفتر',''); 
    _setPartyCodeBox('supp', null);
    openModal('modal-supplier'); 
  }

  function editSupplier(id) {
    var s = db.suppliers.find(x => x.id === id); if(!s) return;
    document.getElementById('supp-edit-id').value = s.id; document.getElementById('supp-name').value = s.name;
    document.getElementById('supp-address').value = s.address||''; tempSuppAvatar = s.avatar||'';
    var img = document.getElementById('supp-avatar-preview'); if(tempSuppAvatar) { img.src = tempSuppAvatar; img.style.display = 'inline-block'; } else img.style.display = 'none';
    const dict = translations[currentLang] || translations.fa;
    if(document.getElementById('supp-file-label')) document.getElementById('supp-file-label').innerText = dict['choose_file'] || 'Choose File';
    var list = document.getElementById('supp-phones-list'); list.innerHTML = ''; (s.phones||[]).forEach(p => addSuppPhoneRow(p.label, p.number));
    _setPartyCodeBox('supp', s);
    openModal('modal-supplier');
  }

  function uploadSupplierAvatar(e) { var f = e.target.files[0]; if(!f) return; var r = new FileReader(); r.onload = function(evt) { tempSuppAvatar = evt.target.result; var img = document.getElementById('supp-avatar-preview'); img.src = tempSuppAvatar; img.style.display = 'inline-block'; }; r.readAsDataURL(f); }
