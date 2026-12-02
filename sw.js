var C='mawaqit-v4';
var FILES=['./','index.html','app.css','calc.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','audio/takbeer.mp3','audio/adhan-short.mp3'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(C).then(function(c){return Promise.all(FILES.map(function(f){return c.add(f).catch(function(){});}));}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C;}).map(function(x){return caches.delete(x);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  var rg=r.headers.get('range');
  if(rg){e.respondWith(caches.open(C).then(function(c){return c.match(r.url,{ignoreSearch:true}).then(function(m){
    if(m){return m.arrayBuffer().then(function(buf){var mm=/bytes=(\d*)-(\d*)/.exec(rg)||[],st=mm[1]?+mm[1]:0,en=mm[2]?Math.min(+mm[2],buf.byteLength-1):buf.byteLength-1;if(st>en)st=0;return new Response(buf.slice(st,en+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':'bytes '+st+'-'+en+'/'+buf.byteLength,'Content-Length':String(en-st+1),'Accept-Ranges':'bytes'}});});}
    fetch(r.url).then(function(res){if(res&&res.ok)c.put(r.url,res);}).catch(function(){});
    return fetch(r);
  });}));return;}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(function(m){
    var net=fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp);});}return res;}).catch(function(){return m;});
    return m||net;
  }));
});
