var h=0,sat=0,val=0;
function hsv(h,s,v){
  return '#'+[5,3,1].map(function(n){var k=(n+h/60)%6;return ('0'+Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16)).slice(-2)}).join('');
}
function readColor(){
  var r=parseInt(color.slice(1,3),16)/255,gr=parseInt(color.slice(3,5),16)/255,b=parseInt(color.slice(5),16)/255;
  var max=Math.max(r,gr,b),d=max-Math.min(r,gr,b);
  val=max;sat=max?d/max:0;
  if(d)h=60*(max===r?((gr-b)/d+6)%6:max===gr?(b-r)/d+2:(r-gr)/d+4);
}
function drawPicker(){
  var a=$('sv').getContext('2d'),b=$('hue').getContext('2d');
  for(var x=0;x<32;x++){
    for(var y=0;y<32;y++){a.fillStyle=hsv(h,x/31,1-y/31);a.fillRect(x,y,1,1)}
    b.fillStyle=hsv(x*360/32,1,1);b.fillRect(x,0,1,1);
  }
  // Same 3px inset as drag() uses, so the cursor sits under the pointer.
  function at(v){return 'calc(3px + (100% - 6px) * '+v+')'}
  svMark.style.left=at(sat);svMark.style.top=at(1-val);hueMark.style.left=at(h/360);
}
// Cursors are elements over the canvases, so they stay crisp and whole at the edges.
function marker(id){
  var box=document.createElement('div'),m=document.createElement('i'),c=$(id);
  box.className='pkbox';c.parentNode.insertBefore(box,c);box.appendChild(c);box.appendChild(m);m.className='pkmark';return m;
}
var pkTip=document.createElement('div');pkTip.id='pktip';pkTip.hidden=true;document.body.appendChild(pkTip);
var svMark=marker('sv'),hueMark=marker('hue');hueMark.style.top='50%';
function drag(el,fn){
  function move(e){
    var r=el.getBoundingClientRect();
    function f(v,size){return Math.max(0,Math.min(1,(v-3)/(size-6)))}
    fn(f(e.clientX-r.left,r.width),f(e.clientY-r.top,r.height));
    setColor(hsv(h,sat,val));drawPicker();
  }
  // On touch a finger hides the cursor, so also show the color above the picker.
  function tip(e){if(e.pointerType!=='touch')return;var b=$('pktip'),r=$('picker').getBoundingClientRect();b.hidden=false;b.style.background=color;b.style.left=r.left+8+'px';b.style.top=r.top-72+'px'}
  function end(){$('pktip').hidden=true}
  el.onpointerdown=function(e){el.setPointerCapture(e.pointerId);move(e);tip(e)};
  el.onpointermove=function(e){if(e.buttons){move(e);tip(e)}};
  el.onpointerup=el.onpointercancel=end;
}
drag($('sv'),function(x,y){sat=x;val=1-y});
drag($('hue'),function(x){h=Math.min(359,x*360)});
$('color').onclick=function(){var p=$('picker');p.hidden=!p.hidden;document.body.classList.toggle('pk',!p.hidden);readColor();drawPicker();fit()};
