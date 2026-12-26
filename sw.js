/* صنايعي — service worker بسيط: بيخلي التطبيق يفتح من غير نت،
   وبيحدّث نفسه في الخلفية لما النت يرجع. مش بيلمس أي طلب لـ Firebase
   ولا Cloudinary ولا أي API — دول لازم يروحوا للشبكة على طول. */
var CACHE = 'sanay3y-v118'; /* زوّد الرقم ده مع كل نشر — ده اللي بيمسح الكاش القديم */
var SHELL = [
  './',
  './index.html',
  './app.html',
  './app.css',
  './app.js',
  './manifest.json',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png'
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
  /* صفحة: بنجيب الجديد الأول، ولو النت فصل بنرجّع المحفوظ */
  if(req.mode === 'navigate'){
    e.respondWith(
      fetch(req).then(function(res){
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
  /* ملفات ثابتة: المحفوظ الأول، وبنحدّثه في الخلفية */
  /* ملفات التطبيق: الشبكة الأول عشان الموقع مايفضلش على نسخة قديمة، والمحفوظ بس لو النت فصل */
  e.respondWith(
    fetch(req).then(function(res){
      if(res && res.status === 200){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req);
    })
  );
});
