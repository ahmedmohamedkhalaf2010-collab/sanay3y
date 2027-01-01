/* صنايعي — منطق صفحة الحساب.
   ملف واحد، من غير build step. بيستخدم Firebase compat + Leaflet من CDN.
   ================================================================ */
(function(){
'use strict';

/* ======================= ١) الإعدادات ======================= */
var CONFIG = {
  FIREBASE: {
    apiKey: 'AIzaSyCOAd-kR9gMA1owoHQJIJUiHnyLV8VLmew',
    authDomain: 'sanay3y-fe4de.firebaseapp.com',
    projectId: 'sanay3y-fe4de',
    storageBucket: 'sanay3y-fe4de.firebasestorage.app',
    messagingSenderId: '521868637431',
    appId: '1:521868637431:web:30606aa643631b14a9cff2'
  },
  ADMIN_EMAIL: 'ahmedmohamedkhalaf2010@gmail.com',
  PHONE_LOCAL: '01026765998',
  DEFAULT_RADIUS: 20,
  MIN_RADIUS: 5,
  MAX_RADIUS: 40,
  /* هامش بنزوّد بيه المناطق اللي الفني بيتغطيها عشان الطلبات اللي على الحدود */
  ZONE_PAD_KM: 10,
  /* الطلب بيتسجل في المناطق القريبة منه بالمسافة دي */
  JOB_ZONE_PAD_KM: 8,
  MAX_ZONES_PER_TECH: 8,
  MAX_ZONES_PER_JOB: 3
};

/* مناطق التغطية — نفس لستة الصفحة الرئيسية */
var ZONES = [
  { name: 'التجمع الخامس',        lat: 30.0086, lng: 31.4913 },
  { name: 'التجمع الأول',         lat: 30.0550, lng: 31.4300 },
  { name: 'التجمع الثالث',        lat: 29.9950, lng: 31.4300 },
  { name: 'القاهرة الجديدة',      lat: 30.0200, lng: 31.4700 },
  { name: 'مدينتي',               lat: 30.0880, lng: 31.6360 },
  { name: 'الرحاب',               lat: 30.0600, lng: 31.4900 },
  { name: 'الشروق',               lat: 30.1400, lng: 31.6200 },
  { name: 'بدر',                  lat: 30.1300, lng: 31.7100 },
  { name: 'مدينة نصر',            lat: 30.0580, lng: 31.3300 },
  { name: 'مصر الجديدة',          lat: 30.0900, lng: 31.3400 },
  { name: 'المعادي',              lat: 29.9600, lng: 31.2500 },
  { name: 'حلوان',                lat: 29.8500, lng: 31.3300 },
  { name: 'المقطم',               lat: 30.0100, lng: 31.3000 },
  { name: 'وسط البلد',            lat: 30.0450, lng: 31.2400 },
  { name: 'الزمالك',              lat: 30.0600, lng: 31.2200 },
  { name: 'المهندسين',            lat: 30.0600, lng: 31.2000 },
  { name: 'الدقي',                lat: 30.0400, lng: 31.2100 },
  { name: 'الهرم',                lat: 29.9900, lng: 31.1700 },
  { name: 'فيصل',                 lat: 30.0100, lng: 31.1800 },
  { name: 'الجيزة',               lat: 30.0131, lng: 31.2089 },
  { name: '٦ أكتوبر',             lat: 29.9300, lng: 30.9200 },
  { name: 'الشيخ زايد',           lat: 30.0100, lng: 30.9700 },
  { name: 'حدائق أكتوبر',         lat: 29.9500, lng: 30.9000 },
  { name: 'بيت الوطن',            lat: 30.0300, lng: 31.5600 }
];

/* التخصصات — دي اللي الفني بيختار منها. الفني بيقدر يختار لحد ٣، وواحد على الأقل */
var MAX_TRADES = 3;
var TRADES = [
  { id: 'electrician', label: 'كهربائي' },
  { id: 'carpenter',   label: 'نجار' },
  { id: 'plumber',     label: 'سباك' },
  { id: 'painter',     label: 'نقاش' },
  { id: 'appliances',  label: 'فني جميع الأجهزة الكهربائية بالمنزل' },
  { id: 'metal',       label: 'الألوميتال' }
];
var APPLIANCES = [
  { id: 'ac',         label: 'تكييف' },
  { id: 'fridge',     label: 'تلاجة' },
  { id: 'washer',     label: 'غسالة' },
  { id: 'screen',     label: 'شاشة' },
  { id: 'heater',     label: 'سخان' },
  { id: 'oven',       label: 'فرن' },
  { id: 'microwave',  label: 'ميكروويف' },
  { id: 'freezer',    label: 'ديب فريزر' },
  { id: 'dishwasher', label: 'غسالة أطباق' }
];
var APPLIANCE_LABEL = {};
APPLIANCES.forEach(function(a){ APPLIANCE_LABEL[a.id] = a.label; });
var TRADE_LABEL = {};
TRADES.forEach(function(t){ TRADE_LABEL[t.id] = t.label; });
/* الخدمة اللي الزبون بيختارها في الحجز ← التخصص اللي بيتوزّع عليه */
var SERVICE_TRADE = {
  'تكييف': 'ac',
  'غسالة أوتوماتيك': 'washer',
  'ثلاجة': 'fridge',
  'سخان': 'heater',
  'جهاز تاني': 'general'
};
/* السلسلة اللي الزبون والفني بيشوفوها، بنفس الكلام في كل شاشة:
   طلب جديد ← مقبول ← سعر مبدئي اتبعت ← الزبون وافق ← الفني كشف
   ← نازل أجيب قطع الغيار ← شغال ← السعر النهائي ← اتقفل */
var STATUS_LABEL = {
  open:'طلب جديد', accepted:'مقبول',
  pending:'مستني رد الفني',
  inspected:'الفني كشف وحدد المشكلة', final:'السعر النهائي اتبعت',
  agreed:'الزبون وافق', parts:'نازل أجيب قطع الغيار',
  working:'شغال', done:'اتقفل',
  cancelled:'ملغي',
  /* حالات قديمة — طلبات اتفتحت قبل السلسلة دي، بتفضل تتعرض بكلامها */
  quoted:'مستني موافقتك على السعر', approved:'السعر متفق عليه', in_progress:'الشغل شغال'
};
/* نفس الحالات من ناحية الفني: اللي عليه هو دلوقتي */
var TECH_STATUS_LABEL = {
  pending:'طلب جديد — ردك مطلوب',
  accepted:'روح اكشف وحدد المشكلة',
  inspected:'مستني تبعت السعر النهائي',
  final:'مستني الزبون يوافق على السعر النهائي',
  agreed:'الزبون وافق — نازل تجيب قطع الغيار؟',
  parts:'نازل أجيب قطع الغيار',
  working:'شغال',
  done:'اتقفل',
  quoted:'مستني موافقة الزبون', approved:'الزبون وافق — ابدأ', in_progress:'الشغل شغال'
};
/* عمولة المنصة: نسبة من سعر الشغل بحد أدنى، وأول كام شغلانة مجاناً */
function cfgNum(k, d){ return (S.cfg && typeof S.cfg[k] === 'number') ? S.cfg[k] : d; }
function vodaNumber(){ return (S.cfg && typeof S.cfg.vodafoneCash === 'string') ? S.cfg.vodafoneCash : ''; }
function commissionFor(amount, freeLeft){
  if(freeLeft > 0) return 0;
  var pct = cfgNum('commissionRate', 10), min = cfgNum('minCommission', 10);
  return Math.max(min, Math.round(amount * pct / 100));
}
/* المواعيد: ٣ فترات في اليوم، وكل يوم أسبوع ليه مفتاح زي sun_pm */
var PERIODS = [ { id:'am', label:'الصبح' }, { id:'pm', label:'بعد العصر' }, { id:'eve', label:'بالليل' } ];
var DAYS = [
  { id:'sat', label:'السبت' }, { id:'sun', label:'الأحد' }, { id:'mon', label:'الاتنين' },
  { id:'tue', label:'الثلاث' }, { id:'wed', label:'الأربع' }, { id:'thu', label:'الخميس' },
  { id:'fri', label:'الجمعة' }
];
var DAY_INDEX = { sun:0, mon:1, tue:2, wed:3, thu:4, fri:5, sat:6 };
function periodLabel(p){ for(var i=0;i<PERIODS.length;i++){ if(PERIODS[i].id===p) return PERIODS[i].label; } return p; }
function availKeyFor(dateISO, period){
  var d = new Date((dateISO || '2000-01-01') + 'T12:00:00');
  var names = ['sun','mon','tue','wed','thu','fri','sat'];
  return names[d.getDay()] + '_' + (period || 'am');
}
function techStatus(){ return (S.profile && S.profile.status) || 'active'; }
/* مفتاح الرقم: من غير أي علامات، عشان حساب واحد لكل رقم */
function phoneKeyOf(phone){
  var d = normPhone(phone);
  if(!d) return '';
  return d.replace(/^0+/, '');
}
/* بنسجل الرقم في phones قبل ما نربطه بالحساب — لو الرقم مستعمل بحساب تاني بنرفض */
/* كولداون الحذف: الرقم اللي حسابه اتقفل مش بيعمل حساب جديد قبل ما المدة تخلص.
   المدة بتتكتب على مستند الرقم وقت الحذف: ٧ أيام للزبون و١٤ يوم للفني. */
/* شريط رسالة ثابت فوق الشاشة: أي رفض مهم لازم يتقري مهما كان التاب المفتوح،
   لأن أي إعادة رسم بترجع لتاب تاني والرسالة كانت بتضيع. */
function showAppBanner(msg){
  var old = document.getElementById('appBanner'); if(old){ old.remove(); }
  var d = document.createElement('div');
  d.id = 'appBanner';
  d.style.cssText = 'position:fixed;top:10px;inset-inline:10px;z-index:99999;background:#fbeae7;border:1px solid #a33;color:#8f2f26;padding:12px 14px;border-radius:14px;font-size:.9rem;line-height:1.9;box-shadow:0 10px 30px rgba(0,0,0,.5);cursor:pointer';
  d.textContent = msg;
  d.title = 'دوس عشان تقفل الرسالة';
  d.addEventListener('click', function(){ d.remove(); });
  document.body.appendChild(d);
}

function cooldownLeft(data){
  var d = data || {};
  var u = d.deletedUntil;
  var t = u && u.seconds ? u.seconds * 1000 : (typeof u === 'number' ? u : 0);
  return t > Date.now() ? t : 0;
}
function cooldownMsg(until){
  var d = new Date(until);
  var days = Math.max(1, Math.ceil((until - Date.now()) / 86400000));
  return 'الرقم ده حسابه اتقفل. تقدر تعمل حساب تاني بعد ' + ar(days) + ' يوم (' +
    AR_DAY[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + AR_MONTH[d.getMonth()] + ' ' + ar(d.getFullYear()) + ').';
}
var AR_DAY = ['الأحد','الاتنين','الثلاث','الأربع','الخميس','الجمعة','السبت'];
var AR_MONTH = AR_MONTH || ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

function claimPhone(phone){
  var key = phoneKeyOf(phone);
  if(!key) return Promise.reject(new Error('nophone'));
  var ref = fb.db.collection('phones').doc(key);
  return ref.get().then(function(snap){
    if(snap.exists){
      var until = cooldownLeft(snap.data());
      if(until){ var e = new Error('cooldown'); e.until = until; throw e; }
      if(snap.data().uid === S.user.uid){ return ref; }
      throw new Error('phone_taken');
    }
    return ref.set({
      key: key,
      uid: S.user.uid,
      freeUsed: 0,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function(){ return ref; });
  });
}
function isTechActive(){ return techStatus() === 'active' || (techStatus() === 'pending' && S.instant); }

/* ======================= ٢) أدوات صغيرة ======================= */
function normDigits(v){ return String(v || '').replace(/[٠-٩]/g, function(d){ return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[^\d+]/g, ''); }
function km(v){ return ar((Math.round(v * 10) / 10).toFixed(1).replace('.', '٫')); }
function toast(msg){
  var t = $('#toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(function(){ t.classList.remove('show'); }, 3200);
}
function errBox(el, msg){
  if(!el) return;
  if(msg){ el.textContent = msg; el.hidden = false; } else { el.textContent = ''; el.hidden = true; }
}
function busy(btn, on, label){
  if(!btn) return;
  if(on){
    if(!btn.getAttribute('data-l')){ btn.setAttribute('data-l', btn.textContent); }
    btn.disabled = true;
    if(label) btn.textContent = label;
  } else {
    btn.disabled = false;
    var old = btn.getAttribute('data-l');
    if(old){ btn.textContent = old; }
  }
}

/* المسافة بالكيلومتر بين نقطتين */
function nearestZone(p){
  var best = null, bd = Infinity;
  for(var i = 0; i < ZONES.length; i++){
    var d = distanceKm(p, ZONES[i]);
    if(d < bd){ bd = d; best = ZONES[i]; }
  }
  return { zone: best, d: bd };
}
/* المناطق القريبة من نقطة، الأقرب الأول */
function zonesNear(p, padKm, max){
  return ZONES
    .map(function(z){ return { name: z.name, d: distanceKm(p, z) }; })
    .filter(function(z){ return z.d <= padKm; })
    .sort(function(a, b){ return a.d - b.d; })
    .slice(0, max || 99)
    .map(function(z){ return z.name; });
}
/* المفتاح اللي بيقابل بين الطلب والفني: تخصص + منطقة */
function poolKeysFor(trades, zones){
  var out = [];
  (trades || []).forEach(function(t){
    (zones || []).forEach(function(z){ out.push(t + '|' + z); });
  });
  return out;
}


/* ======================= التنبيهات (ntfy) =======================
   مفيش سيرفر على الخطة المجانية، فمفيش إشعارات من المتصفح نفسه.
   الطريق: كل مستخدم ليه «موضوع» عشوائي على ntfy.sh (مجاني، من غير حساب)،
   والطرف التاني بيكتب فيه رسالة قصيرة وقت الحدث. الإشعار بيوصل على الموبايل
   من تطبيق ntfy حتى لو التطبيق بتاعنا مقفول. الرسالة مفيهاش أي بيانات خاصة. */
function ntTopic(uid){
  var k = 'sanay3yTopic_' + (uid || '');
  var t = '';
  try{ t = localStorage.getItem(k) || ''; }catch(e){}
  if(!t){
    t = 'sanay3y-' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
    try{ localStorage.setItem(k, t); }catch(e){}
  }
  return t;
}
var NTFY_BASE = 'https://ntfy.mzte.de';   /* سيرفر ntfy عام مجاني — من غير حساب ولا كارت */
function ntSend(topic, title, body, tag){
  if(!topic) return Promise.resolve(false);
  var payload = { topic: topic, title: title, message: body, priority: 4, tags: tag ? [tag] : [] };
  var plain = function(base){
    try{
      return fetch(base + '/' + encodeURIComponent(topic), {
        method: 'POST', mode: 'no-cors',
        headers: { 'Content-Type': 'text/plain' }, body: body
      }).then(function(){ return true; }).catch(function(){ return false; });
    }catch(e){ return Promise.resolve(false); }
  };
  var json = function(base){
    try{
      return fetch(base + '/', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
      }).then(function(r){ return r.ok ? true : plain(base); }).catch(function(){ return plain(base); });
    }catch(e){ return plain(base); }
  };
  return json(NTFY_BASE).then(function(ok){ return ok ? true : json('https://ntfy.sh'); });
}
/* نبض للزبون على موضوعه: بنقرا الطلب عشان نعرف customerTopic */
function ntJobPing(id, title, body, tag){
  if(!fb.db) return;
  fb.db.collection('jobs').doc(id).get().then(function(d){
    var v = d.data() || {};
    if(v.customerTopic){ ntSend(v.customerTopic, title, body, tag); }
  }).catch(function(){});
}
function ntWire(linkId, openId, copyId, stateId, topic){
  var link = document.getElementById(linkId);
  var url = NTFY_BASE + '/' + topic;
  if(link){ link.textContent = url; }
  var open = document.getElementById(openId);
  if(open && !open.getAttribute('data-wired')){
    open.setAttribute('data-wired', '1');
    open.addEventListener('click', function(){ location.href = 'ntfy://' + NTFY_BASE.replace('https://','') + '/' + topic; });
  }
  var cp = document.getElementById(copyId);
  if(cp && !cp.getAttribute('data-wired')){
    cp.setAttribute('data-wired', '1');
    cp.addEventListener('click', function(){
      try{ navigator.clipboard.writeText(url); toast('اتنسخ — افتحه في تطبيق التنبيهات'); }
      catch(e){ toast('انسخه بإيدك من فوق'); }
    });
  }
  var st = document.getElementById(stateId);
  if(st){ st.textContent = 'الموضوع: ' + topic; }
}
function ntInitTech(profile){
  var uid = (S.user && S.user.uid) || '';
  if(!uid) return;
  var topic = ntTopic(uid);
  ntWire('notifyTechLink', 'notifyTechOpen', 'notifyTechCopy', 'notifyTechState', topic);
  if(profile && profile.notifyTopic !== topic && fb.db){
    fb.db.collection('techs').doc(uid).update({ notifyTopic: topic }).catch(function(){});
  }
}
function ntInitCust(){
  var uid = (S.user && S.user.uid) || '';
  if(!uid) return;
  ntWire('notifyCustLink', 'notifyCustOpen', 'notifyCustCopy', 'notifyCustState', ntTopic(uid));
}

/* ======================= ٣) فايربيز ======================= */
var FB_BASE = 'https://www.gstatic.com/firebasejs/10.12.2/';
var fb = { ready:false, db:null, auth:null };
var fbPromise = null;
function loadScript(src){
  return new Promise(function(resolve, reject){
    var s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve;
    s.onerror = function(){ reject(new Error('load ' + src)); };
    document.head.appendChild(s);
  });
}
function ensureFirebase(){
  if(fbPromise) return fbPromise;
  fbPromise = loadScript(FB_BASE + 'firebase-app-compat.js')
    .then(function(){
      return Promise.all([
        loadScript(FB_BASE + 'firebase-auth-compat.js'),
        loadScript(FB_BASE + 'firebase-firestore-compat.js')
      ]);
    })
    .then(function(){
      if(!window.firebase) throw new Error('no firebase');
      if(!firebase.apps || !firebase.apps.length){ firebase.initializeApp(CONFIG.FIREBASE); }
      fb.db = firebase.firestore();
      fb.auth = firebase.auth();
      fb.ready = true;
      try{ fb.auth.getRedirectResult().catch(function(){}); }catch(e){}
      return fb;
    })
    .catch(function(e){ fbPromise = null; throw e; });
  return fbPromise;
}
var leafletPromise = null;
function ensureLeaflet(){
  if(window.L) return Promise.resolve(window.L);
  if(leafletPromise) return leafletPromise;
  var l = document.createElement('link');
  l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  document.head.appendChild(l);
  leafletPromise = loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js')
    .then(function(){ if(!window.L) throw new Error('no leaflet'); return window.L; })
    .catch(function(e){ leafletPromise = null; throw e; });
  return leafletPromise;
}

/* ======================= ٤) الحالة ======================= */
var S = {
  user: null,
  profile: null,     /* users/{uid} */
  tech: null,        /* techs/{uid} — نفس المستند اللي الزبون بيقرا منه */
  contact: null,     /* users/{uid}/private/contact */
  tab: { technician:'feed', customer:'jobs' },
  maps: {},
  live: {},          /* مستمعو التحديث الحيّ لكل لستة */
  dismissed: []      /* الطلبات اللي الفني تجاهلها (محلية على الجهاز) */
};
var DISMISS_KEY = 'sanay3y_dismissed';
try{ S.dismissed = JSON.parse(localStorage.getItem(DISMISS_KEY) || '[]') || []; }catch(e){ S.dismissed = []; }
function dismissJob(id){
  if(S.dismissed.indexOf(id) < 0){ S.dismissed.push(id); }
  try{ localStorage.setItem(DISMISS_KEY, JSON.stringify(S.dismissed.slice(-300))); }catch(e){}
}

/* اللي جاي من زرار «سجّل كفني» في الصفحة الرئيسية: بنفتح شاشة الصفة على «صنايعي» */
var JOIN_TECH = /[?&]join=tech/.test(location.search);
/* باب الزبون من الصفحة الرئيسية: نفس فكرة «سجّل كفني» بس على صفة زبون */
var JOIN_CUST = /[?&]join=customer/.test(location.search);
var JOIN_ROLE = JOIN_TECH ? 'technician' : (JOIN_CUST ? 'customer' : '');
function preselectJoinRole(){
  if(!JOIN_TECH) return;
  var box = document.getElementById('vRole');
  if(!box || box.hidden) return;
  var radio = box.querySelector('input[name=role][value=technician]');
  if(radio && !radio.checked){ radio.checked = true; }
  var hint = document.getElementById('roleJoinHint');
  if(hint){ hint.hidden = false; }
  var btn = document.getElementById('btnRoleNext');
  if(btn){ btn.textContent = 'كمّل كفني'; }
}

/* اللي جاي من «سجّل كفني» وهو مش داخل: بنفتح شاشة إنشاء الحساب على طول،
   وبنكتب فوقها إن ده حساب شغل كفني وإيه اللي جاي بعد كده. */
function applyJoinTechFraming(){
  if(!JOIN_TECH || S.user) return;
  setAuthMode(true);
  var t = document.getElementById('authTitle');
  if(t){ t.textContent = 'سجّل كفني في صنايعي'; }
  var sub = document.getElementById('authSub');
  if(sub){ sub.textContent = 'حساب الشغل: اسمك، حرفتك، ومنطقتك. بعد التسجيل بنراجع بياناتك ونفعّلك، وبعدها توصلك الطلبات.'; }
  var note = document.getElementById('authJoinNote');
  if(note){ note.hidden = false; }
  /* الخطوات مكتوبة فوق في الملاحظة، فمش بنكرّرها تحت */
  var next = document.getElementById('authNextStep');
  if(next){ next.hidden = true; }
  showJoinOther('محتاج فني ومش عايز تسجّل كفني؟ سجّل كزبون من هنا', 'app.html?join=customer');
}

/* اللي جاي من باب الزبون: شاشة إنشاء حساب مكتوب عليها إنه حساب زبون */
function applyJoinCustFraming(){
  if(!JOIN_CUST || S.user) return;
  setAuthMode(true);
  var t = document.getElementById('authTitle');
  if(t){ t.textContent = 'اعمل حسابك كزبون'; }
  var sub = document.getElementById('authSub');
  if(sub){ sub.textContent = 'حسابك كزبون: بتحجز صيانة، بتتابع الطلب، وبتختار الفني والميعاد بنفسك. مفيش أي رسوم على الحجز.'; }
  var note = document.getElementById('authJoinNote');
  if(note){ note.hidden = true; }
  var next = document.getElementById('authNextStep');
  if(next){ next.hidden = true; }
  showJoinOther('انت فني وعايز تسجّل كفني؟ سجّل من هنا', 'app.html?join=tech');
}
/* سطر «انت من الناحية التانية؟» — طريق رجوع واضح لو دخل الباب الغلط */
function showJoinOther(label, href){
  var line = document.getElementById('joinOtherLine');
  var link = document.getElementById('joinOtherLink');
  if(!line || !link){ return; }
  link.textContent = label;
  link.setAttribute('href', href);
  line.hidden = false;
}


/* ============ ٤ب) بابين الصفة في أول التطبيق ============ */
var DOOR_KEY = 'sy_door';
function doorChoice(){ try{ return sessionStorage.getItem(DOOR_KEY) || ''; }catch(e){ return ''; } }
function setDoorChoice(v){ try{ if(v){ sessionStorage.setItem(DOOR_KEY, v); } else { sessionStorage.removeItem(DOOR_KEY); } }catch(e){} }

/* مش داخل؟ أول حاجة يشوفها هي البابين، مش نموذج التسجيل.
   اللي دخل من باب بيشوف نموذج التسجيل مكتوب عليه صفته، واللي عايز يدخل بحسابه
   بيشوف نموذج الدخول العادي. */
function renderAppDoors(){
  var wrap = document.getElementById('appDoors');
  var card = document.querySelector('#vAuth .card');
  if(!wrap || !card){ return; }
  if(S.user){ wrap.hidden = true; card.style.display = ''; return; }
  /* اللي جاي من لينك «سجّل كفني» (join=tech) أو باب الزبون بيكسب أي اختيار قديم متسجل.
     JOIN_ROLE قيمته 'technician'/'customer'، وdoorChoice بترجّع 'tech'/'customer' — لازم نوحّدهم. */
  var chosen = JOIN_ROLE ? (JOIN_ROLE === 'technician' ? 'tech' : 'customer') : doorChoice();
  var showDoors = !chosen;
  wrap.hidden = !showDoors;
  card.style.display = showDoors ? 'none' : '';
  if(chosen && chosen !== 'signin'){
    JOIN_TECH = (chosen === 'tech');
    JOIN_CUST = (chosen === 'customer');
    JOIN_ROLE = JOIN_TECH ? 'technician' : 'customer';
    if(JOIN_TECH){ applyJoinTechFraming(); } else { applyJoinCustFraming(); }
  }
}

function pickDoor(role){
  setDoorChoice(role);
  JOIN_TECH = (role === 'tech');
  JOIN_CUST = (role === 'customer');
  JOIN_ROLE = JOIN_TECH ? 'technician' : 'customer';
  renderAppDoors();
  var em = document.getElementById('authEmail');
  if(em){ try{ em.focus(); }catch(e){} }
}

function pickSignIn(){
  setDoorChoice('signin');
  JOIN_TECH = false; JOIN_CUST = false; JOIN_ROLE = '';
  var line = document.getElementById('joinOtherLine'); if(line){ line.hidden = true; }
  var note = document.getElementById('authJoinNote'); if(note){ note.hidden = true; }
  setAuthMode(false);
  renderAppDoors();
  var em = document.getElementById('authEmail');
  if(em){ try{ em.focus(); }catch(e){} }
}

function bindDoors(){
  var wrap = document.getElementById('appDoors');
  if(!wrap){ return; }
  var btns = wrap.querySelectorAll('button[data-door]');
  for(var i=0;i<btns.length;i++){
    (function(b){ b.addEventListener('click', function(){ pickDoor(b.getAttribute('data-door')); }); })(btns[i]);
  }
  var si = document.getElementById('doorSignIn');
  if(si){ si.addEventListener('click', pickSignIn); }
}

/* ======================= ٥) الدخول ======================= */
function authModeIsSignup(){ return $('#btnEmailAuth') && $('#btnEmailAuth').getAttribute('data-mode') === 'signup'; }

function setAuthMode(signup){
  var b = $('#btnEmailAuth');
  b.setAttribute('data-mode', signup ? 'signup' : 'signin');
  b.textContent = signup ? 'اعمل الحساب' : 'دخول';
  $('#authTitle').textContent = signup ? 'اعمل حساب جديد' : 'ادخل على حسابك';
  /* اللي جاي من «سجّل كفني» بيفضل شايف إنه في مسار الفني، حتى لو بدّل للدخول */
  if(JOIN_TECH){ $('#authTitle').textContent = signup ? 'سجّل كفني في صنايعي' : 'ادخل على حسابك'; }
  if(JOIN_CUST){ $('#authTitle').textContent = signup ? 'اعمل حسابك كزبون' : 'ادخل على حسابك'; }
  $('#authSwitchHint').textContent = signup ? 'عندك حساب بالفعل؟' : 'معندكش حساب؟';
  $('#authToggle').textContent = signup ? 'ادخل بحسابك' : 'اعمل حساب جديد';
  $('#authPass').setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
  var next = document.getElementById('authNextStep');
  if(next){ next.hidden = !signup; }
  errBox($('#authErr'), '');
}

function signInGoogle(){
  var btn = $('#btnGoogle');
  busy(btn, true, 'بنفتح جوجل…');
  errBox($('#authErr'), '');
  ensureFirebase().then(function(){
    var provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt:'select_account' });
    /* النافذة المنبثقة هي الأساس: الحالة بتفضل في نفس الصفحة ومابتتأثرش بتقسيم التخزين */
    var pop = fb.auth.signInWithPopup(provider).catch(function(e){
      var code = (e && e.code) || '';
      /* التحويل بس في البيئات اللي مش بتقدر تفتح نافذة أصلاً (متصفح جوه تطبيق) */
      if(code === 'auth/operation-not-supported-in-this-environment'){ return fb.auth.signInWithRedirect(provider); }
      throw e;
    });
    /* لو النافذة اتقفلت ومارجعتش حاجة، بنقول للزبون يعمل إيه — من غير تحويل */
    var hung = new Promise(function(res){ setTimeout(function(){ res('hung'); }, 20000); });
    return Promise.race([pop, hung]).then(function(v){
      if(v === 'hung'){ throw { code:'auth/popup-no-answer' }; }
      return v;
    });
  }).then(function(){
    busy(btn, false);
  }).catch(function(e){
    busy(btn, false);
    errBox($('#authErr'), SY.authErrText((e && e.code) || ''));
  });
}

/* لو المستخدم قفل نافذة جوجل من غير ما يكمّل، الوعد ممكن ميرجعش خالص —
   والزرار يفضل عالق على «بنفتح جوجل…». أول ما الصفحة ترجع للتركيز، بنرجّعه. */
(function watchGoogleReturn(){
  var t = null;
  window.addEventListener('focus', function(){
    clearTimeout(t);
    t = setTimeout(function(){
      var btn = document.getElementById('btnGoogle');
      if(!btn || !btn.disabled){ return; }
      if(fb.auth && fb.auth.currentUser){ return; }
      busy(btn, false);
      var e = document.getElementById('authErr');
      if(e && !(e.textContent || '').trim()){ errBox(e, 'مكملتش الدخول بجوجل — جرّب تاني، أو ادخل بالإيميل.'); }
    }, 1200);
  });
})();

function submitEmailAuth(e){
  if(e) e.preventDefault();
  var email = clean($('#authEmail').value);
  var pass = $('#authPass').value;
  var btn = $('#btnEmailAuth');
  /* فاضي ≠ غلط: الأول تعليمات، والتاني رسالة خطأ */
  if(!email){ errBox($('#authErr'), 'اكتب إيميلك الأول عشان نكمّل.'); $('#authEmail').focus(); return; }
  if(!SY.emailOk(email)){ errBox($('#authErr'), 'الإيميل مش مكتوب صح — اكتبه زي example@gmail.com.'); $('#authEmail').focus(); return; }
  if(!pass){ errBox($('#authErr'), 'اكتب كلمة السر (٦ حروف على الأقل).'); $('#authPass').focus(); return; }
  if(pass.length < 6){ errBox($('#authErr'), 'كلمة السر قصيرة — ٦ حروف على الأقل.'); $('#authPass').focus(); return; }
  var signup = authModeIsSignup();
  busy(btn, true, signup ? 'بنعمل الحساب…' : 'بندخل…');
  errBox($('#authErr'), '');
  ensureFirebase().then(function(){
    return SY.signInEmail(fb, email, pass, signup);
  }).then(function(){
    busy(btn, false);
  }).catch(function(e){
    busy(btn, false);
    errBox($('#authErr'), SY.authErrText((e && e.code) || ''));
  });
}

function forgotPassword(){
  var email = clean($('#authEmail').value);
  if(!email){ errBox($('#authErr'), 'اكتب إيميلك الأول عشان نبعت اللينك.'); $('#authEmail').focus(); return; }
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ errBox($('#authErr'), 'الإيميل مش مكتوب صح — اكتبه زي example@gmail.com.'); $('#authEmail').focus(); return; }
  ensureFirebase().then(function(){ return SY.sendResetEmail(fb, email); })
    .then(function(){ errBox($('#authErr'), ''); toast('بعتنا لينك تغيير كلمة السر على ' + email); })
    .catch(function(e){ errBox($('#authErr'), SY.authErrText((e && e.code) || '')); });
}

function stopLive(){
  Object.keys(S.live || {}).forEach(function(k){
    try{ if(S.live[k]) S.live[k](); }catch(e){}
    S.live[k] = null;
  });
}
function signOut(){
  if(!fb.auth) return;
  stopLive();
  /* بعد الخروج بنرجّعه لأول الشاشة (البابين) مش لنموذج تسجيل قديم */
  setDoorChoice('');
  fb.auth.signOut().then(function(){ location.reload(); });
}

/* ======================= ٦) البروفايل ======================= */
function loadProfile(uid){
  return fb.db.collection('users').doc(uid).get().then(function(snap){
    S.profile = snap.exists ? snap.data() : null;
    return fb.db.collection('users').doc(uid).collection('private').doc('contact').get();
  }).then(function(c){
    S.contact = c.exists ? c.data() : null;
    return fb.db.collection('techs').doc(uid).get()
      .then(function(t){ S.tech = t.exists ? t.data() : null; })
      .catch(function(){ S.tech = null; });
    return fb.db.collection('config').doc('app').get().then(function(cfg){
      S.cfg = cfg.exists ? cfg.data() : {};
      S.instant = !!(S.cfg && S.cfg.instantActivation === true);
      return S;
    }).catch(function(){ S.instant = false; S.cfg = {}; return S; });
  });
}

/* عدّاد الاختيار: بيقول للفني هو مختار كام من كام قبل ما يحفظ */
function paintTradeCount(){
  var el = document.getElementById('tradeCount');
  if(!el) return;
  var n = $$('#tradeChips input:checked').length;
  el.textContent = n
    ? ('مختار ' + ar(n) + ' من ' + ar(MAX_TRADES) + ' أنواع')
    : ('اختار من نوع لـ ' + ar(MAX_TRADES) + ' أنواع — لسه مفيش حاجة مختارة');
  el.classList.toggle('is-over', n > MAX_TRADES);
}

/* حفظ بيانات الصنايعي */
function saveTech(){
  var name = clean($('#tName').value);
  var phone = normPhone($('#tPhone').value);
  var trades = $$('#tradeChips input:checked').map(function(i){ return i.value; });
  /* مواعيد الشغل: كل يوم من ساعة لساعة. الفترات (صبح/بعد العصر/بالليل)
     بتتشتق من الساعات دي، عشان باقي الموقع القديم يفضل شغال زي ما هو. */
  var avail = {};
  if(S.tech && S.tech.avail && S.tech.avail.now === false){ avail.now = false; }
  $$('#availGrid [data-day-on]').forEach(function(cb){
    var d = cb.getAttribute('data-day-on');
    var fs = document.querySelector('[data-day-from="' + d + '"]');
    var ts = document.querySelector('[data-day-to="' + d + '"]');
    var from = fs ? Number(fs.value) : 9, to = ts ? Number(ts.value) : 17;
    var on = cb.checked && (to > from);
    /* كل يوم بيتكتب بالكامل — الساعات والفترات — بنفس القيمة true/false.
       من غير كده اليوم اللي الفني بيقفله بيفضل على السيرفر بعلامة فترة قديمة
       (merge بيدمج الخرايط جوه بعضها، مش بيشيل مفاتيح). */
    avail[d + '_from'] = on ? from : 0;
    avail[d + '_to'] = on ? to : 0;
    avail[d + '_am'] = !!(on && from < 13 && to > 9);
    avail[d + '_pm'] = !!(on && from < 18 && to > 13);
    avail[d + '_eve'] = !!(on && from < 22 && to > 18);
  });
  var radius = +($('#tRadius').value || CONFIG.DEFAULT_RADIUS);
  var area = clean($('#tArea').value);
  var pin = S.maps.techPin;
  var box = $('#tErr'), ok = $('#tOk');
  errBox(box, ''); show(ok, false);

  /* الحفظ لو وقف، لازم الزبون/الفني يعرف — مش بس سطر أحمر تحت الفورم */
  var stop = function(el, msg){
    errBox(box, msg);
    if(el && el.focus){ try{ el.focus(); }catch(e){} }
    if(el && el.scrollIntoView){ try{ el.scrollIntoView({ block:'center' }); }catch(e){} }
    toast(msg);
  };
  if(name.length < 2){ stop($('#tName'), 'اكتب اسمك.'); return; }
  if(phone.length < 10){ stop($('#tPhone'), 'اكتب رقم موبايل صح.'); return; }
  if(chatPhoneIn(name) || chatPhoneIn(area)){ errBox(box, 'الأرقام وبيانات التواصل مش بتتكتب في الاسم أو العنوان. رقمك ليه خانته، والاتفاق على صنايعي.'); return; }
  /* كود الإحالة: رقم اللي عرّف الفني. بيتأكد قبل أي كتابة عشان الحفظ مايفشلش في النص */
  var refEl = $('#tRef');
  var refPhone = (refEl && !refEl.disabled) ? normPhone(refEl.value) : '';
  if(refPhone && refPhone.length < 10){ stop(refEl, 'رقم اللي عرّفك مش كامل.'); return; }
  if(refPhone && refPhone === phone){ stop(refEl, 'مينفعش تكتب رقمك انت.'); return; }
  if(!trades.length){ stop(null, 'اختار نوع شغل واحد على الأقل.'); return; }
  if(trades.length > MAX_TRADES){ stop(null, 'تقدر تختار ' + ar(MAX_TRADES) + ' أنواع شغل بالكتير.'); return; }
  if(!Object.keys(avail).length){ stop(null, 'علّم على يوم واحد على الأقل وحدد ساعات شغلك فيه (من كام لكام).'); return; }
  if(!pin){ stop($('#tGeo'), 'حدد مكانك الأول (دوس «استخدم موقعي» أو علّم على الخريطة) — من غيره مفيش حفظ.'); return; }

  var zone = nearestZone(pin);
  if(zone.d > 40){ stop(null, 'المكان ده بعيد عن مناطق الخدمة (' + km(zone.d) + ' كم من أقرب منطقة).'); return; }

  var covered = zonesNear(pin, radius + CONFIG.ZONE_PAD_KM, CONFIG.MAX_ZONES_PER_TECH);
  if(covered.indexOf(zone.zone.name) < 0){ covered.unshift(zone.zone.name); }
  var poolKeys = poolKeysFor(trades, covered);

  var uid = S.user.uid;
  var btn = $('#tSave');
  busy(btn, true, 'بنحفظ…');
  /* الإحالة بتتأكد قبل أي كتابة: رقم مش مسجل بيرجع خطأ بدل ما الحفظ يكمل نصه */
  var refFound = null;
  var refStart = refPhone
    ? resolveReferrer(refPhone).then(function(found){
        if(!found){ throw new Error('ref_bad'); }
        /* الإحالة بتتقبل قبل أول شغلانة بس، والفحص قبل أي كتابة */
        return fb.db.collection('phones').doc(phoneKeyOf(phone)).get().then(function(sn){
          if(sn.exists && (Number(sn.data().freeUsed) || 0) > 0){ throw new Error('ref_late'); }
          return found;
        });
      })
    : Promise.resolve(null);
  var claim = refStart.then(function(found){
    refFound = found;
    return claimPhone(phone);
  }).catch(function(e){
    if((e && e.message) === 'ref_bad'){
      errBox(box, 'الرقم اللي كتبته مش رقم فني مسجل عندنا. اسأل اللي عرّفك على رقمه الصح، أو سيب الخانة فاضية.');
      busy(btn, false);
      throw e;
    }
    if((e && e.message) === 'ref_late'){
      errBox(box, 'كود الإحالة بيتكتب قبل أول شغلانة بس — انت خلّصت شغل خلاص، فالإحالة مش هتتحسب.');
      busy(btn, false);
      throw e;
    }
    if((e && e.message) === 'cooldown'){
      errBox(box, '');
      showAppBanner(cooldownMsg(e.until));
      busy(btn, false);
      throw e;
    }
    if((e && e.message) === 'phone_taken'){
      errBox(box, 'الرقم ده معمول عليه حساب تاني. حساب واحد لكل رقم موبايل.');
      busy(btn, false);
    }
    throw e;
  });
  var doc = {
    role: 'technician',
    name: name.slice(0, 60),
    trades: trades,
    appliances: (trades.indexOf('appliances') >= 0)
      ? $$('#appChips input:checked').map(function(i){ return i.value; })
      : [],
    lat: pin.lat,
    lng: pin.lng,
    radiusKm: radius,
    zone: zone.zone.name,
    zoneKeys: covered,
    poolKeys: poolKeys,
    avail: avail,
    area: area.slice(0, 120),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if(!S.profile || !S.profile.createdAt){ doc.createdAt = firebase.firestore.FieldValue.serverTimestamp(); }

  claim.then(function(){
    doc.phoneKey = phoneKeyOf(phone);
    return fb.db.collection('users').doc(uid).set(doc, { merge:true });
  })
    .then(function(){
      return fb.db.collection('users').doc(uid).collection('private').doc('contact').set({
        phone: phone,
        baseAddress: area.slice(0, 140),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge:true });
    })
    .then(function(){
      /* حالة التفعيل ملك المالك، مش ملك الفني. بنقراها من السيرفر دلوقتي
         بالظبط بدل القيمة اللي كانت متحمّلة في الصفحة وقت الدخول — من غير كده
         فني ات فعّل بعد ما فتح التطبيق، أول ما يحفظ بياناته بيرجع pending
         لوحده. القواعد بتقارن status بحالة مستند users، فبنكتب نفس اللي عليه. */
      return fb.db.collection('users').doc(uid).get().then(function(s){
        return (s && s.exists && s.data() && s.data().status) ? s.data().status : 'pending';
      });
    })
    .then(function(liveStatus){
      /* نسخة عامة للعرض: الزبون بيشوف منها الاسم والتخصص والتقييم والرقم
         عشان يختار فني. مفيش هنا أي بيانات زبائن. */
      var pubDoc = {
        name: name.slice(0, 60),
        trades: trades,
        /* الأجهزة اللي بيصلّحها لازم تتنقل للنسخة العامة كمان —
           من غيرها الزبون بيشوف «فني جميع الأجهزة» ومش بيعرف إنه ضيّق اختياره */
        appliances: doc.appliances,
        lat: pin.lat,
        lng: pin.lng,
        radiusKm: radius,
        zone: zone.zone.name,
        /* المفاتيح لازم تتحسب من التخصصات الحالية مش تتجمع على القديم —
           لو الفني شال تخصص، مفاتيحه القديمة لازم تختفي معاه */
        zoneKeys: covered,
        poolKeys: poolKeys,
        avail: avail,
        phone: phone,
        phoneKey: phoneKeyOf(phone),
        status: liveStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      /* الصورة اللي اترفعت قبل الحفظ بتتكتب هنا كمان: الكتابة عليها وقت الرفع
         بترفض لو ملف الفني العام لسه مش موجود (القواعد بتطلب الاسم والحرف والرقم)،
         فكانت بتضيع، والمالك يشوف «مفيش سيلفي» والفني يشوف «بروفايلك كامل». */
      if(S.profile && S.profile.photo){ pubDoc.photo = S.profile.photo; }
      return fb.db.collection('techs').doc(uid).set(pubDoc, { merge:true });
    })
    .then(function(){
      /* الإحالة بتتكتب مرة واحدة بس، على مستند رقم الفني نفسه.
         لو فشلت، البيانات نفسها اتحفظت خلاص — المكافأة بس هي اللي تفوت. */
      if(!refFound){ return null; }
      var phRef = fb.db.collection('phones').doc(phoneKeyOf(phone));
      return phRef.get().then(function(sn){
        if(sn.exists && sn.data().referredBy){ return null; }
        /* الإحالة بتتقبل قبل أول شغلانة بس. من غير الشرط ده، فني قديم بيدخل
           رقم زميله وياخدوا الاتنين شغل مجاني من غير ما حد جديد ييجي —
           يعني فلوس بتخرج من غير إحالة حقيقية. */
        if(sn.exists && (Number(sn.data().freeUsed) || 0) > 0){ throw new Error('ref_late'); }
        return phRef.set({
          referredBy: refFound.uid,
          referredByName: refFound.name,
          referredByKey: phoneKeyOf(refPhone),
          referredAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true });
      }).catch(function(e){
        /* الحفظ كمل، الإحالة بس اللي ما اتكتبتش — لازم تبان للمستخدم */
        if(e && e.message === 'ref_late'){ toast('كود الإحالة مش هيتحسب — الإحالة قبل أول شغلانة بس.'); }
        return null;
      });
    })
    .then(function(){
      busy(btn, false);
      return loadProfile(uid);
    })
    .then(function(){
      show(ok, true);
      ok.textContent = profileStateText(S.profile || {});
      renderTechShell();
      toast('بياناتك اتحفظت');
      /* لو اختار صورة قبل الحفظ، بنرفعها دلوقتي بعد ما الملف بقى موجود */
      var sf = $('#tSelfie');
      if(sf && sf.files && sf.files[0] && !(S.profile && S.profile.photo)){
        var f0 = sf.files[0];
        saveSelfie(f0).then(function(r){
          var prev = $('#tSelfiePrev');
          if(prev){ prev.src = r.data; prev.style.display = 'block'; }
          toast('صورتك اتحفظت');
          return loadProfile(uid);
        }).catch(function(){});
      }
    })
    .catch(function(e){
      busy(btn, false);
      if(e && e.message === 'cooldown'){
        var m = cooldownMsg(e.until);
        errBox(box, '');
        showAppBanner(m);
        return;
      }
      if(e && e.message === 'ref_bad'){
        errBox(box, 'الرقم اللي كتبته مش رقم فني مسجل عندنا. اسأل اللي عرّفك على رقمه الصح، أو سيب الخانة فاضية.');
        return;
      }
      if(e && e.message === 'ref_late'){
        errBox(box, 'كود الإحالة بيتكتب قبل أول شغلانة بس — انت خلّصت شغل خلاص، فالإحالة مش هتتحسب.');
        return;
      }
      errBox(box, 'الحفظ ما كملش' + (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني.');
    });
}

/* حفظ بيانات الزبون */
function saveCust(){
  var name = clean($('#cName').value);
  var phone = normPhone($('#cPhone').value);
  var addr = clean($('#cAddr').value);
  var pin = S.maps.custPin;
  var box = $('#cErr'), ok = $('#cOk');
  errBox(box, ''); show(ok, false);

  if(name.length < 2){ errBox(box, 'اكتب اسمك.'); $('#cName').focus(); return; }
  if(phone.length < 10){ errBox(box, 'اكتب رقم موبايل صح.'); $('#cPhone').focus(); return; }
  if(chatPhoneIn(name) || chatPhoneIn(addr)){ errBox(box, 'الأرقام وبيانات التواصل مش بتتكتب في الاسم أو العنوان. رقمك ليه خانته، والاتفاق على صنايعي.'); return; }
  if(!pin){ errBox(box, ''); }   /* الدبوس مش شرط للحفظ — شرط للحجز بس */

  var zone = pin ? nearestZone(pin) : null;
  if(pin && zone.d > 40){ errBox(box, 'المكان ده بره مناطق الخدمة (' + km(zone.d) + ' كم من أقرب منطقة).'); return; }

  var uid = S.user.uid;
  var btn = $('#cSave');
  busy(btn, true, 'بنحفظ…');
  var doc = {
    role: 'customer',
    name: name.slice(0, 60),
    area: addr.slice(0, 140),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if(pin){
    doc.lat = pin.lat;
    doc.lng = pin.lng;
    doc.zone = zone.zone.name;
  }
  if(!S.profile || !S.profile.createdAt){ doc.createdAt = firebase.firestore.FieldValue.serverTimestamp(); }

  /* نفس فحص الكولداون على مسار الزبون — والفحص لازم يوقف الحفظ فعلاً،
     عشان كده هو أول خطوة في السلسلة مش وعد جنبها. */
  fb.db.collection('phones').doc(phoneKeyOf(phone)).get()
    .then(function(sn){
      var until = sn.exists ? cooldownLeft(sn.data()) : 0;
      if(until){ throw Object.assign(new Error('cooldown'), { until: until }); }
      return fb.db.collection('users').doc(uid).set(doc, { merge:true });
    })
    .then(function(){
      return fb.db.collection('users').doc(uid).collection('private').doc('contact').set({
        phone: phone,
        address: addr.slice(0, 200),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge:true });
    })
    .then(function(){ busy(btn, false); return loadProfile(uid); })
    .then(function(){
      show(ok, true);
      ok.textContent = pin
        ? 'اتحفظت. تاني مرة تحجز، العنوان بيبقى جاهز.'
        : 'اسمك ورقمك وعنوانك اتحفظوا. ناقص تحدد مكانك على الخريطة قبل ما تحجز.';
      renderCustShell();
      toast('بياناتك اتحفظت');
      if(ok.scrollIntoView){ ok.scrollIntoView({ block: 'center' }); }
    })
    .catch(function(e){
      busy(btn, false);
      if(e && e.message === 'cooldown'){
        errBox(box, '');
        showAppBanner(cooldownMsg(e.until));
        return;
      }
      errBox(box, 'الحفظ ما كملش' + (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني.');
      if(window.console && console.error){ console.error('saveCust failed', e && (e.code || e.message || e)); }
      if(box && box.scrollIntoView){ box.scrollIntoView({ block: 'center' }); }
    });
}

/* ======================= ٧) الخريطة ======================= */
function initMap(hostId, key, start, onPick){
  var host = document.getElementById(hostId);
  if(!host) return;
  ensureLeaflet().then(function(L){
    if(S.maps[key]){ S.maps[key].map.invalidateSize(); return; }
    var center = start || { lat: 30.0300, lng: 31.4700 };
    var map = L.map(host, { scrollWheelZoom:false }).setView([center.lat, center.lng], start ? 13 : 10);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19, attribution: '© OpenStreetMap'
    }).addTo(map);
    var marker = null;
    if(start){
      marker = L.marker([start.lat, start.lng]).addTo(map);
    }
    map.on('click', function(ev){
      var p = { lat: ev.latlng.lat, lng: ev.latlng.lng };
      if(marker){ marker.setLatLng([p.lat, p.lng]); } else { marker = L.marker([p.lat, p.lng]).addTo(map); }
      onPick(p);
    });
    S.maps[key] = { map: map, marker: marker, set: function(p){
      if(marker){ marker.setLatLng([p.lat, p.lng]); } else { marker = L.marker([p.lat, p.lng]).addTo(map); }
      map.setView([p.lat, p.lng], 14);
    } };
  }).catch(function(){
    host.innerHTML = '<div style="padding:16px;color:var(--muted);font-size:.9rem">الخريطة مش بتحمّل عندك. استخدم زرار «استخدم موقعي».</div>';
  });
}
function useGeo(btn, onPos, outEl){
  if(!navigator.geolocation){ if(outEl) outEl.textContent = 'الجهاز مش بيدعم تحديد الموقع.'; return; }
  busy(btn, true, 'بنجيب موقعك…');
  navigator.geolocation.getCurrentPosition(function(pos){
    busy(btn, false);
    var p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    onPos(p);
    if(outEl) outEl.textContent = 'موقعك اتحدد (دقة ~' + ar(Math.round(pos.coords.accuracy || 0)) + ' م).';
  }, function(){
    busy(btn, false);
    if(outEl) outEl.textContent = 'مقدرناش نجيب موقعك. دوس على الخريطة وحدد مكانك.';
  }, { enableHighAccuracy:true, timeout:12000, maximumAge:60000 });
}


/* ======================= ٧ب) الموقع الحيّ للفني ======================= */
/* الإرسال بيبدأ لما الفني يدوس «أنا في الطريق» وبيفضل شغال لحد ما الشغل يتقفل،
   أو الفني يدوس «وقّف إرسال الموقع»، أو الصفحة تتقفل. مفيش تتبع دائم. */
var LIVE = { watchId:null, jobId:null, lastAt:0, lastLat:null, lastLng:null, maps:{} };

function liveJobRef(id){ return fb.db.collection('liveLocations').doc(id); }

function stopLiveWatch(silent){
  if(LIVE.watchId != null){ try{ navigator.geolocation.clearWatch(LIVE.watchId); }catch(e){} LIVE.watchId = null; }
  var id = LIVE.jobId;
  LIVE.jobId = null; LIVE.lastAt = 0; LIVE.lastLat = null; LIVE.lastLng = null;
  if(id){ liveJobRef(id).delete().catch(function(){}); }
  if(!silent){ toast('وقفنا إرسال موقعك'); loadMine(); }
}

function startLiveWatch(jobId, techUid, customerUid){
  if(!navigator.geolocation) return false;
  if(LIVE.watchId != null && LIVE.jobId === jobId) return true;
  if(LIVE.watchId != null){ try{ navigator.geolocation.clearWatch(LIVE.watchId); }catch(e){} }
  LIVE.jobId = jobId; LIVE.lastAt = 0; LIVE.lastLat = null; LIVE.lastLng = null;
  LIVE.watchId = navigator.geolocation.watchPosition(function(pos){
    var now = Date.now();
    var p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    if(now - LIVE.lastAt < 8000) return;
    if(LIVE.lastLat != null && distanceKm({ lat:LIVE.lastLat, lng:LIVE.lastLng }, p) < 0.03) return;
    LIVE.lastAt = now; LIVE.lastLat = p.lat; LIVE.lastLng = p.lng;
    liveJobRef(jobId).set({
      jobId: jobId, techUid: techUid, customerUid: customerUid || '',
      lat: p.lat, lng: p.lng, accuracy: Math.round(pos.coords.accuracy || 0),
      onTheWay: true, at: firebase.firestore.FieldValue.serverTimestamp()
    }).catch(function(){});
  }, function(){}, { enableHighAccuracy:true, maximumAge:10000, timeout:20000 });
  return true;
}

/* لو الفني قفل الصفحة ورجع، الإرسال بيرجع لوحده طالما هو في الطريق.
   من غير ده كان الموقع بيقف وهو مش حاسس. */
var liveResumeTimer = null;
function resumeLiveWriter(){
  if(!S.user || !S.profile || S.profile.role !== 'technician') return;
  fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(50).get().then(function(snap){
    var rows = [];
    snap.forEach(function(doc){ rows.push({ id: doc.id, d: doc.data() }); });
    var live = rows.filter(function(r){
      return r.d && r.d.onTheWay && (r.d.status === 'approved' || r.d.status === 'in_progress');
    });
    if(!live.length){
      if(LIVE.watchId != null) stopLiveWatch(true);
      return;
    }
    var j = live[0];
    if(LIVE.jobId !== j.id) startLiveWatch(j.id, S.user.uid, j.d.customerUid || '');
  }).catch(function(){});
}
function startLiveResume(){
  if(liveResumeTimer) return;
  liveResumeTimer = setInterval(resumeLiveWriter, 60000);
  document.addEventListener('visibilitychange', function(){ if(!document.hidden) resumeLiveWriter(); });
  resumeLiveWriter();
}

/* الفني: بنشغّل الإرسال لو عنده شغل هو في الطريقه، وبوقف لو مفيش */
function syncTechLive(rows){
  var live = (rows || []).filter(function(r){
    return r.d && r.d.onTheWay && (r.d.status === 'approved' || r.d.status === 'in_progress');
  });
  if(!live.length){ if(LIVE.watchId != null) stopLiveWatch(true); return; }
  var j = live[0];
  if(LIVE.jobId !== j.id){ startLiveWatch(j.id, S.user.uid, j.d.customerUid || ''); }
}
try{
  window.addEventListener('pagehide', function(){ if(LIVE.watchId != null){ try{ navigator.geolocation.clearWatch(LIVE.watchId); }catch(e){} } });
}catch(e){}

/* رسم موقع الفني على خريطة صغيرة + المسافة على طول الخط */
function plotLive(mapHostId, outId, key, v, target){
  var host = document.getElementById(mapHostId);
  /* المسافة بتتحسب من غير الخريطة، عشان لو الخريطة ما اتحمّلتش الزبون يفضل شايف الرقم */
  var out = document.getElementById(outId);
  var dist = (target && typeof target.lat === 'number')
    ? distanceKm({ lat:v.lat, lng:v.lng }, { lat:target.lat, lng:target.lng }) : null;
  var ago = (v.at && v.at.seconds) ? Math.max(0, Math.round((Date.now() / 1000) - v.at.seconds)) : null;
  if(out){
    var distTxt = (dist != null) ? ('الفني على بعد ' + ar(km(dist)) + ' كم على طول الخط') : 'موقع الفني اتحدّث';
    var ageTxt = '';
    if(ago != null){
      if(ago > 120){
        var mins = Math.round(ago / 60);
        ageTxt = ' — آخر تحديث قبل ' + ar(mins) + ' دقيقة، مش بيبعت موقعه دلوقت';
      } else {
        ageTxt = ' — آخر تحديث قبل ' + ar(ago) + ' ثانية';
      }
    }
    out.textContent = distTxt + ageTxt;
  }
  if(!host) return;
  ensureLeaflet().then(function(L){
    var map = LIVE.maps[key];
    if(!map){
      map = L.map(host, { scrollWheelZoom:false, zoomControl:false }).setView([v.lat, v.lng], 14);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom:19, attribution:'© OpenStreetMap' }).addTo(map);
      map.marker = L.marker([v.lat, v.lng]).addTo(map);
      if(target && typeof target.lat === 'number'){
        L.circleMarker([target.lat, target.lng], { radius:7, color:'#a8802f', weight:2 }).addTo(map);
      }
      LIVE.maps[key] = map;
    } else {
      map.marker.setLatLng([v.lat, v.lng]);
      map.panTo([v.lat, v.lng]);
    }
  }).catch(function(){ if(host) host.style.display = 'none'; });
}

/* الزبون: خريطة الفني على طلبه هو بس، وبعد «أنا في الطريق» بس */
function hydrateLive(host, rows){
  (rows || []).forEach(function(r){
    var el = document.getElementById('liveMap-' + r.id);
    if(!el) return;
    var key = 'live-' + r.id;
    if(S.live[key]){ try{ S.live[key](); }catch(e){} }
    if(S.livePoll && S.livePoll[key]){ clearInterval(S.livePoll[key]); }
    /* استعلام بسيط كل ١٥ ثانية كضمان: لو التحديث الحيّ ما وصلش، الرقم لسه بيتحدّث */
    S.livePoll = S.livePoll || {};
    S.livePoll[key] = setInterval(function(){
      if(!document.getElementById('liveMap-' + r.id)){ clearInterval(S.livePoll[key]); return; }
      liveJobRef(r.id).get().then(function(snap){
        if(!snap.exists) return;
        plotLive('liveMap-' + r.id, 'liveOut-' + r.id, key, snap.data(), { lat:r.d.lat, lng:r.d.lng });
      }).catch(function(){});
    }, 15000);
    S.live[key] = liveJobRef(r.id).onSnapshot(function(snap){
      var out = document.getElementById('liveOut-' + r.id);
      if(!snap.exists){ if(out) out.textContent = 'مستنيين أول إشارة من الفني.'; return; }
      plotLive('liveMap-' + r.id, 'liveOut-' + r.id, key, snap.data(), { lat:r.d.lat, lng:r.d.lng });
    }, function(){});
  });
}

/* لو الزبون ساب التاب ورجع، بنحدّث كل بلوكات الموقع الحيّ فورًا */
try{
  document.addEventListener('visibilitychange', function(){
    if(document.hidden) return;
    if(!S.livePoll) return;
    Object.keys(S.livePoll).forEach(function(key){
      var id = key.replace('live-', '');
      if(!document.getElementById('liveMap-' + id)) return;
      liveJobRef(id).get().then(function(snap){
        if(!snap.exists) return;
        var r = (S.custRows || []).filter(function(x){ return x.id === id; })[0];
        plotLive('liveMap-' + id, 'liveOut-' + id, key, snap.data(), r ? { lat:r.d.lat, lng:r.d.lng } : null);
      }).catch(function(){});
    });
  });
}catch(e){}

/* المالك: كل الفنيين اللي في الطريق دلوقت */
function loadOwnerLive(){
  var host = $('#ownerLiveList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  if(S.live.ownerLive){ try{ S.live.ownerLive(); }catch(e){} }
  S.live.ownerLive = fb.db.collection('liveLocations').onSnapshot(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id:d.id, d:d.data() }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش فنيين في الطريق دلوقت.</p>'; return; }
    host.innerHTML = rows.map(function(r){
      return '<article class="job"><header><b>طلب ' + esc(r.id.slice(-6)) + '</b>' +
        '<span class="badge open">في الطريق</span></header>' +
        '<div class="livemap" id="ownerLiveMap-' + esc(r.id) + '"></div>' +
        '<p class="note" id="ownerLiveOut-' + esc(r.id) + '">بنقرا الموقع…</p></article>';
    }).join('');
    rows.forEach(function(r){
      fb.db.collection('jobs').doc(r.id).get().then(function(j){
        var jd = j.exists ? j.data() : {};
        plotLive('ownerLiveMap-' + r.id, 'ownerLiveOut-' + r.id, 'owner-' + r.id, r.d, { lat:jd.lat, lng:jd.lng });
        var out = document.getElementById('ownerLiveOut-' + r.id);
        if(out && jd.name){ out.textContent = jd.name + ' — ' + out.textContent; }
      }).catch(function(){});
    });
  }, function(){});
}

/* ======================= ٨) التوجيه بين الشاشات ======================= */
function showOnly(id){
  ['vLoading','vAuth','vRole','vTech','vCust'].forEach(function(v){
    var el = document.getElementById(v);
    if(el) el.hidden = (v !== id);
  });
}

/* إيميل الزائر من صنع الموقع (guest.<رقم>@guest.sanay3y.app) — ده مش هوية حد،
   فمش بنكتبه في وش الصفحة زي ما هو. بنقوله «زائر» لحد ما يكتب اسمه. */
function isGuestEmail(e){ return /@guest\.sanay3y\.app$/i.test(String(e || '')); }
function whoLabel(){
  var n = hiName(S.profile);
  if(n){ return n; }
  var e = (S.user && S.user.email) || '';
  if(!e){ return ''; }
  return isGuestEmail(e) ? 'زائر' : e;
}
function route(){
  if(!S.user){ showOnly('vAuth'); $('#who').textContent = ''; show($('#btnSignOut'), false); applyJoinTechFraming(); applyJoinCustFraming(); renderAppDoors(); return; }
  if(S.profile && S.profile.status === 'blocked'){
    showOnly('vAuth');
    show($('#btnSignOut'), true);
    errBox($('#authErr'), 'حسابك موقوف' + (S.profile.blockReason ? ': ' + S.profile.blockReason : '.') + ' لو شايف إن ده غلط كلّمنا على ' + CONFIG.PHONE_LOCAL + '.');
    setTimeout(function(){ if(fb.auth) fb.auth.signOut(); }, 6000);
    return;
  }
  show($('#btnSignOut'), true);
  if(!S.profile){
    showOnly('vRole');
    $('#who').textContent = whoLabel();
    preselectJoinRole();
    /* رسالة رفض التسجيل (كولداون الحذف) لازم تفضل قدامه هنا كمان،
       لأن الشاشة بترجع لاختيار الصفة بعد أي إعادة توجيه. */
    if(S.notice){ errBox($('#roleErr'), S.notice); }
    return;
  }
  if(S.profile.role === 'technician' && isGuestEmail(S.user && S.user.email)){
    /* الزائر الآلي اللي بيتفتح في الخلفية عشان يحجز (guest.…@guest.sanay3y.app) مش
       حساب شغل. لو دخل من «سجّل كفني» كان بيقعد على شاشة الفني «قيد المراجعة»
       بحساب مش بتاعه، فأول ما يحتاج يبعت بياناته يلاقي نفسه في نص مسار مش مساره. */
    showOnly('vAuth');
    setAuthMode(true);
    errBox($('#authErr'), 'الحساب اللي انت داخل بيه حساب زائر من الحجز، ومش بيفتح شغل الفني. سجّل كفني بإيميلك وكلمة سر — بعد المراجعة هتوصلك الطلبات.');
    return;
  }
  if(S.profile.role === 'technician'){
    showOnly('vTech');
    $('#who').textContent = whoLabel();
    renderTechShell();
    startLiveResume();
    loadRequests();
  } else {
    showOnly('vCust');
    $('#who').textContent = whoLabel();
    renderCustShell();
  }
}

/* ======================= ٩) الصفة ======================= */
function pickRole(){
  var sel = $$('#roleChoice input:checked')[0];
  var box = $('#roleErr');
  if(!sel){ errBox(box, 'اختار صفتك الأول.'); return; }
  var role = sel.value;
  var btn = $('#btnRoleNext');
  busy(btn, true, 'ثانية…');
  errBox(box, '');
  var uid = S.user.uid;
  var doc = {
    role: role,
    name: clean(S.user.displayName || ''),
    /* الصنايعي الجديد بيبدأ قيد المراجعة لحد ما المالك يفعّله */
    status: role === 'technician' ? 'pending' : 'active',
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  /* users rule محتاجة اسم على الأقل حرفين — بناخد من جوجل لو موجود */
  if(doc.name.length < 2){ doc.name = role === 'technician' ? 'صنايعي' : 'زبون'; }
  fb.db.collection('users').doc(uid).set(doc, { merge:true })
    .then(function(){ busy(btn, false); S.notice = ''; errBox(box, ''); return loadProfile(uid); })
    .then(function(){
      route();
      toast(role === 'technician' ? 'تمام، كمّل بياناتك عشان توصلك الطلبات' : 'تمام، كمّل بياناتك عشان تحجز في دقتين');
    })
    .catch(function(e){
      busy(btn, false);
      errBox(box, 'مقدرناش نحفظ اختيارك' + (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني.');
    });
}

/* ======================= ١٠) واجهة الصنايعي ======================= */
function techTabs(){
  var t = S.tab.technician || 'feed';
  $$('#vTech .tabs button').forEach(function(b){
    b.setAttribute('aria-selected', b.getAttribute('data-tab') === t ? 'true' : 'false');
  });
  show($('#paneFeed'), t === 'feed');
  show($('#paneMine'), t === 'mine');
  show($('#paneCal'), t === 'cal');
  show($('#paneMoney'), t === 'money');
  show($('#paneProfile'), t === 'profile');
  if(t === 'feed'){ loadFeed(); }
  if(t === 'mine'){ loadMine(); }
  if(t === 'cal'){ loadCal(); }
  if(t === 'money'){ loadMoney(); paintGifts(); paintRefBox(); loadWarrantyBoxTech(); }
  if(t === 'profile'){ fillTechForm(); bindPhotoInputs(); }
}

/* عدّاد الـ٢٤ ساعة: بيبدأ من createdAt بتاع السيرفر.
   العرض بيستخدم ساعة الجهاز، لكن الفتح نفسه بيتأكد من السيرفر (config/contact). */
var pendingTimer = null;
function pendingCreatedMs(){
  var c = S.profile && S.profile.createdAt;
  if(!c) return null;
  if(typeof c.toMillis === 'function') return c.toMillis();
  if(typeof c.seconds === 'number') return c.seconds * 1000;
  return null;
}
function startPendingClock(){
  if(pendingTimer){ clearInterval(pendingTimer); pendingTimer = null; }
  var clock = $('#pendingClock');
  if(!clock) return;
  var created = pendingCreatedMs();
  if(!created){ clock.textContent = 'هنراجع حسابك خلال ٢٤ ساعة من التسجيل.'; return; }
  var dueMs = created + 24 * 3600 * 1000;
  var unlocked = false;

  function fmt(ms){
    var total = Math.max(0, Math.ceil(ms / 60000));
    var h = Math.floor(total / 60), m = total % 60;
    if(h > 0){ return ar(h) + ' ساعة' + (m > 0 ? (' و' + ar(m) + ' دقيقة') : ''); }
    return ar(m) + ' دقيقة';
  }
  function unlock(){
    unlocked = true;
    var call = $('#pendingCall'), wa = $('#pendingWa'), hint = $('#pendingHint');
    if(call){ call.style.opacity = '1'; call.style.pointerEvents = 'auto'; call.removeAttribute('aria-disabled'); }
    if(wa){ wa.style.opacity = '1'; wa.style.pointerEvents = 'auto'; wa.removeAttribute('aria-disabled'); }
    if(hint){ hint.textContent = 'الرقم متاح دلوقتي. لو محتاج تسرّع المراجعة كلّمنا واذكر إيميلك.'; }
    if(clock){ clock.textContent = 'الرقم اتفتح.'; }
    if(pendingTimer){ clearInterval(pendingTimer); pendingTimer = null; }
  }
  function tick(){
    var left = dueMs - Date.now();
    if(left <= 0){
      if(!unlocked){
        /* بنسأل السيرفر قبل ما نفتح — لو ساعة الجهاز مقدّمة، الرفض بيسيبها مقفولة */
        clock.textContent = 'بنتأكد من السيرفر…';
        fb.db.collection('config').doc('contact').get().then(function(snap){
          if(snap.exists){ unlock(); }
          else { clock.textContent = 'الرقم هيتفتح خلال ساعات قليلة. جرّب تحدّث الصفحة بعد شوية.'; }
        }).catch(function(){
          clock.textContent = 'الرقم لسه مقفول. افتح الصفحة تاني بعد شوية.';
        });
      }
      return;
    }
    clock.textContent = 'الرقم بيتفتح بعد ' + fmt(left) + ' من التسجيل.';
  }
  tick();
  pendingTimer = setInterval(tick, 30000);
}

/* الفني لازم يعرف وقف فين: بنحسب الناقص من الحقول المطلوبة ونقوله بالاسم */
function profileMissing(p){
  var miss = [];
  if(!hiName(p)){ miss.push('اسمك'); }
  /* الرقم بيتحفظ في private/contact مش في المستند العام — من غيره البانر
     بيفضل يقول «ناقص رقم موبايل» والفني حاطه من زمان. */
  var ph = (p && p.phone) || (S && S.contact && S.contact.phone) || '';
  if(!ph || normPhone(ph).length < 11){ miss.push('رقم موبايل'); }
  if(!(p.trades || []).length){ miss.push('نوع الشغل'); }
  if(!p.avail || !Object.keys(p.avail).filter(function(k){ return k !== 'now'; }).length){ miss.push('مواعيدك'); }
  /* الحفظ بيرفض من غير دبوس على الخريطة (saveTech بيقف عند tGeo)،
     وكان الدبوس مش في اللستة دي — فالفني بيكمّل كل حاجة مكتوبة وبرضه مش عارف
     هو مش قادر يحفظ ليه. */
  if(!(p && (p.lat || p.lng))){ miss.push('مكانك على الخريطة'); }
  if(!p.photo){ miss.push('صورتك'); }
  if(!p.idPhoto){ miss.push('صورة البطاقة'); }
  return miss;
}
function profileStateText(p){
  var miss = profileMissing(p);
  if(miss.length){ return 'ناقص: ' + miss.join('، ') + '.'; }
  return techStatus() === 'active'
    ? 'بروفايلك كامل ✓'
    : 'بروفايلك كامل ✓ — مستني تفعيل صاحب الموقع.';
}

/* بعد رفع صورة بنحدّث سطر الحالة بس.
   قبل كده كنا بنعيد رسم الشاشة كلها (renderTechShell)، وده كان بيمسح الاسم
   والرقم والحرف والمواعيد والدبوس اللي الفني كتبهم ولسه محفظهمش — فكان بيضغط
   «حفظ البيانات» يلاقي «اكتب رقم موبايل صح» وكل شغله راح. */
function refreshProfileState(){
  var ok = $('#tOk');
  if(ok){ ok.textContent = profileStateText(S.profile || {}); }
}

/* الاسم الافتراضي («صنايعي»/«زبون») مش اسم بني آدم — مبيتعرضش كإنه اسم */
function hiName(p){
  var n = (p && p.name) || '';
  return (n === 'صنايعي' || n === 'زبون') ? '' : n;
}


/* عدّاد الشغل المفتوح: بوابة «٥ شغل مفتوح في نفس الوقت» بتتقرا من القواعد،
   فلازم الرقم يبقى صح. الفني بيعدّ شغله المفتوح بنفسه كل مرة يفتح التطبيق،
   فالرقم بيتصلّح لوحده لو حصل إلغاء من الزبون أو أي حاجة سايبة الرقم غلط. */
function syncOpenJobs(){
  if(!S.user || !fb.db){ return; }
  var OPEN = ['pending','accepted','inspected','final','agreed','parts','working','quoted','approved','in_progress'];
  fb.db.collection('jobs').where('technicianUid','==',S.user.uid).limit(200).get().then(function(sn){
    var open = 0, settled = 0;
    sn.forEach(function(d){
      var x = d.data() || {};
      if(OPEN.indexOf(x.status) >= 0){ open++; }
      if(x.settled === true){ settled++; }
    });
    var every = cfgNum('giftTechEvery', 25);
    var granted = Math.floor(settled / every) * GIFT.techFree;
    return fb.db.collection('ledger').where('technicianUid','==',S.user.uid).limit(500).get().then(function(ls){
      var used = 0;
      ls.forEach(function(d){ var x = d.data() || {}; if(x.gift === 'tech'){ used++; } });
      var free = Math.max(0, granted - used);
      return fb.db.collection('techs').doc(S.user.uid).set(
        { openJobs: open, giftDone: settled % every, giftFree: free , updatedAt: firebase.firestore.FieldValue.serverTimestamp() },
        { merge: true });
    }).catch(function(){});
  }).catch(function(){});
}

/* ---------- «متاح دلوقتي»: الفني بيفتح/يقفل نفسه ----------
   الحالة بتتخزن في techs/{uid}.avail.now — نفس المستند اللي الزبون بيقرا منه،
   فمفيش نسختين بيقولوا كلام مختلف. المفتاح لو مش موجود = متاح، عشان الحسابات
   القديمة ما تقفش من غير ما حد يلمسها. */
function isAvailable(){
  var a = (S.tech && S.tech.avail) || null;
  return !(a && a.now === false);
}

function paintAvailBar(){
  var bar = document.getElementById('availBar');
  var sw = document.getElementById('availSwitch');
  if(!bar || !sw){ return; }
  var on = isAvailable();
  sw.setAttribute('aria-checked', on ? 'true' : 'false');
  bar.classList.toggle('on', on);
  var st = document.getElementById('availState');
  var hint = document.getElementById('availHint');
  if(st){ st.textContent = on ? 'متاح دلوقتي' : 'مقفول'; }
  if(hint){ hint.textContent = on ? 'الزبون بيشوفك ويقدر يختارك' : 'مش هيوصلك طلبات جديدة لحد ما تفتحه'; }
}

function setAvailable(on){
  var sw = document.getElementById('availSwitch');
  if(!sw || !S.user){ return; }
  var before = isAvailable();
  if(before === on){ return; }
  sw.disabled = true;
  if(!S.tech){ S.tech = {}; }
  if(!S.tech.avail){ S.tech.avail = {}; }
  var mirror = {};
  for(var k in S.tech.avail){ if(Object.prototype.hasOwnProperty.call(S.tech.avail, k) && k !== 'now'){ mirror[k] = S.tech.avail[k]; } }
  if(!on){ mirror.now = false; }
  S.tech.avail = mirror;
  paintAvailBar();
  /* الفتح لازم يمسح المفتاح نفسه (delete) — الـmerge في فايرستور بيدمج الخرايط
     ومبيمسحش مفتاح جوه خريطة لمجرد إنه مش مبعوت. */
  var patch = on ? { now: firebase.firestore.FieldValue.delete() } : { now: false };
  fb.db.collection('techs').doc(S.user.uid).set({
    avail: patch,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).then(function(){
    sw.disabled = false;
    toast(on ? 'انت متاح دلوقتي — الزبون هيشوفك' : 'قفلت الاستلام — مش هيوصلك طلبات جديدة');
  }).catch(function(e){
    sw.disabled = false;
    if(S.tech){ S.tech.avail = S.tech.avail || {}; if(before){ delete S.tech.avail.now; } else { S.tech.avail.now = false; } }
    paintAvailBar();
    var code = (e && e.code) || '';
    toast(code === 'permission-denied' ? 'مقدرناش نحفظ الحالة — حدّث الصفحة وجرّب تاني.' : 'النت فصل. جرّب تاني.');
  });
}

function bindAvailSwitch(){
  var sw = document.getElementById('availSwitch');
  if(!sw || sw.__bound){ return; }
  sw.__bound = true;
  sw.addEventListener('click', function(){
    setAvailable(sw.getAttribute('aria-checked') !== 'true');
  });
}

function renderTechShell(){
  paintDeleteAccount('technician');
  var p = S.profile;
  syncOpenJobs();
  var pending = techStatus() === 'pending' && !S.instant;
  show($('#techPending'), pending);
  /* البانر بيقول «اللي محتاجينه منك» — ولما مفيش حاجة ناقصة لازم يتغيّر،
     وإلا بيفضل يوعد بحاجة خلصت. */
  var complete = !profileMissing(p || {}).length;
  var pendNeeds = $('#pendNeeds'), pendDone = $('#pendDone'), pendBtn = $('#pendingGoProfile');
  if(pendNeeds){ pendNeeds.hidden = complete; }
  if(pendDone){ pendDone.hidden = !complete; }
  if(pendBtn){ pendBtn.hidden = complete; }
  if(pending){ startPendingClock(); }
  if(techStatus() === 'blocked'){
    var b = $('#techBlocked');
    if(b){ b.hidden = false; b.textContent = 'حسابك موقوف' + (p.blockReason ? ': ' + p.blockReason : '.') + ' كلّمنا على ' + CONFIG.PHONE_LOCAL + '.'; }
  }
  /* الاسم الافتراضي مش اسم — لحد ما الفني يكتب اسمه بنقول «أهلاً بيك» */
  $('#techHi').textContent = hiName(p) ? ('أهلاً ' + hiName(p)) : 'أهلاً بيك';
  var trades = (p.trades || []).map(function(t){ return TRADE_LABEL[t] || t; }).join('، ');
  $('#techSub').textContent = trades ? ('بتشتغل في: ' + trades) : 'لسه مفيش تخصصات — كمّل بياناتك';
  paintAvailBar();
  bindAvailSwitch();
  $('#techRadiusBadge').textContent = p.radiusKm ? (ar(p.radiusKm) + ' كم من ' + (p.zone || 'مكانك')) : 'مفيش مسافة محددة';
  /* اللي عليه فلوس لازم يشوفها في شاشته الأساسية مش مدفونة في تاب */
  var fee = Number(p.cancelFeeDue) || 0;
  var feeBox = document.getElementById('techFeeNote');
  if(fee > 0){
    if(!feeBox){
      feeBox = document.createElement('p');
      feeBox.id = 'techFeeNote';
      feeBox.className = 'note err';
      feeBox.style.margin = '0 0 12px';
      var hostT = document.getElementById('vTech');
      if(hostT){ hostT.insertBefore(feeBox, hostT.firstChild); }
    }
    if(feeBox){ feeBox.textContent = 'عليك غرامة إلغاء ' + money(fee) + ' — بتتسدد من «أرباحي».'; show(feeBox, true); }
  } else if(feeBox){ show(feeBox, false); }
  var okLine = $('#tOk');
  if(okLine){
    okLine.textContent = profileStateText(p);
    show(okLine, true);
    okLine.classList.toggle('ok', !profileMissing(p).length);
  }
  /* مكافأة الإحالة بتتصرف لوحدها أول ما التطبيق يفتح — مفيش سيرفر بيشتغل من نفسه */
  if(!S.refChecked && p && p.role === 'technician'){
    S.refChecked = true;
    applyReferralRewards().then(function(changed){
      if(!changed){ return; }
      toast('اتحسبت لك ' + ar(REFERRAL.free) + ' شغلانة من غير عمولة من الإحالة');
      paintGifts();
      paintRefBox();
    });
  }
  techTabs();
  renderWorkGallery();
}

/* مسح الصور: الفني لازم يقدر يشيل صورته وبطاقته، مش يستبدلهم بس */
function clearSelfie(){
  var uid = S.user.uid;
  var del = firebase.firestore.FieldValue.delete();
  fb.db.collection('users').doc(uid).set({ photo: del, photoW: del, photoH: del,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true })
    .then(function(){ return fb.db.collection('techs').doc(uid).set({ photo: del }, { merge: true }); })
    .then(function(){ return loadProfile(uid); })
    .then(function(){
      var prev = $('#tSelfiePrev'); if(prev){ prev.style.display = 'none'; prev.removeAttribute('src'); }
      renderTechShell();
      toast('صورتك اتمسحت — الزبون مش هيشوفها.');
    })
    .catch(function(){ toast('الصورة ما اتمسحتش. جرّب تاني.'); });
}
function clearIdPhoto(){
  var uid = S.user.uid;
  fb.db.collection('users').doc(uid).collection('private').doc('id').delete()
    .then(function(){ return fb.db.collection('users').doc(uid).set(
      { idPhoto: firebase.firestore.FieldValue.delete() }, { merge: true }); })
    .then(function(){ return loadProfile(uid); })
    .then(function(){
      renderTechShell();
      toast('بطاقتك اتمسحت — البروفايل رجع ناقص لحد ما ترفعها تاني.');
    })
    .catch(function(){ toast('البطاقة ما اتمسحتش. جرّب تاني.'); });
}

/* رفع الصور من صفحة بيانات الفني */
function bindPhotoInputs(){
  var selfie = $('#tSelfie');
  var idp = $('#tIdPhoto');
  var gal = $('#workGalFile');
  if(gal && !gal.__bound){
    gal.__bound = true;
    gal.addEventListener('change', function(){
      var f = gal.files && gal.files[0];
      if(!f) return;
      var nm = $('#workGalName'); if(nm){ nm.textContent = f.name; }
      toast('بنضغط الصورة…');
      if(!window.WORK){ toast('حدّث الصفحة وجرّب تاني.'); return; }
      WORK.addGalleryPhoto(fb.db, S.user.uid, f).then(function(){
        toast('الصورة اتضافت لمعرضك');
        try{ gal.value = ''; }catch(e){}
        if(nm){ nm.textContent = 'مفيش صورة مختارة'; }
        renderWorkGallery();
      }).catch(function(err){
        toast((err && err.code === 'permission-denied')
          ? 'الصورة ما اترفعتش — كمّل بياناتك واحفظ الأول وجرّب تاني.'
          : ((err && err.message) || 'الصورة ما اترفعتش.'));
        if(nm){ nm.textContent = 'مفيش صورة مختارة'; }
      });
    });
  }
  if(selfie && !selfie.__bound){
    selfie.__bound = true;
    selfie.addEventListener('change', function(){
      var f = selfie.files && selfie.files[0];
      if(!f) return;
      var nmS = $('#tSelfieName'); if(nmS){ nmS.textContent = f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' كيلو'; }
      toast('بنضغط الصورة…');
      saveSelfie(f).then(function(r){
        var prev = $('#tSelfiePrev'); if(prev){ prev.src = r.data; prev.style.display = 'block'; }
        toast('صورتك اتحفظت');
        return loadProfile(S.user.uid).then(function(){ refreshProfileState(); });
      }).catch(function(e){
        toast((e && e.code === 'permission-denied')
          ? 'احفظ بياناتك الأول (زرار «حفظ البيانات») وبعدين ارفع الصورة.'
          : ((e && e.message) || 'ما اترفعتش.'));
      });
    });
  }
  if(idp && !idp.__bound){
    idp.__bound = true;
    idp.addEventListener('change', function(){
      var f = idp.files && idp.files[0];
      if(!f) return;
      var nmI = $('#tIdName'); if(nmI){ nmI.textContent = f.name + ' · ' + Math.max(1, Math.round(f.size / 1024)) + ' كيلو'; }
      toast('بنضغط البطاقة…');
      compressToFit(f).then(function(r){
        return fb.db.collection('users').doc(S.user.uid).collection('private').doc('id').set({
          photoData: r.data, w: r.w, h: r.h, bytes: r.data.length,
          at: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).then(function(){
          /* علم على المستند العام إن البطاقة اترفعت — الصورة نفسها تفضل في private */
          return fb.db.collection('users').doc(S.user.uid).set({ idPhoto: true }, { merge: true });
        }).then(function(){
          var prev = $('#tIdPrev'); if(prev){ prev.style.display = 'none'; prev.removeAttribute('src'); }
          toast('البطاقة اتحفظت — الإدارة بس اللي بتشوفها.');
          return loadProfile(S.user.uid).then(function(){ refreshProfileState(); });
        });
      }).catch(function(e){ toast((e && e.message) || 'ما اترفعتش.'); });
    });
  }
}

/* متوسط التقييم للزبون: رقم واحد + عدد التقييمات، ومن غير تقييمات بنقولها صريحة */
function rateTxt(t){
  var c = (t && typeof t.ratingCount === 'number') ? t.ratingCount : 0;
  var s = (t && typeof t.ratingSum === 'number') ? t.ratingSum : 0;
  if(!c){ return 'لسه مفيش تقييمات'; }
  var avg = Math.round((s / c) * 10) / 10;
  /* أرقام لاتينية في سطر التقييم بس: ٥ العربي شكله دايرة، والناس بتقراه صفر
     («٠٫٠ من ٠») وهي أصلاً ٥ من ٥. الرقم هنا لازم يتقرا من غير لبس. */
  return '★ ' + avg.toFixed(1) + ' · ' + c + (c === 1 ? ' تقييم' : ' تقييم');
}

/* صورة الفني على كارت الطلب للزبون (بتتجاب من ملف الفني) */
function hydrateTechFace(host, rows){
  var seen = {};
  rows.forEach(function(r){
    var uid = r.d.technicianUid;
    if(!uid || seen[uid]) return;
    seen[uid] = 1;
    fb.db.collection('techs').doc(uid).get().then(function(snap){
      var td = snap.exists ? (snap.data() || {}) : {};
      var url = td.photo || '';
      if(url){
        $$('[data-face="' + uid + '"]', host).forEach(function(sp){
          sp.innerHTML = '<img class="techface" src="' + esc(url) + '" alt="">';
        });
      }
      /* متوسط التقييم بيتحسب من مجموع النجوم وعدد التقييمات — بيتحدث مع كل تقييم جديد */
      var rt = rateTxt(td);
      $$('[data-rate-uid="' + uid + '"]', host).forEach(function(sp){
        sp.textContent = rt;
      });
    }).catch(function(){});
  });
}

/* ============ صور الشغل: قبل / بعد، ومعرض شغل الفني ============
   الصور بتتخزن مضغوطة جوه قاعدة البيانات (مش استضافة صور) عشان الخطة المجانية،
   والقواعد في firestore.rules هي اللي بتمنع أي حد غير المالك والفني والزبون
   من إنه يشوف صور الطلب — الشاشة لوحدها مش كفاية. */
function workSlotHtml(jobId, kind, label, enabled){
  var key = jobId + '|' + kind;
  return '<div class="wslot">' +
    '<span class="wslot-lbl">' + esc(label) + '</span>' +
    '<div class="wslot-img" data-wimg="' + esc(kind) + '"><span class="wempty">لسه مفيش صورة</span></div>' +
    (enabled
      ? '<div class="wslot-act">' +
          '<button class="btn btn-ghost btn-sm" type="button" data-photo-pick="' + esc(key) + '">ارفع صورة</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-photo-del="' + esc(key) + '" hidden>امسح</button>' +
        '</div>' +
        '<input type="file" accept="image/*" class="sr-only" data-photo-input="' + esc(key) + '">'
      : '') +
  '</div>';
}

function workPhotosBlock(job, canUpload){
  var st = (job && job.d && job.d.status) || '';
  var afterOk = (st === 'working' || st === 'done');
  var note = canUpload
    ? (afterOk ? '' : '<p class="fhint wnote">صورة «قبل» قبل ما تبدأ، وصورة «بعد» أول ما تخلص — قبل ما تقفل الطلب.</p>')
    : '<p class="fhint wnote">الصور دي بتشوفها انت والفني والإدارة بس.</p>';
  /* مخفي لحد ما نتأكد من موافقة الزبون — الصور مش بتظهر لمجرد إن الكارت اترسم */
  return '<div class="workph" hidden data-workphotos="' + esc(job.id) + '" data-upload="' + (canUpload ? '1' : '') + '">' +
    '<b class="workph-t">صور قبل وبعد الشغل</b>' + note +
    '<div class="wgrid">' +
      workSlotHtml(job.id, 'before', 'قبل الشغل', canUpload) +
      workSlotHtml(job.id, 'after', 'بعد الشغل', canUpload && afterOk) +
    '</div>' +
  '</div>';
}

/* موافقة الزبون على التصوير: بتتقرا من jobs/{id}/private/consent
   (الزبون بس اللي بيكتبها، والفني والمالك بيقروها). مفيش موافقة = مفيش صور. */
function jobPhotoConsent(jobId){
  return fb.db.collection('jobs').doc(jobId).collection('private').doc('consent').get()
    .then(function(s){ return !!(s.exists && (s.data() || {}).workPhotos === true); })
    .catch(function(){ return false; });
}

function paintConsentRow(row, jobId, on){
  row.innerHTML = '<span class="consent-lbl">صور قبل وبعد الشغل: <b>' + (on ? 'مسموح' : 'مش مسموح') + '</b></span>' +
    '<button class="btn btn-ghost btn-sm" type="button" data-consent-toggle="' + esc(jobId) + '" data-on="' + (on ? '1' : '0') + '">' +
    (on ? 'وقّف الصور' : 'اسمح بالصور') + '</button>';
}

function hydrateConsentRows(host, rows){
  if(!window.WORK || !host) return;
  (rows || []).forEach(function(r){
    var row = host.querySelector('[data-consent-row="' + r.id + '"]');
    if(!row || row.getAttribute('data-loaded') === '1') return;
    row.setAttribute('data-loaded', '1');
    jobPhotoConsent(r.id).then(function(on){ paintConsentRow(row, r.id, on); });
  });
}

function paintWorkSlot(box, jobId, kind, photo){
  if(!box) return;
  var imgBox = box.querySelector('[data-wimg="' + kind + '"]');
  var del = box.querySelector('[data-photo-del="' + jobId + '|' + kind + '"]');
  var pick = box.querySelector('[data-photo-pick="' + jobId + '|' + kind + '"]');
  if(imgBox){
    imgBox.innerHTML = (photo && photo.data)
      ? '<img src="' + photo.data + '" alt="' + (kind === 'before' ? 'صورة قبل الشغل' : 'صورة بعد الشغل') + '">'
      : '<span class="wempty">لسه مفيش صورة</span>';
    var img = imgBox.querySelector('img');
    if(img && photo && photo.data){ img.addEventListener('click', function(){ openPhotoView(photo.data); }); }
  }
  if(del){ del.hidden = !(photo && photo.data); }
  if(pick){ pick.textContent = (photo && photo.data) ? 'استبدل الصورة' : 'ارفع صورة'; }
}

/* بنجيب صور كل كارت بعد ما الكروت تترسم — الكارت نفسه بيترسم فورًا من غير انتظار */
function hydrateWorkPhotos(host, rows){
  if(!window.WORK || !host) return;
  (rows || []).forEach(function(r){
    var box = host.querySelector('[data-workphotos="' + r.id + '"]');
    if(!box || box.getAttribute('data-loaded') === '1') return;
    box.setAttribute('data-loaded', '1');
    /* الأول موافقة الزبون: لو قال لأ، الفني مش بيشوف أي خانة صور خالص */
    jobPhotoConsent(r.id).then(function(on){
      if(!on){
        box.setAttribute('data-consent', 'no');
        if(box.parentNode){ box.parentNode.removeChild(box); }
        return;
      }
      box.setAttribute('data-consent', 'yes');
      box.hidden = false;
      return WORK.jobPhotos(fb.db, r.id).then(function(ph){
        paintWorkSlot(box, r.id, 'before', ph.before);
        paintWorkSlot(box, r.id, 'after', ph.after);
      });
    }).catch(function(){});
  });
  hydrateConsentRows(host, rows);
}

function openPhotoView(data){
  if(!data) return;
  var ov = document.getElementById('photoView');
  if(!ov){
    ov = document.createElement('div');
    ov.id = 'photoView';
    ov.className = 'pv';
    ov.innerHTML = '<img alt=""><button type="button" class="pv-x" aria-label="اقفل">×</button>';
    document.body.appendChild(ov);
    ov.addEventListener('click', function(){ ov.hidden = true; });
  }
  ov.querySelector('img').src = data;
  ov.hidden = false;
}

/* الأزرار دي بتتولد مع كل رسم للكروت، فالمستمع واحد على الصفحة كلها */
document.addEventListener('click', function(e){
  var t = e.target;
  if(!t || !t.closest) return;
  var pick = t.closest('[data-photo-pick]');
  if(pick){
    var inp = document.querySelector('[data-photo-input="' + pick.getAttribute('data-photo-pick') + '"]');
    if(inp){ inp.click(); }
    return;
  }
  var ct = t.closest('[data-consent-toggle]');
  if(ct){
    var cid = ct.getAttribute('data-consent-toggle');
    var nowOn = ct.getAttribute('data-on') === '1';
    /* مفيش نافذة تأكيد: القرار بسيط وبيترجع في أي وقت، والزرار نفسه بيقول بيعمل إيه */
    busy(ct, true, 'بنحفظ…');
    fb.db.collection('jobs').doc(cid).collection('private').doc('consent').set({
      workPhotos: !nowOn,
      at: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(function(){
      var row = ct.closest('[data-consent-row]');
      if(row){ paintConsentRow(row, cid, !nowOn); }
      toast(!nowOn ? 'تمام، الفني هيصوّر قبل وبعد الشغل.' : 'تمام، مفيش صور جديدة على الطلب ده.');
      loadCustJobs();
    }).catch(function(){
      busy(ct, false);
      toast('ما اتحفظتش — جرّب تاني.');
    });
    return;
  }
  var del = t.closest('[data-photo-del]');
  if(del){
    if(!window.WORK) return;
    var parts = String(del.getAttribute('data-photo-del')).split('|');
    if(!window.confirm('تمسح الصورة دي؟ الزبون مش هيشوفها تاني.')) return;
    busy(del, true, 'بنمسح…');
    WORK.deleteJobPhoto(fb.db, parts[0], parts[1]).then(function(){
      paintWorkSlot(del.closest('[data-workphotos]'), parts[0], parts[1], null);
      toast('الصورة اتمسحت.');
    }).catch(function(){
      toast('الصورة ما اتمسحتش — جرّب تاني.');
    }).then(function(){ busy(del, false); });
  }
});

document.addEventListener('change', function(e){
  var inp = e.target;
  if(!inp || !inp.getAttribute) return;
  var key = inp.getAttribute('data-photo-input');
  if(!key) return;
  var f = inp.files && inp.files[0];
  if(!f) return;
  if(!window.WORK) return;
  var parts = key.split('|');
  var box = inp.closest('[data-workphotos]');
  var btn = box ? box.querySelector('[data-photo-pick="' + key + '"]') : null;
  toast('بنضغط الصورة…');
  if(btn){ busy(btn, true, 'بنرفع…'); }
  WORK.saveJobPhoto(fb.db, parts[0], parts[1], f, S.user.uid).then(function(){
    return WORK.jobPhotos(fb.db, parts[0]);
  }).then(function(ph){
    paintWorkSlot(box, parts[0], parts[1], ph[parts[1]]);
    toast('الصورة اتحفظت — الزبون بيشوفها في طلبه.');
  }).catch(function(err){
    toast((err && err.code === 'permission-denied')
      ? 'الصورة ما اترفعتش — مش مسموح ترفع صور على الطلب ده.'
      : ((err && err.message) || 'الصورة ما اترفعتش — جرّب تاني.'));
  }).then(function(){
    if(btn){
      busy(btn, false);
      /* busy بيرجّع النص القديم، فبنحط النص الصح بعد ما يعرف الصورة موجودة ولا لأ */
      btn.removeAttribute('data-l');
      var host = inp.closest('[data-workphotos]');
      var has = host && host.querySelector('[data-wimg="' + parts[1] + '"] img');
      btn.textContent = has ? 'استبدل الصورة' : 'ارفع صورة';
    }
    try{ inp.value = ''; }catch(e2){}
  });
});

/* ---------- معرض شغل الفني في «بياناتي» ---------- */
function renderWorkGallery(){
  var box = document.getElementById('workGalList');
  if(!box || !window.WORK || !S.user) return;
  if(!S.profile || S.profile.role !== 'technician') return;
  WORK.listGallery(fb.db, S.user.uid, WORK.GALLERY_MAX).then(function(rows){
    if(!rows.length){
      box.innerHTML = '<p class="fhint" style="margin:0">لسه مفيش صور. ارفع أول صورة من شغلك — الزبون بيشوفها وهو بيختار.</p>';
    } else {
      box.innerHTML = rows.map(function(r){
        return '<div class="wgal">' +
          '<img src="' + r.data + '" alt="">' +
          '<button type="button" class="wgal-x" data-gal-del="' + esc(r.id) + '" aria-label="امسح الصورة">×</button>' +
        '</div>';
      }).join('');
    }
    var cnt = document.getElementById('workGalCount');
    if(cnt){ cnt.textContent = ar(rows.length) + ' من ' + ar(WORK.GALLERY_MAX) + ' صور'; }
    var share = document.getElementById('workShareBox');
    if(share){
      var url = WORK.techUrl(S.user.uid);
      share.innerHTML = '<p class="fhint" style="margin:0 0 6px">لينك صفحتك اللي تبعته للزبون على واتساب أو فيسبوك:</p>' +
        '<input type="text" id="workShareUrl" readonly value="' + esc(url) + '" style="direction:ltr;font-size:.82rem">' +
        '<div class="actions" style="margin-top:8px">' +
          '<button class="btn btn-ghost btn-sm" type="button" id="workShareCopy">انسخ اللينك</button>' +
          '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(WORK.waShare(S.user.uid, (S.profile && S.profile.name) || '')) + '">ابعته على واتساب</a>' +
          '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="' + esc(url) + '">شوف صفحتك</a>' +
        '</div>';
      var cp = document.getElementById('workShareCopy');
      if(cp){ cp.addEventListener('click', function(){
        WORK.copyText(url).then(function(){ toast('اللينك اتنسخ'); }).catch(function(){ toast('انسخه من الخانة اللي فوق.'); });
      }); }
    }
    $$('[data-gal-del]', box).forEach(function(b){
      b.addEventListener('click', function(){
        if(!window.confirm('تمسح الصورة دي من معرضك؟')) return;
        WORK.deleteGalleryPhoto(fb.db, S.user.uid, b.getAttribute('data-gal-del'))
          .then(function(){ toast('الصورة اتشالت'); renderWorkGallery(); })
          .catch(function(){ toast('ما اتشالتش — جرّب تاني.'); });
      });
    });
  }).catch(function(){
    box.innerHTML = '<p class="fhint" style="margin:0">مش قادرين نجيب صورك دلوقتي. حدّث الصفحة وجرّب.</p>';
  });
}

function fillTechForm(){
  bindPhotoInputs();
  fb.db.collection('techs').doc(S.user.uid).get().then(function(snap){
    var p = snap.exists ? snap.data() : {};
    var prev = $('#tSelfiePrev');
    if(prev && p.photo){ prev.src = p.photo; prev.style.display = 'block'; }
    var clr = $('#tSelfieClear'); if(clr){ clr.hidden = !p.photo; }
  }).catch(function(){});
  fb.db.collection('users').doc(S.user.uid).collection('private').doc('id').get().then(function(snap){
    var d = snap.exists ? snap.data() : {};
    var prev = $('#tIdPrev');
    /* الفني مش بيشوف بطاقته بعد الرفع — المالك بس */
    if(prev){ prev.style.display = 'none'; prev.removeAttribute('src'); }
    var clrI = $('#tIdClear'); if(clrI){ clrI.hidden = !(snap.exists && snap.data().photoData); }
  }).catch(function(){});
  var p = S.profile || {};
  $('#tName').value = p.name || '';
  /* لو المستند الخاص مش موجود، بناخد الرقم من الملف العام أو من مفتاح الرقم —
     عشان الفني ميتفاجئش بخانة فاضية تمنع الحفظ من غير ما يفهم ليه */
  var pf = (S.contact && S.contact.phone) || (S.profile && S.profile.phone)
        || ((S.profile && S.profile.phoneKey) ? ('0' + S.profile.phoneKey) : '');
  $('#tPhone').value = pf;
  /* كود الإحالة: بيتقرا من مستند الرقم. لو اتسجل، الخانة بتتقفل — الإحالة مرة واحدة */
  var refEl = $('#tRef');
  if(refEl && phoneKeyOf(pf)){
    fb.db.collection('phones').doc(phoneKeyOf(pf)).get().then(function(sn){
      var pd = sn.exists ? (sn.data() || {}) : {};
      if(!pd.referredBy){ return; }
      refEl.value = pd.referredByKey ? ('0' + pd.referredByKey) : '';
      refEl.disabled = true;
      var hint = refEl.parentNode ? refEl.parentNode.querySelector('.hint') : null;
      if(hint){ hint.textContent = 'اتسجل إن ' + (pd.referredByName || 'فني') + ' هو اللي عرّفك — مكافأة الإحالة بتتكتب مرة واحدة بس.'; }
    }).catch(function(){});
  }
  $('#tArea').value = p.area || '';
  var radius = p.radiusKm || CONFIG.DEFAULT_RADIUS;
  $('#tRadius').value = radius;
  $('#tRadiusOut').textContent = ar(radius) + ' كم من مكانك';
  var chips = $('#tradeChips');
  if(!chips.getAttribute('data-built')){
    chips.innerHTML = TRADES.map(function(t){
      return '<label><input type="checkbox" value="' + t.id + '"> ' + esc(t.label) + '</label>';
    }).join('');
    chips.setAttribute('data-built', '1');
    $$('#tradeChips input').forEach(function(i){
      i.addEventListener('change', function(){
        errBox($('#tErr'), '');
        /* السقف ٣: الاختيار الرابع بيترفض واللي دُس عليه بيرجع من غير ما يتحدد */
        if(i.checked && $$('#tradeChips input:checked').length > MAX_TRADES){
          i.checked = false;
          errBox($('#tErr'), 'تقدر تختار ' + ar(MAX_TRADES) + ' أنواع شغل بالكتير. شيل واحد قبل ما تختار التاني.');
        }
        var box2 = $('#applianceBox2');
        var on = $$('#tradeChips input:checked').some(function(x){ return x.value === 'appliances'; });
        if(box2){ box2.hidden = !on; }
        paintTradeCount();
      });
    });
  }
  var appChips = $('#appChips');
  if(appChips && !appChips.getAttribute('data-built')){
    appChips.innerHTML = APPLIANCES.map(function(a){
      return '<label><input type="checkbox" value="' + a.id + '"> ' + esc(a.label) + '</label>';
    }).join('');
    appChips.setAttribute('data-built', '1');
  }
  var grid = $('#availGrid');
  if(grid && !grid.getAttribute('data-built')){
    var hourOpts = function(sel){ var o = ''; for(var hh = 6; hh <= 23; hh++){ o += '<option value="' + hh + '"' + (hh === sel ? ' selected' : '') + '>' + ar(hh) + '</option>'; } return o; };
    grid.innerHTML = DAYS.map(function(d){
      return '<div class="availrow">' +
        '<label class="availday"><input type="checkbox" data-day-on="' + d.id + '"> ' + d.label + '</label>' +
        '<span class="availio">من</span><select data-day-from="' + d.id + '" aria-label="من ساعة">' + hourOpts(9) + '</select>' +
        '<span class="availio">لـ</span><select data-day-to="' + d.id + '" aria-label="لحد ساعة">' + hourOpts(17) + '</select>' +
      '</div>';
    }).join('');
    grid.setAttribute('data-built', '1');
    $$('#availGrid input, #availGrid select').forEach(function(i){ i.addEventListener('change', function(){ errBox($('#tErr'), ''); }); });
  }
  var haveAvail = p.avail || {};
  $$('#availGrid [data-day-on]').forEach(function(cb){
    var d = cb.getAttribute('data-day-on');
    var from = haveAvail[d + '_from'], to = haveAvail[d + '_to'];
    if(typeof from !== 'number' || typeof to !== 'number'){
      /* صنايعي قديم مسجل بالفترات بس: بنحوّل اختياره لساعات مرة واحدة */
      var hasAm = !!haveAvail[d + '_am'], hasPm = !!haveAvail[d + '_pm'], hasEve = !!haveAvail[d + '_eve'];
      if(hasAm || hasPm || hasEve){
        from = hasAm ? 9 : (hasPm ? 13 : 18);
        to = hasEve ? 22 : (hasPm ? 18 : 13);
      }
    }
    var on = (typeof from === 'number' && typeof to === 'number' && from > 0 && to > from);
    cb.checked = on;
    var fs = grid.querySelector('[data-day-from="' + d + '"]');
    var ts = grid.querySelector('[data-day-to="' + d + '"]');
    if(on){ if(fs) fs.value = String(from); if(ts) ts.value = String(to); }
  });

  var have = p.trades || [];
  $$('#tradeChips input').forEach(function(i){ i.checked = have.indexOf(i.value) >= 0; });
  paintTradeCount();
  var haveApp = p.appliances || [];
  $$('#appChips input').forEach(function(i){ i.checked = haveApp.indexOf(i.value) >= 0; });
  var ab2 = $('#applianceBox2');
  if(ab2){ ab2.hidden = have.indexOf('appliances') < 0; }

  var start = (typeof p.lat === 'number' && typeof p.lng === 'number') ? { lat:p.lat, lng:p.lng } : null;
  S.maps.techPin = start;
  initMap('tMap', 'tech', start, function(pt){
    S.maps.techPin = pt;
    var z = nearestZone(pt);
    $('#tPinOut').textContent = 'أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
    errBox($('#tErr'), '');
    if(typeof window.techAreaConflict === 'function'){ window.techAreaConflict(z.zone.name); }
  });
  if(start){ $('#tPinOut').textContent = 'أقرب منطقة: ' + (p.zone || nearestZone(start).zone.name); }
}

/* ---------- الطلبات المتاحة للصنايعي ---------- */
function jobTradeLabel(t){ return TRADE_LABEL[t] || 'حاجة تانية'; }

/* سطر المنطقة: اسم المنطقة مرة واحدة، وبعدها الحي لو مختلف، وبعدها المسافة.
   قبل كده كان ممكن يطلع «التجمع الثالث — التجمع الثالث» في سطر، وسطر تاني تحته. */
function zoneLine(d, dist){
  var zone = clean(d.zone || '');
  var area = clean(d.area || '');
  var out = zone || area || '—';
  if(zone && area && area !== zone && area.indexOf(zone) !== 0){ out += ' — ' + area; }
  if(typeof dist === 'number' && isFinite(dist)){ out += ' · ' + km(dist) + ' كم منك'; }
  return esc(out);
}

function jobCardTech(job, opts){
  opts = opts || {};
  var d = job.d;
  var dist = (typeof d.lat === 'number' && typeof d.lng === 'number' && S.profile && typeof S.profile.lat === 'number')
    ? distanceKm({ lat:S.profile.lat, lng:S.profile.lng }, { lat:d.lat, lng:d.lng })
    : null;
  var photos = (d.photos || []).slice(0, 3).map(function(u){
    return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="" loading="lazy"></a>';
  }).join('');
  var contact = '';
  if(opts.accepted){
    var agreed = chatPriceAgreed(d);
    if(agreed && d.customerPhone){
      /* لو الطلب لحد تاني، الرقم اللي بيتفتح هو رقم اللي هيستلم الشغل —
         ده اللي الفني بيكلمه، مش اللي حجز. */
      var whoLabel = d.forName
        ? ('اتصل بـ ' + esc(d.forName) + (d.forRelation ? (' (' + esc(d.forRelation) + ')') : ''))
        : 'اتصل بالزبون';
      contact += '<div><dt>' + (d.forName ? 'اللي هيستلم الشغل' : 'اتصل بالزبون') + '</dt><dd><a class="btn btn-gold btn-sm" href="tel:' + esc(d.customerPhone) + '">' + whoLabel + ' · ' + esc(d.customerPhone) + '</a></dd></div>';
      if(d.address){ contact += '<div><dt>العنوان</dt><dd>' + esc(d.address) + '</dd></div>'; }
      if(d.forName && d.bookerPhone){
        contact += '<div><dt>الحجز من</dt><dd>' + esc(d.bookerName || '—') + ' · <a href="tel:' + esc(d.bookerPhone) + '">' + esc(d.bookerPhone) + '</a></dd></div>';
      }
    } else {
      /* جملة واحدة متناقضة كانت بتقول «الرقم بيتفتح بعد الاتفاق» و«كلّمه من الرسايل»
         في نفس السطر. الاتنين صح: الرقم لسه مقفول، والرسايل مفتوحة — فبنقول كده بوضوح. */
      contact += '<div><dt>رقم الزبون</dt><dd>الرقم بيتفتح بعد ما الزبون يوافق على السعر النهائي اللي بتبعته بعد الكشف. لحد ساعتها كلّم الزبون من «الرسايل» — الرسايل مفتوحة من الأول.</dd></div>';
      /* المنطقة بتتكتب مرة واحدة في الكارت تحت — مش تاني هنا.
         اللي ناقص كان المسافة، فبنحطها في نفس السطر الأصلي. */
    }
  }
  var actions = '';
  if(opts.pending){
    /* الطلب وصل للفني كسؤال، مش كشغل مقبول: يقبل أو يرفض، ومفيش أي عقوبة على الرفض أو السكوت */
    actions = '<p class="note warn pend-note">فاضل <b data-left="' + job.id + '">' + esc(pendLeftTxt(d)) + '</b> — لو مردتش، الطلب بيرجع للزبون يختار غيره، ومش بيتحسب عليك.</p>' +
      '<div class="actions">' +
      '<button class="btn btn-green btn-sm" type="button" data-accept-pending="' + job.id + '">اقبل الطلب</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-refuse-pending="' + job.id + '">مش هينفع</button>' +
      '</div>';
  } else if(opts.accepted){
    var st = d.status || 'accepted';
    var step = '';
    var extraBtn = (st === 'approved' || st === 'in_progress')
      ? '<button class="btn btn-ghost btn-sm" type="button" data-extra-add="' + job.id + '">أضف قطعة</button>' : '';
    var qUsed = Number(d.quoteCount) || 0;
    if(st === 'accepted'){
      /* «اتحرك» علم على «مقبول» مش حالة جديدة: من اللحظة دي الزبون بيسيب حق الإلغاء المجاني */
      step = (d.onTheWay ? '' : '<button class="btn btn-ghost btn-sm" type="button" data-way="' + job.id + '">أنا في الطريق</button>')
           + '<button class="btn btn-gold btn-sm" type="button" data-inspected="' + job.id + '">كشفت وحددت المشكلة</button>';
    }
    else if(st === 'inspected'){
      step = qUsed >= 3
        ? '<span class="badge err">٣ محاولات سعر — مستني المالك</span>'
        : '<button class="btn btn-gold btn-sm" type="button" data-final-send="' + job.id + '">ابعت السعر النهائي' + (qUsed > 0 ? ' (محاولة ' + ar(qUsed + 1) + ' من ٣)' : '') + '</button>';
    }
    else if(st === 'final'){ step = '<span class="badge open">السعر النهائي ' + money(d.price || 0) + ' — مستني موافقة الزبون</span>'; }
    else if(st === 'agreed'){ step = '<button class="btn btn-gold btn-sm" type="button" data-parts="' + job.id + '">نازل أجيب قطع الغيار</button>'; }
    else if(st === 'parts'){ step = '<button class="btn btn-green btn-sm" type="button" data-workstart="' + job.id + '">بدأت الشغل</button>'; }
    else if(st === 'working'){ step = '<button class="btn btn-green btn-sm" type="button" data-close-job="' + job.id + '">خلصت — اقفل الطلب</button>'; }
    else if(st === 'quoted'){ step = '<span class="badge open">مستني موافقة الزبون على ' + money(d.price || 0) + (qUsed ? ' (محاولة ' + ar(qUsed) + ' من ٣)' : '') + '</span>'; }
    if(st === 'quoted' && Number(d.negoCust) > 0){ step = negoLine(d); }
    else if(st === 'approved' && !job.d.onTheWay){ step = '<button class="btn btn-gold btn-sm" type="button" data-way="' + job.id + '">أنا في الطريق</button>'; }
    else if(st === 'approved'){ step = '<button class="btn btn-green btn-sm" type="button" data-start="' + job.id + '">ابدأ الشغل</button>'; }
    else if(st === 'in_progress'){ step = '<button class="btn btn-green btn-sm" type="button" data-finish="' + job.id + '">خلصت — المبلغ النهائي</button>'; }
    else if(st === 'done' && !d.settled && !d.disputed){ step = '<button class="btn btn-red btn-sm" type="button" data-unpaid="' + job.id + '">الزبون مادفعش</button>'; }
    else if(st === 'done' && d.disputed){ step = '<span class="badge err">نزاع مفتوح — مستني المالك</span>'; }
    else if(st === 'done'){ step = d.settled ? '<span class="badge done">اتقفل واتحسب</span>' : '<span class="badge open">مستني الزبون يأكد المبلغ</span>'; }
    /* أزرار التفاوض: الفني بيرد على رقم الزبون، أو يقبل السعر اللي اتحدد بعد المهلة */
    var negoBtn = '';
    if(st === 'quoted' && Number(d.negoCust) > 0){
      var nq = negoOf(d);
      if(nq.settled){
        negoBtn = '<button class="btn btn-green btn-sm" type="button" data-nego-ok="' + job.id + '">موافق على ' + money(d.price || 0) + ' وابدأ</button>' +
          '<button class="btn btn-red btn-sm" type="button" data-nego-refuse="' + job.id + '">مش موافق — سيب الطلب</button>';
      } else {
        negoBtn = '<button class="btn btn-green btn-sm" type="button" data-nego-take="' + job.id + '" data-price="' + Number(d.negoCust) + '">وافق على ' + money(d.negoCust) + '</button>' +
          '<button class="btn btn-gold btn-sm" type="button" data-nego-counter="' + job.id + '">اقترح رقم تاني</button>';
      }
    }
    var advBtn = '';
    var chatBtnT = chatAllowed(d) ? '<button class="btn btn-ghost btn-sm" type="button" data-chat="' + esc(job.id) + '">الرسايل</button>' : '';
    /* الفني بيلغي طلب قبله: الغرامة بتتحسب عليه، والطلب بيرجع للسوق */
    var cancelBtnT = (['accepted','inspected','final','quoted','agreed','parts','working','approved','in_progress'].indexOf(st) >= 0)
      ? '<button class="btn btn-red btn-sm" type="button" data-tech-cancel="' + job.id + '">ألغِ الطلب</button>' : '';
    actions = '<div class="actions">' + negoBtn + chatBtnT + cancelBtnT +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + d.lat + ',' + d.lng + '">الموقع</a>' +
      step + advBtn + (extraBtn || '') +
      ((d.onTheWay && (st === 'approved' || st === 'in_progress'))
        ? '<button class="btn btn-ghost btn-sm" type="button" data-loc-stop="' + job.id + '">وقّف إرسال الموقع</button>' : '') +
      '</div>';
  } else if(opts.actions){
    actions = '<div class="actions">' +
      '<button class="btn btn-green" type="button" data-accept="' + job.id + '">اقبل الطلب</button>' +
      '<button class="btn btn-ghost" type="button" data-dismiss="' + job.id + '">متاح لي بعدين</button>' +
      '</div>';
  }
  /* شارة الحالة لازم تقول نفس اللي بيقوله زرار الخطوة:
     لو الزبون لسه موافق، الشارة تقول نفس اللي بيقوله زرار الخطوة */
  var badgeLabel = opts.pending ? 'طلب جديد — ردك مطلوب'
    : (TECH_STATUS_LABEL[d.status] || STATUS_LABEL[d.status] || d.status || '');
  if(d.status === 'accepted' && d.onTheWay){ badgeLabel = 'الفني في الطريق'; }
  if(opts.accepted && d.status === 'approved' && !d.onTheWay){ badgeLabel = 'الزبون وافق — ابدأ الشغل'; }
  return '<article class="job' + (opts.accepted ? ' is-mine' : '') + (opts.pending ? ' is-new' : '') + '" data-job="' + esc(job.id) + '">' +
    '<header><b>' + esc(d.service || 'صيانة') + '</b>' +
      (isUrgentJob(d) ? '<span class="badge urgent">⚡ عاجل</span>' : '') +
      '<span class="badge ' + esc(d.status || 'open') + '">' + esc(badgeLabel) + '</span>' +
      (dist != null ? '<span class="meta">' + km(dist) + ' كم منك</span>' : '') +
    '</header>' +
    '<dl>' +
      '<div><dt>المشكلة</dt><dd>' + esc(d.problem || '—') + '</dd></div>' +
      ((d.customerName && d.name && d.name !== d.customerName)
        ? '<div><dt>الطلب لـ</dt><dd>' + esc(d.name) + ' — الحجز من ' + esc(d.customerName) + '</dd></div>' : '') +
      '<div><dt>المنطقة</dt><dd>' + zoneLine(d) + '</dd></div>' +
      '<div><dt>الوقت</dt><dd>' + esc(d.when || '—') + '</dd></div>' +
      (isUrgentJob(d) ? '<div><dt>عاجل</dt><dd>الزبون مستني حد حالاً.' +
        (urgentAmountOfJob(d) > 0
          ? (' الزيادة ' + money(urgentAmountOfJob(d)) + ' ليك — بتاخدها كاش من الزبون مع أجره، والعمولة بتتحسب على الإجمالي (سعر الشغل + الزيادة).')
          : '') + '</dd></div>' : '') +
      (Number(d.price) > 0 ? '<div><dt>السعر النهائي</dt><dd>' + money(d.price) + '</dd></div>' : '') +
      contact +
    '</dl>' +
    (photos ? '<div class="photos">' + photos + '</div>' : '') +
    (opts.accepted ? workPhotosBlock(job, true) : '') +
    payMissLine(d, true) +
    (d.status === 'done' ? warrantyCardHtml(job, 'tech') : '') +
    actions +
  '</article>';
}

/* ============ طلب الفني: قبول أو رفض أو رجوع للزبون بعد دقيقتين ============
   مفيش Cloud Functions على الخطة المجانية، فالوقت كله محسوب من طابع زمني
   مكتوب وقت الحجز (expiresAt)، وبيتفحص لما أي طرف يفتح التطبيق. */

function pendLeftMs(d){ return Math.max(0, (Number(d && d.expiresAt) || 0) - Date.now()); }
function pendLeftTxt(d){
  var s = Math.ceil(pendLeftMs(d) / 1000);
  if(s <= 0) return 'خلص الوقت';
  var m = Math.floor(s / 60), r = s % 60;
  return m > 0 ? (m + ':' + (r < 10 ? '0' + r : r)) : (s + ' ثانية');
}

/* إعادة الطلب للسوق من غير أي عقوبة على الفني: الحالة بترجع «مفتوح»،
   الفني بيتشال من الطلب، وقفل الميعاد بيتفك عشان ميعاده يبقى متاح تاني. */
function releasePending(id, reason){
  var ref = fb.db.collection('jobs').doc(id);
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(s){
      if(!s.exists){ throw new Error('gone'); }
      var v = s.data();
      if(v.status !== 'pending'){ throw new Error('gone'); }
      if(reason === 'expired' && Date.now() < (Number(v.expiresAt) || 0)){ throw new Error('early'); }
      tx.update(ref, {
        status: 'open',
        technicianUid: '',
        technicianName: '',
        technicianPhone: '',
        releasedAt: Date.now(),
        releaseReason: reason === 'expired' ? 'no_answer' : 'declined',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      if(v.slotId && v.technicianUid){
        tx.delete(fb.db.collection('slotLocks').doc(v.technicianUid + '_' + v.slotId));
      }
    });
  });
}

function acceptPending(id){
  var ref = fb.db.collection('jobs').doc(id);
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(s){
      if(!s.exists){ throw new Error('gone'); }
      var v = s.data();
      if(v.status !== 'pending'){ throw new Error('gone'); }
      if(Date.now() >= (Number(v.expiresAt) || 0)){ throw new Error('expired'); }
      tx.update(ref, {
        status: 'accepted',
        acceptedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  });
}

/* عدّاد واحد للصفحة كلها: بيحدّث الأرقام اللي على الشاشة، ولو الوقت خلص
   بيحاول يرجّع الطلب للسوق في نفس اللحظة (لو مفيش نت، بيرجع مع أول تحديث) */
function startPendTicker(){
  if(S.pendTick){ return; }
  S.pendTick = setInterval(function(){
    var els = document.querySelectorAll('[data-left]');
    for(var i = 0; i < els.length; i++){
      var id = els[i].getAttribute('data-left');
      var row = (S.custRows || []).concat(S.feedPending || []).filter(function(r){ return r.id === id; })[0];
      if(!row){ continue; }
      els[i].textContent = pendLeftTxt(row.d);
      if(pendLeftMs(row.d) <= 0){ releasePending(id, 'expired').catch(function(){}); }
    }
    if(!els.length && S.pendTick){ clearInterval(S.pendTick); S.pendTick = null; }
  }, 1000);
}

/* اللي وقته خلص ومحصلش تحديث: بنحاول نرجّعه للسوق من غير ما نستنى حد */
function sweepPending(rows){
  (rows || []).forEach(function(r){
    if(r.d && r.d.status === 'pending' && pendLeftMs(r.d) <= 0){
      releasePending(r.id, 'expired').catch(function(){});
    }
  });
}

function loadFeed(){
  var host = $('#feedList');
  /* القفل بيتعرض للفني نفسه أول ما يفتح شاشته، قبل أي حالة تانية */
  showLockBanner();
  var p = S.profile;
  if(techStatus() === 'pending' && !S.instant){
    /* لو مفيش حاجة ناقصة، مينفعش نقوله «كمّل بياناتك» — البانر والتاب لازم يقولوا نفس الكلام */
    host.innerHTML = profileMissing(p || {}).length
      ? '<p class="empty"><span class="big">⏳</span>حسابك قيد المراجعة.<br><small>كمّل بياناتك الأول من «بياناتي» — التخصص، المنطقة، المسافة، صورة شخصية، وصورة البطاقة. أول ما تخلصها بنراجعها، وأول ما يتفعّل حسابك الشغل هيظهر هنا.</small><br><button class="btn btn-gold btn-sm" type="button" id="feedGoProfile">كمّل بياناتك</button></p>'
      : '<p class="empty"><span class="big">⏳</span>بروفايلك كامل ✓ — مستني تفعيل صاحب الموقع.<br><small>مفيش حاجة ناقصة من ناحيتك. بنراجع الحساب بأيدينا، وأول ما يتفعّل الشغل هيظهر هنا.</small></p>';
    $('#feedCount').textContent = '٠';
    return;
  }
  if(!p || !p.phoneKey){
    host.innerHTML = '<p class="empty"><span class="big">📱</span>لسه محتاجين رقم تليفونك.<br>روح على «بياناتي» وسجّل رقمك، وبعدها الشغل هيوصلك.<br><small>حساب واحد لكل رقم موبايل.</small></p>';
    $('#feedCount').textContent = '٠';
    return;
  }
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  /* الزبون هو اللي بيختار الفني، فمفيش لستة طلبات هنا.
     اللي بيظهر للفني هو الشغل اللي اتعيّن له. */
  /* تحديث حيّ: أول ما الزبون يوافق على السعر، الشغل يتحرك عند الفني من غير ريفريش */
  var q = fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(50);
  if(S.live.feed){ try{ S.live.feed(); }catch(e){} }
  S.live.feed = q.onSnapshot(function(snap){
      var rows = [], pend = [];
      snap.forEach(function(doc){
        var d = doc.data();
        var st = d.status || '';
        if(st === 'pending'){ pend.push({ id: doc.id, d: d }); return; }
        if(['accepted','quoted','approved','in_progress'].indexOf(st) < 0) return;
        rows.push({ id: doc.id, d: d });
      });
      S.feedPending = pend;
      S.mineRows = rows;
      /* التفاوض اللي عدّى ٢٠ دقيقة بيتحدد سعره لوحده */
      negoAutoSettle(rows, 'tech');
      /* اللي وقته خلص بيرجع للسوق لوحده، ومش بيتعرض كطلب مستني رد */
      sweepPending(pend);
      pend = pend.filter(function(r){ return pendLeftMs(r.d) > 0; });
      pend.sort(function(a, b){ return (Number(a.d.expiresAt) || 0) - (Number(b.d.expiresAt) || 0); });
      rows.sort(function(a, b){ return String(a.d.slotId || '').localeCompare(String(b.d.slotId || '')); });
      $('#feedCount').textContent = ar(rows.length + pend.length);
      var pendHtml = pend.length
        ? '<div class="pendwrap">' +
            '<h3 class="pend-h">طلبات مستنية ردك (' + ar(pend.length) + ')</h3>' +
            '<p class="pend-sub">عندك دقيقتين ترد على كل طلب. لو مردتش، الطلب بيرجع للزبون يختار غيره — ومش بيتحسب عليك.</p>' +
            pend.map(function(r){ return jobCardTech(r, { pending: true }); }).join('') +
          '</div>'
        : '';
      if(!rows.length && !pend.length){
        host.innerHTML = '<p class="empty"><span class="big">📅</span>مفيش شغل جاي دلوقتي.<br><small>الزبون هو اللي بيختار الفني من اللي فاضيين في الميعاد اللي هو عايزه. سيب مواعيدك في «أجندتي» مفتوحة عشان تظهر له.</small></p>';
        return;
      }
      return Promise.all(rows.map(function(r){
        return fb.db.collection('jobs').doc(r.id).collection('private').doc('contact').get()
          .then(function(c){
            if(c.exists){
              var ct = c.data();
              r.d.customerPhone = ct.phone || '';
              r.d.address = ct.address || '';
              /* الحجز لحد تاني: اللي هيستلم غير اللي حجز */
              r.d.forName = ct.forName || '';
              r.d.forRelation = ct.forRelation || '';
              r.d.bookerName = ct.bookerName || '';
              r.d.bookerPhone = ct.bookerPhone || '';
            }
            return r;
          })
          .catch(function(){ return r; });
      })).then(function(full){
        host.innerHTML = pendHtml + full.map(function(r){ return jobCardTech(r, { accepted:true }); }).join('');
        full.forEach(function(r){ if(r.d.status !== 'cancelled' && r.d.status !== 'open'){ hydrateExtras(host, r.id, r.d.price); } });
        bindJobActions(host);
        hydrateWarranty(host, full, 'tech');
        if(pend.length){ startPendTicker(); }
      });
    }, function(e){
      var code = (e && e.code) || '';
      host.innerHTML = '<p class="empty">مش قادرين نجيب شغلك دلوقتي' + (code ? ' (' + esc(code) + ')' : '') + '.<br>' +
        '<button class="btn btn-ghost btn-sm" type="button" id="feedRetry" style="margin-top:12px">جرّب تاني</button></p>';
      var r = $('#feedRetry');
      if(r) r.addEventListener('click', loadFeed);
    });
}

/* لو رصيده وصل الحد، بيشوف ليه وكام ويدفع إزاي — من غير ما يفتح حاجة */
/* حالة الحساب: سليم / تحذير بمهلة السداد (٣ أيام) / موقوف مؤقتاً + غرامة / إيقاف أسبوع */
/* المقدّم اتقفل: مفيش أي دفع قبل الشغل. الدفع كاش بعد إتمام الشغل بس. */
function advanceOf(d){ return 0; }

/* الإضافات: الفني بيضيف القطعة بسعرها، والزبون بيوافق قبل ما تتحسب */
function extrasApproved(list){
  var t = 0;
  (list || []).forEach(function(e){ if(e.approvedBy){ t += Number(e.price) || 0; } });
  return t;
}
function addExtraLine(jobId, btn, form){
  var name = String(form.querySelector('.exn').value || '').trim();
  var price = Math.round(Number(String(form.querySelector('.exp').value || '').replace(/[^0-9]/g, '')));
  if(name.length < 2){ toast('اكتب اسم القطعة.'); return; }
  if(!price || price < 1){ toast('اكتب سعر القطعة.'); return; }
  busy(btn, true, '…');
  fb.db.collection('jobs').doc(jobId).collection('extras').add({
    name: name.slice(0, 60), price: price, by: S.user.uid, approvedBy: '',
    at: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    toast('القطعة اتبعتت للزبون يواق عليها');
    loadMine();
  }).catch(function(){ busy(btn, false); toast('ما اتحفظتش.'); });
}

function approveExtra(jobId, lineId, btn){
  busy(btn, true, '…');
  var jobRef2 = fb.db.collection('jobs').doc(jobId);
  var lineRef = jobRef2.collection('extras').doc(lineId);
  return lineRef.get().then(function(sn){
    var price = sn.exists ? (Number(sn.data().price) || 0) : 0;
    return lineRef.update({ approvedBy: S.user.uid }).then(function(){
      /* بنرفع سقف الطلب بمقدار السطر اللي الزبون وافق عليه */
      return jobRef2.update({ extrasApproved: firebase.firestore.FieldValue.increment(price) }).catch(function(){});
    });
  }).then(function(){ toast('وافقت على القطعة'); loadCustJobs(); })
    .catch(function(){ busy(btn, false); toast('ما اتحفظتش.'); });
}

/* رفع صورة (سيلفي / بطاقة) على Cloudinary */
/* السيلفي بقى زي البطاقة: صورة مضغوطة جوه فايرستور، مش لينك عام على Cloudinary.
   بنخزنها في users (للفني نفسه) وفي techs (عشان أي مسجّل دخول يشوفها وهو بيختار الفني). */
function saveSelfie(file){
  return compressToFit(file).then(function(r){
    var uid = S.user.uid;
    return fb.db.collection('users').doc(uid).set({
      photo: r.data, photoW: r.w, photoH: r.h,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(function(){
      return fb.db.collection('techs').doc(uid).set({ photo: r.data }, { merge: true });
    }).then(function(){ return r; });
  });
}

/* ضغط الصورة على الموبايل قبل ما تطلع من الجهاز.
   البطاقة والإيصال بيتخزنوا جوه قاعدة البيانات في مستند المالك بس،
   ومستند فايرستور حدّه ١ ميجا، فبنضغط لحد ما الحجم يبقى آمن. */
function compressImage(file, maxDim, quality){
  return new Promise(function(resolve, reject){
    if(!file){ reject(new Error('nofile')); return; }
    var reader = new FileReader();
    reader.onerror = function(){ reject(new Error('ما قدرناش نقرا الصورة.')); };
    reader.onload = function(){
      var img = new Image();
      img.onerror = function(){ reject(new Error('الصورة مش مقروءة.')); };
      img.onload = function(){
        try{
          var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
          var scale = Math.min(1, maxDim / Math.max(w, h));
          var cw = Math.max(1, Math.round(w * scale)), ch = Math.max(1, Math.round(h * scale));
          var cv = document.createElement('canvas');
          cv.width = cw; cv.height = ch;
          var ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);
          resolve({ data: cv.toDataURL('image/jpeg', quality), w: cw, h: ch });
        }catch(e){ reject(new Error('الضغط فشل.')); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/* بنجرّب درجات ضغط لحد ما الصورة تبقى أصغر من الحد الآمن (٦٥٠ ألف حرف ≈ ٤٨٠ كيلو بايت) */
function compressToFit(file){
  var tries = [[1600, 0.72], [1400, 0.66], [1200, 0.6], [1000, 0.55], [900, 0.5]];
  var LIMIT = 650000;
  var i = 0;
  function next(){
    if(i >= tries.length){ return Promise.reject(new Error('الصورة كبيرة — جرّب صورة أوضح وأقرب.')); }
    var t = tries[i++];
    return compressImage(file, t[0], t[1]).then(function(r){
      if(r.data.length <= LIMIT){ return r; }
      return next();
    });
  }
  return next();
}


function hydrateExtras(scope, jobId, price){
  var card = scope.querySelector('[data-job="' + jobId + '"]');
  if(!card) return;
  fb.db.collection('jobs').doc(jobId).collection('extras').limit(30).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() }); });
    if(!rows.length) return;
    var isCust = !!(S.profile && S.profile.role === 'customer');
    var total = extrasApproved(rows.map(function(r){ return r.d; }));
    var html = '<div class="extras" style="margin-top:10px"><b>قطع وخامات</b><ul style="margin:6px 0 0;padding-inline-start:18px">' +
      rows.map(function(r){
        var d = r.d;
        var app = d.approvedBy
          ? '<span class="badge done">موافق</span>'
          : (isCust ? '<button class="btn btn-green btn-sm" type="button" data-extra-ok="' + jobId + '|' + r.id + '">وافق</button>'
                    : '<span class="badge open">مستني موافقة الزبون</span>');
        return '<li>' + esc(d.name || 'قطعة') + ' — ' + money(Number(d.price) || 0) + ' ' + app + '</li>';
      }).join('') + '</ul>' +
      '<p class="fhint" style="margin:6px 0 0">الشغل ' + money(Number(price) || 0) + ' + الإضافات المعتمدة ' + money(total) +
      ' = الإجمالي ' + money((Number(price) || 0) + total) + '</p></div>';
    card.insertAdjacentHTML('beforeend', html);
    $$('[data-extra-ok]', card).forEach(function(btn){
      if(btn.__bound) return;
      btn.__bound = true;
      btn.addEventListener('click', function(){
        var v = btn.getAttribute('data-extra-ok').split('|');
        approveExtra(v[0], v[1], btn);
      });
    });
  }).catch(function(){});
}

function acctState(d, cancelFee){
  var now = Date.now();
  var cap = cfgNum('debtCap', 400);
  var graceH = cfgNum('graceHours', 72);
  /* العمولة + غرامة الإلغاء = اللي عليه. السقف بيتقارن بالمجموع. */
  var debt = (typeof d.debt === 'number' ? d.debt : 0) + (Number(cancelFee) || 0);
  var lockUntil = d.lockUntil && d.lockUntil.seconds ? d.lockUntil.seconds * 1000 : 0;
  var warnedAt = d.warnedAt && d.warnedAt.seconds ? d.warnedAt.seconds * 1000 : 0;
  var deadline = warnedAt ? warnedAt + graceH * 3600000 : 0;
  if(lockUntil > now){ return { state: 'suspended', debt: debt, cap: cap, until: lockUntil }; }
  if(debt < cap){ return { state: 'clear', debt: debt, cap: cap }; }
  if(deadline && now < deadline){ return { state: 'warned', debt: debt, cap: cap, deadline: deadline }; }
  return { state: 'blocked', debt: debt, cap: cap, deadline: deadline };
}

/* الغرامة: ٢٠٪ من المبلغ اللي عليه، وبحد أدنى ٢٠ جنيه. مش رقم ثابت. */
function fineFor(owed){
  var pct = cfgNum('finePct', 20);
  var min = cfgNum('fineMin', 20);
  var base = typeof owed === 'number' && owed > 0 ? owed : 0;
  return Math.max(min, Math.round(base * pct / 100));
}

/* الغرامة بتتكتب مرة واحدة لكل واقعة، من تطبيق الفني نفسه، بعد ما المهلة تخلص */
function writeFineOnce(key, d, fine){
  var warnedAt = d.warnedAt && d.warnedAt.seconds ? d.warnedAt.seconds : 0;
  if(!warnedAt || d.fineFor === warnedAt){ return Promise.resolve(); }
  var debt = typeof d.debt === 'number' ? d.debt : 0;
  var count = typeof d.warnCount === 'number' ? d.warnCount : 0;
  var limit = cfgNum('unlockLimit', 3);
  var lockDays = cfgNum('lockDays', 7);
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  /* بنسجّل مبلغ الغرامة نفسه، عشان الشاشة تعرض اللي اتخص فعلاً مش حساب جديد من الرصيد الجديد */
  var upd = { debt: debt + fine, fineFor: warnedAt, fineAmount: fine, finedAt: ts, updatedAt: ts };
  /* تالت مرة: إيقاف أسبوع كامل، والدفع في نص الأسبوع مش بيرفعه */
  if(count >= limit && !d.lockUntil){
    upd.lockUntil = new Date(Date.now() + lockDays * 86400000);
  }
  var batch = fb.db.batch();
  batch.set(fb.db.collection('ledger').doc(), {
    type: 'fine', technicianUid: S.user.uid, amount: fine,
    phoneKey: key, by: S.user.uid, reason: 'late_payment', at: ts
  });
  batch.update(fb.db.collection('phones').doc(key), upd);
  return batch.commit().catch(function(){ return null; });
}

function showLockBanner(){
  var p = S.profile;
  var key = p && p.phoneKey;
  if(!key){ return; }
  fb.db.collection('phones').doc(key).get().then(function(snap){
    var d = snap.exists ? snap.data() : {};
    var box = $('#lockBanner');
    if(!box){ return; }
    var feeNow = Number(S.profile && S.profile.cancelFeeDue) || 0;
    var st = acctState(d, feeNow);
    var fine = fineFor((typeof d.debt === 'number' ? d.debt : 0) + feeNow);
    /* لو الفلوس عدّت السقف ولسه مفيش تحذير مسجّل، بنفتح المهلة من هنا —
       من غير كده القواعد بتسمح له بالشغل للأبد لأن شرط السماح معلّق على warnedAt. */
    var capNow = cfgNum('debtCap', 400);
    var owedNow = (typeof d.debt === 'number' ? d.debt : 0) + feeNow;
    if(owedNow >= capNow && !d.warnedAt && !d.lockUntil){
      fb.db.collection('phones').doc(key).update({
        warnedAt: firebase.firestore.FieldValue.serverTimestamp(),
        warnCount: (typeof d.warnCount === 'number' ? d.warnCount : 0) + 1
      }).then(function(){
        setTimeout(function(){ showLockBanner(); }, 1200);
      }).catch(function(){});
    }
    var lockDays = cfgNum('lockDays', 7);
    if(st.state === 'clear'){
      box.hidden = true; box.innerHTML = ''; box.className = 'note err';
      return;
    }
    box.hidden = false;
    if(st.state === 'warned'){
      var leftMs = Math.max(0, st.deadline - Date.now());
      /* بنقرّب لساعات الأول عشان ٧١.٩ ساعة تطلع «٣ أيام» مش «يوم و٢٤ ساعة» */
      var totalH = Math.round(leftMs / 3600000);
      var leftD = Math.floor(totalH / 24);
      var leftH = totalH % 24;
      var leftTxt = leftD > 0
        ? (leftD === 1 ? 'يوم' : leftD === 2 ? 'يومين' : leftD + ' أيام') + (leftH ? ' و' + leftH + ' ساعة' : '')
        : (Math.max(1, leftH) + ' ساعة');
      var pctNow = cfgNum('finePct', 20);
      box.className = 'note warn';
      box.innerHTML = '<b>تنبيه: رصيد العمولة وصل الحد</b><br>' +
        'عليك ' + money(st.debt) + ' عمولة، والحد ' + money(st.cap) + '.<br>' +
        'فاضلك ' + leftTxt + ' تسدد فيهم، والشغل شغال عادي.<br>' +
        'لو عدّت المهلة من غير سداد، الشغل الجديد بيتوقف وبتتضاف غرامة ' + pctNow + '٪ من المبلغ (' + money(fine) + ' في حالتك) بحد أدنى ٢٠ جنيه.';
      return;
    }
    if(st.state === 'suspended'){
      box.className = 'note err';
      box.innerHTML = '<b>حسابك موقوف مؤقتاً</b><br>' +
        'عليك ' + money(st.debt) + ' عمولة، والحد ' + money(st.cap) + '.<br>' +
        'الإيقاف ' + lockDays + ' أيام وبينتهي ' + new Date(st.until).toLocaleDateString('ar-EG') + '.<br>' +
        'الدفع: حوّل على فودافون كاش ' + (vodaNumber() || '(الرقم لسه مش متحدد)') + ' وارفع صورة التحويل من «أرباحي».';
      return;
    }
    /* متأخر عن المهلة: الغرامة مرة واحدة، والشغل الجديد موقوف */
    writeFineOnce(key, d, fine);
    /* لو الغرامة اتكتبت خلاص، بنعرض المبلغ المسجّل — مش بنعيد حسابه من الرصيد الجديد */
    var shownFine = (typeof d.fineAmount === 'number' && d.fineFor) ? d.fineAmount : fine;
    box.className = 'note err';
    box.innerHTML = '<b>الشغل الجديد موقوف لحد ما تسدد</b><br>' +
      'عليك ' + money(st.debt) + ' عمولة، والحد ' + money(st.cap) + '، والمهلة عدّت.<br>' +
      'اتضافت غرامة ' + money(shownFine) + ' (' + cfgNum('finePct', 20) + '٪ من المبلغ، بحد أدنى ٢٠ جنيه) مرة واحدة.<br>' +
      'الشغل اللي في إيدك بيكمل عادي. الدفع: حوّل على فودافون كاش ' + (vodaNumber() || '(الرقم لسه مش متحدد)') + ' وارفع صورة التحويل من «أرباحي».';
  }).catch(function(){});
}

/* ======================= ٦ب) طلبات العروض للفني ======================= */
function loadRequests(){
  var box = $('#reqBox'), host = $('#reqList');
  if(!box || !host || !S.user) return;
  var now = Date.now();
  fb.db.collection('techs').doc(S.user.uid).get().then(function(ts){
    var zones = (ts.exists && ts.data().zoneKeys) || [];
    if(!zones.length){ zones = (S.profile && S.profile.zoneKeys) || []; }
    if(!zones.length){ box.hidden = true; return null; }
    /* استعلام لكل منطقة بيشتغل فيها الفني — القواعد على السيرفر بترفض أي طلب بره مناطق */
    return Promise.all(zones.slice(0, 12).map(function(z){
      return fb.db.collection('requests').where('status','==','open').where('zone','==',z).limit(20).get()
        .catch(function(){ return null; });
    })).then(function(snaps){
      var seen = {}, rows = [];
      (snaps || []).forEach(function(s){
        if(!s) return;
        s.forEach(function(d){ if(!seen[d.id]){ seen[d.id] = 1; rows.push({ id:d.id, d:d.data() }); } });
      });
      var mine = (S.profile && S.profile.trades) || [];
      rows = rows.filter(function(r){
        var exp = r.d.expiresAt && r.d.expiresAt.seconds ? r.d.expiresAt.seconds * 1000 : 0;
        if(exp && exp < now) return false;
        if(mine.length && r.d.trade && mine.indexOf(r.d.trade) < 0 && mine.indexOf(TRADE_LABEL[r.d.trade]) < 0) return false;
        return true;
      });
      if(!rows.length){ box.hidden = true; return; }
      box.hidden = false;
      host.innerHTML = rows.map(function(r){
        var left = r.d.expiresAt && r.d.expiresAt.seconds ? Math.max(0, Math.round((r.d.expiresAt.seconds * 1000 - now) / 60000)) : null;
        /* علامة تفرّق الطلبات المتشابهة: رقم قصير ووقت ما اتحط */
        var placedAt = r.d.createdAt && r.d.createdAt.seconds ? new Date(r.d.createdAt.seconds * 1000) : null;
        var placed = placedAt ? (String(placedAt.getHours()).padStart(2,'0') + ':' + String(placedAt.getMinutes()).padStart(2,'0')) : '';
        return '<article class="job" data-req="' + esc(r.id) + '">' +
          '<header><b>' + esc(TRADE_LABEL[r.d.trade] || r.d.trade || 'شغل') + '</b>' +
          '<span class="badge open">طلب عروض</span>' +
          '<span class="meta">SN-' + esc(String(r.id).slice(-6).toUpperCase()) + '</span>' +
          (placed ? '<span class="meta">اتحط ' + ar(placed) + '</span>' : '') +
          (left != null ? '<span class="meta">فاضل ' + ar(left) + ' دقيقة</span>' : '') + '</header>' +
          '<dl><div><dt>المشكلة</dt><dd>' + esc(r.d.problem || '—') + '</dd></div>' +
          '<div><dt>المنطقة</dt><dd>' + esc(r.d.zone || '') + '</dd></div></dl>' +
          '<div class="actions">' + ((window.__sentOffers||{})[r.id] ? '<button class="btn btn-ghost btn-sm" type="button" disabled>اتبعت العرض ✓ مستني رد الزبون</button>' : '<button class="btn btn-gold btn-sm" type="button" data-offer="' + esc(r.id) + '">ابعت عرض</button>') + '</div>' +
          '</article>';
      }).join('');
      $$('[data-offer]', host).forEach(function(b){
        b.addEventListener('click', async function(){
          var id = b.getAttribute('data-offer');
          var v = await askAmount('عرضك المبدئي', 'السعر اللي تقدر تعمله. الزبون بيقارن العروض ويختار، والسعر النهائي بيتفق عليه بعد كده.', null, minPrice());
          if(v === null) return;
          busy(b, true, 'بنبعت…');
          var myUid = S.user.uid;
          var already = await fb.db.collection('requests').doc(id).collection('offers').doc(myUid).get().catch(function(){ return null; });
          if(already && already.exists){ busy(b, false); toast('انت بعت عرض على الطلب ده قبل كده — مستني رد الزبون.'); return; }
          fb.db.collection('requests').doc(id).collection('offers').doc(myUid).set({
            techUid: myUid,
            techName: (S.profile && S.profile.name) || '',
            price: v,
            at: firebase.firestore.FieldValue.serverTimestamp()
          }).then(function(){ window.__sentOffers = window.__sentOffers || {}; window.__sentOffers[id] = 1; toast('عرضك وصل للزبون'); loadRequests(); })
            .catch(function(e){ busy(b, false); var c = (e && e.code) || ''; var why = c === 'permission-denied' ? ' — الطلب اتقفل أو مش متاح لك دلوقتي (عدّت مدته أو اتغيرت حالته)' : (c === 'unavailable' ? ' — النت فصل. جرّب تاني.' : ''); toast('العرض ما اتبعتش' + why + '.'); });
        });
      });
    });
  }).catch(function(){ box.hidden = true; });
}

function loadMine(){
  var host = $('#mineList');
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  /* تحديث حيّ على «شغلي» كمان: الكارت المفتوح لازم يشوف تغيّر المستند من غير ريفريش */
  if(S.live.mine){ try{ S.live.mine(); }catch(e){} }
  S.live.mine = fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(50).onSnapshot(function(snap){
      var rows = [];
      snap.forEach(function(doc){ rows.push({ id: doc.id, d: doc.data() }); });
      rows.sort(function(a, b){
        var ta = a.d.acceptedAt && a.d.acceptedAt.seconds ? a.d.acceptedAt.seconds : 0;
        var tb = b.d.acceptedAt && b.d.acceptedAt.seconds ? b.d.acceptedAt.seconds : 0;
        return tb - ta;
      });
      if(!rows.length){
        host.innerHTML = '<p class="empty"><span class="big">📋</span>لسه مفيش شغل مقبول.<br><small>أول ما تقبل طلب، هيظهر هنا ببيانات الزبون.</small></p>';
        return;
      }
      /* بنجيب بيانات التواصل من الـ subcollection بعد القبول بس */
      return Promise.all(rows.map(function(r){
        return fb.db.collection('jobs').doc(r.id).collection('private').doc('contact').get()
          .then(function(c){
            if(c.exists){
              var ct = c.data();
              r.d.customerPhone = ct.phone || '';
              r.d.address = ct.address || '';
              r.d.forName = ct.forName || '';
              r.d.forRelation = ct.forRelation || '';
              r.d.bookerName = ct.bookerName || '';
              r.d.bookerPhone = ct.bookerPhone || '';
            }
            return r;
          })
          .catch(function(){ return r; });
      })).then(function(full){
        S.mineRows = full;
        host.innerHTML = full.map(function(r){ return jobCardTech(r, { accepted:true }); }).join('');
        bindJobActions(host);
        hydrateWorkPhotos(host, full);
        /* حالة الضمان وطلبات الرجوع تظهر في «شغلي» نفسها، مش في «أرباحي» بس */
        hydrateWarranty(host, full, 'tech');
        syncTechLive(full);
      });
    }, function(e){
      host.innerHTML = '<p class="empty">مش قادرين نتابع شغلك دلوقتي' + (e && e.code ? ' (' + esc(e.code) + ')' : '') + ').</p>';
    });
}

/* ---------- القبول: معاملة واحدة، أول واحد بس بيكسب ---------- */
function acceptJob(id){
  var ref = fb.db.collection('jobs').doc(id);
  var p = S.profile;
  var phone = (S.contact && S.contact.phone) || '';
  /* البوابة بتقرا الدفتر كمان مش مستند الرقم بس: لو الدفتر بيقول عليه فلوس
     عدّت الحد، ميقدرش ياخد شغل حتى لو مستند الرقم لسه ما اتزامنش. */
  var key0 = (p && p.phoneKey) || '';
  return Promise.all([
    ledgerEntriesFor(key0, S.user.uid),
    key0 ? fb.db.collection('phones').doc(key0).get().catch(function(){ return null; }) : Promise.resolve(null)
  ]).then(function(r){
    var owedLedger = ledgerDebtOf(r[0], key0, S.user.uid);
    var owedPhone = (r[1] && r[1].exists) ? (Number((r[1].data() || {}).debt) || 0) : 0;
    /* بناخد الأعلى من الرقمين — لو أي واحد فيهم بيقول عليه فلوس عدّت الحد، ميقدرش يشتغل */
    if(Math.max(owedLedger, owedPhone) >= cfgNum('debtCap', 400)){ throw new Error('debt'); }
    return acceptJobTx(id, ref, p, phone);
  });
}

function acceptJobTx(id, ref, p, phone){
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(snap){
      if(!snap.exists){ throw new Error('gone'); }
      var d = snap.data();
      if(d.status !== 'open'){ throw new Error('taken'); }
      var slotId = d.slotId || '';
      if(!slotId){ throw new Error('noslot'); }
      /* قفل الميعاد: مستند واحد لكل (فني + يوم + فترة).
         بيتقرا ويتكتب في نفس المعاملة، فمستحيل طلبين ياخدوا نفس الميعاد. */
      var lockRef = fb.db.collection('slotLocks').doc(S.user.uid + '_' + slotId);
      return tx.get(lockRef).then(function(lock){
        if(lock.exists){ throw new Error('slot_taken'); }
        tx.set(lockRef, {
          uid: S.user.uid,
          slotId: slotId,
          lockKey: S.user.uid + '_' + slotId,
          jobId: id,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        tx.update(ref, {
          status: 'accepted',
          technicianUid: S.user.uid,
          technicianName: p.name || 'صنايعي',
          technicianPhone: phone,
          acceptedAt: firebase.firestore.FieldValue.serverTimestamp(),
          poolKeys: [],
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      });
    });
  });
}

function onAcceptClick(btn, id){
  var card = btn.closest('.job');
  busy(btn, true, 'بنقبل…');
  acceptJob(id).then(function(){
    toast('اتقبل. بيانات الزبون ظهرت في «شغلي»');
    /* الزبون يعرف إن فيه فني قبل — تنبيه عام من غير أي بيانات خاصة */
    fb.db.collection('jobs').doc(id).get().then(function(sn){
      if(sn.exists && sn.data().customerUid){
        pushNotify(sn.data().customerUid, 'صنايعي — فني قبل طلبك',
          'افتح التطبيق تشوف مين هيعمل الشغل وميعاده.', './app.html');
      }
    }).catch(function(){});
    loadFeed();
  }).catch(function(e){
    var msg = (e && e.message) || '';
    busy(btn, false);
    if(msg === 'taken' || msg === 'gone'){
      if(card){
        card.style.opacity = '.5';
        var n = document.createElement('p');
        n.className = 'note warn';
        n.textContent = 'الطلب ده اتاخد من فني تاني قبل ما تدوس. بنشيله من اللستة.';
        card.appendChild(n);
      }
      dismissJob(id);
      setTimeout(loadFeed, 1400);
      return;
    }
    if(msg === 'slot_taken'){
      var ns = document.createElement('p');
      ns.className = 'note warn';
      ns.textContent = 'عندك شغل في الميعاد ده بالفعل. كل ميعاد بياخد طلب واحد، اختار طلب في ميعاد تاني.';
      if(card) card.appendChild(ns);
      return;
    }
    if(msg === 'debt'){
      var nd = document.createElement('p');
      nd.className = 'note err';
      nd.textContent = 'عليك فلوس في الدفتر عدّت الحد — لازم تسدد قبل ما تاخد شغل جديد.';
      if(card) card.appendChild(nd);
      return;
    }
    if((e && e.code) === 'permission-denied'){
      var n2 = document.createElement('p');
      n2.className = 'note err';
      n2.textContent = 'مقدرناش نقبل الطلب ده. ممكن يكون بعيد عن مسافتك أو تخصصه مش من شغلك، أو عليك رصيد واقف.';
      if(card) card.appendChild(n2);
      return;
    }
    var n3 = document.createElement('p');
    n3.className = 'note err';
    n3.textContent = 'القبول ما كملش. جرّب تاني.';
    if(card) card.appendChild(n3);
  });
}

function markDone(btn, id){
  busy(btn, true, 'بنحفظ…');
  fb.db.collection('jobs').doc(id).update({
    status: 'done',
    doneAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    toast('تمام، الطلب اتقفل');
    pushJobCustomer(id, 'صنايعي — الشغل خلص', 'الفني قفل الطلب. افتح الموقع، راجع الشغل، وأكد المبلغ.');
    maintScheduleById(id);
    loadMine();
  }).catch(function(){
    busy(btn, false);
    toast('مقدرناش نقفل الطلب. جرّب تاني.');
  });
}

function bindJobActions(scope){
  $$('[data-chat]', scope).forEach(function(b){
    b.addEventListener('click', function(){ openChat(b.getAttribute('data-chat')); });
  });
  $$('[data-accept-pending]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-accept-pending');
      busy(b, true, 'بنقبل…');
      acceptPending(id).then(function(){
        toast('قبلت الطلب — بقى في «الشغل الجاي»');
        ntJobPing(id, 'صنايعي — الفني قبل طلبك', 'الفني قبل الطلب. افتح التطبيق وشوف التفاصيل.', 'white_check_mark');
        loadFeed(); loadMine();
      }).catch(function(e){
        busy(b, false);
        if(e && e.message === 'expired'){ toast('الوقت خلص والطلب رجع للزبون. مفيش حاجة عليك.'); loadFeed(); }
        else { toast('الطلب مش موجود دلوقتي.'); loadFeed(); }
      });
    });
  });
  $$('[data-refuse-pending]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-refuse-pending');
      busy(b, true, 'بنرجّعه…');
      releasePending(id, 'declined').then(function(){
        toast('رجّعناه للزبون يختار غيره — مفيش أي حاجة عليك');
        ntJobPing(id, 'صنايعي — الفني اعتذر', 'الفني اعتذر عن الطلب. اختار فني تاني من التطبيق.', 'x');
        loadFeed();
      }).catch(function(){ busy(b, false); toast('ما ظبطش، جرّب تاني.'); });
    });
  });
  $$('[data-rebook]', scope).forEach(function(b){
    b.addEventListener('click', function(){ rebookJob(b.getAttribute('data-rebook')); });
  });
  $$('[data-rebook-same]', scope).forEach(function(b){
    b.addEventListener('click', function(){ rebookSameTech(b.getAttribute('data-rebook-same')); });
  });
  $$('[data-accept]', scope).forEach(function(b){
    b.addEventListener('click', function(){ onAcceptClick(b, b.getAttribute('data-accept')); });
  });
  $$('[data-dismiss]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-dismiss');
      dismissJob(id);
      var card = b.closest('.job');
      if(card) card.remove();
      toast('شلناه من عندك. باقي الصنايعية لسه بيشوفوه.');
    });
  });
  $$('[data-done]', scope).forEach(function(b){
    b.addEventListener('click', function(){ markDone(b, b.getAttribute('data-done')); });
  });
  $$('[data-quote]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-quote');
      var v = await askAmount('السعر اللي هتقوله للزبون', 'الزبون لازم يوافق قبل ما تبدأ.', null, minPrice());
      if(v === null) return;
      if(v < minPrice()){ toast('أقل سعر مسموح ' + money(minPrice())); return; }
      busy(b, true, 'بنبعت…');
      quoteJob(id, v).then(function(){ toast('السعر اتبعت للزبون'); loadMine(); })
        .catch(function(){ busy(b, false); toast('السعر ما اتبعتش.'); });
    });
  });
  $$('[data-unpaid]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-unpaid');
      var why = await askText('الزبون مادفعش', 'الطلب هيروح للمالك يفصل. اكتب اللي حصل بالظبط.', 'اللي حصل');
      if(why === null) return;
      busy(b, true, 'بنبعت…');
      fb.db.collection('jobs').doc(id).update({
        disputed: true, disputeReason: why, disputedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function(){ toast('اتسجل — المالك هيراجع'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما اتحفظش.'); });
    });
  });
  $$('[data-way]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-way');
      busy(b, true, '…');
      fb.db.collection('jobs').doc(id).update({
        onTheWay: true,
        onTheWayAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function(){ toast('اتسجل إنك في الطريق — الزبون مش هيلغي مجاناً من هنا'); repaintJob(id, { onTheWay:true }, 'tech'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما اتحفظش.'); });
    });
  });
  $$('[data-loc-stop]', scope).forEach(function(b){
    b.addEventListener('click', function(){ stopLiveWatch(false); });
  });
  $$('[data-price-complaint]', scope).forEach(function(b){
    b.addEventListener('click', function(){ priceComplaint(b.getAttribute('data-price-complaint'), null, null); });
  });
  $$('[data-inspected]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      markInspected(b.getAttribute('data-inspected')).then(function(){ toast('اتسجل إنك كشفت — ابعت السعر النهائي'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-tech-cancel]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-tech-cancel');
      var fee = cfgNum('cancelFeeTech', 50);
      var why = await askText('تلغي الطلب اللي قبلته؟',
        'لو أكدت الإلغاء، بيتحسب عليك ' + money(fee) + ' على حسابك، والطلب بيرجع للسوق والزبون يدور على فني تاني. اكتب السبب.',
        'سبب الإلغاء (إجباري)');
      if(why === null) return;
      why = String(why).trim();
      if(!why){ toast('اكتب سبب الإلغاء.'); return; }
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      busy(b, true, 'بنلغي…');
      /* بنقرا الطلب الأول عشان نعرف ميعاده ونفكّه — الطلب الملغي ميفضلش واخد الميعاد */
      var jobData = null;
      fb.db.collection('jobs').doc(id).get().then(function(snap){
        jobData = snap && snap.exists ? snap.data() : null;
        return fb.db.collection('jobs').doc(id).update({
          status: 'cancelled', cancelBy: 'technician', cancelReason: why.slice(0, 200),
          cancelledAt: ts, poolKeys: [], updatedAt: ts
        });
      }).then(function(){
        return releaseSlotLock(jobData);
      }).then(function(){
        /* الغرامة بتتجمع: كل إلغاء بغرامته. زمان كانت بتتكتب فوق القديمة،
           فالفني كان يقدر يلغي كذا مرة بـ٥٠ جنيه بس. */
        return fb.db.collection('users').doc(S.user.uid).get().then(function(snap){
          var now = snap.exists ? (Number(snap.data().cancelFeeDue) || 0) : 0;
          return fb.db.collection('users').doc(S.user.uid).update({
            cancelFeeDue: now + fee, cancelFeeJobId: id, cancelFeeAt: ts
          });
        });
      }).then(function(){
        toast('الطلب اتلغى، واتحسب عليك ' + money(fee));
        /* البروفايل في الصفحة لسه فيه الغرامة القديمة — بنقراه من السيرفر
           عشان البكرة الحمرا و«أرباحي» يقولوا الرقم الصح على طول */
        return loadProfile(S.user.uid).then(function(){
          renderTechShell();
          loadMine();
          loadMoney();
          /* لو الغرامة وصلت بيه للسقف، بنفتح له مهلة السداد (٣ أيام) وبنحذّره —
             نفس مسار العمولة بالظبط، عشان القاعدة واحدة في القواعد والتطبيق */
          var key = S.profile && S.profile.phoneKey;
          var capNow = cfgNum('debtCap', 400);
          var feeNow = Number(S.profile && S.profile.cancelFeeDue) || 0;
          if(key && feeNow > 0){
            return fb.db.collection('phones').doc(key).get().then(function(ps){
              var pd = ps.exists ? ps.data() : {};
              var debtNow = typeof pd.debt === 'number' ? pd.debt : 0;
              if(debtNow + feeNow >= capNow && !pd.warnedAt){
                return fb.db.collection('phones').doc(key).update({
                  warnedAt: firebase.firestore.FieldValue.serverTimestamp(),
                  warnCount: (typeof pd.warnCount === 'number' ? pd.warnCount : 0) + 1
                }).catch(function(){});
              }
            }).catch(function(){});
          }
        });
      }).catch(function(){ busy(b, false); toast('الإلغاء ما كملش. جرّب تاني.'); });
    });
  });
  $$('[data-final-send]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-final-send');
      var v = await askAmount('السعر النهائي اللي هتقوله للزبون',
        'بعد ما كشفت وحددت المشكلة. الزبون لازم يوافق قبل ما تبدأ، ورقمه بيتفتح على الموافقة دي.', null, minPrice());
      if(v === null) return;
      if(v < minPrice()){ toast('أقل سعر مسموح ' + money(minPrice())); return; }
      busy(b, true, 'بنبعت…');
      sendFinalPrice(id, v).then(function(){ toast('السعر النهائي اتبعت للزبون'); loadMine(); })
        .catch(function(){ busy(b, false); toast('السعر ما اتبعتش.'); });
    });
  });
  /* ===== التفاوض على السعر: رد الفني ===== */
  $$('[data-nego-take]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-nego-take');
      var price = Number(b.getAttribute('data-price')) || 0;
      busy(b, true, '…');
      negoAcceptCust(id, price).then(function(){ toast('وافقت على ' + money(price) + ' — الشغل يبدأ'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-nego-counter]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-nego-counter');
      var v = await askAmount('رقمك انت', 'اقترح رقم بينك وبين اللي الزبون طلبه. لو عدّت المهلة، السعر بيتحدد على نص الفرق.', null, minPrice());
      if(v === null) return;
      if(v < minPrice()){ toast('أقل سعر مسموح ' + money(minPrice())); return; }
      busy(b, true, '…');
      negoCounter(id, v).then(function(){ toast('رقمك راح للزبون'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-nego-ok]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-nego-ok');
      busy(b, true, '…');
      var row = (S.mineRows || []).filter(function(r){ return r.id === id; })[0] || {};
      jobRef(id).update({
        status: 'agreed',
        /* نفس شرط القواعد: عدّاد الدورات لازم يزيد مع قبول الفني للسعر المحدد */
        negoRev: (Number((row.d || {}).negoRev) || 0) + 1,
        negoClosedAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function(){ toast('تمام — السعر اتقفل والشغل يبدأ'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-nego-refuse]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      if(!window.confirm('هتسيب الطلب للزبون يختار فني تاني. تكمل؟')) return;
      busy(b, true, '…');
      negoRefuseSettled(b.getAttribute('data-nego-refuse')).then(function(){ toast('الطلب رجع للسوق'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-parts]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      goForParts(b.getAttribute('data-parts')).then(function(){ toast('الزبون شايفك نازل تجيب قطع الغيار'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-workstart]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      startWork(b.getAttribute('data-workstart')).then(function(){ toast('تمام، الشغل بدأ'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-close-job]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var cid = b.getAttribute('data-close-job');
      busy(b, true, '…');
      /* صورة «بعد» قبل القفل: مش بنمنع القفل، بس بنسأله مرة — الصورة بتحمي
         الفني نفسه لو الزبون قال إن الشغل ناقص. */
      var ask = window.WORK
        ? jobPhotoConsent(cid).then(function(on){ return on ? WORK.jobPhotos(fb.db, cid) : null; }).catch(function(){ return null; })
        : Promise.resolve(null);
      ask.then(function(ph){
        /* لو الزبون مقلش صور، مفيش سؤال ولا تحذير خالص */
        if(ph && !(ph.after && ph.after.data)){
          if(!window.confirm('مفيش صورة بعد الشغل. الصورة بتحمي انت والزبون لو حصل خلاف. تقفل من غير صورة؟')){
            busy(b, false);
            var box = document.querySelector('[data-workphotos="' + cid + '"]');
            if(box && box.scrollIntoView){ box.scrollIntoView({ block:'center', behavior:'smooth' }); }
            return;
          }
        }
        closeJob(cid).then(function(){ toast('الطلب اتقفل على السعر المتفق عليه'); loadMine(); })
          .catch(function(){ busy(b, false); toast('ما كملش.'); });
      });
    });
  });
  $$('[data-start]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      startJob(b.getAttribute('data-start')).then(function(){ toast('تمام، الشغل بدأ'); repaintJob(b.getAttribute('data-start'), { status:'in_progress' }, 'tech'); loadMine(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-finish]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-finish');
      var capNow = 0;
      try{ var sn = await jobRef(id).get(); var dd = sn.data() || {};
           capNow = (Number(dd.price) || 0) + (Number(dd.extrasApproved) || 0); }catch(e){}
      var hintFin = 'مش أقل من ' + money(minPrice()) + '. الزبون بيسجل اللي دفعه، والاتنين لازم يتطابقوا.'
        + (capNow > 0 ? (' أقصى مبلغ وافق عليه الزبون ' + money(capNow) + '.') : '');
      var v = await askAmount('المبلغ النهائي اللي هتقبضه', hintFin);
      if(v === null) return;
      if(v < minPrice()){ toast('أقل مبلغ مسموح ' + money(minPrice())); return; }
      busy(b, true, 'بنحفظ…');
      finishJob(id, v).then(function(){ toast('المبلغ النهائي اتسجل — مستني الزبون يأكد'); loadMine(); })
        .catch(function(err){ busy(b, false);
          /* الرسالة الخاصة بالسقف بتفضل ظاهرة، مش رسالة عامة تغطيها */
          if(!err || (err.message !== 'over' && err.message !== 'low')) toast('ما كملش.'); });
    });
  });
  $$('[data-final-ok]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      acceptFinalPrice(b.getAttribute('data-final-ok')).then(function(){ toast('وافقت على السعر النهائي — رقمك بقى مع الفني'); loadCustJobs(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-approve]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      approvePrice(b.getAttribute('data-approve')).then(function(){ toast('وافقت على السعر'); repaintJob(b.getAttribute('data-approve'), { status:'approved' }, 'cust'); loadCustJobs(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-nego]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-nego');
      var row = custRow(id) || {};
      var cur = Number(row.price) || 0;
      var ask = window.prompt('اكتب السعر اللي انت شايفه مناسب (جنيه). الفني قال ' + cur + ' جنيه.', String(Math.max(0, Math.round(cur * 0.85))));
      if(ask === null){ return; }
      var num = Math.round(Number(String(ask).replace(/[^0-9.]/g, '')));
      if(!num || num < cfgNum('minJobPrice', 150)){
        toast('أقل سعر ممكن ' + money(cfgNum('minJobPrice', 150)) + '.');
        return;
      }
      busy(b, true, '…');
      negoAsk(id, num).then(function(){
        toast('طلبك راح للفني — لو وافق أو اقترح رقم هتشوفه هنا');
        loadCustJobs();
      }).catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  $$('[data-reject]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      busy(b, true, '…');
      rejectPrice(b.getAttribute('data-reject')).then(function(){ toast('بلّغنا الفني إنك مش موافق على السعر'); loadCustJobs(); })
        .catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
  /* إضافة قطعة: خانة اسم وسعر جوه الكارت نفسه */
  $$('[data-extra-add]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-extra-add');
      var card = b.closest('.job');
      if(!card || card.querySelector('.extraform')) return;
      var form = document.createElement('div');
      form.className = 'extraform';
      form.style.marginTop = '8px';
      form.innerHTML = '<input class="exn" type="text" placeholder="اسم القطعة أو الخامة" style="max-width:180px">' +
        '<input class="exp" type="text" inputmode="numeric" placeholder="السعر" style="max-width:90px">' +
        '<button class="btn btn-gold btn-sm" type="button" data-extra-save="' + id + '">أضف</button>';
      (card.querySelector('.actions') || card).appendChild(form);
      form.querySelector('[data-extra-save]').addEventListener('click', function(){
        addExtraLine(id, form.querySelector('[data-extra-save]'), form);
      });
    });
  });
  $$('[data-extra-save]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-extra-save');
      var form = b.closest('.extraform');
      if(!form) return;
      var name = String(form.querySelector('.exn').value || '').trim();
      var price = Math.round(Number(String(form.querySelector('.exp').value || '').replace(/[^0-9]/g, '')));
      if(name.length < 2){ toast('اكتب اسم القطعة.'); return; }
      if(!price || price < 1){ toast('اكتب سعر القطعة.'); return; }
      busy(b, true, '…');
      fb.db.collection('jobs').doc(id).collection('extras').add({
        name: name.slice(0, 60), price: price, by: S.user.uid, approvedBy: '',
        at: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function(){
        toast('القطعة اتبعتت للزبون يواق عليها');
        loadMine();
      }).catch(function(){ busy(b, false); toast('ما اتحفظتش.'); });
    });
  });
  $$('[data-extra-ok]', scope).forEach(function(b){
    b.addEventListener('click', function(){
      var v = b.getAttribute('data-extra-ok').split('|');
      busy(b, true, '…');
      fb.db.collection('jobs').doc(v[0]).collection('extras').doc(v[1]).update({
        approvedBy: S.user.uid
      }).then(function(){ toast('وافقت على القطعة'); loadCustJobs(); })
        .catch(function(){ busy(b, false); toast('ما اتحفظتش.'); });
    });
  });
  $$('[data-paid]', scope).forEach(function(b){
    b.addEventListener('click', async function(){
      var id = b.getAttribute('data-paid');
      var job = null;
      for(var i = 0; i < (S.custRows || []).length; i++){ if(S.custRows[i].id === id){ job = S.custRows[i]; } }
      var fin = job && job.d.finalAmount ? job.d.finalAmount : 0;
      /* هدية الزبون: اللي بيتدفع = السعر النهائي ناقص الخصم، والفني مش عليه عمولة */
      var giftDisc = job && Number(job.d.giftDiscount) ? Number(job.d.giftDiscount) : 0;
      var due = Math.max(0, fin - giftDisc);
      var v = await askAmount('انت دفعت كام؟',
        (giftDisc > 0 ? ('عليك هدية: خصم ' + ar(giftDisc) + ' جنيه من ' + ar(fin) + '، فاللي بتدفعه ' + ar(due) + ' جنيه. ') : ('الفني سجل ' + ar(fin) + ' جنيه. '))
        + 'لو المبلغ مختلف، اكتب اللي دفعته فعلاً والطلب هيفضل مفتوح لحد ما يتظبط.', due);
      if(v === null) return;
      var agreedNow = job ? ((Number(job.d.price) || 0) + (Number(job.d.extrasApproved) || 0)) : due;
      if(v > agreedNow + priceTolerance(agreedNow)){ showPriceStrip(id, v, agreedNow); }
      busy(b, true, 'بنحفظ…');
      confirmPaid(id, v, due).then(function(){
        /* لو المبلغ مش مطابق، الطلب بيفضل مفتوح — والتوست لوحده بيطير في ٣ ثواني،
           فالزبون بيلاقي الطلب مفتوح ومش فاهم ليه. بنسيب السبب مكتوب في كارت الطلب. */
        toast(v === due ? 'تم التأكيد — الطلب اتقفل' : 'المبلغ مش زي اللي الفني سجله — الطلب فاضل مفتوح، والسبب مكتوب في الطلب');
        loadCustJobs();
      }).catch(function(){ busy(b, false); toast('ما كملش.'); });
    });
  });
}

/* ======================= ١٠ب) تحذير السعر ======================= */
/* التحذير مش بيمنع: الزبون بيكمّل عادي، بس بيعرف إن اللي هيرجعله هو المسجل. */
function priceTolerance(agreed){ return Math.max(50, Math.round(agreed * 0.10)); }

function showPriceStrip(jobId, paid, agreed){
  var old = document.getElementById('priceStrip');
  if(old) old.remove();
  var bar = document.createElement('div');
  bar.id = 'priceStrip';
  bar.className = 'pstrip';
  bar.innerHTML = '<span class="pico" aria-hidden="true">⚠</span>' +
    '<span class="ptxt">انت دفعت ' + money(paid) + ' والسعر المسجل ' + money(agreed) + '. لو حصلت مشكلة، اللي هيرجعلك هو المسجل بس.</span>' +
    '<button type="button" class="plink" id="pstripGo">اضغط هنا</button>' +
    '<button type="button" class="pclose" id="pstripX" aria-label="اقفل">×</button>';
  document.body.appendChild(bar);
  document.getElementById('pstripX').addEventListener('click', function(){ bar.remove(); });
  document.getElementById('pstripGo').addEventListener('click', function(){
    priceComplaint(jobId, paid, agreed);
  });
}

async function priceComplaint(jobId, paid, agreed){
  var job = null;
  for(var i = 0; i < (S.custRows || []).length; i++){ if(S.custRows[i].id === jobId){ job = S.custRows[i]; } }
  var agreedNow = agreed != null ? agreed : (job ? ((Number(job.d.price) || 0) + (Number(job.d.extrasApproved) || 0)) : 0);
  var hint = 'اكتب اللي حصل بالظبط. الشكوى بتروح للمالك على طول، والفني مش بيشوفها.';
  if(paid != null) hint = 'انت قلت إنك دفعت ' + money(paid) + ' والسعر المسجل ' + money(agreedNow) + '. ' + hint;
  var why = await askText('شكوى عن السعر', hint, 'اللي حصل');
  if(why === null) return;
  var who = (S.profile && S.profile.name) || '';
  var ph = (S.contact && S.contact.phone) || '';
  fb.db.collection('complaints').add({
    order: jobId || '',
    what: ('شكوى عن السعر — ' + clean(why)).slice(0, 1500),
    name: who.slice(0, 60),
    phone: ph,
    photos: [], videos: [],
    status: 'new',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    toast('وصلتنا الشكوى — المالك هيراجعها');
    var bar = document.getElementById('priceStrip');
    if(bar) bar.remove();
  }).catch(function(){ toast('الشكوى ما اتبعتتش. جرّب تاني.'); });
}

/* ======================= ١١) واجهة الزبون ======================= */
var OWNER_TAB = 'ov';
function custTabs(){
  var t = S.tab.customer;
  if(['jobs','profile','owner'].indexOf(t) < 0){ t = 'jobs'; S.tab.customer = 'jobs'; }
  $$('#vCust .tabs button').forEach(function(b){
    b.setAttribute('aria-selected', b.getAttribute('data-tab') === t ? 'true' : 'false');
  });
  show($('#paneJobs'), t === 'jobs');
  show($('#paneCustProfile'), t === 'profile');
  show($('#paneOwner'), t === 'owner');
  if(t === 'jobs'){ loadCustJobs(); paintGifts(); }
  /* بنعيد رسم سطر الغرامة بس — مش renderCustShell، لأنها بتنادي custTabs
     وده كان بيعمل استدعاء متكرر بلا نهاية ويخلي الحفظ يقول «ما كملش» بعد ما ينجح. */
  if(t === 'profile'){ fillCustForm(); paintCustFeeNote(); }
  /* اللوحة بتفتح على التاب اللي كان مفتوح — مش على أول تاب كل مرة */
  if(t === 'owner'){ openOwnerPanel(); }
}


/* ======================= لوحة المالك: البوابة =======================
   اللوحة واحدة في التطبيق، والموقع بيفتحها من هنا كمان (app.html#owner).
   البوابة (حساب المالك + رقم سري من ٦ أرقام) بتحميها من الاتجاهين: الرقم
   بيتحقق من config/owner بنفس التشفير اللي الموقع بيستخدمه، والقفل بعد ٥
   محاولات غلط زي ما هو. الفتح بيفضل للتاب الحالي ١٢ ساعة بس. */
function ownerGateMsgShow(m){
  var e = document.getElementById('ownerGateMsg');
  if(!e) return;
  e.textContent = m || '';
  e.hidden = !m;
}
function openOwnerPanel(){
  var gate = document.getElementById('ownerGateWrap');
  var body = document.getElementById('ownerBody');
  if(ownerGate && ownerGate.unlocked()){
    show(gate, false);
    show(body, true);
    ownerTabShow(OWNER_TAB || 'ov');
    bindOwnerGateReset();
    return;
  }
  show(gate, true);
  show(body, false);
  bindOwnerGate();
  var intro = document.getElementById('ownerGateIntro');
  var btn = document.getElementById('ownerGateBtn');
  if(btn){ btn.disabled = false; }
  ownerGateMsgShow('');
  fb.db.collection('config').doc('owner').get().then(function(snap){
    if(!snap.exists){
      if(intro){ intro.textContent = 'مفيش بوابة متسجلة لسه. افتح اللوحة من الموقع مرة واحدة واختار رقمك السري.'; }
      if(btn){ btn.disabled = true; }
      return;
    }
    var d = snap.data() || {};
    if(intro){ intro.textContent = 'اكتب الرقم السري بتاع لوحة المالك.'; }
    if(d.lockedUntil && d.lockedUntil.toMillis && d.lockedUntil.toMillis() > Date.now()){
      var mins = Math.ceil((d.lockedUntil.toMillis() - Date.now()) / 60000);
      if(intro){ intro.textContent = 'الرقم اتكتب غلط كذا مرة. جرّب تاني بعد ' + ar(mins) + ' دقيقة.'; }
      if(btn){ btn.disabled = true; }
    }
  }).catch(function(){});
}
function bindOwnerGate(){
  var btn = document.getElementById('ownerGateBtn');
  var inp = document.getElementById('ownerCode');
  if(!btn || btn.getAttribute('data-bound')) return;
  btn.setAttribute('data-bound', '1');
  function submit(){
    var code = ownerGate.digits(inp ? inp.value : '');
    if(code.length !== 6){ ownerGateMsgShow('اكتب ٦ أرقام.'); return; }
    busy(btn, true, 'ثانية…');
    fb.db.collection('config').doc('owner').get().then(function(snap){
      if(!snap.exists){ busy(btn, false); ownerGateMsgShow('مفيش بوابة متسجلة.'); return; }
      var d = snap.data() || {};
      if(d.lockedUntil && d.lockedUntil.toMillis && d.lockedUntil.toMillis() > Date.now()){
        busy(btn, false);
        ownerGateMsgShow('مقفولة مؤقتاً. جرّب بعد شوية.');
        return;
      }
      return ownerGate.hash(d.salt || '', code).then(function(h){
        if(h === d.codeHash){
          return fb.db.collection('config').doc('owner')
            .update({ fails: 0, updatedAt: firebase.firestore.FieldValue.serverTimestamp() })
            .catch(function(){})
            .then(function(){
              ownerGate.mark();
              busy(btn, false);
              ownerGateMsgShow('');
              if(inp){ inp.value = ''; }
              openOwnerPanel();
            });
        }
        var fails = (typeof d.fails === 'number' ? d.fails : 0) + 1;
        var patch = { fails: fails, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
        var text = 'الرقم غلط.';
        if(fails >= 5){
          patch.fails = 0;
          patch.lockedUntil = new Date(Date.now() + 15 * 60000);
          text = 'الرقم اتكتب غلط ٥ مرات. البوابة مقفولة ربع ساعة.';
        }
        return fb.db.collection('config').doc('owner').update(patch).catch(function(){}).then(function(){
          busy(btn, false);
          ownerGateMsgShow(text);
          if(inp){ inp.value = ''; }
        });
      });
    }).catch(function(e){
      busy(btn, false);
      ownerGateMsgShow('حصلت مشكلة' + (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني.');
    });
  }
  btn.addEventListener('click', submit);
  if(inp){ inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ submit(); } }); }
}

/* لوحة المالك: طلبات الإلغاء اللي محتاجة قرار */
function loadOwnerCancels(){
  var host = $('#ownerCancelList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('cancelRequest', '!=', null).limit(50).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() }); });
    if(!rows.length){
      host.innerHTML = '<p class="empty">مفيش طلبات إلغاء محتاجة قرار.</p>';
      return;
    }
    host.innerHTML = rows.map(function(r){
      var cr = r.d.cancelRequest || {};
      return '<article class="job"><header><b>' + esc(r.d.name || 'زبون') + '</b>' +
        '<span class="badge open">طلب إلغاء</span></header>' +
        '<dl><div><dt>السبب</dt><dd>' + esc(cr.reason || '—') + '</dd></div>' +
        '<div><dt>الحالة</dt><dd>' + esc(STATUS_LABEL[r.d.status] || r.d.status) + '</dd></div></dl>' +
        '<div class="actions">' +
        '<button class="btn btn-red btn-sm" type="button" data-okcancel="' + r.id + '">وافق على الإلغاء</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-nocancel="' + r.id + '">ارفض</button>' +
        '</div></article>';
    }).join('');
    $$('[data-okcancel]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-okcancel');
        var row = rows.filter(function(r){ return r.id === id; })[0];
        var cuid = row && row.d.customerUid;
        busy(b, true, '…');
        var ts = firebase.firestore.FieldValue.serverTimestamp();
        fb.db.collection('jobs').doc(id).update({
          status: 'cancelled', cancelReason: (row.d.cancelRequest || {}).reason || 'إلغاء',
          cancelledAt: ts, poolKeys: [], updatedAt: ts
        }).then(function(){
          if(cuid){ return fb.db.collection('users').doc(cuid).update({ cancelFeeDue: 0 }).catch(function(){}); }
        }).then(function(){ toast('الطلب اتلغى'); loadOwnerCancels(); })
          .catch(function(){ busy(b, false); toast('ما كملش.'); });
      });
    });
    $$('[data-nocancel]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-nocancel');
        busy(b, true, '…');
        fb.db.collection('jobs').doc(id).update({
          cancelRequest: firebase.firestore.FieldValue.delete(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function(){ toast('رفضت الإلغاء'); loadOwnerCancels(); })
          .catch(function(){ busy(b, false); toast('ما كملش.'); });
      });
    });
  }).catch(function(){
    host.innerHTML = '<p class="empty">مش قادرين نجيب الطلبات دلوقتي.</p>';
  });
}

/* نزاعات «مادفعش» */
function loadOwnerDisputes(){
  var host = $('#ownerDisputeList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('disputed', '==', true).limit(50).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش نزاعات مفتوحة.</p>'; return; }
    host.innerHTML = rows.map(function(r){
      return '<article class="job"><header><b>' + esc(r.d.customerName || 'زبون') + '</b>' +
        '<span class="badge err">مادفعش</span></header>' +
        '<dl><div><dt>اللي حصل</dt><dd>' + esc(r.d.disputeReason || '—') + '</dd></div>' +
        '<div><dt>المبلغ</dt><dd>' + money(r.d.finalAmount || 0) + '</dd></div></dl>' +
        '<div class="actions">' +
        '<button class="btn btn-red btn-sm" type="button" data-disputeblock="' + r.id + '">أيّد الفني وأوقف الزبون</button>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-disputeclear="' + r.id + '">اقفل النزاع</button>' +
        '</div></article>';
    }).join('');
    $$('[data-disputeblock]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-disputeblock');
        var row = rows.filter(function(r){ return r.id === id; })[0];
        var cuid = row && row.d.customerUid;
        busy(b, true, '…');
        var p = cuid ? fb.db.collection('users').doc(cuid).update({ disputeDue: true, disputeJobId: id }) : Promise.resolve();
        p.then(function(){ toast('الزبون اتوقف لحد ما النزاع يتحل'); loadOwnerDisputes(); })
         .catch(function(){ busy(b, false); toast('ما كملش.'); });
      });
    });
    $$('[data-disputeclear]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-disputeclear');
        var row = rows.filter(function(r){ return r.id === id; })[0];
        var cuid = row && row.d.customerUid;
        busy(b, true, '…');
        fb.db.collection('jobs').doc(id).update({
          disputed: firebase.firestore.FieldValue.delete(),
          updatedAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function(){
          return cuid ? fb.db.collection('users').doc(cuid).update({ disputeDue: false }).catch(function(){}) : null;
        }).then(function(){ toast('النزاع اتقفل'); loadOwnerDisputes(); })
          .catch(function(){ busy(b, false); toast('ما كملش.'); });
      });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب النزاعات دلوقتي.</p>'; });
}

/* فنيين مستنيين التفعيل + المفعّلين (عشان المالك يقدر يرجّع قراره) */
function loadOwnerPending(){
  var host = $('#ownerPendingList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('users').where('role', '==', 'technician').limit(100).get().then(function(snap){
    var pending = [], active = [];
    snap.forEach(function(d){
      var x = d.data();
      if((x.status || '') === 'pending'){ pending.push({ id: d.id, d: x }); }
      else if((x.status || '') === 'active'){ active.push({ id: d.id, d: x }); }
    });
    if(!pending.length && !active.length){ host.innerHTML = '<p class="empty">مفيش فنيين مستنيين.</p>'; return; }

    var pendHtml = pending.length ? pending.map(function(r){
      return '<article class="job" data-uid="' + esc(r.id) + '"><header><b>' + esc(r.d.name || 'فني') + '</b><span class="badge open">قيد المراجعة</span></header>' +
        '<div class="photobox" id="ph_' + esc(r.id) + '" style="margin:8px 0"></div>' +
        '<p class="note" id="why_' + esc(r.id) + '">بنتأكد من الصورة والبطاقة قبل التفعيل…</p>' +
        '<div class="actions">' +
          '<button class="btn btn-green btn-sm is-off" type="button" data-activate="' + r.id + '" disabled aria-describedby="why_' + r.id + '">فعّل الحساب</button>' +
          '<button class="btn btn-ghost btn-sm" type="button" data-locktech="' + r.id + '">اقفل الحساب</button>' +
        '</div></article>';
    }).join('') : '<p class="empty">مفيش فنيين مستنيين.</p>';

    var actHtml = active.length ? ('<h3 style="margin:18px 0 8px">مفعّلين دلوقت</h3>' + active.map(function(r){
      return '<article class="job" data-uid="' + esc(r.id) + '"><header><b>' + esc(r.d.name || 'فني') + '</b><span class="badge done">مفعّل</span></header>' +
        '<div class="actions"><button class="btn btn-ghost btn-sm" type="button" data-deactivate="' + r.id + '">أوقف التفعيل (رجّعه للمراجعة)</button></div></article>';
    }).join('')) : '';

    host.innerHTML = '<p class="note err" id="ownerPendingErr" hidden></p>' + pendHtml + actHtml;

    /* صورة الفني + بطاقته (البطاقة للمالك بس) قبل التفعيل */
    pending.forEach(function(r){
      var box = document.getElementById('ph_' + r.id);
      var btn = document.querySelector('[data-activate="' + r.id + '"]');
      var why = document.getElementById('why_' + r.id);
      Promise.all([
        fb.db.collection('techs').doc(r.id).get().catch(function(){ return null; }),
        fb.db.collection('users').doc(r.id).collection('private').doc('id').get().catch(function(){ return null; })
      ]).then(function(res){
        var photo = (res[0] && res[0].exists ? (res[0].data().photo || '') : '') || (r.u && r.u.photo) || '';
        var idp = res[1] && res[1].exists ? (res[1].data().photoData || '') : '';
        if(box){
          box.innerHTML = (photo ? '<img src="' + esc(photo) + '" alt="" style="width:72px;height:72px;object-fit:cover;border-radius:10px;margin-inline-end:8px">' : '<span class="badge err">مفيش سيلفي</span>') +
            (idp ? '<a class="btn btn-ghost btn-sm" href="' + esc(idp) + '" target="_blank" rel="noopener">بطاقة الرقم القومي</a>' : '<span class="badge err">مفيش بطاقة</span>');
        }
        var missing = [];
        if(!photo){ missing.push('صورة شخصية'); }
        if(!idp){ missing.push('صورة البطاقة'); }
        var ok = missing.length === 0;
        if(btn){
          btn.disabled = !ok;
          /* الحالة المقفولة لازم تبان مقفولة، والسبب مكتوب جنبها بالكلام */
          if(ok){ btn.classList.remove('is-off'); }
          else { btn.classList.add('is-off'); }
        }
        if(why){
          why.textContent = ok
            ? 'الصورة والبطاقة موجودين — راجعهم وبعدها فعّل الحساب.'
            : ('مش هينفع نفعّل قبل ما يبعت: ' + missing.join(' و') + '. لحد ما يبعتهم، «فعّل الحساب» مقفول.');
          why.className = 'note' + (ok ? '' : ' warn');
        }
      });
    });

    function showOwnerErr(msg){
      var box = document.getElementById('ownerPendingErr');
      if(!box) return;
      if(msg){ box.textContent = msg; box.hidden = false; } else { box.textContent = ''; box.hidden = true; }
    }
    function setStatus(uid, status, okMsg){
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      showOwnerErr('');
      return fb.db.collection('users').doc(uid).update({ status: status, updatedAt: ts })
        .then(function(){
          return fb.db.collection('techs').doc(uid).set({ status: status, updatedAt: ts }, { merge: true }).catch(function(){});
        })
        .then(function(){
          toast(okMsg);
          /* أول ما المالك يفعّل الفني، التنبيه بيوصله على موبايله — ده أول مرة يعرف إن حسابه شغال */
          if(status === 'active'){
            pushNotify(uid, 'صنايعي — حسابك اتفعّل', 'حسابك اتفعّل من الإدارة، وبقيت بتستلم طلبات في تخصصاتك. شغّل التنبيهات من التطبيق عشان الطلب يوصلك على طول.', './app.html');
          }
          loadOwnerPending();
        });
    }

    $$('[data-activate]', host).forEach(function(b){
      b.addEventListener('click', function(){
        busy(b, true, '…');
        setStatus(b.getAttribute('data-activate'), 'active', 'الحساب اتفعّل — الفني بقى بيستلم طلبات')
          .catch(function(e){ busy(b, false); showOwnerErr('ما كملش' + ((e && e.code) ? ' (' + e.code + ')' : '') + '. جرّب تاني، ولو اتكرر ابعتلنا الكود ده.'); });
      });
    });
    /* تراجع: المالك اللي فعّل حد بالغلط بيرجّعه قايمة المراجعة */
    $$('[data-deactivate]', host).forEach(function(b){
      b.addEventListener('click', function(){
        busy(b, true, '…');
        setStatus(b.getAttribute('data-deactivate'), 'pending', 'رجع لقايمة المراجعة')
          .catch(function(e){ busy(b, false); showOwnerErr('ما كملش' + ((e && e.code) ? ' (' + e.code + ')' : '') + '. جرّب تاني، ولو اتكرر ابعتلنا الكود ده.'); });
      });
    });
    $$('[data-locktech]', host).forEach(function(b){
      b.addEventListener('click', function(){
        busy(b, true, '…');
        setStatus(b.getAttribute('data-locktech'), 'blocked', 'الحساب اتقفل')
          .catch(function(e){ busy(b, false); showOwnerErr('ما كملش' + ((e && e.code) ? ' (' + e.code + ')' : '') + '. جرّب تاني، ولو اتكرر ابعتلنا الكود ده.'); });
      });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب القايمة دلوقتي.</p>'; });
}

/* لوحة المالك: الطلبات اللي شغالة دلوقتي */
function loadOwnerJobs(){
  var host = $('#ownerJobsList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').limit(200).get().then(function(snap){
    var live = ['open','accepted','quoted','approved','in_progress'];
    var rows = [];
    snap.forEach(function(d){
      var x = d.data();
      if(live.indexOf(x.status) < 0) return;
      rows.push({ id: d.id, d: x });
    });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش شغل شغال دلوقتي.</p>'; return; }
    rows.sort(function(a, b){
      var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
      var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
      return tb - ta;
    });
    host.innerHTML = rows.map(function(r){
      var d = r.d;
      var money = '';
      if(typeof d.price === 'number' && d.price > 0){ money = ' · ' + ar(d.price) + ' جنيه'; }
      if(typeof d.finalAmount === 'number' && d.finalAmount > 0){ money = ' · نهائي ' + ar(d.finalAmount) + ' جنيه'; }
      return '<article class="job"><header><b>' + esc(d.service || 'صيانة') + '</b>' +
        (isUrgentJob(d) ? '<span class="badge urgent">⚡ عاجل</span>' : '') +
        '<span class="badge ' + esc(d.status) + '">' + esc(STATUS_LABEL[d.status] || d.status) + '</span>' +
        '<span class="meta">' + esc(d.when || '') + '</span></header>' +
        '<dl>' +
          '<div><dt>المنطقة</dt><dd>' + esc(d.zone || '—') + '</dd></div>' +
          '<div><dt>الفني</dt><dd>' + esc(d.technicianName || 'لسه من غير فني') + (d.technicianPhone ? ' · ' + esc(d.technicianPhone) : '') + '</dd></div>' +
          '<div><dt>السعر</dt><dd>' + (money ? esc(money.replace(/^ · /, '')) : 'لسه') + '</dd></div>' +
          '<div><dt>الميعاد</dt><dd>' + esc(d.when || '—') + '</dd></div>' +
        '</dl></article>';
    }).join('');
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الطلبات دلوقتي.</p>'; });
}

/* لوحة المالك: صور قبل وبعد لآخر الطلبات اللي الزبون وافق على تصويرها.
   بنقرا موافقة كل طلب الأول، وبعدها الصور — قراءتين للطلب الواحد بالكتير. */
function loadOwnerPhotos(){
  var host = document.getElementById('ownerPhotos');
  if(!host || !window.WORK) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').limit(40).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() }); });
    rows.sort(function(a, b){
      var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
      var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
      return tb - ta;
    });
    var top = rows.slice(0, 25);
    return Promise.all(top.map(function(r){
      return jobPhotoConsent(r.id).then(function(on){
        if(!on){ return null; }
        return WORK.jobPhotos(fb.db, r.id).then(function(ph){
          if(!ph.before && !ph.after){ return null; }
          return { r: r, ph: ph };
        });
      }).catch(function(){ return null; });
    }));
  }).then(function(list){
    var out = (list || []).filter(Boolean);
    if(!out.length){ host.innerHTML = '<p class="empty">مفيش صور على الطلبات الأخيرة.</p>'; return; }
    host.innerHTML = out.map(function(x){
      var d = x.r.d;
      function cell(kind, label, p){
        if(!p || !p.data){ return '<div class="wslot"><span class="wslot-lbl">' + esc(label) + '</span><div class="wslot-img"><span class="wempty">مفيش</span></div></div>'; }
        return '<div class="wslot"><span class="wslot-lbl">' + esc(label) + '</span>' +
          '<div class="wslot-img"><img src="' + p.data + '" alt=""></div></div>';
      }
      return '<article class="job"><header><b>' + esc(d.service || 'صيانة') + '</b>' +
        '<span class="badge ' + esc(d.status || '') + '">' + esc(STATUS_LABEL[d.status] || d.status || '') + '</span>' +
        '<span class="meta">' + esc(d.when || '') + '</span></header>' +
        '<dl><div><dt>الزبون</dt><dd>' + esc(d.customerName || '—') + '</dd></div>' +
        '<div><dt>الفني</dt><dd>' + esc(d.technicianName || '—') + '</dd></div></dl>' +
        '<div class="wgrid">' + cell('before', 'قبل الشغل', x.ph.before) + cell('after', 'بعد الشغل', x.ph.after) + '</div>' +
        '</article>';
    }).join('');
    Array.prototype.forEach.call(host.querySelectorAll('.wslot-img img'), function(img){
      img.style.cursor = 'zoom-in';
      img.addEventListener('click', function(){ openPhotoView(img.getAttribute('src')); });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الصور دلوقتي.</p>'; });
}

/* لوحة المالك: طلبات خلصت والزبون مأكدش التسوية بعد ٢٤ ساعة */
function loadOwnerUnconfirmed(){
  var host = $('#ownerUnconfirmed');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('status', '==', 'done').limit(100).get().then(function(snap){
    var now = Date.now();
    var rows = [];
    snap.forEach(function(d){
      var x = d.data();
      if(x.settled === true) return;
      var done = x.doneAt && x.doneAt.seconds ? x.doneAt.seconds * 1000 : 0;
      if(!done || (now - done) < 24 * 3600 * 1000) return;
      rows.push({ id: d.id, d: x });
    });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش طلبات مستنية تأكيد الزبون.</p>'; return; }
    host.innerHTML = rows.map(function(r){
      var d = r.d;
      var amt = typeof d.finalAmount === 'number' ? d.finalAmount : (typeof d.price === 'number' ? d.price : 0);
      return '<article class="job"><header><b>' + esc(d.service || 'صيانة') + '</b>' +
        '<span class="badge done">خلصت</span><span class="meta">' + esc(d.when || '') + '</span></header>' +
        '<dl>' +
          '<div><dt>الفني</dt><dd>' + esc(d.technicianName || '—') + '</dd></div>' +
          '<div><dt>المبلغ النهائي</dt><dd>' + ar(amt) + ' جنيه</dd></div>' +
          '<div><dt>الزبون</dt><dd>' + esc(d.customerName || '—') + '</dd></div>' +
        '</dl>' +
        '<footer><button class="btn btn-gold btn-sm" type="button" data-ownerclose="' + r.id + '">اقفلها — الزبون مأكدش بعد ٢٤ ساعة</button></footer></article>';
    }).join('');
    $$('[data-ownerclose]', host).forEach(function(b){
      b.addEventListener('click', function(){ ownerCloseJob(b.getAttribute('data-ownerclose'), b); });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الطلبات دلوقتي.</p>'; });
}

/* إعدادات المنصة: الأرقام اللي الموقع كله بيشتغل بيها، المالك بس اللي بيغيّرها */
var CFG_FIELDS = [
  ['minJobPrice','أقل سعر للشغل','جنيه','أقل سعر الفني يقدر يسعّر بيه، وأقل مبلغ نهائي مسموح'],
  ['commissionRate','نسبة العمولة','%','عمولة المنصة من سعر الشغل بس — الإضافات من غير عمولة'],
  ['minCommission','أقل عمولة','جنيه','أقل عمولة تتاخد مهما كان سعر الشغل صغير'],
  ['freeJobs','شغل مجاني','شغلانة','أول كام شغلانة للفني من غير عمولة'],
  ['debtCap','سقف المديونية','جنيه','أقصى عمولة تتراكم قبل ما الشغل الجديد يتوقف'],
  ['finePct','نسبة الغرامة','٪','نسبة الغرامة من المبلغ اللي عليه بعد المهلة، مرة واحدة لكل واقعة'],
  ['fineMin','أقل غرامة','جنيه','الحد الأدنى للغرامة مهما كان المبلغ'],
  ['graceHours','مهلة التحذير','ساعة','قد إيه بعد تحذير الرصيد قبل الغرامة والإيقاف'],
  ['lockDays','مدة الإيقاف','يوم','مدة إيقاف الحساب بعد الغرامة أو المخالفة'],
  ['unlockLimit','مرات فتح الحساب','مرة','أقصى عدد مرات فتح الحساب الموقوف'],
  ['cancelFee','غرامة الإلغاء (قديمة)','جنيه','بتتستخدم لو الرقمين اللي تحت مش متسجلين'],
  ['cancelFeeCust','غرامة إلغاء الزبون','جنيه','بتتحسب على الزبون لو ألغى بعد ما الفني قبل الطلب'],
  ['cancelFeeTech','غرامة إلغاء الفني','جنيه','بتتحسب على الفني لو ألغى طلب قبله'],
  ['custBlockDays','وقف حجز الزبون','يوم','كام يوم الحجز بيتوقف على الزبون بعد إلغاء بعد القبول'],
  ['urgentPremium','زيادة الطلب العاجل «دلوقتي»','جنيه','الزيادة اللي الزبون بيدفعها لما يحتاج صنايعي حالاً. دي زيادة للفني: بياخدها كاش من الزبون مع أجره. الفرق الوحيد إن عمولة المنصة بتتحسب على الإجمالي (سعر الشغل + الزيادة) مش على سعر الشغل لوحده — فالعمولة على شغل ٢٠٠ بزيادة ٥٠ بتبقى ٢٥ بدل ٢٠، والفني بياخد الـ٥٠ كاملة. حط 0 لو مش عايزها']
];
/* القيم الافتراضية اللي الكود بيمشي بيها لو الرقم مش مكتوب في الإعدادات */
var CFG_DEFAULT = {
  minJobPrice: 150, commissionRate: 10, minCommission: 10, freeJobs: 3, debtCap: 400,
  finePct: 20, fineMin: 20, graceHours: 24, lockDays: 7, unlockLimit: 3,
  cancelFee: 50, cancelFeeCust: 20, cancelFeeTech: 50, custBlockDays: 1,
  urgentPremium: 50
};
/* سعر بداية كل حرفة: من الإعدادات لو متسجل، وإلا الافتراضي اللي في shared.js */
function startPricesOf(c){
  if(typeof tradeStartPrices === 'function'){ return tradeStartPrices(c && c.startPrices); }
  var d = (window.TRADE_START || {});
  var out = {};
  TRADES.forEach(function(t){ var v = Number(c && c.startPrices && c.startPrices[t.id]); out[t.id] = (isFinite(v) && v > 0) ? Math.round(v) : (d[t.id] || 150); });
  return out;
}
function loadOwnerSettings(){
  var host = $('#ownerSettings');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('config').doc('app').get().then(function(sn){
    var c = (sn && sn.exists) ? sn.data() : {};
    host.innerHTML = CFG_FIELDS.map(function(f){
      /* الخانة لازم تتعرض بالقيمة اللي الكود شغال بيها فعلاً — مش فاضية.
         قبل كده أي رقم مش مكتوب في الإعدادات كان بيطلع خانة فاضية، والحفظ بيرفض
         لحد ما المالك يكتبه، فما كانش يقدر يحفظ أي إعداد خالص. */
      var v = (typeof c[f[0]] === 'number') ? c[f[0]]
        : (typeof CFG_DEFAULT[f[0]] === 'number' ? CFG_DEFAULT[f[0]] : '');
      return '<label class="field" style="margin-bottom:10px"><span>' + esc(f[1]) +
        ' <small style="color:var(--muted)">(' + esc(f[2]) + ')</small></span>' +
        '<input type="number" inputmode="numeric" min="0" step="1" data-cfg="' + f[0] + '" value="' + v + '">' +
        '<small style="color:var(--muted);font-size:.78rem">' + esc(f[3]) + '</small></label>';
    }).join('') +
      /* سعر بداية كل حرفة — بيتكتب على كارت الحرفة في الموقع، ومكانه هنا واحد لكل الحرف.
         ده غير «أقل سعر للشغل» فوق: ده الرقم اللي الزبون بيشوفه قبل ما يحجز. */
      '<fieldset class="fset" style="margin:4px 0 16px"><legend class="flabel">سعر بداية كل حرفة <small style="color:var(--muted)">(جنيه)</small></legend>' +
      TRADES.map(function(t){
        var sv = startPricesOf(c)[t.id];
        return '<label class="field" style="margin-bottom:8px"><span>' + esc(t.label) + '</span>' +
          '<input type="number" inputmode="numeric" min="0" step="1" data-start="' + esc(t.id) + '" value="' + sv + '"></label>';
      }).join('') +
      '<small style="color:var(--muted);font-size:.78rem">الرقم اللي بيتكتب على كارت الحرفة في الموقع («من … جنيه»). ده مش أقل سعر للشغل — أقل سعر للشغل هو الخانة اللي فوق.</small></fieldset>' +
      '<label class="field" style="margin-bottom:10px"><span>الكلمات الممنوعة في «الرسايل» <small style="color:var(--muted)">(كلمة في كل سطر)</small></span>' +
        '<textarea id="cfgBanned" rows="8" style="width:100%">' + esc((Array.isArray(c.bannedWords) && c.bannedWords.length ? c.bannedWords : DEFAULT_BANNED).join('\n')) + '</textarea>' +
        '<small style="color:var(--muted);font-size:.78rem">أي رسالة فيها كلمة من دي بتترفض قبل ما تتبعت. الفلتر بيمسك الحروف المبدّلة (أ/ا، ى/ي، ة/ه) والحروف المكررة والمسافات بين الحروف. غيّرها زي ما تحب — دي بتتحفظ في نفس الإعدادات.</small></label>' +
      '<button class="btn btn-gold" type="button" id="cfgSave">احفظ الإعدادات</button>' +
      '<p class="fhint" style="margin-top:8px">الأرقام دي هي اللي بيقراها الموقع والقواعد مع بعض، فالتغيير بيسري على طول.</p>';
    $('#cfgSave').addEventListener('click', saveOwnerSettings);
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الإعدادات دلوقتي.</p>'; });
}
function saveOwnerSettings(){
  var btn = $('#cfgSave');
  var out = {}, missing = null;
  $$('#ownerSettings [data-cfg]').forEach(function(inp){
    var k = inp.getAttribute('data-cfg');
    var v = String(inp.value || '').replace(/[^0-9]/g, '');
    if(v === ''){ missing = k; return; }
    out[k] = Number(v);
  });
  if(missing){ toast('اكتب رقم في كل خانة قبل الحفظ.'); return; }
  var sp = {}, spMissing = '';
  $$('#ownerSettings [data-start]').forEach(function(inp){
    var k = inp.getAttribute('data-start');
    var v = String(inp.value || '').replace(/[^0-9]/g, '');
    if(v === ''){ spMissing = k; return; }
    sp[k] = Number(v);
  });
  if(spMissing){ toast('اكتب سعر بداية لكل حرفة قبل الحفظ.'); return; }
  if(Object.keys(sp).length){ out.startPrices = sp; }
  var ta = $('#cfgBanned');
  if(ta){
    out.bannedWords = String(ta.value || '').split(/[\n,،]+/).map(function(w){ return w.trim(); }).filter(Boolean).slice(0, 300);
  }
  busy(btn, true, 'بنحفظ…');
  fb.db.collection('config').doc('app').set(out, { merge: true }).then(function(){
    S.cfg = Object.assign({}, S.cfg || {}, out);
    busy(btn, false);
    toast('الإعدادات اتحفظت وسريت على طول.');
  }).catch(function(){ busy(btn, false); toast('ما اتحفظتش — الحفظ للمالك بس.'); });
}

/* المالك بيقفل طلب الزبون مأكدش تسويته. القفل والعمولة بيتكتبوا باسمه هو. */
function ownerCloseJob(id, btn){
  if(!S.user) return;
  busy(btn, true, 'بنقفل…');
  var ref = fb.db.collection('jobs').doc(id);
  var jobData = null;
  ref.get().then(function(snap){
    if(!snap.exists) throw new Error('gone');
    var d = snap.data();
    if(d.settled === true) throw new Error('already');
    var amt = typeof d.finalAmount === 'number' ? d.finalAmount : (typeof d.price === 'number' ? d.price : 0);
    /* اللي الزبون سجله بيفضل زي ما هو — لو دفع أقل، الرقم بيفضل أقل */
    var paid = typeof d.paidAmount === 'number' ? d.paidAmount : amt;
    jobData = d;
    return ref.update({
      settled: true, paidAmount: paid, paidBy: S.user.uid,
      ownerClosedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
  }).then(function(){
    /* الطلب اللي المالك بيقفله لسه شغل الفني — العمولة بتتحسب بنفس المعادلة */
    return applyCommission(id, jobData, S.user.uid);
  }).then(function(){
    busy(btn, false);
    toast('اتقفلت — التسوية اتسجلت باسمك.');
    loadOwnerUnconfirmed();
  }).catch(function(e){
    busy(btn, false);
    toast(e && e.message === 'already' ? 'الطلب متقفل خلاص.' : 'ما اتحفظتش.');
  });
}

/* بوابة المالك: مسحها وإعادة كتابتها من حساب المالك نفسه بس */
function bindOwnerGateReset(){
  var b = $('#ownerGateReset');
  if(!b || b.getAttribute('data-bound')) return;
  b.setAttribute('data-bound', '1');
  var armed = false;
  b.addEventListener('click', function(){
    if(!armed){
      armed = true;
      b.textContent = 'متأكد؟ اضغط تاني خلال ٥ ثواني';
      setTimeout(function(){ armed = false; b.textContent = 'امسح بوابة المالك'; }, 5000);
      return;
    }
    b.disabled = true;
    fb.db.collection('config').doc('owner').delete().then(function(){
      toast('بوابة المالك اتقفلت — اكتب رقمك الجديد من شاشة المالك.');
      setTimeout(function(){ location.reload(); }, 1600);
    }).catch(function(){ b.disabled = false; toast('ما اتمسحتش.'); });
  });
}

/* لوحة المالك: أرصدة الفنيين (من سجل الأرقام) */
function bindCashClaim(){
  var b = $('#cashClaimBtn'); var inp = $('#cashShot');
  if(!b || !inp) return;
  b.addEventListener('click', function(){ inp.click(); });
  inp.addEventListener('change', function(){
    var f = inp.files && inp.files[0];
    if(!f) return;
    var key = (S.profile && S.profile.phoneKey) || '';
    if(!key){ toast('سجّل رقمك في «بياناتي» الأول.'); return; }
    b.textContent = f.name + ' — بنرفع…';
    busy(b, true, 'بنرفع الصورة…');
    /* المبلغ بيتقري من سجل الرقم نفسه — نفس الرقم اللي المالك بيصفّره */
    fb.db.collection('phones').doc(key).get().then(function(ph){
      var owedPhone = ph.exists && typeof ph.data().debt === 'number' ? ph.data().debt : 0;
      /* نفس الرقم اللي على الشاشة — الشغل أو الرقم، الأكبر */
      var owed = Math.max(owedPhone, Number(S.earnOwed) || 0);
      if(owed <= 0){ throw new Error('nothing_owed'); }
      return compressToFit(f).then(function(r){
        return fb.db.collection('cashClaims').add({
          technicianUid: S.user.uid,
          phoneKey: key,
          amount: owed,
          status: 'pending',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        }).then(function(ref){
          /* الصورة في مستند تاني، المالك بس اللي يقراه */
          return ref.collection('private').doc('shot').set({
            data: r.data, w: r.w, h: r.h, bytes: r.data.length,
            at: firebase.firestore.FieldValue.serverTimestamp()
          }).then(function(){ return ref.id; });
        });
      });
    }).then(function(){
      busy(b, false);
      toast('وصلنا إيصالك — المالك هيراجعه ويأكد.');
      inp.value = '';
    }).catch(function(e){
      busy(b, false);
      if(e && e.message === 'nothing_owed'){ toast('مفيش مبلغ عليك تدفعه دلوقتي.'); return; }
      toast((e && e.code === 'permission-denied') ? 'ما اترفعش — جرّب تاني.' : ((e && e.message) || 'ما اترفعش.'));
    });
  });
}

function loadOwnerCash(){
  var host = $('#ownerCashList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('cashClaims').where('status','==','pending').limit(50).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش تحويلات مستنية.</p>'; return; }
    host.innerHTML = rows.map(function(r){
      var phone = (r.d.phoneKey || '').length === 10 ? ('0' + r.d.phoneKey) : (r.d.phoneKey || '');
      return '<article class="job" data-cash="' + esc(r.id) + '"><header><bdi dir="ltr">' + esc(phone) + '</bdi>' +
        '<span class="badge open">' + money(r.d.amount || 0) + '</span></header>' +
        '<dl><div><dt>الصورة</dt><dd><span data-shotbox="' + esc(r.id) + '">بيحمّل…</span></dd></div></dl>' +
        '<div class="actions"><button class="btn btn-green btn-sm" type="button" data-cashok="' + esc(r.id) + '">تم استلام</button></div></article>';
    }).join('');
    /* صورة الإيصال بتتجاب من مستندها المقفول على المالك */
    rows.forEach(function(r){
      fb.db.collection('cashClaims').doc(r.id).collection('private').doc('shot').get().then(function(sn){
        var box = host.querySelector('[data-shotbox="' + r.id + '"]');
        if(!box) return;
        if(sn.exists && sn.data().data){
          box.innerHTML = '<a href="' + esc(sn.data().data) + '" target="_blank" rel="noopener"><img src="' + esc(sn.data().data) + '" alt="" style="width:88px;height:88px;object-fit:cover;border-radius:8px"></a>';
        } else { box.textContent = 'الصورة مش متاحة'; }
      }).catch(function(){
        var box = host.querySelector('[data-shotbox="' + r.id + '"]');
        if(box) box.textContent = 'الصورة مش متاحة';
      });
    });
    $$('[data-cashok]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-cashok');
        var row = rows.filter(function(r){ return r.id === id; })[0];
        if(!row) return;
        busy(b, true, 'بنأكد…');
        var key = row.d.phoneKey || '';
        var paidNow = Number(row.d.amount) || 0;
        /* الرصيد بيتنقص بقيمة الدفعة بالظبط — مش بيتصفّر.
           لو حوّل أقل من اللي عليه، الباقي بيفضل عليه في الدفتر وعلى مستند الرقم. */
        var readPhone = key
          ? fb.db.collection('phones').doc(key).get().catch(function(){ return null; })
          : Promise.resolve(null);
        readPhone.then(function(ps){
          var pd = ps && ps.exists ? (ps.data() || {}) : {};
          var debtNow = Number(pd.debt) || 0;
          var debtAfter = Math.max(0, debtNow - paidNow);
          var batch = fb.db.batch();
          batch.update(fb.db.collection('cashClaims').doc(id), { status: 'confirmed', confirmedAt: firebase.firestore.FieldValue.serverTimestamp(), confirmedBy: S.user.uid });
          if(key){
            var phoneUpd = {
              debt: debtAfter,
              paidAt: firebase.firestore.FieldValue.serverTimestamp(),
              updatedAt: firebase.firestore.FieldValue.serverTimestamp()
            };
            /* التحذير والإيقاف بيتفكوا لما الرصيد يخلص فعلًا */
            if(debtAfter <= 0){
              phoneUpd.lockUntil = firebase.firestore.FieldValue.delete();
              phoneUpd.fineFor = firebase.firestore.FieldValue.delete();
              phoneUpd.finedAt = firebase.firestore.FieldValue.delete();
              phoneUpd.fineAmount = firebase.firestore.FieldValue.delete();
            }
            batch.set(fb.db.collection('phones').doc(key), phoneUpd, { merge: true });
          }
          batch.set(fb.db.collection('ledger').doc(), {
            technicianUid: row.d.technicianUid || '',
            phoneKey: key,
            jobId: '',
            type: 'payment',
            amount: paidNow,
            by: S.user.uid,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
          });
          return batch.commit().then(function(){
            toast(debtAfter > 0
              ? 'تم الاستلام — باقي عليه ' + ar(debtAfter) + ' جنيه'
              : 'تم الاستلام — الرصيد اتصفّر والحساب رجع يشتغل');
            loadOwnerCash(); loadOwnerBalances(); loadOwnerPaidHistory();
          });
        }).catch(function(e){ busy(b, false); toast('ما كملش (' + ((e && e.code) || '') + ')'); });
      });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب التحويلات دلوقتي.</p>'; });
}

function loadOwnerBalances(){
  var host = $('#ownerBalanceList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  Promise.all([
    fb.db.collection('phones').limit(500).get(),
    fb.db.collection('ledger').limit(2000).get().catch(function(){ return null; }),
    fb.db.collection('techs').limit(500).get().catch(function(){ return null; })
  ]).then(function(res){
    var snap = res[0], led = res[1], tchs = res[2];
    /* رصيد الدفتر لكل رقم: العمولات والغرامات ناقص الدفعات — ده الرقم اللي المفروض
       يطابق مستند الرقم بالظبط. أي فرق بينهم بيبان هنا ويتصلّح بزرار واحد. */
    var uidToKey = {};
    if(tchs){ tchs.forEach(function(d){ var v = d.data() || {}; if(v.phoneKey){ uidToKey[d.id] = v.phoneKey; } }); }
    var ledgerByKey = {};
    if(led){
      led.forEach(function(d){
        var v = d.data() || {};
        var k = v.phoneKey || uidToKey[v.technicianUid] || '';
        if(!k){ return; }
        var a = Number(v.amount) || 0;
        if(!ledgerByKey[k]){ ledgerByKey[k] = 0; }
        if(v.type === 'commission' || v.type === 'fine' || v.type === 'carry'){ ledgerByKey[k] += a; }
        else if(v.type === 'payment' || v.type === 'waive'){ ledgerByKey[k] -= a; }
      });
    }
    var rows = [];
    snap.forEach(function(d){
      var x = d.data() || {};
      var debt = typeof x.debt === 'number' ? x.debt : 0;
      var warns = typeof x.warnCount === 'number' ? x.warnCount : 0;
      var lockUntil = x.lockUntil && x.lockUntil.seconds ? x.lockUntil.seconds * 1000 : 0;
      var fineNow = typeof x.fineAmount === 'number' ? x.fineAmount : 0;
      var ledgerDebt = Math.max(0, Math.round(ledgerByKey[d.id] || 0));
      /* صف مستخبي مش معناه إن مفيش فرق — بنعرض أي رقم فيه دفتر */
      if(debt <= 0 && warns <= 0 && lockUntil <= Date.now() && ledgerDebt <= 0) return;
      rows.push({ key: d.id, uid: x.uid || '', debt: debt, ledger: ledgerDebt, warns: warns, lockUntil: lockUntil, fine: fineNow, cancelFee: 0, freeUsed: typeof x.freeUsed === 'number' ? x.freeUsed : 0, last: typeof x.lastCommission === 'number' ? x.lastCommission : null });
    });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش أرصدة ولا تحذيرات.</p>'; return; }
    /* غرامة الإلغاء قاعدة على مستند المستخدم مش على مستند الرقم — بنجيبها مع كل صف
       عشان الزرار يقول الحقيقة: الرصيد لوحده مش دايماً اللي واقف في طريقه. */
    return Promise.all(rows.map(function(r){
      if(!r.uid) return 0;
      return fb.db.collection('users').doc(r.uid).get().then(function(us){
        r.cancelFee = us.exists ? (Number(us.data().cancelFeeDue) || 0) : 0;
      }).catch(function(){});
    })).then(function(){
    rows.sort(function(a, b){ return Math.max(b.debt, b.ledger) - Math.max(a.debt, a.ledger); });
    var cap = cfgNum('debtCap', 400), limit = cfgNum('unlockLimit', 3);
    var mismatchN = rows.filter(function(r){ return Math.abs((r.ledger || 0) - (r.debt || 0)) > 0; }).length;
    host.innerHTML = '<div class="actions" style="margin:0 0 12px">' +
        '<button class="btn btn-gold btn-sm" type="button" id="ownerSyncDebts">زامن الأرصدة' +
        (mismatchN ? ' (' + ar(mismatchN) + ' مختلف)' : '') + '</button>' +
        '<span class="note" style="margin:0">الدفتر هو الأصل — الزرار بيكتب رصيد كل رقم من الدفتر.</span>' +
      '</div>' + rows.map(function(r){
      var phone = r.key.length === 10 ? ('0' + r.key) : r.key;
      var mismatch = Math.abs((Number(r.ledger) || 0) - (Number(r.debt) || 0)) > 0;
      var state = (r.lockUntil > Date.now()
        ? '<span class="badge err">موقوف لحد ' + esc(new Date(r.lockUntil).toLocaleDateString('ar-EG')) + '</span>'
        : (r.debt >= cap ? '<span class="badge open">عدّى الحد</span>' : '<span class="badge">عليه فلوس</span>'))
        + (mismatch ? '<span class="badge err">الرقمين مختلفين</span>' : '');
      return '<article class="job"><header><bdi dir="ltr">' + esc(phone) + '</bdi>' + state + '</header>' +
        '<dl>' +
          '<div><dt>عليه</dt><dd>' + ar(r.debt) + ' جنيه</dd></div>' +

          '<div><dt>في الدفتر</dt><dd>' + ar(r.ledger) + ' جنيه' + (mismatch ? ' — محتاج مزامنة' : ' — مطابق') + '</dd></div>' +
          '<div><dt>تحذيرات</dt><dd>' + ar(r.warns) + ' من ' + ar(limit) + '</dd></div>' +
          '<div><dt>آخر مبلغ اتسجل</dt><dd>' + (r.last == null ? '—' : ar(r.last) + ' جنيه') + '</dd></div>' +
          '<div><dt>شغل مجاني مستعمل</dt><dd>' + ar(r.freeUsed) + '</dd></div>' +
          (r.cancelFee > 0 ? '<div><dt>غرامة إلغاء</dt><dd>' + ar(r.cancelFee) + ' جنيه</dd></div>' : '') +
        '</dl>' +
        '<div class="actions"><button class="btn btn-green btn-sm" type="button" data-resetacc="' + esc(r.key) + '">صفّر الحساب</button></div>' +
        '</article>';
    }).join('');
    var syncBtn = $('#ownerSyncDebts');
    if(syncBtn && !syncBtn.getAttribute('data-bound')){
      syncBtn.setAttribute('data-bound', '1');
      syncBtn.addEventListener('click', function(){
        /* المالك بيشوف كل رقم هيتغير قبل ما يتكتب — الرصيد مش رقم بيتظبط بالسكوت */
        var diffs = rows.filter(function(r){ return Math.abs((r.ledger || 0) - (r.debt || 0)) > 0; });
        if(diffs.length){
          var msg = diffs.map(function(r){
            var ph = r.key.length === 10 ? ('0' + r.key) : r.key;
            return (r.ledger >= r.debt)
              ? ph + ': الرصيد ' + ar(r.debt) + ' → ' + ar(r.ledger) + ' جنيه'
              : ph + ': ' + ar(r.debt - r.ledger) + ' جنيه هتتكتب في الدفتر كرصيد مرحّل';
          }).join('\n');
          uiConfirm('تزامن الرصيد', 'الرصيد هيتكتب من الدفتر:\n' + msg, 'أيوه كمّل').then(function(ok){ if(!ok){ return; }
        });
        }
        busy(syncBtn, true, 'بنزامن…');
        var fixed = 0, touched = 0, failed = 0;
        var chain = Promise.resolve();
        rows.forEach(function(r){
          chain = chain.then(function(){
            return syncPhoneDebt(r.key, r.uid).then(function(diff){ if(diff){ fixed++; touched += Math.abs(diff); } })
              .catch(function(){ failed++; });
          });
        });
        chain.then(function(){
          busy(syncBtn, false);
          toast(failed
            ? ('مقدرناش نقرا الدفتر لـ' + ar(failed) + ' رقم — ما اتغيّرش فيهم حاجة. جرّب تاني.')
            : (fixed ? ('اتزامن ' + ar(fixed) + ' رقم — اتعدّل ' + ar(touched) + ' جنيه') : 'كل الأرصدة مطابقة للدفتر'));
          loadOwnerBalances();
        }).catch(function(){ busy(syncBtn, false); toast('ما كملش.'); });
      });
    }
    $$('[data-resetacc]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var key = b.getAttribute('data-resetacc');
        var row = rows.filter(function(r){ return r.key === key; })[0];
        if(!row) return;
        var msg = 'هيتشال اللي عليه (' + ar(row.debt) + ' جنيه)، وتتحذف التحذيرات' +
          (row.lockUntil > Date.now() ? ' والإيقاف' : '') +
          (row.cancelFee > 0 ? ' وغرامة الإلغاء (' + ar(row.cancelFee) + ' جنيه)' : '') +
          '. الحساب هيرجع يشتغل على طول. تكمل؟';
        uiConfirm('تصفير الحساب', msg, 'أيوه صفّر', { danger: true }).then(function(ok){ if(!ok){ return; }
        busy(b, true, 'بنصفّر…');
        var F = firebase.firestore.FieldValue;
        var ts = F.serverTimestamp();
        /* اللي بيتصفّر لازم يتسجل في الدفتر كدفعة بنفس الرقم — من غير كده الدفتر
           هيفضل يقول عليه فلوس وهو متصفّر، وده بالظبط اللي كنا بنصلحه. */
        ledgerEntriesFor(key, row.uid).then(function(entries){
          var fromLedger = ledgerDebtOf(entries, key, row.uid);
          var owedNow = Math.max(Number(row.debt) || 0, fromLedger) + (Number(row.cancelFee) || 0);
          var batch = fb.db.batch();
          batch.set(fb.db.collection('phones').doc(key), {
            debt: 0,
            debtLedger: 0,
            debtSyncedAt: ts,
            warnedAt: F.delete(),
            warnCount: 0,
            lockUntil: F.delete(),
            fineFor: F.delete(),
            finedAt: F.delete(),
            fineAmount: F.delete(),
            updatedAt: ts
          }, { merge: true });
          if(row.uid){ batch.set(fb.db.collection('users').doc(row.uid), { cancelFeeDue: 0 }, { merge: true }); }
          if(owedNow > 0){
            batch.set(fb.db.collection('ledger').doc(), {
              technicianUid: row.uid || '',
              phoneKey: key,
              jobId: '',
              type: 'payment',
              amount: owedNow,
              note: 'owner_reset',
              by: S.user.uid,
              createdAt: ts
            });
          }
          return batch.commit();
        }).then(function(){
          toast('اتصفّر — الحساب رجع يشتغل');
          loadOwnerBalances();
        }).catch(function(e){ busy(b, false); toast('ما كملش (' + ((e && e.code) || '') + ')'); });
      });
      });
    });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الأرصدة دلوقتي.</p>'; });
}

/* سطر اللي عليه للزبون: الغرامة وتاريخ فك المنع، لو فيه حاجة */
function paintCustFeeNote(){
  /* سطر الغرامة لازم يبان في تاب «بياناتي» كمان، مش في «طلباتي» بس.
     العنصر القديم كان مستقر في كارت بيانات الفني، فالزبون ما كانش بيشوفه في بياناتي. */
  var b2 = document.getElementById('custFeeNote2');
  if(b2){
    var line2 = (typeof blockNote === 'function') ? blockNote() : '';
    if(line2){ b2.textContent = line2; show(b2, true); } else { show(b2, false); }
  }
  var feeBoxC = document.getElementById('custFeeNote');
  if(!feeBoxC){ return; }
  var pf = S.profile || {};
  var feeC = Number(pf.cancelFeeDue) || 0;
  var untilC = pf.bookingBlockUntil && pf.bookingBlockUntil.seconds ? pf.bookingBlockUntil.seconds * 1000 : 0;
  var msgC = '';
  if(untilC && untilC > Date.now()){
    var dC = new Date(untilC);
    msgC = 'الحجز موقوف على حسابك لحد ' + ar(dC.getDate()) + '/' + ar(dC.getMonth() + 1) + ' بسبب إلغاء طلب بعد ما الفني قبله.';
  }
  if(feeC > 0){
    msgC += (msgC ? ' ' : '') + 'عليك غرامة إلغاء ' + money(feeC) + ' — بتتسدد بالتواصل معانا، والحجز بيرجع بعد ما تتظبط.';
  }
  if(msgC){ feeBoxC.textContent = msgC; show(feeBoxC, true); } else { show(feeBoxC, false); }
}

/* ======================= حذف الحساب (كولداون) =======================
   الزبون أو الفني بيقفل حسابه بنفسه. اللي بيتشال هو الملف الشخصي بس:
   مستند الرقم بيفضل (وعليه تاريخ الرجوع والرصيد والعمولات)، والليدجر والطلبات
   مش بيتلمسوا — عشان الفني اللي عليه فلوس ميقدرش يمسحها بحذف حسابه. */
var DEL_DAYS = { customer: 7, technician: 14 };

function paintDeleteAccount(role){
  var host = document.getElementById(role === 'technician' ? 'paneProfile' : 'paneCustProfile');
  if(!host){ return; }
  var old = host.querySelector('.del-acc'); if(old){ old.remove(); }
  var days = DEL_DAYS[role] || 7;
  var box = document.createElement('div');
  box.className = 'del-acc';
  box.style.cssText = 'margin-top:22px;padding-top:16px;border-top:1px solid var(--line)';
  box.innerHTML =
    '<p class="fhint" style="margin:0 0 10px;line-height:1.9">' +
      (role === 'technician'
        ? 'لو قفلت حسابك: بياناتك وشغلك الجاي بيتشالوا من صنايعي، ومش هتقدر تسجل بنفس الرقم قبل ١٤ يوم. اللي عليك من عمولات أو غرامات بيفضل زي ما هو — الحذف مش بيمسحه.'
        : 'لو قفلت حسابك: بياناتك بتتشال من صنايعي، ومش هتقدر تعمل حساب بنفس الرقم قبل ٧ أيام. طلباتك القديمة وتقييماتك بتفضل في سجل الفني.') +
    '</p>' +
    '<button class="btn btn-ghost btn-sm" type="button" id="delAccBtn">احذف حسابي</button>' +
    '<p class="err" id="delAccErr" hidden style="margin:10px 0 0"></p>';
  host.appendChild(box);
  var b = box.querySelector('#delAccBtn');
  if(b){ b.addEventListener('click', function(){ askDeleteAccount(role); }); }
}

/* قفل الحساب نفسه في فايربيز. لو طلب تسجيل دخول حديث بنسأل عن كلمة السر مرة
   واحدة ونعيد التحقق؛ ولو ما قدرناش بنقولها صريحة بدل نص حذف ساكت. */
function deleteAuthUser(user){
  if(!user){ return Promise.resolve(); }
  var del = function(){ return user.delete(); };
  return del().catch(function(e){
    var code = (e && e.code) || '';
    if(code !== 'auth/requires-recent-login' || !user.email || !firebase.auth.EmailAuthProvider){
      throw { code: 'acc/auth-left' };
    }
    var pass = window.prompt('عشان نقفل الحساب نفسه، اكتب كلمة السر بتاعتك مرة أخيرة:');
    if(!pass){ throw { code: 'acc/auth-left' }; }
    var cred = firebase.auth.EmailAuthProvider.credential(user.email, pass);
    return user.reauthenticateWithCredential(cred).then(del).catch(function(){ throw { code: 'acc/auth-left' }; });
  });
}
function askDeleteAccount(role){
  var days = DEL_DAYS[role] || 7;
  var until = Date.now() + days * 86400000;
  var d = new Date(until);
  var when = AR_DAY[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + AR_MONTH[d.getMonth()] + ' ' + ar(d.getFullYear());
  var msg = 'هيتشال حسابك وبياناتك من صنايعي حالاً، وهتخرج من التطبيق.\n\nمش هتقدر تعمل حساب بنفس الرقم قبل ' + when + ' (' + ar(days) + ' يوم).';
  if(role === 'technician'){ msg += '\n\nاللي عليك من عمولات أو غرامات بيفضل مستحق ومش بيتشال بحذف الحساب.'; }
  uiConfirm('حذف الحساب', msg, 'أيوه امسح', { danger: true }).then(function(ok){ if(!ok){ return; }

  var phone = (S.contact && S.contact.phone) || '';
  var key = phoneKeyOf(phone) || (S.profile && S.profile.phoneKey) || '';
  var btn = document.getElementById('delAccBtn');
  if(!key){ toast('محتاج رقم موبايل على حسابك الأول — سجّله في بياناتك.'); return; }
  if(btn){ btn.disabled = true; btn.textContent = 'بنقفل الحساب…'; }

  var F = firebase.firestore.FieldValue;
  var stamp = firebase.firestore.Timestamp.fromMillis(until);
  var phoneRef = fb.db.collection('phones').doc(key);
  var errBoxEl = document.getElementById('delAccErr');
  function delFail(msg){
    if(btn){ btn.disabled = false; btn.textContent = 'احذف حسابي'; }
    /* التاب لازم يتفتح تاني: أي إعادة رسم بترجع لتاب «طلباتي»، والرسالة
       كانت بتقعد في تاب مخفي ومحدش يشوفها. */
    try{
      if(role === 'technician'){ S.tab.technician = 'profile'; if(typeof techTabs === 'function'){ techTabs(); } }
      else { S.tab.customer = 'profile'; if(typeof custTabs === 'function'){ custTabs(); } }
    }catch(e){}
    /* الرسالة في الشريط بس — مش مرتين على نفس الشاشة */
    var el2 = document.getElementById('delAccErr');
    if(el2){ el2.hidden = true; el2.textContent = ''; }
    showAppBanner(msg);
  }
  /* الترتيب مقصود: الملف الشخصي الأول. لو القواعد رفضت المسح، الحساب بيفضل
     زي ما هو ومفيش أي حاجة اتغيرت — مش بنقفل الرقم على حساب لسه موجود. */
  fb.db.collection('users').doc(S.user.uid).delete().then(function(){
    if(role !== 'technician'){ return; }
    return fb.db.collection('techs').doc(S.user.uid).delete();
  }).then(function(){
    return phoneRef.get();
  }).then(function(sn){
    if(sn.exists){
      return phoneRef.update({ deletedUntil: stamp, deletedAt: F.serverTimestamp(), deletedRole: role });
    }
    return phoneRef.set({ key: key, uid: S.user.uid, freeUsed: 0,
      deletedUntil: stamp, deletedAt: F.serverTimestamp(), deletedRole: role });
  }).then(function(){
    /* الحساب نفسه بيتشال كمان — مش البيانات بس. */
    return deleteAuthUser(fb.auth.currentUser);
  }).then(function(){
    return fb.auth.signOut();
  }).then(function(){
    try{ localStorage.removeItem('sanay3yDraft'); }catch(e){}
    uiAlert('اتقفل حسابك. تقدر ترجع تعمل حساب تاني بعد ' + when + '.', 'الحساب اتقفل').then(function(){ location.reload(); });
  }).catch(function(e){
    if(e && e.code === 'acc/auth-left'){
      try{ fb.auth.signOut(); }catch(x){}
      uiAlert('بياناتك اتشالت من صنايعي، لكن الحساب نفسه ما اتقفلش — يعني تقدر تدخل بيه تاني.\n\nعلشان نقفله: ادخل تاني بنفس الإيميل وكلمة السر، وبعدها اضغط «احذف حسابي» مرة كمان.', 'الحساب ما اتقفلش').then(function(){ location.reload(); });
      return;
    }
    /* مفيش أي رسالة نجاح هنا: لو أي خطوة اترفضت، بنقولها صريحة */
    delFail('الحذف ما كملش' + (e && e.code === 'permission-denied'
      ? ' — السيرفر رفض المسح، وحسابك لسه زي ما هو.'
      : (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني أو كلّمنا.'));
  });
});
}

function renderCustShell(){
  var cn = String((S.profile && S.profile.name) || '').trim();
  $('#custHi').textContent = (cn && cn !== 'زبون') ? ('أهلاً ' + cn) : 'أهلاً بيك';
  /* جاي من «سجّل كفني» وهو داخل بحساب زبون: بنقوله بصراحة إن الحساب بيفضل
     على صفة واحدة، وبنوديه على تسجيل كفني بحساب تاني. */
  var jc = document.getElementById('joinTechCard');
  if(jc){ jc.hidden = !JOIN_TECH; }
  /* الزبون لازم يشوف اللي عليه — الفني شايفه في أرباحي والزبون لأ */
  paintCustFeeNote();
  /* تاب المالك للحساب المالك بس. قبل كده كان بيظهر لأي حساب داخل لمجرد إن
     بوابة المالك متسجلة، واللي يدوس عليه كان بيلاقي شاشة فاضية. */
  var ownerEmail = String((CONFIG && CONFIG.ADMIN_EMAIL) || '').toLowerCase();
  var myEmail = String((S.user && S.user.email) || '').toLowerCase();
  var isOwnerAccount = !!(ownerEmail && myEmail === ownerEmail);
  var tb = $('#tabOwner');
  if(tb){ tb.hidden = !isOwnerAccount; }
  /* اللوحة بتفتح من الموقع كمان — نفس اللوحة، مش لوحة تانية: app.html#owner */
  if(isOwnerAccount && String(location.hash || '').toLowerCase() === '#owner'){ S.tab.customer = 'owner'; }
  custTabs();
  paintDeleteAccount('customer');
}

function fillCustForm(){
  var p = S.profile || {};
  $('#cName').value = p.name || '';
  $('#cPhone').value = (S.contact && S.contact.phone) || '';
  $('#cAddr').value = (S.contact && S.contact.address) || p.area || '';
  var start = (typeof p.lat === 'number' && typeof p.lng === 'number') ? { lat:p.lat, lng:p.lng } : null;
  S.maps.custPin = start;
  initMap('cMap', 'cust', start, function(pt){
    S.maps.custPin = pt;
    var z = nearestZone(pt);
    $('#cPinOut').textContent = 'أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
    errBox($('#cErr'), '');
  });
  if(start){ $('#cPinOut').textContent = 'أقرب منطقة: ' + (p.zone || nearestZone(start).zone.name); }
}

/* إعادة رسم كارت واحد بعد ما الزبون أو الفني يضغط: الحالة بتتغيّر على الشاشة
   في نفس اللحظة، مش بعد ما يجي التحديث من السيرفر */
function repaintJob(id, patch, side){
  var rec = { id: id, side: side, at: Date.now() };
  try{
    window.__repaintLog = window.__repaintLog || [];
    if(window.__repaintLog.length > 30){ window.__repaintLog.shift(); }
    window.__repaintLog.push(rec);
    var list = side === 'tech' ? S.mineRows : S.custRows;
    rec.rows = list ? list.length : -1;
    var row = (list || []).filter(function(r){ return r.id === id; })[0];
    if(!row){ rec.res = 'no-row'; return; }
    for(var k in patch){ if(Object.prototype.hasOwnProperty.call(patch, k)){ row.d[k] = patch[k]; } }
    var card = document.querySelector('article.job[data-job="' + id + '"]');
    rec.card = !!card;
    if(!card || !card.parentNode){ rec.res = 'no-card'; return; }
    var wrap = document.createElement('div');
    wrap.innerHTML = (side === 'tech') ? jobCardTech(row, { accepted:true }) : jobCardCust(row);
    var fresh = wrap.firstElementChild;
    if(!fresh){ rec.res = 'no-fresh'; return; }
    card.parentNode.replaceChild(fresh, card);
    bindJobActions(fresh);
    /* الكارت الجديد بيتولد من غير صور الشغل، فبنجيبها تاني */
    hydrateWorkPhotos(fresh.parentNode, [row]);
    /* ونفس الكلام لحالة الضمان: من غير كده زرار «العيب رجع» بيختفي
       بعد أي إعادة رسم لحد ما الصفحة تتفتح من جديد. */
    if(fresh.querySelector('[data-warranty]')){ hydrateWarranty(fresh, [row], side); }
    rec.res = 'ok';
  }catch(e){
    rec.res = 'threw:' + String(e && e.message || e).slice(0, 60);
  }
}

function jobCardCust(job){
  var d = job.d;
  var st = d.status || 'open';
  var tech = '';
  if(d.technicianUid){
    tech = '<div><dt>الفني</dt><dd><span class="techface-box" data-face="' + esc(d.technicianUid) + '"></span>' + esc(d.technicianName || 'صنايعي') +
      (d.technicianPhone ? ' · <a href="tel:' + esc(d.technicianPhone) + '">' + esc(d.technicianPhone) + '</a>' : '') +
      '<span class="tech-rate" data-rate-uid="' + esc(d.technicianUid) + '"></span></dd></div>';
  }
  var hint = '';
  /* الطلب اللي رجع من فني (مردش في الدقيقتين) ليه كلامه الخاص وزر «اختار فني تاني»،
     مش رسالة «احجز من الأول» اللي بتخلّي الزبون يعيد الطلب كله من جديد. */
  var backFromTech = !!(d.releasedAt && String(d.releaseReason || ''));
  if(st === 'open' && backFromTech){
    /* حاجتين مختلفتين: الفني اعتذر بنفسه، أو ما ردّش لحد ما الوقت خلص.
       كل واحدة ليها جملتها، ومفيش فيهم لوم على الفني. */
    hint = (String(d.releaseReason) === 'declined')
      ? '<p class="note warn" style="margin:10px 0 0">الفني اعتذر عن الطلب. الطلب رجعلك — اختار فني تاني، ومفيش أي حاجة عليك ولا عليه.</p>'
      : '<p class="note warn" style="margin:10px 0 0">الفني اللي اخترته مردش في الوقت. الطلب رجعلك — اختار فني تاني، ومفيش أي حاجة عليك ولا عليه.</p>';
  } else if(st === 'open'){
    hint = '<p class="note warn" style="margin:10px 0 0">الطلب لسه من غير فني. ارجع للصفحة الرئيسية واحجز من جديد واختار الفني.</p>';
  } else if(st === 'pending'){
    var pleft = pendLeftMs(d);
    var who = esc(d.technicianName || 'الفني');
    if(pleft > 0){
      hint = '<p class="note warn" style="margin:10px 0 0">الطلب عند <b>' + who + '</b> ولسه بيرد. فاضل <b data-left="' + job.id + '">' + esc(pendLeftTxt(d)) + '</b>. لو مردش في الوقت، الطلب بيرجعلك تختار فني تاني — ومش بيتحسب عليه حاجة.</p>';
    } else {
      hint = '<p class="note warn" style="margin:10px 0 0">' + who + ' مردش في الوقت. الطلب رجعلك — اختار فني تاني، ومفيش أي حاجة عليك.</p>';
    }
  } else if(st === 'cancelled'){
    var cr = String(d.cancelReason || '').trim();
    if(!/[A-Za-z\u0600-\u06FF]/.test(cr)){ cr = ''; }
    hint = '<p class="note" style="margin:10px 0 0">الطلب اتلغى' + (cr ? ': ' + esc(cr) : '.') + '</p>';
  } else if(st === 'accepted' && d.onTheWay){
    hint = '<p class="note" style="margin:10px 0 0">الفني في الطريق ناحية عنوانك.</p>';
  } else if(st === 'accepted'){
    hint = '<p class="note" style="margin:10px 0 0">الفني قبل الطلب. أول ما يتحرك ناحيتك هتشوفه هنا.</p>';
  } else if(st === 'inspected'){
    hint = '<p class="note" style="margin:10px 0 0">الفني كشف وحدد المشكلة. السعر النهائي هيوصلك، وتوافق عليه قبل ما يبدأ.</p>';
  } else if(st === 'agreed'){
    hint = '<p class="note ok" style="margin:10px 0 0">وافقت على السعر النهائي، ورقمك بقى مع الفني. لو محتاج قطع غيار، هينزل يجيبها وبعدها يبدأ الشغل.</p>';
  } else if(st === 'parts'){
    hint = '<p class="note" style="margin:10px 0 0">الفني نازل يجيب قطع الغيار.</p>';
  } else if(st === 'working'){
    hint = '<p class="note" style="margin:10px 0 0">الفني بيشتغل دلوقتي. السعر النهائي هيوصلك بعد ما يخلص، وتوافق عليه قبل ما يتقفل.</p>';
  } else if(st === 'done'){
    hint = '<p class="note ok" style="margin:10px 0 0">الشغل خلص والسعر النهائي اتوافق عليه. لو حصلت مشكلة، عندك فورم الشكوى تحت في الصفحة الرئيسية.</p>';
  }
  var actions = '';
  if(st === 'pending'){
    actions = (pendLeftMs(d) > 0)
      ? '<div class="actions"><button class="btn btn-red btn-sm" type="button" data-cancel="' + job.id + '">الغي الطلب</button></div>'
      : '<div class="actions">' +
          '<button class="btn btn-gold btn-sm" type="button" data-rebook="' + job.id + '">اختار فني تاني</button>' +
          '<button class="btn btn-red btn-sm" type="button" data-cancel="' + job.id + '">الغي الطلب</button></div>';
  } else if(st === 'open' && backFromTech){
    actions = '<div class="actions">' +
      '<button class="btn btn-gold btn-sm" type="button" data-rebook="' + job.id + '">اختار فني تاني</button>' +
      '<button class="btn btn-red btn-sm" type="button" data-cancel="' + job.id + '">الغي الطلب</button></div>';
  } else if(st === 'open' || st === 'accepted'){
    /* قبل أي سعر: الزبون بيلغي لوحده، من غير رسوم ومن غير موافقة حد */
    actions = '<div class="actions"><button class="btn btn-red btn-sm" type="button" data-cancel="' + job.id + '">الغي الطلب</button></div>';
  } else if(st === 'final'){
    actions = '<p class="note warn pricewarn">ده السعر النهائي بعد الكشف. لو وافقت عليه، رقمك بيتفتح للفني والشغل يبدأ على المبلغ ده.</p>' +
      '<div class="actions">' +
      '<button class="btn btn-green btn-sm" type="button" data-final-ok="' + job.id + '">موافق على السعر النهائي ' + money(d.price || 0) + '</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-price-complaint="' + job.id + '">شكوى عن السعر</button></div>';
  } else if(st === 'quoted'){
    var firstQ = Number(d.firstQuote) || 0;
    var nowQ = Number(d.price) || 0;
    var dropWarn = '';
    if(firstQ > 0 && nowQ > 0 && (firstQ - nowQ) > priceTolerance(firstQ)){
      dropWarn = '<p class="note warn pricewarn">⚠ أول سعر قاله الفني كان ' + money(firstQ) + '، واللي بتوافق عليه دلوقتي ' + money(nowQ) +
        ' — أقل بـ ' + money(firstQ - nowQ) + '. اللي هيتسجل ويرجعلك لو حصلت مشكلة هو ' + money(nowQ) + ' بس.</p>';
    }
    actions = (dropWarn || '<p class="note warn pricewarn">السعر اللي بتوافق عليه هو كل اللي ترجعلك لو حصلت مشكلة. لو الفني قالك اكتب أقل من اللي هتدفعه، اللي هيتسجل هو الأقل.</p>') +
      negoLine(d) +
      '<div class="actions">' +
      '<button class="btn btn-green btn-sm" type="button" data-approve="' + job.id + '">موافق على ' + money(d.price || 0) + '</button>' +
      '<button class="btn btn-gold btn-sm" type="button" data-nego="' + job.id + '">أطلب سعر تاني</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-reject="' + job.id + '">مش موافق</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-price-complaint="' + job.id + '">شكوى عن السعر</button></div>';
  } else if((st === 'approved' || st === 'in_progress') && d.onTheWay && !d.cancelRequest){
    actions = '<div class="actions">' +
      '<button class="btn btn-red btn-sm" type="button" data-cancelreq="' + job.id + '">اطلب إلغاء</button></div>';
  } else if((st === 'approved' || st === 'in_progress') && d.cancelRequest){
    actions = '<div class="actions"><span class="badge open">طلب إلغاء مستني المالك</span></div>';
  } else if(st === 'approved'){
    actions = '<div class="actions"><span class="badge done">وافقت على السعر — الفني هيكشف ويبدأ الشغل، ومفيش أي دفع قبل ما يخلص.</span></div>';
  } else if(st === 'in_progress'){
    actions = '<div class="actions"><span class="badge open">الفني بيشتغل دلوقتي</span></div>';
  } else if(st === 'done' && d.disputed){
    actions = '<div class="actions"><span class="badge err">الطلب في نزاع — المالك هيكلمك</span></div>';
  } else if(st === 'done' && !d.settled){
    actions = '<p class="note warn pricewarn">اكتب اللي دفعته فعلاً. اللي هيتسجل هو اللي بيرجعلك لو حصلت مشكلة — مش اللي دفعته في إيدك.</p>' +
      '<div class="actions"><button class="btn btn-gold btn-sm" type="button" data-paid="' + job.id + '">أكد المبلغ اللي دفعته</button>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-price-complaint="' + job.id + '">شكوى عن السعر</button></div>';
  } else if(st === 'done'){
    var rbSame = d.technicianUid ? '<button class="btn btn-ghost btn-sm" type="button" data-rebook-same="' + job.id + '">احجز نفس الفني تاني</button>' : '';
    actions = hasRated(job.id)
      ? '<div class="actions">' + rbSame + '<span class="badge done">اتقيّم — شكراً</span></div>'
      : '<div class="actions">' + rbSame + '<button class="btn btn-gold btn-sm" type="button" data-rate="' + job.id + '">قيّم الفني</button></div>';
  }
  var chatBtn = chatAllowed(d) ? '<button class="btn btn-ghost btn-sm" type="button" data-chat="' + esc(job.id) + '">الرسايل</button>' : '';
  if(chatBtn){
    if(actions.indexOf('<div class="actions">') === 0){ actions = actions.replace('<div class="actions">', '<div class="actions">' + chatBtn); }
    else { actions = '<div class="actions">' + chatBtn + '</div>' + actions; }
  }
  var liveBox = '';
  if(d.onTheWay && (st === 'accepted' || st === 'approved' || st === 'in_progress')){
    liveBox = '<div class="livewrap"><div class="livemap" id="liveMap-' + esc(job.id) + '"></div>' +
      '<p class="note liveout" id="liveOut-' + esc(job.id) + '">الفني في الطريق. بنستنى أول إشارة منه.</p></div>';
  }
  var photos = (d.photos || []).slice(0, 3).map(function(u){
    return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="" loading="lazy"></a>';
  }).join('');
  return '<article class="job" data-job="' + esc(job.id) + '">' +
    '<header><b>' + esc(d.service || 'صيانة') + '</b>' +
      '<span class="badge ' + esc(st) + '">' + esc((st === 'accepted' && d.onTheWay) ? 'الفني في الطريق' : (STATUS_LABEL[st] || st)) + '</span>' +
      '<span class="meta">' + esc(d.when || '') + '</span>' +
    '</header>' +
    '<dl>' +
      '<div><dt>المشكلة</dt><dd>' + esc(d.problem || '—') + '</dd></div>' +
      '<div><dt>المكان</dt><dd>' + zoneLine(d) + '</dd></div>' +
      /* رقم واحد بس في الشاشة: السعر النهائي */
      (Number(d.price) > 0 ? '<div><dt>السعر النهائي</dt><dd>' + money(d.price) + '</dd></div>' : '') +
      tech +
    '</dl>' +
    (photos ? '<div class="photos">' + photos + '</div>' : '') +
    (d.technicianUid ? workPhotosBlock(job, false) : '') +
    (([ 'pending','accepted','inspected','final','agreed','parts','working','quoted','approved','in_progress' ].indexOf(st) >= 0)
      ? '<div class="consent-row" data-consent-row="' + esc(job.id) + '"></div>' : '') +
    payMissLine(d, false) +
    liveBox + hint +
    (st === 'done' ? warrantyCardHtml(job, 'cust') : '') +
    (st === 'done' ? maintCardHtml(job) : '') +
    actions +
  '</article>';
}

/* «اختار فني تاني»: بنلغي الطلب اللي الفني مردش عليه، وبنحفظ بياناته كمسودة
   عشان الزبون يرجع لخطوة اختيار الفني وكل حاجة مكتوبة زي ما هي. */
function rebookSameTech(id){
  var row = (S.custRows || []).filter(function(r){ return r.id === id; })[0];
  if(!row){ toast('مش لاقيين الطلب — حدّث الصفحة وجرّب.'); return; }
  var d = row.d || {};
  var techUid = d.technicianUid || '';
  if(!techUid){ toast('الطلب ده مكنش فيه فني محدد.'); return; }
  /* نفس الطلب القديم بيتفتح تاني، بس من غير ميعاد — الزبون يختار ميعاد جديد،
     والفني بتاعه بيتحدد لوحده في آخر خطوة لو فاضي. */
  var draft = {
    t: Date.now(), step: 2,
    svc: d.service || '', trade: d.trade || '', appliance: d.appliance || '',
    problem: d.problem || '', area: d.area || '', addr: (S.contact && S.contact.address) || d.addr || '',
    when: '', date: '', period: '', payment: d.payment || 'كاش بعد الشغل',
    name: d.name || '', phone: (S.contact && S.contact.phone) || '',
    lat: d.lat, lng: d.lng, zone: d.zone || '', distanceKm: d.distanceKm || null, addrAuto: true,
    photos: [], videos: []
  };
  try{ localStorage.setItem('sanay3yDraft2', JSON.stringify(draft)); }catch(e){}
  location.href = './index.html?tech=' + encodeURIComponent(techUid) + '#book';
}

function rebookJob(id){
  var row = (S.custRows || []).filter(function(r){ return r.id === id; })[0];
  if(!row){ toast('مش لاقيين الطلب — حدّث الصفحة وجرّب.'); return; }
  var d = row.d || {};
  var draft = {
    t: Date.now(), step: 3,
    svc: d.service || '', trade: d.trade || '', appliance: d.appliance || '',
    problem: d.problem || '', area: d.area || '', addr: (S.contact && S.contact.address) || '',
    when: d.when || '', date: d.date || '', period: d.period || '', payment: d.payment || '',
    name: d.name || '', phone: (S.contact && S.contact.phone) || '',
    lat: d.lat, lng: d.lng, zone: d.zone || '', distanceKm: d.distanceKm || null, addrAuto: true,
    photos: d.photos || [], videos: d.videos || []
  };
  try{ localStorage.setItem('sanay3yDraft2', JSON.stringify(draft)); }catch(e){}
  var go = function(){ location.href = './index.html#book'; };
  fb.db.collection('jobs').doc(id).update({
    status: 'cancelled',
    cancelReason: (String(d.releaseReason) === 'declined')
      ? 'الفني اعتذر عن الطلب — والزبون اختار فني تاني'
      : 'الفني مردش في الوقت — والزبون اختار فني تاني',
    poolKeys: [],
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(go).catch(go);
}

/* «فنيين اشتغلوا معاك»: كل فني خلّص لك شغلانة، بزر حجز تاني على طول */
function pastTechsHtml(rows){
  var seen = {}, list = [];
  (rows || []).forEach(function(r){
    var d = r.d || {};
    if(!d.technicianUid){ return; }
    if((d.status || '') !== 'done'){ return; }
    if(seen[d.technicianUid]){ return; }
    seen[d.technicianUid] = 1;
    list.push({ uid: d.technicianUid, name: d.technicianName || 'صنايعي', job: r.id });
  });
  if(!list.length){ return ''; }
  return '<div class="past-techs"><p class="past-h">فنيين اشتغلوا معاك</p>' +
    list.slice(0, 5).map(function(x){
      return '<div class="past-row"><span class="past-nm">' + esc(x.name) + '</span>' +
        '<button class="btn btn-ghost btn-sm" type="button" data-rebook-same="' + esc(x.job) + '">احجز تاني</button></div>';
    }).join('') + '</div>';
}

function loadCustJobs(){
  var host = $('#custJobsList');
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  showLockBanner();
  /* تحديث حيّ: أول ما الفني يبعت السعر، الزبون يشوفه من غير ريفريش */
  var q = fb.db.collection('jobs').where('customerUid', '==', S.user.uid).limit(50);
  if(S.live.cust){ try{ S.live.cust(); }catch(e){} }
  S.live.cust = q.onSnapshot(function(snap){
      var rows = [];
      snap.forEach(function(doc){ rows.push({ id: doc.id, d: doc.data() }); });
      rows.sort(function(a, b){
        var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
        var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
        return tb - ta;
      });
      S.custRows = rows;
      /* لو المهلة خلصت والسعر لسه معلّق، بيتحدد هنا من غير ما حد يدوس حاجة */
      negoAutoSettle(rows, 'cust');
      if(!rows.length){
        host.innerHTML = '<p class="empty"><span class="big">🧾</span>مفيش طلبات لسه.<br>' +
          '<a class="btn btn-gold btn-sm" href="./#book" style="margin-top:14px">احجز أول صيانة</a></p>';
        return;
      }
      S.custRows = rows;
      /* لو الفني مردش والوقت خلص، الطلب بيرجع للسوق من غير ما الزبون يعمل حاجة */
      sweepPending(rows);
      startPendTicker();
      var blk = blockNote();
      host.innerHTML = (blk ? '<p class="note warn" style="margin:0 0 10px">' + blk + '</p>' : '') + pastTechsHtml(rows) + rows.map(jobCardCust).join('');
      rows.forEach(function(r){ if(r.d.status !== 'cancelled' && r.d.status !== 'open'){ hydrateExtras(host, r.id, r.d.price); } });
      hydrateTechFace(host, rows);
      hydrateWorkPhotos(host, rows);
      hydrateLive(host, rows);
      hydrateWarranty(host, rows, 'cust');
      bindJobActions(host);
      $$('[data-rate]', host).forEach(function(b){
        b.addEventListener('click', function(){
          var id = b.getAttribute('data-rate');
          for(var i = 0; i < rows.length; i++){ if(rows[i].id === id){ openRate(rows[i]); return; } }
        });
      });
      $$('[data-cancelreq]', host).forEach(function(b){
        b.addEventListener('click', async function(){
          var id = b.getAttribute('data-cancelreq');
          var fee = cfgNum('cancelFee', 50);
          var why = await askText('الفني في الطريق',
            'الفني اتحرك ناحية عنوانك. لو أكدت الإلغاء، بيتحسب عليك ' + money(fee) +
            ' بتتدفع للفني، والطلب بيروح للمالك يوافق أو يرفض. مش هتقدر تحجز تاني قبل ما تسددها.',
            'سبب الإلغاء (إجباري)');
          if(why === null) return;
          busy(b, true, 'بنبعت…');
          fb.db.collection('jobs').doc(id).update({
            cancelRequest: { reason: why, by: S.user.uid, at: new Date() },
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).then(function(){
            return fb.db.collection('users').doc(S.user.uid).update({
              cancelFeeDue: fee, cancelFeeJobId: id, cancelFeeAt: firebase.firestore.FieldValue.serverTimestamp()
            });
          }).then(function(){
            toast('طلب الإلغاء اتبعت للمالك');
            loadCustJobs();
          }).catch(function(){ busy(b, false); toast('ما اتبعتش. جرّب تاني.'); });
        });
      });
      $$('[data-cancel]', host).forEach(function(b){
        b.addEventListener('click', async function(){
          var id = b.getAttribute('data-cancel');
          /* custRow بترجّع بيانات الطلب نفسها، مش {id, d} */
          var d = custRow(id) || {};
          /* قبل ما الفني يقبل: الإلغاء مجاني. بعد القبول: غرامة + وقف حجز يوم */
          var assigned = !!(d && d.technicianUid);
          var fee = assigned ? cfgNum('cancelFeeCust', 20) : 0;
          var days = cfgNum('custBlockDays', 1);
          var until = new Date(Date.now() + days * 86400000);
          var hint = assigned
            ? ('الفني ' + (d.technicianName || '') + ' قبل الطلب. لو أكدت الإلغاء بيتحسب عليك ' + money(fee) +
               ' على حسابك، والحجز بيتوقف عليك لحد ' + until.toLocaleDateString('ar-EG') +
               '. لو مش عايز تدفعها، كلّم الفني الأول.')
            : 'لو فني قبل الطلب، كلّمه الأول. اكتب سبب الإلغاء.';
          var why = await askText(assigned ? 'تلغي الطلب بعد ما الفني قبله؟' : 'تلغي الطلب؟', hint, 'سبب الإلغاء');
          if(why === null) return;
          why = String(why).trim();
          if(!/[A-Za-z\u0600-\u06FF]/.test(why)){ why = 'إلغاء من الزبون'; }
          busy(b, true, 'بنلغي…');
          var ts = firebase.firestore.FieldValue.serverTimestamp();
          fb.db.collection('jobs').doc(id).update({
            status: 'cancelled',
            cancelReason: why,
            cancelBy: 'customer',
            cancelledAt: ts,
            poolKeys: [],
            updatedAt: ts
          }).then(function(){
            return releaseSlotLock(d);
          }).then(function(released){
            if(released === false){ toast('الميعاد لسه محجوز — كلّمنا لو حصلت مشكلة.'); }
            if(!assigned){ return null; }
            return fb.db.collection('users').doc(S.user.uid).update({
              cancelFeeDue: fee,
              cancelFeeJobId: id,
              cancelFeeAt: ts,
              bookingBlockUntil: firebase.firestore.Timestamp.fromDate(until)
            });
          }).then(function(){
            toast(assigned ? ('الطلب اتلغى، واتحسب عليك ' + money(fee)) : 'الطلب اتلغى');
            return loadProfile(S.user.uid);
          }).then(function(){ loadCustJobs(); })
            .catch(function(){
              busy(b, false);
              toast('الالغاء ما كملش. جرّب تاني.');
            });
        });
      });
    }, function(e){
      host.innerHTML = '<p class="empty">مش قادرين نجيب طلباتك دلوقتي' + (e && e.code ? ' (' + esc(e.code) + ')' : '') + '.</p>';
    });
}

/* ======================= ١١أ) السعر والتحصيل ======================= */
function jobRef(id){ return fb.db.collection('jobs').doc(id); }
function minPrice(){ return cfgNum('minJobPrice', 150); }

/* بنسأل المبلغ في نافذة جوه الصفحة، مش prompt المتصفح */
var amtResolve = null;
var amtMin = 0;
var txtResolve = null;
function askText(title, hint, label){
  return new Promise(function(resolve){
    var d = $('#txtModal');
    if(!d){ resolve(null); return; }
    txtResolve = resolve;
    $('#txtTitle').textContent = title;
    $('#txtHint').textContent = hint || '';
    $('#txtLabel').textContent = label || 'السبب';
    $('#txtInput').value = '';
    errBox($('#txtErr'), '');
    if(typeof d.showModal === 'function'){ d.showModal(); } else { d.setAttribute('open', ''); }
    setTimeout(function(){ try{ $('#txtInput').focus(); }catch(e){} }, 150);
  });
}
function closeTxt(val){
  var d = $('#txtModal');
  if(d && d.close){ try{ d.close(); }catch(e){ d.removeAttribute('open'); } }
  else if(d){ d.removeAttribute('open'); }
  var r = txtResolve; txtResolve = null;
  if(r) r(val);
}
function askAmount(title, hint, dflt, min){
  return new Promise(function(resolve){
    var d = $('#amtModal');
    if(!d){ resolve(null); return; }
    amtMin = (typeof min === 'number') ? min : 0;
    amtResolve = resolve;
    $('#amtTitle').textContent = title;
    $('#amtHint').textContent = hint || '';
    $('#amtInput').value = dflt ? String(dflt) : '';
    errBox($('#amtErr'), '');
    if(typeof d.showModal === 'function'){ d.showModal(); } else { d.setAttribute('open', ''); }
    setTimeout(function(){ try{ $('#amtInput').focus(); }catch(e){} }, 150);
  });
}
function closeAmt(val){
  var d = $('#amtModal');
  if(d && d.close){ try{ d.close(); }catch(e){ d.removeAttribute('open'); } }
  else if(d){ d.removeAttribute('open'); }
  var r = amtResolve; amtResolve = null;
  if(r) r(val);
}
/* الفني بيكتب زي ما هو متعوّد: «١٥٠» أو «۱۵۰» أو «150».
   بنحوّل الأرقام العربي والفارسي لإنجليزي، والفاصلة العشرية العربية لنقطة،
   قبل أي حساب — وأي حاجة مش رقم بتترفض زي الأول. */
function asciiDigits(s){
  return String(s == null ? '' : s)
    .replace(/[\u0660-\u0669]/g, function(c){ return String(c.charCodeAt(0) - 0x0660); })
    .replace(/[\u06F0-\u06F9]/g, function(c){ return String(c.charCodeAt(0) - 0x06F0); })
    .replace(/[\u066B]/g, '.').replace(/[\u066C]/g, '');
}
/* حظر الحجز بعد إلغاء بعد القبول: التاريخ محفوظ على حساب الزبون نفسه */
function blockUntilMs(){
  var b = S.profile && S.profile.bookingBlockUntil;
  if(!b){ return 0; }
  if(typeof b.toMillis === 'function'){ return b.toMillis(); }
  if(b.seconds){ return b.seconds * 1000; }
  return 0;
}
function blockNote(){
  var until = blockUntilMs();
  var fee = Number(S.profile && S.profile.cancelFeeDue) || 0;
  var parts = [];
  if(fee > 0){ parts.push('عليك غرامة إلغاء ' + money(fee) + '.'); }
  if(until > Date.now()){
    parts.push('الحجز متوقف على حسابك لحد ' + new Date(until).toLocaleDateString('ar-EG') + '.');
  }
  if(!parts.length){ return ''; }
  return parts.join(' ') + ' ده بعد إلغاء طلب بعد ما الفني قبله.';
}

function readAmt(){
  var v = asciiDigits($('#amtInput').value).replace(/[^0-9.]/g, '');
  if(!v){ errBox($('#amtErr'), 'اكتب المبلغ.'); return null; }
  var n = Math.round(Number(v));
  if(!n || isNaN(n)){ errBox($('#amtErr'), 'المبلغ مش صح.'); return null; }
  /* الحد الأدنى بيتقال جوه النافذة، والنافذة بتفضل مفتوحة عشان يعدّل الرقم */
  if(amtMin && n < amtMin){ errBox($('#amtErr'), 'أقل مبلغ مسموح ' + money(amtMin) + ' — عدّل الرقم.'); return null; }
  return n;
}

/* التسعير: ٣ محاولات بالكتير في الطلب الواحد، وبعدها الطلب بيستنى المالك.
   ولما الزبون يرفض السعر، الميعاد بيتفك، فالفني يقدر يحجزه حد تاني. */
function quoteJob(id, price){
  if(price < minPrice()){ toast('أقل سعر مسموح ' + money(minPrice())); return Promise.reject(new Error('low')); }
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).get().then(function(snap){
    var d = (snap && snap.exists) ? snap.data() : {};
    var used = Number(d.quoteCount) || 0;
    if(used >= 3){ toast('وصلت ٣ محاولات سعر في الطلب ده — الطلب اتحول للمالك.'); throw new Error('cap'); }
    var slotId = d.slotId || '';
    var lockRef = slotId ? fb.db.collection('slotLocks').doc(S.user.uid + '_' + slotId) : null;
    var lockStep = Promise.resolve();
    if(lockRef){
      lockStep = lockRef.get().then(function(l){
        if(l.exists && l.data().uid !== S.user.uid){ toast('الميعاد ده اتحجز لحد تاني — اختار ميعاد من الأجندة.'); throw new Error('slot_taken'); }
        if(l.exists){ return; }
        return lockRef.set({ uid: S.user.uid, slotId: slotId, lockKey: S.user.uid + '_' + slotId, jobId: id, createdAt: ts });
      });
    }
    return lockStep.then(function(){
      var patch = {
        status: 'quoted',
        price: price,
        quoteCount: used + 1,
        priceAt: ts,
        updatedAt: ts
      };
      /* أول سعر قاله الفني بيتحفظ مرة واحدة ومش بيتغيّر — عشان نقدر نقارن بيه بعدين */
      if(used === 0 && !(Number(d.firstQuote) > 0)){ patch.firstQuote = price; }
      return jobRef(id).update(patch);
    });
  });
}
function startJob(id){
  return jobRef(id).update({
    status: 'in_progress',
    startedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(r){
    pushJobCustomer(id, 'صنايعي — الفني بدأ الشغل', 'الفني بدأ ينفّذ الشغل في طلبك. تقدر تتابع من الموقع.');
    return r;
  });
}
function finishJob(id, amount){
  if(amount < minPrice()){ toast('المبلغ النهائي مش أقل من ' + money(minPrice())); return Promise.reject(new Error('low')); }
  /* سقف المبلغ النهائي = السعر اللي الزبون وافق عليه + الإضافات اللي وافق عليها.
     أي زيادة عن كده محتاجة موافقة جديدة، مش رقم أكبر يتكتب. */
  return jobRef(id).get().then(function(snap){
    var d = (snap && snap.exists) ? snap.data() : {};
    var cap = (Number(d.price) || 0) + (Number(d.extrasApproved) || 0);
    if(cap > 0 && amount > cap){
      toast('أقصى مبلغ الزبون وافق عليه ' + money(cap) + '. لو محتاج أكتر، ابعت طلب موافقة جديد.');
      throw new Error('over');
    }
    return jobRef(id).update({
      status: 'done',
      finalAmount: amount,
      settled: false,
      finalAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function(r){
      pushJobCustomer(id, 'صنايعي — الفني سجّل المبلغ النهائي', 'افتح الموقع تشوف المبلغ النهائي وتأكده.');
      maintScheduleById(id);
      return r;
    });
  });
}
/* السلسلة الجديدة: كشف ← سعر نهائي ← موافقة ← قطع غيار ← شغل ← قفل.
   مفيش سعر قبل الكشف، ومفيش سعر مبدئي ولا مقدّم. */
function markInspected(id){
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).update({ status:'inspected', inspectedAt: ts, updatedAt: ts });
}
function sendFinalPrice(id, amount){
  if(amount < minPrice()){ toast('أقل سعر مسموح ' + money(minPrice())); return Promise.reject(new Error('low')); }
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).get().then(function(snap){
    var d = (snap && snap.exists) ? snap.data() : {};
    var used = Number(d.quoteCount) || 0;
    if(used >= 3){ toast('وصلت ٣ محاولات سعر في الطلب ده — الطلب اتحول للمالك.'); throw new Error('cap'); }
    var patch = { status:'final', price: amount, priceAt: ts, quoteCount: used + 1, updatedAt: ts };
    if(used === 0 && !(Number(d.firstQuote) > 0)){ patch.firstQuote = amount; }
    return jobRef(id).update(patch);
  });
}
function acceptFinalPrice(id){
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  var uid = S.user.uid;
  return jobRef(id).get().then(function(snap){
    var d = (snap && snap.exists) ? snap.data() : {};
    var price = Number(d.price) || 0;
    return fb.db.collection('users').doc(uid).get().then(function(us){
      var credits = us.exists ? (Number(us.data().giftCredit) || 0) : 0;
      if(!credits || price <= 0 || !d.technicianUid){ return { disc: 0, credits: credits }; }
      return giftDiscountFor(price, d.technicianUid).then(function(disc){ return { disc: disc, credits: credits }; });
    }).then(function(r){
      var patch = {
        status:'agreed', finalApprovedBy: uid, finalApprovedAt: ts,
        priceApprovedBy: uid, priceApprovedAt: ts, updatedAt: ts
      };
      var chain = Promise.resolve();
      if(r.disc > 0){
        patch.giftCreditUsed = true;
        patch.giftDiscount = r.disc;
        chain = fb.db.collection('users').doc(uid).set(
          { giftCredit: r.credits - 1, giftUsedAt: ts, updatedAt: ts }, { merge: true });
      }
      return chain.then(function(){ return jobRef(id).update(patch); });
    });
  });
}
function goForParts(id){
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).update({ status:'parts', partsAt: ts, updatedAt: ts });
}
function startWork(id){
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).update({ status:'working', workStartedAt: ts, updatedAt: ts }).then(function(r){
    pushJobCustomer(id, 'صنايعي — الفني بدأ الشغل', 'الفني بدأ ينفّذ الشغل في طلبك. تقدر تتابع من الموقع.');
    return r;
  });
}
/* القفل: المبلغ النهائي هو السعر اللي الزبون وافق عليه — مش رقم جديد */
function closeJob(id){
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return jobRef(id).get().then(function(snap){
    var d = (snap && snap.exists) ? snap.data() : {};
    var agreed = Number(d.price) || 0;
    /* finalAmount لازم يساوي السعر المتفق عليه (قاعدة فايرستور بتتحقق من ده).
       خصم الهدية بيتسجل في giftDiscount، واللي بيتدفع = finalAmount - giftDiscount. */
    return jobRef(id).update({
      status:'done', finalAmount: agreed, doneAt: ts, closedAt: ts,
      settled: false, updatedAt: ts
    }).then(function(r){
      pushJobCustomer(id, 'صنايعي — الشغل خلص', 'الفني قفل الطلب. افتح الموقع، راجع الشغل، وأكد المبلغ.');
      maintScheduleById(id);
      return r;
    });
  });
}

function approvePrice(id){
  return jobRef(id).update({
    status: 'approved',
    priceApprovedBy: S.user.uid,
    priceApprovedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}
function rejectPrice(id){
  var row = custRow(id);
  return jobRef(id).update({
    status: 'accepted',
    price: 0,
    priceAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    /* السعر اترفض: ميعاد الفني بيتفك فوراً بدل ما يفضل محجوز على طلب واقف */
    return releaseSlotLock(row);
  });
}
/* قفل الميعاد بيتفتح تاني أول ما الشغل يتقفل أو يتلغي.
   من غير كده ميعاد الفني يفضل محجوز للأبد ومحدش يقدر يحجزه تاني. */
function releaseSlotLock(d){
  if(!d || !d.technicianUid || !d.slotId){ return Promise.resolve(false); }
  var ref = fb.db.collection('slotLocks').doc(d.technicianUid + '_' + d.slotId);
  /* الميعاد لازم يتفك فعلًا: لو الفك فشل مرة، بنجرّب تاني وبعدها بنقول للمستخدم */
  return ref.delete().then(function(){ return true; }).catch(function(){
    return ref.delete().then(function(){ return true; }).catch(function(){ return false; });
  });
}
/* سبب إن الطلب فاضل مفتوح بعد ما الزبون أكد مبلغ مختلف.
   السطر بيتقري من الطلب نفسه (paidExpected/paidAmount) — مش من متغير في الصفحة،
   عشان يفضل ظاهر بعد الريفريش وعند الفني كمان. */
function payMissLine(d, forTech){
  if(!d || typeof d.paidExpected !== 'number' || typeof d.paidAmount !== 'number'){ return ''; }
  if(d.paidAmount === d.paidExpected){ return ''; }
  return '<p class="note err pay-miss">' + (forTech
    ? ('الزبون كتب إنه دفع ' + money(d.paidAmount) + ' وإنت سجلت ' + money(d.paidExpected) + '. الطلب فاضل مفتوح لحد ما تتفقوا.')
    : ('المبلغ اللي كتبته (' + money(d.paidAmount) + ') مش زي اللي الفني سجله (' + money(d.paidExpected) + '). الطلب هيفضل مفتوح لحد ما تتفقوا — كلّم الفني أو اكتب المبلغ الصح.')) + '</p>';
}
function custRow(id){
  var rows = S.custRows || [];
  for(var i = 0; i < rows.length; i++){ if(rows[i].id === id){ return rows[i].d; } }
  return null;
}
function confirmPaid(id, amount, finalAmount){
  var settled = amount === finalAmount;
  return jobRef(id).update({
    paidAmount: amount,
    /* اللي الفني سجله بيتحفظ مع اللي الزبون كتبه — السطر اللي بيشرح ليه الطلب
       لسه مفتوح بيتقري من الحقلين دول، فبيفضل ظاهر بعد أي ريفريش */
    paidExpected: finalAmount,
    paidBy: S.user.uid,
    paidAt: firebase.firestore.FieldValue.serverTimestamp(),
    settled: settled,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){
    /* أول ما المبلغين يتطابقوا، العمولة بتتحسب وتتسجل على الطلب نفسه،
       والميعاد بيتفتح تاني عشان الفني يقدر ياخد شغل في نفس الفترة */
    if(!settled){ return; }
    var row = custRow(id);
    return releaseSlotLock(row)
      .then(function(){ return recordCommission(id); })
      /* العدّادين بيتحركوا بعد ما الطلب يتسدد — فالهدية بتتفتح للطلب اللي بعده،
         مش للطلب اللي كسبها */
      .then(function(){ return bumpCustGift(S.user.uid); });
  });
}

/* ===== رصيد الرقم من الدفتر =====
   الدفتر هو الأصل: عمولات وغرامات ناقص الدفعات والإعفاءات.
   مستند الرقم (phones.debt) مجرد نسخة منه، ولازم يطابقه دايمًا. */
function ledgerDebtOf(list, key, uid){
  var owed = 0;
  (list || []).forEach(function(e){
    /* القيود بتيجي من ledgerEntriesFor بشكل {id, d}، وأحيانًا snapshot ليه data() */
    var v = (e && e.d) ? e.d : (e && e.data ? e.data() : (e || {}));
    var a = Number(v.amount) || 0;
    var mine = (key && v.phoneKey === key) || (uid && v.technicianUid === uid);
    if(!mine){ return; }
    /* «urgent» مش هنا عن قصد: الزيادة فلوس الفني، مش مستحق عليه */
    if(v.type === 'commission' || v.type === 'fine' || v.type === 'carry'){ owed += a; }
    else if(v.type === 'payment' || v.type === 'waive'){ owed -= a; }
  });
  return Math.max(0, Math.round(owed));
}
/* كل قيود الدفتر اللي تخص رقم أو حساب — بالرقم وبالحساب، واللي مالوش رقم قديم بيتلقط بالحساب */
function ledgerEntriesFor(key, uid){
  var qs = [];
  if(key){ qs.push(fb.db.collection('ledger').where('phoneKey','==',key).get()); }
  if(uid){ qs.push(fb.db.collection('ledger').where('technicianUid','==',uid).get()); }
  if(!qs.length){ return Promise.resolve([]); }
  /* قراءة ناقصة أخطر من قراءة فاشلة: لو أي استعلام رجع بخطأ بنرجّع null
     بدل ما نحسب الدفتر صفر ونكتب قيد مرحّل بأكبر من الفرق الحقيقي. */
  return Promise.all(qs).then(function(rs){
    var seen = {}, out = [];
    rs.forEach(function(s){
      s.forEach(function(d){ if(!seen[d.id]){ seen[d.id] = 1; out.push({ id: d.id, d: d.data() || {} }); } });
    });
    return out;
  }).catch(function(){ return null; });
}
/* مزامنة رصيد رقم واحد من الدفتر — بترجّع الفرق اللي اتصلّح */
function syncPhoneDebt(key, uid){
  if(!key){ return Promise.resolve(0); }
  return Promise.all([
    ledgerEntriesFor(key, uid),
    fb.db.collection('phones').doc(key).get()
  ]).then(function(r){
    if(r[0] === null){ throw new Error('ledger_unreadable'); }
    var owed = ledgerDebtOf(r[0], key, uid);
    var pd = r[1].exists ? (r[1].data() || {}) : {};
    var was = Number(pd.debt) || 0;
    if(owed === was){ return 0; }
    /* الفلوس ما بتنقصش أبدًا بالمزامنة. لو الرقم بيقول أكتر من الدفتر، الفرق بيتكتب
       في الدفتر كقيد «رصيد مرحّل» — الرقمين يتفقوا والفلوس تفضل زي ما هي. */
    if(owed < was){
      return fb.db.collection('ledger').doc().set({
        type: 'carry', technicianUid: uid || '', phoneKey: key,
        amount: was - owed, note: 'debt_sync', by: (S.user && S.user.uid) || '',
        at: firebase.firestore.FieldValue.serverTimestamp()
      }).then(function(){
        return fb.db.collection('phones').doc(key).set({
          debt: was, debtLedger: was, debtSyncedAt: firebase.firestore.FieldValue.serverTimestamp()
        }, { merge: true }).then(function(){ return 0; });
      }).catch(function(){ return 0; });
    }
    return fb.db.collection('phones').doc(key).set({
      debt: owed, debtLedger: owed, debtSyncedAt: firebase.firestore.FieldValue.serverTimestamp()
    }, { merge: true }).then(function(){ return owed - was; }).catch(function(){ return 0; });
  }).catch(function(){ return 0; });
}

/* العمولة: نسبة من المبلغ النهائي بحد أدنى، وأول شغلانات مجانية على الرقم */
function recordCommission(id){
  return applyCommission(id, custRow(id), S.user && S.user.uid);
}
/* معادلة العمولة واحدة، بتتنادى من الزبون ومن المالك — من غير ما رقم يضيع */
/* ======================= الهدايا =======================
   الفني: كل ٢٥ شغلانة مقفولة → شغلانتين من غير عمولة (بياخد السعر كامل).
   الزبون: كل ١٠ طلبات مقفولة → خصم على الطلب الجاي بقيمة العمولة اللي كان
   الفني هيدفعها (١٠٪ وبحد أقصى ١٠٠ جنيه). الخصم بيتطبق لوحده وقت الموافقة
   على السعر، والطلب بيتسجل هدية فالفني مبيتحسبش عليه عمولة — يعني اللي
   بيوصله نفس اللي بيوصله في طلب عادي، والمنصة بتكسب صفر على الطلب ده.
   العدّادات بتتحرك على الشغل المقفول بس، مش على الملغي. */
var GIFT = { techEvery: 25, techFree: 2, custEvery: 10, custCap: 100 };

/* عدّاد الفني: بيزيد مرة واحدة لكل طلب بيتقفل، وكل ٢٥ بيدّي شغلانتين مجانيتين */
function bumpTechGift(uid){
  if(!uid){ return Promise.resolve(null); }
  var ref = fb.db.collection('techs').doc(uid);
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return ref.get().then(function(s){
    var d = s.exists ? (s.data() || {}) : {};
    var done = (Number(d.giftDone) || 0) + 1;
    var patch = { giftDone: done, updatedAt: ts };
    if(done % GIFT.techEvery === 0){
      patch.giftFree = (Number(d.giftFree) || 0) + GIFT.techFree;
      patch.giftLastAt = ts;
    }
    return ref.set(patch, { merge: true });
  }).catch(function(){ return null; });
}

/* عدّاد الزبون: بيزيد على الطلب المسدَّد، وكل ١٠ بيدّي هدية واحدة */
function bumpCustGift(uid){
  if(!uid){ return Promise.resolve(null); }
  var ref = fb.db.collection('users').doc(uid);
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  return ref.get().then(function(s){
    var d = s.exists ? (s.data() || {}) : {};
    var done = (Number(d.giftDone) || 0) + 1;
    var patch = { giftDone: done, updatedAt: ts };
    if(done % GIFT.custEvery === 0){
      patch.giftCredit = (Number(d.giftCredit) || 0) + 1;
      patch.giftLastAt = ts;
    }
    return ref.set(patch, { merge: true });
  }).catch(function(){ return null; });
}

/* الخصم = العمولة اللي كان الفني هيدفعها. لو الفني لسه في شغله المجاني
   أو عنده هدية شغل، عمولته صفر — فالخصم صفر والهدية بتفضل للزبون. */
function giftDiscountFor(price, techUid){
  var freeJobs = cfgNum('freeJobs', 3);
  return fb.db.collection('techs').doc(techUid).get().then(function(t){
    var d = t.exists ? (t.data() || {}) : {};
    if((Number(d.giftFree) || 0) > 0){ return 0; }
    var key = d.phoneKey || '';
    var ph = key ? fb.db.collection('phones').doc(key).get() : Promise.resolve(null);
    return ph.then(function(snap){
      var used = (snap && snap.exists && typeof snap.data().freeUsed === 'number') ? snap.data().freeUsed : 0;
      if(used < freeJobs){ return 0; }
      var comm = Math.max(cfgNum('minCommission', 10), Math.round(price * cfgNum('commissionRate', 10) / 100));
      return Math.min(comm, GIFT.custCap);
    });
  }).catch(function(){ return 0; });
}

/* كارت الهدايا — في حساب الزبون وفي أرباح الفني */
function paintGifts(){
  var cust = document.getElementById('giftBoxCust');
  var tech = document.getElementById('giftBoxTech');
  if(cust && S.user){
    fb.db.collection('users').doc(S.user.uid).get().then(function(s){
      var d = s.exists ? (s.data() || {}) : {};
      var done = Number(d.giftDone) || 0;
      var credits = Number(d.giftCredit) || 0;
      var left = GIFT.custEvery - (done % GIFT.custEvery);
      cust.hidden = false;
      cust.innerHTML = '<div class="giftcard">' +
        '<div class="gift-head"><b>الهدايا</b>' + (credits > 0 ? '<span class="gift-badge">' + credits + ' هدية مستنية</span>' : '') + '</div>' +
        '<p class="gift-count">' + (done % GIFT.custEvery) + ' من ' + GIFT.custEvery + ' طلبات</p>' +
        '<div class="gift-bar"><i style="width:' + Math.round(((done % GIFT.custEvery) / GIFT.custEvery) * 100) + '%"></i></div>' +
        '<p class="gift-next">' + (credits > 0
          ? 'هديتك جاهزة: خصم بقيمة العمولة (بحد أقصى ' + money(GIFT.custCap) + ') بيتطبق لوحده على أول طلب جاي.'
          : ('فاضل ' + left + ' طلب وتاخد خصم على اللي بعده.')) + '</p>' +
      '</div>';
    }).catch(function(){ cust.hidden = true; });
  }
  if(tech && S.user){
    fb.db.collection('techs').doc(S.user.uid).get().then(function(s){
      var d = s.exists ? (s.data() || {}) : {};
      var done = Number(d.giftDone) || 0;
      var free = Number(d.giftFree) || 0;
      var left = GIFT.techEvery - (done % GIFT.techEvery);
      tech.hidden = false;
      tech.innerHTML = '<div class="giftcard">' +
        '<div class="gift-head"><b>الهدايا</b>' + (free > 0 ? '<span class="gift-badge">' + free + ' شغلانة من غير عمولة</span>' : '') + '</div>' +
        '<p class="gift-count">' + (done % GIFT.techEvery) + ' من ' + GIFT.techEvery + ' شغلانة</p>' +
        '<div class="gift-bar"><i style="width:' + Math.round(((done % GIFT.techEvery) / GIFT.techEvery) * 100) + '%"></i></div>' +
        '<p class="gift-next">' + (free > 0
          ? 'معاك ' + free + ' شغلانة من غير عمولة — بتتخصم لوحدها من أول شغل جاي، وبتاخد السعر كامل.'
          : ('فاضل ' + left + ' شغلانة وتاخد شغلانتين من غير عمولة.')) + '</p>' +
      '</div>';
    }).catch(function(){ tech.hidden = true; });
  }
}

/* زيادة الطلب العاجل: محفوظة في مستند التواصل بتاع الطلب (مفيش حقل عليها في الطلب
   نفسه لأن القواعد المنشورة بتقبل قائمة حقول محددة). بترجع 0 لو الطلب مش عاجل. */
function jobUrgentFee(id){
  return fb.db.collection('jobs').doc(id).collection('private').doc('contact').get()
    .then(function(s){
      var c = (s && s.exists) ? (s.data() || {}) : {};
      var v = Number(c.urgentPremium) || 0;
      return (c.urgent === true && v > 0) ? Math.round(v) : 0;
    }).catch(function(){ return 0; });
}

function applyCommission(id, d, byUid){
  if(!d || !d.technicianUid || d.commission != null){ return Promise.resolve(null); }
  /* العمولة على سعر الشغل بس — الإضافات بتتاخد بسعرها من غير عمولة */
  var amount = (typeof d.price === 'number' && d.price > 0) ? d.price : (d.finalAmount || 0);
  var freeJobs = cfgNum('freeJobs', 3);
  /* زيادة الطلب العاجل بتتقرا الأول: هي جزء من اللي بيتحسب على الفني مع العمولة.
     القواعد المنشورة بتربط رصيد الرقم بالعمولة المكتوبة على الطلب نفسه،
     فالمبلغ بيتكتب في خانة العمولة كإجمالي اللي على الفني، والدفتر بيفصل الجزئين. */
  return jobUrgentFee(id).then(function(premium){
  return fb.db.collection('techs').doc(d.technicianUid).get().then(function(t){
    var key = t.exists ? (t.data().phoneKey || '') : '';
    var giftFree = t.exists ? (Number(t.data().giftFree) || 0) : 0;
    if(!key){ return null; }
    return fb.db.collection('phones').doc(key).get().then(function(ph){
      var pd = ph.exists ? ph.data() : {};
      var freeUsed = typeof pd.freeUsed === 'number' ? pd.freeUsed : 0;
      /* هدية الشغل للفني: عمولة صفر والرصيد بيقل. هدية الزبون: الخصم حل مكان
         العمولة، فبرضه صفر — الفني بياخد نفس الصافي في الحالتين. */
      var useGift = giftFree > 0 && !d.giftCreditUsed;
      /* العمولة على الإجمالي: سعر الشغل + زيادة الطلب العاجل. الزيادة نفسها للفني،
         فالفرق الوحيد إن العمولة بقت أكبر شوية — وده اللي بيبان في خانة العمولة. */
      var base = amount + premium;
      var comm = (useGift || d.giftCreditUsed || freeUsed < freeJobs)
        ? 0
        : Math.max(cfgNum('minCommission', 10), Math.round(base * cfgNum('commissionRate', 10) / 100));
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      var debtNow = typeof pd.debt === 'number' ? pd.debt : 0;
      var cap = cfgNum('debtCap', 400);
      var batch = fb.db.batch();
      var entry = {
        type: 'commission', technicianUid: d.technicianUid, jobId: id,
        amount: comm, phoneKey: key, at: ts
      };
      if(byUid){ entry.by = byUid; }
      if(useGift){ entry.gift = 'tech'; }
      if(d.giftCreditUsed){ entry.gift = 'customer'; entry.giftDiscount = Number(d.giftDiscount) || 0; }
      /* الزيادة للفني مش للمنصة: هو بياخدها كاش من الزبون. اللي بيتحسب عليه
         هو العمولة بس، والعمولة نفسها محسوبة على الإجمالي (سعر الشغل + الزيادة).
         قيد «urgent» في الدفتر تسجيل للفلوس اللي خدها الفني — مش مستحق عليه،
         فمش داخل في رصيده ولا في سقف المديونية. */
      /* الطلب والدفتر والرصيد في دفعة واحدة — لو واحدة فشلت مفيش حاجة بتتكتب،
         فمستحيل يبقى الطلب مسجّل والدفتر أو الرصيد ناقص. */
      batch.update(jobRef(id), { commission: comm, commissionAt: ts });
      batch.set(fb.db.collection('ledger').doc(), entry);
      if(premium > 0){
        batch.set(fb.db.collection('ledger').doc(), {
          type: 'urgent', technicianUid: d.technicianUid, jobId: id,
          amount: premium, phoneKey: key, at: ts, by: byUid || '', keptBy: 'technician'
        });
      }
      /* مش قفل فوري: أول مرة يعدّي الحد بنديله تحذير بمهلة، والشغل بيكمل عادي */
      var crossed = comm > 0 && debtNow + comm >= cap && !pd.warnedAt;
      var phoneUpd = {
        freeUsed: freeUsed + 1, debt: debtNow + comm,
        lastJobId: id, lastCommission: comm, updatedAt: ts
      };
      if(crossed){
        phoneUpd.warnedAt = ts;
        phoneUpd.warnCount = (typeof pd.warnCount === 'number' ? pd.warnCount : 0) + 1;
      }
      batch.update(fb.db.collection('phones').doc(key), phoneUpd);
      if(useGift){
        batch.set(fb.db.collection('techs').doc(d.technicianUid),
          { giftFree: giftFree - 1, giftUsedAt: ts, updatedAt: ts }, { merge: true });
      }
      return batch.commit().then(function(){
        return { comm: comm, premium: premium, debt: debtNow + comm, key: key };
      });
    });
  }).catch(function(){ return null; });
  }).catch(function(){ return null; });
}

/* ======================= إحالة الصنايعية =======================
   الفني بيعرّف فني تاني برقم موبايله، والاتنين بياخدوا شغلانتين من غير عمولة
   بعد ما الفني الجديد يخلّص أول شغلانة. مفيش نسبة عمولة بتتغير ومفيش فلوس
   بتتدفع: المكافأة شغل مجاني على نفس آلية «أول شغلانات مجانية» اللي شغالة.
   كل الكتابة على مستند صاحبه: الفني الجديد بيكتب مين عرّفه على مستند رقمه هو،
   وكل واحد بيدّي نفسه الشغل المجاني على مستنده هو — فمحدش بيقدر يكتب على
   حساب حد تاني، والقواعد المنشورة كفاية من غير أي تعديل فيها. */
var REFERRAL = { free: 2, fromJobs: 1 };

function myPhoneKey(){ return (S.profile && S.profile.phoneKey) || ''; }

/* رقم الفني اللي عرّفني → حسابه. بيرجع {uid, name} أو null لو مش فني مسجل */
function resolveReferrer(phone){
  var key = phoneKeyOf(phone);
  if(!key){ return Promise.resolve(null); }
  return fb.db.collection('phones').doc(key).get().then(function(sn){
    var uid = sn.exists ? (sn.data().uid || '') : '';
    if(!uid){ return null; }
    return fb.db.collection('techs').doc(uid).get().then(function(t){
      if(!t.exists){ return null; }
      return { uid: uid, name: (t.data().name || 'فني') };
    });
  }).catch(function(){ return null; });
}

/* المكافأة بتتصرف لوحدها أول ما التطبيق يفتح — مفيش سيرفر بيشتغل من نفسه
   على الخطة المجانية، فكل طرف بيصرف مكافأته من عنده هو.
   (١) الفني الجاي بكود: أول شغلانة تخلص → شغلانتين من غير عمولة له.
   (٢) اللي عرّفه: كل فني جاي بكوده خلّص أول شغلانة → شغلانتين من غير عمولة له. */
function applyReferralRewards(){
  if(!S.user || !S.profile || S.profile.role !== 'technician'){ return Promise.resolve(false); }
  var key = myPhoneKey();
  if(!key){ return Promise.resolve(false); }
  var phRef = fb.db.collection('phones').doc(key);
  var techRef = fb.db.collection('techs').doc(S.user.uid);
  var ts = firebase.firestore.FieldValue.serverTimestamp();
  var changed = false;
  var grant = function(add){
    return techRef.get().then(function(t){
      var giftFree = t.exists ? (Number(t.data().giftFree) || 0) : 0;
      var b = fb.db.batch();
      b.set(techRef, { giftFree: giftFree + add, giftLastAt: ts, updatedAt: ts }, { merge: true });
      return b;
    });
  };
  return phRef.get().then(function(sn){
    if(!sn.exists){ return null; }
    var pd = sn.data() || {};
    var used = Number(pd.freeUsed) || 0;
    var step = Promise.resolve();
    if(pd.referredBy && used >= REFERRAL.fromJobs && !pd.refBonus){
      step = grant(REFERRAL.free).then(function(b){
        b.set(phRef, { refBonus: true, refBonusAt: ts }, { merge: true });
        return b.commit().then(function(){ changed = true; }).catch(function(){});
      });
    }
    return step.then(function(){
      return fb.db.collection('phones').where('referredBy', '==', S.user.uid).get();
    }).then(function(qs){
      var earned = 0;
      qs.forEach(function(doc){ if((Number(doc.data().freeUsed) || 0) >= REFERRAL.fromJobs){ earned++; } });
      var credited = Number(pd.refCredited) || 0;
      if(earned <= credited){ return null; }
      return grant((earned - credited) * REFERRAL.free).then(function(b){
        b.set(phRef, { refCredited: earned, refCreditedAt: ts }, { merge: true });
        return b.commit().then(function(){ changed = true; }).catch(function(){});
      });
    });
  }).then(function(){ return changed; }).catch(function(){ return changed; });
}

function fallbackCopy(txt, done){
  try{
    var ta = document.createElement('textarea');
    ta.value = txt;
    ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try{ document.execCommand('copy'); }catch(e){}
    document.body.removeChild(ta);
    done();
  }catch(e){ toast('انسخ الرقم من فوق بإيدك'); }
}

/* كارت الإحالة في «أرباحي»: كود الفني، وكام واحد جاي بكوده */
function paintRefBox(){
  var host = document.getElementById('refBoxTech');
  if(!host){ return; }
  if(!S.user || !S.profile || S.profile.role !== 'technician'){ host.hidden = true; return; }
  var key = myPhoneKey();
  if(!key){ host.hidden = true; return; }
  var code = (S.contact && S.contact.phone) || S.profile.phone || ('0' + key);
  fb.db.collection('phones').doc(key).get().then(function(sn){
    var pd = sn.exists ? (sn.data() || {}) : {};
    return fb.db.collection('phones').where('referredBy', '==', S.user.uid).get().then(function(qs){
      var total = 0, done = 0;
      qs.forEach(function(doc){
        total++;
        if((Number(doc.data().freeUsed) || 0) >= REFERRAL.fromJobs){ done++; }
      });
      var came = pd.referredBy
        ? '<p class="gift-count">انت جاي بكود ' + esc(pd.referredByName || 'فني') + ' — ' +
          (pd.refBonus
            ? 'اتحسبت لك شغلانتين من غير عمولة ✓'
            : ('ليك ' + ar(REFERRAL.free) + ' شغلانة من غير عمولة أول ما تخلّص أول شغلانة.')) + '</p>'
        : '';
      host.hidden = false;
      host.innerHTML = '<div class="giftcard">' +
        '<div class="gift-head"><b>عرّف صنايعي</b>' +
          (done > 0 ? '<span class="gift-badge">' + ar(done) + ' فني جاي بكودك</span>' : '') + '</div>' +
        '<p class="gift-next">ابعت رقمك لأي صنايعي تعرفه. أول ما يسجّل برقمك ويخلّص أول شغلانة، انت وهو تاخدوا <b>' +
          ar(REFERRAL.free) + ' شغلانة من غير عمولة</b> لكل واحد فيكم.</p>' +
        '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0 0">' +
          '<code style="font-size:1.05rem;letter-spacing:.5px;color:var(--gold-bright);background:rgba(168,128,47,.12);padding:8px 12px;border-radius:10px;border:1px solid rgba(168,128,47,.35)">' + esc(code) + '</code>' +
          '<button class="btn btn-ghost btn-sm" type="button" id="refCopy">انسخ رقمي</button>' +
        '</div>' +
        '<p class="gift-count">جات بكودك: ' + ar(total) + ' · خلّصوا أول شغلانة: ' + ar(done) + '</p>' +
        came +
      '</div>';
      var cp = document.getElementById('refCopy');
      if(cp){
        cp.addEventListener('click', function(){
          var okCopy = function(){ toast('الرقم اتنسخ — ابعته لأي صنايعي تعرفه'); };
          try{
            if(navigator.clipboard && navigator.clipboard.writeText){
              navigator.clipboard.writeText(code).then(okCopy).catch(function(){ fallbackCopy(code, okCopy); });
            } else { fallbackCopy(code, okCopy); }
          }catch(e){ fallbackCopy(code, okCopy); }
        });
      }
    });
  }).catch(function(){ host.hidden = true; });
}

/* ======================= ضمان ٧ أيام =======================
   نفس العيب بس، في نفس الشغلانة، خلال ٧ أيام من القفل: الفني بيرجع يصلحه
   من غير فلوس. عيب مختلف أو جهاز تاني أو شغل جديد = طلب جديد بسعره.
   حالة الضمان محسوبة من doneAt على الطلب نفسه (مفيش أي حقل جديد على الطلب)،
   وطلب الرجوع بيتكتب في مستند خاص بالطلب بيقراه الزبون والفني بس. */
var WARRANTY = { days: 7 };

function tsMs(t){
  if(!t){ return 0; }
  if(typeof t.toMillis === 'function'){ return t.toMillis(); }
  if(t.seconds){ return t.seconds * 1000; }
  return 0;
}
function dateAr(ms){ return new Date(ms).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); }
function warrantyStartMs(d){ return tsMs(d && d.doneAt); }
function warrantyOf(d){
  var from = warrantyStartMs(d);
  if(!from){ return null; }
  var until = from + WARRANTY.days * 86400000;
  return { from: from, until: until, live: Date.now() < until };
}
function warrantyCardHtml(job, side, withHead){
  var w = warrantyOf(job.d);
  if(!w){ return ''; }
  var d = job.d || {};
  return '<div class="warranty" data-warranty="' + esc(job.id) + '" data-wside="' + esc(side) + '" style="margin-top:12px;border:1px solid rgba(168,128,47,.35);border-radius:14px;padding:12px;background:rgba(168,128,47,.05)">' +
    (withHead
      ? '<div style="margin-bottom:6px"><b>' + esc(d.service || 'صيانة') + '</b> <span class="meta">' + esc(String(d.problem || '').slice(0, 80)) + '</span></div>'
      : '') +
    '<div class="whead" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">' +
      '<b>ضمان ' + ar(WARRANTY.days) + ' أيام</b>' +
      '<span class="badge ' + (w.live ? 'accepted' : 'done') + '">' +
        (w.live ? ('ساري لحد ' + esc(dateAr(w.until))) : ('خلص ' + esc(dateAr(w.until)))) +
      '</span>' +
    '</div>' +
    '<p class="wtxt" style="margin:0;font-size:.9rem;line-height:1.7;color:var(--muted)">' +
      (w.live
        ? ('لو <b>نفس العيب</b> رجع في نفس الشغلانة خلال ' + ar(WARRANTY.days) + ' أيام من القفل، الفني بيرجع يصلحه من غير فلوس. عيب مختلف، أو جهاز تاني، أو شغل جديد: طلب جديد بسعره.')
        : ('الضمان على نفس العيب خلص في ' + esc(dateAr(w.until)) + '. لو العيب رجع تاني، اطلب صيانة جديدة.')) +
    '</p>' +
    '<div class="wstate"></div>' +
  '</div>';
}

/* طلب الرجوع: بيتكتب في jobs/{id}/private/warranty — الزبون بيكتب، والاتنين بيقروا */
function claimWarranty(id, after){
  return askText('العيب رجع',
    'الضمان بيغطي نفس العيب في نفس الشغلانة خلال ' + ar(WARRANTY.days) +
    ' أيام من القفل. اكتب العيب اللي رجع، والفني هيكلمك يتفقوا على ميعاد الرجوع من غير فلوس.',
    'العيب اللي رجع'
  ).then(function(note){
    if(note === null){ return; }
    var ts = firebase.firestore.FieldValue.serverTimestamp();
    return fb.db.collection('jobs').doc(id).collection('private').doc('warranty').set({
      status: 'open',
      note: String(note || '').trim().slice(0, 300),
      claimBy: S.user.uid,
      claimAt: ts, at: ts
    }, { merge: true }).then(function(){
      toast('وصل للفني إن العيب رجع');
      if(after){ after(); }
    }).catch(function(){ toast('ما اتبعتش — جرّب تاني.'); });
  });
}
/* الفني بيرجع يصلح نفس العيب وبعدين يقفل طلب الرجوع بنفسه.
   بيكتب الحالة والوقت بس، والقواعد بتمنع أي حاجة تانية. */
function closeWarrantyClaim(id, after){
  return fb.db.collection('jobs').doc(id).collection('private').doc('warranty').update({
    status: 'done',
    doneAt: firebase.firestore.FieldValue.serverTimestamp(),
    doneBy: S.user.uid
  }).then(function(){
    toast('الرجوع اتقفل — الزبون هيشوف إنك رجعت');
    if(after){ after(); }
  }).catch(function(e){
    toast((e && e.code === 'permission-denied')
      ? 'مش مسموح تقفل الرجوع دلوقتي — حدّث الصفحة وجرّب تاني.'
      : 'ما اتقفلش — جرّب تاني.');
  });
}
function cancelWarrantyClaim(id, after){
  return fb.db.collection('jobs').doc(id).collection('private').doc('warranty').set({
    status: 'cancelled',
    cancelledAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).then(function(){
    toast('طلب الرجوع اتلغى');
    if(after){ after(); }
  }).catch(function(){ toast('ما اتلغاش — جرّب تاني.'); });
}

/* حالة الضمان على الكارت: بتتقري من المستند الخاص وتتحط في الخانة الفاضية */
function hydrateWarranty(scope, rows, side){
  (rows || []).forEach(function(r){
    var box = scope.querySelector('[data-warranty="' + r.id + '"]');
    if(!box){ return; }
    var state = box.querySelector('.wstate');
    if(!state){ return; }
    var w = warrantyOf(r.d);
    if(!w){ return; }
    var mine = side === 'cust';
    var ref = fb.db.collection('jobs').doc(r.id).collection('private').doc('warranty');
    var paint = function(c){
      var open = !!(c && c.status === 'open');
      var out = '';
      if(open){
        out = '<p class="note warn" style="margin:8px 0 0">' + (mine
          ? 'طلبت رجوع الفني على نفس العيب — الفني وصله الطلب.'
          : 'الزبون بيقول إن العيب رجع. كلّمه واتفقوا على ميعاد الرجوع — من غير فلوس على نفس العيب.') +
          (c.note ? '<br><span class="hint">العيب: ' + esc(String(c.note).slice(0, 300)) + '</span>' : '') +
          (tsMs(c.claimAt || c.at) ? '<br><span class="hint">اتطلب ' + esc(dateAr(tsMs(c.claimAt || c.at))) + '</span>' : '') +
        '</p>';
        if(mine){
          out += '<div class="actions"><button class="btn btn-ghost btn-sm" type="button" data-warranty-cancel="' + esc(r.id) + '">إلغاء طلب الرجوع</button></div>';
        } else {
          out += '<div class="actions"><button class="btn btn-green btn-sm" type="button" data-warranty-done="' + esc(r.id) + '">رجعت وصلّحت — اقفل الرجوع</button></div>';
        }
      } else if(c && c.status === 'done' && w.live){
        out = '<p class="note ok" style="margin:8px 0 0">' + (mine
          ? ('الفني رجع وصلّح نفس العيب' + (tsMs(c.doneAt) ? ' في ' + esc(dateAr(tsMs(c.doneAt))) : '') + '. لو رجع تاني في نفس الـ' + ar(WARRANTY.days) + ' أيام، تقدر تطلب رجوع تاني.')
          : ('قفلت الرجوع' + (tsMs(c.doneAt) ? ' في ' + esc(dateAr(tsMs(c.doneAt))) : '') + ' — الزبون شاف إنك رجعت.')) + '</p>';
        if(mine){
          out += '<div class="actions"><button class="btn btn-gold btn-sm" type="button" data-warranty-claim="' + esc(r.id) + '">العيب رجع تاني</button></div>';
        }
      } else if(w.live && mine){
        out = '<div class="actions"><button class="btn btn-gold btn-sm" type="button" data-warranty-claim="' + esc(r.id) + '">العيب رجع — اطلب رجوع الفني</button></div>';
      } else if(w.live){
        out = '<span class="badge done">الضمان ساري — الزبون لسه ما طلبش رجوع</span>';
      }
      state.innerHTML = out;
      var cb = state.querySelector('[data-warranty-claim]');
      if(cb){ cb.addEventListener('click', function(){ claimWarranty(r.id, function(){ paint(c); }); }); }
      var xb = state.querySelector('[data-warranty-cancel]');
      if(xb){ xb.addEventListener('click', function(){ cancelWarrantyClaim(r.id, function(){ paint(null); }); }); }
      var db2 = state.querySelector('[data-warranty-done]');
      if(db2){ db2.addEventListener('click', function(){ closeWarrantyClaim(r.id, function(){ paint({ status:'done', doneAt:{ seconds: Date.now()/1000 } }); }); }); }
    };
    ref.get().then(function(sn){ paint(sn.exists ? sn.data() : null); })
      .catch(function(){ state.innerHTML = ''; });
  });
}

/* ======================= تذكير الصيانة بعد ٦ شهور =======================
   التكييف والسخان والسيفون والأجهزة: بعد القفل بحوالي ٦ شهور الزبون بيوصله
   تذكير بصيانة دورية. الموقع مش شغال في الوقت ده، فالتذكير بيتسجل في الـWorker
   (KV) والـcron اليومي بتاعه هو اللي بيبعته. مفيش حقل جديد على الطلب ومفيش
   قاعدة فايرستور جديدة: الميعاد محسوب من closedAt/doneAt. */
var MAINT = { days: 182 };
var MAINT_WORDS = [
  { re: /تكييف|مكيف|\bac\b|air\s?condition/i, label: 'التكييف' },
  { re: /سخان|هيتر|water\s?heater/i, label: 'السخان' },
  { re: /سيفون|طبة|طبه|صرف|بالوعة|مواسير|حنفية|حنفيه|خلاط|تسريب|رشح/i, label: 'السباكة' },
  { re: /غسالة|غساله|ثلاجة|تلاجة|بوتاجاز|ميكروويف|فريزر|مروحة|شفاط|مكواة/i, label: 'الأجهزة' }
];
function maintLabel(d){
  var text = [(d && d.service) || '', (d && d.trade) || '', (d && d.appliance) || '', (d && d.problem) || ''].join(' ');
  for(var i = 0; i < MAINT_WORDS.length; i++){ if(MAINT_WORDS[i].re.test(text)){ return MAINT_WORDS[i].label; } }
  return '';
}
function maintClosedMs(d){ return tsMs(d && d.closedAt) || tsMs(d && d.doneAt) || tsMs(d && d.finalAt); }
function maintDueMs(d){ var c = maintClosedMs(d); return c ? c + MAINT.days * 86400000 : 0; }
/* عند القفل: التذكير بيتسجل في الـWorker مرة واحدة لكل طلب (المفتاح فيه رقم الطلب) */
function maintSchedule(jobId, d){
  try{
    var uid = d && d.customerUid;
    var label = maintLabel(d);
    if(!uid || !label || !jobId){ return; }
    var dueAt = Date.now() + MAINT.days * 86400000;
    fetch(PUSH_WORKER + '/reminder', {
      method:'POST', headers:{ 'content-type':'application/json' },
      body: JSON.stringify({ uid: uid, jobId: jobId, service: label, trade: (d.trade || ''), dueAt: dueAt })
    }).catch(function(){});
  }catch(e){}
}
/* شبكة أمان: لو الـcron ما اشتغلش لأي سبب، أول ما حد يفتح التطبيق بنشغّل نفس
   الفحص مرة واحدة كل ١٢ ساعة. الـWorker بيبعت اللي ميعاده جه بس، والتذكير
   بيتشال أول ما يتبعت، فالتكرار مش بيبعت مرتين. */
function maintCatchUp(){
  try{
    var k = 'sanay3yMaintCheck';
    var last = Number(localStorage.getItem(k) || 0);
    if(Date.now() - last < 12 * 3600 * 1000){ return; }
    localStorage.setItem(k, String(Date.now()));
    fetch(PUSH_WORKER + '/cron-run', { method:'POST', headers:{ 'content-type':'application/json' }, body:'{}' }).catch(function(){});
  }catch(e){}
}
function maintScheduleById(jobId){
  if(!fb.db || !jobId){ return; }
  fb.db.collection('jobs').doc(jobId).get().then(function(sn){
    if(sn && sn.exists){ maintSchedule(jobId, sn.data()); }
  }).catch(function(){});
}
/* الكارت في «طلباتي»: بيظهر لما الميعاد يجي — حتى لو التنبيه ضاع أو اتقفل */
function maintCardHtml(job){
  var d = job.d || {};
  if((d.status || '') !== 'done'){ return ''; }
  var label = maintLabel(d);
  var due = maintDueMs(d);
  if(!label || !due || Date.now() < due){ return ''; }
  var last = maintClosedMs(d);
  return '<div class="maint" data-maint="' + esc(job.id) + '" style="margin-top:12px;border:1px solid rgba(168,128,47,.35);border-radius:14px;padding:12px;background:rgba(168,128,47,.05)">' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px">' +
      '<b>وقت صيانة ' + esc(label) + '</b>' +
      '<span class="badge open">عدّى ٦ شهور</span>' +
    '</div>' +
    '<p style="margin:0;font-size:.9rem;line-height:1.7;color:var(--muted)">' +
      (last ? ('آخر شغل كان ' + esc(dateAr(last)) + '. ') : '') +
      'الصيانة الدورية بتوفّر عليك أعطال أكبر. ' +
      (d.technicianUid ? 'تقدر تحجز نفس الفني تاني من هنا.' : 'احجز صيانة من الصفحة الرئيسية.') +
    '</p>' +
    (d.technicianUid
      ? '<div class="actions"><button class="btn btn-gold btn-sm" type="button" data-rebook-same="' + esc(job.id) + '">احجز صيانة</button></div>'
      : '') +
  '</div>';
}

/* شغل اتقفل وضمانه لسه ساري — الفني بيشوفه في «أرباحي» مع طلبات الرجوع */
function loadWarrantyBoxTech(){
  var host = document.getElementById('warrantyBoxTech');
  if(!host){ return; }
  if(!S.user || !S.profile || S.profile.role !== 'technician'){ host.hidden = true; return; }
  fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(50).get().then(function(snap){
    var rows = [];
    snap.forEach(function(doc){
      var d = doc.data() || {};
      if(d.status !== 'done'){ return; }
      var w = warrantyOf(d);
      if(!w || !w.live){ return; }
      rows.push({ id: doc.id, d: d });
    });
    if(!rows.length){ host.hidden = true; host.innerHTML = ''; return; }
    rows.sort(function(a, b){ return warrantyStartMs(b.d) - warrantyStartMs(a.d); });
    host.hidden = false;
    host.innerHTML = '<div class="giftcard">' +
      '<div class="gift-head"><b>شغل تحت ضمان ' + ar(WARRANTY.days) + ' أيام</b></div>' +
      '<p class="gift-next">لو الزبون قال إن نفس العيب رجع، بيظهر هنا — والرجوع من غير فلوس، والميعاد بالاتفاق معاه.</p>' +
      rows.map(function(r){ return warrantyCardHtml(r, 'tech', true); }).join('') +
    '</div>';
    hydrateWarranty(host, rows, 'tech');
  }).catch(function(){ host.hidden = true; });
}

/* أرباح الصنايعي: الشغل المقفول، الشهر بشهر، والعمولة */
function loadMoney(){
  var host = $('#moneyList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  /* الغرامة بتتكتب على المستند بعد الإلغاء، وS.profile في الصفحة بيفضل قديم
     لحد الريفريش — فالشاشة كانت بتقول صفر وهو عليه فلوس. بنقرا البروفايل
     من السيرفر الأول، وبعدها بنحسب. */
  var fresh = loadProfile(S.user.uid).catch(function(){ return S; });
  fresh.then(function(){
  /* رصيد الرقم نفسه (phones) — ده اللي القواعد ولوحة المالك بيشتغلوا بيه */
  var pk0 = (S.profile && S.profile.phoneKey) || '';
  var phoneReady = pk0
    ? fb.db.collection('phones').doc(pk0).get().then(function(sn){
        var pd = sn.exists ? (sn.data() || {}) : {};
        S.earnDebtPhone = Number(pd.debt) || 0;
        /* وقت آخر دفعة اتقبلت: الشغل اللي قبلها خلاص اتدفع ومش بيتحسب تاني */
        S.earnPaidAt = pd.paidAt && pd.paidAt.seconds ? pd.paidAt.seconds * 1000 : 0;
      }).catch(function(){ S.earnDebtPhone = 0; S.earnPaidAt = 0; })
    : Promise.resolve(0);
  phoneReady.then(function(){
  /* زيادة الطلب العاجل بتتسجل في الدفتر بقيد لوحده، والفني لازم يشوفها في سطره
     عشان يعرف إنها عليه للمنصة مش له. بنقرا قيود الزيادة من الدفتر مرة واحدة. */
  var urgentByJob = {}, urgentTotal = 0;
  var ledgerReady = fb.db.collection('ledger').where('technicianUid', '==', S.user.uid).limit(300).get()
    .then(function(ls){
      ls.forEach(function(d){
        var v = d.data() || {};
        if(v.type !== 'urgent'){ return; }
        var at = v.at && v.at.seconds ? v.at.seconds * 1000 : 0;
        if(S.earnPaidAt && at && at <= S.earnPaidAt){ return; }
        var amt = Number(v.amount) || 0;
        urgentTotal += amt;
        if(v.jobId){ urgentByJob[v.jobId] = (urgentByJob[v.jobId] || 0) + amt; }
      });
    }).catch(function(){});
  return ledgerReady.then(function(){
  fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(200).get()
    .then(function(snap){
      var rows = [];
      snap.forEach(function(doc){ rows.push({ id: doc.id, d: doc.data() }); });
      var closed = rows.filter(function(r){ return r.d.status === 'done' && r.d.settled === true; });
      /* اللي اتدفع خلاص مايتحسبش تاني */
      if(S.earnPaidAt){
        closed = closed.filter(function(r){
          var d0 = r.d;
          var t = (d0.commissionAt && d0.commissionAt.seconds) ? d0.commissionAt.seconds * 1000
                : ((d0.paidAt && d0.paidAt.seconds) ? d0.paidAt.seconds * 1000
                : ((d0.updatedAt && d0.updatedAt.seconds) ? d0.updatedAt.seconds * 1000 : 0));
          return !t || t > S.earnPaidAt;
        });
      }
      var freeJobs = cfgNum('freeJobs', 3);
      var byMonth = {};
      closed.sort(function(a, b){
        var ta = a.d.paidAt && a.d.paidAt.seconds ? a.d.paidAt.seconds : 0;
        var tb = b.d.paidAt && b.d.paidAt.seconds ? b.d.paidAt.seconds : 0;
        return ta - tb;
      });
      closed.forEach(function(r, i){
        var at = r.d.paidAt && r.d.paidAt.seconds ? new Date(r.d.paidAt.seconds * 1000) : new Date();
        var key = at.getFullYear() + '-' + String(at.getMonth() + 1).padStart(2, '0');
        byMonth[key] = byMonth[key] || { earned: 0, commission: 0, urgent: 0, count: 0, free: 0 };
        var amount = r.d.finalAmount || 0;
        /* العمولة اللي اتسجلت وقت التسوية هي الحقيقة. الحساب من عدد الشغل المجاني
           كان بيطلع صفر على كل شغلانة لو الفني في أول شغلانه، فيبقى الشهر «مفيش»
           والمستحق عليه ٣٠ في نفس الشاشة. */
        /* الزيادة العاجلة فلوس الفني: بتتضاف للكاش اللي خده، والعمولة محسوبة
           على الإجمالي فبتيجي من الطلب نفسه (r.d.commission). */
        var comm = (typeof r.d.commission === 'number') ? r.d.commission : commissionFor(amount, Math.max(0, freeJobs - i));
        var up = urgentByJob[r.id] || 0;
        byMonth[key].earned += amount + up;
        byMonth[key].commission += comm;
        byMonth[key].urgent += up;
        byMonth[key].count++;
        if(comm === 0) byMonth[key].free++;
      });
      var keys = Object.keys(byMonth).sort().reverse();
      var totalOwed = 0;
      var html = keys.map(function(k){
        var m = byMonth[k];
        totalOwed += m.commission;
        var parts = k.split('-');
        return '<article class="job"><header><b>' + AR_MONTH[+parts[1] - 1] + ' ' + ar(parts[0]) + '</b>' +
          '<span class="meta">' + ar(m.count) + ' شغلانة</span></header>' +
          '<dl>' +
            '<div><dt>إجمالي الشغل</dt><dd>' + money(m.earned) + '</dd></div>' +
            '<div><dt>عمولة المنصة</dt><dd>' + (m.commission ? money(m.commission) : 'مفيش — شغل مجاني') + '</dd></div>' +
            (m.urgent ? '<div><dt>منها زيادة طلبات عاجلة</dt><dd>' + money(m.urgent) + ' — ليك، خدتها كاش من الزبون، والعمولة محسوبة عليها</dd></div>' : '') +
            '<div><dt>الصافي ليك</dt><dd>' + money(m.earned - m.commission - m.urgent) + '</dd></div>' +
          '</dl></article>';
      }).join('');
      /* الغرامة جزء من اللي عليه — من غيرها الشاشة بتقول صفر وهو عليه فلوس */
      var cancelFee = Number(S.profile && S.profile.cancelFeeDue) || 0;
      var owedJobs = totalOwed + cancelFee;
      /* رقم واحد للحقيقة: الأكبر بين اللي طالع من الشغل واللي متسجل على الرقم.
         قبل كده الشاشة كانت بتحسب من الشغل وزرار الدفع بيقرا phones،
         فكانت بتقول «مستحق عليك» وتحتها «مفيش مبلغ عليك تدفعه». */
      var owed = Math.max(owedJobs, Number(S.earnDebtPhone) || 0);
      S.earnOwed = owed;
      var cap = cfgNum('debtCap', 400);
      host.innerHTML =
        '<div class="note ' + (owed > cap ? 'err' : 'ok') + '">' +
          '<b>المستحق عليك: ' + money(owed) + '</b><br>' +
          (owed > cap
            ? 'المستحق عدّى الحد (' + money(cap) + '). لازم تسدد قبل ما تقدر تقبل شغل جديد.'
            : 'الحد المسموح ' + money(cap) + '. كل شغلانة مقفولة بتتضاف عليها العمولة على طول.') +
          (cancelFee > 0 ? '<br><b>غرامة إلغاء: ' + money(cancelFee) + '</b> — بتتحسب لما تلغي طلب قبلته.' : '') +
          (urgentTotal > 0 ? '<br><b>زيادة طلبات عاجلة خدتها: ' + money(urgentTotal) + '</b> — دي ليك، ومش داخلة في المستحق عليك. العمولة عليها بتتخصم مع عمولة الشغل.' : '') +
        '</div>' +
        (html || '<p class="empty"><span class="big">💵</span>لسه مفيش شغل مقفول.<br><small>أول ما تقفل شغلانة وتتأكد، هتظهر هنا.</small></p>') +
        '<div class="note ok" style="margin-top:14px">' +
          '<b>الدفع بفودافون كاش: ' + esc(vodaNumber() || 'الرقم لسه مش متحدد — المالك هيضيفه') + '</b><br>' +
          (owed > 0
            ? ('حوّل <b>' + money(owed) + '</b> على الرقم ده، وبعدها ارفع صورة التحويل. المالك بيراجع ويأكد، والرصيد بيتصفّر.')
            : 'مفيش مبلغ عليك دلوقتي — لو حصل شغل جديد، المبلغ هيظهر هنا.') +
          (vodaNumber()
            ? '<div style="margin-top:10px"><input type="file" id="cashShot" accept="image/*" style="display:none"><button class="btn btn-gold btn-sm" type="button" id="cashClaimBtn">حوّلت — ارفع صورة التحويل</button></div>'
            : '') +
        '</div>';
      bindCashClaim();
    })
    .catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب أرباحك دلوقتي.</p>'; });
  });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب أرباحك دلوقتي.</p>'; });
  });
}

/* ======================= ١١ب) أجندة الصنايعي ======================= */
function isoDay(d){ return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
var AR_MONTH = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
var WEEKDAY_AR = ['الأحد','الاتنين','الثلاث','الأربع','الخميس','الجمعة','السبت'];

function loadCal(){
  var host = $('#calList');
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(100).get()
    .then(function(snap){
      var booked = {};
      snap.forEach(function(doc){
        var d = doc.data();
        if(d.status !== 'accepted' && d.status !== 'done') return;
        var key = (d.date || '') + '_' + (d.period || '');
        booked[key] = booked[key] || [];
        booked[key].push({ id: doc.id, d: d });
      });
      var avail = S.profile.avail || {};
      var out = [];
      for(var i = 0; i < 7; i++){
        var dt = new Date(); dt.setDate(dt.getDate() + i);
        var iso = isoDay(dt);
        var wd = ['sun','mon','tue','wed','thu','fri','sat'][dt.getDay()];
        var slots = PERIODS.filter(function(pr){ return avail[wd + '_' + pr.id]; });
        if(!slots.length) continue;
        var free = 0;
        var rows = slots.map(function(pr){
          var list = booked[iso + '_' + pr.id] || [];
          if(!list.length){ free++; return '<div style="display:flex;gap:8px;padding:6px 0"><dt style="min-width:78px;color:var(--muted)">' + pr.label + '</dt><dd style="margin:0;color:#1c6b3f">فاضي</dd></div>'; }
          return '<div style="display:flex;gap:8px;padding:6px 0"><dt style="min-width:78px;color:var(--muted)">' + pr.label + '</dt><dd style="margin:0">' +
            list.map(function(j){ return esc(j.d.service || 'شغل') + ' — ' + esc(j.d.zone || ''); }).join('، ') + '</dd></div>';
        }).join('');
        out.push('<article class="job"><header><b>' + WEEKDAY_AR[dt.getDay()] + ' ' + ar(dt.getDate()) + ' ' + AR_MONTH[dt.getMonth()] + '</b>' +
          '<span class="meta">' + (free ? (ar(free) + ' ميعاد فاضي') : 'اليوم كامل') + '</span></header><dl>' + rows + '</dl></article>');
      }
      host.innerHTML = out.length ? out.join('') : '<p class="empty"><span class="big">🗓️</span>مفيش مواعيد مفتوحة.<br><small>اختار المواعيد اللي بتشتغل فيها من «بياناتي».</small></p>';
    })
    .catch(function(){
      host.innerHTML = '<p class="empty">مش قادرين نجيب الأجندة دلوقتي.</p>';
    });
}

/* ======================= ١١ج) تقييم الزبون للفني ======================= */
var rateTarget = null, rateValue = 0;
function ratedKey(id){ return 'sanay3y_rated_' + id; }
function hasRated(id){ try{ return localStorage.getItem(ratedKey(id)) === '1'; }catch(e){ return false; } }

function openRate(job){
  rateTarget = job;
  rateValue = 0;
  var dlg = $('#rateModal');
  $('#rateWho').textContent = 'شغل ' + (job.d.service || '') + ' مع ' + (job.d.technicianName || 'الفني') + '. التقييم بيظهر كرقم حقيقي على الفني، فخليه على قد الشغل.';
  var host = $('#rateStars');
  host.innerHTML = [1,2,3,4,5].map(function(n){
    return '<button type="button" class="btn btn-ghost" data-star="' + n + '" style="min-width:46px;padding:0;font-size:1.3rem">☆</button>';
  }).join('');
  $$('#rateStars button').forEach(function(b){
    b.addEventListener('click', function(){
      rateValue = +b.getAttribute('data-star');
      $$('#rateStars button').forEach(function(x){
        x.textContent = (+x.getAttribute('data-star') <= rateValue) ? '★' : '☆';
      });
      errBox($('#rateErr'), '');
    });
  });
  $('#rateComment').value = '';
  errBox($('#rateErr'), '');
  if(typeof dlg.showModal === 'function'){ dlg.showModal(); } else { dlg.setAttribute('open', ''); }
}

function sendRate(){
  if(!rateTarget) return;
  if(!rateValue){ errBox($('#rateErr'), 'اختار عدد النجوم.'); return; }
  var job = rateTarget;
  var btn = $('#rateSend');
  busy(btn, true, 'بنبعت…');
  SY.writeRating(fb, {
    jobId: job.id,
    stars: rateValue,
    comment: $('#rateComment').value,
    maxComment: 300,
    name: (S.profile && S.profile.name) || '',
    svc: job.d.service || '',
    technicianUid: job.d.technicianUid || '',
    technicianName: job.d.technicianName || ''
  }).then(function(){
    busy(btn, false);
    try{ localStorage.setItem(ratedKey(job.id), '1'); }catch(e){}
    var dlg = $('#rateModal');
    if(dlg && dlg.close){ dlg.close(); }
    toast('شكراً، التقييم وصل');
    loadCustJobs();
  }).catch(function(){
    busy(btn, false);
    errBox($('#rateErr'), 'التقييم ما اتبعتش. جرّب تاني.');
  });
}

/* ======================= ١٢) الربط والبداية ======================= */
function bindStatic(){
  bindChatUi();
  $('#btnGoogle').addEventListener('click', signInGoogle);
  $('#formAuth').addEventListener('submit', submitEmailAuth);
  $('#authToggle').addEventListener('click', function(){ setAuthMode(!authModeIsSignup()); });
  $('#btnForgot').addEventListener('click', forgotPassword);
  $('#btnSignOut').addEventListener('click', signOut);
  var jsw = document.getElementById('btnJoinTechSwitch');
  if(jsw){ jsw.addEventListener('click', function(){
    jsw.disabled = true;
    fb.auth.signOut().then(function(){ location.href = 'app.html?join=tech'; });
  }); }
  $('#btnRoleNext').addEventListener('click', pickRole);
  /* الزرار بيمشي على اللي مختار: «كمّل» للزبون، «كمّل كفني» للصنايعي */
  $$('#roleChoice input[name=role]').forEach(function(r){
    r.addEventListener('change', function(){
      var b = $('#btnRoleNext');
      if(b){ b.textContent = r.value === 'technician' ? 'كمّل كفني' : 'كمّل'; }
    });
  });

  /* الزرارين اللي بيودّوا على «بياناتي» من شاشة المراجعة */
  function goProfileTab(){
    S.tab.technician = 'profile';
    techTabs();
    var pane = document.getElementById('paneProfile');
    if(pane){ pane.scrollIntoView({ block:'start' }); }
  }
  var gp = document.getElementById('pendingGoProfile');
  if(gp){ gp.addEventListener('click', goProfileTab); }
  document.addEventListener('click', function(e){
    var t = e.target;
    if(t && t.id === 'feedGoProfile'){ goProfileTab(); }
  });

  $$('#vTech .tabs button[data-tab]').forEach(function(b){
    b.addEventListener('click', function(){
      var tab = b.getAttribute('data-tab');
      if(!tab) return;
      S.tab.technician = tab;
      techTabs();
    });
  });
  /* [data-tab] بالظبط: تابات لوحة المالك جوه نفس الكارت، ولو اتقريت هنا
     كانت بترجّع الصفحة لـ«طلباتي» مع أول دوسة على أي تاب جوه اللوحة. */
  $$('#vCust .tabs button[data-tab]').forEach(function(b){
    b.addEventListener('click', function(){
      var tab = b.getAttribute('data-tab');
      if(!tab) return;
      S.tab.customer = tab;
      custTabs();
    });
  });

  $('#tRadius').addEventListener('input', function(){
    $('#tRadiusOut').textContent = ar($('#tRadius').value) + ' كم من مكانك';
  });
  /* بحث بالاسم في بيانات الفني — نفس اللي في ويزارد الزبون.
     من غيره الفني بيسيب الدبوس على الجيزة ويكتب «التجمع الخامس» والمسافة تطلع ٢٢ كم. */
  function techAreaConflict(zoneName){
    var el = $('#tArea'), hint = $('#tPlaceHint');
    if(!el || !hint){ return; }
    var typed = clean(el.value);
    if(!typed || !zoneName){ return; }
    /* بنطابق النص المكتوب مع أسماء المناطق — مفيش دالة zoneByName في التطبيق،
       واللي كانت بتتنادى هنا كانت بترمي خطأ وبتخلي الرسالة تقول «البحث مش شغال». */
    var typedZone = '';
    for(var zi = 0; zi < ZONES.length; zi++){
      var zn = ZONES[zi].name;
      if(typed.indexOf(zn) >= 0 || zn.indexOf(typed) >= 0){ typedZone = zn; break; }
    }
    if(typedZone && typedZone !== zoneName){
      hint.textContent = 'المنطقة اللي كتبتها («' + typed + '») مش هي اللي الدبوس عليها («' + zoneName + '»). الدبوس هو اللي بيتحسب في المسافة — حرّكه أو غيّر المكتوب.';
      show(hint, true);
    }
  }
  window.techAreaConflict = techAreaConflict;
  var tpb = $('#tPlaceBtn');
  if(tpb && !tpb.__bound){
    tpb.__bound = true;
    var doPlaceSearch = function(){
      var q = clean(($('#tPlaceSearch') || {}).value || '');
      var hint = $('#tPlaceHint');
      if(q.length < 3){ if(hint){ hint.textContent = 'اكتب ٣ حروف على الأقل.'; show(hint, true); } return; }
      busy(tpb, true, 'بندوّر…');
      SY.findPlace(q).then(function(hit){
        busy(tpb, false);
        if(!hit){ if(hint){ hint.textContent = 'مفيش نتيجة للاسم ده. جرّب اسم تاني، أو علّم على الخريطة بإيدك.'; show(hint, true); } return; }
        S.maps.techPin = { lat: hit.lat, lng: hit.lon };
        if(S.maps.tech){ S.maps.tech.set(S.maps.techPin); }
        var z = nearestZone(S.maps.techPin);
        $('#tPinOut').textContent = 'لقيناه: ' + String(hit.label || '').slice(0, 55) + ' — أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
        errBox($('#tErr'), '');
        if(hint){ hint.hidden = true; }
        techAreaConflict(z.zone.name);
      }).catch(function(){ busy(tpb, false); if(hint){ hint.textContent = 'البحث مش شغال دلوقتي. علّم على الخريطة بإيدك.'; show(hint, true); } });
    };
    tpb.addEventListener('click', doPlaceSearch);
    var tpi = $('#tPlaceSearch');
    if(tpi){ tpi.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); doPlaceSearch(); } }); }
  }
  $('#tGeo').addEventListener('click', function(){
    useGeo($('#tGeo'), function(p){
      S.maps.techPin = p;
      if(S.maps.tech){ S.maps.tech.set(p); }
      var z = nearestZone(p);
      $('#tPinOut').textContent = 'موقعك اتحدد — أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
    }, $('#tPinOut'));
  });
  $('#cGeo').addEventListener('click', function(){
    useGeo($('#cGeo'), function(p){
      S.maps.custPin = p;
      if(S.maps.cust){ S.maps.cust.set(p); }
      var z = nearestZone(p);
      $('#cPinOut').textContent = 'موقعك اتحدد — أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
    }, $('#cPinOut'));
  });
  $('#rateCancel').addEventListener('click', function(){
    var d = $('#rateModal'); if(d && d.close){ d.close(); }
  });
  $('#rateSend').addEventListener('click', sendRate);
  $('#txtOk').addEventListener('click', function(){
    var v = String($('#txtInput').value || '').trim();
    if(v.length < 5){ errBox($('#txtErr'), 'اكتب سبب واضح (٥ حروف على الأقل).'); return; }
    closeTxt(v);
  });
  $('#txtCancel').addEventListener('click', function(){ closeTxt(null); });
  $('#amtOk').addEventListener('click', function(){ var v = readAmt(); if(v !== null){ closeAmt(v); } });
  $('#amtCancel').addEventListener('click', function(){ closeAmt(null); });
  $('#amtModal').addEventListener('click', function(e){ if(e.target === $('#amtModal')){ closeAmt(null); } });
  $('#tSave').addEventListener('click', saveTech);
  var cSelfie = $('#tSelfieClear'); if(cSelfie){ cSelfie.addEventListener('click', clearSelfie); }
  var cId = $('#tIdClear'); if(cId){ cId.addEventListener('click', clearIdPhoto); }
  $('#cSave').addEventListener('click', saveCust);
  $('#cPhone').addEventListener('input', function(e){
    var v = normDigits(e.target.value);
    if(v !== e.target.value){ e.target.value = v; }
  });
  $('#tPhone').addEventListener('input', function(e){
    var v = normDigits(e.target.value);
    if(v !== e.target.value){ e.target.value = v; }
  });
}

function onAuthState(user){
  if(!user){
    S.user = null; S.profile = null; S.contact = null;
    route();
    return;
  }
  S.user = user;
  loadProfile(user.uid).then(function(){
    if(JOIN_ROLE && !(S.profile && S.profile.role)){
      var roleDoc = {
        role: JOIN_ROLE,
        name: clean(user.displayName || '') || (JOIN_ROLE === 'technician' ? 'صنايعي' : 'زبون'),
        status: JOIN_ROLE === 'technician' ? 'pending' : 'active',
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      };
      return fb.db.collection('users').doc(user.uid).set(roleDoc, { merge:true })
        .then(function(){ return loadProfile(user.uid); })
        .then(function(){ route(); setTimeout(pushUi, 900); setTimeout(maintCatchUp, 1800); })
        .catch(function(){ route(); });
    }
    route();
    setTimeout(pushUi, 900); setTimeout(maintCatchUp, 1800);
  }).catch(function(){
    showOnly('vAuth');
    errBox($('#authErr'), 'مش قادرين نقرا بيانات حسابك. اتأكد من النت وجرّب تاني.');
  });
}


/* ======================= الرسايل بين الزبون والفني =======================
   رسايل على الطلب نفسه: الزبون والفني اللي اختاره بس، وبس والشغل جاري.
   الكلمات الممنوعة بتيجي من إعدادات المالك (config/app.bannedWords) ولو مفيش
   بنستخدم القايمة الافتراضية. الفلتر بيمسك الحروف المبدّلة والتكرار والمسافات. */
var DEFAULT_BANNED = [
  'كلب','كلبة','ابن الكلب','بنت الكلب','حمار','جحش','خول','عرص','شرموط','شرموطة',
  'قحب','قحبة','عاهر','زاني','خنزير','حقير','تافه','غبي','اهبل','مجنون','معفن',
  'زبالة','وسخ','متناك','لبوة','عبيط','تيس','حيوان','خره','خراء','طز','كس','زب',
  'نيك','دلدول','بغل','قرد','فاسق','كاذب','حرامي','نصاب','خاين','بليد'
];
var chat = { jobId: null, unsub: null, d: null, sending: false };

function cfgWords(){
  var list = (S.cfg && Array.isArray(S.cfg.bannedWords)) ? S.cfg.bannedWords.filter(function(w){ return typeof w === 'string' && w.trim(); }) : [];
  return list.length ? list : DEFAULT_BANNED;
}
/* تطبيع: توحيد الحروف اللي بتتبدل (أ/إ/آ/ا، ى/ي، ة/ه، ؤ/ئ/ء، ک/ك)،
   شيل التشكيل والتطويل، ضغط الحروف المكررة، وتحويل أي علامة لمسافة. */
function normAr(v){
  var t = String(v == null ? '' : v).toLowerCase();
  t = t.replace(/[\u064B-\u0652\u0670\u0640]/g, '');
  t = t.replace(/[أإآٱ]/g, 'ا').replace(/[ىیي]/g, 'ي').replace(/ة/g, 'ه')
       .replace(/[ؤئ]/g, 'ء').replace(/ک/g, 'ك').replace(/ڤ/g, 'ف')
       .replace(/چ/g, 'ج').replace(/پ/g, 'ب').replace(/گ/g, 'ج');
  t = t.replace(/(.)\1+/g, '$1');
  t = t.replace(/[^ء-يa-z0-9]+/g, ' ');
  return t.replace(/\s+/g, ' ').trim();
}
function chatBlockedWord(text){
  var words = cfgWords(), t = normAr(text);
  if(!t) return null;
  var tokens = t.split(' '), compact = t.replace(/ /g, '');
  for(var i = 0; i < words.length; i++){
    var w = normAr(words[i]);
    if(!w) continue;
    if(w.indexOf(' ') >= 0){
      if(t.indexOf(w) >= 0) return words[i];
      var wc0 = w.replace(/ /g, '');
      if(wc0.length >= 4 && compact.indexOf(wc0) >= 0) return words[i];
      continue;
    }
    if(tokens.indexOf(w) >= 0) return words[i];
    if(w.length >= 4 && compact.indexOf(w) >= 0) return words[i];
  }
  /* حروف متباعدة: «ك ل ب» أو «ي ا ك ل ب» — بنجمع الحروف المفردة اللي ورا بعض
     وبنقارنها بالكلمة نفسها، عشان ميلخبطش في كلمات عادية زي «تيسير». */
  var i2 = 0;
  while(i2 < tokens.length){
    if(tokens[i2].length === 1){
      var acc = '', j2 = i2;
      while(j2 < tokens.length && tokens[j2].length === 1 && acc.length < 14){ acc += tokens[j2]; j2++; }
      if(acc.length >= 2){
        for(var k2 = 0; k2 < words.length; k2++){
          var w2 = normAr(words[k2]).replace(/ /g, '');
          if(w2.length >= 3 && acc.indexOf(w2) >= 0) return words[k2];
        }
      }
      i2 = j2;
    } else { i2++; }
  }
  return null;
}

/* الشات شغال بس على طلب فيه فني متعيّن والشغل لسه مااتقفلش */
function chatAllowed(d){
  if(!d || !d.technicianUid) return false;
  if(d.cancelledAt || d.status === 'cancelled' || d.status === 'open') return false;
  if(d.status === 'done' && d.settled) return false;
  /* الرسايل مفتوحة من أول ما الطلب يتعيّن لفني — مش مستنية سعر ولا اتفاق */
  return ['accepted','inspected','final','agreed','parts','working','done',
          'quoted','approved','in_progress'].indexOf(d.status) >= 0;
}
function chatPriceWarn(d){
  var agreed = Number(d.price) || 0;
  var fin = Number(d.finalAmount) || 0;
  var out = '<b>السعر المتفق عليه: ' + (agreed ? money(agreed) : 'لسه مااتفقناش') + '.</b>';
  if(fin && fin !== agreed){ out += ' المبلغ النهائي اللي الفني كتبه: ' + money(fin) + '.'; }
  out += ' أي زيادة بتتفق من الموقع قبل الشغل — متدفعش أي مبلغ زيادة في الرسايل. لو حد طلب منك كده، دوس «شكوى عن السعر».';
  return out;
}
function openChat(jobId){
  var dlg = $('#chatModal');
  if(!dlg || !S.user || !jobId) return;
  chat.jobId = jobId;
  chat.d = null;
  $('#chatTitle').textContent = 'الرسايل';
  $('#chatWarn').innerHTML = '<span class="chatpriv">بنحمّل الرسايل…</span>';
  $('#chatList').innerHTML = '';
  $('#chatErr').hidden = true;
  $('#chatInput').value = '';
  if(typeof dlg.showModal === 'function'){ dlg.showModal(); } else { dlg.setAttribute('open', ''); }
  fb.db.collection('jobs').doc(jobId).get().then(function(sn){
    if(!sn.exists) throw new Error('gone');
    chat.d = sn.data();
    var other = (chat.d.customerUid === S.user.uid) ? 'الفني' : 'الزبون';
    $('#chatWarn').innerHTML = chatPriceWarn(chat.d) +
      '<span class="chatpriv">الرسايل دي بينك وبين ' + other + ' على الطلب ده، والمشرف بيشوفها لو حصلت شكوى.</span>';
  }).catch(function(){ $('#chatWarn').textContent = 'مش قادرين نجيب الطلب دلوقتي.'; });
  if(chat.unsub){ try{ chat.unsub(); }catch(e){} chat.unsub = null; }
  chat.unsub = fb.db.collection('messages').where('jobId', '==', jobId).onSnapshot(function(snap){
    var rows = [];
    snap.forEach(function(doc){ rows.push(doc.data()); });
    rows.sort(function(a, b){ return ((a.at && a.at.seconds) || 0) - ((b.at && b.at.seconds) || 0); });
    renderChat(rows);
  }, function(){
    var host = $('#chatList');
    if(host) host.innerHTML = '<p class="note err" style="margin:0">مش قادرين نتابع الرسايل دلوقتي.</p>';
  });
  setTimeout(function(){ try{ $('#chatInput').focus(); }catch(e){} }, 250);
}
/* رقم موبايل مصري أو كلام عن واتساب: بنحذّر ومش بنمنع —
   الزبون ممكن يحتاج يقول كود العمارة، والفني ممكن يقول إنه واقف بره. */
/* فلتر الرسايل: الأرقام العادية مسموحة (سعر، ميعاد، «الشغل ٤٠٠ جنيه»).
   الممنوع حاجتين: رقم تليفون، والطلب اللي بيقول للطرف التاني يكتب سعر أقل. */
/* الرقم بيتفتح على السعر النهائي بس — بعد الكشف وموافقة الزبون عليه.
   السعر المبدئي مش بيفتح رقم حد. */
function chatPriceAgreed(d){
  if(!d){ return false; }
  if(d.finalApprovedAt){ return true; }
  var st = String(d.status || '');
  /* الرقم بيتفتح على موافقة السعر النهائي، ويفضل مفتوح بعدها */
  if(['agreed','parts','working','done','settled','disputed','closed'].indexOf(st) >= 0){ return true; }
  /* طلبات قديمة اتفتحت قبل السلسلة الجديدة */
  if(['approved','in_progress'].indexOf(st) >= 0 && !d.finalAmount){ return true; }
  return false;
}
function digitsLatin(text){
  return String(text == null ? '' : text)
    .replace(/[٠-٩]/g, function(d){ return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
    .replace(/[۰-۹]/g, function(d){ return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); });
}
function chatPhoneIn(text){
  var t = digitsLatin(text);
  if(/(واتس|وتساب|whats\s?app|whatsapp|wa\.me|تليجرام|telegram)/i.test(t)){ return true; }
  var groups = t.match(/[+\d][\d\s\-.()]{6,}/g) || [];
  for(var i = 0; i < groups.length; i++){
    var g = groups[i].replace(/[^\d+]/g, '');
    if(/^\+\d{10,14}$/.test(g)){ return true; }
    if(/^0?1[0125]\d{8}$/.test(g)){ return true; }
  }
  return false;
}
function chatUnderDeclare(text){
  var t = digitsLatin(text).toLowerCase()
    .replace(/[أإآٱ]/g, 'ا').replace(/[ىیي]/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
  if(!t){ return null; }
  if(/(اكتب|سجل|سجّل|قول|خلي|حط|بلغ|ذكر)\s+(?:\S+\s+){0,2}(اقل|قليل|كذا|اقل من)/.test(t)){ return 'lower'; }
  if(/(اكتب|سجل|سجّل|قول|خلي|حط)\s+(?:\S+\s+){0,2}\d{2,}/.test(t)){ return 'number'; }
  if(/(السعر|المبلغ|الرقم)\s+(?:\S+\s+){0,2}(اقل|ينزل|يقل|قليل)/.test(t)){ return 'lower'; }
  if(/(اكتب|سجل|سجّل|قول|خلي|حط|بلغ|ذكر)\s+(?:\S+\s+){0,4}بكذا/.test(t)){ return 'placeholder'; }
  if(/(بره الموقع|برا الموقع|خارج الموقع|من غير الموقع|من ورا الموقع)/.test(t)){ return 'outside'; }
  if(/(الباقي|الفرق|الزياده)\s+(?:\S+\s+){0,2}(كاش|في ايدك|بره|برا)/.test(t)){ return 'cash'; }
  if(/(متبلغش|متقولش|متبلغ|متذكرش|مش هيتبلغ)/.test(t)){ return 'hide'; }
  return null;
}
function looksLikeContact(text){
  var t = String(text == null ? '' : text);
  var latin = t.replace(/[٠-٩]/g, function(d){ return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); })
               .replace(/[۰-۹]/g, function(d){ return String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)); });
  var phone = /(?:\+?20|0020|0)?1[0125][\s\-.()]{0,3}\d{3,4}[\s\-.()]{0,3}\d{4}/.test(latin);
  var wa = /(واتس|وتساب|whats\s?app|whatsapp|wa\.me|تليجرام|telegram)/i.test(latin);
  return phone || wa;
}
function renderChat(rows){
  var host = $('#chatList');
  if(!host) return;
  if(!rows.length){
    host.innerHTML = '<p class="empty" style="padding:16px;margin:0">مفيش رسايل لسه. اكتب الأول — السعر بيتفق عليه هنا قبل الشغل.</p>';
    return;
  }
  host.innerHTML = rows.map(function(m){
    var mine = S.user && m.fromUid === S.user.uid;
    var t = (m.at && m.at.seconds) ? new Date(m.at.seconds * 1000) : null;
    var hh = t ? (ar(('0' + t.getHours()).slice(-2)) + ':' + ar(('0' + t.getMinutes()).slice(-2))) : '';
    var who = mine ? 'انت' : (m.fromRole === 'technician' ? 'الفني' : 'الزبون');
    var hint = looksLikeContact(m.text)
      ? '<div class="cnhint">⚠ الاتفاق والضمان على صنايعي. أي حاجة تتفق عليها بره الموقع مش مغطاة.</div>' : '';
    return '<div class="bubble ' + (mine ? 'me' : 'them') + '">' + hint +
      '<div class="btxt">' + esc(m.text) + '</div>' +
      '<div class="bmeta">' + esc(who) + (hh ? ' · ' + hh : '') + '</div>' +
    '</div>';
  }).join('');
  host.scrollTop = host.scrollHeight;
}
function closeChat(){
  if(chat.unsub){ try{ chat.unsub(); }catch(e){} chat.unsub = null; }
  var dlg = $('#chatModal');
  if(dlg){ if(typeof dlg.close === 'function'){ try{ dlg.close(); }catch(e){} } else { dlg.removeAttribute('open'); } }
  chat.jobId = null;
  chat.d = null;
}
function sendChat(){
  if(!chat.jobId || !S.user || chat.sending) return;
  var inp = $('#chatInput');
  var text = String(inp.value || '').replace(/\s+/g, ' ').trim();
  if(!text) return;
  if(text.length > 600){ toast('الرسالة طويلة — اختصرها في ٦٠٠ حرف.'); return; }
  if(!chatPriceAgreed(chat.d) && chatPhoneIn(text)){
    errBox($('#chatErr'), 'مفيش أرقام تليفون في الرسايل. رقمك ورقم الطرف التاني مش بيتنقلوا من هنا — الاتفاق والضمان على صنايعي.');
    return;
  }
  if(chatUnderDeclare(text)){
    errBox($('#chatErr'), 'الرسالة دي بتطلب تسجيل سعر أقل، وده مش مسموح. السعر اللي بيتسجل هو اللي بيتدفع واللي بيرجعلك لو حصلت مشكلة.');
    return;
  }
  var bad = chatBlockedWord(text);
  if(bad){
    errBox($('#chatErr'), 'الرسالة فيها كلمة مش مسموحة في صنايعي. اكتبها بطريقة محترمة.');
    return;
  }
  errBox($('#chatErr'), '');
  var role = (chat.d && chat.d.customerUid === S.user.uid) ? 'customer' : 'technician';
  chat.sending = true;
  busy($('#chatSend'), true, '…');
  fb.db.collection('messages').add({
    jobId: chat.jobId,
    fromUid: S.user.uid,
    fromRole: role,
    text: text,
    at: firebase.firestore.FieldValue.serverTimestamp()
  }).then(function(){ inp.value = ''; })
    .catch(function(e){
      errBox($('#chatErr'), (e && e.code === 'permission-denied')
        ? 'الرسالة ما اتبعتتش — الرسايل شغالة بس على الطلب اللي فيه فني والشغل لسه مفتوح.'
        : 'الرسالة ما اتبعتتش. جرّب تاني.');
    })
    .then(function(){ chat.sending = false; busy($('#chatSend'), false); });
}
function bindChatUi(){
  var dlg = $('#chatModal');
  if(!dlg) return;
  $('#chatClose').addEventListener('click', closeChat);
  $('#chatForm').addEventListener('submit', function(e){ e.preventDefault(); sendChat(); });
  dlg.addEventListener('click', function(e){ if(e.target === dlg){ closeChat(); } });
}

function boot(){
  bindStatic();
  bindDoors();
  setAuthMode(false);
  if(JOIN_TECH){ applyJoinTechFraming(); }
  if(JOIN_CUST){ applyJoinCustFraming(); }
  renderAppDoors();
  ownerTabsInit();
  showOnly('vLoading');
  ensureFirebase().then(function(){
    fb.auth.onAuthStateChanged(onAuthState);
  }).catch(function(){
    showOnly('vAuth');
    errBox($('#authErr'), 'السيرفر مش راضي يحمّل. اتأكد من النت وحدّث الصفحة.');
  });
}




/* ======================= التفاوض على السعر =======================
   الفني بيبعت السعر → الزبون يقدر يطلب رقم تاني → الفني يوافق أو يقترح أو يرفض.
   لو لسه بيتفاوضوا بعد ١٥ دقيقة: إشعار إن السعر هيتحدد بعد ٥ دقايق،
   وبعد ٢٠ دقيقة السعر = نص الفرق بين آخر رقم من الفني وآخر رقم من الزبون.
   لو الفني رفض السعر المحدد، الطلب يرجع للسوق والزبون يختار فني تاني. */
var NEGO_NOTICE_MIN = 15;
var NEGO_SETTLE_MIN = 20;

function negoOf(d){
  d = d || {};
  var techLast = Number(d.negoTech) || Number(d.price) || 0;
  var custLast = Number(d.negoCust) || 0;
  var start = d.priceAt && d.priceAt.seconds ? d.priceAt.seconds * 1000 : 0;
  var noticeAt = start ? start + NEGO_NOTICE_MIN * 60000 : 0;
  var settleAt = start ? start + NEGO_SETTLE_MIN * 60000 : 0;
  return {
    techLast: techLast,
    custLast: custLast,
    open: custLast > 0 && d.status === 'quoted',
    settled: d.negoSettled === true,
    start: start, noticeAt: noticeAt, settleAt: settleAt,
    noticeDue: noticeAt > 0 && Date.now() >= noticeAt,
    settleDue: settleAt > 0 && Date.now() >= settleAt
  };
}
function negoSettledPrice(n){
  var a = Math.round((n.techLast + n.custLast) / 2);
  return Math.max(cfgNum('minJobPrice', 150), a);
}
function negoLeftTxt(ms){
  var m = Math.max(0, Math.ceil(ms / 60000));
  return m + ' دقيقة';
}
/* الزبون بيطلب رقم تاني */
function negoAsk(id, price){
  var ref = jobRef(id);
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(s){
      if(!s.exists){ throw new Error('gone'); }
      var d = s.data();
      if(d.status !== 'quoted'){ throw new Error('gone'); }
      tx.update(ref, {
        negoCust: Math.round(Number(price) || 0),
        negoCustAt: firebase.firestore.FieldValue.serverTimestamp(),
        negoRev: (Number(d.negoRev) || 0) + 1,
        negoTech: Number(d.negoTech) || Number(d.price) || 0,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  });
}
/* الفني: يوافق على رقم الزبون */
function negoAcceptCust(id, custPrice){
  var ref = jobRef(id);
  return ref.update({
    status: 'agreed',
    price: Math.round(Number(custPrice) || 0),
    finalApprovedBy: '',
    negoRev: (Number((custRow(id) || {}).negoRev) || 0) + 1,
    negoClosedAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  });
}
/* الفني: يقترح رقم جديد */
function negoCounter(id, price){
  var ref = jobRef(id);
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(s){
      if(!s.exists){ throw new Error('gone'); }
      var d = s.data();
      if(d.status !== 'quoted'){ throw new Error('gone'); }
      tx.update(ref, {
        price: Math.round(Number(price) || 0),
        negoTech: Math.round(Number(price) || 0),
        negoTechAt: firebase.firestore.FieldValue.serverTimestamp(),
        negoRev: (Number(d.negoRev) || 0) + 1,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  });
}
/* الفني: رفض السعر المحدد → الطلب يرجع للسوق */
function negoRefuseSettled(id){
  var ref = jobRef(id);
  var row = custRow(id) || {};
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(s){
      if(!s.exists){ throw new Error('gone'); }
      var d = s.data();
      if(d.negoSettled !== true){ throw new Error('not_settled'); }
      tx.update(ref, {
        status: 'open',
        technicianUid: '', technicianName: '', technicianPhone: '',
        price: 0, negoTech: 0, negoCust: 0, negoSettled: false,
        /* القواعد بتشترط عدّاد الدورات يزيد مع كل رد من الفني — من غيره الرفض بيترفض */
        negoRev: (Number(d.negoRev) || 0) + 1,
        releasedAt: Date.now(), releaseReason: 'price_refused',
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
  }).then(function(){
    return releaseSlotLock({ technicianUid: row.technicianUid || '', slotId: row.slotId || '' });
  });
}
/* التسوية: بتتنفذ لما أي طرف يفتح التطبيق بعد ما الـ٢٠ دقيقة تخلص */
function negoAutoSettle(rows, side){
  (rows || []).forEach(function(r){
    var d = r.d || r;
    if(!d || d.status !== 'quoted'){ return; }
    var n = negoOf(d);
    if(!n.open || n.settled || !n.settleDue){ return; }
    var price = negoSettledPrice(n);
    var id = r.id;
    if(!id){ return; }
    jobRef(id).update({
      price: price,
      negoSettled: true,
      negoSettledAt: firebase.firestore.FieldValue.serverTimestamp(),
      negoSettledBy: 'auto',
      negoRev: (Number(d.negoRev) || 0) + 1,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).then(function(){
      toast('المهلة خلصت — السعر اتحدد على ' + money(price));
      if(side === 'tech'){ loadFeed(); } else { loadCustJobs(); }
    }).catch(function(){});
  });
}
/* سطر الحالة اللي بيشوفه الطرفين */
function negoLine(d){
  var n = negoOf(d);
  if(d.status !== 'quoted' || !n.custLast){ return ''; }
  if(n.settled){
    return '<p class="note warn">المهلة خلصت والسعر اتحدد على <b>' + money(d.price || n.techLast) + '</b> (نص الفرق بين ' +
      money(n.techLast) + ' و' + money(n.custLast) + ').</p>';
  }
  if(n.settleDue){
    return '<p class="note warn">المهلة خلصت — السعر بيتحدد دلوقتي على نص الفرق.</p>';
  }
  if(n.noticeDue){
    return '<p class="note warn"><b>باقي ' + negoLeftTxt(n.settleAt - Date.now()) + '</b> ويتم تحديد السعر على نص الفرق بين آخر رقم من الفني (' +
      money(n.techLast) + ') وآخر رقم منك (' + money(n.custLast) + ').</p>';
  }
  return '<p class="note">الفني قال ' + money(n.techLast) + ' وانت طلبت ' + money(n.custLast) +
    '. باقي ' + negoLeftTxt(n.noticeAt - Date.now()) + ' وبعدها بنبلّغ الطرفين إن السعر هيتحدد.</p>';
}

/* ======================= لوحة المالك: عقود الكومباوندات =======================
   النسخة الأولى بسيطة عن قصد: المالك بيسجّل الموقع والحرف والمبلغ الشهري ومين بيتكلم
   معاه، وبيشوفهم كلهم في تاب واحد. مفيش فواتير ولا تحصيل ولا تجديد تلقائي —
   التحصيل بره الموقع. البيانات في مستند واحد (config/contracts) لأن الكتابة عليه
   للمالك بس، والنسخة دي بتتظبط بالإيد. */
var OWNER_CONTRACTS = null;

function contractTradesHTML(){
  return TRADES.map(function(t){
    return '<label style="display:flex;gap:8px;align-items:center;padding:9px 10px;border:1px solid var(--line);border-radius:10px;background:rgba(36,28,17,.04)">' +
      '<input type="checkbox" name="ctTrade" value="' + esc(t.id) + '">' +
      '<span style="font-size:.9rem">' + esc(t.label) + '</span></label>';
  }).join('');
}

function loadOwnerContracts(){
  var host = $('#ownerContracts');
  if(!host){ return; }
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  var tradeBox = $('#ctTrades');
  if(tradeBox && !tradeBox.innerHTML){ tradeBox.innerHTML = contractTradesHTML(); }
  var saveBtn = $('#ctSave');
  if(saveBtn && !saveBtn.__bound){
    saveBtn.__bound = true;
    saveBtn.addEventListener('click', function(){ saveOwnerContract(saveBtn); });
  }
  fb.db.collection('config').doc('contracts').get().then(function(sn){
    var d = (sn && sn.exists) ? sn.data() : {};
    OWNER_CONTRACTS = Array.isArray(d.sites) ? d.sites : [];
    paintOwnerContracts();
  }).catch(function(e){
    host.innerHTML = '<p class="empty">مش قادرين نجيب العقود دلوقتي' +
      (e && e.code ? ' (' + esc(e.code) + ')' : '') + '. اتأكد إنك داخل بحساب المالك.</p>';
  });
}

function contractTradeLabels(list){
  return (list || []).map(function(x){
    var t = TRADES.filter(function(y){ return y.id === x; })[0];
    return t ? t.label : x;
  }).join('، ');
}

function contractCard(c){
  return '<article class="job' + (c.active === false ? ' is-done' : '') + '">' +
    '<header><b>' + esc(c.name || 'موقع') + '</b>' +
      '<span class="badge ' + (c.active === false ? 'cancelled' : 'accepted') + '">' +
        (c.active === false ? 'موقوف' : 'نشط') + '</span>' +
    '</header>' +
    '<dl>' +
      '<div><dt>المنطقة</dt><dd>' + esc(c.area || '—') + '</dd></div>' +
      '<div><dt>التواصل</dt><dd>' + esc(c.contactName || '—') +
        (c.phone ? ' · <a href="tel:' + esc(c.phone) + '">' + esc(c.phone) + '</a>' : '') + '</dd></div>' +
      '<div><dt>الحرف</dt><dd>' + esc(contractTradeLabels(c.trades) || '—') + '</dd></div>' +
      '<div><dt>الشهري</dt><dd>' + money(Number(c.fee) || 0) + '</dd></div>' +
      (c.techs ? '<div><dt>الصنايعية</dt><dd>' + esc(c.techs) + '</dd></div>' : '') +
      (c.notes ? '<div><dt>ملاحظات</dt><dd>' + esc(c.notes) + '</dd></div>' : '') +
    '</dl>' +
    '<div class="actions">' +
      '<button class="btn btn-ghost btn-sm" type="button" data-contract-toggle="' + esc(c.id) + '">' +
        (c.active === false ? 'رجّعه نشط' : 'وقّفه') + '</button>' +
      '<button class="btn btn-red btn-sm" type="button" data-contract-del="' + esc(c.id) + '">مسح</button>' +
    '</div></article>';
}

function paintOwnerContracts(){
  var host = $('#ownerContracts');
  if(!host){ return; }
  var list = OWNER_CONTRACTS || [];
  var active = list.filter(function(c){ return c.active !== false; });
  var sum = active.reduce(function(s, c){ return s + (Number(c.fee) || 0); }, 0);
  var head = '<div class="stats" style="margin-top:16px">' +
    '<div class="stat"><span class="stat-k">مواقع متعاقدة</span><b class="stat-v">' + ar(active.length) +
      '</b><span class="stat-s">من ' + ar(list.length) + ' مسجل</span></div>' +
    '<div class="stat"><span class="stat-k">الدخل الشهري المتعاقد عليه</span><b class="stat-v">' + money(sum) +
      '</b><span class="stat-s">مجموع العقود النشطة</span></div>' +
    '</div>';
  if(!list.length){
    host.innerHTML = head + '<p class="empty" style="margin-top:12px">مفيش عقود مسجلة لسه. سجّل أول موقع من الفورم اللي فوق.</p>';
    return;
  }
  host.innerHTML = head + '<h3 style="margin:16px 0 8px;font-size:1rem">المواقع المسجلة</h3>' +
    list.map(contractCard).join('');
  $$('[data-contract-toggle]', host).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-contract-toggle');
      writeContracts((OWNER_CONTRACTS || []).map(function(c){
        return c.id === id ? Object.assign({}, c, { active: c.active === false }) : c;
      }), b);
    });
  });
  $$('[data-contract-del]', host).forEach(function(b){
    b.addEventListener('click', function(){
      var id = b.getAttribute('data-contract-del');
      uiConfirm('مسح العقد', 'تمسح العقد ده؟ مش هيرجع.', 'أيوه امسح', { danger: true }).then(function(ok){ if(!ok){ return; }
      writeContracts((OWNER_CONTRACTS || []).filter(function(c){ return c.id !== id; }), b);
    });
    });
  });
}

/* الكتابة: المستند كله بيتبني من المصفوفة الجديدة في مكان واحد،
   عشان مفيش طريقتين كتابة يفرّقوا مع الوقت. */
function writeContracts(next, btn){
  if(btn){ busy(btn, true, 'بنحفظ…'); }
  return fb.db.collection('config').doc('contracts').set({
    sites: next,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  }, { merge: true }).then(function(){
    OWNER_CONTRACTS = next;
    paintOwnerContracts();
    if(btn){ busy(btn, false); }
    return true;
  }).catch(function(){
    if(btn){ busy(btn, false); }
    toast('الحفظ ما كملش — الحفظ للمالك بس.');
    return false;
  });
}

function saveOwnerContract(btn){
  var errEl = $('#ctErr');
  if(errEl){ errEl.hidden = true; errEl.textContent = ''; }
  function fail(m){ if(errEl){ errEl.textContent = m; errEl.hidden = false; } toast(m); }
  function val(sel){ var el = $(sel); return el ? String(el.value || '') : ''; }
  var name = clean(val('#ctName')).slice(0, 80);
  var area = clean(val('#ctArea')).slice(0, 60);
  var contact = clean(val('#ctContact')).slice(0, 60);
  var phone = normPhone(val('#ctPhone'));
  var fee = Number(String(val('#ctFee')).replace(/[^0-9]/g, '')) || 0;
  var techs = clean(val('#ctTechs')).slice(0, 120);
  var notes = clean(val('#ctNotes')).slice(0, 160);
  var trades = $$('input[name="ctTrade"]').filter(function(i){ return i.checked; }).map(function(i){ return i.value; });
  if(name.length < 2){ return fail('اكتب اسم الموقع.'); }
  if(phone && (phone.length < 7 || phone.length > 11)){ return fail('رقم التواصل مش مظبوط.'); }
  if(!trades.length){ return fail('اختار حرفة واحدة على الأقل.'); }
  if(fee <= 0){ return fail('اكتب المبلغ الشهري.'); }
  var item = {
    id: 'c' + Date.now().toString(36) + Math.floor(Math.random() * 46656).toString(36),
    name: name, area: area, contactName: contact, phone: phone,
    trades: trades, fee: fee, techs: techs, notes: notes,
    active: true, createdAt: Date.now()
  };
  writeContracts((OWNER_CONTRACTS || []).concat([item]), btn).then(function(ok){
    if(!ok){ return; }
    ['#ctName','#ctArea','#ctContact','#ctPhone','#ctFee','#ctTechs','#ctNotes'].forEach(function(sel){
      var el = $(sel); if(el){ el.value = ''; }
    });
    $$('input[name="ctTrade"]').forEach(function(i){ i.checked = false; });
    toast('العقد اتسجل.');
  });
}

/* ======================= لوحة المالك: تابات وشاشات =======================
   كل تاب بيحمّل بياناته أول مرة يتفتح بس، عشان القراءات تفضل على المجاني. */
var OWNER_TAB_FN = {
  ov: function(){ loadOwnerStats(); loadOwnerLive(); },
  tech: function(){ loadOwnerTechs(); loadOwnerPending(); loadOwnerBalances(); },
  cust: function(){ loadOwnerCusts(); },
  wait: function(){ loadOwnerWaitlist(); },
  jobs: function(){ loadOwnerAllJobs(); loadOwnerJobs(); loadOwnerUnconfirmed(); loadOwnerPhotos(); },
  pay: function(){ loadOwnerCash(); loadOwnerPaidHistory(); },
  chat: function(){ loadOwnerChats(); },
  comp: function(){ loadOwnerComplaints(); loadOwnerCancels(); loadOwnerDisputes(); },
  con: function(){ loadOwnerContracts(); },
  set: function(){ loadOwnerSettings(); }
};
var OWNER_TABS = ['ov','tech','cust','wait','jobs','pay','chat','comp','con','set'];
function ownerTabShow(name){
  if(OWNER_TABS.indexOf(name) < 0){ name = 'ov'; }
  OWNER_TAB = name;
  OWNER_TABS.forEach(function(n){
    var p = document.getElementById('oPane_' + n);
    if(p){ p.hidden = (n !== name); }
  });
  $$('#ownerTabs [data-otab]').forEach(function(b){
    b.setAttribute('aria-selected', b.getAttribute('data-otab') === name ? 'true' : 'false');
  });
  var fn = OWNER_TAB_FN[name];
  if(fn){ try{ fn(); }catch(e){} }
}
function ownerTabsInit(){
  var box = document.getElementById('ownerTabs');
  if(!box || box.__bound) return;
  box.__bound = true;
  $$('#ownerTabs [data-otab]').forEach(function(b){
    b.addEventListener('click', function(){ ownerTabShow(b.getAttribute('data-otab')); });
  });
}

/* نظرة عامة: أرقام محسوبة من الطلبات والعمولات نفسها */
function loadOwnerStats(){
  var host = $('#ownerStats');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  Promise.all([
    fb.db.collection('users').get(),
    fb.db.collection('jobs').get(),
    fb.db.collection('ledger').get().catch(function(){ return null; }),
    fb.db.collection('cashClaims').where('status','==','pending').get().catch(function(){ return null; }),
    fb.db.collection('complaints').get().catch(function(){ return null; })
  ]).then(function(r){
    var users = r[0], jobs = r[1], led = r[2], claims = r[3], comps = r[4];
    var nTech = 0, nCust = 0, nPend = 0, nBlocked = 0;
    users.forEach(function(d){
      var x = d.data() || {};
      if(x.role === 'technician'){ nTech++; if(x.status === 'pending') nPend++; if(x.status === 'blocked') nBlocked++; }
      else if(x.role === 'customer'){ nCust++; }
    });
    var total = 0, live = 0, done = 0, gross = 0, open = 0;
    jobs.forEach(function(d){
      var x = d.data() || {};
      total++;
      if(['open','accepted','quoted','approved','in_progress'].indexOf(x.status) >= 0){ live++; }
      if(x.status === 'open'){ open++; }
      if(x.status === 'done'){ done++; gross += Number(x.finalAmount || 0); }
    });
    var comm = 0, paid = 0, urg = 0, urgN = 0;
    if(led){ led.forEach(function(d){ var v = d.data() || {}; var a = Number(v.amount || 0); if(v.type === 'commission'){ comm += a; } else if(v.type === 'urgent'){ urg += a; urgN++; } else if(v.type === 'payment'){ paid += a; } }); }
    var claimN = 0, claimSum = 0;
    if(claims){ claims.forEach(function(d){ claimN++; claimSum += Number((d.data() || {}).amount || 0); }); }
    var compN = 0;
    if(comps){ comps.forEach(function(){ compN++; }); }

    function tile(k, v, sub){
      return '<div class="stat"><span class="stat-k">' + k + '</span><b class="stat-v">' + v + '</b>' +
        (sub ? '<span class="stat-s">' + sub + '</span>' : '') + '</div>';
    }
    host.innerHTML = '<div class="stats">' +
      tile('فنيين', ar(nTech), 'مفعّل ' + ar(nTech - nPend - nBlocked) + ' · مراجعة ' + ar(nPend) + ' · موقوف ' + ar(nBlocked)) +
      tile('زباين', ar(nCust), 'حسابات مسجّلة') +
      tile('طلبات', ar(total), 'شغّالة ' + ar(live) + ' · خلصت ' + ar(done)) +
      tile('مفتوحة دلوقتي', ar(open), 'مستنية فني') +
      tile('فلوس الشغل المكتمل', money(gross), 'إجمالي أسعار الطلبات اللي خلصت') +
      tile('عمولة المنصة', money(comm), 'من سجل العمولات') +
      tile('طلبات عاجلة', ar(urgN), 'زيادة ' + money(urg) + ' راحت للصنايعية — العمولة عليها محسوبة في عمولة المنصة') +
      tile('دفعات اتقبلت', money(paid), 'اتأكدت من لوحة المالك') +
      tile('دفعات مستنية', ar(claimN) + ' · ' + money(claimSum), claimN ? 'محتاجة تأكيدك' : 'مفيش حاجة مستنية') +
      tile('شكاوى', ar(compN), 'من صفحة «اشتكي»') +
    '</div>';
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الأرقام دلوقتي.</p>'; });
}

/* ======================= لوحة المالك: بيانات التواصل والحذف =======================
   زرارين على كل كارت في تاب «الفنيين» وتاب «الزباين»:
   • «امسح بيانات التواصل» — الاسم والرقم والإيميل والواتساب والعنوان بيتشالوا،
     والحساب وطلباته وتقييماته وتاريخه بيفضلوا زي ما هم.
   • «مسح نهائي» — الحساب نفسه بيتشال، والسجل بيفضل.
   الاتنين بيقفوا لو عليه شغل مفتوح أو نزاع أو فلوس في أي اتجاه أو ميعاد محجوز،
   والرسالة بتقول السبب واللي لازم يتقفل الأول — بدل ما المسح يكمل نصه. */
var OWNER_OPEN_JOB_STATES = ['open','pending','accepted','inspected','quoted','final',
  'agreed','parts','working','approved','in_progress'];

function ownerJobCode(id){ return String(id || '').slice(-6).toUpperCase(); }
function ownerJobWhat(x){ return String((x && (x.service || x.trade)) || 'طلب'); }

/* بوابة واحدة قبل أي مسح. بترجع {blocked, text}. */
function ownerContactGuard(uid, role){
  var jobsP = (role === 'technician'
      ? fb.db.collection('jobs').where('technicianUid','==',uid).limit(300).get()
      : fb.db.collection('jobs').where('customerUid','==',uid).limit(300).get())
    .catch(function(){ return null; });
  var userP = fb.db.collection('users').doc(uid).get().catch(function(){ return null; });
  var techP = role === 'technician'
    ? fb.db.collection('techs').doc(uid).get().catch(function(){ return null; })
    : Promise.resolve(null);
  return Promise.all([jobsP, userP, techP]).then(function(res){
    var jobs = res[0], us = res[1], tch = res[2];
    var u = (us && us.exists) ? (us.data() || {}) : {};
    var t = (tch && tch.exists) ? (tch.data() || {}) : {};
    var key = String(u.phoneKey || t.phoneKey || '');
    /* بعد «امسح بيانات التواصل» الرقم مش على الحساب، فبنلاقي مستند الرقم من صاحبه.
       من غيره الرصيد اللي عليه يختفي من البوابة، والرقم ما يتقفلش وقت المسح النهائي. */
    var phP = key
      ? fb.db.collection('phones').doc(key).get().catch(function(){ return null; })
      : fb.db.collection('phones').where('uid','==',uid).limit(5).get()
          .then(function(sn){ return sn.docs.length ? sn.docs[0] : null; })
          .catch(function(){ return null; });
    return phP.then(function(ph){
      var p = (ph && ph.exists) ? (ph.data() || {}) : {};
      var why = [];
      var openJob = null, disputeJob = null, unsettled = null;
      if(jobs){
        jobs.forEach(function(d){
          var x = d.data() || {};
          var st = String(x.status || '');
          if(x.disputed === true && !disputeJob){ disputeJob = { id: d.id, x: x }; }
          if(OWNER_OPEN_JOB_STATES.indexOf(st) >= 0 && !openJob){ openJob = { id: d.id, x: x }; }
          if(st === 'done' && x.settled !== true && !unsettled){ unsettled = { id: d.id, x: x }; }
        });
      }
      if(openJob){
        why.push('عليه طلب لسه مفتوح: ' + ownerJobWhat(openJob.x) + ' رقم ' + ownerJobCode(openJob.id) +
          ' (' + (STATUS_LABEL[String(openJob.x.status)] || 'مفتوح') + ') — والميعاد محجوز عليه. اقفله أو الغيه الأول.');
      }
      if(disputeJob){
        why.push('عليه نزاع مفتوح على الطلب ' + ownerJobCode(disputeJob.id) + '. اقفله من تاب «الشكاوى» الأول.');
      }
      if(unsettled){
        why.push('عليه شغل خلص ولسه ما اتحاسبش: الطلب ' + ownerJobCode(unsettled.id) + '. اقفله الأول عشان الفلوس تتحسب.');
      }
      if(role === 'technician'){
        var debt = Number(p.debt || 0);
        if(debt > 0){ why.push('عليه ' + money(debt) + ' للمنصة (رصيد/عمولات) — لازم يتسدد الأول.'); }
      } else {
        var fee = Number(u.cancelFeeDue || 0);
        if(fee > 0){ why.push('عليه غرامة إلغاء ' + money(fee) + ' — لازم تتسدد الأول.'); }
        if(u.disputeDue === true){ why.push('عليه نزاع مسجل على حسابه — لازم يتقفل الأول.'); }
      }
      if(!why.length){ return { blocked: false, text: '' }; }
      return { blocked: true, text: '• ' + why.join('\n\n• ') +
        '\n\nاقفل اللي فوق الأول، وبعدين جرّب تاني.' };
    });
  });
}

/* مسح بيانات التواصل: الاسم والرقم والإيميل والواتساب والعنوان.
   الحساب والطلبات والتقييمات والتاريخ مش بيتلمسوا. */
function ownerClearContact(uid, role, btn){
  busy(btn, true, 'بنتأكد…');
  ownerContactGuard(uid, role).then(function(g){
    busy(btn, false);
    if(g.blocked){ uiAlert(g.text, 'مش هينفع دلوقتي'); return; }
    var msg = (role === 'technician'
      ? 'هيتشال من حساب الفني: الاسم، الرقم، الإيميل، الواتساب، والعنوان.\n\n'
      : 'هيتشال من حساب الزبون: الاسم، الرقم، الإيميل، الواتساب، والعنوان.\n\n') +
      'الحساب نفسه بيفضل موجود، وطلباته وتقييماته وتاريخه زي ما هم — مفيش حاجة منهم بتتشال.\n' +
      (role === 'technician'
        ? 'الفني مش هيبان للزباين ومش هيستقبل طلبات لحد ما يكتب بياناته تاني.\n'
        : '') +
      'البيانات مش هترجع زي ما كانت، بس هو يقدر يكتبها تاني في أي وقت.';
    uiConfirm('امسح بيانات التواصل', msg, 'أيوه امسح بيانات التواصل', { danger: true }).then(function(ok){
      if(!ok){ return; }
      busy(btn, true, 'بنمسح…');
      var F = firebase.firestore.FieldValue;
      var stamp = F.serverTimestamp();
      var done = [];
      var chain = Promise.resolve();
      function step(name, fn){
        chain = chain.then(function(){
          return fn().then(function(res){ if(res !== 'skip'){ done.push(name); } })
            .catch(function(e){ throw { step: name, code: (e && e.code) || '' }; });
        });
      }
      step('بيانات التواصل', function(){
        return fb.db.collection('users').doc(uid).collection('private').doc('contact').delete();
      });
      step('الاسم والرقم', function(){
        var patch = { name: '', area: '', contactCleared: true, contactClearedAt: stamp, updatedAt: stamp };
        patch.phoneKey = F.delete();
        return fb.db.collection('users').doc(uid).update(patch);
      });
      if(role === 'technician'){
        /* الملف العام هو اللي الزبون بيشوف منه الاسم والرقم. لو سيبنا الاسم والرقم
           عليه، الرقم يبقى لسه على الموقع رغم إننا «مسحنا». وكمان بنشيل الأوقات
           ومفاتيح الطلبات عشان الفني ده مايظهرش للزبون ومايتعرضش عليه شغل
           وهو مش قادر يتكلم مع حد. */
        step('الصفحة العامة', function(){
          var ref = fb.db.collection('techs').doc(uid);
          return ref.get().then(function(sn){
            if(!sn.exists){ return 'skip'; }
            return ref.update({
              name: '', phone: '', contactCleared: true, updatedAt: stamp,
              phoneKey: F.delete(), avail: F.delete(), poolKeys: F.delete()
            });
          });
        });
      }
      chain.then(function(){
        toast('اتمسح: ' + done.join(' · '));
        if(role === 'technician'){ loadOwnerTechs(); } else { loadOwnerCusts(); }
      }).catch(function(e){
        busy(btn, false);
        toast('المسح ما كملش — وقف عند ' + (e && e.step ? e.step : 'خطوة') +
          (e && e.code ? ' (' + e.code + ')' : '') + '. اللي اتمسح: ' + (done.join(' · ') || 'مفيش'));
        if(role === 'technician'){ loadOwnerTechs(); } else { loadOwnerCusts(); }
      });
    });
  }).catch(function(e){
    busy(btn, false);
    toast('مقدرناش نتأكد من حالته (' + ((e && e.code) || '') + ')');
  });
}

/* تأكيد المسح النهائي بعد البوابة، وبعدها الحذف حسب الصفة */
function ownerAskFullDelete(uid, role, btn){
  busy(btn, true, 'بنتأكد…');
  ownerContactGuard(uid, role).then(function(g){
    busy(btn, false);
    if(g.blocked){ uiAlert(g.text, 'مش هينفع دلوقتي'); return; }
    var msg = role === 'technician'
      ? 'الحساب وبيانات التواصل والصفحة اللي الزبون بيشوفها بتتشال خلاص. ده مش إيقاف.\n\nطلباته والفلوس اللي عليه بتفضل في السجل، والرقم بيتقفل ١٤ يوم.\n\nمش هينفع ترجّعه بعد كده.'
      : 'الحساب وبيانات التواصل بتتشال خلاص. ده مش إيقاف.\n\nطلباته اللي خلصت وتقييماته ومدفوعاته بتفضل في السجل، والرقم بيتقفل ' + ar(DEL_DAYS.customer || 7) + ' يوم.\n\nمش هينفع ترجّعه بعد كده.';
    uiConfirm('مسح نهائي', msg, 'أيوه امسح', { danger: true }).then(function(ok){
      if(!ok){ return; }
      if(role === 'technician'){ ownerDeleteTech(uid, btn); } else { ownerDeleteCustomer(uid, btn); }
    });
  }).catch(function(e){
    busy(btn, false);
    toast('مقدرناش نتأكد من حالته (' + ((e && e.code) || '') + ')');
  });
}

/* الحذف الكامل للفني: الحساب + بيانات التواصل + الصفحة العامة + قفل الرقم ١٤ يوم.
   الرقم لازم يتقري قبل المسح، لأن مستند techs (فيه phoneKey) بيتمسح في السلسلة. */
function ownerDeleteTech(uid, b){
  busy(b, true, 'بنمسح…');
  Promise.all([
    fb.db.collection('techs').doc(uid).get().catch(function(){ return null; }),
    fb.db.collection('users').doc(uid).collection('private').doc('contact').get().catch(function(){ return null; })
  ]).then(function(pre){
    var tdoc = (pre[0] && pre[0].exists) ? (pre[0].data() || {}) : {};
    var cdoc = (pre[1] && pre[1].exists) ? (pre[1].data() || {}) : {};
    var pkey = tdoc.phoneKey || phoneKeyOf(cdoc.phone || tdoc.phone || '') || '';
    var F = firebase.firestore.FieldValue;
    var lockDays = DEL_DAYS.technician || 14;
    var lockUntil = firebase.firestore.Timestamp.fromMillis(Date.now() + lockDays * 86400000);
    var steps = [
      ['الحساب', function(){ return fb.db.collection('users').doc(uid).delete(); }],
      ['بيانات التواصل', function(){ return fb.db.collection('users').doc(uid).collection('private').doc('contact').delete(); }],
      ['الصفحة العامة', function(){ return fb.db.collection('techs').doc(uid).delete(); }]
    ];
    /* قواعد النشر بتسمح للمالك يحدّث مستند الرقم الموجود، ومبتسمحلوش يعمله من
       الأول (create بيرجع permission-denied). فبنقفل الرقم لو المستند موجود،
       ولو مش موجود مفيش رقم متسجل يتقفل. */
    steps.push(['قفل الرقم', function(){
      /* الرقم ممكن يكون اتشال من الحساب في «امسح بيانات التواصل»، فبنلاقي
         مستند الرقم من صاحبه بدل ما نقفل مستند مش موجود. */
      var find = pkey
        ? Promise.resolve(pkey)
        : fb.db.collection('phones').where('uid','==',uid).limit(5).get()
            .then(function(sn){ return sn.docs.length ? sn.docs[0].id : ''; });
      return find.then(function(key){
        if(!key){ return 'skip'; }
        var ref = fb.db.collection('phones').doc(key);
        return ref.get().then(function(sn){
          if(!sn.exists || (sn.data().uid && sn.data().uid !== uid)){ return 'skip'; }
          return ref.update({ deletedUntil: lockUntil, deletedAt: F.serverTimestamp(), deletedRole: 'technician' });
        });
      });
    }]);
    var done = [];
    var chain = Promise.resolve();
    steps.forEach(function(st){
      chain = chain.then(function(){
        return st[1]().then(function(res){ if(res !== 'skip'){ done.push(st[0]); } }).catch(function(e){
          throw { step: st[0], code: (e && e.code) || '' };
        });
      });
    });
    chain.then(function(){
      /* تأكيد أخير بالقراءة: الصفحة العامة لازم تكون مش موجودة فعلاً */
      return fb.db.collection('techs').doc(uid).get().then(function(sn){
        if(sn.exists){ throw { step: 'الصفحة العامة', code: 'لسه موجودة' }; }
      });
    }).then(function(){
      toast('اتمسح خلاص: ' + done.join(' · '));
      loadOwnerTechs();
      loadOwnerBalances();
    }).catch(function(e){
      busy(b, false);
      toast('المسح ما كملش — وقف عند ' + (e && e.step ? e.step : 'خطوة') +
        (e && e.code ? ' (' + e.code + ')' : '') + '. اللي اتمسح: ' + (done.join(' · ') || 'مفيش'));
      loadOwnerTechs();
    });
  }).catch(function(e){
    busy(b, false);
    toast('المسح ما بدأش (' + ((e && e.code) || '') + ')');
  });
}

/* الحذف الكامل للزبون: نفس ترتيب الفني من غير صفحة عامة.
   الطلبات والتقييمات والمدفوعات بتفضل في السجل — بيتشال الحساب وبيانات التواصل بس. */
function ownerDeleteCustomer(uid, b){
  busy(b, true, 'بنمسح…');
  var F = firebase.firestore.FieldValue;
  var lockDays = DEL_DAYS.customer || 7;
  var lockUntil = firebase.firestore.Timestamp.fromMillis(Date.now() + lockDays * 86400000);
  Promise.all([
    fb.db.collection('users').doc(uid).get().catch(function(){ return null; }),
    fb.db.collection('users').doc(uid).collection('private').doc('contact').get().catch(function(){ return null; })
  ]).then(function(pre){
    var udoc = (pre[0] && pre[0].exists) ? (pre[0].data() || {}) : {};
    var cdoc = (pre[1] && pre[1].exists) ? (pre[1].data() || {}) : {};
    var pkey = udoc.phoneKey || phoneKeyOf(cdoc.phone || '') || '';
    var steps = [
      ['بيانات التواصل', function(){ return fb.db.collection('users').doc(uid).collection('private').doc('contact').delete(); }],
      ['الحساب', function(){ return fb.db.collection('users').doc(uid).delete(); }]
    ];
    steps.push(['قفل الرقم', function(){
      var find = pkey
        ? Promise.resolve(pkey)
        : fb.db.collection('phones').where('uid','==',uid).limit(5).get()
            .then(function(sn){ return sn.docs.length ? sn.docs[0].id : ''; });
      return find.then(function(key){
        if(!key){ return 'skip'; }
        var ref = fb.db.collection('phones').doc(key);
        return ref.get().then(function(sn){
          if(!sn.exists || sn.data().uid !== uid){ return 'skip'; }
          return ref.update({ deletedUntil: lockUntil, deletedAt: F.serverTimestamp(), deletedRole: 'customer' });
        });
      });
    }]);
    var done = [];
    var chain = Promise.resolve();
    steps.forEach(function(st){
      chain = chain.then(function(){
        return st[1]().then(function(res){ if(res !== 'skip'){ done.push(st[0]); } }).catch(function(e){
          throw { step: st[0], code: (e && e.code) || '' };
        });
      });
    });
    chain.then(function(){
      return fb.db.collection('users').doc(uid).get().then(function(sn){
        if(sn.exists){ throw { step: 'الحساب', code: 'لسه موجود' }; }
      });
    }).then(function(){
      toast('اتمسح خلاص: ' + done.join(' · '));
      loadOwnerCusts();
    }).catch(function(e){
      busy(b, false);
      toast('المسح ما كملش — وقف عند ' + (e && e.step ? e.step : 'خطوة') +
        (e && e.code ? ' (' + e.code + ')' : '') + '. اللي اتمسح: ' + (done.join(' · ') || 'مفيش'));
      loadOwnerCusts();
    });
  }).catch(function(e){
    busy(b, false);
    toast('المسح ما بدأش (' + ((e && e.code) || '') + ')');
  });
}

/* كل الفنيين: تفعيل/إيقاف + رصيد + مستندات */
function loadOwnerTechs(){
  var host = $('#ownerTechList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  Promise.all([
    fb.db.collection('users').where('role','==','technician').limit(200).get(),
    fb.db.collection('techs').limit(200).get().catch(function(){ return null; }),
    fb.db.collection('phones').limit(500).get().catch(function(){ return null; })
  ]).then(function(r){
    var users = r[0], techs = r[1], phones = r[2];
    var tmap = {}, pmap = {};
    if(techs){ techs.forEach(function(d){ tmap[d.id] = d.data() || {}; }); }
    if(phones){ phones.forEach(function(d){ pmap[d.id] = d.data() || {}; }); }
    var rows = [];
    users.forEach(function(d){ rows.push({ uid: d.id, u: d.data() || {} }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش فنيين لسه.</p>'; return; }
    var cap = cfgNum('debtCap', 400);
    host.innerHTML = rows.map(function(r){
      var t = tmap[r.uid] || {};
      var key = r.u.phoneKey || t.phoneKey || '';
      var p = key ? (pmap[key] || {}) : {};
      var debt = Number(p.debt || 0);
      var lockUntil = p.lockUntil && p.lockUntil.seconds ? p.lockUntil.seconds * 1000 : 0;
      var st = r.u.status || 'pending';
      var badge = st === 'active' ? '<span class="badge done">مفعّل</span>'
        : (st === 'blocked' ? '<span class="badge err">مقفول</span>' : '<span class="badge open">قيد المراجعة</span>');
      if(lockUntil > Date.now()){ badge += '<span class="badge err">موقوف لحد ' + esc(new Date(lockUntil).toLocaleDateString('ar-EG')) + '</span>'; }
      var phone = key ? (key.length === 10 ? '0' + key : key) : '';
      var trades = (t.trades || []).length ? t.trades.join(' · ') : '';
      /* بيانات التواصل اتمسحت: بنقولها صريحة على الكارت بدل ما سطر الرقم يختفي
         فيبان كأن الرقم ضاع بالغلط. */
      var cleared = r.u.contactCleared === true;
      if(cleared){ badge += '<span class="badge err">من غير بيانات تواصل</span>'; }
      var phoneCell = phone
        ? '<bdi dir="ltr">' + esc(phone) + '</bdi>'
        : (cleared ? 'مفيش بيانات تواصل' : 'مفيش رقم');
      return '<article class="job"><header><b>' + esc(r.u.name || 'فني') + '</b>' + badge + '</header>' +
        '<dl>' +
          '<div><dt>الرقم</dt><dd>' + phoneCell + '</dd></div>' +
          (trades ? '<div><dt>الحرف</dt><dd>' + esc(trades) + '</dd></div>' : '') +
          (t.zone ? '<div><dt>المنطقة</dt><dd>' + esc(t.zone) + '</dd></div>' : '') +
          '<div><dt>عليه</dt><dd>' + money(debt) + (debt >= cap ? ' — عدّى الحد' : '') + '</dd></div>' +
          '<div><dt>المستندات</dt><dd>' + ((t.photo || r.u.photo) ? 'سيلفي ✓' : 'مفيش سيلفي') + ' · ' + (r.u.idPhoto ? 'بطاقة ✓' : 'مفيش بطاقة') + '</dd></div>' +
        '</dl>' +
        '<div class="actions">' +
          (st === 'active'
            ? '<button class="btn btn-ghost btn-sm" type="button" data-otblock="' + esc(r.uid) + '">اقفل الحساب</button>'
            : '<button class="btn btn-green btn-sm" type="button" data-otact="' + esc(r.uid) + '">فعّل الحساب</button>') +
          (key ? '<button class="btn btn-ghost btn-sm" type="button" data-otclear="' + esc(key) + '">صفّر الرصيد</button>' : '') +
          '<button class="btn btn-ghost btn-sm" type="button" data-otwip="' + esc(r.uid) + '">امسح بيانات التواصل</button>' +
          '<button class="btn btn-red btn-sm" type="button" data-otdel="' + esc(r.uid) + '">مسح نهائي</button>' +
        '</div></article>';
    }).join('');

    function setTechStatus(uid, status, msg){
      var ts = firebase.firestore.FieldValue.serverTimestamp();
      return fb.db.collection('users').doc(uid).update({ status: status, updatedAt: ts })
        .then(function(){ return fb.db.collection('techs').doc(uid).set({ status: status, updatedAt: ts }, { merge: true }).catch(function(){}); })
        .then(function(){ toast(msg); loadOwnerTechs(); try{ loadOwnerPending(); }catch(e){} });
    }
    $$('[data-otact]', host).forEach(function(b){
      b.addEventListener('click', function(){
        busy(b, true, '…');
        setTechStatus(b.getAttribute('data-otact'), 'active', 'الحساب اتفعّل').catch(function(e){ busy(b, false); toast('ما كملش (' + ((e && e.code) || '') + ')'); });
      });
    });
    $$('[data-otblock]', host).forEach(function(b){
      b.addEventListener('click', function(){
        busy(b, true, '…');
        setTechStatus(b.getAttribute('data-otblock'), 'blocked', 'الحساب اتقفل').catch(function(e){ busy(b, false); toast('ما كملش (' + ((e && e.code) || '') + ')'); });
      });
    });
    /* المسح النهائي: الحساب + بيانات التواصل + الصفحة العامة اللي الزبون بيشوفها + قفل الرقم.
       الصفحة العامة (techs) كانت بتفضل موجودة بعد المسح، فالفني الممسوح كان بيفضل
       ظاهر في قايمة الزبون — شبح بيستقبل طلبات مش موجود. والرقم كمان كان بيقعد
       مفتوح رغم إن رسالة التأكيد بتقول بيتقفل ١٤ يوم، فبقى بيتقفل بنفس طريقة
       حذف الفني لحسابه بنفسه (deletedUntil على مستند الرقم، DEL_DAYS.technician).
       الخطوات في سلسلة واحدة، ولو أي خطوة رفضت بنقول أي خطوة بالظبط بدل ما نقول «تم» وهي ما تمتش.
       المسح النهائي و«امسح بيانات التواصل» بيمروا الأول على ownerContactGuard
       (شغل مفتوح، نزاع، فلوس في أي اتجاه، ميعاد محجوز). */
    $$('[data-otwip]', host).forEach(function(b){
      b.addEventListener('click', function(){
        ownerClearContact(b.getAttribute('data-otwip'), 'technician', b);
      });
    });
    $$('[data-otdel]', host).forEach(function(b){
      b.addEventListener('click', function(){
        ownerAskFullDelete(b.getAttribute('data-otdel'), 'technician', b);
      });
    });
    $$('[data-otclear]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var key = b.getAttribute('data-otclear');
        uiConfirm('تصفير الرقم', 'هيتشال اللي على الرقم ده ويتفك الإيقاف.', 'أيوه صفّر', { danger: true }).then(function(ok){ if(!ok){ return; }
        busy(b, true, '…');
        var F = firebase.firestore.FieldValue;
        fb.db.collection('phones').doc(key).set({
          debt: 0, warnedAt: F.delete(), warnCount: 0, lockUntil: F.delete(),
          fineFor: F.delete(), finedAt: F.delete(), fineAmount: F.delete(), updatedAt: F.serverTimestamp()
        }, { merge: true }).then(function(){ toast('اتصفّر'); loadOwnerTechs(); loadOwnerBalances(); })
          .catch(function(e){ busy(b, false); toast('ما كملش (' + ((e && e.code) || '') + ')'); });
      });
      });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الفنيين دلوقتي.</p>'; });
}

/* الزباين: بيانات التواصل + نفس الزرارين اللي عند الفنيين */
function ownerCustCard(r){
  var fee = Number(r.u.cancelFeeDue || 0);
  var c = r.contact || {};
  var phone = normPhone(c.phone || '');
  var email = String(c.email || '').trim();
  var wa = String(c.whatsapp || '').trim();
  var cleared = r.u.contactCleared === true;
  var name = String(r.u.name || '').trim();
  var badge = '<span class="badge">' + ar(r.orders || 0) + ' طلب</span>';
  if(cleared){ badge += '<span class="badge err">من غير بيانات تواصل</span>'; }
  return '<article class="job"><header><b>' + esc(name || (cleared ? 'زبون من غير بيانات' : 'زبون')) + '</b>' + badge + '</header>' +
    '<dl>' +
      '<div><dt>الرقم</dt><dd>' + (phone ? '<bdi dir="ltr">' + esc(phone) + '</bdi>' : (cleared ? 'مفيش بيانات تواصل' : 'مفيش رقم')) + '</dd></div>' +
      (email ? '<div><dt>الإيميل</dt><dd><bdi dir="ltr">' + esc(email) + '</bdi></dd></div>' : '') +
      (wa ? '<div><dt>واتساب</dt><dd><bdi dir="ltr">' + esc(wa) + '</bdi></dd></div>' : '') +
      (fee > 0 ? '<div><dt>غرامة إلغاء</dt><dd>' + money(fee) + '</dd></div>' : '') +
      '<div><dt>الحالة</dt><dd>' + esc(r.u.status || '—') + '</dd></div>' +
    '</dl>' +
    '<div class="actions">' +
      '<button class="btn btn-ghost btn-sm" type="button" data-ocwip="' + esc(r.uid) + '">امسح بيانات التواصل</button>' +
      '<button class="btn btn-red btn-sm" type="button" data-ocdel="' + esc(r.uid) + '">مسح نهائي</button>' +
    '</div></article>';
}

function loadOwnerCusts(){
  var host = $('#ownerCustList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  Promise.all([
    fb.db.collection('users').where('role','==','customer').limit(300).get(),
    fb.db.collection('jobs').limit(500).get().catch(function(){ return null; })
  ]).then(function(r){
    var users = r[0], jobs = r[1];
    var byCust = {};
    if(jobs){ jobs.forEach(function(d){ var x = d.data() || {}; if(x.customerUid){ byCust[x.customerUid] = (byCust[x.customerUid] || 0) + 1; } }); }
    var rows = [];
    users.forEach(function(d){ rows.push({ uid: d.id, u: d.data() || {}, orders: byCust[d.id] || 0 }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش زباين لسه.</p>'; return null; }
    rows.sort(function(a, b){ return (b.orders || 0) - (a.orders || 0); });
    /* بيانات التواصل في مستند خاص لكل واحد — بنقراها عشان المالك يشوف اللي هيتشال */
    return Promise.all(rows.map(function(r){
      return fb.db.collection('users').doc(r.uid).collection('private').doc('contact').get()
        .then(function(c){ if(c.exists){ r.contact = c.data() || {}; } })
        .catch(function(){});
    })).then(function(){ return rows; });
  }).then(function(rows){
    if(!rows){ return; }
    host.innerHTML = rows.map(ownerCustCard).join('');
    $$('[data-ocwip]', host).forEach(function(b){
      b.addEventListener('click', function(){ ownerClearContact(b.getAttribute('data-ocwip'), 'customer', b); });
    });
    $$('[data-ocdel]', host).forEach(function(b){
      b.addEventListener('click', function(){ ownerAskFullDelete(b.getAttribute('data-ocdel'), 'customer', b); });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الزباين دلوقتي.</p>'; });
}

/* كل الطلبات */
/* إلغاء طلب من لوحة المالك — الزرار ده كان ناقص: اللوحة كانت بتعرض الطلبات
   من غير أي تصرف، فأي طلب غلط أو تجريبي كان بيقعد في السجل للأبد.
   الإلغاء بيغيّر الحالة لـ«ملغي»، بيفك ميعاد الفني (slotLocks)، وبيعيد حساب
   عدّاد شغله المفتوح عشان بوابة «٥ شغل مفتوح» في القواعد تفضل صح.
   لو في فلوس متسجلة على الطلب، الإلغاء بيطلب سبب مكتوب يفضل في السجل. */
var JOB_MONEY_STATES = ['inspected','quoted','final','agreed','parts','working','in_progress','approved'];
function ownerCancelJob(id, d, btn){
  d = d || {};
  var st = String(d.status || '');
  if(['done','cancelled','disputed'].indexOf(st) >= 0){ return; }
  var hasMoney = JOB_MONEY_STATES.indexOf(st) >= 0 || Number(d.price || 0) > 0 || Number(d.finalAmount || 0) > 0;
  var hint = hasMoney
    ? 'في فلوس متسجلة على الطلب ده، فمحتاج سبب مكتوب يفضل في السجل.\n\nالطلب هيتلغي، وميعاد الفني هيتفك، والزبون هيشوف الطلب ملغي.'
    : 'الطلب هيتلغي، وميعاد الفني هيتفك، والزبون هيشوف الطلب ملغي. مفيش فلوس متسجلة عليه، فمفيش غرامة.';
  var ask = hasMoney
    ? uiReason('إلغاء الطلب', hint, 'سبب الإلغاء', 'أيوه الغيه')
    : uiConfirm('إلغاء الطلب', hint, 'أيوه الغيه', { danger: true }).then(function(v){ return v ? '' : null; });
  ask.then(function(reason){
    if(reason === null){ return; }
    btn.disabled = true;
    btn.textContent = 'بنلغي…';
    var F = firebase.firestore.FieldValue;
    return fb.db.collection('jobs').doc(id).update({
      status: 'cancelled',
      cancelReason: reason || 'إلغاء من الإدارة',
      cancelBy: 'owner',
      cancelledAt: F.serverTimestamp(),
      updatedAt: F.serverTimestamp()
    }).then(function(){
      if(d.technicianUid && d.slotId){
        return fb.db.collection('slotLocks').doc(d.technicianUid + '_' + d.slotId).delete().catch(function(){});
      }
    }).then(function(){
      if(!d.technicianUid){ return; }
      var OPEN = ['pending','accepted','inspected','final','agreed','parts','working','quoted','approved','in_progress'];
      return fb.db.collection('jobs').where('technicianUid', '==', d.technicianUid).limit(200).get().then(function(sn){
        var n = 0;
        sn.forEach(function(x){ if(OPEN.indexOf(String((x.data() || {}).status)) >= 0){ n++; } });
        return fb.db.collection('techs').doc(d.technicianUid).set({ openJobs: n, updatedAt: F.serverTimestamp() }, { merge: true });
      }).catch(function(){});
    }).then(function(){
      toast('الطلب اتلغى');
      loadOwnerAllJobs();
    });
  }).catch(function(e){
    btn.disabled = false;
    btn.textContent = 'إلغاء الطلب';
    toast('الإلغاء ما كملش (' + ((e && e.code) || '') + ')');
  });
}

function loadOwnerAllJobs(){
  var host = $('#ownerAllJobs');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').orderBy('createdAt','desc').limit(100).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() || {} }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش طلبات لسه.</p>'; return; }
    host.innerHTML = rows.map(function(r){
      var x = r.d;
      var st = STATUS_LABEL[x.status] || TECH_STATUS_LABEL[x.status] || x.status || '—';
      var at = x.createdAt && x.createdAt.seconds ? new Date(x.createdAt.seconds * 1000) : null;
      var canCancel = ['done','cancelled','disputed'].indexOf(String(x.status || '')) < 0;
      return '<article class="job"><header><b>' + esc(x.service || 'صيانة') + '</b><span class="badge ' + esc(x.status || '') + '">' + esc(st) + '</span></header>' +
        '<dl>' +
          '<div><dt>الطلب</dt><dd>' + esc(r.id.slice(-6).toUpperCase()) + (at ? ' · ' + ar(at.getDate()) + '/' + ar(at.getMonth() + 1) : '') + '</dd></div>' +
          '<div><dt>الفني</dt><dd>' + esc(x.technicianName || '—') + '</dd></div>' +
          '<div><dt>السعر</dt><dd>' + (Number(x.finalAmount || x.price || 0) ? money(Number(x.finalAmount || x.price || 0)) : '—') + '</dd></div>' +
        '</dl>' +
        (canCancel ? '<div class="actions"><button class="btn btn-red btn-sm" type="button" data-ocancel="' + esc(r.id) + '">إلغاء الطلب</button></div>' : '') +
        '</article>';
    }).join('');
    $$('[data-ocancel]', host).forEach(function(b){
      b.addEventListener('click', function(){
        var id = b.getAttribute('data-ocancel');
        var row = rows.filter(function(r){ return r.id === id; })[0];
        ownerCancelJob(id, (row && row.d) || {}, b);
      });
    });
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الطلبات دلوقتي.</p>'; });
}

/* الدفعات اللي اتأكدت */
function loadOwnerPaidHistory(){
  var host = $('#ownerPaidList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('cashClaims').where('status','==','confirmed').limit(100).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() || {} }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش دفعات اتأكدت لسه.</p>'; return; }
    rows.sort(function(a, b){
      var ta = a.d.confirmedAt && a.d.confirmedAt.seconds ? a.d.confirmedAt.seconds : 0;
      var tb = b.d.confirmedAt && b.d.confirmedAt.seconds ? b.d.confirmedAt.seconds : 0;
      return tb - ta;
    });
    host.innerHTML = rows.slice(0, 40).map(function(r){
      var key = r.d.phoneKey || '';
      var phone = key ? (key.length === 10 ? '0' + key : key) : '';
      var at = r.d.confirmedAt && r.d.confirmedAt.seconds ? new Date(r.d.confirmedAt.seconds * 1000) : null;
      return '<article class="job"><header><bdi dir="ltr">' + esc(phone) + '</bdi>' +
        '<span class="badge done">' + money(r.d.amount || 0) + '</span></header>' +
        '<dl><div><dt>اتأكدت</dt><dd>' + (at ? (ar(at.getDate()) + '/' + ar(at.getMonth() + 1) + '/' + ar(at.getFullYear())) : '—') + '</dd></div></dl></article>';
    }).join('');
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الدفعات دلوقتي.</p>'; });
}

/* المحادثات */
function loadOwnerChats(){
  var host = $('#ownerChatList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('messages').orderBy('at','desc').limit(60).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push(d.data() || {}); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش رسايل لسه.</p>'; return; }
    host.innerHTML = rows.map(function(x){
      var at = x.at && x.at.seconds ? new Date(x.at.seconds * 1000) : null;
      return '<article class="job"><header><b>' + (x.fromRole === 'technician' ? 'فني' : 'زبون') + '</b>' +
        '<span class="meta">' + (at ? (ar(at.getDate()) + '/' + ar(at.getMonth() + 1) + ' ' + ar(at.getHours()) + ':' + (at.getMinutes() < 10 ? '0' : '') + ar(at.getMinutes())) : '') + '</span></header>' +
        '<p class="msg-text">' + esc(x.text || '') + '</p>' +
        '<p class="note" style="font-size:.75rem;opacity:.7">طلب ' + esc(String(x.jobId || '').slice(-6).toUpperCase()) + '</p></article>';
    }).join('');
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب المحادثات دلوقتي.</p>'; });
}

/* الشكاوى */
function loadOwnerComplaints(){
  var host = $('#ownerComplaintsList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('complaints').limit(100).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() || {} }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش شكاوى.</p>'; return; }
    rows.sort(function(a, b){
      var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
      var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
      return tb - ta;
    });
    host.innerHTML = rows.slice(0, 50).map(function(r){
      var x = r.d;
      var at = x.createdAt && x.createdAt.seconds ? new Date(x.createdAt.seconds * 1000) : null;
      var shots = Array.isArray(x.photos) ? x.photos.slice(0, 3) : [];
      return '<article class="job"><header><b>' + esc(x.name || 'زبون') + '</b>' +
        '<span class="badge open">' + esc(x.status || 'new') + '</span></header>' +
        '<p class="msg-text">' + esc(x.what || '') + '</p>' +
        (x.order ? '<p class="note" style="font-size:.8rem">طلب ' + esc(String(x.order).slice(0, 16)) + '</p>' : '') +
        (x.phone ? '<p class="note" style="font-size:.8rem"><bdi dir="ltr">' + esc(x.phone) + '</bdi></p>' : '') +
        (at ? '<p class="note" style="font-size:.75rem;opacity:.7">' + ar(at.getDate()) + '/' + ar(at.getMonth() + 1) + '</p>' : '') +
        (shots.length ? '<div class="photos">' + shots.map(function(u){ return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt=""></a>'; }).join('') + '</div>' : '') +
        '</article>';
    }).join('');
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب الشكاوى دلوقتي.</p>'; });
}

/* قايمة الانتظار: زباين سابوا رقمهم لما التخصص كان مش متاح.
   مستند واحد لكل (رقم + تخصص)، فالتسجيل تاني بيحدّث نفس السطر. */
function loadOwnerWaitlist(){
  var host = $('#ownerWaitList');
  if(!host) return;
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('waitlist').limit(300).get().then(function(snap){
    var rows = [];
    snap.forEach(function(d){ rows.push({ id: d.id, d: d.data() || {} }); });
    if(!rows.length){ host.innerHTML = '<p class="empty">مفيش حد سجّل في قايمة الانتظار لسه.</p>'; return; }
    rows.sort(function(a, b){
      var ta = a.d.at && a.d.at.seconds ? a.d.at.seconds : 0;
      var tb = b.d.at && b.d.at.seconds ? b.d.at.seconds : 0;
      return tb - ta;
    });
    var groups = {}, order = [];
    rows.forEach(function(r){
      var k = r.d.tradeLabel || r.d.trade || 'تاني';
      if(!groups[k]){ groups[k] = []; order.push(k); }
      groups[k].push(r);
    });
    host.innerHTML = order.map(function(k){
      var list = groups[k];
      return '<h3 style="margin:20px 0 8px">' + esc(k) + ' <span class="note" style="font-size:.8rem">(' + ar(list.length) + ')</span></h3>' +
        list.map(function(r){
          var x = r.d;
          var at = x.at && x.at.seconds ? new Date(x.at.seconds * 1000) : null;
          var ph = String(x.phone || '');
          var wa = 'https://wa.me/2' + ph.replace(/^0/, '');
          return '<article class="job"><header><b>' + esc(x.name || 'بدون اسم') + '</b>' +
            '<span class="badge open">' + esc(x.area || '') + '</span></header>' +
            '<p style="margin:6px 0 0;font-size:.9rem;font-weight:700"><bdi dir="ltr">' + esc(ph) + '</bdi></p>' +
            (at ? '<p style="margin:2px 0 0;font-size:.75rem;color:var(--muted)">سجّل في ' + ar(at.getDate()) + '/' + ar(at.getMonth() + 1) + '/' + ar(at.getFullYear()) + '</p>' : '') +
            '<div style="display:flex;gap:8px;margin-top:8px">' +
              '<a class="btn btn-gold btn-sm" href="tel:' + esc(ph) + '">اتصل</a>' +
              '<a class="btn btn-ghost btn-sm" href="' + esc(wa) + '" target="_blank" rel="noopener">واتساب</a>' +
            '</div></article>';
        }).join('');
    }).join('');
  }).catch(function(){ host.innerHTML = '<p class="empty">مش قادرين نجيب قايمة الانتظار دلوقتي.</p>'; });
}

/* ======================= تنبيهات المتصفح (Web Push عبر Worker مجاني) =======================
   الفني بيشغّل التنبيهات مرة واحدة، والاشتراك بيتخزن في الـWorker (KV) تحت uid بتاعه.
   مفيش Cloud Functions على الخطة المجانية، فالإرسال بيتم من التطبيق نفسه:
   الزبون بيبعت للفني اللي اختاره، والفني بيبعت للزبون لما يقبل. */
var PUSH_WORKER = 'https://sanay3y-push.ahmedmohamedkhalaf2010.workers.dev';

function pushReady(){
  return ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
}
function b64ToU8(base64){
  var pad = new Array(((4 - base64.length % 4) % 4) + 1).join('=');
  var s2 = (base64 + pad).replace(/-/g, '+').replace(/_/g, '/');
  var raw = atob(s2);
  var out = new Uint8Array(raw.length);
  for(var i = 0; i < raw.length; i++){ out[i] = raw.charCodeAt(i); }
  return out;
}
/* الاشتراك: بنجيب مفتاح الـWorker، بنسجّل الـservice worker، وبنبعت الاشتراك للسيرفر */
function pushSubscribeNow(){
  if(!pushReady()) return Promise.resolve({ ok:false, reason:'unsupported' });
  if(!S.user) return Promise.resolve({ ok:false, reason:'signed_out' });
  var reg;
  return navigator.serviceWorker.register('./sw.js')
    .then(function(){ return navigator.serviceWorker.ready; })
    .then(function(r){ reg = r; return fetch(PUSH_WORKER + '/key'); })
    .then(function(r){ return r.json(); })
    .then(function(k){
      if(!k || !k.key) throw new Error('no key');
      return reg.pushManager.getSubscription().then(function(old){
        var want = b64ToU8(k.key);
        if(!old){ return reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey: want }); }
        /* الاشتراك القديم ممكن يكون متسجل بمفتاح تاني (لو مفاتيح الـWorker اتجددت).
           في الحالة دي لازم نلغي القديم ونسجل جديد، وإلا التنبيهات تفضل ميتة في السكوت. */
        var same = false;
        try{
          var cur = old.options && old.options.applicationServerKey;
          if(cur){
            var a = new Uint8Array(cur);
            same = (a.length === want.length);
            for(var i = 0; same && i < a.length; i++){ if(a[i] !== want[i]){ same = false; } }
          }
        }catch(e){ same = false; }
        if(same){ return old; }
        return old.unsubscribe().then(function(){
          return reg.pushManager.subscribe({ userVisibleOnly:true, applicationServerKey: want });
        });
      });
    })
    .then(function(sub){
      return fetch(PUSH_WORKER + '/sub', {
        method:'POST', headers:{ 'content-type':'application/json' },
        body: JSON.stringify({ uid: S.user.uid, subscription: sub })
      });
    })
    .then(function(r){ return r.json(); })
    .then(function(){ return { ok:true }; })
    .catch(function(e){ return { ok:false, reason:String((e && e.message) || e) }; });
}
/* إرسال تنبيه لواحد بالـuid — بيرجع true لو الـWorker قبل الإرسال */
function pushNotify(uid, title, body, url){
  if(!uid) return Promise.resolve(false);
  return fetch(PUSH_WORKER + '/notify', {
    method:'POST', headers:{ 'content-type':'application/json' },
    body: JSON.stringify({ uid:uid, title:title, body:body, url:url || './app.html' })
  }).then(function(r){ return r.json(); })
    .then(function(j){ return !!(j && j.ok); })
    .catch(function(){ return false; });
}
/* تنبيه الزبون: بنقرا الطلب عشان نعرف uid بتاعه، وبعدها بنبعتله هو بس */
function pushJobCustomer(id, title, body){
  if(!fb.db || !id) return;
  fb.db.collection('jobs').doc(id).get().then(function(sn){
    var d = (sn && sn.exists) ? sn.data() : null;
    if(d && d.customerUid){ pushNotify(d.customerUid, title, body, './index.html'); }
  }).catch(function(){});
}
/* الآيفون: التنبيهات بتشتغل من الأيقونة على الشاشة الرئيسية بس، مش من تاب سفاري */
function pushIsIosTab(){
  var ua = navigator.userAgent || '';
  var ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var standalone = false;
  try{ standalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true; }catch(e){}
  return ios && !standalone;
}
/* زرار «جرّبها»: بيبعت تنبيه حقيقي لنفس الحساب، فاللي قدام الشاشة يعرف بدره إنها شغالة */
function pushTestBtn(box){
  var b = document.getElementById('pushTry');
  if(!b){ return; }
  b.addEventListener('click', function(){
    b.disabled = true;
    b.textContent = 'بنبعت…';
    pushNotify(S.user.uid, 'صنايعي — تنبيه تجريبي', 'لو شفت الرسالة دي يبقى التنبيهات شغالة على موبايلك.', './app.html').then(function(ok){
      if(ok){
        try{ localStorage.setItem('sanay3yPushOk', '1'); }catch(e){}
        box.className = 'note ok';
        box.innerHTML = '<b>اتبعت ✓</b><br>استنى ثانية — المفروض التنبيه يظهر على الموبايل دلوقتي. لو مظهرش، شوف إشعارات الموقع في إعدادات المتصفح.';
      } else {
        b.disabled = false;
        b.textContent = 'جرّب تاني';
        box.className = 'note warn';
        box.innerHTML = '<b>مفيش اشتراك مسجل للموبايل ده</b><br>دوس «شغّلها» تاني عشان نسجل الموبايل من جديد.';
      }
    });
  });
}
/* تطبيق الأندرويد غلاف WebView، والـWebView مش بيدعم إشعارات الويب خالص —
   فبنقولها للفني صريحة بدل ما التنبيه يغيب من غير سبب معروف. */
function pushIsWebView(){
  var ua = navigator.userAgent || '';
  if(/; wv\)/.test(ua)){ return true; }
  return /Android/i.test(ua) && /Version\/[0-9.]+/.test(ua) && /Chrome\//.test(ua);
}
/* التطبيق الأندرويد الجديد بيحمل علامة Sanay3yApp في الـuser agent، وبيسجّل توكن FCM
   من خلال جسر جوه التطبيق (Sanay3yNative). لو الجسر موجود يبقى إحنا جوه التطبيق الجديد
   اللي بيعرف يستقبل إشعارات — مش غلاف WebView قديم. */
function nativePush(){
  try{ return window.Sanay3yNative || null; }catch(e){ return null; }
}
var __nativeUid = null;
function nativePushSync(force){
  var N = nativePush();
  if(!N || !N.registerPush || !S.user || !S.user.uid){ return false; }
  if(!force && S.user.uid === __nativeUid){ return true; }
  __nativeUid = S.user.uid;
  try{ N.registerPush(S.user.uid); }catch(e){}
  return true;
}
try{ setInterval(function(){ try{ nativePushSync(false); }catch(e){} }, 4000); }catch(e){}
/* كارت «شغّل التنبيهات» — بيظهر مرة واحدة، ولو الإذن متدي خلاص بيجدد الاشتراك في السكوت */
function pushUi(){
  try{
    if(pushIsWebView()){
      if(nativePush()){
        /* التطبيق الجديد: الإشعارات شغالة جواه، فبنسجل التوكن ونوري تأكيد وزرار تجربة */
        nativePushSync(true);
        if(document.getElementById('pushNativeCard')){ return; }
        var nc = document.createElement('div');
        nc.id = 'pushNativeCard';
        nc.className = 'note';
        nc.style.margin = '10px';
        nc.innerHTML = '<b>بنسجّل الموبايل…</b><br>ثانية واحدة.';
        var hostN = document.querySelector('main') || document.body;
        hostN.insertBefore(nc, hostN.firstChild);
        /* بنسأل التطبيق نفسه إذا كان سجّل فعلاً — ما ينفعش نقول «شغالة» قبل ما نتأكد */
        var tries = 0;
        var tick = function(){
          var st = '';
          try{ st = nativePush().pushState ? String(nativePush().pushState()) : ''; }catch(e){ st = ''; }
          if(st === 'ok'){
            nc.className = 'note ok';
            nc.innerHTML = '<b>التنبيهات شغالة</b><br>هيوصلك تنبيه على الموبايل لما يجيلك طلب، حتى لو التطبيق مقفول.' +
              '<br><button class="btn btn-gold btn-sm" type="button" id="pushTry" style="margin-top:8px">ابعت تنبيه تجريبي</button>';
            pushTestBtn(nc);
            return;
          }
          if(st.indexOf('error') === 0){
            nc.className = 'note warn';
            nc.innerHTML = '<b>مقدرناش نسجّل التنبيهات على الموبايل</b><br>جرّب تقفل التطبيق وتفتحه تاني. لو فضلت كده، ابعت لنا الرسالة دي:' +
              '<br><span style="opacity:.7;font-size:.78rem">' + esc(st.slice(0, 120)) + '</span>';
            return;
          }
          tries++;
          if(tries > 15){
            nc.className = 'note warn';
            nc.innerHTML = '<b>التسجيل واقف</b><br>قفل التطبيق وافتحه تاني عشان نحاول نسجل التنبيهات من جديد.';
            return;
          }
          setTimeout(tick, 2000);
        };
        setTimeout(tick, 1500);
        return;
      }
      if(document.getElementById('pushWvCard')){ return; }
      var wv = document.createElement('div');
      wv.id = 'pushWvCard';
      wv.className = 'note warn';
      wv.style.margin = '10px';
      wv.innerHTML = '<b>الإشعارات مش شغالة جوه التطبيق</b><br>تطبيق الأندرويد الحالي مش بيدعم الإشعارات.' +
        ' عشان الطلب يوصلك على طول، افتح صنايعي من <b>كروم</b> وضيفه للشاشة الرئيسية من قايمة كروم ← «إضافة إلى الشاشة الرئيسية».';
      var hostWv = document.querySelector('main') || document.body;
      hostWv.insertBefore(wv, hostWv.firstChild);
      return;
    }
    if(!pushReady() || !S.user){ return; }
    /* آيفون من غير ما يتضاف للشاشة الرئيسية: الإذن مش هيتفتح أصلاً، فبنقول الخطوات بدل زرار بيفشل */
    if(pushIsIosTab()){
      if(document.getElementById('pushIosCard')){ return; }
      var iosCard = document.createElement('div');
      iosCard.id = 'pushIosCard';
      iosCard.className = 'note warn';
      iosCard.style.margin = '10px';
      iosCard.innerHTML = '<b>التنبيهات على الآيفون</b><br>بتشتغل بعد ما تضيف «صنايعي» للشاشة الرئيسية:' +
        ' دوس زرار المشاركة تحت في سفاري ← «إضافة إلى الشاشة الرئيسية» ← افتح صنايعي من الأيقونة ← شغّل التنبيهات من هنا.';
      var hostIos = document.querySelector('main') || document.body;
      hostIos.insertBefore(iosCard, hostIos.firstChild);
      return;
    }
    if(Notification.permission === 'granted'){
      /* متدي: بنجدد الاشتراك في السكوت، وبنسيب له زرار تجربة مرة واحدة بس */
      pushSubscribeNow().then(function(res){
        if(!res || !res.ok || document.getElementById('pushCard')){ return; }
        var done = false;
        try{ done = localStorage.getItem('sanay3yPushOk') === '1'; }catch(e){}
        if(done){ return; }
        var okBox = document.createElement('div');
        okBox.id = 'pushCard';
        okBox.className = 'note ok';
        okBox.style.margin = '10px';
        okBox.innerHTML = '<b>التنبيهات شغالة</b><br>هنبعتلك هنا لما يجيلك طلب. جرّبها مرة:' +
          '<br><button class="btn btn-gold btn-sm" type="button" id="pushTry" style="margin-top:8px">ابعت تنبيه تجريبي</button>';
        var hostOk = document.querySelector('main') || document.body;
        hostOk.insertBefore(okBox, hostOk.firstChild);
        pushTestBtn(okBox);
      });
      return;
    }
    /* الإذن مرفوض من قبل: من غير السطر ده الفني مبيتعرفش ليه مفيش تنبيهات خالص */
    if(Notification.permission === 'denied'){
      if(document.getElementById('pushBlockedCard')){ return; }
      var blocked = document.createElement('div');
      blocked.id = 'pushBlockedCard';
      blocked.className = 'note warn';
      blocked.style.margin = '10px';
      blocked.innerHTML = '<b>التنبيهات مقفولة</b><br>عشان يوصلك الطلب أول ما يجيلك، افتحها للموقع من إعدادات المتصفح:' +
        ' دوس على علامة القفل اللي جنب عنوان الموقع ← الإشعارات ← السماح، وبعدها ارجع هنا.' +
        '<br><span style="opacity:.75;font-size:.8rem">على الآيفون: الإعدادات ← الإشعارات ← صنايعي.</span>';
      var hostB = document.querySelector('main') || document.body;
      hostB.insertBefore(blocked, hostB.firstChild);
      return;
    }
    if(document.getElementById('pushCard')){ return; }
    var box = document.createElement('div');
    box.id = 'pushCard';
    box.className = 'note warn';
    box.style.margin = '10px';
    box.innerHTML = '<b>شغّل التنبيهات</b><br>عشان يوصلك الطلب على طول حتى لو التطبيق مقفول.<br>' +
      '<button class="btn btn-gold btn-sm" type="button" id="pushOn" style="margin-top:8px">شغّلها</button>';
    var host = document.querySelector('main') || document.body;
    host.insertBefore(box, host.firstChild);
    var b = document.getElementById('pushOn');
    if(!b){ return; }
    b.addEventListener('click', function(){
      b.disabled = true;
      Notification.requestPermission().then(function(p){
        if(p !== 'granted'){
          box.innerHTML = '<b>التنبيهات مقفولة</b><br>افتحها من إعدادات المتصفح للموقع ده، وبعدها ارجع هنا.';
          return;
        }
        return pushSubscribeNow().then(function(res){
          if(res.ok){
            box.className = 'note ok';
            box.innerHTML = '<b>التنبيهات شغالة</b><br>هنبعتلك هنا لما يجيلك طلب. جرّبها:' +
              '<br><button class="btn btn-gold btn-sm" type="button" id="pushTry" style="margin-top:8px">ابعت تنبيه تجريبي</button>';
            pushTestBtn(box);
          } else {
            box.innerHTML = '<b>مقدرناش نشغّل التنبيهات</b><br>على الآيفون لازم تضيف التطبيق للشاشة الرئيسية الأول.' +
              '<br><span style="opacity:.7;font-size:.8rem">(' + esc(res.reason || '') + ')</span>';
          }
        });
      }).catch(function(){
        box.innerHTML = '<b>المتصفح رفض طلب التنبيهات</b><br>جرّب تفتح التطبيق من الشاشة الرئيسية.';
      });
    });
  }catch(e){}
}

if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

})();
