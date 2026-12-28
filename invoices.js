// ==========================================
// invoices.js - صدور و مدیریت فاکتورهای فروش و خرید (ایمن‌شده و یکپارچه)
// ==========================================

  var activePurItems = activePurItems || [];
  var activeSaleItems = activeSaleItems || [];
  var currentSalePaymentDetails = currentSalePaymentDetails || {};
  var currentPurPaymentDetails = currentPurPaymentDetails || {};
  var selectedSalePaymentTypeId = selectedSalePaymentTypeId || null;
  var selectedPurPaymentTypeId = selectedPurPaymentTypeId || null;
  var currentPreviewInvoice = currentPreviewInvoice || null;
  var currentPreviewType = currentPreviewType || 'sale';
  var _isSyncingInvoiceUnits = false;

  function _safeIsEn() {
    return (typeof currentLang !== 'undefined' && currentLang === 'en');
  }

  function _safeDict() {
    const isEn = _safeIsEn();
    if (typeof translations !== 'undefined' && translations) {
      return translations[currentLang] || translations[isEn ? 'en' : 'fa'] || {};
    }
    return {};
  }

  function _safeFmt(n) {
    var num = Number(n || 0);
    if (isNaN(num)) num = 0;
    if (typeof fmt === 'function') return fmt(num);
    return num.toLocaleString('en-US');
  }

  function _safeToPersianDigits(str) {
    if (typeof toPersianDigits === 'function') return toPersianDigits(str);
    return String(str).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);
  }

  function _toLatinDigits(str) {
    return String(str || '').replace(/[۰-۹]/g, function(d) {
      return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    });
  }

  function _toPersianDigitsPreservingLinks(str) {
    return String(str || '').split('\n').map(function(line) {
      if (/https?:\/\/|mailto:|`|@|[A-Za-z]\.[A-Za-z]{2}/.test(line)) {
        return _toLatinDigits(line);
      }
      return _safeToPersianDigits(line);
    }).join('\n');
  }

  function _safeNormalizeText(str) {
    if (typeof normalizeText === 'function') return normalizeText(str);
    return String(str || '').trim().toLowerCase();
  }

  function _preserveStarsInText(val) {
    return String(val || '').trim().replace(/\*/g, '✱');
  }

  function _safeGenerate15Code(serialIdx) {
    if (typeof generate15DigitCode === 'function') {
      return generate15DigitCode(serialIdx || 1, typeof currentLang !== 'undefined' ? currentLang : 'fa');
    }
    var now = new Date();
    var p = function(v, l) { return String(v).padStart(l || 2, '0'); };
    var ser = String(Math.min(999, Math.max(1, serialIdx || 1))).padStart(3, '0');
    return p(now.getFullYear(), 4) + p(now.getMonth() + 1, 2) + p(now.getDate(), 2) + p(now.getHours(), 2) + p(now.getMinutes(), 2) + ser;
  }

  var _partyPromptDismissedUntil = 0;
  var _partyPromptShowing = false;
  var _lastPartyPromptKind = '';
  var _lastPartyPromptAt = 0;

  function _hasRegisteredParty(kind) {
    if (typeof db === 'undefined' || !db) return false;
    var list = (kind === 'supplier') ? db.suppliers : db.customers;
    if (!Array.isArray(list) || list.length === 0) return false;
    return list.some(function(item) {
      return item && String(item.name || '').trim() !== '';
    });
  }

  function _notifyMissingParty(kind) {
    var nowMs = Date.now();
    if (_partyPromptShowing) return;
    if (nowMs < _partyPromptDismissedUntil) return;
    if (_lastPartyPromptKind === kind && (nowMs - _lastPartyPromptAt) < 1500) return;

    _partyPromptShowing = true;
    _lastPartyPromptKind = kind;
    _lastPartyPromptAt = nowMs;

    try {
      const isEn = _safeIsEn();
      if (kind === 'supplier') {
        alert(isEn
          ? 'No supplier is registered yet.\nPlease add a supplier from the Suppliers tab first.'
          : '⚠️ هیچ تأمین‌کننده‌ای ثبت نشده است.\nلطفاً ابتدا از تب «تأمین‌کنندگان» یک تأمین‌کننده جدید ثبت کنید.');
      } else {
        alert(isEn
          ? 'No customer is registered yet.\nPlease add a customer from the Customers tab first.'
          : '⚠️ هیچ مشتری‌ای ثبت نشده است.\nلطفاً ابتدا از تب «مشتریان» یک مشتری جدید ثبت کنید.');
      }
    } finally {
      _partyPromptShowing = false;
      _partyPromptDismissedUntil = Date.now() + 1200;
    }
  }

  function _bindSinglePartyPrompt(el, kind) {
    if (!el || el.dataset.emptyPromptBound === '4') return;
    el.dataset.emptyPromptBound = '4';

    var triggerIfEmpty = function(e) {
      if (_hasRegisteredParty(kind)) return;
      if (e && e.cancelable) e.preventDefault();
      if (e && e.stopPropagation) e.stopPropagation();

      if (_partyPromptShowing || Date.now() < _partyPromptDismissedUntil) {
        return;
      }

      try {
        if (typeof el.blur === 'function') el.blur();
      } catch (err) {}

      setTimeout(function() {
        _notifyMissingParty(kind);
      }, 60);
    };

    el.addEventListener('pointerdown', triggerIfEmpty, { capture: true, passive: false });
    el.addEventListener('keydown', function(e) {
      if (_hasRegisteredParty(kind)) return;
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        triggerIfEmpty(e);
      }
    }, true);
  }

  function attachEmptyPartyPrompts() {
    var custSel = document.getElementById('sale-customer');
    if (custSel) _bindSinglePartyPrompt(custSel, 'customer');

    var supSel = document.getElementById('pur-supplier');
    if (supSel) _bindSinglePartyPrompt(supSel, 'supplier');
  }

  function _renderExcessNoticeBanner(anchorElId, bannerId, messageText, isDanger) {
    var anchorEl = document.getElementById(anchorElId);
    if (!anchorEl) return;
    var parent = anchorEl.closest('.form-group') || anchorEl.parentElement;
    if (!parent) return;

    var existing = document.getElementById(bannerId);
    if (!messageText) {
      if (existing) existing.remove();
      return;
    }

    if (!existing) {
      existing = document.createElement('div');
      existing.id = bannerId;
      existing.style.marginTop = '6px';
      existing.style.padding = '8px 10px';
      existing.style.borderRadius = '8px';
      existing.style.fontSize = '0.78rem';
      existing.style.lineHeight = '1.5';
      existing.style.fontWeight = '600';
      parent.appendChild(existing);
    }

    existing.style.background = isDanger ? 'rgba(220, 53, 69, 0.12)' : 'rgba(255, 193, 7, 0.18)';
    existing.style.color = isDanger ? '#b02a37' : '#7a5a00';
    existing.style.border = isDanger ? '1px solid rgba(220, 53, 69, 0.35)' : '1px solid rgba(255, 193, 7, 0.45)';
    existing.textContent = messageText;
  }

  function _safePopulateSelects() {
    try {
      if (typeof populateSelects === 'function') {
        populateSelects();
      }
    } catch (e) {}

    const isEn = _safeIsEn();
    const dict = _safeDict();
    if (typeof db === 'undefined' || !db) return;

    var custSel = document.getElementById('sale-customer');
    if (custSel) {
      var defCust = isEn ? 'Select Customer' : 'انتخاب مشتری';
      var opts = '<option value="' + defCust + '">' + defCust + '</option>';
      (db.customers || []).forEach(function(c) {
        opts += '<option value="' + escHtml(c.name) + '">' + escHtml(c.name) + '</option>';
      });
      custSel.innerHTML = opts;
    }

    var supSel = document.getElementById('pur-supplier');
    if (supSel) {
      var defSup = isEn ? 'Select Supplier' : 'انتخاب تامین کننده';
      var sOpts = '<option value="' + defSup + '">' + defSup + '</option>';
      (db.suppliers || []).forEach(function(s) {
        sOpts += '<option value="' + escHtml(s.name) + '">' + escHtml(s.name) + '</option>';
      });
      supSel.innerHTML = sOpts;
    }

    var prodSel = document.getElementById('sale-input-prod');
    if (prodSel) {
      var ph = dict['select_product_ph'] || (isEn ? '-- Select a product --' : '-- انتخاب کالا --');
      prodSel.innerHTML = _buildProductOptionsHtml(ph);
    }

    cleanSaleProductDropdownOptions();
    attachEmptyPartyPrompts();
  }

  function cleanSaleProductDropdownOptions() {
    var prodSel = document.getElementById('sale-input-prod');
    if (!prodSel || typeof db === 'undefined' || !Array.isArray(db.products)) return;

    const isEn = _safeIsEn();
    const dict = _safeDict();
    var ph = dict['select_product_ph'] || (isEn ? '-- Select a product --' : '-- انتخاب کالا --');
    var prevVal = prodSel.value;

    prodSel.innerHTML = _buildProductOptionsHtml(ph);
    if (prevVal) {
      prodSel.value = prevVal;
    }
    _bindProductPicker();
    updateSaleSelectedStockBadge();
  }

  function _safeInitDateDropdowns(yId, mId, dId, dateObj) {
    try {
      if (typeof initDateDropdowns === 'function') {
        initDateDropdowns(yId, mId, dId, dateObj);
        return;
      }
    } catch (e) {}

    var yEl = document.getElementById(yId);
    var mEl = document.getElementById(mId);
    var dEl = document.getElementById(dId);
    if (!yEl || !mEl || !dEl) return;

    var now = new Date();
    var gy = (dateObj && dateObj.gy) ? dateObj.gy : now.getFullYear();
    var gm = (dateObj && dateObj.gm) ? dateObj.gm : (now.getMonth() + 1);
    var gd = (dateObj && dateObj.gd) ? dateObj.gd : now.getDate();

    if (!yEl.options.length) {
      for (var y = gy - 2; y <= gy + 2; y++) {
        yEl.innerHTML += '<option value="' + y + '">' + y + '</option>';
      }
    }
    if (!mEl.options.length) {
      for (var m = 1; m <= 12; m++) {
        mEl.innerHTML += '<option value="' + m + '">' + m + '</option>';
      }
    }
    if (!dEl.options.length) {
      for (var d = 1; d <= 31; d++) {
        dEl.innerHTML += '<option value="' + d + '">' + d + '</option>';
      }
    }
    yEl.value = gy;
    mEl.value = gm;
    dEl.value = gd;
  }

  function _safeSetDropdownsFromStr(yId, mId, dId, dateStr) {
    try {
      if (typeof setDropdownsFromDateStr === 'function') {
        setDropdownsFromDateStr(yId, mId, dId, dateStr);
        return;
      }
    } catch (e) {}
    if (!dateStr) return;
    var parts = String(dateStr).split(/[/-]/);
    if (parts.length === 3) {
      _safeInitDateDropdowns(yId, mId, dId, {
        gy: parseInt(parts[0], 10) || new Date().getFullYear(),
        gm: parseInt(parts[1], 10) || 1,
        gd: parseInt(parts[2], 10) || 1
      });
    }
  }

  function _safeGetDateFromDropdowns(yId, mId, dId) {
    try {
      if (typeof getDateFromDropdowns === 'function') {
        return getDateFromDropdowns(yId, mId, dId);
      }
    } catch (e) {}
    var y = document.getElementById(yId)?.value || new Date().getFullYear();
    var m = String(document.getElementById(mId)?.value || 1).padStart(2, '0');
    var d = String(document.getElementById(dId)?.value || 1).padStart(2, '0');
    return y + '/' + m + '/' + d;
  }

  function _safeSaveDb() {
    try {
      if (typeof saveDb === 'function') {
        saveDb();
        return;
      }
    } catch (e) {}
    try {
      if (typeof db !== 'undefined' && typeof STORAGE_KEY !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      }
    } catch (e) {}
    renderSales();
    renderPurchases();
  }

  function _safeOpenModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    if (typeof openModal === 'function') {
      try {
        openModal(id);
        modal.style.display = 'flex';
        return;
      } catch (e) {}
    }
    modal.style.display = 'flex';
    modal.classList.add('active');
  }

  function _safeCloseModal(id) {
    var modal = document.getElementById(id);
    if (!modal) return;
    if (typeof closeModal === 'function') {
      try {
        closeModal(id);
      } catch (e) {}
    }
    modal.style.display = 'none';
    modal.classList.remove('active');
  }

  function getAvailableInvoiceUnits(selectedUnit) {
    const isEn = _safeIsEn();
    var units = [];
    if (typeof db !== 'undefined' && db && db.settings && Array.isArray(db.settings.productUnits)) {
      units = db.settings.productUnits
        .filter(function(u) { return u && u.enabled && String(u.name || '').trim() !== ''; })
        .map(function(u) { return String(u.name).trim(); });
    }
    if (units.length === 0) {
      units = isEn ? ['pcs', 'kg'] : ['عدد', 'کیلوگرم'];
    }
    var selClean = String(selectedUnit || '').trim();
    if (selClean && units.indexOf(selClean) === -1) {
      units.unshift(selClean);
    }
    return units;
  }

  function syncInvoiceUnitPriceLabel(mode, unitName) {
    const isEn = _safeIsEn();
    const dict = _safeDict();
    var clean = String(unitName || '').trim() || (dict['unit_qty'] || (isEn ? 'pcs' : 'عدد'));
    var lblId = (mode === 'pur') ? 'pur-unit-price-label' : 'sale-unit-price-label';
    var inpId = (mode === 'pur') ? 'pur-input-price' : 'sale-input-price';
    var txt = isEn ? ('Price per ' + clean) : ('قیمت ' + clean);

    var lbl = document.getElementById(lblId);
    if (lbl) lbl.textContent = txt;

    var inp = document.getElementById(inpId);
    if (inp) inp.setAttribute('placeholder', txt);
  }

  function _cleanupDuplicatePriceLabels(priceGroup, activeLabelId) {
    if (!priceGroup) return;
    priceGroup.querySelectorAll('label').forEach(function(lbl) {
      if (lbl.id !== activeLabelId) {
        lbl.remove();
      }
    });
  }

  function _alignSaleRowControls(qtyGroup, unitGroup, priceGroup, qtyInp, uSel, priceInp) {
    [qtyGroup, unitGroup, priceGroup].forEach(function(grp) {
      if (!grp) return;
      grp.style.display = 'flex';
      grp.style.flexDirection = 'column';
      grp.style.justifyContent = 'flex-end';
      grp.style.minWidth = '0';
      grp.style.marginBottom = '0';
      grp.querySelectorAll('label').forEach(function(lbl) {
        lbl.style.whiteSpace = 'nowrap';
        lbl.style.overflow = 'hidden';
        lbl.style.textOverflow = 'ellipsis';
        lbl.style.marginBottom = '4px';
      });
    });
    [qtyInp, uSel, priceInp].forEach(function(ctrl) {
      if (!ctrl) return;
      ctrl.style.height = '40px';
      ctrl.style.minHeight = '40px';
      ctrl.style.width = '100%';
      ctrl.style.boxSizing = 'border-box';
      ctrl.style.marginTop = '0';
      ctrl.style.marginBottom = '0';
    });
  }

  function ensureInvoiceUnitControls(mode, preferredUnit) {
    if (_isSyncingInvoiceUnits) return;
    _isSyncingInvoiceUnits = true;
    try {
      const isEn = _safeIsEn();
      const dict = _safeDict();
      var isPur = (mode === 'pur');
      var qtyInp = document.getElementById(isPur ? 'pur-input-qty' : 'sale-input-qty');
      var priceInp = document.getElementById(isPur ? 'pur-input-price' : 'sale-input-price');
      if (!qtyInp || !priceInp) return;

      var qtyGroup = qtyInp.closest('.form-group');
      var priceGroup = priceInp.closest('.form-group');
      var row = qtyGroup ? qtyGroup.parentElement : null;
      if (!row) return;

      var selId = isPur ? 'pur-input-unit' : 'sale-input-unit';
      var grpId = isPur ? 'pur-unit-group' : 'sale-unit-group';
      var priceLblId = isPur ? 'pur-unit-price-label' : 'sale-unit-price-label';

      row.style.display = 'grid';
      row.style.gridTemplateColumns = '0.85fr 1fr 1.15fr';
      row.style.gap = '8px';
      row.style.alignItems = isPur ? 'end' : 'stretch';

      if (qtyGroup && !qtyGroup.querySelector('label')) {
        var qLbl = document.createElement('label');
        qLbl.className = 'form-label';
        qLbl.setAttribute('for', qtyInp.id);
        qLbl.textContent = dict['quantity'] || (isEn ? 'Qty' : 'تعداد');
        qtyGroup.insertBefore(qLbl, qtyInp);
      }

      var unitGroup = document.getElementById(grpId);
      if (!unitGroup) {
        unitGroup = document.createElement('div');
        unitGroup.id = grpId;
        unitGroup.className = 'form-group';
        unitGroup.style.marginBottom = qtyGroup ? (qtyGroup.style.marginBottom || '0px') : '0px';

        var uLbl = document.createElement('label');
        uLbl.className = 'form-label';
        uLbl.setAttribute('for', selId);
        uLbl.textContent = isEn ? 'Unit' : 'واحد';

        var uSel = document.createElement('select');
        uSel.id = selId;
        uSel.className = 'form-select';
        uSel.onchange = function() {
          syncInvoiceUnitPriceLabel(mode, this.value);
        };

        unitGroup.appendChild(uLbl);
        unitGroup.appendChild(uSel);
        if (priceGroup && priceGroup.parentElement === row) {
          row.insertBefore(unitGroup, priceGroup);
        } else {
          row.appendChild(unitGroup);
        }
      }

      if (priceGroup) {
        _cleanupDuplicatePriceLabels(priceGroup, priceLblId);
        var pLbl = document.getElementById(priceLblId);
        if (!pLbl) {
          pLbl = document.createElement('label');
          pLbl.id = priceLblId;
          pLbl.className = 'form-label';
          pLbl.setAttribute('for', priceInp.id);
          priceGroup.insertBefore(pLbl, priceInp);
        }
      }

      var sel = document.getElementById(selId);
      if (sel) {
        var curVal = preferredUnit || sel.value || '';
        var avail = getAvailableInvoiceUnits(curVal);
        var chosen = (curVal && avail.indexOf(curVal) !== -1) ? curVal : avail[0];
        sel.innerHTML = avail.map(function(u) {
          var esc = String(u).replace(/"/g, '&quot;');
          return '<option value="' + esc + '"' + (u === chosen ? ' selected' : '') + '>' + u + '</option>';
        }).join('');
        syncInvoiceUnitPriceLabel(mode, chosen);
      }

      if (!isPur) {
        _alignSaleRowControls(qtyGroup, unitGroup, priceGroup, qtyInp, sel, priceInp);
      }
    } finally {
      _isSyncingInvoiceUnits = false;
    }
  }

  function _ensureSaleStockBadgeInLabelRow() {
    var prodSelect = document.getElementById('sale-input-prod');
    if (!prodSelect) return null;

    var badge = document.getElementById('sale-selected-stock-badge');
    var prodGroup = prodSelect.closest('.form-group');
    var labelEl = null;

    if (prodGroup) {
      var labels = prodGroup.querySelectorAll('label');
      for (var i = 0; i < labels.length; i++) {
        var txt = (labels[i].textContent || '').trim();
        if (txt.includes('انتخاب کالا') || txt.toLowerCase().includes('select product')) {
          labelEl = labels[i];
          break;
        }
      }
      if (!labelEl && labels.length > 0) {
        labelEl = labels[0];
      }
    }

    if (!labelEl && prodSelect.parentElement) {
      var prev = prodSelect.previousElementSibling;
      while (prev) {
        if (prev.tagName === 'LABEL' || (prev.textContent && prev.textContent.trim().includes('انتخاب کالا'))) {
          labelEl = prev;
          break;
        }
        prev = prev.previousElementSibling;
      }
    }

    if (labelEl) {
      var headerRow = labelEl.parentElement;
      if (!headerRow || headerRow === prodGroup || headerRow === prodSelect.parentElement) {
        var rowWrap = document.createElement('div');
        rowWrap.className = 'sale-prod-label-row';
        labelEl.parentNode.insertBefore(rowWrap, labelEl);
        rowWrap.appendChild(labelEl);
        headerRow = rowWrap;
      }

      headerRow.style.display = 'flex';
      headerRow.style.flexDirection = 'row';
      headerRow.style.alignItems = 'center';
      headerRow.style.justifyContent = 'space-between';
      headerRow.style.gap = '8px';
      headerRow.style.width = '100%';
      headerRow.style.marginBottom = '6px';

      labelEl.style.marginBottom = '0';
      labelEl.style.flex = '1';
      labelEl.style.minWidth = '0';

      var scanScope = headerRow.parentElement || document;
      scanScope.querySelectorAll('[id="sale-selected-stock-badge"], .sale-stock-badge, .stock-badge').forEach(function(el) {
        if (badge && el === badge) return;
        var t = (el.textContent || '').trim();
        if ((t.includes('موجودی') || t.toLowerCase().includes('stock')) && t.length < 40) {
          el.remove();
        }
      });

      if (!badge) {
        badge = document.createElement('span');
        badge.id = 'sale-selected-stock-badge';
        badge.className = 'sale-stock-badge';
      }

      if (badge.parentElement !== headerRow) {
        headerRow.appendChild(badge);
      }

      badge.style.display = 'inline-flex';
      badge.style.alignItems = 'center';
      badge.style.justifyContent = 'center';
      badge.style.padding = '2px 10px';
      badge.style.borderRadius = '999px';
      badge.style.fontSize = '0.76rem';
      badge.style.fontWeight = '700';
      badge.style.lineHeight = '1.3';
      badge.style.whiteSpace = 'nowrap';
      badge.style.flexShrink = '0';
    }

    return badge;
  }

  function updateSaleSelectedStockBadge() {
    _syncProductPickerButton();
    var badge = _ensureSaleStockBadgeInLabelRow();
    var prodSelect = document.getElementById('sale-input-prod');
    if (!badge) return;

    const isEn = _safeIsEn();
    const dict = _safeDict();
    var unitStr = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
    var labelPrefix = isEn ? 'Stock: ' : 'موجودی: ';

    badge.classList.remove('is-ok', 'is-low', 'is-zero');

    if (!prodSelect || !prodSelect.value) {
      badge.textContent = labelPrefix + '—';
      badge.style.background = 'rgba(120, 120, 135, 0.14)';
      badge.style.color = 'var(--text-secondary, #555)';
      badge.style.border = '1px solid rgba(120, 120, 135, 0.25)';
      return;
    }

    var p = (typeof db !== 'undefined' && Array.isArray(db.products))
      ? db.products.find(function(x) { return String(x.id) === String(prodSelect.value); })
      : null;

    if (!p) {
      badge.textContent = labelPrefix + '—';
      badge.style.background = 'rgba(120, 120, 135, 0.14)';
      badge.style.color = 'var(--text-secondary, #555)';
      badge.style.border = '1px solid rgba(120, 120, 135, 0.25)';
      return;
    }

    var rawQty = parseFloat(p.qty !== undefined ? p.qty : (p.stock !== undefined ? p.stock : 0));
    var qtyVal = isNaN(rawQty) ? 0 : rawQty;
    var pUnit = p.unit || unitStr;

    badge.textContent = labelPrefix + _safeFmt(qtyVal) + ' ' + pUnit;

    if (qtyVal <= 0) {
      badge.classList.add('is-zero');
      badge.style.background = 'rgba(220, 53, 69, 0.14)';
      badge.style.color = '#c82333';
      badge.style.border = '1px solid rgba(220, 53, 69, 0.3)';
    } else if (qtyVal <= 5) {
      badge.classList.add('is-low');
      badge.style.background = 'rgba(255, 193, 7, 0.18)';
      badge.style.color = '#856404';
      badge.style.border = '1px solid rgba(255, 193, 7, 0.38)';
    } else {
      badge.classList.add('is-ok');
      badge.style.background = 'rgba(25, 135, 84, 0.14)';
      badge.style.color = '#146c43';
      badge.style.border = '1px solid rgba(25, 135, 84, 0.3)';
    }
  }

  function generateInvoiceFooterDetails() {
    if (typeof db === 'undefined' || !db || !db.settings) return '';
    var html = '';
    var divider = '<div class="invoice-divider" style="margin:3px 0; text-align:center; font-size:0.74rem; line-height:1.25;">━━━━━━ • ✿ • ━━━━━━</div>';
    var hasContent = false;
    const isEn = _safeIsEn();

    var enabledBanks = (db.settings.banks || []).filter(function(b) {
      return b && b.enabled === true && (
        (b.bankName && String(b.bankName).trim() !== '') ||
        (b.cardNumber && String(b.cardNumber).trim() !== '') ||
        (b.iban && String(b.iban).trim() !== '')
      );
    });

    var enabledCryptos = (db.settings.cryptos || []).filter(function(c) {
      return c && c.enabled === true && c.walletAddress && String(c.walletAddress).trim() !== '';
    });

    if (enabledBanks.length > 0 || enabledCryptos.length > 0) {
      hasContent = true;
      html += divider + '<div class="invoice-section-title" style="margin-bottom:2px; line-height:1.3;">' +
        (isEn ? '💳 Payment Methods & Accounts:' : '💳 روش‌ها و حساب‌های پرداخت:') +
      '</div>';

      enabledBanks.forEach(function(b) {
        var bankName = b.bankName ? String(b.bankName).trim() : '';
        var cardPart = b.cardNumber ? String(b.cardNumber).trim() : '';
        var ibanPart = b.iban ? (isEn ? 'IBAN: ' : 'شبا: ') + String(b.iban).trim() : '';
        var topLine = (bankName ? bankName + ': ' : '') + cardPart;

        html += '<div style="margin-bottom:2px; line-height:1.3; font-size:0.76rem;">';
        if (topLine.trim() !== '') {
          html += '<div>' + escHtml(topLine.trim()) + '</div>';
        }
        if (ibanPart !== '') {
          html += '<div style="font-family:monospace; font-size:0.7rem; line-height:1.25; color:var(--text-secondary);">' + escHtml(ibanPart) + '</div>';
        }
        html += '</div>';
      });

      if (enabledBanks.length && enabledCryptos.length) html += '<div style="height:8px;"></div>';
      enabledCryptos.forEach(function(c) {
        var cleanWallet = _toLatinDigits(String(c.walletAddress).trim());
        html += '<div style="margin-bottom:2px; line-height:1.3; font-size:0.76rem;">🪙 ' +
          (c.coinName ? escHtml(String(c.coinName).trim()) + ': ' : '') +
          '<span style="font-family:monospace; font-size:0.7rem;">' + escHtml(cleanWallet) + '</span>' +
        '</div>';
      });
    }

    var enabledPhones = (db.settings.phones || []).filter(function(p) {
      return p && p.enabled === true && p.number && String(p.number).trim() !== '';
    });

    var enabledAddrs = (db.settings.standaloneAddresses || []).filter(function(a) {
      return a && a.enabled === true && a.text && String(a.text).trim() !== '';
    });

    var enabledSocials = (db.settings.socials || []).filter(function(s) {
      return s && s.enabled === true && (s.link || s.name);
    });

    if (enabledPhones.length > 0 || enabledAddrs.length > 0 || enabledSocials.length > 0) {
      hasContent = true;
      html += divider + '<div class="invoice-section-title" style="margin-bottom:2px; line-height:1.3;">' +
        (isEn ? '📋 Seller Info & Contact:' : '📋 اطلاعات و راه‌های ارتباط با فروشنده:') +
      '</div>';

      enabledPhones.forEach(function(p) {
        html += '<div style="line-height:1.3; font-size:0.76rem;">📞 ' +
          (isEn ? 'Phone: ' : 'شماره تماس: ') + escHtml(String(p.number).trim()) +
        '</div>';
      });

      enabledAddrs.forEach(function(a) {
        html += '<div style="line-height:1.3; font-size:0.76rem;">📍 ' +
          (isEn ? 'Address: ' : 'آدرس: ') + escHtml(String(a.text).trim()) +
        '</div>';
      });

      if (enabledSocials.length > 0) {
        var socItems = enabledSocials.map(function(s) {
          var sInfo = (typeof getSocialInfo === 'function') ? getSocialInfo(s.type) : { name: s.type || 'Link' };
          var name = s.name || sInfo.name;
          var link = s.link ? _toLatinDigits(String(s.link).trim()) : '';
          if (link !== '') {
            if (!link.startsWith('http') && !link.startsWith('mailto:')) {
              if (s.type === 'telegram') link = 'https://t.me/' + link.replace('@', '');
              else if (s.type === 'eitaa') link = 'https://eitaa.com/' + link.replace('@', '');
              else if (s.type === 'instagram') link = 'https://instagram.com/' + link.replace('@', '');
              else link = 'https://' + link;
            }
            return name + ': ' + link.replace(/^(https?:\/\/(www\.)?|mailto:)/, '');
          }
          return name;
        });
        html += '<div style="line-height:1.3; font-size:0.74rem; word-break:break-word;">' + socItems.map(escHtml).join('<br>') + '</div>';
      }
    }

    if (!hasContent) return '';
    return '<div class="invoice-footer-section" style="padding-bottom:2px;">' + html + '</div>';
  }

  function generateInvoiceTextDetails(obj, type) {
    if (typeof db === 'undefined' || !db || !db.settings) return '';
    var text = '';
    var divider = '━━━━━━ • ✿ • ━━━━━━';
    const isEn = _safeIsEn();

    var enabledBanks = (db.settings.banks || []).filter(b => b.enabled && (b.bankName || b.cardNumber || b.iban));
    var enabledCryptos = (db.settings.cryptos || []).filter(c => c.enabled && c.walletAddress && c.walletAddress.trim() !== '');

    if (enabledBanks.length > 0 || enabledCryptos.length > 0) {
      text += divider + '\n' + (isEn ? '💳 **Payment Methods & Accounts:**\n' : '💳 **روش‌ها و حساب‌های پرداخت:**\n');
      var paymentLines = [];

      enabledBanks.forEach(b => {
        var bankName = b.bankName ? String(b.bankName).trim() : '';
        var cardVal = b.cardNumber ? _preserveStarsInText(b.cardNumber) : '';
        var ibanVal = b.iban ? _preserveStarsInText(b.iban) : '';
        var bankLines = [];

        var firstLine = (bankName ? bankName + ': ' : '') + cardVal;
        if (firstLine.trim() !== '') {
          bankLines.push(firstLine.trim());
        }
        if (ibanVal) {
          bankLines.push((isEn ? 'IBAN: ' : 'شبا: ') + ibanVal);
        }

        if (bankLines.length > 0) {
          paymentLines.push(bankLines.join('\n'));
        }
      });

      if (enabledBanks.length && enabledCryptos.length) paymentLines.push('');
      enabledCryptos.forEach(c => {
        var cleanWallet = _toLatinDigits(c.walletAddress.trim());
        var cLine = '🪙 ' + (c.coinName ? c.coinName + ': ' : '') + '`' + cleanWallet + '`';
        paymentLines.push(cLine);
      });

      text += paymentLines.join('\n') + '\n' + divider + '\n';
    }

    var enabledPhones = (db.settings.phones || []).filter(p => p.enabled && p.number && p.number.trim() !== '');
    var enabledAddrs = (db.settings.standaloneAddresses || []).filter(a => a.enabled && a.text && a.text.trim() !== '');
    var enabledSocials = (db.settings.socials || []).filter(s => s.enabled && (s.link || s.name));

    if (enabledPhones.length > 0 || enabledAddrs.length > 0 || enabledSocials.length > 0) {
      text += (isEn ? '📋 **Seller Info & Contact:**\n' : '📋 **اطلاعات و راه‌های ارتباط با فروشنده:**\n');
      var contactLines = [];

      enabledPhones.forEach(p => {
        contactLines.push('📞 ' + (isEn ? 'Phone: ' : 'شماره تماس: ') + p.number.trim());
      });

      enabledAddrs.forEach(a => {
        contactLines.push('📍 ' + (isEn ? 'Address: ' : 'آدرس: ') + a.text.trim());
      });

      if (enabledSocials.length > 0) {
        var socItems = enabledSocials.map(s => {
          var sInfo = (typeof getSocialInfo === 'function') ? getSocialInfo(s.type) : { name: s.type || 'Link' };
          var name = s.name || sInfo.name;
          var link = s.link ? _toLatinDigits(s.link.trim()) : '';
          if (link !== '') {
            if (!link.startsWith('http') && !link.startsWith('mailto:')) {
              if (s.type === 'telegram') link = 'https://t.me/' + link.replace('@', '');
              else if (s.type === 'eitaa') link = 'https://eitaa.com/' + link.replace('@', '');
              else if (s.type === 'instagram') link = 'https://instagram.com/' + link.replace('@', '');
              else link = 'https://' + link;
            }
            return name + ': ' + link.replace(/^(https?:\/\/(www\.)?|mailto:)/, '');
          } else {
            return name;
          }
        });
        contactLines.push(socItems.join('\n'));
      }

      text += contactLines.join('\n') + '\n' + divider + '\n';
    }

    if (enabledBanks.length === 0 && enabledCryptos.length === 0 && enabledPhones.length === 0 && enabledAddrs.length === 0 && enabledSocials.length === 0) {
      text += divider + '\n';
    }

    // خط پشتیبانی از ماژول creator-contact.js گرفته می‌شود (یک منبع واحد برای اطلاعات تماس)
    text += (typeof getCreatorSupportLine === 'function')
      ? getCreatorSupportLine(isEn)
      : (isEn
        ? '🛠️ **Support:** Telegram(https://t.me/pvmyan) • Email(vaheban@gmail.com)'
        : '🛠️ **ارتباط با پشتیبانی برنامه:** تلگرام(https://t.me/pvmyan) • ایتا(https://eitaa.com/Alin100) • جیمیل(vaheban@gmail.com)');
    return text;
  }

  function _isPurchaseMode(mode) {
    return mode === 'purchase' || mode === 'pur';
  }

  function _getDefaultCreditLabel(isEn, mode) {
    if (_isPurchaseMode(mode)) {
      return isEn ? 'Credit / Unpaid' : 'نسیه / بدون پرداختی';
    }
    return isEn ? 'Credit / Unpaid' : 'نسیه / بدون دریافتی';
  }

  function _getPaymentTypesList(mode) {
    const isEn = _safeIsEn();
    var creditName = _getDefaultCreditLabel(isEn, mode);
    var defaultCreditObj = {
      id: 'pt_default_credit_unpaid',
      name: creditName,
      fields: []
    };

    if (typeof db !== 'undefined' && db && db.settings) {
      if (!Array.isArray(db.settings.paymentTypes)) {
        db.settings.paymentTypes = [];
      }
      var hasCredit = db.settings.paymentTypes.some(function(t) {
        if (!t) return false;
        if (t.id === 'pt_default_credit_unpaid') return true;
        var nm = String(t.name || '').trim().toLowerCase();
        return nm.includes('نسیه') || nm.includes('بدون دریافتی') || nm.includes('بدون پرداختی') || nm.includes('credit') || nm.includes('unpaid');
      });
      if (!hasCredit) {
        db.settings.paymentTypes.push(defaultCreditObj);
      }
      return db.settings.paymentTypes;
    }
    return [defaultCreditObj];
  }

  function _resolveInvoicePaymentDisplayName(methodName, paidAmount, remainingAmount, mode) {
    const isEn = _safeIsEn();
    var creditLabel = _getDefaultCreditLabel(isEn, mode);
    var cleanName = String(methodName || '').trim();
    var paidNum = Number(paidAmount || 0);
    var remNum = Number(remainingAmount || 0);

    var lower = cleanName.toLowerCase();
    var isDefaultCreditVariant = (
      lower === 'نسیه / بدون دریافتی' ||
      lower === 'نسیه / بدون پرداختی' ||
      lower === 'نسیه' ||
      lower === 'credit / unpaid' ||
      lower === 'credit'
    );

    if (paidNum <= 0 && remNum > 0) {
      if (!cleanName || lower === 'نقد' || lower === 'نقدی' || lower === 'cash' || isDefaultCreditVariant) {
        return creditLabel;
      }
    }
    return cleanName || (paidNum > 0 ? (isEn ? 'Cash' : 'نقد') : creditLabel);
  }

  function renderSalePaymentChips() {
    var container = document.getElementById('sale-payment-chips-container');
    var detailsContainer = document.getElementById('sale-payment-details-container');
    if (!container || !detailsContainer) return;
    const isEn = _safeIsEn();

    var types = _getPaymentTypesList('sale');
    if (types.length === 0) {
      container.innerHTML = '<span style="font-size:0.75rem; color:#888;">' + (isEn ? 'No payment type defined.' : 'نوعی تعریف نشده است.') + '</span>';
      detailsContainer.style.display = 'none';
      return;
    }

    if (!selectedSalePaymentTypeId || !types.some(t => t.id === selectedSalePaymentTypeId)) {
      selectedSalePaymentTypeId = types[0].id;
    }

    var chipsHtml = '';
    types.forEach(pt => {
      var isActive = (pt.id === selectedSalePaymentTypeId);
      chipsHtml += '<span class="category-chip ' + (isActive ? 'active' : '') + '" onclick="selectSalePaymentType(\'' + pt.id + '\')">' +
        '<i class="fas ' + (isActive ? 'fa-check-circle' : 'fa-circle') + '"></i> ' + escHtml(pt.name || (isEn ? 'Untitled' : 'بدون عنوان')) +
      '</span>';
    });
    container.innerHTML = chipsHtml;
    renderSalePaymentDetailsBox();
  }

  function selectSalePaymentType(ptId) {
    saveCurrentPaymentFieldsToState();
    selectedSalePaymentTypeId = ptId;
    renderSalePaymentChips();
  }

  function saveCurrentPaymentFieldsToState() {
    var detailsContainer = document.getElementById('sale-payment-details-container');
    if (!detailsContainer || !selectedSalePaymentTypeId) return;
    var inputs = detailsContainer.querySelectorAll('.sale-pt-detail-inp');
    if (inputs.length > 0) {
      if (!currentSalePaymentDetails[selectedSalePaymentTypeId]) {
        currentSalePaymentDetails[selectedSalePaymentTypeId] = {};
      }
      inputs.forEach(inp => {
        var fId = inp.getAttribute('data-field-id');
        currentSalePaymentDetails[selectedSalePaymentTypeId][fId] = inp.value;
      });
    }
  }

  function renderSalePaymentDetailsBox() {
    var detailsContainer = document.getElementById('sale-payment-details-container');
    if (!detailsContainer) return;
    const isEn = _safeIsEn();

    var types = _getPaymentTypesList('sale');
    var activePt = types.find(t => t.id === selectedSalePaymentTypeId);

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
          : 'نوع پرداخت <b>«' + escHtml(activePt.name) + '»</b> نیاز به کادر جزئیات اضافی ندارد.') +
      '</div>';
      return;
    }

    detailsContainer.style.display = 'block';
    var savedVals = currentSalePaymentDetails[activePt.id] || {};
    var html = '<div style="font-size:0.78rem; font-weight:bold; color:var(--primary); margin-bottom:8px;">' +
      '<i class="fas fa-edit"></i> ' + (isEn ? escHtml(activePt.name) + ' details:' : 'جزئیات ' + escHtml(activePt.name) + ':') +
    '</div>';

    fields.forEach(f => {
      var val = savedVals[f.id] || '';
      html += '<div class="form-group" style="margin-bottom:8px;">' +
        '<label class="form-label" style="font-size:0.76rem;">' + escHtml(f.label || '') + '</label>' +
        '<input type="text" class="form-input sale-pt-detail-inp" data-field-id="' + f.id + '" value="' + escHtml(val) + '" placeholder="' + escHtml(f.placeholder || '') + '" oninput="saveCurrentPaymentFieldsToState()">' +
      '</div>';
    });

    detailsContainer.innerHTML = html;
  }

  function renderPurPaymentChips() {
    var container = document.getElementById('pur-payment-chips-container');
    var detailsContainer = document.getElementById('pur-payment-details-container');
    if (!container || !detailsContainer) return;
    const isEn = _safeIsEn();

    var types = _getPaymentTypesList('pur');
    if (types.length === 0) {
      container.innerHTML = '<span style="font-size:0.75rem; color:#888;">' + (isEn ? 'No payment type defined.' : 'نوعی تعریف نشده است.') + '</span>';
      detailsContainer.style.display = 'none';
      return;
    }

    if (!selectedPurPaymentTypeId || !types.some(t => t.id === selectedPurPaymentTypeId)) {
      selectedPurPaymentTypeId = types[0].id;
    }

    var chipsHtml = '';
    types.forEach(pt => {
      var isActive = (pt.id === selectedPurPaymentTypeId);
      chipsHtml += '<span class="category-chip ' + (isActive ? 'active' : '') + '" onclick="selectPurPaymentType(\'' + pt.id + '\')">' +
        '<i class="fas ' + (isActive ? 'fa-check-circle' : 'fa-circle') + '"></i> ' + escHtml(pt.name || (isEn ? 'Untitled' : 'بدون عنوان')) +
      '</span>';
    });
    container.innerHTML = chipsHtml;
    renderPurPaymentDetailsBox();
  }

  function selectPurPaymentType(ptId) {
    saveCurrentPurPaymentFieldsToState();
    selectedPurPaymentTypeId = ptId;
    renderPurPaymentChips();
  }

  function saveCurrentPurPaymentFieldsToState() {
    var detailsContainer = document.getElementById('pur-payment-details-container');
    if (!detailsContainer || !selectedPurPaymentTypeId) return;
    var inputs = detailsContainer.querySelectorAll('.pur-pt-detail-inp');
    if (inputs.length > 0) {
      if (!currentPurPaymentDetails[selectedPurPaymentTypeId]) {
        currentPurPaymentDetails[selectedPurPaymentTypeId] = {};
      }
      inputs.forEach(inp => {
        var fId = inp.getAttribute('data-field-id');
        currentPurPaymentDetails[selectedPurPaymentTypeId][fId] = inp.value;
      });
    }
  }

  function renderPurPaymentDetailsBox() {
    var detailsContainer = document.getElementById('pur-payment-details-container');
    if (!detailsContainer) return;
    const isEn = _safeIsEn();

    var types = _getPaymentTypesList('pur');
    var activePt = types.find(t => t.id === selectedPurPaymentTypeId);

    if (!activePt) {
      detailsContainer.style.display = 'none';
      return;
    }

    var fields = activePt.fields || [];
    if (fields.length === 0) {
      detailsContainer.style.display = 'block';
      detailsContainer.innerHTML = '<div style="font-size:0.78rem; color:var(--text-secondary); text-align:center; padding:4px;">' +
        '<i class="fas fa-info-circle text-danger"></i> ' +
        (isEn
          ? 'Payment method <b>"' + escHtml(activePt.name) + '"</b> does not require extra detail fields.'
          : 'روش پرداخت <b>«' + escHtml(activePt.name) + '»</b> نیاز به کادر جزئیات اضافی ندارد.') +
      '</div>';
      return;
    }

    detailsContainer.style.display = 'block';
    var savedVals = currentPurPaymentDetails[activePt.id] || {};
    var html = '<div style="font-size:0.78rem; font-weight:bold; color:var(--danger); margin-bottom:8px;">' +
      '<i class="fas fa-edit"></i> ' + (isEn ? escHtml(activePt.name) + ' payment details:' : 'جزئیات پرداخت ' + escHtml(activePt.name) + ':') +
    '</div>';

    fields.forEach(f => {
      var val = savedVals[f.id] || '';
      html += '<div class="form-group" style="margin-bottom:8px;">' +
        '<label class="form-label" style="font-size:0.76rem;">' + escHtml(f.label || '') + '</label>' +
        '<input type="text" class="form-input pur-pt-detail-inp" data-field-id="' + f.id + '" value="' + escHtml(val) + '" placeholder="' + escHtml(f.placeholder || '') + '" oninput="saveCurrentPurPaymentFieldsToState()">' +
      '</div>';
    });

    detailsContainer.innerHTML = html;
  }

  function shareInvoiceAsText() {
    if (!currentPreviewInvoice) return;
    const isEn = _safeIsEn();
    const dict = _safeDict();
    var obj = currentPreviewInvoice;
    var isProforma = (currentPreviewType === 'proforma');
    var isSale = (currentPreviewType === 'sale' || isProforma);
    var invoiceTitle = isProforma ? (isEn ? 'Proforma Invoice' : 'پیش‌فاکتور')
      : (isSale ? (isEn ? 'Sales Invoice' : 'فاکتور فروش') : (isEn ? 'Purchase Invoice' : 'فاکتور خرید'));
    var partyTitle = isSale ? (isEn ? 'Customer:' : 'مشتری:') : (isEn ? 'Supplier:' : 'تأمین‌کننده:');
    var partyName = isSale ? (obj.customer || '') : (obj.supplier || '');
    var subtotalAmount = Number(obj.subtotal || obj.total || 0);
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var qtyUnitStr = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
    var codeLbl = isEn ? 'Code:' : 'کد:';
    var fcLbl = isEn ? 'Factory:' : 'شرکتی:';
    var unitPriceLbl = isEn ? 'Rate:' : 'فی:';
    var totalRowLbl = isEn ? 'Total:' : 'جمع:';

    var fmtNum = function(val) {
      var s = _safeFmt(val);
      return isEn ? s : _safeToPersianDigits(s);
    };
    var fmtTxt = function(val) {
      var s = String(val || '');
      return isEn ? s : _safeToPersianDigits(s);
    };

    var storeTitle = (typeof db !== 'undefined' && db.settings && db.settings.title)
      ? db.settings.title
      : (isEn ? 'Frooshyar' : 'فروش‌یار');

    var text = '🛒 ' + storeTitle + '\n';
    text += '📄 ' + invoiceTitle + '\n';
    text += '━━━━━━ • ✿ • ━━━━━━\n';
    text += (isEn ? '📅 Date: ' : '📅 تاریخ: ') + fmtTxt(obj.date) + '\n';
    var _noTxt = (Number(obj.invoiceNo) > 0) ? formatCodeDigits(obj.invoiceNo) : fmtTxt(String(obj.id || '').slice(-6));
    text += (isProforma ? (isEn ? '🔢 Proforma #: #' : '🔢 شماره پیش‌فاکتور: #') : (isEn ? '🔢 Invoice #: #' : '🔢 شماره فاکتور: #')) + _noTxt +
      (obj.legacyCode ? (isEn ? ' (previously #' : ' (شماره قبلی #') + formatCodeDigits(obj.legacyCode) + ')' : '') + '\n';
    text += '👤 ' + partyTitle + ' ' + partyName + '\n';
    text += '━━━━━━ • ✿ • ━━━━━━\n';
    text += (isEn ? '📦 Items List:\n' : '📦 لیست اقلام:\n');

    if (obj.items && Array.isArray(obj.items)) {
      obj.items.forEach(function(it, idx) {
        var qtyNum = parseFloat(it.qty) || 0;
        var priceNum = Number(it.unitPrice || 0);
        var rowTotal = qtyNum * priceNum;
        var uName = it.unit || qtyUnitStr;

        var codeLine = codeLbl + '(' + fmtTxt(it.barcode || '-') + ')';
        if (it.factoryBarcode) {
          codeLine += ' | ' + fcLbl + '(' + fmtTxt(it.factoryBarcode) + ')';
        }

        var priceLine = unitPriceLbl + '(' + fmtNum(priceNum) + ') | ' + totalRowLbl + '(' + fmtNum(rowTotal) + ') ' + unitStr;

        // هر قلم یک بلوک جدا: خط عنوان با 🔹 ، دو خط جزئیات با تورفتگی، و یک خط خالی تا قلم بعدی
        text += '\n🔹 ' + fmtTxt(idx + 1) + ') ' + (it.name || '') + ' (' + fmtTxt(qtyNum) + ' ' + uName + ')\n';
        text += '   ' + codeLine + '\n';
        text += '   ' + priceLine + '\n';
      });
    }

    if (isProforma) {
      text += '\n━━━━━━ • ✿ • ━━━━━━\n';
      text += (isEn ? '💳 Total: ' : '💳 جمع کل: ') + fmtNum(subtotalAmount) + ' ' + unitStr;
    } else {
      text += '\n━━━━━━ • ✿ • ━━━━━━\n';
      text += (isEn ? '💳 Subtotal: ' : '💳 مبلغ فاکتور: ') + fmtNum(subtotalAmount) + ' ' + unitStr + '\n';
      if (obj.discount && Number(obj.discount) > 0) {
        text += (isEn ? '🏷️ Discount: ' : '🏷️ تخفیف: ') + fmtNum(obj.discount) + ' ' + unitStr + '\n';
      }

      var paidVal = isSale ? Number(obj.received || 0) : Number(obj.paid || 0);
      var remVal = Number(obj.remaining || 0);
      var excessVal = Number(obj.excess || 0);
      var resolvedPayName = _resolveInvoicePaymentDisplayName(obj.paymentTypeName, paidVal, remVal, currentPreviewType);
      var payMethodLabel = isEn
        ? 'Payment Method: '
        : (isSale ? 'روش دریافت: ' : 'روش پرداخت: ');

      text += '💵 ' + (isSale ? (isEn ? 'Received: ' : 'مبلغ دریافتی: ') : (isEn ? 'Paid: ' : 'مبلغ پرداختی: ')) + fmtNum(paidVal) + ' ' + unitStr + '\n';
      if (resolvedPayName) {
        var _pp = (typeof payParts === 'function') ? payParts(resolvedPayName) : null;
        if (_pp) {
          text += '💳 ' + payMethodLabel.trim() + '\n' + _pp.map(function(p) {
            return '   • ' + p.name + (p.amount ? ': ' + p.amount + ' ' + unitStr : '');
          }).join('\n') + '\n';
        } else {
          text += '💳 ' + payMethodLabel + (typeof payClean === 'function' ? payClean(resolvedPayName) : resolvedPayName) + '\n';
        }
        if (obj.paymentDetails && obj.paymentDetails.length > 0) {
          obj.paymentDetails.forEach(function(d) {
            if (d.value) text += '   • ' + d.label + ': ' + fmtTxt(d.value) + '\n';
          });
        }
      }
      text += '🔸 ' + (isEn ? 'Remaining: ' : 'مانده حساب: ') + fmtNum(remVal) + ' ' + unitStr;
      if (excessVal > 0) {
        text += '\n' + (isEn ? '✨ Excess Received: ' : '✨ مازاد دریافت: ') + fmtNum(excessVal) + ' ' + unitStr;
      }
    }

    var footerText = generateInvoiceTextDetails(obj, currentPreviewType)
      .replace(/\*\*/g, '');
    if (!isEn) {
      footerText = _toPersianDigitsPreservingLinks(footerText);
    }
    footerText = footerText.replace(/`/g, '');
    text += '\n' + footerText;

    if (navigator.share) {
      navigator.share({ text: text });
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      alert(isEn ? 'Invoice copied to clipboard!' : 'متن فاکتور کپی شد!');
    }
  }

  function showInvoicePreview(obj, type) {
    if (!obj) return;
    currentPreviewInvoice = obj;
    currentPreviewType = type || 'sale';
    var area = document.getElementById('invoice-print-area');
    if (!area) return;

    const isEn = _safeIsEn();
    const dict = _safeDict();
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var defaultQtyUnit = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
    var isProforma = (currentPreviewType === 'proforma');
    var isSale = (currentPreviewType === 'sale' || isProforma);
    var partyLabel = isSale ? (isEn ? 'Customer' : 'مشتری') : (isEn ? 'Supplier' : 'تأمین‌کننده');
    var partyName = isSale ? (obj.customer || '') : (obj.supplier || '');
    var invoiceTitle = isProforma ? (isEn ? 'Proforma Invoice' : 'پیش‌فاکتور')
      : (isSale ? (isEn ? 'Sales Invoice' : 'فاکتور فروش') : (isEn ? 'Purchase Invoice' : 'فاکتور خرید'));
    var itemsHtml = '';
    var invoiceAmount = Number(obj.subtotal || obj.total || 0);
    var divider = '<div class="invoice-divider" style="margin:3px 0; text-align:center; font-size:0.74rem; line-height:1.25;">━━━━━━ • ✿ • ━━━━━━</div>';

    var fmtDisp = function(val) {
      var s = _safeFmt(val);
      return isEn ? s : _safeToPersianDigits(s);
    };
    // کد کالا عدد مالی نیست: بدون جداکننده و بدون گرد شدن (کد ۱۷ رقمی از دقت اعداد جاوااسکریپت بزرگ‌تر است)
    var fmtCode = function(val) {
      var s = String(val === undefined || val === null ? '' : val);
      return isEn ? s : _safeToPersianDigits(s);
    };

    var fmtTxtDisp = function(val) {
      var s = (val !== undefined && val !== null) ? String(val).trim() : '';
      if (!s) return '---';
      return isEn ? s : _safeToPersianDigits(s);
    };

    if (obj.items) {
      obj.items.forEach((it, i) => {
        var qtyVal = parseFloat(it.qty) || 0;
        var rowTotal = qtyVal * Number(it.unitPrice || 0);
        var codeText = (isEn ? 'Code: ' : 'کد: ') + fmtCode(it.barcode || '-');
        var fcHtml = it.factoryBarcode
          ? '<span style="white-space:nowrap;">' + (isEn ? 'Factory: ' : 'شرکتی: ') + fmtCode(it.factoryBarcode) + '</span>'
          : '';
        var uName = it.unit || defaultQtyUnit;

        itemsHtml += '<div class="invoice-row" style="display:flex; flex-direction:column; gap:1px; padding:4px 0;">' +
          '<div style="display:flex; justify-content:space-between; align-items:center; width:100%; gap:8px; line-height:1.3;">' +
            '<span style="flex:1; min-width:0; overflow-wrap:break-word; word-break:break-word;"><b>' + fmtDisp(i + 1) + ') ' + escHtml(it.name) + '</b></span>' +
            '<span style="white-space:nowrap; flex-shrink:0; font-weight:700;">' + fmtDisp(qtyVal) + ' ' + escHtml(uName) + '</span>' +
          '</div>' +
          '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:2px 10px; font-size:0.72rem; line-height:1.25; color:var(--text-secondary); width:100%;">' +
            '<span style="white-space:nowrap;">' + codeText + '</span>' +
            fcHtml +
          '</div>' +
          '<div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:2px 8px; width:100%; font-size:0.75rem; line-height:1.3;">' +
            '<span style="color:var(--text-secondary); white-space:nowrap;">' + (isEn ? 'Unit Price: ' : 'قیمت واحد: ') + '<b>' + fmtDisp(it.unitPrice) + '</b></span>' +
            '<span style="white-space:nowrap;">' + (isEn ? 'Total: ' : 'جمع: ') + '<b>' + fmtDisp(rowTotal) + ' ' + unitStr + '</b></span>' +
          '</div>' +
        '</div>';
      });
    }

    var discountHtml = (obj.discount && Number(obj.discount) > 0)
      ? '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + (isEn ? 'Discount:' : 'تخفیف:') + '</span><span>' + fmtDisp(obj.discount) + ' ' + unitStr + '</span></div>'
      : '';
    var logoVal = (typeof db !== 'undefined' && db.settings && db.settings.logo) ? db.settings.logo : '';
    var titleVal = (typeof db !== 'undefined' && db.settings && db.settings.title) ? db.settings.title : (isEn ? 'Frooshyar' : 'فروش‌یار');
    var logoHtml = logoVal ? '<img src="' + escHtml(logoVal) + '" alt="' + (isEn ? 'Logo' : 'لوگو') + '" style="width:38px; height:38px; object-fit:cover; border-radius:9px; margin:0 auto 2px; display:block;">' : '';
    var footerDetails = generateInvoiceFooterDetails();

    var paidVal = isSale ? Number(obj.received || 0) : Number(obj.paid || 0);
    var remVal = Number(obj.remaining || 0);
    var excessVal = Number(obj.excess || 0);
    var resolvedPayName = isProforma ? '' : _resolveInvoicePaymentDisplayName(obj.paymentTypeName, paidVal, remVal, currentPreviewType);
    var payMethodRowLabel = isEn
      ? 'Payment Method:'
      : (isSale ? 'روش دریافت:' : 'روش پرداخت:');

    var payMethodHtml = '';
    if (resolvedPayName) {
      var _pp2 = (typeof payParts === 'function') ? payParts(resolvedPayName) : null;
      if (_pp2) {
        payMethodHtml += '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + payMethodRowLabel + '</span><span></span></div>';
        _pp2.forEach(function(p) {
          payMethodHtml += '<div class="invoice-row" style="padding:1px 0 1px 0; line-height:1.3; padding-inline-start:12px;"><span>' + escHtml(p.name) + '</span><span><b>' + escHtml(p.amount) + (p.amount ? ' ' + unitStr : '') + '</b></span></div>';
        });
      } else {
        payMethodHtml += '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + payMethodRowLabel + '</span><span><b>' + escHtml(typeof payClean === 'function' ? payClean(resolvedPayName) : resolvedPayName) + '</b></span></div>';
      }
      if (obj.paymentDetails && obj.paymentDetails.length > 0) {
        obj.paymentDetails.forEach(d => {
          if (d.value) {
            payMethodHtml += '<div class="invoice-row" style="padding:1px 0; line-height:1.25; font-size:0.74rem; color:var(--text-secondary);"><span>' + escHtml(d.label) + ':</span><span>' + escHtml(fmtTxtDisp(d.value)) + '</span></div>';
          }
        });
      }
    }

    var paymentDetailsHtml = '<div style="font-size:0.84rem; text-align:inherit;">' +
      '<div class="invoice-row" style="font-weight:bold; font-size:0.92rem; padding:2px 0; line-height:1.35;"><span>' + (isEn ? 'Total:' : 'مبلغ فاکتور:') + '</span><span style="color:var(--primary);">' + fmtDisp(invoiceAmount) + ' ' + unitStr + '</span></div>' +
      discountHtml +
      '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + (isSale ? (isEn ? 'Received Amount:' : 'مبلغ دریافتی: ') : (isEn ? 'Paid Amount:' : 'مبلغ پرداختی: ')) + '</span><span><b>' + fmtDisp(paidVal) + ' ' + unitStr + '</b></span></div>' +
      payMethodHtml +
      '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + (isEn ? 'Remaining Balance:' : 'مانده حساب:') + '</span><span><b>' + fmtDisp(remVal) + ' ' + unitStr + '</b></span></div>' +
      (excessVal > 0 ? '<div class="invoice-row" style="color:var(--warning); padding:2px 0; line-height:1.3;"><span>' + (isEn ? 'Excess Received:' : 'مازاد دریافت:') + '</span><span><b>' + fmtDisp(excessVal) + ' ' + unitStr + '</b></span></div>' : '') +
    '</div>';

    if (isProforma) {
      // پیش‌فاکتور: فقط جمع کل اقلام؛ بدون تخفیف، دریافتی، روش پرداخت، مانده و مازاد
      paymentDetailsHtml = '<div style="font-size:0.84rem; text-align:inherit;">' +
        '<div class="invoice-row" style="font-weight:bold; font-size:0.92rem; padding:2px 0; line-height:1.35;"><span>' + (isEn ? 'Total:' : 'جمع کل:') + '</span><span style="white-space:nowrap;">' + fmtDisp(invoiceAmount) + ' ' + unitStr + '</span></div>' +
        '</div>';
    }

    area.innerHTML = '<div class="invoice-header" style="text-align:center;">' +
        logoHtml +
        '<h3 style="margin:1px 0; font-size:1.05rem; line-height:1.25;">' + escHtml(titleVal) + '</h3>' +
        '<div style="font-size:0.86rem; font-weight:bold; color:var(--primary); line-height:1.25;">' + invoiceTitle + '</div>' +
      '</div>' +
      divider +
      '<div class="invoice-row" style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:nowrap; padding:2px 0; line-height:1.3;">' +
        '<span>' + (isEn ? 'Date: ' : 'تاریخ: ') + '<b>' + escHtml(fmtTxtDisp(obj.date)) + '</b></span>' +
        '<span style="white-space:nowrap;">' + (isProforma ? (isEn ? 'Proforma #: ' : 'شماره پیش‌فاکتور: ') : (isEn ? 'Invoice #: ' : 'شماره فاکتور: ')) + '<b>#' + ((Number(obj.invoiceNo) > 0) ? formatCodeDigits(obj.invoiceNo) : fmtDisp(String(obj.id || '').slice(-6))) + '</b>' +
        (obj.legacyCode ? ' <small style="color:#94a3b8; font-weight:normal;">(' + (isEn ? 'previously #' : 'شماره قبلی #') + formatCodeDigits(obj.legacyCode) + ')</small>' : '') + '</span>' +
      '</div>' +
      '<div class="invoice-row" style="padding:2px 0; line-height:1.3;"><span>' + partyLabel + ': <b>' + escHtml(partyName) + '</b></span></div>' +
      divider +
      '<div style="margin:1px 0;">' + itemsHtml + '</div>' +
      divider +
      paymentDetailsHtml +
      footerDetails;

    _safeOpenModal('modal-invoice-preview');
  }

  function importPurItemsFromExcel() {
    const isEn = _safeIsEn();
    var fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.xlsx, .xls, .csv';
    fileInput.style.display = 'none';
    document.body.appendChild(fileInput);

    fileInput.onchange = function(e) {
      var file = e.target.files[0];
      if (!file) {
        if (fileInput.parentNode) document.body.removeChild(fileInput);
        return;
      }

      var reader = new FileReader();
      reader.onload = function(event) {
        try {
          var data = new Uint8Array(event.target.result);
          if (typeof XLSX === 'undefined') {
            alert(isEn ? 'Excel library is loading, please try again in a moment.' : 'کتابخانه اکسل در حال بارگذاری است، لطفاً چند لحظه دیگر دوباره تلاش کنید.');
            return;
          }

          var workbook = XLSX.read(data, { type: 'array' });
          var firstSheetName = workbook.SheetNames[0];
          var worksheet = workbook.Sheets[firstSheetName];
          var jsonRows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

          if (!jsonRows || jsonRows.length === 0) {
            alert(isEn ? 'The Excel file is empty.' : 'فایل اکسل خالی است یا ساختار آن معتبر نیست.');
            return;
          }

          var importedCount = 0;
          var defCats = (typeof DEFAULT_PRODUCT_CATEGORIES !== 'undefined') ? DEFAULT_PRODUCT_CATEGORIES : [];
          var uSel = document.getElementById('pur-input-unit');
          var curUnit = uSel ? uSel.value : (isEn ? 'pcs' : 'عدد');

          jsonRows.forEach(row => {
            var name = row['نام کالا'] || row['نام_کالا'] || row['name'] || row['Product'] || row[Object.keys(row)[0]] || '';
            var factoryBarcode = row['بارکد'] || row['factoryBarcode'] || row['barcode'] || '';
            var qty = parseFloat(row['تعداد'] || row['موجودی انبار'] || row['موجودی'] || row['qty'] || row['Quantity'] || row[Object.keys(row)[1]] || 1);
            var buyPrice = Number(row['قیمت خرید'] || row['قیمت'] || row['buyPrice'] || row['Price'] || row[Object.keys(row)[2]] || 0);
            var category = row['دسته‌بندی'] || row['category'] || '';

            if (name.toString().trim() !== '') {
              if (category && typeof db !== 'undefined' && db) {
                if (!db.customProductCategories) db.customProductCategories = [];
                if (!db.customProductCategories.includes(category) && !defCats.includes(category)) {
                  db.customProductCategories.push(category);
                }
              }
              var serialIdx = activePurItems.length + 1;
              if (serialIdx > 999) serialIdx = 999;
              var generatedCode = _safeGenerate15Code(serialIdx);

              activePurItems.push({
                name: name.toString().trim(),
                unit: curUnit,
                category: category,
                barcode: generatedCode,
                factoryBarcode: factoryBarcode.toString().trim(),
                qty: isNaN(qty) || qty <= 0 ? 1 : qty,
                unitPrice: isNaN(buyPrice) ? 0 : buyPrice
              });
              importedCount++;
            }
          });

          if (importedCount > 0) {
            renderPurItemsList();
            if (typeof renderPurCategoryChips === 'function') renderPurCategoryChips();
            alert((isEn ? 'Successfully imported ' : 'با موفقیت ') + importedCount + (isEn ? ' items to purchase invoice!' : ' قلم کالا از اکسل به فاکتور خرید اضافه شد!'));
          } else {
            alert(isEn ? 'No valid items found.' : 'هیچ کالای معتبری در فایل یافت نشد.');
          }
        } catch (err) {
          console.error(err);
          alert(isEn ? 'Error reading Excel file.' : 'خطا در خواندن فایل اکسل.');
        } finally {
          if (fileInput.parentNode) document.body.removeChild(fileInput);
        }
      };
      reader.readAsArrayBuffer(file);
    };

    fileInput.click();
  }

  function shortenLongPlaceholders() {
    var replacements = [
      { match: 'قیمت خرید واحد', short: 'قیمت واحد' },
      { match: 'unit purchase price', short: 'Unit price' },
      { match: 'unit price', short: 'Unit price' },
      { match: 'بارکد روی جعبه یا کالا را وارد یا اسکن کنید', short: 'بارکد یا اسکن...' },
      { match: 'بارکد روی جعبه یا کالا را وارد یا', short: 'بارکد یا اسکن...' },
      { match: 'نام دسته را وارد کنید یا از لیست زیر انتخاب کنید..', short: 'دسته یا انتخاب از لیست..' },
      { match: 'نام دسته را وارد کنید یا از لیست زیر انتخاب کنید', short: 'دسته یا انتخاب از لیست' },
      { match: 'دسته‌بندی کالا (انتخاب از لیست زیر یا تایپ جدید)', short: 'دسته یا تایپ جدید...' },
      { match: 'دسته‌بندی کالا (انتخاب از لیست زیر یا تایپ', short: 'دسته یا تایپ جدید...' },
      { match: 'بارکد کارخانه‌ای کالا (در صورت وجود)', short: 'بارکد کارخانه‌ای...' },
      { match: 'بارکد کارخانه‌ای کالا (در صورت', short: 'بارکد کارخانه‌ای...' },
      { match: 'بارکد را اسکن کنید یا نام کالا را بنویسید...', short: 'بارکد یا نام کالا...' },
      { match: 'بارکد را اسکن کنید یا نام کالا', short: 'بارکد یا نام کالا...' },
      { match: 'عنوان کادر', short: 'عنوان کادر...' },
      { match: 'نمونه / راهنمای', short: 'راهنمای کادر...' },
      { match: 'field label', short: 'Field title...' },
      { match: 'example/placeholder', short: 'Hint / example...' }
    ];

    document.querySelectorAll('input[placeholder], textarea[placeholder]').forEach(function(inp) {
      if (inp.id === 'sale-input-price' || inp.id === 'pur-input-price') return;
      var ph = (inp.getAttribute('placeholder') || '').trim();
      if (!ph) return;
      var phLower = ph.toLowerCase();

      for (var i = 0; i < replacements.length; i++) {
        var m = replacements[i].match.toLowerCase();
        if (phLower.indexOf(m) !== -1 || (m.indexOf(phLower) === 0 && phLower.length >= 10)) {
          inp.setAttribute('placeholder', replacements[i].short);
          return;
        }
      }

      if (ph.length > 22) {
        inp.setAttribute('placeholder', ph.slice(0, 20).trim() + '...');
      }
    });
  }

  function arrangePurVoiceExcelVertical() {
    var nameInp = document.getElementById('pur-input-name');
    if (!nameInp) return;

    var modalPur = document.getElementById('modal-purchase') || nameInp.closest('.modal, .modal-content, .card, form');
    var row = nameInp.parentElement;
    if (row && row.children.length === 1 && row.parentElement) {
      row = row.parentElement;
    }
    if (!row) return;

    var nameCol = nameInp.parentElement;
    if (nameCol && nameCol !== row) {
      nameCol.style.flex = '1';
      nameCol.style.minWidth = '0';
      nameCol.style.display = 'flex';
      nameCol.style.alignItems = 'stretch';
    } else {
      nameInp.style.flex = '1';
      nameInp.style.minWidth = '0';
      nameInp.style.height = 'auto';
    }

    var excelBtn = null;
    var micBtn = null;
    var searchScope = modalPur || row.parentElement || document;

    searchScope.querySelectorAll('button, .btn').forEach(function(btn) {
      var onclickAttr = (btn.getAttribute('onclick') || '').toLowerCase();
      var titleAttr = (btn.getAttribute('title') || '').toLowerCase();
      var ariaAttr = (btn.getAttribute('aria-label') || '').toLowerCase();
      var txt = (btn.textContent || '').trim().toLowerCase();

      if (!excelBtn && (onclickAttr.includes('importpuritemsfromexcel') || titleAttr.includes('excel') || titleAttr.includes('اکسل') || ariaAttr.includes('excel') || ariaAttr.includes('اکسل') || txt === 'x' || txt.includes('excel'))) {
        excelBtn = btn;
      } else if (!micBtn && row.contains(btn) && (onclickAttr.includes('pur') || onclickAttr.includes('voice') || onclickAttr.includes('mic') || onclickAttr.includes('speech') || titleAttr.includes('mic') || titleAttr.includes('میکروفن') || titleAttr.includes('صوت') || btn.querySelector('.fa-microphone, .fa-microphone-alt'))) {
        micBtn = btn;
      }
    });

    if (!micBtn) {
      Array.from(row.children).forEach(function(child) {
        if (micBtn || child === nameCol || child === nameInp) return;
        if (child !== excelBtn && (child.tagName === 'BUTTON' || (child.classList && child.classList.contains('btn')))) {
          micBtn = child;
        } else if (child.contains && !child.contains(nameInp)) {
          var b = child.querySelector('button, .btn');
          if (b && b !== excelBtn) micBtn = b;
        }
      });
    }

    row.style.display = 'flex';
    row.style.flexDirection = 'row';
    row.style.alignItems = 'center';
    row.style.gap = '8px';

    if (micBtn) {
      var micParent = micBtn.parentElement;
      if (micParent && micParent !== row && micParent.children.length === 1) {
        micParent.style.display = 'inline-flex';
        micParent.style.alignItems = 'center';
        micParent.style.flexShrink = '0';
      }
      micBtn.style.width = '38px';
      micBtn.style.height = '38px';
      micBtn.style.padding = '0';
      micBtn.style.margin = '0';
      micBtn.style.display = 'inline-flex';
      micBtn.style.alignItems = 'center';
      micBtn.style.justifyContent = 'center';
      micBtn.style.borderRadius = '10px';
      micBtn.style.flexShrink = '0';
    }

    if (excelBtn && modalPur) {
      var headerRow = null;
      var candidates = modalPur.querySelectorAll('div, h4, h5, .card-title, .form-label');
      for (var i = 0; i < candidates.length; i++) {
        var el = candidates[i];
        if (el.contains(nameInp) || el.contains(excelBtn)) continue;
        var t = (el.textContent || '').trim();
        if (t.includes('افزودن قلم کالا خرید') || t.toLowerCase().includes('add purchase item')) {
          if (t.length < 80) {
            headerRow = el;
          }
        }
      }

      if (headerRow) {
        var targetContainer = headerRow;
        if (headerRow.children.length === 0 && headerRow.parentElement) {
          var parent = headerRow.parentElement;
          if (parent.children.length <= 2) {
            targetContainer = parent;
          } else {
            var wrap = document.createElement('div');
            wrap.className = 'pur-add-item-header-row';
            parent.insertBefore(wrap, headerRow);
            wrap.appendChild(headerRow);
            targetContainer = wrap;
          }
        }

        targetContainer.style.display = 'flex';
        targetContainer.style.flexDirection = 'row';
        targetContainer.style.alignItems = 'center';
        targetContainer.style.justifyContent = 'space-between';
        targetContainer.style.gap = '8px';

        if (headerRow !== targetContainer) {
          headerRow.style.flex = '1';
          headerRow.style.minWidth = '0';
          headerRow.style.margin = '0';
        }

        var oldExcelParent = excelBtn.parentElement;
        targetContainer.appendChild(excelBtn);
        if (oldExcelParent && oldExcelParent !== targetContainer && oldExcelParent.children.length === 0 && oldExcelParent.className.includes('pur-voice-excel-col')) {
          oldExcelParent.remove();
        }

        excelBtn.style.width = '38px';
        excelBtn.style.height = '34px';
        excelBtn.style.padding = '0';
        excelBtn.style.margin = '0';
        excelBtn.style.display = 'inline-flex';
        excelBtn.style.alignItems = 'center';
        excelBtn.style.justifyContent = 'center';
        excelBtn.style.borderRadius = '10px';
        excelBtn.style.flexShrink = '0';
      }
    }
  }

  function openPurchaseModal(editId) {
    try {
      _safePopulateSelects();
      activePurItems = [];
      currentPurPaymentDetails = {};
      var todayG = new Date();
      var editInp = document.getElementById('pur-edit-id');
      if (editInp) editInp.value = editId || '';

      if (editId && typeof db !== 'undefined' && Array.isArray(db.purchases)) {
        var p = db.purchases.find(x => String(x.id) === String(editId));
        if (p) {
          if (editInp) editInp.value = p.id;
          var supEl = document.getElementById('pur-supplier');
          if (supEl) supEl.value = p.supplier || '';
          _safeSetDropdownsFromStr('pur-year', 'pur-month', 'pur-day', p.date);
          var discEl = document.getElementById('pur-discount');
          var paidEl = document.getElementById('pur-paid');
          if (discEl) discEl.value = p.discount || '';
          if (paidEl) paidEl.value = p.paid || '';
          activePurItems = JSON.parse(JSON.stringify(p.items || []));
          if (p.paymentTypeId) {
            selectedPurPaymentTypeId = p.paymentTypeId;
            if (p.paymentDetails && Array.isArray(p.paymentDetails)) {
              currentPurPaymentDetails[p.paymentTypeId] = {};
              p.paymentDetails.forEach(d => {
                if (d.fieldId) currentPurPaymentDetails[p.paymentTypeId][d.fieldId] = d.value;
              });
            }
          } else {
            var pTypes = _getPaymentTypesList('pur');
            selectedPurPaymentTypeId = pTypes[0] ? pTypes[0].id : null;
          }
          ensureInvoiceUnitControls('pur', (activePurItems[0] && activePurItems[0].unit) || null);
        } else {
          clearPurForm();
        }
      } else {
        clearPurForm();
        _safeInitDateDropdowns('pur-year', 'pur-month', 'pur-day', _safeIsEn()
          ? { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }
          : (typeof getTodayJalaali === 'function' ? getTodayJalaali() : { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }));
        ensureInvoiceUnitControls('pur');
        attachEmptyPartyPrompts();
      }

      if (typeof renderPurCategoryChips === 'function') renderPurCategoryChips();
      renderPurItemsList();
      splitLoad('pur', editId ? p : null);
      arrangePurVoiceExcelVertical();
      shortenLongPlaceholders();
      _safeOpenModal('modal-purchase');
      onPurSupplierChange();
    } catch (e) {
      console.error('openPurchaseModal error:', e);
      _safeOpenModal('modal-purchase');
    }
  }

  function addPurItemFromInput() {
    const isEn = _safeIsEn();
    var nInp = document.getElementById('pur-input-name');
    var n = nInp ? nInp.value.trim() : '';
    var factoryBarcode = document.getElementById('pur-input-factory-barcode') ? document.getElementById('pur-input-factory-barcode').value.trim() : '';
    var catInp = document.getElementById('pur-input-category');
    var cat = catInp ? catInp.value.trim() : '';
    var q = parseFloat(document.getElementById('pur-input-qty')?.value);
    if (isNaN(q) || q <= 0) q = 1;
    var pr = Number(document.getElementById('pur-input-price')?.value) || 0;
    var uSel = document.getElementById('pur-input-unit');
    var unitVal = (uSel && uSel.value) ? uSel.value : (isEn ? 'pcs' : 'عدد');

    if (!n) return alert(isEn ? 'Product name is required' : 'نام کالا الزامی است');

    var defCats = (typeof DEFAULT_PRODUCT_CATEGORIES !== 'undefined') ? DEFAULT_PRODUCT_CATEGORIES : [];
    if (cat && typeof db !== 'undefined' && db) {
      if (!db.customProductCategories) db.customProductCategories = [];
      if (!db.customProductCategories.includes(cat) && !defCats.includes(cat)) {
        db.customProductCategories.push(cat);
      }
      if (db.deletedProductCategories && db.deletedProductCategories.includes(cat)) {
        db.deletedProductCategories = db.deletedProductCategories.filter(c => c !== cat);
      }
    }

    var serialIdx = activePurItems.length + 1;
    if (serialIdx > 999) serialIdx = 999;
    var generatedCode = _safeGenerate15Code(serialIdx);

    activePurItems.push({
      name: n,
      unit: unitVal,
      category: cat,
      barcode: generatedCode,
      factoryBarcode: factoryBarcode,
      qty: q,
      unitPrice: pr
    });

    renderPurItemsList();
    if (typeof renderPurCategoryChips === 'function') renderPurCategoryChips();

    if (nInp) nInp.value = '';
    if (document.getElementById('pur-input-factory-barcode')) document.getElementById('pur-input-factory-barcode').value = '';
    if (catInp) catInp.value = '';
    if (document.getElementById('pur-input-qty')) document.getElementById('pur-input-qty').value = '';
    if (document.getElementById('pur-input-price')) document.getElementById('pur-input-price').value = '';
  }

  function renderPurItemsList() {
    const dict = _safeDict();
    const isEn = _safeIsEn();
    var codeLbl = isEn ? 'Code: ' : 'کد: ';
    var defUnit = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
    var html = '';
    activePurItems.forEach((it, i) => {
      var fcText = it.factoryBarcode ? (isEn ? ' (Factory: ' : ' (شرکتی: ') + escHtml(it.factoryBarcode) + ')' : '';
      var uName = it.unit || defUnit;
      html += '<div class="dynamic-item-card"><div><div class="dynamic-item-title">' + escHtml(it.name) + ' <small style="color:var(--text-secondary); font-family:monospace;">(' + codeLbl + escHtml(it.barcode) + fcText + ')</small></div><div class="dynamic-item-sub">' + _safeFmt(it.qty) + ' ' + uName + ' × ' + _safeFmt(it.unitPrice) + '</div></div><button class="btn btn-danger btn-sm" type="button" onclick="activePurItems.splice(' + i + ',1); renderPurItemsList();"><i class="fas fa-trash"></i></button></div>';
    });
    var listEl = document.getElementById('pur-items-list');
    if (listEl) {
      listEl.innerHTML = html || ('<div style="text-align:center; color:#888; font-size:0.8rem; padding:6px;">' + (dict['no_items_found'] || (isEn ? 'No items added' : 'آیتمی اضافه نشده است')) + '</div>');
    }
    calcPurTotals();
  }

  function clearPurForm() {
    activePurItems = [];
    currentPurPaymentDetails = {};
    var pTypes = _getPaymentTypesList('pur');
    selectedPurPaymentTypeId = pTypes[0] ? pTypes[0].id : null;
    var todayG = new Date();
    _safeInitDateDropdowns('pur-year', 'pur-month', 'pur-day', _safeIsEn()
      ? { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }
      : (typeof getTodayJalaali === 'function' ? getTodayJalaali() : { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }));

    ['pur-discount', 'pur-paid', 'pur-input-qty', 'pur-input-price', 'pur-input-name', 'pur-input-factory-barcode', 'pur-input-category'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    _renderExcessNoticeBanner('pur-supplier', 'pur-excess-notice-banner', '');
    ensureInvoiceUnitControls('pur');
    renderPurItemsList();
    if (typeof renderPurCategoryChips === 'function') renderPurCategoryChips();
    splitLoad('pur', null);
  }

  function _getSupplierUnsettledMessage() {
    try {
      if (typeof getPartyUnsettledExcess !== 'function') return '';
      const dict = _safeDict();
      var suppName = document.getElementById('pur-supplier')?.value;
      if (!suppName) return '';
      var unsettledAmt = getPartyUnsettledExcess(suppName, 'supplier');
      if (unsettledAmt > 0) {
        var template = dict['alert_unsettled_supp'] || '⚠️ پیام سیستم:\nتأمین‌کننده «{suppName}» دارای مازاد پرداختی تسویه‌نشده است.\nلطفاً ابتدا در بخش تأمین‌کنندگان وارد دفتر حساب شوید و مازاد را ثبت/تسویه نمایید، سپس فاکتور خرید جدید ثبت کنید.';
        return template.replace('{suppName}', suppName);
      }
    } catch (e) {}
    return '';
  }

  function onPurSupplierChange() {
    var msg = _getSupplierUnsettledMessage();
    _renderExcessNoticeBanner('pur-supplier', 'pur-excess-notice-banner', msg, true);
  }

  function checkSupplierUnsettledExcess(showBlockingAlert) {
    var msg = _getSupplierUnsettledMessage();
    _renderExcessNoticeBanner('pur-supplier', 'pur-excess-notice-banner', msg, true);
    if (!msg) return false;
    if (showBlockingAlert) {
      alert(msg);
    }
    return true;
  }

  function calcPurTotals() {
    var sub = 0;
    activePurItems.forEach(it => { sub += ((parseFloat(it.qty) || 0) * Number(it.unitPrice || 0)); });
    var disc = Number(document.getElementById('pur-discount')?.value) || 0;
    var receivable = sub - disc;
    if (receivable < 0) receivable = 0;

    var subEl = document.getElementById('pur-subtotal');
    var recEl = document.getElementById('pur-receivable');
    if (subEl) subEl.value = sub;
    if (recEl) recEl.value = receivable;

    var paid = Number(document.getElementById('pur-paid')?.value) || 0;
    var diff = paid - receivable;
    var excess = diff > 0 ? diff : 0;
    var remaining = diff < 0 ? Math.abs(diff) : 0;

    var excEl = document.getElementById('pur-excess');
    var remEl = document.getElementById('pur-remaining');
    if (excEl) excEl.value = excess;
    if (remEl) remEl.value = remaining;
  }


  // ==========================================================
  // مدیریت موجودی انبار هنگام ثبت / ویرایش / حذف فاکتورها
  // ==========================================================
  // ==========================================================
  // لینک‌های درون‌برنامه‌ای: کد فاکتور ← پیش‌نمایش همان فاکتور ، نام طرف حساب ← دفتر حساب او
  // با data-attribute ساخته می‌شود و یک شنونده‌ی سراسری آن را مدیریت می‌کند (بدون نیاز به کد داخل HTML)
  // ==========================================================
  function invoiceLinkHtml(type, id, labelHtml) {
    var t = (type === 'purchase') ? 'purchase' : ((type === 'proforma') ? 'proforma' : 'sale');
    return '<span class="doc-link" role="link" tabindex="0" data-doc-link="' + t + '" data-doc-id="' + escHtml(String(id)) + '">' + labelHtml + '</span>';
  }

  function partyLinkHtml(type, name, labelHtml) {
    if (!name) return labelHtml;
    var t = (type === 'supplier') ? 'supplier' : 'customer';
    return '<span class="doc-link" role="link" tabindex="0" data-doc-link="party" data-party-type="' + t + '" data-party-name="' + escHtml(String(name)) + '">' + labelHtml + '</span>';
  }

  function openInvoiceById(type, id) {
    var isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
    var list = (type === 'purchase') ? ((db && db.purchases) || [])
      : ((type === 'proforma') ? ((db && db.proformas) || []) : ((db && db.sales) || []));
    var obj = list.find(function(x) { return String(x.id) === String(id); });
    if (!obj) {
      alert(isEn ? 'This invoice was not found (it may have been deleted).' : 'این فاکتور پیدا نشد (ممکن است حذف شده باشد).');
      return;
    }
    showInvoicePreview(obj, type === 'purchase' ? 'purchase' : (type === 'proforma' ? 'proforma' : 'sale'));
  }

  function _handleDocLinkActivate(el) {
    var kind = el.getAttribute('data-doc-link');
    if (kind === 'sale' || kind === 'purchase' || kind === 'proforma') {
      openInvoiceById(kind, el.getAttribute('data-doc-id'));
    } else if (kind === 'party') {
      var name = el.getAttribute('data-party-name');
      var ptype = el.getAttribute('data-party-type') || 'customer';
      if (name && typeof openLedgerModal === 'function') openLedgerModal(name, ptype);
    }
  }

  document.addEventListener('click', function(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-doc-link]') : null;
    if (!el) return;
    e.preventDefault();
    e.stopPropagation();
    _handleDocLinkActivate(el);
  });
  document.addEventListener('keydown', function(e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target && e.target.closest ? e.target.closest('[data-doc-link]') : null;
    if (!el) return;
    e.preventDefault();
    _handleDocLinkActivate(el);
  });

  function _stockRound(n) { return Math.round((Number(n) || 0) * 1000) / 1000; }

  function _stockFindById(id) {
    if (id === undefined || id === null || id === '') return null;
    return (db.products || []).find(function(x) { return String(x.id) === String(id); }) || null;
  }

  // پیدا کردن کالای موجود در انبار برای یک قلم خرید:
  // ۱) بارکد کارخانه (اگر وارد شده باشد)  ۲) «نام + دسته‌بندی + قیمت خرید» هر سه یکسان
  // کالاهای هم‌نام با دسته‌بندی یا قیمت متفاوت (مثلاً دو مدل «شلوار» با قیمت‌های مختلف) کالاهای جدا هستند.
  function _stockFindForPurchaseItem(it) {
    var fb = it.factoryBarcode ? String(it.factoryBarcode).trim() : '';
    var list = db.products || [];
    var found = null;
    if (fb) {
      found = list.find(function(p) { return p.factoryBarcode && String(p.factoryBarcode).trim() === fb; });
      if (found) return found;
    }
    var nm = _safeNormalizeText(it.name);
    if (!nm) return null;
    var catKey = function(c) { return _safeNormalizeText(c).replace(/\s+/g, ' ').trim(); };
    var nmKey = function(c) { return _safeNormalizeText(c).replace(/\s+/g, ' ').trim(); };
    var cat = catKey(it.category);
    var nmK = nmKey(it.name);
    var priceKey = function(v) { return Math.round((Number(v) || 0) * 100) / 100; };
    var price = priceKey(it.unitPrice);
    return list.find(function(p) {
      return nmKey(p.name) === nmK && catKey(p.category) === cat && priceKey(p.buyPrice) === price;
    }) || null;
  }

  // اعمال اقلام یک فاکتور خرید روی انبار: کالای موجود افزایش می‌یابد، کالای جدید ساخته می‌شود
  function _stockApplyPurchaseItems(items, isEn) {
    items.forEach(function(it, idx) {
      var qVal = parseFloat(it.qty) || 1;
      var pVal = Number(it.unitPrice) || 0;
      var p = _stockFindForPurchaseItem(it);
      if (p) {
        p.qty = _stockRound((Number(p.qty) || 0) + qVal);
        if (pVal > 0) p.buyPrice = pVal;
        if (!p.category && it.category) p.category = it.category;
        it.productId = p.id;
        if (p.barcode) it.barcode = p.barcode;
      } else {
        var serialIndex = idx + 1;
        if (serialIndex > 999) serialIndex = 999;
        var code = it.barcode || _safeGenerate15Code(serialIndex);
        var np = {
          id: Date.now() + Math.random(),
          name: it.name,
          unit: it.unit || (isEn ? 'pcs' : 'عدد'),
          category: it.category || '',
          barcode: code,
          factoryBarcode: it.factoryBarcode || '',
          qty: _stockRound(qVal),
          buyPrice: pVal,
          price: Math.round(pVal * 1.3)
        };
        db.products.push(np);
        it.productId = np.id;
        it.barcode = code;
      }
    });
  }

  // برگرداندن اثر اقلام یک فاکتور خرید از انبار (کم‌کردن)
  function _stockReversePurchaseItems(items) {
    (items || []).forEach(function(it) {
      var p = _stockFindById(it.productId);
      if (p) p.qty = _stockRound((Number(p.qty) || 0) - (parseFloat(it.qty) || 0));
    });
  }

  // برگرداندن اثر اقلام یک فاکتور فروش به انبار (اضافه‌کردن)
  function _stockRestoreSaleItems(items) {
    (items || []).forEach(function(it) {
      var p = _stockFindById(it.productId);
      if (p) p.qty = _stockRound((Number(p.qty) || 0) + (parseFloat(it.qty) || 0));
    });
  }

  function _stockLabel(p) {
    return String(p.name || '') + ' (' + _stockRound(p.qty) + ')';
  }

  function savePurchase() {
    const isEn = _safeIsEn();
    if (checkSupplierUnsettledExcess(true)) return;

    saveCurrentPurPaymentFieldsToState();

    var editId = document.getElementById('pur-edit-id')?.value || '';
    var supplier = document.getElementById('pur-supplier')?.value || (isEn ? 'Select Supplier' : 'انتخاب تامین کننده');
    var date = _safeGetDateFromDropdowns('pur-year', 'pur-month', 'pur-day');
    var subtotal = Number(document.getElementById('pur-subtotal')?.value) || 0;
    var paid = Number(document.getElementById('pur-paid')?.value) || 0;
    var excess = Number(document.getElementById('pur-excess')?.value) || 0;
    var remaining = Number(document.getElementById('pur-remaining')?.value) || 0;

    if (!supplier || supplier === 'Select Supplier' || supplier === 'انتخاب تامین کننده') {
      return alert(isEn ? 'Please select a supplier first.' : 'ابتدا تأمین‌کننده را انتخاب کنید.');
    }
    if (activePurItems.length === 0) return alert(isEn ? 'Enter purchase items' : 'اقلام خرید را وارد کنید');

    if (!splitValidate('pur')) return;
    if (typeof db !== 'undefined' && db) {
      db.products = db.products || [];
      db.purchases = db.purchases || [];

      var oldPur = editId ? db.purchases.find(x => String(x.id) === String(editId)) : null;
      // فاکتورهای خرید قدیمی (قبل از این اصلاحیه) علامت stockApplied ندارند؛ موجودی آن‌ها دست‌نخورده می‌ماند
      var purStockApplied = editId ? !!(oldPur && oldPur.stockApplied) : true;

      if (editId && purStockApplied) {
        // پیش‌بررسی: آیا ویرایش باعث منفی‌شدن موجودی می‌شود؟
        var simQty = {};
        (oldPur.items || []).forEach(function(it) {
          var p0 = _stockFindById(it.productId);
          if (p0) { var k = String(p0.id); if (simQty[k] === undefined) simQty[k] = { p: p0, q: Number(p0.qty) || 0 }; simQty[k].q -= (parseFloat(it.qty) || 0); }
        });
        activePurItems.forEach(function(it) {
          var p1 = _stockFindForPurchaseItem(it);
          if (p1) { var k = String(p1.id); if (simQty[k] === undefined) simQty[k] = { p: p1, q: Number(p1.qty) || 0 }; simQty[k].q += (parseFloat(it.qty) || 1); }
        });
        var negs = Object.keys(simQty).filter(function(k) { return simQty[k].q < 0; }).map(function(k) { return simQty[k].p.name; });
        if (negs.length > 0 && !confirm((isEn
          ? 'This edit makes the stock negative for: '
          : 'این ویرایش موجودی کالاهای زیر را منفی می‌کند: ') + negs.join('، ') + (isEn ? '. Continue?' : '. ادامه می‌دهید؟'))) return;
        _stockReversePurchaseItems(oldPur.items);
      }
      if (!editId || purStockApplied) {
        _stockApplyPurchaseItems(activePurItems, isEn);
      }

      var pTypes = _getPaymentTypesList('pur');
      var activePt = pTypes.find(t => t.id === selectedPurPaymentTypeId);
      var paymentDetailsArr = [];
      if (activePt && activePt.fields) {
        var savedVals = currentPurPaymentDetails[activePt.id] || {};
        activePt.fields.forEach(f => {
          paymentDetailsArr.push({
            fieldId: f.id,
            label: f.label,
            value: savedVals[f.id] || ''
          });
        });
      }

      var resolvedPayName = _resolveInvoicePaymentDisplayName(activePt ? activePt.name : '', paid, remaining, 'purchase');

      var pObj = {
        id: editId ? Number(editId) : Date.now(),
        supplier: supplier,
        supplierId: (_findPartyByName('supplier', supplier) || {}).id,
        invoiceNo: (oldPur && Number(oldPur.invoiceNo) > 0) ? oldPur.invoiceNo : _nextInvoiceNo('purchase'),
        legacyCode: oldPur ? oldPur.legacyCode : undefined,
        date: date,
        items: JSON.parse(JSON.stringify(activePurItems)),
        item: activePurItems.map(i => i.name + '×' + i.qty).join(', '),
        discount: Number(document.getElementById('pur-discount')?.value) || 0,
        subtotal: subtotal,
        total: subtotal,
        paid: paid,
        paymentTypeId: activePt ? activePt.id : '',
        paymentTypeName: resolvedPayName,
        paymentDetails: paymentDetailsArr,
        excess: excess,
        excessSettled: false,
        remaining: remaining,
        stockApplied: purStockApplied
      };
      splitApply(pObj, 'pur', paid, remaining);

      if (editId) {
        db.purchases = db.purchases.map(p => String(p.id) === String(editId) ? pObj : p);
      } else {
        db.purchases.unshift(pObj);
      }

      _safeSaveDb();
      _safeCloseModal('modal-purchase');
      if (!editId) showInvoicePreview(pObj, 'purchase');
    }
  }

  function deletePurchaseRow(id) {
    if (typeof db === 'undefined' || !db || !Array.isArray(db.purchases)) return;
    var isEn = _safeIsEn();
    var pur = db.purchases.find(x => String(x.id) === String(id));
    if (!pur) return;
    var msg = isEn ? 'Delete this purchase invoice?' : 'این فاکتور خرید حذف شود؟';
    if (pur.stockApplied) {
      msg += isEn ? '\nThe purchased quantities will be removed from stock.' : '\nتعداد خریداری‌شده از موجودی انبار کم خواهد شد.';
      var negs = [];
      (pur.items || []).forEach(function(it) {
        var p = _stockFindById(it.productId);
        if (p && (Number(p.qty) || 0) - (parseFloat(it.qty) || 0) < 0) negs.push(p.name);
      });
      if (negs.length > 0) msg += (isEn ? '\nWarning: stock will become negative for: ' : '\nهشدار: موجودی این کالاها منفی می‌شود: ') + negs.join('، ');
    }
    if (!confirm(msg)) return;
    if (pur.stockApplied) _stockReversePurchaseItems(pur.items);
    db.purchases = db.purchases.filter(x => String(x.id) !== String(id));
    _safeSaveDb();
  }

  // جستجوی دقیق با شماره‌ی فاکتور (یا کد قدیمی ۶ رقمی)؛ ارقام فارسی هم پذیرفته می‌شود
  function _invoiceNoMatches(rec, rawQuery) {
    var q = _toLatinDigits(String(rawQuery || '')).trim();
    if (!q || !/^[0-9]+$/.test(q)) return false;
    return String(rec.invoiceNo || '') === q || String(rec.legacyCode || '') === q;
  }

  function renderPurchases() {
    var listEl = document.getElementById('purchases-list');
    if (!listEl) return;
    const dict = _safeDict();
    const isEn = _safeIsEn();
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var purNoPrefix = dict['str_purchase_no'] || (isEn ? 'Purchase #' : 'خرید #');
    var amountLbl = isEn ? 'Amount: ' : 'مبلغ: ';
    var qRaw = document.getElementById('search-purchase')?.value || '';
    var q = _safeNormalizeText(qRaw);
    var html = '';
    var list = (typeof db !== 'undefined' && Array.isArray(db.purchases)) ? db.purchases : [];

    list.filter(p => _safeNormalizeText(p.supplier).includes(q) || _safeNormalizeText(p.item).includes(q) || _invoiceNoMatches(p, qRaw)).forEach((p, idx) => {
      var ptDisplay = _resolveInvoicePaymentDisplayName(p.paymentTypeName, p.paid, p.remaining, 'purchase');
      var ptBadge = ptDisplay ? '<span class="badge badge-info">' + escHtml(typeof payBadgeText === 'function' ? payBadgeText(ptDisplay) : ptDisplay) + '</span>' : '';
      var purNumVal = formatInvoiceNo(p) || (isEn ? (list.length - idx) : _safeToPersianDigits(list.length - idx));
      var dateVal = isEn ? (p.date || '') : _safeToPersianDigits(p.date || '');
      var amountVal = isEn ? _safeFmt(p.subtotal) : _safeToPersianDigits(_safeFmt(p.subtotal));
      var safeJson = JSON.stringify(p).replace(/'/g, '&#39;');

      html += '<div class="list-row inv-card-row">' +
        '<div class="inv-card-info">' +
          '<div class="inv-top-row">' +
            '<b class="inv-title">' + invoiceLinkHtml('purchase', p.id, purNoPrefix + purNumVal) + '</b>' +
            ptBadge +
          '</div>' +
          '<div class="inv-meta-row">' +
            '<span class="inv-customer">' + partyLinkHtml('supplier', p.supplier, escHtml(p.supplier || '')) + '</span>' +
            '<span class="inv-sep">|</span>' +
            '<span class="inv-date">' + dateVal + '</span>' +
          '</div>' +
          '<div class="inv-amount-row">' +
            '<span class="prod-meta-label">' + amountLbl + '</span>' +
            '<b class="inv-amount-val" style="color:var(--danger);">' + amountVal + ' ' + unitStr + '</b>' +
          '</div>' +
        '</div>' +
        '<div class="inv-actions-col">' +
          '<button type="button" class="btn btn-info btn-sm inv-action-btn" onclick=\'showInvoicePreview(' + safeJson + ', "purchase")\' title="' + (isEn ? 'View' : 'مشاهده') + '"><i class="fas fa-eye"></i></button>' +
          '<button type="button" class="btn btn-primary btn-sm inv-action-btn" onclick="openPurchaseModal(' + JSON.stringify(p.id) + ')" title="' + (isEn ? 'Edit' : 'ویرایش') + '"><i class="fas fa-edit"></i></button>' +
          '<button type="button" class="btn btn-danger btn-sm inv-action-btn" onclick="deletePurchaseRow(' + JSON.stringify(p.id) + ')" title="' + (isEn ? 'Delete' : 'حذف') + '"><i class="fas fa-trash"></i></button>' +
        '</div>' +
      '</div>';
    });

    listEl.innerHTML = html || ('<div style="text-align:center; color:#888; padding:12px;">' + (dict['no_pur_found'] || (isEn ? 'No purchase invoices recorded' : 'فاکتور خریدی ثبت نشده است')) + '</div>');
  }

  // ==========================================================
  // انتخاب کالا با «فهرست جزئیات‌دار» (به‌جای منوی کشویی ساده مرورگر)
  // - هر کالا با نام، دسته‌بندی، موجودی، قیمت فروش و کد نمایش داده می‌شود؛ کالاهای هم‌نام راحت تفکیک می‌شوند.
  // - جستجو و فیلتر دسته‌بندی دارد. انتخاب، همان رویدادهای قبلی کادر انتخاب کالا را اجرا می‌کند.
  // ==========================================================
  var _productPicker = { selectId: 'sale-input-prod', query: '', category: '__all__' };

  function _prodBaseLabel(p) {
    var n = String(p.name || '').trim();
    var c = String(p.category || '').trim();
    return c ? (n + ' · ' + c) : n;
  }

  // برچسب هر کالا: «نام · دسته»؛ اگر باز هم تکراری بود، قیمت هم اضافه می‌شود
  function _productLabelMap() {
    var products = (typeof db !== 'undefined' && Array.isArray(db.products)) ? db.products : [];
    var counts = {}, map = {};
    products.forEach(function(p) { var k = _prodBaseLabel(p); counts[k] = (counts[k] || 0) + 1; });
    products.forEach(function(p) {
      var label = _prodBaseLabel(p);
      if (counts[label] > 1) label += ' · ' + ((typeof fmt === 'function') ? fmt(p.price || 0) : (p.price || 0));
      map[String(p.id)] = label;
    });
    return map;
  }

  function _buildProductOptionsHtml(ph) {
    var products = (typeof db !== 'undefined' && Array.isArray(db.products)) ? db.products : [];
    var map = _productLabelMap();
    var html = '<option value="">' + escHtml(ph) + '</option>';
    products.forEach(function(p) {
      html += '<option value="' + escHtml(p.id) + '">' + escHtml(map[String(p.id)]) + '</option>';
    });
    return html;
  }

  function _ppText() {
    var en = _safeIsEn();
    return en ? {
      title: 'Select Product', search: 'Search name, category or barcode...', all: 'All', none: 'No category',
      count: function(n) { return n + ' item(s)'; }, empty: 'No product found.',
      stock: 'Stock: ', soldout: 'Out of stock', price: 'Price: ', code: 'Code: ', factory: 'Factory: ', close: 'Close',
      hint: function(n) { return n + ' similar items found. Tap "Select product from list" to choose the right one.'; }
    } : {
      title: 'انتخاب کالا', search: 'جستجوی نام، دسته‌بندی یا بارکد...', all: 'همه', none: 'بدون دسته',
      count: function(n) { return formatCodeDigits(n) + ' کالا'; }, empty: 'کالایی پیدا نشد.',
      stock: 'موجودی: ', soldout: 'ناموجود', price: 'قیمت: ', code: 'کد: ', factory: 'شرکتی: ', close: 'بستن',
      hint: function(n) { return formatCodeDigits(n) + ' کالای مشابه پیدا شد؛ برای انتخاب، کادر «انتخاب کالا از لیست» را لمس کنید.'; }
    };
  }

  function _setSaleSearchHint(msg) {
    var inp = document.getElementById('sale-barcode-scanner-input');
    if (!inp) return;
    var hint = document.getElementById('sale-search-hint');
    if (!msg) { if (hint) hint.style.display = 'none'; return; }
    if (!hint) {
      hint = document.createElement('div');
      hint.id = 'sale-search-hint';
      hint.style.cssText = 'font-size:0.74rem; color:#b45309; background:#fffbeb; border:1px solid #fde68a; border-radius:8px; padding:6px 10px; margin:6px 0 4px 0; line-height:1.7; cursor:pointer;';
      hint.addEventListener('click', function() { openProductPicker('sale-input-prod'); });
      var row = inp.parentElement;
      if (row && row.parentNode && row.parentNode.insertBefore) row.parentNode.insertBefore(hint, row.nextSibling);
      else if (row && row.appendChild) row.appendChild(hint);
    }
    hint.textContent = msg;
    hint.style.display = 'block';
  }

  function ensureProductPickerModal() {
    if (document.getElementById('modal-product-picker')) return;
    var m = document.createElement('div');
    m.id = 'modal-product-picker';
    m.className = 'modal';
    m.innerHTML =
      '<div class="modal-content">' +
        '<div class="card-title"><span><i class="fas fa-list-ul text-primary"></i> <span id="pp-title"></span></span>' +
        '<i class="fas fa-times" id="pp-x" style="cursor:pointer;"></i></div>' +
        '<input type="search" id="pp-search" class="form-input" autocomplete="off" style="margin-bottom:8px;">' +
        '<div id="pp-cats" class="pp-cats"></div>' +
        '<div id="pp-count" class="pp-count"></div>' +
        '<div id="pp-list"></div>' +
        '<div class="btn-sticky-back" style="position:sticky; bottom:0; background:#fff; padding:10px 0; margin-top:8px; border-top:1px solid #eee; z-index:5;">' +
          '<button type="button" class="btn btn-outline" id="pp-close" style="width:100%;"></button></div>' +
      '</div>';
    (document.body || document.documentElement).appendChild(m);

    document.getElementById('pp-x').addEventListener('click', closeProductPicker);
    document.getElementById('pp-close').addEventListener('click', closeProductPicker);
    document.getElementById('pp-search').addEventListener('input', function() {
      _productPicker.query = this.value || '';
      _renderProductPicker();
    });
    document.getElementById('pp-cats').addEventListener('click', function(e) {
      var chip = e.target && e.target.closest ? e.target.closest('[data-pp-cat]') : null;
      if (!chip) return;
      _productPicker.category = chip.getAttribute('data-pp-cat');
      _renderProductPicker();
    });
    var list = document.getElementById('pp-list');
    list.addEventListener('click', function(e) {
      var it = e.target && e.target.closest ? e.target.closest('[data-pick-id]') : null;
      if (it) _pickProduct(it.getAttribute('data-pick-id'));
    });
    list.addEventListener('keydown', function(e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var it = e.target && e.target.closest ? e.target.closest('[data-pick-id]') : null;
      if (it) { e.preventDefault(); _pickProduct(it.getAttribute('data-pick-id')); }
    });
  }

  function _renderProductPicker() {
    var T = _ppText();
    var dict = _safeDict();
    var unitCur = dict['unit_currency'] || (_safeIsEn() ? 'Toman' : 'تومان');
    var sel = document.getElementById(_productPicker.selectId);
    var selectedId = sel ? String(sel.value || '') : '';
    var products = (typeof db !== 'undefined' && Array.isArray(db.products)) ? db.products.slice() : [];

    // دسته‌بندی‌های موجود
    var cats = [], seen = {}, hasNone = false;
    products.forEach(function(p) {
      var c = String(p.category || '').trim();
      if (!c) { hasNone = true; return; }
      if (!seen[c]) { seen[c] = true; cats.push(c); }
    });
    cats.sort(function(a, b) { return a.localeCompare(b, 'fa'); });
    var catHtml = '<span class="pp-chip' + (_productPicker.category === '__all__' ? ' active' : '') + '" data-pp-cat="__all__">' + T.all + '</span>';
    cats.forEach(function(c) {
      catHtml += '<span class="pp-chip' + (_productPicker.category === c ? ' active' : '') + '" data-pp-cat="' + escHtml(c) + '">' + escHtml(c) + '</span>';
    });
    if (hasNone) catHtml += '<span class="pp-chip' + (_productPicker.category === '__none__' ? ' active' : '') + '" data-pp-cat="__none__">' + T.none + '</span>';
    document.getElementById('pp-cats').innerHTML = catHtml;

    // فیلتر جستجو و دسته‌بندی
    var q = _toLatinDigits(_safeNormalizeText(_productPicker.query || '')).trim();
    var filtered = products.filter(function(p) {
      var c = String(p.category || '').trim();
      if (_productPicker.category === '__none__' && c) return false;
      if (_productPicker.category !== '__all__' && _productPicker.category !== '__none__' && c !== _productPicker.category) return false;
      if (!q) return true;
      var hay = [p.name, p.category, p.barcode, p.factoryBarcode].map(function(x) { return _toLatinDigits(_safeNormalizeText(x)); }).join(' ');
      return hay.indexOf(q) !== -1;
    });
    filtered.sort(function(a, b) {
      var d = String(a.name || '').localeCompare(String(b.name || ''), 'fa');
      if (d !== 0) return d;
      d = String(a.category || '').localeCompare(String(b.category || ''), 'fa');
      return d !== 0 ? d : ((Number(a.price) || 0) - (Number(b.price) || 0));
    });

    document.getElementById('pp-count').textContent = T.count(filtered.length);

    var html = '';
    filtered.forEach(function(p) {
      var qty = Number(p.qty !== undefined ? p.qty : p.stock) || 0;
      var stockCls = qty <= 0 ? 'zero' : (qty <= 5 ? 'low' : 'ok');
      var unit = p.unit || (_safeIsEn() ? 'pcs' : 'عدد');
      var stockTxt = qty <= 0 && qty === 0 ? T.soldout : (T.stock + formatCodeDigits(qty) + ' ' + unit);
      var cat = String(p.category || '').trim();
      var meta = [];
      if (p.barcode) meta.push(T.code + formatCodeDigits(p.barcode));
      if (p.factoryBarcode) meta.push(T.factory + formatCodeDigits(p.factoryBarcode));
      html += '<div class="pp-item' + (String(p.id) === selectedId ? ' selected' : '') + '" data-pick-id="' + escHtml(p.id) + '" role="button" tabindex="0">' +
        '<div class="pp-row"><b class="pp-name">' + escHtml(p.name) + (String(p.id) === selectedId ? ' <i class="fas fa-check" style="color:var(--primary); font-size:0.8rem;"></i>' : '') + '</b>' +
          '<span class="pp-stock ' + stockCls + '">' + escHtml(stockTxt) + '</span></div>' +
        '<div class="pp-row"><span class="pp-cat' + (cat ? '' : ' none') + '">' + (cat ? escHtml(cat) : T.none) + '</span>' +
          '<span class="pp-price">' + T.price + ((typeof fmt === 'function') ? fmt(p.price || 0) : (p.price || 0)) + ' ' + escHtml(unitCur) + '</span></div>' +
        (meta.length ? '<div class="pp-meta">' + escHtml(meta.join(' · ')) + '</div>' : '') +
      '</div>';
    });
    document.getElementById('pp-list').innerHTML = html || ('<div style="text-align:center; color:#94a3b8; padding:18px; font-size:0.82rem;">' + T.empty + '</div>');
  }

  function openProductPicker(selectId) {
    ensureProductPickerModal();
    var T = _ppText();
    _productPicker.selectId = selectId || 'sale-input-prod';
    var quick = document.getElementById('sale-barcode-scanner-input');
    _productPicker.query = (quick && quick.value) ? quick.value.trim() : '';   // اگر قبلاً در کادر جستجوی بارکد چیزی نوشته شده، فیلتر آماده است
    _productPicker.category = '__all__';
    var s = document.getElementById('pp-search');
    if (s) { s.value = _productPicker.query; s.setAttribute('placeholder', T.search); }
    document.getElementById('pp-title').textContent = T.title;
    document.getElementById('pp-close').textContent = T.close;
    _renderProductPicker();
    if (typeof openModal === 'function') openModal('modal-product-picker');
    setTimeout(function() {
      var selEl = document.querySelector ? document.querySelector('#pp-list .pp-item.selected') : null;
      if (selEl && selEl.scrollIntoView) { try { selEl.scrollIntoView({ block: 'center' }); } catch (e) {} }
    }, 60);
  }

  function closeProductPicker() {
    if (typeof closeModal === 'function') closeModal('modal-product-picker');
  }

  function _pickProduct(id) {
    var sel = document.getElementById(_productPicker.selectId);
    if (!sel) return;
    sel.value = String(id);
    if (String(sel.value) !== String(id)) {            // اگر گزینه‌ها قدیمی بودند، یک‌بار بازسازی شود
      cleanSaleProductDropdownOptions();
      sel.value = String(id);
    }
    sel.dispatchEvent(new Event('change', { bubbles: true }));
    _syncProductPickerButton();
    closeProductPicker();
    _setSaleSearchHint('');
    setTimeout(function() {
      var q = document.getElementById('sale-input-qty');
      if (q && q.focus) q.focus();
    }, 120);
  }

  // کادر انتخاب کالا: کادر اصلی (select) پنهان می‌شود و یک «دکمه‌ی هم‌شکل» جای آن می‌نشیند؛
  // لمس این دکمه فهرست جزئیات‌دار را باز می‌کند و منوی ساده‌ی مرورگر هرگز ظاهر نمی‌شود.
  function _syncProductPickerButton() {
    var sel = document.getElementById('sale-input-prod');
    var btn = document.getElementById('sale-product-picker-btn');
    if (!sel || !btn) return;
    var id = String(sel.value || '');
    var label = id ? (_productLabelMap()[id] || '') : '';
    var ph = _safeDict()['select_product_ph'] || (_safeIsEn() ? '-- Select a product --' : '-- انتخاب کالا --');
    btn.innerHTML = '<span class="ppb-text' + (label ? '' : ' ppb-empty') + '">' + escHtml(label || ph) + '</span><i class="fas fa-chevron-down"></i>';
  }

  function _bindProductPicker() {
    var sel = document.getElementById('sale-input-prod');
    if (!sel || !sel.dataset) return;
    if (sel.dataset.pickerBound !== '1') {
      sel.dataset.pickerBound = '1';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'sale-product-picker-btn';
      btn.className = 'form-select product-picker-btn';
      btn.addEventListener('click', function() { openProductPicker('sale-input-prod'); });
      if (sel.parentNode && sel.parentNode.insertBefore) sel.parentNode.insertBefore(btn, sel.nextSibling);
      sel.style.display = 'none';
      var lbl = document.querySelector ? document.querySelector('label[for="sale-input-prod"]') : null;
      if (lbl && lbl.addEventListener) lbl.addEventListener('click', function(e) { e.preventDefault(); openProductPicker('sale-input-prod'); });
    }
    _syncProductPickerButton();
  }

  function onSaleInputProdChange() {
    _syncProductPickerButton();
    var pId = document.getElementById('sale-input-prod')?.value;
    var p = (typeof db !== 'undefined' && Array.isArray(db.products))
      ? db.products.find(x => String(x.id) === String(pId))
      : null;
    if (p) {
      var prInp = document.getElementById('sale-input-price');
      if (prInp) prInp.value = p.price || 0;
      ensureInvoiceUnitControls('sale', p.unit || null);
    } else {
      ensureInvoiceUnitControls('sale');
    }
    updateSaleSelectedStockBadge();
  }

  function onSaleQuickSearchInput(queryText) {
    if (!queryText || queryText.trim() === '') {
      updateSaleSelectedStockBadge();
      return;
    }
    var qClean = _safeNormalizeText(_toLatinDigits(queryText));
    var all = (typeof db !== 'undefined' && Array.isArray(db.products)) ? db.products : [];
    // اول بارکد دقیق (بدون ابهام)، بعد جستجوی نام
    var matches = all.filter(function(p) {
      return _safeNormalizeText(p.barcode) === qClean || _safeNormalizeText(p.factoryBarcode) === qClean;
    });
    if (!matches.length) {
      matches = all.filter(function(p) {
        return _safeNormalizeText(p.name).includes(qClean) || _safeNormalizeText(p.category).includes(qClean);
      });
    }
    var prodSelect = document.getElementById('sale-input-prod');
    if (matches.length === 1 && prodSelect) {
      prodSelect.value = matches[0].id;
      _setSaleSearchHint('');
      onSaleInputProdChange();
    } else if (matches.length > 1) {
      // چند کالای مشابه: به‌جای انتخاب بی‌صدای اولی، کاربر با فهرست جزئیات‌دار انتخاب می‌کند
      _setSaleSearchHint(_ppText().hint(matches.length));
      updateSaleSelectedStockBadge();
    } else {
      _setSaleSearchHint('');
      updateSaleSelectedStockBadge();
    }
  }

  function addSaleItemFromInput() {
    const isEn = _safeIsEn();
    var pId = document.getElementById('sale-input-prod')?.value;
    var q = parseFloat(document.getElementById('sale-input-qty')?.value);
    if (isNaN(q) || q <= 0) q = 1;
    var pr = Number(document.getElementById('sale-input-price')?.value) || 0;
    var uSel = document.getElementById('sale-input-unit');

    var p = (typeof db !== 'undefined' && Array.isArray(db.products))
      ? db.products.find(x => String(x.id) === String(pId))
      : null;
    if (!p) return alert(isEn ? 'Select a product' : 'کالا را انتخاب کنید');

    var unitVal = (uSel && uSel.value) ? uSel.value : (p.unit || (isEn ? 'pcs' : 'عدد'));

    activeSaleItems.push({
      productId: p.id,
      name: p.name,
      unit: unitVal,
      barcode: p.barcode || '',
      factoryBarcode: p.factoryBarcode || '',
      qty: q,
      unitPrice: pr,
      buyPrice: Number(p.buyPrice || 0)
    });

    var scannerInp = document.getElementById('sale-barcode-scanner-input');
    if (scannerInp) scannerInp.value = '';
    var qInp = document.getElementById('sale-input-qty');
    if (qInp) qInp.value = '';

    renderSaleItemsList();
  }

  function renderSaleItemsList() {
    var listEl = document.getElementById('sale-items-list');
    if (!listEl) return;
    const dict = _safeDict();
    const isEn = _safeIsEn();
    var defUnit = dict['unit_qty'] || (isEn ? 'pcs' : 'عدد');
    var html = '';
    activeSaleItems.forEach((it, i) => {
      var fcText = it.factoryBarcode ? (isEn ? ' (Factory: ' : ' (شرکتی: ') + escHtml(it.factoryBarcode) + ')' : '';
      var uName = it.unit || defUnit;
      var rowTot = (parseFloat(it.qty) || 0) * Number(it.unitPrice || 0);
      html += '<div class="dynamic-item-card"><div><div class="dynamic-item-title">' + escHtml(it.name) + ' <small style="color:var(--text-secondary); font-family:monospace;">(' + escHtml(it.barcode || '') + fcText + ')</small></div><div class="dynamic-item-sub">' + _safeFmt(it.qty) + ' ' + uName + ' × ' + _safeFmt(it.unitPrice) + ' = <b>' + _safeFmt(rowTot) + '</b></div></div><button class="btn btn-danger btn-sm" type="button" onclick="activeSaleItems.splice(' + i + ',1); renderSaleItemsList();"><i class="fas fa-trash"></i></button></div>';
    });
    listEl.innerHTML = html || ('<div style="text-align:center; color:#888; font-size:0.8rem; padding:6px;">' + (dict['no_items_found'] || (isEn ? 'No items added' : 'آیتمی اضافه نشده است')) + '</div>');
    calcSaleTotals();
  }

  function clearSaleForm() {
    activeSaleItems = [];
    currentSalePaymentDetails = {};
    var pTypes = _getPaymentTypesList('sale');
    selectedSalePaymentTypeId = pTypes[0] ? pTypes[0].id : null;
    var todayG = new Date();
    _safeInitDateDropdowns('sale-year', 'sale-month', 'sale-day', _safeIsEn()
      ? { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }
      : (typeof getTodayJalaali === 'function' ? getTodayJalaali() : { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }));

    ['sale-discount', 'sale-received', 'sale-input-qty', 'sale-input-price', 'sale-barcode-scanner-input'].forEach(function(id) {
      var el = document.getElementById(id);
      if (el) el.value = '';
    });
    _setSaleSearchHint('');
    _renderExcessNoticeBanner('sale-customer', 'sale-excess-notice-banner', '');
    cleanSaleProductDropdownOptions();
    ensureInvoiceUnitControls('sale');
    renderSaleItemsList();
    splitLoad('sale', null);
    updateSaleSelectedStockBadge();
  }

  function _getCustomerUnsettledMessage() {
    try {
      if (typeof getPartyUnsettledExcess !== 'function') return '';
      const dict = _safeDict();
      var custName = document.getElementById('sale-customer')?.value;
      if (!custName) return '';
      var unsettledAmt = getPartyUnsettledExcess(custName, 'customer');
      if (unsettledAmt > 0) {
        var template = dict['alert_unsettled_cust'] || '⚠️ پیام سیستم:\nمشتری «{custName}» دارای مازاد دریافتی تسویه‌نشده است.\nلطفاً ابتدا در بخش مشتریان وارد دفتر حساب شوید و مازاد را ثبت/تسویه نمایید، سپس فاکتور جدید صادر کنید.';
        return template.replace('{custName}', custName);
      }
    } catch (e) {}
    return '';
  }

  function onSaleCustomerChange() {
    var msg = _getCustomerUnsettledMessage();
    _renderExcessNoticeBanner('sale-customer', 'sale-excess-notice-banner', msg, false);
  }

  function checkCustomerUnsettledExcess(showBlockingAlert) {
    var msg = _getCustomerUnsettledMessage();
    _renderExcessNoticeBanner('sale-customer', 'sale-excess-notice-banner', msg, false);
    if (!msg) return false;
    if (showBlockingAlert) {
      alert(msg);
    }
    return true;
  }

  function calcSaleTotals() {
    var sub = 0, prof = 0;
    activeSaleItems.forEach(it => {
      var q = parseFloat(it.qty) || 0;
      var pr = Number(it.unitPrice) || 0;
      var bp = Number(it.buyPrice) || 0;
      sub += (q * pr);
      prof += (q * (pr - bp));
    });
    var disc = Number(document.getElementById('sale-discount')?.value) || 0;
    var receivable = sub - disc;
    if (receivable < 0) receivable = 0;

    var subEl = document.getElementById('sale-subtotal');
    var recEl = document.getElementById('sale-receivable');
    if (subEl) subEl.value = sub;
    if (recEl) recEl.value = receivable;

    var rec = Number(document.getElementById('sale-received')?.value) || 0;
    var diff = rec - receivable;
    var excess = diff > 0 ? diff : 0;
    var remaining = diff < 0 ? Math.abs(diff) : 0;

    var excEl = document.getElementById('sale-excess');
    var remEl = document.getElementById('sale-remaining');
    var prfEl = document.getElementById('sale-profit');
    if (excEl) excEl.value = excess;
    if (remEl) remEl.value = remaining;
    if (prfEl) prfEl.value = prof;
  }

  function openSaleModal(editId) {
    if (!window._openingProforma) {
      _saleFormMode = 'invoice';
      _proformaEditId = null;
      _pendingConvertProformaId = null;
    }
    try {
      _safePopulateSelects();
      activeSaleItems = [];
      currentSalePaymentDetails = {};
      var todayG = new Date();
      var editInp = document.getElementById('sale-edit-id');
      if (editInp) editInp.value = editId || '';

      if (editId && typeof db !== 'undefined' && Array.isArray(db.sales)) {
        var s = db.sales.find(x => String(x.id) === String(editId));
        if (s) {
          if (editInp) editInp.value = s.id;
          var custEl = document.getElementById('sale-customer');
          if (custEl) custEl.value = s.customer || '';
          _safeSetDropdownsFromStr('sale-year', 'sale-month', 'sale-day', s.date);
          var discEl = document.getElementById('sale-discount');
          var recEl = document.getElementById('sale-received');
          if (discEl) discEl.value = s.discount || '';
          if (recEl) recEl.value = s.received || '';
          activeSaleItems = JSON.parse(JSON.stringify(s.items || []));
          if (s.paymentTypeId) {
            selectedSalePaymentTypeId = s.paymentTypeId;
            if (s.paymentDetails && Array.isArray(s.paymentDetails)) {
              currentSalePaymentDetails[s.paymentTypeId] = {};
              s.paymentDetails.forEach(d => {
                if (d.fieldId) currentSalePaymentDetails[s.paymentTypeId][d.fieldId] = d.value;
              });
            }
          } else {
            var pTypes = _getPaymentTypesList('sale');
            selectedSalePaymentTypeId = pTypes[0] ? pTypes[0].id : null;
          }
          cleanSaleProductDropdownOptions();
          ensureInvoiceUnitControls('sale', (activeSaleItems[0] && activeSaleItems[0].unit) || null);
        } else {
          clearSaleForm();
        }
      } else {
        clearSaleForm();
        _safeInitDateDropdowns('sale-year', 'sale-month', 'sale-day', _safeIsEn()
          ? { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }
          : (typeof getTodayJalaali === 'function' ? getTodayJalaali() : { gy: todayG.getFullYear(), gm: todayG.getMonth() + 1, gd: todayG.getDate() }));
        cleanSaleProductDropdownOptions();
        ensureInvoiceUnitControls('sale');
      }

      renderSaleItemsList();
      splitLoad('sale', editId ? s : null);
      shortenLongPlaceholders();
      updateSaleSelectedStockBadge();
      _applySaleFormMode();
      _safeOpenModal('modal-sale');
      onSaleCustomerChange();
      setTimeout(function() {
        cleanSaleProductDropdownOptions();
        updateSaleSelectedStockBadge();
      }, 50);
    } catch (e) {
      console.error('openSaleModal error:', e);
      _safeOpenModal('modal-sale');
    }
  }

  // ==========================================================
  // پیش‌فاکتور
  // - جدا از فاکتورهای فروش در db.proformas ذخیره می‌شود؛ پس روی دفتر حساب، بدهی مشتری، گزارش‌ها،
  //   سود و موجودی انبار هیچ اثری ندارد.
  // - فرم همان فرم فاکتور فروش است، بدون بخش مالی (تخفیف، دریافتی، نوع دریافت، مانده، مازاد).
  // - هر پیش‌فاکتور شماره‌ی پیاپی مخصوص خودش را دارد و می‌تواند به فاکتور فروش واقعی تبدیل شود.
  // ==========================================================
  var _saleFormMode = 'invoice';            // 'invoice' | 'proforma'
  var _proformaEditId = null;
  var _pendingConvertProformaId = null;

  function _applySaleFormMode() {
    var isEn = _safeIsEn();
    var dict = _safeDict();
    var isP = (_saleFormMode === 'proforma');
    var fin = document.getElementById('sale-financial-section');
    if (fin) fin.style.display = isP ? 'none' : '';
    var title = document.getElementById('sale-modal-title');
    if (title) {
      title.textContent = isP
        ? (_proformaEditId ? (isEn ? 'Edit Proforma Invoice' : 'ویرایش پیش‌فاکتور') : (isEn ? 'Issue Proforma Invoice' : 'صدور پیش‌فاکتور'))
        : (dict['issue_sale_invoice'] || (isEn ? 'Issue Sales Invoice' : 'صدور فاکتور فروش'));
    }
    var lbl = document.getElementById('sale-save-label');
    if (lbl) {
      lbl.textContent = isP ? (isEn ? 'Issue' : 'صدور') : (dict['save_and_issue'] || (isEn ? 'Save & Issue' : 'ذخیره و صدور'));
    }
  }

  function openProformaModal(editId) {
    window._openingProforma = true;
    try {
      _saleFormMode = 'proforma';
      _proformaEditId = editId ? String(editId) : null;
      openSaleModal(null);
    } finally {
      window._openingProforma = false;
    }
    if (editId) {
      var p = ((db && db.proformas) || []).find(function(x) { return String(x.id) === String(editId); });
      if (p) {
        var custEl = document.getElementById('sale-customer');
        if (custEl) custEl.value = p.customer || '';
        _safeSetDropdownsFromStr('sale-year', 'sale-month', 'sale-day', p.date);
        activeSaleItems = JSON.parse(JSON.stringify(p.items || []));
        cleanSaleProductDropdownOptions();
        ensureInvoiceUnitControls('sale', (activeSaleItems[0] && activeSaleItems[0].unit) || null);
        renderSaleItemsList();
        onSaleCustomerChange();
      }
    }
    _applySaleFormMode();
  }

  function saveProforma() {
    var isEn = _safeIsEn();
    var customer = document.getElementById('sale-customer') ? document.getElementById('sale-customer').value : '';
    if (!customer || customer === 'Select Customer' || customer === 'انتخاب مشتری') {
      return alert(isEn ? 'Please select a customer first.' : 'ابتدا مشتری را انتخاب کنید.');
    }
    if (!activeSaleItems || activeSaleItems.length === 0) {
      return alert(isEn ? 'Add items to the proforma' : 'اقلامی به پیش‌فاکتور اضافه کنید');
    }
    if (!db) return;
    if (!Array.isArray(db.proformas)) db.proformas = [];

    var editId = _proformaEditId;
    var old = editId ? db.proformas.find(function(x) { return String(x.id) === String(editId); }) : null;
    var items = JSON.parse(JSON.stringify(activeSaleItems));
    var subtotal = 0;
    items.forEach(function(it) { subtotal += (parseFloat(it.qty) || 0) * (Number(it.unitPrice) || 0); });

    var obj = {
      id: old ? old.id : Date.now(),
      invoiceNo: (old && Number(old.invoiceNo) > 0) ? old.invoiceNo : _nextInvoiceNo('proforma'),
      customer: customer,
      customerId: (_findPartyByName('customer', customer) || {}).id,
      date: _safeGetDateFromDropdowns('sale-year', 'sale-month', 'sale-day'),
      items: items,
      item: items.map(function(i) { return i.name + '×' + i.qty; }).join(', '),
      subtotal: subtotal,
      total: subtotal,
      status: old ? (old.status || 'issued') : 'issued',
      convertedInvoiceNo: old ? old.convertedInvoiceNo : undefined,
      convertedSaleId: old ? old.convertedSaleId : undefined
    };

    // عمداً: بدون تغییر موجودی انبار، بدون دفتر حساب، بدون محاسبه‌ی مانده
    if (old) {
      db.proformas = db.proformas.map(function(x) { return String(x.id) === String(old.id) ? obj : x; });
    } else {
      db.proformas.unshift(obj);
    }
    _proformaEditId = null;
    _saleFormMode = 'invoice';
    _safeSaveDb();
    _safeCloseModal('modal-sale');
    showInvoicePreview(obj, 'proforma');
  }

  function _proformaTexts() {
    var en = _safeIsEn();
    return en ? {
      title: 'Proforma #', issued: 'Issued', converted: function(n) { return 'Converted to invoice #' + n; },
      total: 'Total: ', view: 'View', edit: 'Edit', convert: 'Convert to sales invoice', del: 'Delete',
      header: 'Proforma Invoices', confirmDel: 'Delete this proforma invoice? (It has no effect on accounts or stock.)',
      confirmConvert: 'Open a new sales invoice with these items? Stock and the customer account change only when you save that invoice.'
    } : {
      title: 'پیش‌فاکتور #', issued: 'صادرشده', converted: function(n) { return 'تبدیل شد به فاکتور #' + n; },
      total: 'جمع کل: ', view: 'مشاهده', edit: 'ویرایش', convert: 'تبدیل به فاکتور فروش', del: 'حذف',
      header: 'پیش‌فاکتورها', confirmDel: 'این پیش‌فاکتور حذف شود؟ (روی حساب‌ها و موجودی اثری ندارد.)',
      confirmConvert: 'یک فاکتور فروش جدید با همین اقلام باز شود؟ موجودی و حساب مشتری فقط وقتی تغییر می‌کند که آن فاکتور را ذخیره کنید.'
    };
  }

  var _proformaListOpen = false;

  function toggleProformaList() {
    _proformaListOpen = !_proformaListOpen;
    renderProformas();
  }

  function renderProformas() {
    var sec = document.getElementById('proforma-section');
    var listEl = document.getElementById('proformas-list');
    if (!sec || !listEl) return;
    var T = _proformaTexts();
    var list = (typeof db !== 'undefined' && db && Array.isArray(db.proformas)) ? db.proformas : [];
    if (!list.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';

    var unitStr = _safeDict()['unit_currency'] || (_safeIsEn() ? 'Toman' : 'تومان');
    var cnt = document.getElementById('proforma-count');
    if (cnt) cnt.textContent = '(' + formatCodeDigits(list.length) + ')';
    var chev = document.getElementById('proforma-chevron');
    if (chev) chev.className = 'fas ' + (_proformaListOpen ? 'fa-chevron-up' : 'fa-chevron-down');
    if (!_proformaListOpen) { listEl.style.display = 'none'; listEl.innerHTML = ''; return; }
    listEl.style.display = '';

    var html = '';
    list.forEach(function(p) {
      var isConv = (p.status === 'converted');
      var badge = isConv
        ? '<span class="badge badge-success">' + escHtml(T.converted(formatCodeDigits(p.convertedInvoiceNo || ''))) + '</span>'
        : '<span class="badge badge-info">' + T.issued + '</span>';
      var dateVal = _safeIsEn() ? (p.date || '') : _safeToPersianDigits(p.date || '');
      var amountVal = _safeIsEn() ? _safeFmt(p.subtotal) : _safeToPersianDigits(_safeFmt(p.subtotal));
      var idArg = JSON.stringify(p.id);
      html += '<div class="list-row inv-card-row">' +
        '<div class="inv-card-info">' +
          '<div class="inv-top-row"><b class="inv-title">' + invoiceLinkHtml('proforma', p.id, T.title + (formatInvoiceNo(p) || '')) + '</b>' + badge + '</div>' +
          '<div class="inv-meta-row"><span class="inv-customer">' + partyLinkHtml('customer', p.customer, escHtml(p.customer || '')) + '</span>' +
            '<span class="inv-sep">|</span><span class="inv-date">' + dateVal + '</span></div>' +
          '<div class="inv-amount-row"><span class="prod-meta-label">' + T.total + '</span><b class="inv-amount-val">' + amountVal + ' ' + unitStr + '</b></div>' +
        '</div>' +
        '<div class="inv-actions-col">' +
          '<button type="button" class="btn btn-info btn-sm inv-action-btn" onclick="openInvoiceById(\'proforma\', ' + idArg + ')" title="' + T.view + '"><i class="fas fa-eye"></i></button>' +
          (isConv ? '' :
            '<button type="button" class="btn btn-primary btn-sm inv-action-btn" onclick="openProformaModal(' + idArg + ')" title="' + T.edit + '"><i class="fas fa-edit"></i></button>' +
            '<button type="button" class="btn btn-success btn-sm inv-action-btn" onclick="convertProformaToInvoice(' + idArg + ')" title="' + T.convert + '"><i class="fas fa-file-invoice"></i></button>') +
          '<button type="button" class="btn btn-danger btn-sm inv-action-btn" onclick="deleteProformaRow(' + idArg + ')" title="' + T.del + '"><i class="fas fa-trash"></i></button>' +
        '</div></div>';
    });
    listEl.innerHTML = html;
  }

  function deleteProformaRow(id) {
    if (!db || !Array.isArray(db.proformas)) return;
    var T = _proformaTexts();
    if (!confirm(T.confirmDel)) return;
    db.proformas = db.proformas.filter(function(x) { return String(x.id) !== String(id); });
    _safeSaveDb();
  }

  // تبدیل به فاکتور فروش: فرم فاکتور با همین اقلام باز می‌شود؛ موجودی و حساب فقط با ذخیره‌ی آن فاکتور تغییر می‌کنند
  function convertProformaToInvoice(id) {
    var p = ((db && db.proformas) || []).find(function(x) { return String(x.id) === String(id); });
    if (!p) return;
    var T = _proformaTexts();
    if (!confirm(T.confirmConvert)) return;
    openSaleModal(null);                                  // حالت عادی فاکتور
    var custEl = document.getElementById('sale-customer');
    if (custEl) custEl.value = p.customer || '';
    activeSaleItems = JSON.parse(JSON.stringify(p.items || []));
    cleanSaleProductDropdownOptions();
    ensureInvoiceUnitControls('sale', (activeSaleItems[0] && activeSaleItems[0].unit) || null);
    renderSaleItemsList();
    onSaleCustomerChange();
    _pendingConvertProformaId = String(p.id);
  }

  function saveSale() {
    if (_saleFormMode === 'proforma') return saveProforma();
    const isEn = _safeIsEn();
    if (checkCustomerUnsettledExcess(true)) return;

    saveCurrentPaymentFieldsToState();

    var editId = document.getElementById('sale-edit-id')?.value || '';
    var customer = document.getElementById('sale-customer')?.value || (isEn ? 'Select Customer' : 'انتخاب مشتری');
    var date = _safeGetDateFromDropdowns('sale-year', 'sale-month', 'sale-day');
    var subtotal = Number(document.getElementById('sale-subtotal')?.value) || 0;
    var received = Number(document.getElementById('sale-received')?.value) || 0;
    var excess = Number(document.getElementById('sale-excess')?.value) || 0;
    var remaining = Number(document.getElementById('sale-remaining')?.value) || 0;

    if (!customer || customer === 'Select Customer' || customer === 'انتخاب مشتری') {
      return alert(isEn ? 'Please select a customer first.' : 'ابتدا مشتری را انتخاب کنید.');
    }
    if (activeSaleItems.length === 0) return alert(isEn ? 'Add items to the invoice' : 'اقلامی به فاکتور اضافه کنید');

    if (!splitValidate('sale')) return;
    if (typeof db !== 'undefined' && db) {
      db.products = db.products || [];
      db.sales = db.sales || [];

      // محاسبه تغییر خالص موجودی هر کالا (فروش جدید منهای اثر فاکتور قبلی در حالت ویرایش)
      var oldSale = editId ? db.sales.find(x => String(x.id) === String(editId)) : null;
      var oldSaleApplied = !!(oldSale && oldSale.stockApplied !== false);
      var saleDelta = {};
      activeSaleItems.forEach(function(it) {
        var k = String(it.productId);
        saleDelta[k] = (saleDelta[k] || 0) + (parseFloat(it.qty) || 0);
      });
      if (oldSaleApplied) {
        (oldSale.items || []).forEach(function(it) {
          var k = String(it.productId);
          if (saleDelta[k] !== undefined || _stockFindById(it.productId)) saleDelta[k] = (saleDelta[k] || 0) - (parseFloat(it.qty) || 0);
        });
      }
      var shortages = [];
      Object.keys(saleDelta).forEach(function(k) {
        var p = _stockFindById(k);
        if (p && saleDelta[k] > 0 && (Number(p.qty) || 0) - saleDelta[k] < 0) shortages.push(_stockLabel(p));
      });
      if (shortages.length > 0) {
        var warnMsg = (isEn
          ? 'Not enough stock for: '
          : 'موجودی انبار برای این کالاها کافی نیست: ') + shortages.join('، ') +
          (isEn ? '\nSave the invoice anyway? (stock will become negative)' : '\nبا این حال فاکتور ثبت شود؟ (موجودی منفی خواهد شد)');
        if (!confirm(warnMsg)) return;
      }
      Object.keys(saleDelta).forEach(function(k) {
        var p = _stockFindById(k);
        if (p) p.qty = _stockRound((Number(p.qty) || 0) - saleDelta[k]);
      });

      var pTypes = _getPaymentTypesList('sale');
      var activePt = pTypes.find(t => t.id === selectedSalePaymentTypeId);
      var paymentDetailsArr = [];
      if (activePt && activePt.fields) {
        var savedVals = currentSalePaymentDetails[activePt.id] || {};
        activePt.fields.forEach(f => {
          paymentDetailsArr.push({
            fieldId: f.id,
            label: f.label,
            value: savedVals[f.id] || ''
          });
        });
      }

      var resolvedPayName = _resolveInvoicePaymentDisplayName(activePt ? activePt.name : '', received, remaining, 'sale');

      var sObj = {
        id: editId ? Number(editId) : Date.now(),
        customer: customer,
        customerId: (_findPartyByName('customer', customer) || {}).id,
        invoiceNo: (oldSale && Number(oldSale.invoiceNo) > 0) ? oldSale.invoiceNo : _nextInvoiceNo('sale'),
        legacyCode: oldSale ? oldSale.legacyCode : undefined,
        date: date,
        items: JSON.parse(JSON.stringify(activeSaleItems)),
        item: activeSaleItems.map(i => i.name + '×' + i.qty).join(', '),
        discount: Number(document.getElementById('sale-discount')?.value) || 0,
        subtotal: subtotal,
        total: subtotal,
        received: received,
        paymentTypeId: activePt ? activePt.id : '',
        paymentTypeName: resolvedPayName,
        paymentDetails: paymentDetailsArr,
        excess: excess,
        excessSettled: false,
        remaining: remaining,
        profit: Number(document.getElementById('sale-profit')?.value) || 0,
        stockApplied: true
      };
      splitApply(sObj, 'sale', received, remaining);

      if (editId) {
        db.sales = db.sales.map(s => String(s.id) === String(editId) ? sObj : s);
      } else {
        db.sales.unshift(sObj);
        if (_pendingConvertProformaId) {
          var _pf = (db.proformas || []).find(function(x) { return String(x.id) === String(_pendingConvertProformaId); });
          if (_pf) { _pf.status = 'converted'; _pf.convertedInvoiceNo = sObj.invoiceNo; _pf.convertedSaleId = sObj.id; }
          _pendingConvertProformaId = null;
        }
      }

      _safeSaveDb();
      _safeCloseModal('modal-sale');
      if (!editId) showInvoicePreview(sObj, 'sale');
    }
  }

  function deleteSaleRow(id) {
    if (typeof db === 'undefined' || !db || !Array.isArray(db.sales)) return;
    var isEn = _safeIsEn();
    var sale = db.sales.find(x => String(x.id) === String(id));
    if (!sale) return;
    var applied = (sale.stockApplied !== false);
    var msg = isEn ? 'Delete this sales invoice?' : 'این فاکتور فروش حذف شود؟';
    if (applied) msg += isEn ? '\nThe sold quantities will be returned to stock.' : '\nتعداد فروخته‌شده به موجودی انبار برگردانده می‌شود.';
    if (!confirm(msg)) return;
    if (applied) _stockRestoreSaleItems(sale.items);
    db.sales = db.sales.filter(x => String(x.id) !== String(id));
    _safeSaveDb();
  }

  function renderSales() {
    var listEl = document.getElementById('sales-list');
    if (!listEl) return;
    const dict = _safeDict();
    const isEn = _safeIsEn();
    var unitStr = dict['unit_currency'] || (isEn ? 'Toman' : 'تومان');
    var invNoPrefix = dict['str_invoice_no'] || (isEn ? 'Invoice #' : 'فاکتور #');
    var settledTxt = dict['str_settled'] || (isEn ? 'Settled' : 'تسویه');
    var debtorTxt = dict['str_debtor'] || (isEn ? 'Debtor' : 'بدهکار');
    var amountLbl = isEn ? 'Amount: ' : 'مبلغ: ';
    var qRaw = document.getElementById('search-sale')?.value || '';
    var q = _safeNormalizeText(qRaw);
    var html = '';
    var list = (typeof db !== 'undefined' && Array.isArray(db.sales)) ? db.sales : [];

    list.filter(s => _safeNormalizeText(s.customer).includes(q) || _safeNormalizeText(s.item).includes(q) || _invoiceNoMatches(s, qRaw)).forEach((s, idx) => {
      var settled = Number(s.remaining || 0) <= 0;
      var statusBadge = '<span class="badge ' + (settled ? 'badge-success' : 'badge-danger') + '">' + (settled ? settledTxt : debtorTxt) + '</span>';
      var ptDisplay = _resolveInvoicePaymentDisplayName(s.paymentTypeName, s.received, s.remaining, 'sale');
      var ptBadge = ptDisplay ? '<span class="badge badge-info">' + escHtml(typeof payBadgeText === 'function' ? payBadgeText(ptDisplay) : ptDisplay) + '</span>' : '';
      var invNumVal = formatInvoiceNo(s) || (isEn ? (list.length - idx) : _safeToPersianDigits(list.length - idx));
      var dateVal = isEn ? (s.date || '') : _safeToPersianDigits(s.date || '');
      var amountVal = isEn ? _safeFmt(s.subtotal) : _safeToPersianDigits(_safeFmt(s.subtotal));
      var safeJson = JSON.stringify(s).replace(/'/g, '&#39;');

      html += '<div class="list-row inv-card-row">' +
        '<div class="inv-card-info">' +
          '<div class="inv-top-row">' +
            '<b class="inv-title">' + invoiceLinkHtml('sale', s.id, invNoPrefix + invNumVal) + '</b>' +
            statusBadge +
            ptBadge +
          '</div>' +
          '<div class="inv-meta-row">' +
            '<span class="inv-customer">' + partyLinkHtml('customer', s.customer, escHtml(s.customer || '')) + '</span>' +
            '<span class="inv-sep">|</span>' +
            '<span class="inv-date">' + dateVal + '</span>' +
          '</div>' +
          '<div class="inv-amount-row">' +
            '<span class="prod-meta-label">' + amountLbl + '</span>' +
            '<b class="inv-amount-val">' + amountVal + ' ' + unitStr + '</b>' +
          '</div>' +
        '</div>' +
        '<div class="inv-actions-col">' +
          '<button type="button" class="btn btn-info btn-sm inv-action-btn" onclick=\'showInvoicePreview(' + safeJson + ', "sale")\' title="' + (isEn ? 'View' : 'مشاهده') + '"><i class="fas fa-eye"></i></button>' +
          '<button type="button" class="btn btn-primary btn-sm inv-action-btn" onclick="openSaleModal(' + JSON.stringify(s.id) + ')" title="' + (isEn ? 'Edit' : 'ویرایش') + '"><i class="fas fa-edit"></i></button>' +
          '<button type="button" class="btn btn-danger btn-sm inv-action-btn" onclick="deleteSaleRow(' + JSON.stringify(s.id) + ')" title="' + (isEn ? 'Delete' : 'حذف') + '"><i class="fas fa-trash"></i></button>' +
        '</div>' +
      '</div>';
    });

    listEl.innerHTML = html || ('<div style="text-align:center; color:#888; padding:12px;">' + (dict['no_sale_found'] || (isEn ? 'No sales invoices recorded' : 'فاکتور فروشی ثبت نشده است')) + '</div>');
  }

  function shareInvoiceAsImage() {
    const isEn = _safeIsEn();
    if (currentPreviewInvoice && currentPreviewInvoice.items && currentPreviewInvoice.items.length > 6) {
      alert(isEn ? '⚠️ System Limit:\nImage export is limited to 6 items. Please use text export.' : '⚠️ محدودیت سیستم:\nارسال تصویری فاکتور به ( ۶ ) قلم محدود شده است. لطفاً از گزینه ارسال متنی استفاده کنید.');
      return;
    }
    var area = document.getElementById('invoice-print-area');
    if (!area || typeof html2canvas === 'undefined') return;
    var modalContent = area.closest('.modal-content');
    var prevMaxH = modalContent ? modalContent.style.maxHeight : '';
    var prevOverflow = modalContent ? modalContent.style.overflow : '';
    var prevAreaOverflow = area.style.overflow;
    var prevAreaMaxH = area.style.maxHeight;

    if (modalContent) {
      modalContent.style.maxHeight = 'none';
      modalContent.style.overflow = 'visible';
    }
    area.style.overflow = 'visible';
    area.style.maxHeight = 'none';

    var captureW = area.scrollWidth || area.offsetWidth || 360;
    var captureH = area.scrollHeight || area.offsetHeight || 600;

    html2canvas(area, {
      scale: 2,
      backgroundColor: '#ffffff',
      useCORS: true,
      allowTaint: true,
      logging: false,
      width: captureW,
      height: captureH,
      windowWidth: Math.max(document.documentElement.clientWidth || 0, captureW + 32),
      windowHeight: captureH + 80,
      scrollX: 0,
      scrollY: 0
    }).then(canvas => {
      if (modalContent) {
        modalContent.style.maxHeight = prevMaxH;
        modalContent.style.overflow = prevOverflow;
      }
      area.style.overflow = prevAreaOverflow;
      area.style.maxHeight = prevAreaMaxH;

      canvas.toBlob(blob => {
        if (!blob) return;
        var file = new File([blob], 'invoice.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file] }).catch(function() {});
        } else {
          var a = document.createElement('a');
          a.download = 'invoice.png';
          a.href = canvas.toDataURL('image/png');
          a.click();
        }
      }, 'image/png');
    }).catch(err => {
      if (modalContent) {
        modalContent.style.maxHeight = prevMaxH;
        modalContent.style.overflow = prevOverflow;
      }
      area.style.overflow = prevAreaOverflow;
      area.style.maxHeight = prevAreaMaxH;
      console.error(err);
    });
  }

  setTimeout(function() {
    try {
      arrangePurVoiceExcelVertical();
      shortenLongPlaceholders();
      cleanSaleProductDropdownOptions();
      updateSaleSelectedStockBadge();
      ensureInvoiceUnitControls('sale');
      ensureInvoiceUnitControls('pur');
      attachEmptyPartyPrompts();
    } catch (e) {}
  }, 150);
