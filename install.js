/* زرار «حمّل التطبيق» + تسجيل service worker.
   بيفتح لوحة فيها المطلوب بالظبط على كل جهاز، ومش بيرجّع المستخدم لباب مقفول:
   - أندرويد/كروم: نافذة التثبيت الرسمية لو المتصفح سامح بيها، وإلا خطوات الإضافة للشاشة الرئيسية.
   - آيفون/سفاري: خطوات المشاركة ← إضافة إلى الشاشة الرئيسية.
   - كمبيوتر: خطوات التثبيت من المتصفح.
   ولما الـ APK يبقى موجود، بنحطه كخيار أول على أندرويد. */
(function(){
  var APK_URL = 'https://github.com/ahmedmohamedkhalaf2010-collab/sanay3y/releases/download/apk-v1/sanay3y.apk';
  var deferred = null;
  var btn = null;

  function isAndroid(){ return /android/i.test(navigator.userAgent || ''); }
  function isIOS(){ return /iphone|ipad|ipod/i.test(navigator.userAgent || '') || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
  function isStandalone(){
    return (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  }

  function panel(){
    var old = document.getElementById('dlPanel');
    if(old){ old.parentNode.removeChild(old); return old; }
    var wrap = document.createElement('div');
    wrap.id = 'dlPanel';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'تحميل التطبيق');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(0,0,0,.62)';
    var steps = '';
    if(isAndroid()){
      steps = '<li>افتح الموقع من متصفح <b>Chrome</b>.</li>' +
              '<li>دوس على النقط التلاتة <b>⋮</b> فوق على اليمين.</li>' +
              '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b> أو <b>«تثبيت التطبيق»</b>.</li>' +
              '<li>هتلاقي أيقونة صنايعي على شاشتك زي أي تطبيق.</li>';
    } else if(isIOS()){
      steps = '<li>افتح الموقع من <b>Safari</b>.</li>' +
              '<li>دوس على زرار المشاركة ' + SHARE_ICON + ' تحت (المربع اللي طالع منه سهم).</li>' +
              '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>' +
              '<li>دوس <b>«إضافة»</b> — وهتلاقي الأيقونة على شاشتك.</li>';
    } else {
      steps = '<li>دوس على أيقونة التثبيت <b>⊕</b> أو <b>⌂</b> في شريط العنوان.</li>' +
              '<li>أو من قائمة المتصفح اختار <b>«تثبيت صنايعي»</b>.</li>' +
              '<li>هيفتح في نافذة لوحده زي أي تطبيق.</li>';
    }
    var apkLine = (APK_URL && isAndroid())
      ? '<div style="display:flex;gap:8px;margin:0 0 14px">' +
          '<a class="dl-apk" id="dlApk" href="' + APK_URL + '" style="flex:1;text-align:center;padding:13px 16px;border-radius:14px;background:#c9a86a;color:#151517;font-weight:800;text-decoration:none">نزّل ملف APK (أندرويد)</a>' +
          '<button type="button" id="dlUpdate" style="padding:13px 14px;border-radius:14px;border:1px solid rgba(201,168,106,.55);background:transparent;color:#f4f1ea;font-family:inherit;font-weight:800;cursor:pointer">تحديث</button>' +
        '</div>' +
        '<p id="dlUpdOut" style="margin:0 0 12px;font-size:.82rem;color:#a9a49a;min-height:1em"></p>'
      : '';
    wrap.innerHTML =
      '<div style="max-width:430px;width:100%;background:#151517;color:#f4f1ea;border:1px solid rgba(201,168,106,.4);border-radius:20px;padding:20px 18px;font-family:inherit;direction:rtl">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px">' +
          '<h2 style="margin:0;font-size:1.12rem">حمّل صنايعي على جهازك</h2>' +
          '<button type="button" id="dlClose" aria-label="اقفل" style="background:transparent;border:1px solid rgba(244,241,234,.25);color:#f4f1ea;border-radius:10px;width:34px;height:34px;font-size:1rem;cursor:pointer">✕</button>' +
        '</div>' +
        '<p style="margin:0 0 6px;color:#a9a49a;font-size:.88rem">التطبيق بياخد مساحة صغيرة جداً، وبيشتغل من غير نت بعد أول فتح.</p>' +
        '<p id="dlVer" style="margin:0 0 12px;color:#c9a86a;font-size:.82rem;font-weight:700"></p>' +
        apkLine +
        '<button type="button" id="dlInstall" style="display:block;width:100%;margin:0 0 10px;padding:14px 16px;border-radius:14px;border:0;background:#c9a86a;color:#151517;font-weight:800;font-family:inherit;font-size:1rem;cursor:pointer">ثبّت التطبيق دلوقتي</button>' +
        '<p id="dlInstallNote" style="margin:0 0 12px;font-size:.84rem;color:#a9a49a;min-height:1em"></p>' +
        '<ol style="margin:0;padding-inline-start:20px;line-height:1.9;font-size:.92rem">' + steps + '</ol>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function(e){ if(e.target === wrap){ wrap.parentNode.removeChild(wrap); } });
    document.getElementById('dlClose').addEventListener('click', function(){ wrap.parentNode.removeChild(wrap); });
    checkVersion().then(function(v){
      if(!v) return;
      var line = document.getElementById('dlVer');
      if(line){ line.textContent = 'آخر إصدار: ' + (v.apk || v.version || '—'); }
    });
    var apkA = document.getElementById('dlApk');
    if(apkA){ apkA.addEventListener('click', function(){ checkVersion().then(function(v){ if(v) localStorage.setItem('sanay3y_apk_v', v); }); }); }
    var upd = document.getElementById('dlUpdate');
    if(upd){ upd.addEventListener('click', function(){ runUpdate(upd); }); }

    var inst = document.getElementById('dlInstall');
    if(inst){
      /* البانل ميقفلش غير لما التثبيت يتم فعلاً. لو المتصفح مش بيسمح،
         بنقول للمستخدم يعمل إيه بدل ما الزرار يبقى ميت. */
      inst.addEventListener('click', function(){
        var note = document.getElementById('dlInstallNote');
        function say(t){ if(note){ note.textContent = t; } }
        if(!deferred){
          say('المتصفح ده مش بيعرض تثبيت تلقائي — اتبع الخطوات اللي تحت، وهتلاقي الأيقونة على شاشتك.');
          return;
        }
        var d = deferred;
        try{
          d.prompt();
        }catch(e){
          say('التثبيت التلقائي مش متاح دلوقتي — اتبع الخطوات اللي تحت.');
          return;
        }
        say('بنسأل المتصفح…');
        d.userChoice.then(function(choice){
          if(choice && choice.outcome === 'accepted'){
            if(btn){ btn.hidden = true; }
            if(wrap.parentNode){ wrap.parentNode.removeChild(wrap); }
          } else {
            say('مثبتش — تقدر تكمل بالخطوات اللي تحت في أي وقت.');
          }
          deferred = null;
        }).catch(function(){
          say('التثبيت التلقائي مش متاح دلوقتي — اتبع الخطوات اللي تحت.');
        });
      });
    }
    return wrap;
  }

  /* ---------- التحديث: بنسأل ملف إصدار حقيقي، مش بنقول «آخر نسخة» من غير ما نتأكد ---------- */
  function checkVersion(){
    return fetch('./version.json?cb=' + Date.now(), { cache: 'no-store' })
      .then(function(r){ if(!r.ok) throw new Error('no'); return r.json(); })
      .then(function(v){ return v; })
      .catch(function(){ return null; });
  }

  function forceFreshReload(){
    var done = function(){ location.replace(location.pathname + '?v=' + Date.now()); };
    if('caches' in window){
      caches.keys().then(function(keys){
        return Promise.all(keys.map(function(k){ return caches.delete(k); }));
      }).then(function(){
        if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations){
          return navigator.serviceWorker.getRegistrations().then(function(rs){
            return Promise.all(rs.map(function(r){ return r.unregister(); }));
          });
        }
      }).then(done).catch(done);
    } else { done(); }
  }

  function runUpdate(btnEl){
    var out = document.getElementById('dlUpdOut');
    btnEl.disabled = true;
    var oldTxt = btnEl.textContent;
    btnEl.textContent = 'بنشوف…';
    if(out){ out.textContent = 'بنسأل على آخر إصدار…'; }
    checkVersion().then(function(v){
      btnEl.disabled = false;
      btnEl.textContent = oldTxt;
      if(!v){
        if(out){ out.textContent = 'مش قادرين نتأكد من التحديث دلوقتي. جرّب تاني بعد شوية.'; }
        return;
      }
      var mine = localStorage.getItem('sanay3y_apk_v') || '';
      var newer = !mine || (String(v.apk) !== String(mine));
      if(newer){
        if(out){
          out.innerHTML = 'في نسخة أحدث من التطبيق' + (mine ? '' : '') + ' — نزّلها من الزرار اللي تحت.';
        }
        var a = document.getElementById('dlApk');
        if(a){ a.style.boxShadow = '0 0 0 2px rgba(201,168,106,.8)'; }
      } else if(out){
        out.textContent = 'أنت على آخر نسخة من التطبيق. بنحدّث الصفحة بأحدث نسخة.';
      }
      forceFreshReload();
    });
  }

  /* ---------- قسم «نزّل التطبيق»: بابين — أندرويد (APK) وآيفون (إضافة للشاشة) ---------- */
  var SHARE_ICON = '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style="vertical-align:-4px;margin:0 3px"><path d="M12 2.5v11.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/><path d="M7.5 7L12 2.5 16.5 7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/><path d="M5.5 12.5v7A2.5 2.5 0 0 0 8 22h8a2.5 2.5 0 0 0 2.5-2.5v-7" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round"/></svg>';

  /* مين صاحب الجهاز ده؟ أندرويد ولا آيفون — والبابين الاتنين بيفضلوا ظاهرين */
  function dlPlatform(ua){
    ua = String(ua || '');
    if(/android/i.test(ua)){ return 'android'; }
    if(/iphone|ipad|ipod/i.test(ua)){ return 'ios'; }
    if(/macintosh/i.test(ua) && navigator.maxTouchPoints > 1){ return 'ios'; }
    return '';
  }

  function mountDoors(){
    var host = document.getElementById('dlDoorsHost');
    if(!host || document.getElementById('dlDoors')){ return; }
    var st = document.createElement('style');
    st.textContent = [
      '#dlDoors{max-width:760px;margin:0 auto}',
      '#dlDoors .dl-h{font-size:1.35rem;margin:0 0 6px}',
      '#dlDoors .dl-lede{color:#a9a39b;font-size:.92rem;margin:0 0 14px;line-height:1.7}',
      '#dlDoors .dl-grid{display:grid;grid-template-columns:1fr 1fr;gap:14px}',
      '#dlDoors .dl-card{position:relative;display:flex;flex-direction:column;gap:8px;padding:18px 16px;border-radius:18px;',
      '  border:1px solid rgba(201,168,106,.55);background:linear-gradient(180deg,rgba(201,168,106,.10),rgba(201,168,106,.03));',
      '  color:inherit;text-decoration:none;min-height:150px;justify-content:space-between;cursor:pointer;font:inherit;text-align:right;width:100%;',
      '  transition:transform .12s ease,border-color .12s ease}',
      '#dlDoors .dl-card:hover,#dlDoors .dl-card:focus-visible{transform:translateY(-2px);border-color:#c9a86a;outline:none}',
      '#dlDoors .dl-card.is-you{border-color:#c9a86a;box-shadow:0 0 0 1px rgba(201,168,106,.55),0 10px 26px rgba(201,168,106,.10);background:linear-gradient(180deg,rgba(201,168,106,.18),rgba(201,168,106,.05))}',
      '#dlDoors .dl-badge{position:absolute;inset-inline-start:14px;top:-11px;background:#c9a86a;color:#151517;font-size:.72rem;font-weight:800;padding:3px 9px;border-radius:999px;display:none}',
      '#dlDoors .dl-card.is-you .dl-badge{display:inline-block}',
      '#dlDoors .dl-ic{font-size:1.6rem;line-height:1}',
      '#dlDoors .dl-body{display:flex;flex-direction:column;gap:4px}',
      '#dlDoors .dl-body b{font-size:1.12rem}',
      '#dlDoors .dl-body small{color:#a9a39b;font-size:.86rem;line-height:1.7}',
      '#dlDoors .dl-go{align-self:flex-start;margin-top:6px;padding:7px 14px;border-radius:999px;background:#c9a86a;color:#151517;font-weight:800;font-size:.86rem;border:0;font-family:inherit}',
      '#dlDoors .dl-ios .dl-go{background:transparent;color:#c9a86a;border:1px solid rgba(201,168,106,.6)}',
      '#dlDoors .dl-foot{color:#a9a39b;font-size:.8rem;margin:12px 0 0}',
      '@media(max-width:560px){#dlDoors .dl-grid{grid-template-columns:1fr}#dlDoors .dl-card{min-height:0}}'
    ].join('\n');
    document.head.appendChild(st);

    var you = dlPlatform(navigator.userAgent);
    var sec = document.createElement('section');
    sec.id = 'dlDoors';
    sec.setAttribute('aria-label', 'نزّل التطبيق');
    sec.innerHTML =
      '<h2 class="dl-h">نزّل التطبيق</h2>' +
      '<p class="dl-lede">صنايعي بيشتغل من الموبايل زي أي تطبيق. اختار جهازك — الاتنين شغالين.</p>' +
      '<div class="dl-grid">' +
        '<a class="dl-card dl-android' + (you === 'android' ? ' is-you' : '') + '" id="dlAndroidCard" href="' + APK_URL + '" rel="noopener">' +
          '<span class="dl-badge">ده جهازك</span>' +
          '<span class="dl-ic" aria-hidden="true">🤖</span>' +
          '<span class="dl-body"><b>معاك أندرويد؟</b><small>نزّل ملف APK وثبّته على طول. النسخة بتتحدّث لوحدها كل مرة تفتح.</small></span>' +
          '<span class="dl-go">نزّل APK</span>' +
        '</a>' +
        '<button type="button" class="dl-card dl-ios' + (you === 'ios' ? ' is-you' : '') + '" id="dlIosCard">' +
          '<span class="dl-badge">ده جهازك</span>' +
          '<span class="dl-ic" aria-hidden="true">📱</span>' +
          '<span class="dl-body"><b>معاك آيفون؟</b><small>افتح من Safari، دوس <span style="white-space:nowrap">زرار المشاركة ' + SHARE_ICON + '</span> تحت، واختار «أضف إلى الشاشة الرئيسية».</small></span>' +
          '<span class="dl-go">خطوات الآيفون</span>' +
        '</button>' +
      '</div>' +
      '<p class="dl-foot">أندرويد بياخد ملف APK. آيفون مابياخدش ملفات — بيتضاف من Safari للشاشة الرئيسية ويفتح زي أي تطبيق.</p>';
    host.appendChild(sec);

    var a = document.getElementById('dlAndroidCard');
    if(a){ a.addEventListener('click', function(){ checkVersion().then(function(v){ if(v){ localStorage.setItem('sanay3y_apk_v', v.apk || v.version || ''); } }); }); }
    var i = document.getElementById('dlIosCard');
    if(i){ i.addEventListener('click', function(){ panel(); }); }
  }
  window.__dlPlatform = dlPlatform;
  /* للمعاينة بس: بنعيد رسم القسم بجهاز مفروض عشان الصور */
  window.__dlDoorsPreview = function(platform){
    var old = document.getElementById('dlDoors');
    if(old){ old.parentNode.removeChild(old); }
    var orig = navigator.userAgent;
    try{ Object.defineProperty(navigator, 'userAgent', { value: platform === 'ios' ? 'iPhone' : 'Android', configurable: true }); }catch(e){}
    mountDoors();
    try{ Object.defineProperty(navigator, 'userAgent', { value: orig, configurable: true }); }catch(e){}
  };

  function mount(){
    if(btn) return;
    var host = document.querySelector('.header-inner') || document.querySelector('header .wrap');
    if(!host) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'installBtn';
    btn.className = 'header-install';
    btn.textContent = 'حمّل التطبيق';
    btn.style.cssText = 'display:inline-flex;align-items:center;gap:6px;padding:8px 12px;border-radius:999px;border:1px solid rgba(201,168,106,.55);background:rgba(201,168,106,.12);color:inherit;font:inherit;font-size:.86rem;font-weight:700;cursor:pointer;white-space:nowrap';
    btn.addEventListener('click', function(){ panel(); });
    if(isStandalone()){ btn.style.display = 'none'; }
    host.appendChild(btn);
  }

  window.addEventListener('beforeinstallprompt', function(e){
    e.preventDefault();
    deferred = e;
    mount();
  });
  window.addEventListener('appinstalled', function(){
    deferred = null;
    if(btn){ btn.hidden = true; }
  });


  function boot(){
    mount();
    mountDoors();
    if('serviceWorker' in navigator){
      window.addEventListener('load', function(){
        navigator.serviceWorker.register('./sw.js').catch(function(){});
      });
    }
  }
  if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', boot); }
  else { boot(); }
})();
