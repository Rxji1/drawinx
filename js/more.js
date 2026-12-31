// Extra drawing tools: symmetry, pixel-perfect, shading, lasso, second color, previews, palettes.
(function(){
  var flipV2=false,diag=false,perfect=false,ink=0,tiled=false,hover=null,path=[],done={},hit={},loop=null,back='#ffffff',front=null,ref=null;
  function btn(id,label,fn){var b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=fn;document.body.appendChild(b);return b}
  function toggle(id,label,fn){btn(id,label,function(){this.className=fn()?'on':'';render()})}

  window.images=images;
  function images(x,y){
    return mirrorAll(x,y).filter(function(p){return p[0]>=0&&p[1]>=0&&p[0]<CW&&p[1]<CH});
  }
  function mirrorAll(x,y){
    var a=[[x,y]];
    if(mirror)a.push([CW-1+axis.x-x,y]);
    if(flipV2)a.slice().forEach(function(p){a.push([p[0],CH-1+axis.y-p[1]])});
    if(diag)a.slice().forEach(function(p){a.push([p[1],p[0]])});
    return a;
  }
  window.mirrorAll=mirrorAll;window.sym=function(){return flipV2};window.lassoPath=function(){return loop};
  function shade(x,y){
    var c=cel(),d=c.getImageData(x,y,1,1);
    if(done[x+','+y]||!d.data[3])return;
    done[x+','+y]=1;
    for(var k=0;k<3;k++)d.data[k]+=ink*24;
    c.putImageData(d,x,y);
  }
  dot=function(x,y){
    var n=+$('brush').value,o=n>>1,free=tool==='Pencil'||tool==='Eraser';
    if(perfect&&free&&n===1){
      var l=path[path.length-1];
      if(l&&l.x===x&&l.y===y)return;
      var a=path[path.length-2];
      if(a&&!l.old&&Math.abs(a.x-x)===1&&Math.abs(a.y-y)===1&&(l.x===a.x||l.y===a.y)&&(l.x===x||l.y===y)){
        images(l.x,l.y).forEach(function(p){var c=cel();c.clearRect(p[0],p[1],1,1);c.drawImage(before,p[0],p[1],1,1,p[0],p[1],1,1)});
        delete hit[l.x+','+l.y];path.pop();
      }
      path.push({x:x,y:y,old:hit[x+','+y]});hit[x+','+y]=1;
    }
    for(var j=0;j<n;j++)for(var i=0;i<n;i++)if(brushHit(i,j,n))images(x-o+i,y-o+j).forEach(function(p){
      if(ink&&tool==='Pencil')shade(p[0],p[1]);else plot(p[0],p[1]);
    });
  };
  var fill0=fill;
  fill=function(p){images(p.x,p.y).forEach(function(q){fill0({x:q[0],y:q[1]})})};

  function pick(e){
    var p=pos(e),d=cel().getImageData(p.x,p.y,1,1).data;
    return d[3]?hex(d,0):null;
  }
  function second(c){back=c;$('backC').style.background=c}
  // S held = right-click uses the second color.
  var sHeld=false;
  document.addEventListener('keydown',function(e){if(e.key.toLowerCase()==='s'&&!e.ctrlKey&&!e.metaKey&&!/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)&&!document.querySelector('dialog[open]'))sHeld=true});
  document.addEventListener('keyup',function(e){if(e.key.toLowerCase()==='s')sHeld=false});
  window.addEventListener('blur',function(){sHeld=false});
  var down=view.onpointerdown;
  view.onpointerdown=function(e){
    if(timer||start||loop)return;
    if(e.button!==0&&e.button!==2)return;
    var right=e.button===2&&sHeld;
    if(e.altKey||e.ctrlKey||e.metaKey||tool==='Picker'){
      var c=pick(e);
      if(c){if(right)second(c);else{setColor(c);readColor();drawPicker()}}
      return;
    }
    path=[];done={};hit={};
    if(tool==='Lasso'){view.setPointerCapture(e.pointerId);sel=null;loop=[pos(e)];render();return}
    if(right){front=color;color=back;if(tool!=='Pan')sel=null}
    down({button:0,pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,shiftKey:e.shiftKey});
    if(!start)restore();
  };
  function restore(){if(front){color=front;front=null}}
  view.oncontextmenu=function(e){e.preventDefault()};
  view.addEventListener('pointermove',function(e){
    hover=pos(e);if(loop)loop.push(hover);
    if(tool==='Picker'&&e.buttons&1){var c=pick(e);if(c&&c!==color){setColor(c);readColor();drawPicker()}}
    render();
  });
  view.addEventListener('pointerleave',function(){hover=null;render()});
  function end(){
    restore();
    if(!loop)return;
    var pts=loop,m=new Uint8Array(CW*CH),x,y,i,j;loop=null;
    for(y=0;y<CH;y++)for(x=0;x<CW;x++){
      var inn=false;
      for(i=0,j=pts.length-1;i<pts.length;j=i++){
        var a=pts[i],b=pts[j];
        if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inn=!inn;
      }
      if(inn)m[y*CW+x]=1;
    }
    pts.forEach(function(a,i){
      var b=pts[(i+1)%pts.length],n=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y),1);
      for(var k=0;k<=n;k++)m[Math.round(a.y+(b.y-a.y)*k/n)*CW+Math.round(a.x+(b.x-a.x)*k/n)]=1;
    });
    sel={x:0,y:0,w:CW,h:CH,mask:m};tool='Select';ui();
  }
  view.addEventListener('pointerup',end);view.addEventListener('pointercancel',end);

  var tile=document.createElement('canvas');tile.hidden=true;
  tile.style.cssText='position:fixed;right:58px;bottom:120px;width:150px;height:150px;image-rendering:pixelated;border:2px solid #888;z-index:3;pointer-events:none';
  document.body.appendChild(tile);
  var draw0=render;
  render=function(){
    draw0();
    if(ref&&window.refTrace){g.globalAlpha=.35;var k=view.width/Math.max(ref.width,ref.height);g.drawImage(ref,0,0,ref.width*k,ref.height*k);g.globalAlpha=1}
    if(loop){g.fillStyle='rgba(255,255,255,.6)';loop.forEach(function(p){g.fillRect(p.x*S,p.y*S,S,S)})}
    // Eyedropper: a square on the pixel, plus a swatch of its color (empty pixels show none).
    if(hover&&!timer&&tool==='Picker'&&hover.x>=0&&hover.y>=0&&hover.x<CW&&hover.y<CH){
      var X=hover.x*S,Y=hover.y*S,d=cel().getImageData(hover.x,hover.y,1,1).data,big=48;
      g.lineWidth=2;g.strokeStyle='#000';g.strokeRect(X,Y,S,S);g.strokeStyle='#fff';g.strokeRect(X+2,Y+2,S-4,S-4);
      if(d[3]){
        var bx=Math.min(view.width-big-2,X+S+8),by=Y>big+10?Y-big-8:Y+S+8;
        g.fillStyle=hex(d,0);g.fillRect(bx,by,big,big);
        g.lineWidth=4;g.strokeStyle='#000';g.strokeRect(bx,by,big,big);g.lineWidth=2;g.strokeStyle='#fff';g.strokeRect(bx,by,big,big);
      }
    }
    if(hover&&!timer&&/Pencil|Eraser|Line|Fill/.test(tool)){
      var n=/Fill/.test(tool)?1:+$('brush').value,o=n>>1;
      var far=mirrorAll(hover.x-o+n-1,hover.y-o+n-1);
      mirrorAll(hover.x-o,hover.y-o).forEach(function(q,k){
        var p=[Math.min(q[0],far[k][0]),Math.min(q[1],far[k][1])];
        if(roundBrush&&!/Fill/.test(tool)&&n>2){
          var on=function(i,j){return i>=0&&j>=0&&i<n&&j<n&&brushHit(i,j,n)};
          g.beginPath();
          for(var j=0;j<n;j++)for(var i=0;i<n;i++)if(on(i,j)){
            var x=(p[0]+i)*S,y=(p[1]+j)*S;
            if(!on(i,j-1)){g.moveTo(x,y);g.lineTo(x+S,y)}
            if(!on(i,j+1)){g.moveTo(x,y+S);g.lineTo(x+S,y+S)}
            if(!on(i-1,j)){g.moveTo(x,y);g.lineTo(x,y+S)}
            if(!on(i+1,j)){g.moveTo(x+S,y);g.lineTo(x+S,y+S)}
          }
          g.lineWidth=3;g.strokeStyle='#000';g.stroke();g.lineWidth=1;g.strokeStyle='#fff';g.stroke();return;
        }
        g.lineWidth=2;g.strokeStyle='#000';g.strokeRect(p[0]*S,p[1]*S,n*S,n*S);
        g.strokeStyle='#fff';g.strokeRect(p[0]*S+2,p[1]*S+2,n*S-4,n*S-4);
      });
    }
    if(tiled){
      tile.width=CW*3;tile.height=CH*3;
      var one=blank(),x=tile.getContext('2d');paint(one.getContext('2d'),timer?shown:cur,1);
      for(var i=0;i<9;i++)x.drawImage(one,i%3*CW,Math.floor(i/3)*CH);
    }
  };

  toggle('symV','Mirror top-bottom',function(){return flipV2=!flipV2});
  toggle('symD','Mirror diagonal',function(){return diag=!diag});
  toggle('pp','Pixel-perfect',function(){return perfect=!perfect});
  btn('ink','Ink: normal',function(){ink=ink===0?1:ink===1?-1:0;this.textContent='Ink: '+(ink>0?'lighten':ink<0?'darken':'normal')});
  toggle('tiled','Tiled preview',function(){tiled=!tiled;tile.hidden=!tiled;return tiled});

  function file(accept,fn){var f=document.createElement('input');f.type='file';f.accept=accept;f.onchange=function(){if(f.files[0])fn(f.files[0])};f.click()}
  // The reference picture is kept between visits, shrunk so it leaves room for autosave.
  var REF='pixel-editor-ref-pic';
  function keepRef(img){
    var k=Math.min(1,600/Math.max(img.width,img.height)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
    c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    var src=c.toDataURL();if(src.length>400000)src=c.toDataURL('image/jpeg',.85);
    try{localStorage.removeItem(REF);localStorage.setItem(REF,src)}catch(e){}
  }
  function useRef(src,fresh){
    var img=new Image();
    img.onload=function(){ref=img;$('refB').textContent='Remove reference';showRef(img);if(fresh)keepRef(img);render()};
    img.src=src;
  }
  window.addEventListener('load',function(){
    var src=null,traced=false;
    try{src=localStorage.getItem(REF);traced=localStorage.getItem('pixel-editor-ref-trace')==='1'}catch(e){}
    if(!src)return;
    useRef(src);if(traced)document.querySelector('#refwin button').click();
  });
  btn('refB','Reference image...',function(){
    if(ref){ref=null;hideRef();try{localStorage.removeItem(REF);localStorage.removeItem('pixel-editor-ref-trace')}catch(e){}this.textContent='Reference image...';render();return}
    file('image/*',function(f){useRef(URL.createObjectURL(f),true)});
  });
  btn('palIn','Import palette...',function(){
    file('.gpl,.hex,.txt',function(f){
      var r=new FileReader();
      r.onload=function(){
        r.result.split(/\r?\n/).forEach(function(s){
          var m=s.trim().match(/^#?([0-9a-f]{6})$/i),rgb=s.match(/^\s*(\d+)\s+(\d+)\s+(\d+)/),c=null;
          if(m)c='#'+m[1].toLowerCase();
          else if(rgb)c='#'+rgb.slice(1).map(function(v){return ('0'+Math.min(255,+v).toString(16)).slice(-2)}).join('');
          if(c&&!document.querySelector('.sw[title="'+c+'"]')){mine.push(c);swatch(c)}
        });
        try{localStorage.setItem('pixel-pal',JSON.stringify(mine))}catch(e){}
      };
      r.readAsText(f);
    });
  });
  btn('palOut','Export palette',function(){
    var t='GIMP Palette\nName: sprite\n#\n';
    document.querySelectorAll('.sw').forEach(function(b){var n=parseInt(b.title.slice(1),16);t+=(n>>16)+' '+(n>>8&255)+' '+(n&255)+'\n'});
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t]));a.download='palette.gpl';document.body.appendChild(a);a.click();a.remove();
  });

  var bc=btn('backC','',function(){var c=color;setColor(back);second(c);readColor();drawPicker()});
  bc.title='Second color (hold S and right-click to paint with it). Click to swap.';bc.setAttribute('aria-label',bc.title);bc.style.cssText="width:22px;height:22px;border:2px solid #888;padding:0";
  $('pal').insertBefore(bc,$('color').nextSibling);second(back);

  ICONS.Lasso='..####../.#....#./#......#/#.....#./.#####../..#...../..#...../...#....';
  KEYS.Lasso='Q';
  button($('tools'),'Lasso',function(){tool='Lasso';ui()});
  document.addEventListener('keydown',function(e){
    if(e.key==='Alt')e.preventDefault();
    if(e.key.toLowerCase()==='q'&&!e.ctrlKey&&!e.metaKey&&!/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)){tool='Lasso';ui()}
  });
  ui();
})();
