import { buildPushPayload } from '@block65/webcrypto-web-push';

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
        var raw = await env.SUBS.get('sub:'+n.uid);
        if(!raw) return json({ ok:false, reason:'no subscription' });
        var sub = JSON.parse(raw);
        var payload = await buildPushPayload(
          { data: { title: n.title || 'صنايعي', body: n.body || '', url: n.url || './app.html' } },
          sub,
          { subject: 'mailto:ahmedmohamedkhalaf2010@gmail.com', publicKey: v.pub, privateKey: v.priv }
        );
        var r = await fetch(sub.endpoint, { method: payload.method, headers: payload.headers, body: payload.body });
        if(r.status === 404 || r.status === 410){ await env.SUBS.delete('sub:'+n.uid); }
        return json({ ok: r.ok, status: r.status });
      }
      return json({ ok:true, service:'sanay3y-push' });
    }catch(e){ return json({ error: String(e && e.message || e) }, 500); }
  }
};
