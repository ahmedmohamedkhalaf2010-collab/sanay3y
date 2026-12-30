/* صنايعي — صور الشغل: صور «قبل وبعد» على الطلب، ومعرض شغل الفني.
   ---------------------------------------------------------------
   الصور بتتصغّر في المتصفح الأول، وبعدين بتتخزن جوه Firestore نفسه —
   مش على استضافة صور — عشان المشروع على الخطة المجانية من غير كارت.
   مستند فايرستور حدّه ١ ميجا، فبنستهدف أقل من ٣٠٠ ألف حرف للصورة
   (حوالي ٢٢٠ كيلو بايت)، وده كفاية لصورة موبايل تتشاف وتتحفظ كدليل.

   مين يشوف إيه (القواعد في firestore.rules هي اللي بتمنع، مش الشاشة):
   • صور الطلب: المالك، الفني اللي على الطلب، وزبون الطلب بس.
   • معرض شغل الفني: الفني هو اللي بيختاره، وأي حساب داخل بيشوفه.
   ================================================================ */
(function(){
'use strict';

var MAX_CHARS = 300000;   /* حد الصورة الواحدة بعد الضغط */
var GALLERY_MAX = 8;      /* أقصى عدد صور في معرض الفني */

function ts(){ return firebase.firestore.FieldValue.serverTimestamp(); }

/* ضغط الصورة على مراحل لحد ما تبقى أصغر من الحد */
function one(file, maxDim, quality){
  return new Promise(function(resolve, reject){
    if(!file){ reject(new Error('مفيش صورة.')); return; }
    if(file.size > 25 * 1024 * 1024){ reject(new Error('الصورة كبيرة جداً.')); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onerror = function(){ try{ URL.revokeObjectURL(url); }catch(e){} reject(new Error('الصورة مش مقروءة.')); };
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
        var data = cv.toDataURL('image/jpeg', quality);
        try{ URL.revokeObjectURL(url); }catch(e){}
        resolve({ data: data, w: cw, h: ch });
      }catch(e){ try{ URL.revokeObjectURL(url); }catch(e2){} reject(new Error('الضغط فشل.')); }
    };
    img.src = url;
  });
}

function compress(file){
  var tries = [[1280, 0.62], [1100, 0.58], [950, 0.55], [820, 0.5], [700, 0.45]];
  var i = 0;
  function next(){
    if(i >= tries.length){ return Promise.reject(new Error('الصورة كبيرة — جرّب صورة أوضح وأقرب.')); }
    var t = tries[i++];
    return one(file, t[0], t[1]).then(function(r){
      if(r.data.length <= MAX_CHARS){ return r; }
      return next();
    });
  }
  return next();
}

/* ---------- صور الطلب: jobs/{jobId}/photos/{before|after} ---------- */
function saveJobPhoto(db, jobId, kind, file, uid){
  return compress(file).then(function(r){
    return db.collection('jobs').doc(jobId).collection('photos').doc(kind).set({
      kind: kind, data: r.data, w: r.w, h: r.h, by: uid, at: ts()
    });
  });
}

function jobPhotos(db, jobId){
  var out = { before: null, after: null };
  return Promise.all(['before', 'after'].map(function(k){
    return db.collection('jobs').doc(jobId).collection('photos').doc(k).get()
      .then(function(s){ if(s.exists){ out[k] = s.data() || null; } })
      .catch(function(){});
  })).then(function(){ return out; });
}

function deleteJobPhoto(db, jobId, kind){
  return db.collection('jobs').doc(jobId).collection('photos').doc(kind).delete();
}

/* ---------- معرض شغل الفني: techs/{uid}/work ---------- */
function galleryCount(db, uid){
  return db.collection('techs').doc(uid).collection('work').get().then(function(sn){ return sn.size; });
}

function addGalleryPhoto(db, uid, file){
  return galleryCount(db, uid).then(function(n){
    if(n >= GALLERY_MAX){ throw new Error('المعرض فيه ' + GALLERY_MAX + ' صور — امسح صورة قبل ما تضيف غيرها.'); }
    return compress(file);
  }).then(function(r){
    return db.collection('techs').doc(uid).collection('work').add({
      data: r.data, w: r.w, h: r.h, by: uid, at: ts()
    });
  });
}

function listGallery(db, uid, limit){
  return db.collection('techs').doc(uid).collection('work').limit(limit || GALLERY_MAX).get().then(function(sn){
    var rows = [];
    sn.forEach(function(d){
      var x = d.data() || {};
      if(!x.data){ return; }
      rows.push({ id: d.id, data: x.data, w: x.w, h: x.h, cap: x.cap || '' });
    });
    return rows;
  });
}

function deleteGalleryPhoto(db, uid, id){
  return db.collection('techs').doc(uid).collection('work').doc(id).delete();
}

/* ---------- لينك صفحة الفني ---------- */
function techUrl(uid){
  var base = String(location.href).split('?')[0].split('#')[0].replace(/[^/]*$/, '');
  return base + 'tech.html?u=' + encodeURIComponent(uid);
}

function waShare(uid, name){
  var line = (name ? name + ' — صنايعي على صنايعي' : 'صنايعي على صنايعي');
  return 'https://wa.me/?text=' + encodeURIComponent(line + '\n' + techUrl(uid));
}

function copyText(t){
  if(navigator.clipboard && navigator.clipboard.writeText){
    return navigator.clipboard.writeText(t);
  }
  return new Promise(function(res, rej){
    try{
      var ta = document.createElement('textarea');
      ta.value = t; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select(); ta.setSelectionRange(0, ta.value.length);
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if(ok){ res(); } else { rej(new Error('copy')); }
    }catch(e){ rej(e); }
  });
}

window.WORK = {
  MAX: MAX_CHARS,
  GALLERY_MAX: GALLERY_MAX,
  compress: compress,
  saveJobPhoto: saveJobPhoto,
  jobPhotos: jobPhotos,
  deleteJobPhoto: deleteJobPhoto,
  galleryCount: galleryCount,
  addGalleryPhoto: addGalleryPhoto,
  listGallery: listGallery,
  deleteGalleryPhoto: deleteGalleryPhoto,
  techUrl: techUrl,
  waShare: waShare,
  copyText: copyText
};
})();
