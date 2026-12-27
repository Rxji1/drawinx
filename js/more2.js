// Palette editing and locking, stamp brush, scale/crop/trim, slices and JSON export, drag to reorder.
(function(){
  var lock=false,stamp=null,picked=null;
  function btn(id,label,fn){var b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=fn;document.body.appendChild(b);return b}
  function say(t){$('status').textContent=t}
  function sws(){return Array.prototype.slice.call($('pal').querySelectorAll('.sw'))}
  function keep(){try{localStorage.setItem('pixel-pal-all',JSON.stringify(sws().map(function(b){return b.title})));localStorage.setItem('pixel-pal',JSON.stringify(mine))}catch(e){}}
  try{
    var all=JSON.parse(localStorage.getItem('pixel-pal-all'));
    if(Array.isArray(all)){sws().forEach(function(b){b.remove()});all.forEach(swatch)}
  }catch(e){}

  function rgb(c){var n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255]}
  var set0=setColor;
  setColor=function(c){
    if(lock){
      var t=rgb(c),best=1e9;
      sws().forEach(function(b){var v=rgb(b.title),d=Math.pow(v[0]-t[0],2)+Math.pow(v[1]-t[1],2)+Math.pow(v[2]-t[2],2);if(d<best){best=d;c=b.title}});
    }
    set0(c);
  };
  $('pal').addEventListener('click',function(e){if(e.target.className.indexOf('sw')===0)picked=e.target});
  btn('palLock','Lock to palette',function(){lock=!lock;this.className=lock?'on':'';setColor(color)});
  btn('swEdit','Edit swatch...',function(){
    var b=picked;if(!b||!b.parentNode)return say('Click a swatch first');
    dlg({title:'Edit swatch',text:'Hex color, like #ff8800.',value:b.title,type:'text',max:7,ok:'Save'},function(v){
      v=v.trim().toLowerCase();if(!/^#[0-9a-f]{6}$/.test(v))return say('That is not a hex color');
      var i=mine.indexOf(b.title);if(i>=0)mine[i]=v;
      b.title=v;b.style.background=v;b.setAttribute('aria-label',v);keep();setColor(v);
    });
  });
  btn('palSort','Sort by hue',function(){
    function key(c){var v=rgb(c),h=Math.atan2(1.732*(v[1]-v[2]),2*v[0]-v[1]-v[2]),grey=Math.max.apply(null,v)-Math.min.apply(null,v)<24;return (grey?-10:h)*1000+(v[0]*3+v[1]*6+v[2])/2550}
    sws().sort(function(a,b){return key(a.title)-key(b.title)}).forEach(function(b){$('pal').appendChild(b)});keep();
  });
  ['addC','delC'].forEach(function(id){$(id).addEventListener('click',keep)});

  var dot0=dot;
  dot=function(x,y){
    if(!stamp||tool!=='Pencil')return dot0(x,y);
    var c=color;
    stamp.pix.forEach(function(p){color=p[2];images(x+p[0]-(stamp.w>>1),y+p[1]-(stamp.h>>1)).forEach(function(q){plot(q[0],q[1])})});
    color=c;
  };
  btn('stampB','Brush from selection',function(){
    if(stamp){stamp=null;this.textContent='Brush from selection';return}
    if(!sel)return say('Select an area first');
    var c=part(),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,pix=[];
    for(var i=0;i<d.length;i+=4)if(d[i+3])pix.push([i/4%c.width,Math.floor(i/4/c.width),hex(d,i)]);
    if(!pix.length)return say('That selection is empty');
    stamp={w:c.width,h:c.height,pix:pix};sel=null;tool='Pencil';this.textContent='Clear custom brush';ui();
  });

  // Rebuild every cel at a new size; draw() places the old art.
  function remake(n,m,draw){
    stop();save();sel=null;var old=frames;setSize(n,m);
    frames=old.map(function(f){var a=f.map(function(c){var d=blank(),x=d.getContext('2d');x.imageSmoothingEnabled=false;draw(x,c);d.hold=c.hold;d.link=c.link;return d});a.fid=f.fid;return a});
    slices=[];ui();
  }
  btn('scaleS','Scale sprite...',function(){
    askSize('Scale sprite','Scale',function(w,h){if(w!==CW||h!==CH)remake(w,h,function(x,c){x.drawImage(c,0,0,w,h)})});
  });
  function crop(x0,y0,w,h){
    var n=Math.min(512,Math.max(1,w)),m=Math.min(512,Math.max(1,h));
    remake(n,m,function(x,c){x.drawImage(c,x0,y0,w,h,(n-w)>>1,(m-h)>>1,w,h)});
  }
  btn('cropS','Crop to selection',function(){if(!sel)return say('Select an area first');crop(sel.x,sel.y,sel.w,sel.h)});
  btn('trimS','Trim empty edges',function(){
    var x0=CW,y0=CH,x1=-1,y1=-1;
    frames.forEach(function(f){f.forEach(function(c){
      var d=c.getContext('2d').getImageData(0,0,CW,CH).data;
      for(var i=0;i<CW*CH;i++)if(d[i*4+3]>3){var x=i%CW,y=(i-x)/CW;x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}
    })});
    if(x1<0)return say('Nothing to trim');
    crop(x0,y0,x1-x0+1,y1-y0+1);
  });

  btn('sliceAdd','Add slice...',function(){
    if(!sel)return say('Select an area first');
    var r={x:sel.x,y:sel.y,w:sel.w,h:sel.h};
    dlg({title:'Name this slice',value:'slice'+(slices.length+1),type:'text',max:30,ok:'Add'},function(v){r.name=v;save();slices.push(r);autosave();say(slices.length+' slice(s)')});
  });
  btn('sliceClear','Clear slices',function(){save();slices=[];autosave();say('Slices cleared')});
  btn('json','Export JSON',function(){
    var data={image:'sheet.png',scale:sheetScale(),fps:+$('fps').value,
      frames:frames.map(function(f,i){var k=sheetScale();return {x:i*CW*k,y:0,w:CW*k,h:CH*k,ms:Math.round(1000*holdOf(f)/$('fps').value)}}),
      tags:tags,slices:slices.map(function(s){var k=sheetScale();return {name:s.name,x:s.x*k,y:s.y*k,w:s.w*k,h:s.h*k}})};
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.download='sheet.json';document.body.appendChild(a);a.click();a.remove();
  });

  function move(a,i,j){a.splice(j,0,a.splice(i,1)[0])}
  function drag(el,kind,i){
    el.draggable=true;
    el.ondragstart=function(e){e.dataTransfer.setData('text',kind+':'+i)};
    el.ondragover=function(e){e.preventDefault()};
    el.ondrop=function(e){
      e.preventDefault();var s=e.dataTransfer.getData('text').split(':'),from=+s[1];
      if(s[0]!==kind||from===i)return;
      stop();save();
      if(kind==='f'){move(frames,from,i);cur=i}else{move(layers,from,i);frames.forEach(function(f){move(f,from,i)});layer=i}
      ui();
    };
  }
  var ui0=ui;
  ui=function(){
    ui0();
    var t=$('grid').querySelector('table');if(!t)return;
    frames.forEach(function(_,i){var c=t.rows[0].cells[i+1];if(c)drag(c.querySelector('button'),'f',i)});
    for(var r=1;r<=layers.length&&r<t.rows.length;r++)drag(t.rows[r].cells[0],'l',layers.length-r);
  };
  ui();
})();
// Width and height dialog, used by New sprite, Canvas size and Scale.
function askSize(title,ok,done){
  formDialog({title:title,hint:'Width and height in pixels, 1 to 512.',okText:ok,
    fields:[{k:'w',label:'Width',type:'number',min:1,max:512,value:CW},{k:'h',label:'Height',type:'number',min:1,max:512,value:CH}],
    check:function(p){return [+p.w,+p.h].every(function(v){return v>=1&&v<=512&&v%1===0})?'':'Use whole numbers from 1 to 512.'},
    ok:function(p){done(+p.w,+p.h)}});
}
