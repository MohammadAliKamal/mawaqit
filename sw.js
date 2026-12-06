var C='mawaqit-v24';
var FILES=['./','index.html','app.css','calc.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','audio/takbeer.mp3','audio/adhan-short.mp3'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(C).then(function(c){return Promise.all(FILES.map(function(f){return fetch(new Request(f,{cache:'reload'})).then(function(r){if(r&&r.ok)return c.put(f,r);}).catch(function(){});}));}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C;}).map(function(x){return caches.delete(x);}));}).then(function(){return self.clients.claim();}));});
function isAudio(u){return /\.mp3(\?|$)/.test(u);}
self.addEventListener('fetch',function(e){
  var r=e.request,u=new URL(r.url); if(r.method!=='GET'||u.origin!==location.origin)return;
  var rg=r.headers.get('range');
  if(isAudio(u.pathname)){
    e.respondWith(caches.open(C).then(function(c){return c.match(u.href,{ignoreSearch:true}).then(function(m){
      if(!rg){ if(m)return m; return fetch(r).then(function(res){if(res&&res.ok)c.put(u.href,res.clone());return res;}); }
      if(m){return m.arrayBuffer().then(function(buf){var mm=/bytes=(\d*)-(\d*)/.exec(rg)||[],st=mm[1]?+mm[1]:0,en=mm[2]?Math.min(+mm[2],buf.byteLength-1):buf.byteLength-1;if(st>en)st=0;return new Response(buf.slice(st,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+st+'-'+en+'/'+buf.byteLength,'Content-Length':String(en-st+1),'Accept-Ranges':'bytes'}});});}
      fetch(u.href).then(function(res){if(res&&res.ok)c.put(u.href,res);}).catch(function(){});
      return fetch(r);
    });}));
    return;
  }
  // app files: network first (always fresh when online), cache fallback offline
  e.respondWith(fetch(r,{cache:'no-cache'}).then(function(res){
    if(res&&res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r.mode==='navigate'?'index.html':r,cp);});}
    return res;
  }).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(m){return m||caches.match('index.html')||caches.match('./');});}));
});
