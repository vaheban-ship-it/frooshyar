// help-hints.js - علامت «؟» در بخش‌ها و پنجره‌ها برای نمایش کارت راهنمای همان بخش (بعد از alerts.js)
(function () {
  // شناسهٔ بخش ← آیکون عنوانِ کارت‌های راهنمای مربوط
  var MAP = {
    'sec-products': ['fa-boxes', 'fa-tags'], 'sec-stock': ['fa-boxes'],
    'sec-sales': ['fa-receipt', 'fa-hashtag'], 'sec-purchases': ['fa-receipt', 'fa-clone'],
    'sec-customers': ['fa-users', 'fa-user-pen'], 'sec-suppliers': ['fa-users', 'fa-user-pen'],
    'sec-more': ['fa-floppy-disk', 'fa-check-circle', 'fa-credit-card'], 'sec-reports': ['fa-chart-pie'],
    'modal-sale': ['fa-receipt', 'fa-layer-group'], 'modal-purchase': ['fa-receipt', 'fa-clone', 'fa-layer-group'],
    'modal-ledger': ['fa-book-open', 'fa-exchange-alt', 'fa-layer-group'],
    'modal-product': ['fa-boxes', 'fa-barcode'], 'modal-expense-manager': ['fa-wallet'],
    'modal-customer': ['fa-users', 'fa-user-pen'], 'modal-supplier': ['fa-users', 'fa-user-pen'],
    'modal-ai': ['fa-chart-pie'], 'modal-alerts': ['fa-bell']
  };
  function L(fa, en) { return typeof currentLang !== 'undefined' && currentLang === 'en' ? en : fa; }

  var pop = document.createElement('div');
  pop.className = 'modal';
  pop.style.zIndex = '10000';
  document.body.appendChild(pop);

  function show(id, host) {
    var icons = MAP[id];
    // فرم فروش در حالت پیش‌فاکتور، راهنمای پیش‌فاکتور را نشان می‌دهد
    var title = host.querySelector('h2,h3');
    if (id === 'modal-sale' && title && /پیش|Proforma|Quot/i.test(title.textContent)) icons = ['fa-file-lines'];
    if (typeof loadHelpContent === 'function') loadHelpContent();
    var box = document.getElementById('help-cards-container');
    var cards = box ? Array.prototype.slice.call(box.querySelectorAll('div')) : [];
    pop.innerHTML = '<div class="modal-content" style="max-width:480px;"></div>';
    var body = pop.firstChild;
    icons.forEach(function (icon) {
      // کارت = بیرونی‌ترین قابی که اولین آیکونش همین آیکون است و فرزند مستقیم فهرست راهنماست
      var card = cards.filter(function (c) {
        var i = c.querySelector('i.fas');
        return c.parentNode === box && i && i.classList.contains(icon);
      })[0];
      if (!card) return;
      var copy = card.cloneNode(true);
      copy.removeAttribute('id');
      copy.style.display = '';
      body.appendChild(copy);
    });
    if (!body.children.length) body.innerHTML = '<p>' + L('کارت راهنمای این بخش پیدا نشد.', 'No help card found for this section.') + '</p>';
    body.insertAdjacentHTML('beforeend',
      (typeof loadHelpContent === 'function'
        ? '<button type="button" class="btn btn-outline" data-all="1" style="margin-top:8px;">' + L('همهٔ راهنما', 'All help') + '</button>' : '') +
      '<button type="button" class="btn btn-primary" data-close="1" style="margin-top:8px;">' + L('بازگشت', 'Back') + '</button>');
    pop.classList.add('active');
  }

  pop.onclick = function (e) {
    var all = e.target.closest('[data-all]');
    if (all) {
      var help = document.getElementById('modal-help');
      // مثل خود برنامه باز می‌شود تا دکمه‌های بستن آن کار کنند
      if (help) {
        help.style.zIndex = '10001';          // روی پنجره‌ای که باز است قرار بگیرد
        help.style.display = 'flex';
        var watch = new MutationObserver(function () {
          if (help.style.display === 'none') { help.style.zIndex = ''; watch.disconnect(); }
        });
        watch.observe(help, { attributes: true, attributeFilter: ['style'] });
      }
    }
    if (all || e.target === pop || e.target.closest('[data-close]')) pop.classList.remove('active');
  };

  function mark(id, host) {
    if (!host || host.querySelector('.help-q')) return;
    var root = host.querySelector('.modal-content') || host;
    if (root === host && host.classList.contains('modal')) return;   // پنجره هنوز ساخته نشده
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'help-q';
    b.textContent = L('؟', '?');
    b.setAttribute('aria-label', L('راهنمای این بخش', 'Help for this section'));
    b.style.cssText = 'width:28px;height:28px;border-radius:50%;border:2px solid var(--primary);background:var(--surface);' +
      'color:var(--primary);font:bold 1rem Vazirmatn,sans-serif;margin:0 8px;padding:0;flex-shrink:0;vertical-align:middle;';
    b.onclick = function (e) { e.preventDefault(); e.stopPropagation(); show(id, host); };
    var title = root.querySelector('h2,h3');
    if (title) title.appendChild(b);
    else { var row = document.createElement('div'); row.style.textAlign = 'end'; row.appendChild(b); root.insertBefore(row, root.firstChild); }
  }
  function markAll() {
    Object.keys(MAP).forEach(function (id) { mark(id, document.getElementById(id)); });
  }

  // اگر عنوان بخشی دوباره نوشته شود (مثلاً با تغییر زبان)، علامت دوباره گذاشته می‌شود
  var pending;
  new MutationObserver(function () { clearTimeout(pending); pending = setTimeout(markAll, 150); })
    .observe(document.body, { childList: true, subtree: true });
  markAll();
})();
