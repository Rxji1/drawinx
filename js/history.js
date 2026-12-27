// Keeps each sprite's undo and redo steps in IndexedDB, so they survive a reload.
// A record is found by the picture it belongs to, so history never attaches to different art.
(function(){
  if(!window.indexedDB||/^#view=/.test(location.hash))return;
  var db=null,waiting=[],LIMIT=30;
  try{
    var open=indexedDB.open('drawinx-history',1);
    open.onupgradeneeded=function(){open.result.createObjectStore('h')};
    open.onsuccess=function(){db=open.result;waiting.forEach(function(f){f()});waiting=[]};
  }catch(e){return}
  function when(fn){if(db)fn();else waiting.push(fn)}
  function store_(mode){return db.transaction('h',mode).objectStore('h')}
  function signature(text){
    var d=JSON.parse(text),s=[d.w,d.h,d.layers.length,d.frames.join()].join('|'),a=5381,b=52711;
    for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);a=(a*33^c)>>>0;b=(b*31+c)>>>0}
    return a.toString(36)+'-'+b.toString(36)+'-'+s.length;
  }
  // Each step is converted once. h.pk is cleared wherever a step is edited in place.
  function packStep(h){
    return h.pk||(h.pk={w:h.w,h:h.h,tags:h.tags,layers:h.layers,slices:h.slices,cur:h.cur,layer:h.layer,
      list:h.list.map(function(f){return {fid:f.fid,cels:f.map(function(c){var k=c.pk;if(!k||k.v!==(c.ver|0))k=c.pk={v:c.ver|0,hold:c.hold,link:c.link,px:c.getContext('2d').getImageData(0,0,h.w,h.h)};return k})}})});
  }
  function unpackStep(p,made){
    return {w:p.w,h:p.h,tags:p.tags,layers:p.layers,slices:p.slices,cur:p.cur,layer:p.layer,list:p.list.map(function(f){
      var a=f.cels.map(function(x){var c=made.get(x);if(!c){c=blank(p.w,p.h);c.getContext('2d').putImageData(x.px,0,0);c.hold=x.hold;c.link=x.link;made.set(x,c)}return c});
      a.fid=f.fid;return a;
    })};
  }
  function prune(){
    var all=[],req=store_('readonly').openCursor();
    req.onsuccess=function(){
      var c=req.result;
      if(c){all.push([c.value.time,c.key]);c['continue']();return}
      if(all.length<=LIMIT)return;
      var s=store_('readwrite');
      all.sort(function(x,y){return y[0]-x[0]}).slice(LIMIT).forEach(function(r){s['delete'](r[1])});
    };
  }
  function newest(list){
    var had=new Set(),bytes=0,i=list.length;
    while(i>0&&bytes<6e7){i--;list[i].list.forEach(function(f){f.forEach(function(c){if(!had.has(c)){had.add(c);bytes+=c.width*c.height*4}})})}
    return list.slice(i);
  }
  function keep(){
    if(!db||!ready||window.guestEditing||start)return;
    if(!undo.length&&!redo.length&&!undo.key)return;
    try{
      var key=signature(pack()),s=store_('readwrite');
      if(undo.key&&undo.key!==key)s['delete'](undo.key);
      if(undo.length||redo.length){s.put({time:Date.now(),undo:newest(undo).map(packStep),redo:newest(redo).map(packStep)},key);undo.key=key}
      else{s['delete'](key);undo.key=null}
      prune();
    }catch(e){$('status').textContent='Undo history could not be saved'}
  }
  function restore(){
    when(function(){
      if(!ready||window.guestEditing||undo.length||redo.length)return;
      var mine=undo,key=signature(pack()),req=store_('readonly').get(key);
      req.onsuccess=function(){
        var r=req.result;
        // Skip if the person switched sprites or drew while this was loading.
        if(!r||undo!==mine||undo.length||redo.length||signature(pack())!==key)return;
        var made=new Map();r.undo.forEach(function(p){undo.push(unpackStep(p,made))});
        r.redo.forEach(function(p){redo.push(unpackStep(p,made))});
        undo.key=key;
      };
    });
  }
  window.History_={keep:keep,restore:restore};
  var store0=store;
  store=function(){store0();keep()};
  if(window.whenLoaded)whenLoaded(restore);else restore();
})();
