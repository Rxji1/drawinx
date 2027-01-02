// Aseprite-style swatch gestures, color wheel and grid cell size.
var gridCell=1;
(function(){
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function put(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function list(){return Array.prototype.slice.call($('pal').querySelectorAll('.sw'))}
  function saved(){
    put('pixel-pal',JSON.stringify(mine));put('pixel-pal-all',JSON.stringify(list().map(function(b){return b.title})));
    window.dispatchEvent(new KeyboardEvent('keyup'));
  }
  function boxOf(el){return el.closest('#pal,.fSw')}
  function cellsIn(box){return Array.prototype.slice.call(box.querySelectorAll(box.id==='pal'?'.sw':'button'))}
  // Put color c at position i of the palette; positions past the end are appended.
  function setAt(i,c){
    var l=list(),old=l[i];swatch(c);var n=list()[l.length];
    if(old){old.parentNode.insertBefore(n,old);old.parentNode.removeChild(old)}
    if(mine.indexOf(c)<0)mine.push(c);
  }
  // The swatch grid as drawn: origin, cell spacing and column count.
  function grid_(box){
    var c=cellsIn(box),r=c[0].getBoundingClientRect(),cols=1;
    while(c[cols]&&Math.abs(c[cols].offsetTop-c[0].offsetTop)<2)cols++;
    var px=c[1]?c[1].getBoundingClientRect().left-r.left:r.width+4,py=c[cols]?c[cols].getBoundingClientRect().top-r.top:px;
    return {r:r,cols:cols,px:px,py:py,n:c.length};
  }
  var marks=[],bar=document.createElement('button'),sel=null,down=null,skip=false;
  bar.type='button';bar.id='rampB';bar.textContent='Gradient';bar.style.display='none';document.body.appendChild(bar);
  function clear(){marks.forEach(function(m){m.parentNode.removeChild(m)});marks=[];bar.style.display='none';sel=null}
  function draw(box,idx,color){
    clear();var q=grid_(box);
    idx.forEach(function(i){
      var m=document.createElement('div');m.className='swmark';
      m.style.left=q.r.left+i%q.cols*q.px+'px';m.style.top=q.r.top+Math.floor(i/q.cols)*q.py+'px';
      m.style.width=q.r.width+'px';m.style.height=q.r.height+'px';if(color)m.style.background=color;
      document.body.appendChild(m);marks.push(m);
    });
  }
  // A straight run along a row or down a column from the starting swatch.
  function run(e){
    var q=grid_(down.box),col=down.i%q.cols,row=Math.floor(down.i/q.cols);
    var x=Math.max(0,Math.min(q.cols-1,Math.floor((e.clientX-q.r.left)/q.px)));
    var y=Math.max(0,Math.min(Math.floor((q.n-1)/q.cols),Math.floor((e.clientY-q.r.top)/q.py)));
    var across=Math.abs(e.clientX-down.x)>=Math.abs(e.clientY-down.y),a=across?col:row,z=across?x:y,out=[];
    for(var k=Math.min(a,z);k<=Math.max(a,z);k++){var i=across?row*q.cols+k:k*q.cols+col;if(across||i<q.n)out.push(i)}
    return out;
  }
  window.addEventListener('pointerdown',function(e){
    if(e.target===bar)return;
    var b=hit(e.target);clear();skip=false;
    if(!b||e.button!==0||e.altKey){down=null;return}
    e.preventDefault(); // otherwise Shift-drag starts a text selection and cancels the drag
    var box=boxOf(b);down={box:box,i:cellsIn(box).indexOf(b),c:b.title,x:e.clientX,y:e.clientY,mode:e.ctrlKey?'move':e.shiftKey?'pick':'fill',run:null};
  },true);
  window.addEventListener('pointermove',function(e){
    if(!down||(!down.run&&Math.abs(e.clientX-down.x)+Math.abs(e.clientY-down.y)<8))return;
    down.run=run(e);
    draw(down.box,down.mode==='move'?[down.run[down.i===down.run[0]?down.run.length-1:0]]:down.run,down.mode==='pick'?'':down.c);
  },true);
  window.addEventListener('pointerup',function(){
    var d=down;down=null;if(!d||!d.run)return;
    skip=true;var cells=d.run;
    if(d.mode==='move'){
      clear();var to=cells[d.i===cells[0]?cells.length-1:0],l=list(),a=l[d.i],b=l[to];
      if(a&&b&&a!==b){b.parentNode.insertBefore(a,to>d.i?b.nextSibling:b);saved()}
      return;
    }
    if(d.mode==='fill'){cells.forEach(function(i){setAt(i,d.c)});saved()}
    setTimeout(function(){
      var box=d.box;draw(box,cells);sel=cells;
      var r=marks[0].getBoundingClientRect();
      bar.style.display=cells.length>2?'block':'none';
      bar.style.left=Math.max(4,Math.min(innerWidth-90,r.left-90))+'px';bar.style.top=r.top+'px';
    },30);
  },true);
  // Blend from the first color of the run to the last, replacing whatever sits between.
  bar.onclick=function(){
    if(!sel)return;
    var l=list(),from=l[sel[0]],to=l[sel[sel.length-1]];if(!from||!to)return;
    var f=from.title,t=to.title,n=sel.length-1;
    sel.forEach(function(i,k){
      if(!k||k===n)return;
      setAt(i,'#'+[1,3,5].map(function(p){var a=parseInt(f.substr(p,2),16),z=parseInt(t.substr(p,2),16);return ('0'+Math.round(a+(z-a)*k/n).toString(16)).slice(-2)}).join(''));
    });
    clear();saved();
  };
  function hit(el){return el&&el.closest?el.closest('#pal .sw,.fSw button'):null}
  window.addEventListener('click',function(e){
    var b=hit(e.target);if(!b)return;
    if(!skip&&!e.altKey&&!e.shiftKey)return;
    e.stopPropagation();e.preventDefault();skip=false;
    if(e.altKey){setAt(cellsIn(boxOf(b)).indexOf(b),color);saved()}
  },true);
  // Right-click or two-finger click deletes. With Shift, the app's own swatch menu opens instead.
  window.addEventListener('contextmenu',function(e){
    var b=hit(e.target);if(!b||e.shiftKey)return;
    e.preventDefault();e.stopImmediatePropagation();
    var o=list()[cellsIn(boxOf(b)).indexOf(b)];if(!o)return;
    o.parentNode.removeChild(o);
    var m=mine.indexOf(o.title);if(m>=0&&!list().some(function(s){return s.title===o.title}))mine.splice(m,1);
    clear();saved();
  },true);
  var size=+get('pixel-sw')||0;
  function sizing(){if(size){document.body.style.setProperty('--sw',size+'px');document.body.classList.add('swsize')}}
  window.addEventListener('wheel',function(e){
    if(!e.target.closest||!e.target.closest('#pal,.fSw'))return;
    var d=e.deltaY<0?1:-1;
    if(e.ctrlKey){e.preventDefault();e.stopPropagation();size=Math.max(12,Math.min(48,(size||22)+d*2));put('pixel-sw',size);sizing()}
  },{capture:true,passive:false});
  sizing();

  // Color wheel: angle is hue, distance is saturation, the strip below becomes V.
  var wheel=get('pixel-wheel')==='1',sv=$('sv'),strip=$('hue'),square=drawPicker,N=128;
  drawPicker=function(){
    sv.parentNode.classList.toggle('wheel',wheel);
    if(!wheel){if(sv.width!==32){sv.width=sv.height=32}square();return}
    if(sv.width!==N){sv.width=sv.height=N}
    var x=sv.getContext('2d'),img=x.createImageData(N,N),d=img.data;
    for(var j=0;j<N;j++)for(var i=0;i<N;i++){
      var u=(i+.5)/N*2-1,w=(j+.5)/N*2-1,r=Math.sqrt(u*u+w*w),p=(j*N+i)*4;if(r>1)continue;
      var c=hsv((Math.atan2(w,u)*180/Math.PI+360)%360,r,val);
      d[p]=parseInt(c.substr(1,2),16);d[p+1]=parseInt(c.substr(3,2),16);d[p+2]=parseInt(c.substr(5),16);d[p+3]=255;
    }
    x.putImageData(img,0,0);
    var s=strip.getContext('2d');for(var k=0;k<32;k++){s.fillStyle=hsv(h,sat,k/31);s.fillRect(k,0,1,1)}
    function at(v){return 'calc(3px + (100% - 6px) * '+v+')'}
    svMark.style.left=at((1+sat*Math.cos(h*Math.PI/180))/2);svMark.style.top=at((1+sat*Math.sin(h*Math.PI/180))/2);
    hueMark.style.left=at(val);
  };
  drag(sv,function(x,y){
    if(!wheel){sat=x;val=1-y;return}
    var u=x*2-1,w=y*2-1;h=(Math.atan2(w,u)*180/Math.PI+360)%360;sat=Math.min(1,Math.sqrt(u*u+w*w));if(!val)val=1;
  });
  drag(strip,function(x){if(wheel)val=x;else h=Math.min(359,x*360)});
  var t=document.createElement('button');t.type='button';t.id='wheelB';
  function label(){t.textContent=wheel?'Square picker':'Color wheel'}
  t.onclick=function(){wheel=!wheel;put('pixel-wheel',wheel?'1':'0');label();readColor();drawPicker()};
  label();var col=$('fCol')||$('picker');col.insertBefore(t,col.querySelector('button.wide'));
  readColor();drawPicker();

  // Grid cell size, beside the backdrop choice.
  gridCell=+get('pixel-cell')||1;
  var s=document.createElement('select');s.id='cellSel';s.title='Pixels per grid block';
  [1,2,4,8,16,32,64].forEach(function(n){var o=document.createElement('option');o.value=n;o.textContent='Grid '+n+' px';s.appendChild(o)});
  s.value=gridCell;s.onchange=function(){gridCell=+s.value;put('pixel-cell',gridCell);grid=true;render()};
  if($('bgSel'))$('bgSel').parentNode.insertBefore(s,$('bgCol').nextSibling);

  GUIDE[0][1].push(['Swatches','Drag to stretch into a row and gradient it. Ctrl-drag to move, Alt-click to delete, Shift-click for a gradient (Shift-scroll sets steps), Ctrl-scroll to resize.'],['Symmetry handles','With Mirror on, drag the red square at the canvas edge.']);
})();

// Transparency. Like Aseprite's simple ink, one stroke lays its color over the art once, without building up.
var alpha=1;
(function(){
  var base=document.createElement('canvas'),ready=null,P=CanvasRenderingContext2D.prototype,paint=P.fillRect;
  window.addEventListener('pointerdown',function(e){
    if(e.target!==view||alpha>=1)return;
    var c=cel().canvas;base.width=c.width;base.height=c.height;base.getContext('2d').drawImage(c,0,0);ready=c;
  },true);
  // Every painting tool writes single pixels of the current color to the cel, so one hook covers them.
  P.fillRect=function(x,y,w,h){
    if(alpha>=1||w!==1||h!==1||this.canvas!==ready||ready!==cel().canvas||this.fillStyle!==color.toLowerCase())return paint.call(this,x,y,w,h);
    this.clearRect(x,y,1,1);this.drawImage(base,x,y,1,1,x,y,1,1);
    var old=this.globalAlpha;this.globalAlpha=alpha;paint.call(this,x,y,1,1);this.globalAlpha=old;
  };
  var inputs=[];
  function add(box,before){
    if(!box)return;
    var row=document.createElement('label'),t=document.createElement('span'),r=document.createElement('input');
    row.className='alphaRow';r.type='range';r.min=0;r.max=100;r.value=100;t.textContent='Alpha 100%';
    r.oninput=function(){alpha=r.value/100;inputs.forEach(function(i){i.r.value=r.value;i.t.textContent='Alpha '+r.value+'%'})};
    inputs.push({r:r,t:t});row.appendChild(t);row.appendChild(r);box.insertBefore(row,before||null);
  }
  add($('picker'));
  // Going back to the square picker hides the slider, so return to solid paint.
  var square=$('pkmode').firstChild;
  square.addEventListener('click',function(){var i=inputs[0];i.r.value=100;i.r.oninput()});
})();
