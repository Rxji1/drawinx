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
  if($('fAnim'))opts.insertBefore($('fAnim'),b.nextSibling);
})();

// Redraw the cursor preview as soon as the brush changes, without waiting for the mouse to move.
(function(){
  var s=$('brush'),old=s.onchange;
  s.onchange=function(e){if(old)old.call(this,e);render()};
})();

// Aseprite-style tool groups: one button per family, showing the member used last.
(function(){
  var box=$('fTools');if(!box)return;
  var GROUPS=[['Pencil','Spray'],['Select','Oval','Lasso','Wand'],['Line','Curve','Rect','Ellipse','Contour'],['Dither','Shade','Jumble']];
  var last={},menu=document.createElement('div');
  menu.id='fGroup';menu.style.display='none';document.body.appendChild(menu);
  function nameOf(b){return b.title.replace(/ \(.*$/,'')}
  function btn(name){return Array.prototype.filter.call(box.children,function(b){return nameOf(b)===name})[0]}
  function sync(){
    // Oval is the Select tool with a round mask, marked only by its own button.
    var o=$('tools').querySelector('[data-name="Oval"]'),active=tool==='Select'&&o&&o.className==='on'?'Oval':tool;
    GROUPS.forEach(function(g,k){
      var all=g.filter(btn);
      all.forEach(function(n){btn(n).removeAttribute('data-g')});
      if(all.indexOf(active)>=0)last[k]=active;
      var rep=last[k]||all[0];
      all.forEach(function(n){btn(n).setAttribute('data-g',n===rep?'rep':'away')});
    });
  }
  function close(){menu.style.display='none'}
  function open(g,from){
    menu.innerHTML='';
    g.filter(btn).forEach(function(n){
      var b=document.createElement('button');b.type='button';b.title=n;b.innerHTML=btn(n).innerHTML;
      var s=document.createElement('span');s.textContent=n;b.appendChild(s);
      if(btn(n).className==='on')b.className='on';
      b.onclick=function(){close();btn(n).click();sync()};
      menu.appendChild(b);
    });
    var r=from.getBoundingClientRect();
    menu.style.display='flex';
    menu.style.left=(r.right+8)+'px';
    menu.style.top=Math.max(4,Math.min(r.top,innerHeight-menu.offsetHeight-4))+'px';
  }
  box.addEventListener('click',function(e){
    var b=e.target.closest('button');
    if(!b||!e.isTrusted||b.getAttribute('data-g')!=='rep')return close();
    GROUPS.forEach(function(g){if(g.indexOf(nameOf(b))>=0)open(g,b)});
  });
  window.addEventListener('pointerdown',function(e){if(!menu.contains(e.target))close()},true);
  window.addEventListener('keydown',close);
  var draw=ui;ui=function(){var out=draw.apply(this,arguments);sync();return out};
  sync();
})();
