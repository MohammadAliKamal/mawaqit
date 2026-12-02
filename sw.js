var C='mawaqit-v1';
var FILES=['./','index.html','app.css','calc.js','app.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','audio/takbeer.mp3','audio/adhan-short.mp3','audio/adhan.mp3'];
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(caches.open(C).then(function(c){return Promise.all(FILES.map(function(f){return c.add(f).catch(function(){});}));}));});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(k){return Promise.all(k.filter(function(x){return x!==C;}).map(function(x){return caches.delete(x);}));}).then(function(){return self.clients.claim();}));});
self.addEventListener('fetch',function(e){
  var r=e.request; if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
  if(r.headers.get('range')){return;}
  e.respondWith(caches.match(r,{ignoreSearch:true}).then(function(m){
    var net=fetch(r).then(function(res){if(res&&res.ok){var cp=res.clone();caches.open(C).then(function(c){c.put(r,cp);});}return res;}).catch(function(){return m;});
    return m||net;
  }));
});
