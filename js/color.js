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
// Second picker mode: hue, saturation and brightness sliders. The choice is remembered.
(function(){
  var picker=$('picker'),KEY='pixel-editor-picker',mode='square';
  try{if(localStorage.getItem(KEY)==='sliders')mode='sliders'}catch(e){}
  var bar=document.createElement('div');bar.id='pkmode';picker.insertBefore(bar,picker.firstChild);
  var tabs=['square','sliders'].map(function(m){
    var b=document.createElement('button');b.type='button';b.textContent=m==='square'?'Square':'Sliders';bar.appendChild(b);
    b.onclick=function(){mode=m;try{localStorage.setItem(KEY,m)}catch(e){}show();drawPicker()};return b;
  });
  var box=document.createElement('div');box.id='hsb';picker.appendChild(box);
  var rows=[['Hue',359],['Saturation',100],['Brightness',100]].map(function(d,i){
    var l=document.createElement('div'),out=document.createElement('input'),r=document.createElement('input');
    l.className='hsbrow';out.type='number';out.min=0;out.max=d[1];out.setAttribute('aria-label',d[0]+' value');r.setAttribute('aria-label',d[0]);
    l.textContent=d[0];l.appendChild(out);r.type='range';r.min=0;r.max=d[1];l.appendChild(r);box.appendChild(l);
    function apply(v){if(i===0)h=v;else if(i===1)sat=v/100;else val=v/100;setColor(hsv(h,sat,val));drawPicker()}
    r.oninput=function(){apply(+r.value)};
    // Typed values apply as you go; out-of-range ones are clamped.
    out.oninput=function(){if(out.value!=='')apply(Math.max(0,Math.min(d[1],Math.round(+out.value))))};
    out.onblur=function(){sync()};
    // Typing must not trigger tool or palette shortcuts.
    out.onkeydown=function(e){e.stopPropagation();if(e.key==='Enter')out.blur()};
    // Arrow keys move the slider only, not the selection or frame.
    r.onkeydown=function(e){if(/^(Arrow|Home|End|Page)/.test(e.key))e.stopPropagation()};
    return {r:r,out:out};
  });
  function ramp(el,stops){el.style.setProperty('--ramp','linear-gradient(to right,'+stops.join(',')+')')}
  function sync(){
    [Math.round(h),Math.round(sat*100),Math.round(val*100)].forEach(function(v,i){rows[i].r.value=v;if(document.activeElement!==rows[i].out)rows[i].out.value=v});
    ramp(rows[0].r,[0,60,120,180,240,300,359].map(function(a){return hsv(a,1,1)}));
    ramp(rows[1].r,[hsv(h,0,val),hsv(h,1,val)]);
    ramp(rows[2].r,['#000000',hsv(h,sat,1)]);
  }
  function show(){picker.classList.toggle('sliders',mode==='sliders');tabs.forEach(function(b,i){var on=(i?'sliders':'square')===mode;b.className=on?'on':'';b.setAttribute('aria-pressed',on)})}
  var draw0=drawPicker;drawPicker=function(){draw0();sync()};
  show();
})();
