// Floating layout: drag a bar's edge to resize it. Each edge changes one direction; double-click resets it.
(function(){
  var B=document.body,KEY='pixel-float-sizes',size={};
  if(!$('fTools'))return;
  try{size=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(size))}catch(e){}}
  function clamp(v,lo,hi){return Math.max(lo,Math.min(v,Math.max(lo,hi)))}
  // edges: l, r, t, b. centered: the bar stays in the middle, so it grows on both sides at once.
  // Width that fits every toolbar button on screen: more columns when one is too tall.
  function columns(r){
    var n=Array.prototype.filter.call($('fTools').children,function(c){return c.style.display!=='none'}).length;
    var rows=Math.max(1,Math.floor((innerHeight-r.top-18)/40));
    return Math.min(214,Math.max(54,Math.ceil(n/rows)*40+10));
  }
  var BARS=[
    {id:'fTools',edges:'rb',minW:54,need:columns,maxW:function(){return 214},maxH:function(r){return innerHeight-r.top-8}},
    {id:'fMenu',edges:'r',minW:0,fit:true,maxW:function(){return innerWidth-290}},
    {id:'fCol',edges:'lb',minW:155,maxW:function(){return 300},fillH:true,maxH:function(r){return innerHeight-r.top-8}},
    {id:'frames',edges:'tlr',centered:true,minW:0,fit:true,maxW:function(){return innerWidth-40},maxH:function(r){return r.bottom-8}},
    {id:'fStrip',edges:'lr',centered:true,minW:0,fit:true,maxW:function(){return innerWidth-40}}
  ];
  function put(el,prop,v){el.style.setProperty(prop,v+'px','important')}
  // The width or height a bar's contents need. Scroll positions inside the bar are kept.
  function content(el,prop,cls,on){
    var old=el.style.getPropertyValue(prop),was=el.classList.contains(cls);
    var kept=Array.prototype.filter.call(el.querySelectorAll('*'),function(c){return c.scrollLeft||c.scrollTop}).map(function(c){return [c,c.scrollLeft,c.scrollTop]});
    var top=el.scrollTop;
    el.classList.toggle(cls,on);el.style.setProperty(prop,prop==='width'?'max-content':'auto','important');
    var v=Math.ceil(el.getBoundingClientRect()[prop]);
    if(old)put(el,prop,parseFloat(old));else el.style.removeProperty(prop);
    el.classList.toggle(cls,was);el.scrollTop=top;
    kept.forEach(function(k){k[0].scrollLeft=k[1];k[0].scrollTop=k[2]});
    return v;
  }
  // Never smaller than the contents, unless the screen itself is.
  function least(b,r){return b.need?b.need(r):b.fit?Math.min(content($(b.id),'width','fw',false),b.maxW(r)):b.minW}
  // fillH: a part of the bar stretches, so measure it at its smallest (the color square).
  function lowest(b,r){return Math.min(content($(b.id),'height','fh',!!b.fillH),b.maxH(r))}
  function side(edge){return edge==='l'||edge==='r'}
  function place(b){
    var el=$(b.id),float=B.classList.contains('float'),s=float&&size[b.id]||{};
    var shown=float&&!B.classList.contains('clean')&&el.getBoundingClientRect().width>0;
    if(shown){
      var now=el.getBoundingClientRect();
      [['w','width','fw',b.maxW],['h','height','fh',b.maxH]].forEach(function(d){
        var set=s[d[0]]||(d[0]==='w'&&b.need&&b.need(now)>b.minW&&b.minW);
        if(set){put(el,d[1],clamp(set,d[0]==='w'?least(b,now):lowest(b,now),d[3](now)));el.classList.add(d[2])}
        else if(el.classList.contains(d[2])){el.style.removeProperty(d[1]);el.classList.remove(d[2])}
      });
    }else if(!float){
      if(el.classList.contains('fw')){el.style.removeProperty('width');el.classList.remove('fw')}
      if(el.classList.contains('fh')){el.style.removeProperty('height');el.classList.remove('fh')}
    }
    var r=el.getBoundingClientRect();
    Object.keys(b.grips).forEach(function(k){
      var g=b.grips[k],st=g.style;g.hidden=!shown;
      st.left=(side(k)?(k==='l'?r.left:r.right)-5:r.left)+'px';
      st.top=(side(k)?r.top:(k==='t'?r.top:r.bottom)-5)+'px';
      st.width=(side(k)?10:r.width)+'px';st.height=(side(k)?r.height:10)+'px';
    });
    // The brush options move over when the toolbar gets wider.
    if(shown&&b.id==='fTools')$('fOpts').style.left=(r.right+7)+'px';
  }
  // "More colors" (with the Hue slider) takes the picker's width and sits beside it.
  function follow(){
    var on=B.classList.contains('float')&&B.classList.contains('morec'),r=$('fCol').getBoundingClientRect();
    ['picker','pal'].forEach(function(id){
      var el=$(id);
      if(on&&r.width){put(el,'width',r.width);put(el,'right',innerWidth-r.left+8)}
      else{el.style.removeProperty('width');el.style.removeProperty('right')}
    });
    // The sliders make the top panel taller, so the palette starts below it.
    var pal=$('pal');
    if(on&&r.width){var top=$('picker').getBoundingClientRect().bottom+4;put(pal,'top',top);put(pal,'max-height',innerHeight-top-8)}
    else{pal.style.removeProperty('top');pal.style.removeProperty('max-height')}
  }
  // Size the swatches so each row fills its list from edge to edge at most 7 to a row.
  function fill(el){
    if(!el||!el.clientWidth)return;
    var c=getComputedStyle(el),w=el.clientWidth-parseFloat(c.paddingLeft)-parseFloat(c.paddingRight);
    var n=Math.max(1,Math.min(7,Math.floor(w/22)));   // fewer than 7 only when very narrow
    el.style.setProperty('--sw',Math.floor((w/n-2)*100)/100+'px');
  }
  function all(){BARS.forEach(place);follow();fill($('pal'));fill(document.querySelector('.fSw'))}
  BARS.forEach(function(b){
    b.grips={};
    b.edges.split('').forEach(function(k){
      var g=document.createElement('div'),drag=null,x=side(k),key=x?'w':'h';b.grips[k]=g;
      g.className='fEdge '+(x?'ew':'ns');g.setAttribute('data-for',b.id+'-'+k);B.appendChild(g);
      g.onpointerdown=function(e){
        if(e.button)return;
        e.preventDefault();e.stopPropagation();g.setPointerCapture(e.pointerId);
        var r=$(b.id).getBoundingClientRect();drag={at:x?e.clientX:e.clientY,from:x?r.width:r.height,r:r,min:x?least(b,r):lowest(b,r)};
      };
      g.onpointermove=function(e){
        if(!drag)return;
        var by=((x?e.clientX:e.clientY)-drag.at)*(k==='l'||k==='t'?-1:1)*(x&&b.centered?2:1),s=size[b.id]||{};
        s[key]=clamp(drag.from+by,drag.min,(x?b.maxW:b.maxH)(drag.r));
        size[b.id]=s;all();
      };
      g.onpointerup=g.onpointercancel=function(){if(drag){drag=null;save()}};
      g.ondblclick=function(){if(size[b.id])delete size[b.id][key];save();all()};
    });
  });
  window.addEventListener('resize',all);
  document.addEventListener('click',function(){setTimeout(all,10)});
  setInterval(function(){if(!document.hidden)all()},250);all();
})();
