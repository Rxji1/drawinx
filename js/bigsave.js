// Sprites too big for localStorage are autosaved to IndexedDB instead.
(function(){
  if(!window.indexedDB||/^#view=/.test(location.hash))return;
  var FLAG='pixel-big',db=null,open=indexedDB.open('drawinx-big',1);
  function say(t){$('status').textContent=t}
  function flag(){try{return localStorage.getItem(FLAG)}catch(e){return null}}
  open.onupgradeneeded=function(){open.result.createObjectStore('s')};
  open.onsuccess=function(){
    db=open.result;
    if(!flag())return;
    var req=db.transaction('s').objectStore('s').get('work');
    req.onsuccess=function(){
      if(!req.result)return;
      (function apply(){if(!ready||!workspace.free())return setTimeout(apply,200);workspace.load(req.result,function(ok){say(ok?'Autosave restored':'Could not restore the autosave')},true)})();
    };
  };
  var store0=store,restoring=!!flag();
  store=function(){
    store0();
    var failed=/Autosave off|too big to autosave/.test($('status').textContent);
    if(!failed){if(flag()&&!restoring)try{localStorage.removeItem(FLAG)}catch(e){}return}
    var all=db&&workspace.read();if(!all)return;
    var t=db.transaction('s','readwrite');t.objectStore('s').put(all,'work');
    t.oncomplete=function(){try{localStorage.setItem(FLAG,'1');restoring=false;say('Autosaved (large sprite)')}catch(e){}};
  };
  // Until the big save has been loaded back, a small placeholder must not clear the flag.
  window.bigRestored=function(){restoring=false};
})();
