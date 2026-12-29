function stop(){clearTimeout(timer);timer=null}
$('add').onclick=function(){stop();save();frames.splice(cur+1,0,frames[cur].map(copy));fixTags(cur+1,true);cur++;ui()};
$('del').onclick=function(){if(frames.length<2)return;stop();save();frames.splice(cur,1);fixTags(cur,false);cur=Math.min(cur,frames.length-1);ui()};
$('addL').onclick=function(){
  stop();save();var num=1;while(layers.some(function(l){return l.name==='Layer '+num}))num++;
  layers.splice(layer+1,0,{name:'Layer '+num,show:true});layer++;
  frames.forEach(function(f){f.splice(layer,0,blank())});ui();
};
$('delL').onclick=function(){
  if(layers.length<2)return;stop();save();layers.splice(layer,1);
  frames.forEach(function(f){f.splice(layer,1)});layer=Math.min(layer,layers.length-1);ui();
};
$('onion').onclick=function(){onion=!onion;ui()};
$('play').onclick=function(){
  if(timer)stop();else{shown=0;(function tick(){
    timer=setTimeout(function(){shown=(shown+1)%frames.length;render();tick()},1000*holdOf(frames[shown%frames.length])/$('fps').value);
  })()}
  ui();
};
function sheetScale(){return Math.max(1,Math.min(+$('scale').value,Math.floor(16384/(CW*frames.length))))}
function big(c,s){var k=s||+$('scale').value,d=document.createElement('canvas');d.width=c.width*k;d.height=c.height*k;var x=d.getContext('2d');x.imageSmoothingEnabled=false;x.drawImage(c,0,0,d.width,d.height);return d}
function download(canvas,name){
  canvas.toBlob(function(blob){
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;
    document.body.appendChild(a);a.click();a.remove();
    setTimeout(function(){URL.revokeObjectURL(a.href)},1000);
  });
}
$('png').onclick=function(){var c=blank();paint(c.getContext('2d'),cur,1);download(big(c),'sprite.png')};
$('sheet').onclick=function(){
  var c=document.createElement('canvas');c.width=CW*frames.length;c.height=CH;
  var x=c.getContext('2d');
  frames.forEach(function(_,i){var one=blank();paint(one.getContext('2d'),i,1);x.drawImage(one,i*CW,0)});
  download(big(c,sheetScale()),'sheet.png');
};
function goFrame(d){cur=(cur+d+frames.length)%frames.length;ui()}
function goLayer(d){layer=Math.max(0,Math.min(layers.length-1,layer+d));ui()}
document.onkeydown=function(e){
  if(/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
  var k=e.key.toLowerCase(),used=true;
  if(start){e.preventDefault();return}
  if(e.altKey)return;
  if(k==='enter'&&sel){e.preventDefault();sel=null;ui();return}
  if(e.ctrlKey||e.metaKey){
    if(k==='z')e.shiftKey?step(redo,undo):step(undo,redo);
    else if(k==='y')step(redo,undo);
    else if(k==='c')copySel();
    else if(k==='x'){copySel();clearSel()}
    else if(k==='v')paste();
    else if(k==='s')$('saveFile').click();
    else if(k==='o')$('openFile').click();
    else if(k==='a'){sel={x:0,y:0,w:CW,h:CH};tool='Select';ui()}
    else if(k==='d'){sel=null;ui()}
    else if(k==='='||k==='+')setZoom(zoom*2);
    else if(k==='-')setZoom(zoom/2);
    else if(k==='0')setZoom(1);
    else used=false;
  }else{
    var t={b:'Pencil',e:'Eraser',g:'Fill',l:'Line',i:'Picker',m:'Select',w:'Wand',r:'Rect',c:'Ellipse',p:'Pan'}[k],
    move={arrowleft:[-1,0],arrowright:[1,0],arrowup:[0,-1],arrowdown:[0,1]}[k],
    n='1234567890-='.indexOf(k);
    if(t){tool=t;ui()}
    else if(move){if(sel)nudge(move[0],move[1]);else if(move[0])goFrame(move[0]);else goLayer(-move[1])}
    else if(k===',')goFrame(-1);
    else if(k==='.')goFrame(1);
    else if(n>=0){var w=document.querySelectorAll('.sw')[n];if(w)w.click()}
    else if(k==='delete'||k==='backspace')clearSel();
    else if(k==='escape'){sel=null;$('help').hidden=true;render()}
    else if(k===' ')$('play').click();
    else if(k==='o')$('onion').click();
    else if(k==='x')$('mirror').click();
    else if(k==='z')setZoom(e.shiftKey?zoom/2:zoom*2);
    else if(k==='n')$(e.shiftKey?'addL':'add').click();
    else if(k==='h')$('nav').click();
    else if(k==='?')$('keys').click();
    else used=false;
  }
  if(used)e.preventDefault();
};
$('keys').onclick=function(){$('help').hidden=!$('help').hidden};
$('nav').onclick=function(){var n=$('frames');n.hidden=!n.hidden;this.className=n.hidden?'':'on';paintBar();fit()};
window.onresize=window.onload=fit;
setColor(color);
$('mirror').onclick=function(){mirror=!mirror;this.className=mirror?'on':'';paintBar()};
$('zin').onclick=function(){setZoom(zoom*2)};$('zout').onclick=function(){setZoom(zoom/2)};
$('wrap').addEventListener('wheel',function(e){if(e.ctrlKey){e.preventDefault();setZoom(zoom*Math.exp(-Math.max(-25,Math.min(25,e.deltaY))*.01),e.clientX,e.clientY)}},{passive:false});
$('saveFile').onclick=function(){
  var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([pack()],{type:'application/json'}));a.download='sprite.json';
  document.body.appendChild(a);a.click();a.remove();
};
$('openFile').onclick=function(){$('file').click()};
$('file').onchange=function(){
  var f=this.files[0];this.value='';if(!f)return;
  var read=new FileReader(),no=function(){dlg({title:'Cannot open file',text:'That file is not a project saved by this editor.',cancel:null})};
  read.onload=function(){unpack(read.result,function(apply){stop();save();apply()},no)};
  read.readAsText(f);
};
window.addEventListener('beforeunload',store);
// Number boxes, sliders and menus keep focus after use, which would block shortcuts. Hand the keys back.
(function(){
  function kind(t){return t.tagName==='INPUT'?(t.id==='fps'?'number':t.type):''}
  window.addEventListener('keydown',function(e){
    var t=e.target,k=kind(t),one=e.key.length===1&&e.key!==' ';
    if(document.querySelector('dialog[open]'))return;
    // Number boxes keep digits and arrows; sliders only need arrows.
    var pass=k==='number'?one&&!/[0-9.\-]/.test(e.key):k==='range'||k==='checkbox'?one:false;
    if((k==='number'||k==='range')&&(e.key==='Enter'||e.key==='Escape'))t.blur();
    if(!pass)return;
    e.preventDefault();e.stopImmediatePropagation();t.blur();
    document.body.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,code:e.code,ctrlKey:e.ctrlKey,metaKey:e.metaKey,shiftKey:e.shiftKey,altKey:e.altKey,repeat:e.repeat,bubbles:true,cancelable:true}));
  },true);
  // After a mouse or touch adjustment, let go of the control right away.
  document.addEventListener('pointerup',function(e){if(kind(e.target)==='range'||kind(e.target)==='checkbox')setTimeout(function(){e.target.blur()},0)});
  document.addEventListener('change',function(e){if(e.target.tagName==='SELECT')e.target.blur()});
})();
