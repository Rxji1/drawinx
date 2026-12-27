// Floating layout: drag handles that resize the toolbar, timeline and sprite tabs. Double-click resets.
(function(){
  var B=document.body,KEY='pixel-float-sizes',size={};
  if(B.classList.contains('mob')||!$('fTools'))return;
  try{size=JSON.parse(localStorage.getItem(KEY))||{}}catch(e){}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(size))}catch(e){}}
  function clamp(v,lo,hi){return Math.max(lo,Math.min(v,Math.max(lo,hi)))}
  // x and y: which way it resizes. sx and sy: pixels of size per pixel dragged.
  var BARS=[
    {id:'fTools',x:1,y:1,minW:54,minH:94,sx:1,sy:1,maxW:function(){return 214},maxH:function(r){return innerHeight-r.top-8}},
    // The timeline is centered and sits on the bottom, so its handle is at the top right.
    {id:'frames',x:1,y:1,minW:280,minH:120,sx:2,sy:-1,top:true,maxW:function(){return innerWidth-40},maxH:function(r){return r.bottom-8}},
    {id:'fMenu',x:1,y:0,minW:225,minH:0,sx:1,sy:0,maxW:function(){return innerWidth-290}}
  ];
  function put(el,prop,v){el.style.setProperty(prop,v+'px','important')}
  function place(b){
    var el=$(b.id),g=b.grip,float=B.classList.contains('float'),s=size[b.id];
    var shown=float&&!B.classList.contains('clean')&&el.getBoundingClientRect().width>0;
    if(shown&&s){
      var r0=el.getBoundingClientRect();
      if(b.x&&s.w)put(el,'width',clamp(s.w,b.minW,b.maxW(r0)));
      if(b.y&&s.h)put(el,'height',clamp(s.h,b.minH,b.maxH(r0)));
      el.classList.add('fsized');b.applied=true;
    }else if(b.applied&&(!s||!float)){
      el.style.removeProperty('width');el.style.removeProperty('height');el.classList.remove('fsized');b.applied=false;
    }
    g.hidden=!shown;
    if(!shown)return;
    var r=el.getBoundingClientRect();
    g.style.left=(r.right-9)+'px';
    g.style.top=(b.y?(b.top?r.top-9:r.bottom-9):r.top+r.height/2-9)+'px';
    // The brush options move over when the toolbar gets wider.
    if(b.id==='fTools')$('fOpts').style.left=(r.right+7)+'px';
  }
  function all(){BARS.forEach(place)}
  BARS.forEach(function(b){
    var g=document.createElement('div'),drag=null;b.grip=g;
    g.className='fGrip '+(b.x&&b.y?(b.top?'ne':'se'):'ew');g.title='Drag to resize, double-click to reset';B.appendChild(g);
    g.onpointerdown=function(e){
      if(e.button)return;
      e.preventDefault();e.stopPropagation();g.setPointerCapture(e.pointerId);
      var r=$(b.id).getBoundingClientRect();drag={x:e.clientX,y:e.clientY,w:r.width,h:r.height,r:r};
    };
    g.onpointermove=function(e){
      if(!drag)return;
      var s=size[b.id]||{};
      if(b.x)s.w=clamp(drag.w+(e.clientX-drag.x)*b.sx,b.minW,b.maxW(drag.r));
      if(b.y)s.h=clamp(drag.h+(e.clientY-drag.y)*b.sy,b.minH,b.maxH(drag.r));
      size[b.id]=s;all();
    };
    g.onpointerup=g.onpointercancel=function(){if(drag){drag=null;save()}};
    g.ondblclick=function(){delete size[b.id];save();all()};
  });
  window.addEventListener('resize',all);
  document.addEventListener('click',function(){setTimeout(all,10)});
  setInterval(all,250);all();
})();
