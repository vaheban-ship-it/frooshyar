// ==========================================
// smart-input.js - ماژول ورودی‌های هوشمند (صوتی، پیامک قبوض آب/برق/گاز/تلفن ثابت، انتخاب خودکار چیپس دسته، بارکدخوان دوربین، اکسل و همگام‌سازی زبان)
// ==========================================

// --- ۱. ورودی صوتی هوشمند (با پشتیبانی از فارسی و انگلیسی) ---
function initVoiceInput(targetInputId, btnElement) {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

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

// --- ۲. استخراج پیامک قبوض (آب، برق، گاز، تلفن ثابت) و تبدیل ریال به تومان ---
function parseSmsExpenseString(rawText) {
  if (!rawText || typeof rawText !== 'string') return { title: '', amount: '', categoryHint: '' };
  const cleaned = rawText.replace(/\s+/g, ' ').trim();
  const normalized = typeof toEnglishDigits === 'function' ? toEnglishDigits(cleaned) : cleaned;

  // پشتیبانی فعلی فقط از چهار قبض: تلفن ثابت، برق، آب، گاز
  let detectedBillTitle = '';
  let categoryHint = '';

  if (/(?:مخابرات|تلفن\s*ثابت|قبض\s*تلفن|تلفن\s*:|my\.tci\.ir)/i.test(normalized)) {
    detectedBillTitle = 'قبض تلفن ثابت';
    categoryHint = 'قبوض و اینترنت';
  } else if (/(?:توزیع\s*برق|نیروی\s*برق|توانیر|bargheman|قبض\s*برق|\bبرق\b)/i.test(normalized)) {
    detectedBillTitle = 'قبض برق';
    categoryHint = 'قبوض و اینترنت';
  } else if (/(?:آب\s*و\s*فاضلاب|آببها|آبفا|abfa|قبض\s*آب|\bآب\b)/i.test(normalized)) {
    detectedBillTitle = 'قبض آب';
    categoryHint = 'قبوض و اینترنت';
  } else if (/(?:قبض\s*گاز|شرکت\s*گاز|گازرسانی|nigc|\bگاز\b)/i.test(normalized)) {
    detectedBillTitle = 'قبض گاز';
    categoryHint = 'قبوض و اینترنت';
  }

  // اگر پیامک جزو این ۴ قبض نباشد، استخراج انجام نمی‌شود تا در آپدیت‌های بعدی اضافه شود
  if (!detectedBillTitle) {
    return { title: '', amount: '', categoryHint: '' };
  }

  // اولویت با «مبلغ قابل پرداخت» / «قابل پرداخت» سپس «مبلغ بدهی» و «مبلغ صورتحساب / مبلغ»
  let foundAmount = '';
  const billAmountPatterns = [
    /(?:مبلغ\s*قابل\s*پرداخت|قابل\s*پرداخت)\s*[:：]?\s*([\d,٬]+)/i,
    /(?:مبلغ\s*بدهی[^\d\n]{0,25}|بدهی)\s*[:：]?\s*([\d,٬]+)/i,
    /(?:مبلغ\s*صورتحساب[^:：]*|مبلغ\s*کل|مبلغ)\s*[:：]?\s*([\d,٬]+)/i
  ];

  for (let i = 0; i < billAmountPatterns.length; i++) {
    const m = normalized.match(billAmountPatterns[i]);
    if (m && m[1]) {
      const digitsOnly = m[1].replace(/[^\d]/g, '');
      if (digitsOnly.length >= 2) {
        let numVal = Number(digitsOnly);
        // قبوض به ریال هستند و برنامه با تومان کار می‌کند
        if (!/تومان/.test(normalized)) {
          numVal = Math.round(numVal / 10);
        }
        foundAmount = String(numVal);
        break;
      }
    }
  }

  return {
    title: detectedBillTitle,
    amount: foundAmount,
    categoryHint: categoryHint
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
  if (!chips.length) return;

  let matchedChip = null;

  if (hintNorm) {
    matchedChip = chips.find(function(chip) {
      const rawCat = chip.getAttribute('data-cat') || chip.textContent || '';
      const cNorm = normalizeCat(rawCat);
      return cNorm === hintNorm || cNorm.includes(hintNorm) || hintNorm.includes(cNorm);
    });
  }

  if (!matchedChip && hintNorm) {
    const fallbackTerms = ['قبض', 'قبوض', 'اینترنت', 'utilities', 'utility', 'bill', 'bills'];
    matchedChip = chips.find(function(chip) {
      const rawCat = chip.getAttribute('data-cat') || chip.textContent || '';
      const cNorm = normalizeCat(rawCat);
      return fallbackTerms.some(function(term) { return cNorm.includes(term); });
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

function pasteSmsExpenseText(titleInputId, amountInputId) {
  const isEn = (typeof currentLang !== 'undefined' && currentLang === 'en');
  const titleEl = titleInputId ? document.getElementById(titleInputId) : document.getElementById('exp-new-title');
  const amountEl = amountInputId ? document.getElementById(amountInputId) : document.getElementById('exp-new-amount');

  const applyParsedText = function(rawText) {
    if (!rawText || !String(rawText).trim()) return;
    const parsed = parseSmsExpenseString(String(rawText));

    if (!parsed.title && !parsed.amount) {
      alert(isEn
        ? 'Currently SMS paste supports Water, Electricity, Gas, and Landline bills only. Other SMS types will be added in future updates.'
        : 'در نسخه فعلی، الصاق پیامک فقط از قبوض آب، برق، گاز و تلفن ثابت پشتیبانی می‌کند؛ سایر موارد در آپدیت‌های بعدی اضافه خواهند شد.');
      return;
    }

    if (parsed.title && titleEl) {
      titleEl.value = parsed.title;
      titleEl.dispatchEvent(new Event('input', { bubbles: true }));
      titleEl.dispatchEvent(new Event('change', { bubbles: true }));
    }
    if (parsed.amount && amountEl) {
      amountEl.value = parsed.amount;
      amountEl.dispatchEvent(new Event('input', { bubbles: true }));
      amountEl.dispatchEvent(new Event('change', { bubbles: true }));
    }

    selectMatchingExpenseCategoryChip(parsed.categoryHint);
  };

  let leftApp = false;
  let handledReturn = false;

  const checkClipboardOnReturn = function() {
    if (handledReturn || !leftApp) return;
    if (document.visibilityState === 'hidden') return;
    handledReturn = true;
    document.removeEventListener('visibilitychange', checkClipboardOnReturn);
    window.removeEventListener('focus', checkClipboardOnReturn);

    const askManual = function() {
      const pasted = prompt(isEn
        ? 'Paste Water, Electricity, Gas, or Landline bill SMS here:'
        : 'متن کپی‌شده پیامک قبض آب، برق، گاز یا تلفن ثابت را اینجا بچسبانید:');
      if (pasted && pasted.trim()) {
        applyParsedText(pasted);
      }
    };

    if (navigator.clipboard && navigator.clipboard.readText) {
      navigator.clipboard.readText()
        .then(function(clipText) {
          if (clipText && clipText.trim()) {
            applyParsedText(clipText);
          } else {
            askManual();
          }
        })
        .catch(askManual);
    } else {
      askManual();
    }
  };

  document.addEventListener('visibilitychange', checkClipboardOnReturn);
  window.addEventListener('focus', checkClipboardOnReturn);

  setTimeout(function() {
    if (!handledReturn) {
      handledReturn = true;
      document.removeEventListener('visibilitychange', checkClipboardOnReturn);
      window.removeEventListener('focus', checkClipboardOnReturn);
    }
  }, 60000);

  const smsHref = 'sms:';
  leftApp = true;
  try {
    const link = document.createElement('a');
    link.href = smsHref;
    link.style.display = 'none';
    (document.body || document.documentElement).appendChild(link);
    link.click();
    link.remove();
  } catch (e) {}

  try {
    window.location.href = smsHref;
  } catch (e) {}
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
      '<b>Bill SMS Paste Guide:</b> ' +
      '1) Tap "Paste SMS"; if "New chat" opens on Android, press <b>Back</b> once to open your SMS list. ' +
      '2) <b>Copy</b> a <b>Water, Electricity, Gas, or Landline</b> bill SMS and return to the app. ' +
      '3) If fields do not fill automatically, <b>paste</b> the copied text into the prompt dialog and tap <b>OK</b> so title, category, and amount (in <b>Toman</b>) are filled. ' +
      '<i>(Only these 4 bills are supported now; others will come in future updates.)</i>';
  } else {
    guideEl.innerHTML =
      '<b>راهنمای الصاق پیامک قبض:</b> ' +
      '۱) با زدن دکمه «الصاق پیامک» اگر «گپ جدید» باز شد، یک بار <b>بازگشت</b> بزنید تا لیست پیامک‌ها بیاید. ' +
      '۲) پیامک قبض <b>آب، برق، گاز یا تلفن ثابت</b> را <b>کپی</b> کنید و به برنامه برگردید. ' +
      '۳) اگر کادرها خودکار پر نشدند، متن کپی‌شده را در پنجره بازشده <b>بچسبانید (Paste)</b> و <b>تأیید</b> بزنید تا عنوان، دسته‌بندی و مبلغ (به <b>تومان</b>) پر شوند. ' +
      '<i>(فقط این ۴ قبض در این نسخه پشتیبانی می‌شوند؛ بقیه در آپدیت‌های بعدی اضافه می‌شوند.)</i>';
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
