// Resizable bars. They grow over the canvas, which keeps its size. Double-click an edge to reset.
(function(){
  var KEY='pixel-editor-panels',size={},nav=$('frames');
  try{size=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
  var bars=[
    {id:'top',el:document.querySelector('#top .bar'),prop:'height',edge:'bottom'},
    {id:'left',el:$('pal'),prop:'width',edge:'right'},
    {id:'right',el:$('tools'),prop:'width',edge:'left'},
    {id:'bottom',el:nav,prop:'height',edge:'top'}
  ];
  function mob(){return document.body.classList.contains('mob')}
  function set(el,prop,v){if(!el)return;if(document.body.classList.contains('float')&&/^(wrap|frames|fxbar)$/.test(el.id))v=0;if(v)el.style.setProperty(prop,v+'px','important');else el.style.removeProperty(prop)}
  // Smallest size that still fits what is inside the bar, so nothing gets squashed or cut off.
  function minSize(b){
    var el=b.el,s=getComputedStyle(el),wide=b.prop==='width';
    function n(k){return parseFloat(s[k])||0}
    var edges=wide?n('paddingLeft')+n('paddingRight')+n('borderLeftWidth')+n('borderRightWidth')
                  :n('paddingTop')+n('paddingBottom')+n('borderTopWidth')+n('borderBottomWidth');
    // Room for a scrollbar, where the browser draws one that takes up space.
    var bar=wide?el.offsetWidth-el.clientWidth-n('borderLeftWidth')-n('borderRightWidth')
                :el.offsetHeight-el.clientHeight-n('borderTopWidth')-n('borderBottomWidth');
    bar=Math.max(0,Math.round(bar)||0);
    if(b.id==='left')return Math.ceil(Math.max(120,4*22+3*n('columnGap')+edges+bar));   // swatches and palette buttons
    if(b.id==='bottom'){
      // The buttons, then the frame numbers and the first layer in full.
      var rows=[].slice.call($('grid').querySelectorAll('tr'),0,3),h=rows.reduce(function(t,r){return t+r.offsetHeight},0);
      return Math.ceil($('tl').offsetHeight+Math.max(56,h+2)+edges);
    }
    var big=0;
    [].forEach.call(el.children,function(c){big=Math.max(big,wide?c.offsetWidth:c.offsetHeight)});
    return Math.ceil(big+edges+bar);
  }
  // Largest size: 60% of the window, and side bars always leave some canvas showing.
  function maxSize(b){
    var wide=b.prop==='width',max=(wide?window.innerWidth:window.innerHeight)*.6;
    if(wide)max=Math.min(max,window.innerWidth-$(b.id==='left'?'tools':'pal').offsetWidth-200);
    return Math.floor(max);
  }
  function clamp(b,v){var min=minSize(b);return Math.max(min,Math.min(v,maxSize(b)))}
  function apply(b){
    // With the layers grid closed the bottom bar is just its buttons; the saved height waits until it reopens.
    var closed=b.id==='bottom'&&document.body.classList.contains('notl');
    var v=mob()||closed?0:size[b.id];
    if(v)v=clamp(b,v);
    if(b.id==='bottom'){
      // The canvas keeps making room for the bar's natural height only.
      if(v&&!nav.dataset.base&&!nav.hidden)nav.dataset.base=nav.offsetHeight;
      if(!v)delete nav.dataset.base;
      set(b.el,'max-height',v);
    }
    set(b.el,b.prop,v);
    b.el.classList.toggle('sized',!!v);
  }
  // Move the other bars out of the way so no controls end up hidden. The canvas is left alone.
  function dock(){
    var on=!mob(),top=bars[0].el,low=on&&size.top?top.getBoundingClientRect().bottom:0;
    // The side bars start level with the tabs, which sit between them, so no gap is left above.
    [$('tabs'),$('pal'),$('tools')].forEach(function(el){set(el,'top',low)});
    var l=on&&size.left?$('pal').offsetWidth:0,r=on&&size.right?$('tools').offsetWidth:0;
    // The picker keeps the left bar's width, and the sprite tabs start beside it.
    set($('picker'),'width',l);
    var tabs=$('tabs'),w=$('wrap');
    if(l){set(tabs,'left',l);set(tabs,'width',Math.max(40,w.offsetLeft+w.offsetWidth-l))}
    else if(tabs.dataset.moved){tabs.style.removeProperty('left');tabs.style.removeProperty('width');tabs.style.left=w.offsetLeft+'px';tabs.style.width=w.offsetWidth+'px'}
    tabs.dataset.moved=l?'1':'';
    [nav,$('fxbar')].forEach(function(el){set(el,'left',l);set(el,'right',r)});
    // The bar under the canvas lines up with the canvas area, not with the palette of another layout.
    if(on&&!l&&$('fxbar')&&!document.body.classList.contains('float'))$('fxbar').style.setProperty('left',w.offsetLeft+'px','important');
  }
  function place(){
    dock();
    bars.forEach(function(b){
      var r=b.el.getBoundingClientRect(),h=b.grip;
      h.hidden=mob()||!r.width||!r.height||(b.id==='bottom'&&document.body.classList.contains('notl'));
      if(b.prop==='width'){h.style.left=(r[b.edge]-4)+'px';h.style.top=r.top+'px';h.style.height=r.height+'px';h.style.width='8px'}
      else{h.style.top=(r[b.edge]-4)+'px';h.style.left=r.left+'px';h.style.width=r.width+'px';h.style.height='8px'}
    });
  }
  function all(){bars.forEach(apply);fit();place()}
  function keep(){try{localStorage.setItem(KEY,JSON.stringify(size))}catch(e){}}
  bars.forEach(function(b){
    var h=document.createElement('div'),drag=null;h.className='grip '+b.prop;h.title='Drag to resize, double-click to reset';document.body.appendChild(h);b.grip=h;
    h.addEventListener('pointerdown',function(e){
      if(e.button)return;e.preventDefault();h.setPointerCapture(e.pointerId);
      var r=b.el.getBoundingClientRect();drag={x:e.clientX,y:e.clientY,s:r[b.prop]};h.classList.add('on');
    });
    h.addEventListener('pointermove',function(e){
      if(!drag)return;
      var d=b.prop==='width'?e.clientX-drag.x:e.clientY-drag.y;
      if(b.edge==='left'||b.edge==='top')d=-d;
      var want=Math.round(drag.s+d),v=clamp(b,want);
      // The handle changes color when the bar can't go any further.
      h.classList.toggle('limit',v!==want);
      size[b.id]=v;apply(b);fit();place();
    });
    function end(){if(drag){drag=null;h.classList.remove('on','limit');keep()}}
    h.addEventListener('pointerup',end);h.addEventListener('pointercancel',end);
    h.addEventListener('dblclick',function(){delete size[b.id];keep();all()});
  });
  window.addEventListener('resize',all);window.addEventListener('load',all);
  var wasClosed=document.body.classList.contains('notl');
  document.addEventListener('click',function(){setTimeout(function(){
    var closed=document.body.classList.contains('notl');
    if(closed!==wasClosed){wasClosed=closed;all()}else place();
  },0)});
  if(window.ResizeObserver){var ro=new ResizeObserver(place);bars.forEach(function(b){ro.observe(b.el)})}
  GUIDE[0][1].push(['Resize the bars','Drag the inner edge of the top, side or bottom bar. They cover the canvas instead of shrinking it. Double-click an edge to reset.']);
  all();
})();
