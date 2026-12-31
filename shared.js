/* صنايعي — الكود المشترك بين الصفحتين.
   index.html (صفحة الزبون) و app.html (تطبيق الفني/الزبون) بيحملوا الملف ده الأول،
   وبعدين كل صفحة بتاعة شغلها. أي دالة موجودة هنا ممنوع تتكتب تاني في أي صفحة:
   النسختين كانوا بيتفرّقوا مع الوقت (زي normPhone) والباج بيظهر في صفحة واحدة بس.
   ================================================================ */
(function(){
'use strict';

var AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];

function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function ar(v){ return String(v).replace(/[0-9]/g, function(d){ return AR_DIGITS[+d]; }); }
function esc(v){
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
function clean(v){ return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function show(el, on){ if(el){ el.hidden = !on; } }
function money(n){ return ar(Math.round(n)) + ' جنيه'; }

/* الرقم: صيغة واحدة محلية (01xxxxxxxxx) مهما كتبه المستخدم */
function normPhone(v){
  var s = String(v == null ? '' : v).replace(/[\u06F0-\u06F9]/g, function(c){ return String('\u06F0\u06F1\u06F2\u06F3\u06F4\u06F5\u06F6\u06F7\u06F8\u06F9'.indexOf(c)); });
  s = s.replace(/[٠-٩]/g, function(c){ return String('٠١٢٣٤٥٦٧٨٩'.indexOf(c)); });
  s = s.replace(/[\s\u00a0()\-]/g, '');
  if(s.charAt(0) === '+'){ s = s.slice(1); }
  if(s.indexOf('00') === 0){ s = s.slice(2); }
  if(s.indexOf('20') === 0 && s.length > 10){ s = '0' + s.slice(2); }
  s = s.replace(/[^0-9]/g, '');
  if(s.length === 10 && s.charAt(0) === '1'){ s = '0' + s; }
  return s.slice(0, 11);
}

function distanceKm(a, b){
  var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180;
  var s1 = Math.sin(dLat / 2), s2 = Math.sin(dLng / 2);
  var h = s1 * s1 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * s2 * s2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/* ---------- الدخول ---------- */
var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
function emailOk(v){ return EMAIL_RE.test(clean(v)); }

var AUTH_TEXT = {
  'auth/invalid-email': 'الإيميل مش مكتوب صح.',
  'auth/missing-password': 'اكتب كلمة السر.',
  'auth/weak-password': 'كلمة السر قصيرة. خليها ٦ حروف أو أكتر.',
  'auth/email-already-in-use': 'الإيميل ده معمول عليه حساب قبل كده. جرّب تدخل بيه.',
  'auth/wrong-password': 'كلمة السر غلط. جرّب تاني.',
  'auth/invalid-credential': 'الإيميل أو كلمة السر مش صح.',
  'auth/invalid-login-credentials': 'الإيميل أو كلمة السر مش صح.',
  'auth/user-not-found': 'مفيش حساب بالإيميل ده. اعمل حساب جديد.',
  'auth/too-many-requests': 'محاولات كتير. استنى دقيقة وجرّب تاني.',
  'auth/network-request-failed': 'النت شكله ضعيف. جرّب تاني.',
  'auth/popup-blocked': 'المتصفح منع النافذة. اسمح بالنوافذ المنبثقة للموقع ده وجرّب تاني، أو ادخل بالإيميل وكلمة السر.',
  'auth/popup-no-answer': 'نافذة جوجل اتقفلت من غير ما تكمّل الدخول. لو انت قفلتها، دوس تاني. ولو المتصفح هو اللي منعها، اسمح بالنوافذ للموقع ده.',
  'auth/popup-closed-by-user': 'قفلت نافذة جوجل قبل ما تخلص. جرّب تاني.',
  'auth/cancelled-popup-request': 'فيه محاولة دخول تانية شغالة. استنى لحظة وجرّب تاني.',
  'auth/web-storage-unsupported': 'المتصفح ده مش مسموح له يحفظ الجلسة. ادخل بالإيميل وكلمة السر — ده بيشتغل على طول.',
  'auth/redirect-cancelled-by-user': 'الدخول اتلغى في النص. جرّب تاني.',
  'auth/argument-error': 'الدخول بجوجل مش مظبوط على المتصفح ده. ادخل بالإيميل وكلمة السر.',
  'auth/operation-not-supported-in-this-environment': 'المتصفح ده مش بيفتح نوافذ. ادخل بالإيميل وكلمة السر.',
  'auth/operation-not-allowed': 'الدخول ده مش متفعّل دلوقتي.',
  'auth/unauthorized-domain': 'الدومين مش متسجل في فايربيز.'
};
function authErrText(code){ return AUTH_TEXT[code] || ('الدخول ما كملش' + (code ? ' (' + code + ')' : '') + '. جرّب تاني.'); }

/* نداء واحد للدخول والتسجيل على الصفحتين */
function signInEmail(fb, email, pass, signup){
  return signup ? fb.auth.createUserWithEmailAndPassword(email, pass)
                : fb.auth.signInWithEmailAndPassword(email, pass);
}
function sendResetEmail(fb, email){ return fb.auth.sendPasswordResetEmail(email); }

/* ---------- التقييم ---------- */
/* الكتابة نفسها في مكان واحد: مستند التقييم + علامة على الطلب + درجة الفني.
   كل صفحة بتجهّز المدخلات بطريقتها وبتعرض النتيجة بطريقتها. */
function writeRating(fb, o){
  var uid = fb.auth.currentUser ? fb.auth.currentUser.uid : '';
  return fb.db.collection('ratings').add({
    stars: o.stars,
    comment: clean(o.comment).slice(0, o.maxComment || 300),
    name: clean(o.name).slice(0, 60),
    phone: '',
    order: o.jobId,
    svc: o.svc || '',
    jobId: o.jobId,
    technicianUid: o.technicianUid || '',
    technicianName: o.technicianName || '',
    customerUid: uid,
    status: 'new',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    if(!o.technicianUid){ return { scored: false }; }
    if(o.requireSettled && o.settled !== true){ return { scored: false, unsettled: true }; }
    var b = fb.db.batch();
    b.update(fb.db.collection('jobs').doc(o.jobId), { ratedBy: uid });
    b.update(fb.db.collection('techs').doc(o.technicianUid), {
      ratingSum: firebase.firestore.FieldValue.increment(o.stars),
      ratingCount: firebase.firestore.FieldValue.increment(1),
      ratedJob: o.jobId
    });
    return b.commit().then(function(){ return { scored: true }; },
      function(e){ return { scored: false, code: (e && e.code) || 'error' }; });
  });
}

/* بحث عن مكان بالاسم: نوميناتيم الأول، ولو فشل أو رجّع فاضي بنجرّب فوتون.
   الاتنين بيرجعوا { lat, lon, label } أو null. الصفحتين بيستخدموه. */
/* نفس البحث بس بيرجّع لحد ٥ اقتراحات — بيستخدمه الاقتراحات اللي بتظهر وإنت بتكتب */
function findPlaces(q, n){
  var query = String(q == null ? '' : q).trim();
  if(query.length < 3){ return Promise.resolve([]); }
  var limit = n || 5;
  var nom = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=' + limit + '&accept-language=ar&q=' + encodeURIComponent(query + '، مصر');
  var pho = 'https://photon.komoot.io/api/?limit=' + limit + '&lang=ar&q=' + encodeURIComponent(query + ' مصر');
  function mapNom(j){
    if(!Array.isArray(j)){ return []; }
    return j.map(function(h){ return { lat:+h.lat, lon:+h.lon, label: h.display_name || h.name || query }; });
  }
  function mapPho(j){
    if(!j || !j.features){ return []; }
    return j.features.map(function(f){
      var pr = f.properties || {};
      return { lat:+f.geometry.coordinates[1], lon:+f.geometry.coordinates[0], label: [pr.name, pr.street, pr.city].filter(Boolean).join('، ') || query };
    });
  }
  var tryPho = function(){ return fetch(pho, { headers: { 'Accept': 'application/json' } }).then(function(r){ return r.json(); }).then(mapPho).catch(function(){ return []; }); };
  return fetch(nom, { headers: { 'Accept': 'application/json' } })
    .then(function(r){ return r.json(); })
    .then(function(j){ var a = mapNom(j); return a.length ? a : tryPho(); })
    .catch(tryPho);
}
function findPlace(q){
  var query = String(q == null ? '' : q).trim();
  if(query.length < 3){ return Promise.resolve(null); }
  return findPlaces(query, 1).then(function(list){ return (list && list[0]) || null; });
}

/* ---------- سعر بداية كل حرفة ----------
   الرقم اللي بيتكتب على كارت الحرفة («من ٢٠٠ جنيه»). المالك بيغيّره من لوحة التحكم
   في مكان واحد (config/app.startPrices)، والقيم اللي تحت هي الافتراضي لو لسه متسجلش
   حاجة. أقل سعر للشغل نفسه (minJobPrice) حاجة تانية ومش بيتغيّر من هنا. */
var TRADE_START = { electrician: 200, plumber: 200, carpenter: 250, painter: 300, appliances: 200, metal: 350 };

function tradeStartPrices(map){
  var src = (map && typeof map === 'object') ? map : {};
  var out = {};
  for(var k in TRADE_START){
    if(!Object.prototype.hasOwnProperty.call(TRADE_START, k)){ continue; }
    var v = Number(src[k]);
    out[k] = (isFinite(v) && v > 0) ? Math.round(v) : TRADE_START[k];
  }
  return out;
}

/* بيكتب سعر كل حرفة على كل عنصر عليه data-trade-from، وبيرجّع الخريطة اللي استخدمها */
function paintTradePrices(map){
  var p = tradeStartPrices(map);
  $$('[data-trade-from]').forEach(function(el){
    var k = el.getAttribute('data-trade-from');
    if(p[k]){ el.textContent = 'من ' + p[k] + ' جنيه'; }
  });
  return p;
}

/* ---------- الطلب العاجل «دلوقتي» ----------
   الزبون اللي عنده ماسورة مقطوعة أو الكهربا قاطعة بيدفع زيادة مقابل إن حد يجيله حالاً.
   الزيادة رقم المالك في إعدادات المنصة (config/app.urgentPremium) — مش رقم مكتوب هنا،
   والرقم اللي تحت افتراضي بس لو المالك لسه ما سجّلش رقم.
   الزيادة دي للفني: بيدفعها الزبون كاش له مع أجره. اللي بيتغير إن العمولة بتتحسب على
   الإجمالي (سعر الشغل + الزيادة)، مش على سعر الشغل لوحده — فمفيش حاجة مخفية على حد. */
var URGENT_PREMIUM = 50;

function urgentPremiumOf(map){
  var v = Number(map && map.urgentPremium);
  if(!isFinite(v) || v < 0){ return URGENT_PREMIUM; }
  return Math.round(v);
}

/* وصف الطلب العاجل: بيمشي جوّه خانة «الخدمة» في الطلب، لأنها الخانة الوحيدة
   اللي الفني بيشوفها قبل ما يقبل. من غيرها الفني مش هيعرف إن الطلب مستعجل. */
function urgentServiceText(base, premium){
  var p = Number(premium);
  if(!isFinite(p) || p < 0){ p = 0; }
  return String(base || '') + ' — عاجل دلوقتي' + (p ? (' (زيادة ' + p + ' جنيه)') : '');
}

/* الزيادة المكتوبة في الطلب — بتتقرا من نص الخدمة نفسه، لأن مستند الطلب
   ممنوع عليه حقول جديدة في القواعد المنشورة. */
function urgentAmountOfJob(d){
  var m = /زيادة\s*([0-9]+)/.exec(String((d && d.service) || ''));
  return m ? (Number(m[1]) || 0) : 0;
}

/* الطلب عاجل ولا لأ — علامة واحدة بتتقرا منها الصفحتين */
function isUrgentJob(d){
  if(!d){ return false; }
  return d.urgent === true
    || String(d.service || '').indexOf('عاجل دلوقتي') >= 0
    || String(d.when || '').indexOf('دلوقتي') === 0;
}

/* ---------- النسخة: الصفحة بتقارن نسختها بنسخة version.json ----------
   جيت هاب بيحط صفحة الموقع في كاش (المتصفح والـCDN) دقايق، فاللي فتح الموقع بعد
   نشر كان بيشوف النسخة القديمة. الصفحة بتحمل رقم نسختها في <meta name="build">،
   ولو الرقم اللي على السيرفر أحدث بتستبدل نفسها بعنوان جديد (?v=) مرة واحدة بس —
   العنوان الجديد بيعدّي الكاش، والمرة الواحدة دي هي اللي بتمنع أي لوب. */
function checkBuild(){
  var meta = document.querySelector('meta[name="build"]');
  var mine = meta ? String(meta.getAttribute('content') || '') : '';
  if(!mine || typeof fetch !== 'function'){ return; }
  var K = 'sny_build_try';
  fetch('./version.json?cb=' + Date.now(), { cache: 'no-store' })
    .then(function(r){ return r.ok ? r.json() : null; })
    .then(function(v){
      var live = v ? String(v.web || v.version || '') : '';
      if(!live){ return; }
      if(live === mine){ try{ sessionStorage.removeItem(K); }catch(e){} return; }
      try{
        if(sessionStorage.getItem(K) === live){ return; }
        sessionStorage.setItem(K, live);
      }catch(e){ return; }
      location.replace(location.pathname + '?v=' + encodeURIComponent(live) + (location.hash || ''));
    })
    .catch(function(){});
}
try{ checkBuild(); }catch(e){}


/* ---------- نوافذ داخل الصفحة بدل نوافذ المتصفح ----------
   confirm/prompt/alert بتاعة المتصفح شكلها مش شكل الموقع، وبتختلف من متصفح
   لمتصفح، وعلى الموبايل بتبان غريبة. وأهم من كده: في أي تشغيل آلي بتتقفل لوحدها
   قبل ما حد يوافق، فالزرار بيبان كأنه مش شغال. النوافذ دي جوه الصفحة بنفس ألوان
   الموقع، وبترجّع Promise بدل ما توقف الكود.
   uiConfirm  → Promise<true|false>
   uiAlert    → Promise<true>
   uiReason   → Promise<string|null>  (سبب مكتوب، ٥ حروف على الأقل) */
function uiModal(opt){
  return new Promise(function(resolve){
    var danger = !!opt.danger;
    var kind = opt.kind || 'confirm';
    var wrap = document.createElement('div');
    wrap.setAttribute('dir', 'rtl');
    wrap.style.cssText = 'position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(36,28,17,.5)';
    var box = document.createElement('div');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.style.cssText = 'max-width:430px;width:100%;max-height:90vh;overflow:auto;background:#fffdf8;color:#241c11;border:1px solid rgba(168,128,47,.45);border-radius:18px;padding:20px;box-shadow:0 18px 50px rgba(36,28,17,.3);font-family:inherit;line-height:1.75';
    var h = document.createElement('h3');
    h.textContent = opt.title || '';
    h.style.cssText = 'margin:0 0 8px;font-size:1.1rem;font-weight:800;color:#241c11';
    var p = document.createElement('p');
    p.textContent = opt.msg || '';
    p.style.cssText = 'margin:0 0 14px;color:#6d6355;font-size:.9rem;line-height:1.8;white-space:pre-line';
    box.appendChild(h); box.appendChild(p);

    var ta = null, errP = null;
    if(kind === 'reason'){
      ta = document.createElement('textarea');
      ta.rows = 3;
      ta.maxLength = 300;
      ta.placeholder = opt.label || 'اكتب السبب';
      ta.style.cssText = 'width:100%;padding:10px;border-radius:12px;border:1px solid rgba(168,128,47,.4);background:#faf6ee;color:#241c11;font-family:inherit;font-size:.95rem;box-sizing:border-box';
      box.appendChild(ta);
      errP = document.createElement('p');
      errP.style.cssText = 'margin:8px 0 0;color:#a33b32;font-size:.82rem;min-height:1em';
      box.appendChild(errP);
    }

    var row = document.createElement('div');
    row.style.cssText = 'display:flex;gap:8px;margin-top:14px';
    var ok = document.createElement('button');
    ok.type = 'button';
    ok.textContent = opt.ok || 'تمام';
    ok.style.cssText = 'flex:1;padding:12px 14px;border-radius:14px;border:1px solid ' + (danger ? '#a33b32' : '#a8802f') +
      ';background:' + (danger ? '#a33b32' : '#a8802f') + ';color:#fffdf8;font-family:inherit;font-size:.95rem;font-weight:800;cursor:pointer';
    var no = null;
    if(kind !== 'alert'){
      no = document.createElement('button');
      no.type = 'button';
      no.textContent = opt.cancel || 'إلغاء';
      no.style.cssText = 'padding:12px 16px;border-radius:14px;border:1px solid rgba(168,128,47,.45);background:transparent;color:#241c11;font-family:inherit;font-size:.95rem;font-weight:700;cursor:pointer';
      row.appendChild(ok); row.appendChild(no);
    } else {
      row.appendChild(ok);
    }
    box.appendChild(row);
    wrap.appendChild(box);
    document.body.appendChild(wrap);

    var done = false;
    function close(v){
      if(done){ return; }
      done = true;
      try{ document.removeEventListener('keydown', onKey); }catch(e){}
      if(wrap.parentNode){ wrap.parentNode.removeChild(wrap); }
      resolve(v);
    }
    function onKey(e){ if(e.key === 'Escape'){ close(kind === 'confirm' ? false : (kind === 'reason' ? null : true)); } }
    document.addEventListener('keydown', onKey);
    ok.addEventListener('click', function(){
      if(kind === 'reason'){
        var v = String(ta.value || '').trim();
        if(v.length < 5){ errP.textContent = 'اكتب سبب واضح (٥ حروف على الأقل).'; ta.focus(); return; }
        close(v);
        return;
      }
      close(true);
    });
    if(no){ no.addEventListener('click', function(){ close(kind === 'confirm' ? false : null); }); }
    wrap.addEventListener('click', function(e){
      if(e.target === wrap){ close(kind === 'confirm' ? false : (kind === 'reason' ? null : true)); }
    });
    setTimeout(function(){ try{ (ta || ok).focus(); }catch(e){} }, 60);
  });
}
function uiConfirm(title, msg, okLabel, opts){
  return uiModal({ title: title, msg: msg, ok: okLabel || 'أيوه', cancel: (opts && opts.cancel) || 'إلغاء', danger: !!(opts && opts.danger), kind: 'confirm' });
}
function uiAlert(msg, title){
  return uiModal({ title: title || 'تنبيه', msg: msg, ok: 'تمام', kind: 'alert' });
}
function uiReason(title, msg, label, okLabel){
  return uiModal({ title: title, msg: msg, ok: okLabel || 'أكد', cancel: 'رجوع', kind: 'reason', label: label });
}

/* بوابة المالك — رقم سري من ٦ أرقام، محفوظ مشفّر في config/owner.
   النسخة دي هي الوحيدة اللي بتستخدمها الصفحتين: اللوحة واحدة، والبوابة واحدة،
   سواء دخلت من الموقع أو من التطبيق. الفتح بيفضل للتاب الحالي ١٢ ساعة بس. */
var OWNER_SESSION_KEY = 'sny_owner_ok';
var OWNER_SESSION_MS = 12 * 60 * 60 * 1000;
function ownerGateUnlocked(){
  try{
    var at = Number(sessionStorage.getItem(OWNER_SESSION_KEY) || 0);
    return !!at && (Date.now() - at) < OWNER_SESSION_MS;
  }catch(e){ return false; }
}
function ownerGateMark(){ try{ sessionStorage.setItem(OWNER_SESSION_KEY, String(Date.now())); }catch(e){} }
function ownerGateClear(){ try{ sessionStorage.removeItem(OWNER_SESSION_KEY); }catch(e){} }
function ownerHex(buf){ return Array.prototype.map.call(new Uint8Array(buf), function(b){ return ('0' + b.toString(16)).slice(-2); }).join(''); }
function ownerSalt(){ var a = new Uint8Array(16); crypto.getRandomValues(a); return ownerHex(a.buffer); }
function ownerHash(salt, code){
  var data = new TextEncoder().encode(String(salt || '') + ':' + String(code || ''));
  return crypto.subtle.digest('SHA-256', data).then(ownerHex);
}
function ownerDigits(v){ return String(v == null ? '' : v).replace(/[^0-9]/g, ''); }

/* بنصدّرهم كمتغيرات عامة عشان كل كود الصفحات القديم يلاقيهم زي ما هو */
window.$ = $; window.$$ = $$; window.ar = ar; window.esc = esc; window.clean = clean;
window.show = show; window.money = money; window.normPhone = normPhone; window.distanceKm = distanceKm;
window.checkBuild = checkBuild;
window.uiConfirm = uiConfirm; window.uiAlert = uiAlert; window.uiReason = uiReason;
window.ownerGate = { unlocked: ownerGateUnlocked, mark: ownerGateMark, clear: ownerGateClear, hash: ownerHash, salt: ownerSalt, digits: ownerDigits };
window.TRADE_START = TRADE_START; window.tradeStartPrices = tradeStartPrices; window.paintTradePrices = paintTradePrices;
window.URGENT_PREMIUM = URGENT_PREMIUM; window.urgentPremiumOf = urgentPremiumOf;
window.urgentServiceText = urgentServiceText; window.isUrgentJob = isUrgentJob;
window.urgentAmountOfJob = urgentAmountOfJob;
window.SY = { emailOk: emailOk, authErrText: authErrText, signInEmail: signInEmail, sendResetEmail: sendResetEmail, writeRating: writeRating, findPlace: findPlace, findPlaces: findPlaces, ar: ar, esc: esc, clean: clean };
})();
