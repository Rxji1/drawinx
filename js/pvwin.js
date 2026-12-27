// Live preview window: drag to move, drag the corner to resize, double-click to reset.
(function(){
  var KEY='pixel-editor-preview',MIN=48,el=$('preview'),grip=document.createElement('div'),box=null,drag=null;
  grip.id='pvGrip';grip.title='Drag to resize';el.parentNode.appendChild(grip);
  el.title='Preview: drag to move, double-click to reset';
  function fit(v,lo,hi){return Math.max(lo,Math.min(v,Math.max(lo,hi)))}
  // box holds the user's choice; it is only clamped for display, so a small window does not overwrite it.
  function place(){
    var w=window.innerWidth,h=window.innerHeight,m=Math.max(el.width,el.height),
      s=box?fit(box.s,MIN,Math.min(w,h)):matchMedia('(max-width:700px)').matches?96:document.body.classList.contains('float')?fit(h-485,64,139):160,
      pw=s*el.width/m,ph=s*el.height/m;
    el.style.cssText='width:'+pw+'px;height:'+ph+'px';
    if(box){
      el.style.boxSizing='border-box';el.style.right='auto';
      el.style.left=fit(box.x,0,w-pw)+'px';el.style.top=fit(box.y,0,h-ph)+'px';
    }
    var r=el.getBoundingClientRect();
    grip.hidden=!r.width;grip.style.left=(r.right-14)+'px';grip.style.top=(r.bottom-14)+'px';
  }
  function save(){try{box?localStorage.setItem(KEY,JSON.stringify(box)):localStorage.removeItem(KEY)}catch(e){}}
  function begin(e){
    if(drag||e.button)return;
    e.preventDefault();
    var r=el.getBoundingClientRect(),t=e.currentTarget;
    drag={id:e.pointerId,size:t===grip,px:e.clientX,py:e.clientY,x:r.left,y:r.top,s:Math.max(r.width,r.height),w:r.width,h:r.height,moved:false};
    t.setPointerCapture(e.pointerId);
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.px,dy=e.clientY-drag.py;
    if(!drag.moved&&Math.abs(dx)<3&&Math.abs(dy)<3)return;
    drag.moved=true;
    var w=window.innerWidth,h=window.innerHeight;
    box=drag.size?{x:drag.x,y:drag.y,s:fit(drag.s+Math.max(dx,dy),MIN,Math.min(w-drag.x,h-drag.y))}
      :{x:fit(drag.x+dx,0,w-drag.w),y:fit(drag.y+dy,0,h-drag.h),s:drag.s};
    place();
  }
  function end(e){
    if(!drag||e.pointerId!==drag.id)return;
    if(drag.moved)save();
    drag=null;
  }
  [el,grip].forEach(function(t){
    t.addEventListener('pointerdown',begin);t.addEventListener('pointermove',move);
    t.addEventListener('pointerup',end);t.addEventListener('pointercancel',end);
    t.addEventListener('dblclick',function(){box=null;save();place()});
  });
  try{var v=JSON.parse(localStorage.getItem(KEY));if(v&&isFinite(v.x)&&isFinite(v.y)&&isFinite(v.s))box=v}catch(e){}
  window.placePreview=place;window.addEventListener('resize',place);window.addEventListener('load',place);place();
  GUIDE[1][1].push(['Preview window','Drag it to move, drag its corner to resize, double-click to reset.']);
})();
// Reference window: moves and resizes like the preview. Trace also shows the picture faintly on the canvas.
(function(){
  var KEY='pixel-editor-ref',MIN=80,box={x:70,y:84,s:200},ratio=1,drag=null;
  try{var v=JSON.parse(localStorage.getItem(KEY));if(v&&isFinite(v.x)&&isFinite(v.y)&&isFinite(v.s))box=v}catch(e){}
  function el(tag,parent,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;parent.appendChild(n);return n}
  var win=el('div',document.body);win.id='refwin';win.hidden=true;
  var head=el('div',win,'rhead');el('span',head,'','Reference');
  var trace=el('button',head,'','Trace'),shut=el('button',head,'','\u00d7'),pic=el('img',win),grip=el('div',win,'rgrip');
  trace.type=shut.type='button';shut.setAttribute('aria-label','Remove reference');pic.alt='Reference picture';pic.draggable=false;
  function fit(v,lo,hi){return Math.max(lo,Math.min(v,Math.max(lo,hi)))}
  function place(){
    var w=window.innerWidth,h=window.innerHeight,s=fit(box.s,MIN,Math.min(w,h-30));
    var pw=ratio>=1?s:Math.max(MIN,s*ratio),ph=ratio>=1?s/ratio:s;
    win.style.width=pw+'px';pic.style.height=ph+'px';
    win.style.left=fit(box.x,0,w-pw)+'px';win.style.top=fit(box.y,0,h-ph-30)+'px';
  }
  trace.onclick=function(){window.refTrace=!window.refTrace;trace.className=window.refTrace?'on':'';try{localStorage.setItem('pixel-editor-ref-trace',window.refTrace?'1':'0')}catch(e){}render()};
  shut.onclick=function(){$('refB').click()};
  win.addEventListener('pointerdown',function(e){
    if(drag||e.button||e.target.tagName==='BUTTON')return;
    e.preventDefault();
    var r=win.getBoundingClientRect();
    drag={id:e.pointerId,size:e.target===grip,px:e.clientX,py:e.clientY,x:r.left,y:r.top,s:Math.max(r.width,pic.offsetHeight)};
    win.setPointerCapture(e.pointerId);
  });
  win.addEventListener('pointermove',function(e){
    if(!drag||e.pointerId!==drag.id)return;
    var dx=e.clientX-drag.px,dy=e.clientY-drag.py;
    box=drag.size?{x:drag.x,y:drag.y,s:Math.max(MIN,drag.s+Math.max(dx,dy))}:{x:drag.x+dx,y:drag.y+dy,s:box.s};
    place();
  });
  function end(){if(!drag)return;drag=null;try{localStorage.setItem(KEY,JSON.stringify(box))}catch(e){}}
  win.addEventListener('pointerup',end);win.addEventListener('pointercancel',end);
  window.showRef=function(img){ratio=img.width/img.height;pic.src=img.src;win.hidden=false;place()};
  window.hideRef=function(){win.hidden=true;window.refTrace=false;trace.className=''};
  window.addEventListener('resize',function(){if(!win.hidden)place()});
  GUIDE[1][1].push(['Reference window','Draw menu or the bar under the canvas: Reference image. Drag to move, drag the corner to resize, Trace overlays it on the canvas.']);
})();
