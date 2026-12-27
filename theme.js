// theme.js - انتخاب تم (بعد از lang-refresh.js بارگذاری می‌شود)
(function () {
  var THEMES = [
    ['peach', 'گلبهی', 'Peach', '#d81b60'],
    ['mint', 'نعنایی', 'Mint', '#00796b'],
    ['ocean', 'اقیانوس', 'Ocean', '#1565c0'],
    ['gold', 'کرم و طلایی', 'Cream & Gold', '#9a5b00'],
    ['night', 'شب', 'Night', '#17131d']
  ];
  var current = 'peach';
  try { current = localStorage.getItem('frooshyar_theme') || 'peach'; } catch (e) {}

  function en() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }

  function apply(id) {
    var t = THEMES.filter(function (x) { return x[0] === id; })[0] || THEMES[0];
    current = t[0];
    document.documentElement.setAttribute('data-theme', current);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t[3]);
    try { localStorage.setItem('frooshyar_theme', current); } catch (e) {}
  }

  var bar = document.querySelector('.sub-toolbar');
  if (!bar) return;
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'sub-tool-btn';
  bar.appendChild(btn);

  var modal = document.createElement('div');
  modal.className = 'modal';
  document.body.appendChild(modal);

  function label() { btn.innerHTML = '<i class="fas fa-palette"></i> ' + (en() ? 'Theme' : 'تم'); }

  function render() {
    modal.innerHTML = '<div class="modal-content" style="max-width:380px;">' +
      '<h3 style="margin:0 0 12px; color:var(--primary);">' + (en() ? 'Choose a theme' : 'انتخاب تم') + '</h3>' +
      THEMES.map(function (t) {
        var on = t[0] === current;
        return '<button type="button" class="theme-opt' + (on ? ' on' : '') + '" data-theme-id="' + t[0] + '">' +
          '<span class="theme-dot" style="background-color:' + t[3] + ';"></span>' + t[en() ? 2 : 1] + (on ? ' ✓' : '') + '</button>';
      }).join('') +
      '<button type="button" class="btn btn-primary" data-close="1">' + (en() ? 'Back' : 'بازگشت') + '</button></div>';
  }

  btn.onclick = function () { render(); modal.classList.add('active'); };
  modal.onclick = function (e) {
    var opt = e.target.closest('[data-theme-id]');
    if (opt) { apply(opt.getAttribute('data-theme-id')); render(); }
    else if (e.target === modal || e.target.closest('[data-close]')) modal.classList.remove('active');
  };

  if (typeof setLanguage === 'function') {
    var orig = setLanguage;
    setLanguage = function (lang) { orig(lang); label(); };
  }
  apply(current);
  label();
})();
