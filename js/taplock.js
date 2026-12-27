// Tap draw: tap once to put the brush down, move without holding anything, tap again to lift.
// A normal press and drag still works while it is on.
(function(){
  var KEY='pixel-editor-tapdraw',on=false,down=false,from=null,at=null;
  try{on=localStorage.getItem(KEY)==='1'}catch(e){}
  var b=document.createElement('button');b.type='button';b.id='tapDraw';b.textContent='Tap draw';
  b.title='Tap to start a stroke, tap again to stop (U)';
  b.style.flex='none';b.style.marginRight='4px';
  var bar=$('fxbar');bar.insertBefore(b,bar.firstChild);
  function show(){b.className=on?'on':'';b.setAttribute('aria-pressed',on)}
  // A colored outline shows that the brush is down.
  function mark(v){down=v;if(!v)view.style.outline=''}
  function end(){
    if(!down)return;
    mark(false);
    view.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,button:0,pointerType:'mouse',clientX:at.x,clientY:at.y}));
  }
  function flip(){end();on=!on;show();try{localStorage.setItem(KEY,on?'1':'0')}catch(e){}}
  b.onclick=flip;show();

  view.addEventListener('pointerdown',function(e){
    from=at={x:e.clientX,y:e.clientY};
    if(on&&start&&e.button===0&&e.pointerType!=='touch'&&/^(Pencil|Eraser|Shade|Line|Rect|Ellipse)$/.test(tool))mark(true);
  });
  // The second tap only lifts the brush.
  window.addEventListener('pointerdown',function(e){
    if(!down)return;
    at={x:e.clientX,y:e.clientY};
    if(e.target===view){e.preventDefault();e.stopImmediatePropagation()}
    end();
  },true);
  // Hold back the release that follows the first tap, so the stroke stays open.
  window.addEventListener('pointerup',function(e){
    if(!down||!e.isTrusted)return;
    if(Math.abs(e.clientX-from.x)+Math.abs(e.clientY-from.y)>6){mark(false);return}  // it was a drag
    e.stopImmediatePropagation();
    view.style.outline='3px solid var(--sel)';  // only after a real tap, so drags do not flash it
  },true);
  view.addEventListener('pointermove',function(e){at={x:e.clientX,y:e.clientY}});
  // Leaving the canvas, or the browser cancelling the gesture, lifts the brush.
  view.addEventListener('pointerleave',end);
  view.addEventListener('pointercancel',function(){mark(false)});
  window.addEventListener('keydown',function(e){
    var typing=/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]');
    if(e.key!=='Shift')end();
    if(e.key.toLowerCase()==='u'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat)flip();
  },true);
  GUIDE[0][1].push(['Tap draw','Press U or the Tap draw button. Tap once to put the brush down, move, then tap again to lift.']);
})();
