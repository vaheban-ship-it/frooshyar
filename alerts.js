// alerts.js - هشدارهای داخل برنامه و اعلان اندروید (بعد از theme.js بارگذاری می‌شود)
(function () {
  var DEF = { on: true, stock: 5, debt: 5000000, supplier: 10000000, days: 3, hour: 9 };
  var list = [], timer = null, modal, btn;

  function en() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }
  function L(fa, e) { return en() ? e : fa; }
  function cfg() { return (db.settings.alerts = Object.assign({}, DEF, db.settings.alerts)); }
  function money(n) { return Number(n).toLocaleString(en() ? 'en-US' : 'fa-IR') + L(' تومان', ' Toman'); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function latin(s) {
    return String(s || '').replace(/[۰-۹]/g, function (d) { return d.charCodeAt(0) - 1776; })
      .replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 1632; });
  }

  // تاریخ سررسید: شمسی (۱۴۰۵/۱۱/۱۵) یا میلادی (2027-02-04)
  function parseDate(s) {
    var m = latin(s).match(/(\d{4})\D+(\d{1,2})\D+(\d{1,2})/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    if (y > 1700) return new Date(y, mo - 1, d);
    var jy = y + 1595;
    var days = -355668 + 365 * jy + Math.floor(jy / 33) * 8 + Math.floor((jy % 33 + 3) / 4) + d +
      (mo < 7 ? (mo - 1) * 31 : (mo - 7) * 30 + 186);
    var gy = 400 * Math.floor(days / 146097); days %= 146097;
    if (days > 36524) { gy += 100 * Math.floor(--days / 36524); days %= 36524; if (days >= 365) days++; }
    gy += 4 * Math.floor(days / 1461); days %= 1461;
    if (days > 365) { gy += Math.floor((days - 1) / 365); days = (days - 1) % 365; }
    return new Date(gy, 0, days + 1);
  }

  function checks() {
    var out = [];
    [[db.sales, 'in'], [db.purchases, 'out'], [db.ledgerTransactions, null]].forEach(function (g) {
      (g[0] || []).forEach(function (rec) {
        var dir = g[1] || (String(rec.partyType || rec.type).indexOf('supplier') !== -1 ? 'out' : 'in');
        var rows = rec.payments && rec.payments.length ? rec.payments.filter(function (p) { return p.typeId === 'pt_check'; })
          : [{ values: (rec.paymentDetails || []).reduce(function (o, x) { o[x.fieldId] = x.value; return o; }, {}), amount: 0 }];
        rows.forEach(function (p) {
          var v = p.values || {}, due = parseDate(v.f_chk_date);
          if (!due) return;
          out.push({ key: 'chk_' + rec.id + '_' + (v.f_chk_num || '') + '_' + latin(v.f_chk_date), due: due, date: v.f_chk_date,
            text: (dir === 'in' ? L('چک دریافتی', 'Incoming check') : L('چک پرداختی', 'Outgoing check')) +
              (v.f_chk_num ? ' ' + v.f_chk_num : '') + (p.amount ? ' - ' + money(p.amount) : '') });
        });
      });
    });
    var done = db.settings.checksDone || {};
    return out.filter(function (c) { return !done[c.key]; });
  }

  function collect() {
    var c = cfg(), res = [], today = new Date(); today.setHours(0, 0, 0, 0);
    checks().forEach(function (k) {
      var left = Math.round((k.due - today) / 86400000);
      if (left > c.days) return;
      var when = left < 0 ? L('سررسید گذشته', 'overdue') : left === 0 ? L('امروز', 'today') : L(left + ' روز مانده', left + ' days left');
      res.push({ key: k.key, check: true, text: '🧾 ' + k.text + ' | ' + k.date + ' (' + when + ')' });
    });
    if (c.stock >= 0) (db.products || []).forEach(function (p) {
      if (Number(p.qty) <= c.stock) res.push({ key: 'st_' + p.id, sec: 'inventory', text: '📦 ' + p.name + ': ' + L('موجودی ', 'stock ') + p.qty });
    });
    if (c.debt > 0) (db.customers || []).forEach(function (p) {
      if (p.debt >= c.debt) res.push({ key: 'cu_' + p.id, party: [p.name, 'customer'], text: '👤 ' + L('بدهی ', 'Debt of ') + p.name + ': ' + money(p.debt) });
    });
    if (c.supplier > 0) (db.suppliers || []).forEach(function (p) {
      if (p.debt >= c.supplier) res.push({ key: 'su_' + p.id, party: [p.name, 'supplier'], text: '🚚 ' + L('طلب ', 'Owed to ') + p.name + ': ' + money(p.debt) });
    });
    return res;
  }

  // ---------- اعلان اندروید ----------
  function plugin() {
    var C = window.Capacitor;
    return C && C.isNativePlatform && C.isNativePlatform() ? C.Plugins.LocalNotifications : null;
  }
  var queue = Promise.resolve();
  function notify() {
    var P = plugin(); if (!P) return;
    queue = queue.then(function () { return P.checkPermissions(); }).then(function (s) {
      if (s.display !== 'granted') return;
      return P.getPending().then(function (r) {
        return r.notifications.length ? P.cancel({ notifications: r.notifications.map(function (n) { return { id: n.id }; }) }) : null;
      }).then(function () {
        var c = cfg(), now = Date.now(), out = [], seen = {}, id = 1000, title = L('فروش‌یار', 'Frooshyar');
        try { seen = JSON.parse(localStorage.getItem('frooshyar_seen')) || {}; } catch (e) {}
        var keep = {}, fresh = list.filter(function (a) { keep[a.key] = 1; return !seen[a.key]; });
        try { localStorage.setItem('frooshyar_seen', JSON.stringify(c.on ? keep : seen)); } catch (e) {}
        if (!c.on) return;
        if (fresh.length) out.push({ id: Math.floor(now / 1000) % 1000000 + 100000, title: title,
          body: fresh[0].text + (fresh.length > 1 ? L(' و ' + (fresh.length - 1) + ' مورد دیگر', ' +' + (fresh.length - 1) + ' more') : '') });
        checks().forEach(function (k) {
          [c.days, 0].forEach(function (before) {
            var at = new Date(k.due); at.setDate(at.getDate() - before); at.setHours(c.hour, 0, 0, 0);
            if (at.getTime() > now && id < 1400) out.push({ id: id++, title: title, body: k.text + ' | ' + k.date, schedule: { at: at, allowWhileIdle: true } });
          });
        });
        if (list.length) out.push({ id: 1, title: title, body: L(list.length + ' مورد نیاز به پیگیری دارد', list.length + ' items need attention'),
          schedule: { on: { hour: c.hour, minute: 0 }, allowWhileIdle: true } });
        return out.length ? P.schedule({ notifications: out }) : null;
      });
    }).catch(function (e) { console.error(e); });
  }

  // ---------- زنگوله و پنجرهٔ هشدارها ----------
  function refresh() {
    if (typeof _storageReady !== 'undefined' && !_storageReady) return later();
    list = collect();
    btn.innerHTML = '<i class="fas fa-bell"></i> ' + L('هشدارها', 'Alerts') +
      (list.length ? ' <b style="background:#c62828;color:#fff;border-radius:10px;padding:0 7px;">' + list.length + '</b>' : '');
    if (modal.classList.contains('active')) render();
    notify();
  }
  function later() { clearTimeout(timer); timer = setTimeout(refresh, 800); }

  function field(key, fa, e) {
    return '<label class="form-label">' + L(fa, e) + '</label><input type="number" min="0" class="form-input" data-cfg="' + key + '" value="' + cfg()[key] + '">';
  }
  function render() {
    var c = cfg(), open = !!modal.querySelector('details[open]');
    modal.innerHTML = '<div class="modal-content"><h3 style="margin:0 0 12px;color:var(--primary);">🔔 ' + L('هشدارها', 'Alerts') + '</h3>' +
      (list.length ? list.map(function (a, i) {
        return '<div class="theme-opt" data-go="' + i + '"><span style="flex:1;">' + esc(a.text) + '</span>' +
          (a.check ? '<button type="button" class="btn btn-sm btn-outline" data-done="' + i + '">' + L('انجام شد', 'Done') + '</button>' : '') + '</div>';
      }).join('') : '<p>' + L('هشداری نیست ✅', 'No alerts ✅') + '</p>') +
      '<details' + (open ? ' open' : '') + '><summary style="padding:10px 0;font-weight:bold;">⚙️ ' + L('تنظیمات هشدار', 'Alert settings') + '</summary>' +
      field('stock', 'موجودی کالا: این عدد یا کمتر', 'Stock at or below') +
      field('debt', 'بدهی مشتری از این مبلغ (۰ = خاموش)', 'Customer debt from (0 = off)') +
      field('supplier', 'طلب تأمین‌کننده از این مبلغ (۰ = خاموش)', 'Supplier balance from (0 = off)') +
      field('days', 'چند روز قبل از سررسید چک', 'Days before check due date') +
      field('hour', 'ساعت اعلان روزانه (۰ تا ۲۳)', 'Daily notification hour (0-23)') +
      '<label style="display:block;margin:10px 0;"><input type="checkbox" data-cfg="on"' + (c.on ? ' checked' : '') + '> ' + L('اعلان اندروید', 'Android notifications') + '</label></details>' +
      '<button type="button" class="btn btn-primary" data-close="1">' + L('بازگشت', 'Back') + '</button></div>';
  }
  function ask() {
    var P = plugin();
    if (P && cfg().on) P.requestPermissions().then(notify).catch(function (e) { console.error(e); });
  }

  var bar = document.querySelector('.sub-toolbar');
  if (!bar) return;
  btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sub-tool-btn';
  bar.appendChild(btn);
  modal = document.createElement('div'); modal.className = 'modal'; modal.id = 'modal-alerts';
  document.body.appendChild(modal);

  btn.onclick = function () { refresh(); render(); modal.classList.add('active'); ask(); };
  modal.onclick = function (e) {
    var done = e.target.closest('[data-done]'), go = e.target.closest('[data-go]');
    if (done) {
      (db.settings.checksDone = db.settings.checksDone || {})[list[+done.getAttribute('data-done')].key] = true;
      saveDb(); return;
    }
    if (go) {
      var a = list[+go.getAttribute('data-go')];
      if (a.party && typeof openLedgerModal === 'function') { modal.classList.remove('active'); openLedgerModal(a.party[0], a.party[1]); }
      return;
    }
    if (e.target === modal || e.target.closest('[data-close]')) modal.classList.remove('active');
  };
  modal.onchange = function (e) {
    var k = e.target.getAttribute('data-cfg'); if (!k) return;
    var v = k === 'on' ? e.target.checked : Math.max(0, Number(latin(e.target.value)) || 0);
    cfg()[k] = k === 'hour' ? Math.min(23, v) : v;
    saveDb(); if (k === 'on') ask();
  };

  if (typeof saveDb === 'function') { var save = saveDb; saveDb = function () { var r = save.apply(this, arguments); later(); return r; }; }
  if (typeof setLanguage === 'function') { var lang = setLanguage; setLanguage = function (l) { lang(l); later(); }; }
  document.addEventListener('visibilitychange', later);
  setInterval(refresh, 3600000);
  later();
  setTimeout(ask, 3000);
})();
