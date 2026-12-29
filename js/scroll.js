// Pixel scrollbars drawn over anything that can scroll. They take no space, so tight toolbars keep their size.
// They show only while scrolling or dragging them, then hide.
(function(){
  var bars=[],LINGER=900;
  var st=document.createElement('style');
  st.textContent='*{scrollbar-width:none}::-webkit-scrollbar{display:none}'+
    '.sb{position:fixed;z-index:200;touch-action:none;cursor:pointer;background:#6fd3a0;border:1px solid #10251b;box-sizing:border-box;box-shadow:inset 2px 2px #b6f0d2,inset -2px -2px #3c8f68}.sb:active{background:#b6f0d2}'+
    '.sbt{position:fixed;z-index:199;pointer-events:none;background:#10161a;opacity:.75}';
  document.head.appendChild(st);
  function make(el,axis){
    var t=document.createElement('div'),r=document.createElement('div'),b={el:el,x:axis==='x',t:t,r:r,ratio:1,until:0,timer:0,held:false},from=null;
    b.last=b.x?el.scrollLeft:el.scrollTop;
    r.className='sbt';t.className='sb';t.setAttribute('aria-hidden','true');
    t.onpointerdown=function(e){e.preventDefault();e.stopPropagation();t.setPointerCapture(e.pointerId);b.held=true;from={p:b.x?e.clientX:e.clientY,s:b.x?el.scrollLeft:el.scrollTop}};
    t.onpointermove=function(e){
      if(!from)return;
      var v=from.s+((b.x?e.clientX:e.clientY)-from.p)*b.ratio;
      if(b.x)el.scrollLeft=v;else el.scrollTop=v;
    };
    t.onpointerup=t.onpointercancel=function(){from=null;b.held=false;wake(b)};
    bars.push(b);place(b);
  }
  // Keep one bar visible for a moment.
  function wake(b){
    b.until=Date.now()+LINGER;clearTimeout(b.timer);
    b.timer=setTimeout(function(){place(b)},LINGER+20);
  }
  function place(b){
    var el=b.el,x=b.x,view=x?el.clientWidth:el.clientHeight,all=x?el.scrollWidth:el.scrollHeight;
    var r=el.getBoundingClientRect(),hit=r.width&&document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    // Hide when nothing overflows, or when something else covers the element.
    if(!((b.held||Date.now()<b.until)&&all>view+1&&view>20&&hit&&(el===hit||el.contains(hit)))){b.t.style.display=b.r.style.display='none';return}
    var box=el.closest('dialog')||document.fullscreenElement||document.body;
    if(b.t.parentNode!==box){box.appendChild(b.r);box.appendChild(b.t)}
    var track=view-4,len=Math.max(20,Math.round(track*view/all)),pos=Math.round((x?el.scrollLeft:el.scrollTop)/(all-view)*(track-len));
    b.ratio=(all-view)/Math.max(1,track-len);
    var s=b.t.style;s.display='block';
    s.left=(x?r.left+el.clientLeft+2+pos:r.left+el.clientLeft+el.clientWidth-8)+'px';
    s.top=(x?r.top+el.clientTop+el.clientHeight-8:r.top+el.clientTop+2+pos)+'px';
    s.width=(x?len:8)+'px';s.height=(x?8:len)+'px';
    var q=b.r.style;q.display='block';
    q.left=(x?r.left+el.clientLeft:r.left+el.clientLeft+el.clientWidth-8)+'px';
    q.top=(x?r.top+el.clientTop+el.clientHeight-8:r.top+el.clientTop)+'px';
    q.width=(x?view:8)+'px';q.height=(x?8:view)+'px';
  }
  function has(el,axis){return bars.some(function(b){return b.el===el&&b.x===(axis==='x')})}
  function scan(){
    bars=bars.filter(function(b){if(document.contains(b.el))return true;b.t.remove();b.r.remove();return false});
    Array.prototype.forEach.call(document.body.getElementsByTagName('*'),function(el){
      var x=el.scrollWidth>el.clientWidth+1,y=el.scrollHeight>el.clientHeight+1;
      // The picker palette scrolls without a bar, so no swatch is covered.
      if(!x&&!y||!el.clientWidth||el.className==='fSw')return;
      var c=getComputedStyle(el);
      if(x&&/auto|scroll/.test(c.overflowX)&&!has(el,'x'))make(el,'x');
      if(y&&/auto|scroll/.test(c.overflowY)&&!has(el,'y'))make(el,'y');
    });
    bars.forEach(place);
  }
  // Toolbars that only scroll sideways: the mouse wheel and mouse drag move them. Touch already swipes.
  function row(node){
    for(;node&&node!==document.body;node=node.parentElement){
      if(node.scrollWidth>node.clientWidth+1&&/auto|scroll/.test(getComputedStyle(node).overflowX))
        return node.scrollHeight>node.clientHeight+1?null:node;
    }
    return null;
  }
  document.addEventListener('wheel',function(e){
    if(e.ctrlKey||Math.abs(e.deltaX)>=Math.abs(e.deltaY))return;
    var el=row(e.target);if(!el)return;
    e.preventDefault();el.scrollLeft+=e.deltaY*(e.deltaMode===1?16:1);
  },{passive:false});
  var drag=null,dragged=false;
  document.addEventListener('pointerdown',function(e){
    dragged=false;
    var el=e.pointerType==='mouse'&&e.button===0&&e.target.closest('#fxbar');
    if(el){drag={el:el,x:e.clientX,last:e.clientX};e.preventDefault()}
  },true);
  document.addEventListener('pointermove',function(e){
    if(!drag)return;
    if(!e.buttons){drag=null;return}
    var d=e.clientX-drag.x;
    if(Math.abs(d)>5)dragged=true;
    // Move by each step, so turning back at either end responds at once.
    if(dragged){drag.el.scrollLeft-=e.clientX-drag.last;drag.last=e.clientX}
  },true);
  ['pointerup','pointercancel'].forEach(function(t){document.addEventListener(t,function(){drag=null},true)});
  // A drag must not also press the button it started on.
  document.addEventListener('click',function(e){
    if(dragged&&e.target.closest('#fxbar')){e.preventDefault();e.stopPropagation()}
    dragged=false;
  },true);
  var queued=false;
  function soon(){if(!queued){queued=true;requestAnimationFrame(function(){queued=false;bars.forEach(place)})}}
  // Wake only when the position really changed, so redrawing the layer table does not flash a bar.
  document.addEventListener('scroll',function(e){
    var el=e.target===document?document.documentElement:e.target;
    bars.forEach(function(b){
      if(b.el!==el)return;
      var now=b.x?el.scrollLeft:el.scrollTop;
      if(now!==b.last){b.last=now;wake(b)}
    });
    soon();
  },true);
  window.addEventListener('resize',soon);
  setInterval(function(){if(!document.hidden)scan()},250);
})();
