// ambiance.js - ظاهر داشبورد، جمله‌های برکت و صداهای کوتاه (بعد از help-hints.js)
(function () {
  var pref = { sound: true, words: true };
  try { pref = Object.assign(pref, JSON.parse(localStorage.getItem('frooshyar_ambiance'))); } catch (e) {}
  function en() { return typeof currentLang !== 'undefined' && currentLang === 'en'; }
  function L(fa, e) { return en() ? e : fa; }

  // [متن عربی، معنی فارسی، معنی انگلیسی، نشانی]
  var VERSES = [
    ['وَمَن يَتَّقِ اللَّهَ يَجْعَل لَّهُ مَخْرَجًا ۝ وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ', 'هر که پروای خدا کند، راه گشایشی برایش می‌سازد و از جایی که گمان ندارد روزی‌اش می‌دهد', 'Whoever is mindful of God, He makes a way out for him and provides from where he does not expect', 'طلاق ۲-۳'],
    ['لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ', 'اگر شکر کنید، بر شما می‌افزایم', 'If you give thanks, I will surely give you more', 'ابراهیم ۷'],
    ['وَاللَّهُ خَيْرُ الرَّازِقِينَ', 'و خدا بهترین روزی‌دهندگان است', 'And God is the best of providers', 'جمعه ۱۱'],
    ['وَمَن يَتَوَكَّلْ عَلَى اللَّهِ فَهُوَ حَسْبُهُ', 'هر که بر خدا توکل کند، او برایش بس است', 'Whoever relies on God, He is enough for him', 'طلاق ۳'],
    ['وَأَوْفُوا الْكَيْلَ وَالْمِيزَانَ بِالْقِسْطِ', 'پیمانه و ترازو را به عدالت تمام دهید', 'Give full measure and weight with justice', 'انعام ۱۵۲']
  ];

  var css = document.createElement('style');
  css.textContent =
    '#amb-hero{position:relative;overflow:hidden;border-radius:24px;padding:18px;margin:0 12px 14px;color:#fff;background:linear-gradient(135deg,#0f5c55,#1d7a63 60%,#a9822f);box-shadow:0 10px 24px rgba(15,92,85,.25)}' +
    '#amb-hero::after{content:"";position:absolute;width:160px;height:160px;border-radius:50%;border:22px solid rgba(255,255,255,.08);top:-60px;left:-40px}' +
    '#amb-hero .ar{font-size:1.15rem;line-height:2.1;text-align:center;margin:10px 0 6px;font-weight:700}' +
    '#amb-hero small{display:block;text-align:center;opacity:.9;line-height:1.8}' +
    '#sec-dashboard .stat-box{border:0;border-radius:22px;background:linear-gradient(160deg,var(--surface) 45%,var(--tint));box-shadow:0 6px 18px rgba(60,20,50,.10);--tint:var(--soft)}' +
    '#sec-dashboard .stat-box:nth-child(1){--tint:rgba(46,125,50,.18)}#sec-dashboard .stat-box:nth-child(2){--tint:rgba(2,136,209,.18)}' +
    '#sec-dashboard .stat-box:nth-child(3){--tint:rgba(239,108,0,.18)}#sec-dashboard .stat-box:nth-child(4){--tint:rgba(198,40,40,.15)}' +
    '#sec-dashboard .btn{border-radius:18px;box-shadow:0 5px 12px rgba(60,20,50,.18);background-image:linear-gradient(180deg,rgba(255,255,255,.16),rgba(255,255,255,0))}' +
    '#sec-dashboard .btn:active,.nav-item:active,.sub-tool-btn:active{transform:scale(.96)}' +
    '#amb-toast{position:fixed;left:50%;bottom:calc(100px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:100001;background:#0f5c55;color:#fff;padding:12px 20px;border-radius:30px;font-weight:700;width:max-content;max-width:90%;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.25)}' +
    '@media (prefers-reduced-motion:no-preference){#sec-dashboard.active>*{animation:amb-in .4s ease both}@keyframes amb-in{from{opacity:0;transform:translateY(10px)}}}';
  document.head.appendChild(css);

  var ctx;
  function tone(notes) {
    if (!pref.sound) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') ctx.resume();
      notes.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + i * 0.09;
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch (e) {}
  }

  var toastTimer;
  function toast(text) {
    var t = document.getElementById('amb-toast') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'amb-toast' }));
    t.textContent = text; t.style.display = 'block';
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.style.display = 'none'; }, 3000);
  }

  function hero() {
    var dash = document.getElementById('sec-dashboard');
    if (!dash) return;
    var old = document.getElementById('amb-hero'); if (old) old.remove();
    if (!pref.words) return;
    var now = new Date(), h = now.getHours();
    var hi = h < 11 ? L('صبح بخیر، روزتان پربرکت', 'Good morning, a blessed day') : h < 17 ? L('روز بخیر، کسبتان پررونق', 'Good day, may business thrive') : L('عصر بخیر، خسته نباشید', 'Good evening, well done today');
    var v = VERSES[Math.floor(now.getTime() / 86400000) % VERSES.length];
    var date = ''; try { date = now.toLocaleDateString(en() ? 'en-GB' : 'fa-IR-u-ca-persian', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) {}
    var el = document.createElement('div'); el.id = 'amb-hero';
    el.innerHTML = '<small>بِسْمِ اللَّهِ الرَّحْمٰنِ الرَّحِيمِ</small><div style="font-weight:700;margin-top:6px;">' + hi + '</div><small style="text-align:start;">' + date + '</small>' +
      '<div class="ar" dir="rtl">' + v[0] + '</div><small>' + v[en() ? 2 : 1] + (en() ? '' : ' (' + v[3] + ')') + '</small>';
    dash.insertBefore(el, dash.firstChild);
  }

  // پس از ثبت فاکتور، تسویه یا هزینه: صدا و دعای کوتاه
  var KEYS = ['sales', 'purchases', 'ledgerTransactions', 'expenses'], counts;
  function snapshot() { return KEYS.map(function (k) { return (db[k] || []).length; }); }
  if (typeof saveDb === 'function') {
    var save = saveDb;
    saveDb = function () {
      var r = save.apply(this, arguments), now = snapshot();
      var i = counts ? now.findIndex(function (n, k) { return n > counts[k]; }) : -1;
      counts = now;
      if (i >= 0) {
        tone([523, 659, 784]);
        if (pref.words) toast([L('الحمدلله، فروش ثبت شد. خدا برکت دهد 🌿', 'Sale saved. May it be blessed 🌿'),
          L('خرید ثبت شد. ان‌شاءالله پرسود باشد 🌱', 'Purchase saved. May it bring profit 🌱'),
          L('حساب ثبت شد. الحمدلله ✨', 'Account entry saved ✨'),
          L('هزینه ثبت شد. یا رزّاق 🤲', 'Expense saved 🤲')][i]);
      }
      return r;
    };
  }
  document.addEventListener('pointerdown', function () { if (!counts && typeof db !== 'undefined') counts = snapshot(); }, true);
  document.addEventListener('click', function (e) { if (e.target.closest('.nav-item')) tone([660]); });

  var bar = document.querySelector('.sub-toolbar'), btn, modal;
  function label() { btn.innerHTML = '<i class="fas fa-music"></i> ' + L('صدا و ذکر', 'Sounds & words'); }
  if (bar) {
    btn = document.createElement('button'); btn.type = 'button'; btn.className = 'sub-tool-btn'; bar.appendChild(btn);
    modal = document.createElement('div'); modal.className = 'modal'; document.body.appendChild(modal);
    btn.onclick = function () {
      function row(k, text) { return '<label class="theme-opt"><input type="checkbox" data-k="' + k + '"' + (pref[k] ? ' checked' : '') + '> ' + text + '</label>'; }
      modal.innerHTML = '<div class="modal-content" style="max-width:380px;">' + row('sound', L('صداهای کوتاه', 'Short sounds')) + row('words', L('ذکر و آیه‌های برکت', 'Blessings and verses')) +
        '<button type="button" class="btn btn-primary" data-close="1">' + L('بازگشت', 'Back') + '</button></div>';
      modal.classList.add('active');
    };
    modal.onclick = function (e) { if (e.target === modal || e.target.closest('[data-close]')) modal.classList.remove('active'); };
    modal.onchange = function (e) {
      var k = e.target.getAttribute('data-k'); if (!k) return;
      pref[k] = e.target.checked;
      try { localStorage.setItem('frooshyar_ambiance', JSON.stringify(pref)); } catch (err) {}
      hero(); tone([523, 784]);
    };
    label();
  }
  if (typeof setLanguage === 'function') { var lang = setLanguage; setLanguage = function (l) { lang(l); if (btn) label(); hero(); }; }
  hero();
})();
