// Hold a tool key to borrow that tool, two-finger tap to undo, and a guard against leaving by accident.
(function(){
  var held=null,was=null;
  window.addEventListener('keydown',function(e){was=tool},true);
  // Runs after the app's own shortcut handler, before any later click.
  window.addEventListener('keydown',function(e){
    if(!e.repeat&&!held&&was!==null&&tool!==was)held={key:e.code,prev:was,at:Date.now(),used:false,up:false};
  });
  function back(){var p=held.prev;held=null;tool=p;ui()}
  window.addEventListener('keyup',function(e){
    var k=e.code;
    setTimeout(function(){
      if(!held||held.key!==k)return;
      if(!held.used&&Date.now()-held.at<300){held=null;return}
      if(start||grab)held.up=true;else back();
    },0);
  },true);
  view.addEventListener('pointerdown',function(){if(held)held.used=true},true);
  window.addEventListener('pointerup',function(){setTimeout(function(){if(held&&held.up)back()},0)},true);
  window.addEventListener('blur',function(){if(held)back()});

  var tap=null,wrap=$('wrap');
  function mid(t){return {x:(t[0].clientX+t[1].clientX)/2,y:(t[0].clientY+t[1].clientY)/2,g:gap(t)}}
  wrap.addEventListener('touchstart',function(e){
    if(e.touches.length===2){tap=mid(e.touches);tap.at=Date.now()}else if(e.touches.length>2)tap=null;
  },{passive:true});
  wrap.addEventListener('touchmove',function(e){
    if(!tap||e.touches.length!==2)return;
    var m=mid(e.touches);
    if(Math.abs(m.x-tap.x)+Math.abs(m.y-tap.y)>12||Math.abs(m.g-tap.g)>12)tap=null;
  },{passive:true});
  wrap.addEventListener('touchend',function(e){
    if(!tap||e.touches.length)return;
    if(Date.now()-tap.at<300&&!timer)step(undo,redo);
    tap=null;
  });
  wrap.addEventListener('touchcancel',function(){tap=null});

  // Browsers only honor a history guard added after the person has interacted.
  var armed=false,last=0,note=document.createElement('div');
  note.style.cssText='position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:99;padding:8px 12px;background:#000;color:#fff;display:none';
  note.textContent='Press back again to leave';
  document.body.appendChild(note);
  function push(){history.pushState({guard:1},'')}
  window.addEventListener('pointerdown',function(){if(!armed&&!/^#view=/.test(location.hash)){armed=true;push()}},true);
  window.addEventListener('popstate',function(){
    if(!armed)return;
    if(Date.now()-last<2000){armed=false;history.back();return}
    last=Date.now();push();note.style.display='block';
    setTimeout(function(){note.style.display='none'},2000);
  });
  GUIDE[0][1].push(['Hold a tool key','Hold it to use that tool, release to go back. A quick tap still switches.'],['Two-finger tap','Undo, on touch screens.']);
})();

// Round brush: which cells of the n by n stamp are painted. Square stays as an option.
var roundBrush=true;
try{roundBrush=localStorage.getItem('pixel-round')!=='0'}catch(e){}
function brushHit(i,j,n){
  if(!roundBrush||n<3)return true;
  var x=i-(n-1)/2,y=j-(n-1)/2;
  return x*x+y*y<=n*n/4-0.3;
}
(function(){
  var opts=$('fOpts');if(!opts)return;
  var b=document.createElement('button');b.id='fShape';b.type='button';
  function label(){b.textContent=roundBrush?'Round':'Square';b.title='Brush shape'}
  b.onclick=function(){roundBrush=!roundBrush;try{localStorage.setItem('pixel-round',roundBrush?'1':'0')}catch(e){}label();render()};
  label();opts.insertBefore(b,opts.children[1]||null);
})();

// Redraw the cursor preview as soon as the brush changes, without waiting for the mouse to move.
(function(){
  var s=$('brush'),old=s.onchange;
  s.onchange=function(e){if(old)old.call(this,e);render()};
})();
