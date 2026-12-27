// Brings back the tool, zoom and bottom bar after a reload. (The screen itself is handled in home.js.)
(function(){
  if(/^#view=/.test(location.hash))return;
  var KEY='pixel-session',restored=false;
  var TOOLS=['Pencil','Eraser','Fill','Line','Rect','Ellipse','Picker','Select','Wand','Pan','Lasso'];
  function keep(){
    // Before restoring, the defaults must not overwrite what was saved.
    if(!restored)return;
    try{localStorage.setItem(KEY,JSON.stringify({tool:tool,zoom:zoom,bar:!$('frames').hidden}))}catch(e){}
  }
  function restore(){
    var s=null;try{s=JSON.parse(localStorage.getItem(KEY))}catch(e){}
    if(s){
      if(TOOLS.indexOf(s.tool)>=0){tool=s.tool;ui()}
      if(s.bar===false&&!$('frames').hidden)$('nav').click();
      if([1,2,4,8].indexOf(s.zoom)>=0)setZoom(s.zoom);
    }
    restored=true;
  }
  // Phones may close a background tab without warning, so save when it is hidden too.
  function leave(){keep();if(pending)store()}
  window.addEventListener('pagehide',leave);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')leave()});
  if(window.whenLoaded)whenLoaded(restore);else restore();
})();

// Switching tabs or apps mid-stroke can swallow the pointerup, which leaves drawing, undo and
// shortcuts locked. End the gesture when focus leaves, and repaint when it comes back.
(function(){
  var held=false;
  view.addEventListener('pointerdown',function(){held=true},true);
  ['pointerup','pointercancel'].forEach(function(t){window.addEventListener(t,function(){held=false},true)});
  function release(){
    if(!held&&!start&&!grab)return;
    view.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true}));
    held=false;
  }
  function back(){release();requestAnimationFrame(function(){if(ready)ui()})}
  window.addEventListener('blur',release);
  window.addEventListener('focus',back);
  document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')release();else back()});
})();
