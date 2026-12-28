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

  // Every tool that works by dragging. Window capture, because Move stops the event before the canvas.
  var DRAGS=/^(Pencil|Eraser|Dither|Shade|Line|Rect|Ellipse|Select|Lasso|Move)$/;
  window.addEventListener('pointerdown',function(e){
    at={x:e.clientX,y:e.clientY};
    if(down){  // The second tap only lifts the brush or drops what is held.
      if(e.target===view){e.preventDefault();e.stopImmediatePropagation()}
      end();return;
    }
    from=at;
    if(on&&e.target===view&&!timer&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&e.button===0&&e.pointerType!=='touch'&&DRAGS.test(tool))mark(true);
  },true);
  // Hold back the release that follows the first tap, so the stroke stays open.
  window.addEventListener('pointerup',function(e){
    if(!down||!e.isTrusted)return;
    if(Math.abs(e.clientX-from.x)+Math.abs(e.clientY-from.y)>6){mark(false);return}  // it was a drag
    e.stopImmediatePropagation();
    view.style.outline='3px solid var(--sel)';  // only after a real tap, so drags do not flash it
  },true);
  window.addEventListener('pointermove',function(e){if(e.target===view)at={x:e.clientX,y:e.clientY}},true);
  // Leaving the canvas, or the browser cancelling the gesture, lifts the brush.
  view.addEventListener('pointerleave',end);
  view.addEventListener('pointercancel',function(){mark(false)});
  window.addEventListener('keydown',function(e){
    var typing=/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]');
    if(e.key!=='Shift')end();
    if(e.key.toLowerCase()==='u'&&!typing&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat)flip();
  },true);
  GUIDE[0][1].push(['Tap draw','Press U or the Tap draw button. Tap once to start, move, then tap again to finish. Works with every drag tool, including Select, Lasso and Move.']);
})();
