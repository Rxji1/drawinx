// Network first, so updates show up right away; the cache is used when offline.
// The font is the exception: cache first, in its own cache that survives app updates.
// If the font file ever changes, give it a new name here, in style.css and in _headers.
importScripts('js/version.js');
var CACHE='pixel-editor-'+VERSION,FILES=["./", "index.html", "js/config.js", "js/extras.js", "js/gifin.js", "js/grid.js", "js/groups.js", "js/changelog.js", "js/float.js", "js/desk.js", "js/fsize.js", "js/addons.js", "js/ase.js", "js/comfort.js", "js/studio.js", "CHANGELOG.md", "manifest.webmanifest", "css/style.css", "css/mobile.css", "js/mobile.js", "js/history.js", "js/panels.js", "js/taplock.js", "js/bigsave.js", "js/tools2.js", "icons/icon-192.png", "icons/icon-512.png", "js/version.js", "js/theme.js", "js/loader.js", "img/loading.gif", "js/dialog.js", "js/state.js", "js/icons.js", "js/bg.js", "js/render.js", "js/storage.js", "js/tools.js", "js/color.js", "js/controls.js", "js/features.js", "js/gif.js", "js/extra.js", "js/guide.js", "js/main.js", "js/themeui.js", "js/bgui.js", "js/fx.js", "js/form.js", "js/timeline.js", "js/wand.js", "js/more.js", "js/more2.js", "js/menus.js", "js/cursors.js", "js/selection.js", "js/tabs.js", "js/shapefill.js", "js/added.js", "js/added2.js", "js/helpers.js", "js/playground.js", "js/colbar.js", "js/nav.js", "js/mirror.js", "js/oval.js", "js/record.js", "js/handles.js", "js/menuicons.js", "js/juice.js", "js/perf.js", "js/pvwin.js", "js/voice.js", "js/collab.js", "js/share.js", "js/scroll.js", "js/account.js", "js/pack.js", "js/cloud.js", "js/home.js", "js/session.js", "js/pwa.js"];
var FONTS='drawinx-fonts',FONT='fonts/Silkscreen-Regular.ttf';
self.addEventListener('install',function(e){self.skipWaiting();e.waitUntil(Promise.all([
  caches.open(CACHE).then(function(c){return c.addAll(FILES)}),
  caches.open(FONTS).then(function(c){return c.match(FONT).then(function(hit){return hit||c.add(FONT)})})
]))});
self.addEventListener('activate',function(e){e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){return /^pixel-editor(-|$)/.test(k)&&k!==CACHE}).map(function(k){return caches.delete(k)}));
  }).then(function(){return self.clients.claim()}))});
self.addEventListener('fetch',function(e){
  if(e.request.method!=='GET')return;
  // Account data and cloud saves are private and must always be fresh: never cache them.
  if(/\.supabase\.co$/.test(new URL(e.request.url).hostname))return;
  if(e.request.url===new URL(FONT,self.location).href){
    e.respondWith(caches.open(FONTS).then(function(c){return c.match(e.request).then(function(hit){
      return hit||fetch(e.request).then(function(r){if(r.ok)c.put(e.request,r.clone());return r});
    })}));
    return;
  }
  e.respondWith(fetch(e.request).then(function(r){
    if(r.ok||r.type==='opaque'){var copy=r.clone();caches.open(CACHE).then(function(c){c.put(e.request,copy)})}
    return r;
  }).catch(function(){return caches.match(e.request,{ignoreSearch:true})}));
});
