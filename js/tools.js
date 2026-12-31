// Saved steps are never drawn on directly: undo hands out fresh copies.
function shot(c){
  var s=c.shot;
  if(!s||c.shotVer!==(c.ver|0)||s.hold!==c.hold||s.link!==c.link){s=copy(c);c.shot=s;c.shotVer=c.ver|0}
  return s;
}
function live(s){var c=copy(s);c.shot=s;c.shotVer=c.ver|0;return c}
function trimUndo(){
  var bytes=0,had=new Set();
  for(var i=undo.length-1;i>=0;i--){
    undo[i].list.forEach(function(f){f.forEach(function(c){if(!had.has(c)){had.add(c);bytes+=c.width*c.height*4}})});
    if(bytes>2e8&&undo.length-i>3){undo.splice(0,i);return}
  }
}
function snap(){return {w:CW,h:CH,list:frames.map(function(f){var a=f.map(shot);a.fid=f.fid;return a}),tags:tags.map(function(t){return {name:t.name,a:t.a,b:t.b,dir:t.dir}}),layers:layers.map(function(l){return {id:l.id,name:l.name,show:l.show,op:l.op,blend:l.blend,clip:l.clip,locked:l.locked,group:l.group}}),cur:cur,layer:layer,slices:slices.map(function(s){return Object.assign({},s)})}}
function save(){if(sel)sel.f=null;undo.push(snap());if(undo.length>50)undo.shift();redo=[];strokes++;trimUndo()}
function step(from,to){
  if(!from.length||start)return;
  stop();sel=null;to.push(snap());var s=from.pop();setSize(s.w,s.h);frames=s.list.map(function(f){var a=f.map(live);a.fid=f.fid;return a});layers=s.layers;tags=s.tags||[];slices=s.slices||[];cur=s.cur;layer=s.layer;ui();
}
function dot(x,y){
  var n=+$('brush').value,o=n>>1;
  for(var j=0;j<n;j++)for(var i=0;i<n;i++)if(brushHit(i,j,n)){var a=x-o+i;plot(a,y-o+j);if(mirror)plot(CW-1-a,y-o+j)}
}
function plot(x,y){
  var c=cel();
  if(tool==='Eraser')c.clearRect(x,y,1,1);else{c.fillStyle=color;c.fillRect(x,y,1,1)}
}
function line(a,b){
  var x=a.x,y=a.y,dx=Math.abs(b.x-x),dy=-Math.abs(b.y-y),sx=x<b.x?1:-1,sy=y<b.y?1:-1,e=dx+dy;
  for(;;){dot(x,y);if(x===b.x&&y===b.y)break;var e2=2*e;if(e2>=dy){e+=dy;x+=sx}if(e2<=dx){e+=dx;y+=sy}}
}
function shape(a,b,round,solid){
  var x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),y0=Math.min(a.y,b.y),y1=Math.max(a.y,b.y),rx=(x1-x0+1)/2,ry=(y1-y0+1)/2;
  function inn(x,y){if(x<x0||x>x1||y<y0||y>y1)return false;if(!round)return true;var u=(x-x0+.5-rx)/rx,v=(y-y0+.5-ry)/ry;return u*u+v*v<=1}
  for(var y=y0;y<=y1;y++)for(var x=x0;x<=x1;x++)
    if(inn(x,y)&&(solid||!inn(x-1,y)||!inn(x+1,y)||!inn(x,y-1)||!inn(x,y+1)))dot(x,y);
}
function hex(d,i){return '#'+[0,1,2].map(function(k){return ('0'+d[i+k].toString(16)).slice(-2)}).join('')}
// Allows for tiny read-back differences (some privacy extensions add noise to canvas reads).
function near(d,i,t){
  if(d[i+3]<=3&&t[3]<=3)return true;
  for(var k=0;k<4;k++)if(Math.abs(d[i+k]-t[k])>3)return false;
  return true;
}
function fill(p){
  var c=cel(),d=c.getImageData(0,0,CW,CH).data,s=(p.y*CW+p.x)*4,t=[d[s],d[s+1],d[s+2],d[s+3]];
  var seen=new Uint8Array(CW*CH),todo=[p.y*CW+p.x];
  c.fillStyle=color;
  function add(j){if(!seen[j]){seen[j]=1;if(near(d,j*4,t))todo.push(j)}}
  seen[todo[0]]=1;
  while(todo.length){
    var i=todo.pop(),x=i%CW;
    c.fillRect(x,(i-x)/CW,1,1);
    if(x)add(i-1);if(x<CW-1)add(i+1);
    if(i>=CW)add(i-CW);if(i<CW*(CH-1))add(i+CW);
  }
}
function part(){
  var c=document.createElement('canvas');c.width=sel.w;c.height=sel.h;var x=c.getContext('2d');x.drawImage(frames[cur][layer],-sel.x,-sel.y);
  if(sel.mask){var im=x.getImageData(0,0,sel.w,sel.h);for(var i=0;i<sel.mask.length;i++)if(!sel.mask[i])im.data[i*4+3]=0;x.putImageData(im,0,0)}
  return c}
function erase(c){
  var x=c.getContext('2d');
  if(!sel.mask){x.clearRect(sel.x,sel.y,sel.w,sel.h);return}
  for(var i=0;i<sel.mask.length;i++)if(sel.mask[i])x.clearRect(sel.x+i%sel.w,sel.y+Math.floor(i/sel.w),1,1)}
function lift(){
  var c=frames[cur][layer];
  if(sel.f&&sel.f.cel===c)return sel.f;
  var base=copy(c);erase(base);return {cel:c,base:base,pix:part()};
}
function place(f,x,y){
  var c=cel();c.clearRect(0,0,CW,CH);c.drawImage(f.base,0,0);c.drawImage(f.pix,x,y);
  sel={x:x,y:y,w:sel.w,h:sel.h,f:f,mask:sel.mask};
}
function inside(p){return sel&&p.x>=sel.x&&p.y>=sel.y&&p.x<sel.x+sel.w&&p.y<sel.y+sel.h}
function nudge(dx,dy){var f=lift();save();place(f,sel.x+dx,sel.y+dy);ui()}
function copySel(){if(sel)clip={pix:part(),x:sel.x,y:sel.y}}
function clearSel(){if(sel){save();erase(frames[cur][layer]);ui()}}
function paste(){
  if(!clip)return;
  save();sel={x:clip.x,y:clip.y,w:clip.pix.width,h:clip.pix.height};
  place({cel:frames[cur][layer],base:copy(frames[cur][layer]),pix:clip.pix},clip.x,clip.y);tool='Select';ui();
}
function pos(e){
  var r=view.getBoundingClientRect();
  function f(v,size,n){return Math.max(0,Math.min(n-1,Math.floor((v-2)/(size-4)*n)))}
  return {x:f(e.clientX-r.left,r.width,CW),y:f(e.clientY-r.top,r.height,CH)};
}
function setColor(c){color=c;$('color').style.background=c;Array.prototype.forEach.call(document.querySelectorAll('.sw'),function(b){b.className=b.title===c?'sw on':'sw'})}

view.onpointerdown=function(e){
  if(timer||start||e.button!==0)return;
  if(tool==='Pan'){view.setPointerCapture(e.pointerId);var w=$('wrap');grab={x:e.clientX+w.scrollLeft,y:e.clientY+w.scrollTop};return}
  var p=pos(e);
  if(tool==='Wand'){wandAt(p);render();return}
  if(tool==='Picker'){var d=cel().getImageData(p.x,p.y,1,1).data;if(d[3]){setColor(hex(d,0));readColor();drawPicker()}return}
  if(tool==='Select'){
    view.setPointerCapture(e.pointerId);start=p;
    if(inside(p))drag0={x:sel.x,y:sel.y,f:null};
    else{drag0=null;sel={x:p.x,y:p.y,w:1,h:1}}
    render();return;
  }
  save();view.setPointerCapture(e.pointerId);
  if(tool==='Fill'){fill(p);ui();return}
  start=last=p;before=copy(frames[cur][layer]);dot(p.x,p.y);render();
};
view.onpointermove=function(e){
  if(grab){$('wrap').scrollLeft=grab.x-e.clientX;$('wrap').scrollTop=grab.y-e.clientY;return}
  if(!start)return;
  var p=pos(e);
  if(tool==='Select'){
    if(drag0){
      var dx=p.x-start.x,dy=p.y-start.y;
      if(!drag0.f){if(!dx&&!dy)return;var f=lift();save();drag0.f=f}
      place(drag0.f,drag0.x+dx,drag0.y+dy);
    }else sel={x:Math.min(start.x,p.x),y:Math.min(start.y,p.y),w:Math.abs(p.x-start.x)+1,h:Math.abs(p.y-start.y)+1};
    render();return;
  }
  if(tool==='Line'||tool==='Rect'||tool==='Ellipse'){
    var c=cel();c.clearRect(0,0,CW,CH);c.drawImage(before,0,0);
    if(tool==='Line')line(start,p);else shape(start,p,tool==='Ellipse',e.shiftKey);
  }
  else if(p.x!==last.x||p.y!==last.y)line(last,p);
  last=p;render();
};
view.onpointerup=view.onpointercancel=function(){grab=null;if(start){start=null;ui()}};

['Pencil','Eraser','Fill','Line','Rect','Ellipse','Picker','Select','Wand','Pan'].forEach(function(t){button($('tools'),t,function(){tool=t;ui()})});
button($('tools'),'Undo',function(){step(undo,redo)});
button($('tools'),'Redo',function(){step(redo,undo)});
['#000000','#45455c','#a3a7c2','#ffffff',
'#1d2b53','#2456a6','#29adff','#a8e6ff',
'#0b4a3a','#008751','#00e436','#c2ff8a',
'#ab5236','#ffa300','#ffec27','#fff6b0',
'#5c1a2e','#b8002e','#ff004d','#ff8a7a',
'#3d1f54','#7e2553','#ff77a8','#ffccaa'].forEach(function(c){
  var b=button($('pal'),'',function(){setColor(c);readColor();drawPicker()});b.className='sw';b.title=c;b.style.background=c;b.setAttribute('aria-label',c);
});

// Hand tool: drag the canvas anywhere, even when it fits on screen. Double-click to center it again.
(function(){
  var w=$('wrap'),x=0,y=0,from=null,KEY='pixel-editor-view';
  try{var at=JSON.parse(localStorage.getItem(KEY));if(at&&isFinite(at.x)&&isFinite(at.y)){x=at.x;y=at.y}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify({x:x,y:y}))}catch(e){}}
  // Bring a saved position back in sight if the window is now smaller.
  window.addEventListener('load',function(){
    place();var v=view.getBoundingClientRect(),r=w.getBoundingClientRect();
    x+=keep(0,v.left,v.right,r.left,r.right);y+=keep(0,v.top,v.bottom,r.top,r.bottom);place();
  });
  window.panBy=function(dx,dy){var v=view.getBoundingClientRect(),r=w.getBoundingClientRect();x+=keep(dx,v.left,v.right,r.left,r.right);y+=keep(dy,v.top,v.bottom,r.top,r.bottom);place();save()};
  function place(){view.style.position='relative';view.style.left=x+'px';view.style.top=y+'px'}
  // Some of the canvas always stays in sight.
  function keep(move,low,high,a,b){return Math.max(a-high+40,Math.min(move,b-low-40))}
  w.addEventListener('pointerdown',function(e){
    if(tool!=='Pan'||e.button!==0)return;
    e.preventDefault();e.stopImmediatePropagation();w.setPointerCapture(e.pointerId);
    from={x:e.clientX,y:e.clientY};w.classList.add('grabbing');
  },true);
  w.addEventListener('pointermove',function(e){
    if(!from)return;
    var v=view.getBoundingClientRect(),r=w.getBoundingClientRect();
    x+=keep(e.clientX-from.x,v.left,v.right,r.left,r.right);
    y+=keep(e.clientY-from.y,v.top,v.bottom,r.top,r.bottom);
    from={x:e.clientX,y:e.clientY};place();
  });
  ['pointerup','pointercancel','lostpointercapture'].forEach(function(t){w.addEventListener(t,function(){if(from){from=null;w.classList.remove('grabbing');save()}})});
  w.addEventListener('dblclick',function(){if(tool==='Pan'){x=y=0;place();save();w.scrollLeft=(w.scrollWidth-w.clientWidth)/2;w.scrollTop=(w.scrollHeight-w.clientHeight)/2}});
})();
