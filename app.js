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

/* التخصصات — دي اللي الفني بيختار منها */
var TRADES = [
  { id: 'ac',     label: 'تكييف' },
  { id: 'washer', label: 'غسالات' },
  { id: 'fridge', label: 'ثلاجات' },
  { id: 'heater', label: 'سخانات' }
];
var TRADE_LABEL = { ac:'تكييف', washer:'غسالات', fridge:'ثلاجات', heater:'سخانات', general:'حاجة تانية' };
/* الخدمة اللي الزبون بيختارها في الحجز ← التخصص اللي بيتوزّع عليه */
var SERVICE_TRADE = {
  'تكييف': 'ac',
  'غسالة أوتوماتيك': 'washer',
  'ثلاجة': 'fridge',
  'سخان': 'heater',
  'جهاز تاني': 'general'
};
var STATUS_LABEL = { open:'مفتوح', accepted:'مقبول من فني', done:'خلص', cancelled:'ملغي' };

/* ======================= ٢) أدوات صغيرة ======================= */
function $(s, r){ return (r || document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
function esc(v){
  return String(v == null ? '' : v).replace(/[&<>"']/g, function(c){
    return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c];
  });
}
var AR_DIGITS = ['٠','١','٢','٣','٤','٥','٦','٧','٨','٩'];
function ar(v){ return String(v).replace(/[0-9]/g, function(d){ return AR_DIGITS[+d]; }); }
function clean(v){ return String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); }
function normDigits(v){ return String(v || '').replace(/[٠-٩]/g, function(d){ return String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)); }).replace(/[^\d+]/g, ''); }
function normPhone(v){
  var d = normDigits(v).replace(/^\+?20/, '0');
  if(d.length === 10 && d.charAt(0) === '1'){ d = '0' + d; }
  return d;
}
function km(v){ return (Math.round(v * 10) / 10).toString().replace('.', '٫'); }
function toast(msg){
  var t = $('#toast');
  if(!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(function(){ t.classList.remove('show'); }, 3200);
}
function show(el, on){ if(el){ el.hidden = !on; } }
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
function distanceKm(a, b){
  var R = 6371, dLat = (b.lat - a.lat) * Math.PI / 180, dLng = (b.lng - a.lng) * Math.PI / 180;
  var la1 = a.lat * Math.PI / 180, la2 = b.lat * Math.PI / 180;
  var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(la1) * Math.cos(la2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}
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
  contact: null,     /* users/{uid}/private/contact */
  tab: { technician:'feed', customer:'jobs' },
  maps: {},
  dismissed: []      /* الطلبات اللي الفني تجاهلها (محلية على الجهاز) */
};
var DISMISS_KEY = 'sanay3y_dismissed';
try{ S.dismissed = JSON.parse(localStorage.getItem(DISMISS_KEY) || '[]') || []; }catch(e){ S.dismissed = []; }
function dismissJob(id){
  if(S.dismissed.indexOf(id) < 0){ S.dismissed.push(id); }
  try{ localStorage.setItem(DISMISS_KEY, JSON.stringify(S.dismissed.slice(-300))); }catch(e){}
}

/* ======================= ٥) الدخول ======================= */
function authModeIsSignup(){ return $('#btnEmailAuth') && $('#btnEmailAuth').getAttribute('data-mode') === 'signup'; }

function setAuthMode(signup){
  var b = $('#btnEmailAuth');
  b.setAttribute('data-mode', signup ? 'signup' : 'signin');
  b.textContent = signup ? 'اعمل الحساب' : 'دخول';
  $('#authTitle').textContent = signup ? 'اعمل حساب جديد' : 'ادخل على حسابك';
  $('#authSwitchHint').textContent = signup ? 'عندك حساب بالفعل؟' : 'معندكش حساب؟';
  $('#authToggle').textContent = signup ? 'ادخل بحسابك' : 'اعمل حساب جديد';
  $('#authPass').setAttribute('autocomplete', signup ? 'new-password' : 'current-password');
  errBox($('#authErr'), '');
}

function authMessage(code, signup){
  var map = {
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
    'auth/popup-blocked': 'المتصفح قفل نافذة جوجل. جرّب تاني أو اسمح بالنوافذ.',
    'auth/popup-closed-by-user': 'قفلت نافذة جوجل قبل ما تخلص.',
    'auth/operation-not-allowed': 'الدخول ده مش متفعّل دلوقتي. كلّمنا على ' + CONFIG.PHONE_LOCAL + '.',
    'auth/unauthorized-domain': 'الدومين مش متسجل في فايربيز. كلّمنا على ' + CONFIG.PHONE_LOCAL + '.'
  };
  return map[code] || ('الدخول ما كملش' + (code ? ' (' + code + ')' : '') + '. جرّب تاني.');
}

function signInGoogle(){
  var btn = $('#btnGoogle');
  busy(btn, true, 'بنفتح جوجل…');
  errBox($('#authErr'), '');
  ensureFirebase().then(function(){
    var provider = new firebase.auth.GoogleAuthProvider();
    provider.setCustomParameters({ prompt:'select_account' });
    return fb.auth.signInWithPopup(provider).catch(function(e){
      var code = (e && e.code) || '';
      if(code === 'auth/popup-blocked' || code === 'auth/operation-not-supported-in-this-environment' || code === 'auth/cancelled-popup-request'){
        return fb.auth.signInWithRedirect(provider);
      }
      throw e;
    });
  }).then(function(){
    busy(btn, false);
  }).catch(function(e){
    busy(btn, false);
    errBox($('#authErr'), authMessage((e && e.code) || '', false));
  });
}

function submitEmailAuth(e){
  if(e) e.preventDefault();
  var email = clean($('#authEmail').value);
  var pass = $('#authPass').value;
  var btn = $('#btnEmailAuth');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ errBox($('#authErr'), 'اكتب إيميل صح.'); $('#authEmail').focus(); return; }
  if(!pass || pass.length < 6){ errBox($('#authErr'), 'كلمة السر ٦ حروف على الأقل.'); $('#authPass').focus(); return; }
  var signup = authModeIsSignup();
  busy(btn, true, signup ? 'بنعمل الحساب…' : 'بندخل…');
  errBox($('#authErr'), '');
  ensureFirebase().then(function(){
    return signup ? fb.auth.createUserWithEmailAndPassword(email, pass) : fb.auth.signInWithEmailAndPassword(email, pass);
  }).then(function(){
    busy(btn, false);
  }).catch(function(e){
    busy(btn, false);
    errBox($('#authErr'), authMessage((e && e.code) || '', signup));
  });
}

function forgotPassword(){
  var email = clean($('#authEmail').value);
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)){ errBox($('#authErr'), 'اكتب إيميلك الأول عشان نبعت اللينك.'); $('#authEmail').focus(); return; }
  ensureFirebase().then(function(){ return fb.auth.sendPasswordResetEmail(email); })
    .then(function(){ errBox($('#authErr'), ''); toast('بعتنا لينك تغيير كلمة السر على ' + email); })
    .catch(function(e){ errBox($('#authErr'), authMessage((e && e.code) || '', false)); });
}

function signOut(){
  if(!fb.auth) return;
  fb.auth.signOut().then(function(){ location.reload(); });
}

/* ======================= ٦) البروفايل ======================= */
function loadProfile(uid){
  return fb.db.collection('users').doc(uid).get().then(function(snap){
    S.profile = snap.exists ? snap.data() : null;
    return fb.db.collection('users').doc(uid).collection('private').doc('contact').get();
  }).then(function(c){
    S.contact = c.exists ? c.data() : null;
    return S;
  });
}

/* حفظ بيانات الصنايعي */
function saveTech(){
  var name = clean($('#tName').value);
  var phone = normPhone($('#tPhone').value);
  var trades = $$('#tradeChips input:checked').map(function(i){ return i.value; });
  var radius = +($('#tRadius').value || CONFIG.DEFAULT_RADIUS);
  var area = clean($('#tArea').value);
  var pin = S.maps.techPin;
  var box = $('#tErr'), ok = $('#tOk');
  errBox(box, ''); show(ok, false);

  if(name.length < 2){ errBox(box, 'اكتب اسمك.'); $('#tName').focus(); return; }
  if(phone.length < 10){ errBox(box, 'اكتب رقم موبايل صح.'); $('#tPhone').focus(); return; }
  if(!trades.length){ errBox(box, 'اختار نوع شغل واحد على الأقل.'); return; }
  if(!pin){ errBox(box, 'حدد مكانك على الخريطة — المسافة بتتحسب منه.'); return; }

  var zone = nearestZone(pin);
  if(zone.d > 40){ errBox(box, 'المكان ده بعيد عن مناطق الخدمة (' + km(zone.d) + ' كم من أقرب منطقة).'); return; }

  var covered = zonesNear(pin, radius + CONFIG.ZONE_PAD_KM, CONFIG.MAX_ZONES_PER_TECH);
  if(covered.indexOf(zone.zone.name) < 0){ covered.unshift(zone.zone.name); }
  var tradesAll = trades.slice();
  /* طلبات «حاجة تانية» بتوصل لكل الصنايعية القريبين */
  if(tradesAll.indexOf('general') < 0){ tradesAll.push('general'); }
  var poolKeys = poolKeysFor(tradesAll, covered);

  var uid = S.user.uid;
  var btn = $('#tSave');
  busy(btn, true, 'بنحفظ…');
  var doc = {
    role: 'technician',
    name: name.slice(0, 60),
    trades: trades,
    lat: pin.lat,
    lng: pin.lng,
    radiusKm: radius,
    zone: zone.zone.name,
    zoneKeys: covered,
    poolKeys: poolKeys,
    area: area.slice(0, 120),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if(!S.profile || !S.profile.createdAt){ doc.createdAt = firebase.firestore.FieldValue.serverTimestamp(); }

  fb.db.collection('users').doc(uid).set(doc, { merge:true })
    .then(function(){
      return fb.db.collection('users').doc(uid).collection('private').doc('contact').set({
        phone: phone,
        baseAddress: area.slice(0, 140),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      }, { merge:true });
    })
    .then(function(){
      busy(btn, false);
      return loadProfile(uid);
    })
    .then(function(){
      show(ok, true);
      ok.textContent = 'اتحفظت. هتشوف الطلبات اللي في ' + ar(radius) + ' كم من مكانك.';
      renderTechShell();
      toast('بياناتك اتحفظت');
    })
    .catch(function(e){
      busy(btn, false);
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
  if(!pin){ errBox(box, 'حدد مكانك على الخريطة.'); return; }

  var zone = nearestZone(pin);
  if(zone.d > 40){ errBox(box, 'المكان ده بره مناطق الخدمة (' + km(zone.d) + ' كم من أقرب منطقة).'); return; }

  var uid = S.user.uid;
  var btn = $('#cSave');
  busy(btn, true, 'بنحفظ…');
  var doc = {
    role: 'customer',
    name: name.slice(0, 60),
    lat: pin.lat,
    lng: pin.lng,
    zone: zone.zone.name,
    area: addr.slice(0, 140),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if(!S.profile || !S.profile.createdAt){ doc.createdAt = firebase.firestore.FieldValue.serverTimestamp(); }

  fb.db.collection('users').doc(uid).set(doc, { merge:true })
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
      ok.textContent = 'اتحفظت. تاني مرة تحجز، العنوان بيبقى جاهز.';
      renderCustShell();
      toast('بياناتك اتحفظت');
    })
    .catch(function(e){
      busy(btn, false);
      errBox(box, 'الحفظ ما كملش' + (e && e.code ? ' (' + e.code + ')' : '') + '. جرّب تاني.');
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

/* ======================= ٨) التوجيه بين الشاشات ======================= */
function showOnly(id){
  ['vLoading','vAuth','vRole','vTech','vCust'].forEach(function(v){
    var el = document.getElementById(v);
    if(el) el.hidden = (v !== id);
  });
}

function route(){
  if(!S.user){ showOnly('vAuth'); $('#who').textContent = ''; show($('#btnSignOut'), false); return; }
  show($('#btnSignOut'), true);
  if(!S.profile){
    showOnly('vRole');
    $('#who').textContent = S.user.email || '';
    return;
  }
  if(S.profile.role === 'technician'){
    showOnly('vTech');
    $('#who').textContent = S.profile.name || '';
    renderTechShell();
  } else {
    showOnly('vCust');
    $('#who').textContent = S.profile.name || '';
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
    createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  /* users rule محتاجة اسم على الأقل حرفين — بناخد من جوجل لو موجود */
  if(doc.name.length < 2){ doc.name = role === 'technician' ? 'صنايعي' : 'زبون'; }
  fb.db.collection('users').doc(uid).set(doc, { merge:true })
    .then(function(){ busy(btn, false); return loadProfile(uid); })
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
  show($('#paneProfile'), t === 'profile');
  if(t === 'feed'){ loadFeed(); }
  if(t === 'mine'){ loadMine(); }
  if(t === 'profile'){ fillTechForm(); }
}

function renderTechShell(){
  var p = S.profile;
  $('#techHi').textContent = 'أهلاً ' + (p.name || '');
  var trades = (p.trades || []).map(function(t){ return TRADE_LABEL[t] || t; }).join('، ');
  $('#techSub').textContent = trades ? ('بتشتغل في: ' + trades) : 'لسه مفيش تخصصات — كمّل بياناتك';
  $('#techRadiusBadge').textContent = p.radiusKm ? (ar(p.radiusKm) + ' كم من ' + (p.zone || 'مكانك')) : 'مفيش مسافة محددة';
  techTabs();
}

function fillTechForm(){
  var p = S.profile || {};
  $('#tName').value = p.name || '';
  $('#tPhone').value = (S.contact && S.contact.phone) || '';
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
      i.addEventListener('change', function(){ errBox($('#tErr'), ''); });
    });
  }
  var have = p.trades || [];
  $$('#tradeChips input').forEach(function(i){ i.checked = have.indexOf(i.value) >= 0; });

  var start = (typeof p.lat === 'number' && typeof p.lng === 'number') ? { lat:p.lat, lng:p.lng } : null;
  S.maps.techPin = start;
  initMap('tMap', 'tech', start, function(pt){
    S.maps.techPin = pt;
    var z = nearestZone(pt);
    $('#tPinOut').textContent = 'أقرب منطقة: ' + z.zone.name + ' (' + km(z.d) + ' كم)';
    errBox($('#tErr'), '');
  });
  if(start){ $('#tPinOut').textContent = 'أقرب منطقة: ' + (p.zone || nearestZone(start).zone.name); }
}

/* ---------- الطلبات المتاحة للصنايعي ---------- */
function jobTradeLabel(t){ return TRADE_LABEL[t] || 'حاجة تانية'; }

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
  if(opts.accepted && (d.customerPhone || d.address)){
    contact = '<div><dt>الموبايل</dt><dd><a href="tel:' + esc(d.customerPhone || '') + '">' + esc(d.customerPhone || '—') + '</a></dd></div>' +
              '<div><dt>العنوان</dt><dd>' + esc(d.address || '—') + '</dd></div>';
  }
  var actions = '';
  if(opts.accepted){
    actions = '<div class="actions">' +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + d.lat + ',' + d.lng + '">الموقع</a>' +
      (d.status === 'accepted'
        ? '<button class="btn btn-green btn-sm" type="button" data-done="' + job.id + '">خلصت الشغل</button>'
        : '<span class="badge done">خلص</span>') +
      '</div>';
  } else if(opts.actions){
    actions = '<div class="actions">' +
      '<button class="btn btn-green" type="button" data-accept="' + job.id + '">اقبل الطلب</button>' +
      '<button class="btn btn-ghost" type="button" data-dismiss="' + job.id + '">متاح لي بعدين</button>' +
      '</div>';
  }
  return '<article class="job' + (opts.accepted ? ' is-mine' : '') + '">' +
    '<header><b>' + esc(d.service || 'صيانة') + '</b>' +
      '<span class="badge ' + esc(d.status || 'open') + '">' + esc(STATUS_LABEL[d.status] || d.status || '') + '</span>' +
      (dist != null ? '<span class="meta">' + km(dist) + ' كم منك</span>' : '') +
    '</header>' +
    '<dl>' +
      '<div><dt>المشكلة</dt><dd>' + esc(d.problem || '—') + '</dd></div>' +
      '<div><dt>المنطقة</dt><dd>' + esc(d.zone || '—') + (d.area ? ' — ' + esc(d.area) : '') + '</dd></div>' +
      '<div><dt>الوقت</dt><dd>' + esc(d.when || '—') + '</dd></div>' +
      contact +
    '</dl>' +
    (photos ? '<div class="photos">' + photos + '</div>' : '') +
    actions +
  '</article>';
}

function loadFeed(){
  var host = $('#feedList');
  var note = $('#feedNote');
  var p = S.profile;
  show(note, false);
  if(!p || !p.lat || !p.poolKeys || !p.poolKeys.length){
    host.innerHTML = '<p class="empty"><span class="big">🧰</span>لسه محتاجين مكانك وتخصصاتك.<br>روح على «بياناتي» وكمّلها، وبعدها الطلبات هتوصل هنا.</p>';
    $('#feedCount').textContent = '٠';
    return;
  }
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';

  /* بنقسّم المفاتيح على دفعات (حد فايربيز ٣٠ قيمة في الاستعلام) */
  var keys = p.poolKeys.slice(0, 40);
  var chunks = [];
  for(var i = 0; i < keys.length; i += 10){ chunks.push(keys.slice(i, i + 10)); }
  var queries = chunks.map(function(ch){
    return fb.db.collection('jobs')
      .where('status', '==', 'open')
      .where('poolKeys', 'array-contains-any', ch)
      .limit(30)
      .get();
  });

  Promise.all(queries).then(function(snaps){
    var seen = {}, rows = [];
    snaps.forEach(function(snap){
      snap.forEach(function(doc){
        if(seen[doc.id]) return;
        seen[doc.id] = 1;
        rows.push({ id: doc.id, d: doc.data() });
      });
    });
    rows = rows.filter(function(r){
      if(S.dismissed.indexOf(r.id) >= 0) return false;
      var d = r.d;
      if(typeof d.lat !== 'number' || typeof d.lng !== 'number') return false;
      return distanceKm({ lat:p.lat, lng:p.lng }, { lat:d.lat, lng:d.lng }) <= (p.radiusKm || CONFIG.DEFAULT_RADIUS);
    });
    rows.sort(function(a, b){
      var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
      var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
      return tb - ta;
    });
    $('#feedCount').textContent = ar(rows.length);
    if(!rows.length){
      host.innerHTML = '<p class="empty"><span class="big">🌙</span>مفيش طلبات جديدة في ' + ar(p.radiusKm || CONFIG.DEFAULT_RADIUS) + ' كم من مكانك دلوقتي.<br>' +
        '<small>الطلبات بتظهر هنا أول ما حد يحجز قريب منك وفي تخصصك.</small></p>';
      return;
    }
    host.innerHTML = rows.map(function(r){ return jobCardTech(r, { actions:true }); }).join('');
    bindJobActions(host);
  }).catch(function(e){
    var code = (e && e.code) || '';
    host.innerHTML = '<p class="empty">مش قادرين نجيب الطلبات دلوقتي' + (code ? ' (' + esc(code) + ')' : '') + '.<br>' +
      '<button class="btn btn-ghost btn-sm" type="button" id="feedRetry" style="margin-top:12px">جرّب تاني</button></p>';
    var r = $('#feedRetry');
    if(r) r.addEventListener('click', loadFeed);
  });
}

function loadMine(){
  var host = $('#mineList');
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('technicianUid', '==', S.user.uid).limit(50).get()
    .then(function(snap){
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
            }
            return r;
          })
          .catch(function(){ return r; });
      })).then(function(full){
        host.innerHTML = full.map(function(r){ return jobCardTech(r, { accepted:true }); }).join('');
        bindJobActions(host);
      });
    })
    .catch(function(e){
      host.innerHTML = '<p class="empty">مش قادرين نجيب شغلك دلوقتي' + (e && e.code ? ' (' + esc(e.code) + ')' : '') + ').</p>';
    });
}

/* ---------- القبول: معاملة واحدة، أول واحد بس بيكسب ---------- */
function acceptJob(id){
  var ref = fb.db.collection('jobs').doc(id);
  var p = S.profile;
  var phone = (S.contact && S.contact.phone) || '';
  return fb.db.runTransaction(function(tx){
    return tx.get(ref).then(function(snap){
      if(!snap.exists){ throw new Error('gone'); }
      var d = snap.data();
      if(d.status !== 'open'){ throw new Error('taken'); }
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
}

function onAcceptClick(btn, id){
  var card = btn.closest('.job');
  busy(btn, true, 'بنقبل…');
  acceptJob(id).then(function(){
    toast('اتقبل. بيانات الزبون ظهرت في «شغلي»');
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
    if((e && e.code) === 'permission-denied'){
      var n2 = document.createElement('p');
      n2.className = 'note err';
      n2.textContent = 'مقدرناش نقبل الطلب ده. ممكن يكون بعيد عن مسافتك أو تخصصه مش من شغلك.';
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
    loadMine();
  }).catch(function(){
    busy(btn, false);
    toast('مقدرناش نقفل الطلب. جرّب تاني.');
  });
}

function bindJobActions(scope){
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
}

/* ======================= ١١) واجهة الزبون ======================= */
function custTabs(){
  var t = S.tab.customer || 'jobs';
  $$('#vCust .tabs button').forEach(function(b){
    b.setAttribute('aria-selected', b.getAttribute('data-tab') === t ? 'true' : 'false');
  });
  show($('#paneJobs'), t === 'jobs');
  show($('#paneCustProfile'), t === 'profile');
  if(t === 'jobs'){ loadCustJobs(); }
  if(t === 'profile'){ fillCustForm(); }
}

function renderCustShell(){
  $('#custHi').textContent = 'أهلاً ' + (S.profile.name || '');
  custTabs();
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

function jobCardCust(job){
  var d = job.d;
  var st = d.status || 'open';
  var tech = '';
  if(st === 'accepted' || st === 'done'){
    tech = '<div><dt>الفني</dt><dd>' + esc(d.technicianName || 'صنايعي') +
      (d.technicianPhone ? ' · <a href="tel:' + esc(d.technicianPhone) + '">' + esc(d.technicianPhone) + '</a>' : '') + '</dd></div>';
  }
  var hint = '';
  if(st === 'open'){
    hint = '<p class="note warn" style="margin:10px 0 0">بندور على فني قريب منك. الطلب ظاهر لكل الصنايعية اللي شغلهم زي طلبك وفي مسافتك، وأول واحد يقبله بيوصلك اسمه ورقمه هنا.</p>';
  } else if(st === 'cancelled'){
    hint = '<p class="note" style="margin:10px 0 0">الطلب اتلغى' + (d.cancelReason ? ': ' + esc(d.cancelReason) : '.') + '</p>';
  } else if(st === 'done'){
    hint = '<p class="note ok" style="margin:10px 0 0">الشغل خلص. لو حصلت مشكلة، عندك فورم الشكوى تحت في الصفحة الرئيسية.</p>';
  }
  var actions = '';
  if(st === 'open'){
    actions = '<div class="actions"><button class="btn btn-red btn-sm" type="button" data-cancel="' + job.id + '">الغي الطلب</button></div>';
  }
  var photos = (d.photos || []).slice(0, 3).map(function(u){
    return '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img src="' + esc(u) + '" alt="" loading="lazy"></a>';
  }).join('');
  return '<article class="job">' +
    '<header><b>' + esc(d.service || 'صيانة') + '</b>' +
      '<span class="badge ' + esc(st) + '">' + esc(STATUS_LABEL[st] || st) + '</span>' +
      '<span class="meta">' + esc(d.when || '') + '</span>' +
    '</header>' +
    '<dl>' +
      '<div><dt>المشكلة</dt><dd>' + esc(d.problem || '—') + '</dd></div>' +
      '<div><dt>المكان</dt><dd>' + esc(d.zone || '') + (d.area ? ' — ' + esc(d.area) : '') + '</dd></div>' +
      tech +
    '</dl>' +
    (photos ? '<div class="photos">' + photos + '</div>' : '') +
    hint + actions +
  '</article>';
}

function loadCustJobs(){
  var host = $('#custJobsList');
  host.innerHTML = '<div class="loading"><span class="spin"></span></div>';
  fb.db.collection('jobs').where('customerUid', '==', S.user.uid).limit(50).get()
    .then(function(snap){
      var rows = [];
      snap.forEach(function(doc){ rows.push({ id: doc.id, d: doc.data() }); });
      rows.sort(function(a, b){
        var ta = a.d.createdAt && a.d.createdAt.seconds ? a.d.createdAt.seconds : 0;
        var tb = b.d.createdAt && b.d.createdAt.seconds ? b.d.createdAt.seconds : 0;
        return tb - ta;
      });
      if(!rows.length){
        host.innerHTML = '<p class="empty"><span class="big">🧾</span>مفيش طلبات لسه.<br>' +
          '<a class="btn btn-gold btn-sm" href="./#book" style="margin-top:14px">احجز أول صيانة</a></p>';
        return;
      }
      host.innerHTML = rows.map(jobCardCust).join('');
      $$('[data-cancel]', host).forEach(function(b){
        b.addEventListener('click', function(){
          var id = b.getAttribute('data-cancel');
          if(!confirm('تلغي الطلب؟ لو فني قبل ما تلغي، كلّمه الأول.')) return;
          busy(b, true, 'بنلغي…');
          fb.db.collection('jobs').doc(id).update({
            status: 'cancelled',
            cancelReason: 'الزبون لغى الطلب',
            cancelledAt: firebase.firestore.FieldValue.serverTimestamp(),
            poolKeys: [],
            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
          }).then(function(){
            toast('الطلب اتلغى');
            loadCustJobs();
          }).catch(function(){
            busy(b, false);
            toast('الالغاء ما كملش. جرّب تاني.');
          });
        });
      });
    })
    .catch(function(e){
      host.innerHTML = '<p class="empty">مش قادرين نجيب طلباتك دلوقتي' + (e && e.code ? ' (' + esc(e.code) + ')' : '') + '.</p>';
    });
}

/* ======================= ١٢) الربط والبداية ======================= */
function bindStatic(){
  $('#btnGoogle').addEventListener('click', signInGoogle);
  $('#formAuth').addEventListener('submit', submitEmailAuth);
  $('#authToggle').addEventListener('click', function(){ setAuthMode(!authModeIsSignup()); });
  $('#btnForgot').addEventListener('click', forgotPassword);
  $('#btnSignOut').addEventListener('click', signOut);
  $('#btnRoleNext').addEventListener('click', pickRole);

  $$('#vTech .tabs button').forEach(function(b){
    b.addEventListener('click', function(){
      S.tab.technician = b.getAttribute('data-tab');
      techTabs();
    });
  });
  $$('#vCust .tabs button').forEach(function(b){
    b.addEventListener('click', function(){
      S.tab.customer = b.getAttribute('data-tab');
      custTabs();
    });
  });

  $('#tRadius').addEventListener('input', function(){
    $('#tRadiusOut').textContent = ar($('#tRadius').value) + ' كم من مكانك';
  });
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
  $('#tSave').addEventListener('click', saveTech);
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
    route();
  }).catch(function(){
    showOnly('vAuth');
    errBox($('#authErr'), 'مش قادرين نقرا بيانات حسابك. اتأكد من النت وجرّب تاني.');
  });
}

function boot(){
  bindStatic();
  setAuthMode(false);
  showOnly('vLoading');
  ensureFirebase().then(function(){
    fb.auth.onAuthStateChanged(onAuthState);
  }).catch(function(){
    showOnly('vAuth');
    errBox($('#authErr'), 'السيرفر مش راضي يحمّل. اتأكد من النت وحدّث الصفحة.');
  });
}

if(document.readyState === 'loading'){
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}

})();
