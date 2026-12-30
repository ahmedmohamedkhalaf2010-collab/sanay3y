import { buildPushPayload } from '@block65/webcrypto-web-push';

/* صنايعي — push Worker
   الوظائف: /key /sub /del /notify (تنبيهات فورية من المتصفح)
   + تذكير الصيانة: /reminder بيسجّل تذكير بعد ٦ شهور، وcron يومي بيبعته
   حتى لو محدش فاتح الموقع ساعتها. كل حاجة على الخطة المجانية. */

var DAY = 86400000;
var KEEP_AFTER_DUE = 60 * DAY;      /* تذكير مستني اشتراك: بنسيبه ٦٠ يوم بعد ميعاده وبعدها بنشيله */
var VAPID_SUBJECT = 'mailto:ahmedmohamedkhalaf2010@gmail.com';

function b64u(buf){ var a=new Uint8Array(buf); var s=''; for(var i=0;i<a.length;i++){ s+=String.fromCharCode(a[i]); } return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''); }

async function vapid(env){
  var v = await env.SUBS.get('vapid','json');
  if(!v){
    var kp = await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'}, true, ['sign','verify']);
    var pub = await crypto.subtle.exportKey('raw', kp.publicKey);
    var jwk = await crypto.subtle.exportKey('jwk', kp.privateKey);
    v = { pub: b64u(pub), priv: jwk.d };
    await env.SUBS.put('vapid', JSON.stringify(v));
  }
  return v;
}

var CORS = { 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'content-type', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS' };
function json(o, s){ return new Response(JSON.stringify(o), { status: s||200, headers: { 'content-type':'application/json', 'cache-control':'no-store', 'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Headers':'content-type', 'Access-Control-Allow-Methods':'GET,POST,OPTIONS' } }); }

/* إرسال واحد: نفس المسار اللي بيستخدمه /notify */
async function sendPush(env, v, uid, msg){
  var raw = await env.SUBS.get('sub:' + uid);
  if(!raw) return { ok:false, reason:'no subscription' };
  var sub;
  try{ sub = JSON.parse(raw); }catch(e){ return { ok:false, reason:'bad subscription' }; }
  var payload = await buildPushPayload({ data: msg }, sub, { subject: VAPID_SUBJECT, publicKey: v.pub, privateKey: v.priv });
  var r = await fetch(sub.endpoint, { method: payload.method, headers: payload.headers, body: payload.body });
  if(r.status === 404 || r.status === 410){
    await env.SUBS.delete('sub:' + uid);
    return { ok:false, status:r.status, reason:'gone' };
  }
  return { ok: r.ok, status: r.status };
}

/* KV list بترجع صفحة صفحة */
async function listKeys(env, prefix){
  var out = [], cursor = null, guard = 0, page;
  do {
    page = await env.SUBS.list({ prefix: prefix, cursor: cursor });
    (page.keys || []).forEach(function(k){ out.push(k.name); });
    cursor = page.list_complete ? null : page.cursor;
    guard++;
  } while(cursor && guard < 50);
  return out;
}

/* التذكيرات اللي ميعادها جه: بنبعت، وبعد الإرسال بنشيل التذكير.
   لو الزبون لسه مشغّلش التنبيهات، التذكير بيستنى لحد ٦٠ يوم بعد الميعاد. */
async function runDue(env, now){
  now = Number(now) || Date.now();
  var out = { at: now, due: 0, sent: 0, failed: 0, dropped: 0, results: [] };
  var v = await vapid(env);
  var keys = await listKeys(env, 'rem:');
  for(var i = 0; i < keys.length; i++){
    var name = keys[i], raw = await env.SUBS.get(name);
    if(!raw) continue;
    var rec;
    try{ rec = JSON.parse(raw); }catch(e){ await env.SUBS.delete(name); continue; }
    if(!rec || !rec.uid || !rec.dueAt || Number(rec.dueAt) > now) continue;
    out.due++;
    if(now - Number(rec.dueAt) > KEEP_AFTER_DUE){ await env.SUBS.delete(name); out.dropped++; continue; }
    var label = rec.service || 'الشغل';
    var msg = {
      title: 'صنايعي — وقت الصيانة',
      body: 'عدّى حوالي ٦ شهور على ' + label + '. لو محتاج صيانة، احجز من التطبيق في دقيقة.',
      url: './index.html',
      tag: 'maint-' + (rec.jobId || 'job')
    };
    var res;
    try{ res = await sendPush(env, v, rec.uid, msg); }
    catch(e){ res = { ok:false, reason: String((e && e.message) || e) }; }
    rec.tries = (Number(rec.tries) || 0) + 1;
    rec.lastTryAt = now;
    if(res.ok){
      out.sent++;
      out.results.push({ job: rec.jobId, ok:true, status: res.status });
      await env.SUBS.delete(name);
    } else {
      out.failed++;
      out.results.push({ job: rec.jobId, ok:false, status: res.status || 0, reason: res.reason || '' });
      await env.SUBS.put(name, JSON.stringify(rec));
    }
  }
  return out;
}

export default {
  async fetch(req, env){
    var url = new URL(req.url);
    if(req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try{
      var v = await vapid(env);
      if(url.pathname === '/key') return json({ key: v.pub });
      if(url.pathname === '/sub' && req.method === 'POST'){
        var b = await req.json();
        if(!b.uid || !b.subscription) return json({ error:'bad request' }, 400);
        await env.SUBS.put('sub:'+b.uid, JSON.stringify(b.subscription));
        return json({ ok:true });
      }
      if(url.pathname === '/del' && req.method === 'POST'){
        var d = await req.json();
        if(d.uid) await env.SUBS.delete('sub:'+d.uid);
        return json({ ok:true });
      }
      if(url.pathname === '/notify' && req.method === 'POST'){
        var n = await req.json();
        var r0 = await sendPush(env, v, n.uid, { title: n.title || 'صنايعي', body: n.body || '', url: n.url || './app.html' });
        if(r0.reason === 'no subscription') return json({ ok:false, reason:'no subscription' });
        return json({ ok: !!r0.ok, status: r0.status || 0 });
      }
      /* تسجيل تذكير صيانة بعد ما الطلب يتقفل. بيتكرر بنفس المفتاح، فمش بيتكرر الإرسال. */
      if(url.pathname === '/reminder' && req.method === 'POST'){
        var m = await req.json();
        var now = Date.now();
        var due = Number(m.dueAt);
        if(!m.uid || !m.jobId) return json({ error:'bad request' }, 400);
        if(!due || due < now || due > now + 400*DAY) return json({ error:'bad dueAt' }, 400);
        var key = 'rem:' + m.uid + ':' + m.jobId;
        var had = await env.SUBS.get(key);
        if(had) return json({ ok:true, exists:true });
        await env.SUBS.put(key, JSON.stringify({
          uid: String(m.uid), jobId: String(m.jobId),
          service: String(m.service || '').slice(0, 80),
          trade: String(m.trade || '').slice(0, 60),
          dueAt: due, tries: 0, createdAt: now
        }));
        return json({ ok:true, exists:false, dueAt: due });
      }
      /* تشغيل نفس منطق الـcron يدويًا (للاختبار) — بيبعت اللي ميعاده جه بس */
      if(url.pathname === '/cron-run' && req.method === 'POST'){
        var run = await runDue(env);
        await env.SUBS.put('lastrun', JSON.stringify(run));
        return json(run);
      }
      if(url.pathname === '/status'){
        var rems = await listKeys(env, 'rem:');
        var subs = await listKeys(env, 'sub:');
        var last = await env.SUBS.get('lastrun','json');
        var ping = await env.SUBS.get('cronping','json');
        return json({ service:'sanay3y-push', now: Date.now(), reminders: rems.length, subs: subs.length, cronPing: ping || null, lastRun: last || null });
      }
      return json({ ok:true, service:'sanay3y-push' });
    }catch(e){ return json({ error: String(e && e.message || e) }, 500); }
  },

  /* الـcron اليومي: بيشتغل من غير ما حد يفتح الموقع */
  async scheduled(event, env, ctx){
    try{ await env.SUBS.put('cronping', JSON.stringify({ at: Date.now(), cron: (event && event.cron) || '' })); }catch(e){}
    var run = await runDue(env);
    await env.SUBS.put('lastrun', JSON.stringify(run));
  }
};
