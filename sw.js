/* صنايعي — service worker بسيط: بيخلي التطبيق يفتح من غير نت،
   وبيحدّث نفسه في الخلفية لما النت يرجع. مش بيلمس أي طلب لـ Firebase
   ولا Cloudinary ولا أي API — دول لازم يروحوا للشبكة على طول. */
var CACHE = 'sanay3y-v194'; /* زوّد الرقم ده مع كل نشر — ده اللي بيمسح الكاش القديم */
var SHELL = [
  './',
  './index.html',
  './app.html',
  './logo-header.svg',
  './icon.svg',
  './app.css',
  './app.js',
  './work.js',
  './tech.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './fonts/cairo-arabic.woff2',
  './fonts/cairo-latin-small.woff2'
];

self.addEventListener('install', function(e){
  e.waitUntil(
    caches.open(CACHE).then(function(c){ return c.addAll(SHELL); }).then(function(){ return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ if(k !== CACHE){ return caches.delete(k); } }));
    }).then(function(){ return self.clients.claim(); })
  );
});

function isOurs(url){
  return url.origin === self.location.origin;
}

self.addEventListener('fetch', function(e){
  var req = e.request;
  if(req.method !== 'GET'){ return; }
  var url;
  try { url = new URL(req.url); } catch(err){ return; }
  /* أي حاجة مش من موقعنا (Firebase, Cloudinary, Google) بتعدي زي ما هي */
  if(!isOurs(url)){ return; }
  /* صفحة: بنجيب الجديد الأول، ولو النت فصل بنرجّع المحفوظ.
     الطلب بيتعدّى كاش المتصفح (no-store): جيت هاب بيخلي صفحة الموقع في كاش
     المتصفح دقايق، فاللي فتح الموقع بعد نشر كان بيشوف النسخة القديمة مرة
     قبل ما الجديدة تظهر. الصفحة هي اللي بتقول رقم نسخة الملفات (app.js?v=)،
     فلازم هي نفسها تبقى طازة. */
  if(req.mode === 'navigate'){
    e.respondWith(
      fetch(req, { cache: 'no-store' }).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      }).catch(function(){
        /* من غير نت: نفس الصفحة اللي اتطلب، ولو مش محفوظة بنرجّع نسخة الصفحة الصح */
        var fallback = /app\.html/.test(url.pathname) ? './app.html' : './index.html';
        return caches.match(req).then(function(hit){ return hit || caches.match(fallback); });
      })
    );
    return;
  }
  /* ملفات ثابتة: المحفوظ الأول (فوري) وبنحدّثه في الخلفية للزيارة الجاية.
     كل ملف اسمه فيه رقم النسخة (app.js?v=، shared.js?v=)، والكاش نفسه بيتغير
     مع كل نشر، فاللي في الكاش مش نسخة قديمة. الصفحات نفسها لسه من الشبكة الأول. */
  e.respondWith(
    caches.match(req).then(function(hit){
      var net = fetch(req).then(function(res){
        if(res && res.status === 200){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      });
      if(hit){
        net.catch(function(){});
        return hit;
      }
      return net.catch(function(){ return caches.match(req); });
    })
  );
});

/* ======================= تنبيهات الويب =======================
   الـWorker بيبعت {title, body, url} جوه data — بنعرضها هنا حتى لو التطبيق مقفول. */
self.addEventListener('push', function(e){
  var d = {};
  try{ d = e.data ? e.data.json() : {}; }catch(err){ d = { body: (e.data && e.data.text && e.data.text()) || '' }; }
  var p = (d && d.data) ? d.data : d;
  var title = p.title || 'صنايعي';
  var opts = {
    body: p.body || '',
    icon: './icon-192.png',
    badge: './icon-192.png',
    tag: p.tag || 'sanay3y',
    renotify: true,
    data: { url: p.url || './app.html' }
  };
  e.waitUntil(self.registration.showNotification(title, opts));
});

self.addEventListener('notificationclick', function(e){
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || './app.html';
  e.waitUntil(self.clients.matchAll({ type:'window', includeUncontrolled:true }).then(function(list){
    for(var i = 0; i < list.length; i++){
      if(list[i].url.indexOf('app.html') > -1){ return list[i].focus(); }
    }
    return self.clients.openWindow(url);
  }));
});
