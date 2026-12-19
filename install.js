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
              '<li>دوس على زرار المشاركة <b>⬆️</b> تحت.</li>' +
              '<li>اختار <b>«إضافة إلى الشاشة الرئيسية»</b>.</li>' +
              '<li>دوس <b>«إضافة»</b> — وهتلاقي الأيقونة على شاشتك.</li>';
    } else {
      steps = '<li>دوس على أيقونة التثبيت <b>⊕</b> أو <b>⌂</b> في شريط العنوان.</li>' +
              '<li>أو من قائمة المتصفح اختار <b>«تثبيت صنايعي»</b>.</li>' +
              '<li>هيفتح في نافذة لوحده زي أي تطبيق.</li>';
    }
    var apkLine = (APK_URL && isAndroid())
      ? '<a class="dl-apk" href="' + APK_URL + '" style="display:block;text-align:center;margin:0 0 14px;padding:13px 16px;border-radius:14px;background:#c9a86a;color:#151517;font-weight:800;text-decoration:none">نزّل ملف APK (أندرويد)</a>'
      : '';
    wrap.innerHTML =
      '<div style="max-width:430px;width:100%;background:#151517;color:#f4f1ea;border:1px solid rgba(201,168,106,.4);border-radius:20px;padding:20px 18px;font-family:inherit;direction:rtl">' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px">' +
          '<h2 style="margin:0;font-size:1.12rem">حمّل صنايعي على جهازك</h2>' +
          '<button type="button" id="dlClose" aria-label="اقفل" style="background:transparent;border:1px solid rgba(244,241,234,.25);color:#f4f1ea;border-radius:10px;width:34px;height:34px;font-size:1rem;cursor:pointer">✕</button>' +
        '</div>' +
        '<p style="margin:0 0 12px;color:#a9a49a;font-size:.88rem">التطبيق بياخد مساحة صغيرة جداً، وبيشتغل من غير نت بعد أول فتح.</p>' +
        apkLine +
        (deferred ? '<button type="button" id="dlInstall" style="display:block;width:100%;margin:0 0 14px;padding:14px 16px;border-radius:14px;border:0;background:#c9a86a;color:#151517;font-weight:800;font-family:inherit;font-size:1rem;cursor:pointer">ثبّت التطبيق دلوقتي</button>' : '') +
        '<ol style="margin:0;padding-inline-start:20px;line-height:1.9;font-size:.92rem">' + steps + '</ol>' +
      '</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', function(e){ if(e.target === wrap){ wrap.parentNode.removeChild(wrap); } });
    document.getElementById('dlClose').addEventListener('click', function(){ wrap.parentNode.removeChild(wrap); });
    var inst = document.getElementById('dlInstall');
    if(inst){
      inst.addEventListener('click', function(){
        wrap.parentNode.removeChild(wrap);
        if(!deferred) return;
        deferred.prompt();
        deferred.userChoice.then(function(choice){
          if(choice && choice.outcome === 'accepted'){ if(btn){ btn.hidden = true; } }
          deferred = null;
        }).catch(function(){});
      });
    }
    return wrap;
  }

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
    if('serviceWorker' in navigator){
      window.addEventListener('load', function(){
        navigator.serviceWorker.register('./sw.js').catch(function(){});
      });
    }
  }
  if(document.readyState === 'loading'){ document.addEventListener('DOMContentLoaded', boot); }
  else { boot(); }
})();
