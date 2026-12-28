// Selection add/subtract/invert, frame duration, Shift-click lines, contiguous toggle, lock alpha.
(function(){
  var prev=null,op=0,lastEnd=null,joined=true,lock=false;
  function full(s){
    var m=new Uint8Array(CW*CH);
    if(s)for(var y=0;y<s.h;y++)for(var x=0;x<s.w;x++){
      var X=s.x+x,Y=s.y+y;
      if(X>=0&&Y>=0&&X<CW&&Y<CH&&(!s.mask||s.mask[y*s.w+x]))m[Y*CW+X]=1;
    }
    return m;
  }
  function fromFull(m){
    var x0=CW,y0=CH,x1=-1,y1=-1,i,x,y;
    for(i=0;i<CW*CH;i++)if(m[i]){x=i%CW;y=(i-x)/CW;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    if(x1<0)return null;
    var w=x1-x0+1,h=y1-y0+1,k=new Uint8Array(w*h);
    for(y=0;y<h;y++)for(x=0;x<w;x++)k[y*w+x]=m[(y+y0)*CW+x+x0];
    return {x:x0,y:y0,w:w,h:h,mask:k};
  }
  // Runs before the listeners that drop the selection.
  $('wrap').parentNode.addEventListener('pointerdown',function(e){
    op=0;
    if(e.target!==view||timer||e.button!==0||!/^(Select|Wand|Lasso)$/.test(tool)||!(e.shiftKey||e.altKey||e.ctrlKey||e.metaKey))return;
    op=e.altKey||e.ctrlKey||e.metaKey?-1:1;prev=full(sel);
  },true);
  var down=view.onpointerdown;
  view.onpointerdown=function(e){
    if(op){
      sel=null;
      down({button:0,pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,shiftKey:e.shiftKey,altKey:false});
      return;
    }
    down(e);
    if(e.shiftKey&&!e.altKey&&e.button===0&&start&&lastEnd&&(tool==='Pencil'||tool==='Eraser')&&lastEnd.cel===frames[cur][layer]){line(lastEnd.p,start);render()}
  };
  view.addEventListener('pointerup',function(e){
    if((tool==='Pencil'||tool==='Eraser')&&e.button===0)lastEnd={p:pos(e),cel:frames[cur][layer]};
    if(!op)return;
    var more=full(sel);
    for(var i=0;i<more.length;i++)prev[i]=op>0?prev[i]|more[i]:prev[i]&(more[i]^1);
    sel=fromFull(prev);op=0;render();
  });

  var fill1=fill,wand1=wandAt;
  function matches(p){
    var d=cel().getImageData(0,0,CW,CH).data,s=(p.y*CW+p.x)*4,t=[d[s],d[s+1],d[s+2],d[s+3]],m=new Uint8Array(CW*CH);
    for(var i=0;i<CW*CH;i++)if(near(d,i*4,t))m[i]=1;
    return m;
  }
  fill=function(p){
    if(joined)return fill1(p);
    images(p.x,p.y).forEach(function(q){
      var m=matches({x:q[0],y:q[1]}),c=cel();c.fillStyle=color;
      for(var i=0;i<m.length;i++)if(m[i])c.fillRect(i%CW,Math.floor(i/CW),1,1);
    });
  };
  wandAt=function(p){if(joined)wand1(p);else sel=fromFull(matches(p))};
  var plot1=plot;
  var mask=null;
  function solid(x,y){
    var c=cel();
    if(!mask||mask.c!==c.canvas||mask.n!==strokes)mask={c:c.canvas,n:strokes,d:c.getImageData(0,0,CW,CH).data};
    return mask.d[(y*CW+x)*4+3];
  }
  plot=function(x,y){
    if(lock&&(x<0||y<0||x>=CW||y>=CH||!solid(x,y)))return;
    plot1(x,y);
  };

  function add(by,label,fn){var el=$(by),b=document.createElement('button');b.textContent=label;b.onclick=fn;el.parentNode.appendChild(b);return b}
  window.kit={full:full,fromFull:fromFull,add:add};
  add('flipH','Invert selection',function(){
    var m=full(sel);for(var i=0;i<m.length;i++)m[i]^=1;
    sel=fromFull(m);tool='Select';ui();
  });
  add('fl','Frame duration...',function(){
    stop();var fps=+$('fps').value;
    dlg({title:'Frame duration',text:'Milliseconds for this frame. Changing FPS later scales it.',value:Math.round(1000*holdOf(frames[cur])/fps),type:'number',min:10,max:10000,ok:'Set'},function(ms){
      save();setHold(frames[cur],ms*fps/1000);ui();
    });
  });
  add('pp','Contiguous fill/wand',function(){joined=!joined;this.className=joined?'on':''}).className='on';
  add('pp','Lock alpha',function(){lock=!lock;this.className=lock?'on':''});
})();
// Guide entries. The Guide is built when opened, so adding here is enough.
GUIDE.unshift(['Helpful tips',[
 ['Add to a selection','With Select, Wand or Lasso, hold Shift BEFORE you press the mouse, then drag (Wand: click).'],
 ['Cut from a selection','Same, but hold Ctrl (or Alt). With other tools, Ctrl-click picks a color.'],
 ['Straight lines','Draw a dot with Pencil or Eraser, then Shift-click where the line should end.'],
 ['Invert selection','In the Edit menu. Select a shape, invert it, and work on everything else.'],
 ['Shade safely','Turn on Lock alpha (Draw menu) to paint only on pixels that already exist. Fill ignores it.'],
 ['Recolor scattered pixels','Turn off Contiguous fill/wand (Draw menu) to fill or select every matching pixel on the layer.'],
 ['Timing','Frame duration (Frame menu) sets milliseconds for one frame. Changing FPS scales it.'],
 ['Custom brush','Select some pixels, then Brush from selection (Draw menu) and paint with the Pencil.'],
 ['Second color','Hold S and right-click to paint with it, or to pick it with the Picker or Ctrl. Without S, right-click uses your main color.'],
 ['Back up your work','Autosave lives only in this browser. Use Save to keep a project file.']
]]);
