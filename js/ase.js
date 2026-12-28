// Aseprite import, clipping masks and dither patterns. Written for Chrome 76 (no DecompressionStream).
(function(){
  function say(t){$('status').textContent=t}
  // Minimal zlib inflate.
  function inflate(src,size){
    var out=new Uint8Array(size),n=0,at=2,bits=0,have=0;
    function get(k){while(have<k){if(at>=src.length)throw 0;bits|=src[at++]<<have;have+=8}var v=bits&((1<<k)-1);bits>>>=k;have-=k;return v}
    function tree(lens){
      var count=[],next=[],map={},code=0,i;
      lens.forEach(function(l){if(l)count[l]=(count[l]||0)+1});
      for(i=1;i<16;i++){code=(code+(count[i-1]||0))<<1;next[i]=code}
      lens.forEach(function(l,s){if(l)map[(1<<l)|next[l]++]=s});
      return map;
    }
    function sym(t){var c=1;for(var i=0;i<15;i++){c=(c<<1)|get(1);if(t[c]!==undefined)return t[c]}throw 0}
    var LB=[3,4,5,6,7,8,9,10,11,13,15,17,19,23,27,31,35,43,51,59,67,83,99,115,131,163,195,227,258],
      LE=[0,0,0,0,0,0,0,0,1,1,1,1,2,2,2,2,3,3,3,3,4,4,4,4,5,5,5,5,0],
      DB=[1,2,3,4,5,7,9,13,17,25,33,49,65,97,129,193,257,385,513,769,1025,1537,2049,3073,4097,6145,8193,12289,16385,24577];
    for(var last=0;!last;){
      last=get(1);var type=get(2),lit,dist,i;
      if(!type){
        bits=have=0;var len=src[at]|src[at+1]<<8;at+=4;out.set(src.subarray(at,at+len),n);at+=len;n+=len;continue;
      }
      if(type===1){
        var a=[];for(i=0;i<288;i++)a[i]=i<144?8:i<256?9:i<280?7:8;
        lit=tree(a);a=[];for(i=0;i<30;i++)a[i]=5;dist=tree(a);
      }else{
        var hl=get(5)+257,hd=get(5)+1,hc=get(4)+4,cl=[],order=[16,17,18,0,8,7,9,6,10,5,11,4,12,3,13,2,14,1,15];
        for(i=0;i<19;i++)cl[i]=0;
        for(i=0;i<hc;i++)cl[order[i]]=get(3);
        var ct=tree(cl),all=[];
        while(all.length<hl+hd){
          var s=sym(ct),rep=1,v=s;
          if(s===16){v=all[all.length-1];rep=3+get(2)}else if(s===17){v=0;rep=3+get(3)}else if(s===18){v=0;rep=11+get(7)}
          while(rep--)all.push(v);
        }
        lit=tree(all.slice(0,hl));dist=tree(all.slice(hl));
      }
      for(;;){
        var c=sym(lit);
        if(c===256)break;
        if(c<256){out[n++]=c;continue}
        var L=LB[c-257]+get(LE[c-257]),d=sym(dist),D=DB[d]+get(d<4?0:(d>>1)-1);
        while(L--){out[n]=out[n-D];n++}
      }
      if(n>size)throw 0;
    }
    return out;
  }
  var MODES=['source-over','multiply','screen','overlay','darken','lighten','color-dodge','color-burn','hard-light','soft-light','difference','exclusion','hue','saturation','color','luminosity','lighter'];
  function read(buf){
    var u=new Uint8Array(buf),v=new DataView(buf);
    function W(p){return v.getUint16(p,true)}function D(p){return v.getUint32(p,true)}
    function str(p){var t='';for(var i=0;i<W(p);i++)t+='%'+('0'+u[p+2+i].toString(16)).slice(-2);return decodeURIComponent(t)}
    if(u.length<128||W(4)!==0xA5E0)throw 0;
    var a={w:W(8),h:W(10),layers:[],frames:[],tags:[],pal:[],skipped:0},count=W(6),depth=W(12),opValid=D(14)&1,clear=u[28];
    if(a.w>512||a.h>512)throw 'big';
    if(count>500)throw 'long';
    var at=128,shown=[];
    for(var f=0;f<count;f++){
      var end=at+D(at),chunks=D(at+12)||W(at+6),frame={ms:W(at+8),cels:[]},p=at+16;
      if(W(at+4)!==0xF1FA)throw 0;
      for(var k=0;k<chunks;k++){
        var next=p+D(p),type=W(p+4),q=p+6;
        if(type===0x2004){
          var flags=W(q),kind=W(q+2),level=W(q+4);
          shown[level]=!!(flags&1)&&(!level||shown[level-1]);
          a.layers.push({name:str(q+16),show:shown[level],op:opValid?Math.round(u[q+12]/2.55):100,blend:MODES[W(q+10)]||'source-over',kind:kind,ref:!!(flags&64)});
        }else if(type===0x2005){
          var cel={x:v.getInt16(q+2,true),y:v.getInt16(q+4,true),op:u[q+6]/255},ct=W(q+7),li=W(q);
          if(ct===1)cel.link=W(q+16);
          else if(ct===0||ct===2){
            cel.w=W(q+16);cel.h=W(q+18);
            var size=cel.w*cel.h*depth/8;
            if(size>4194304)throw 'big';
            cel.data=ct?inflate(u.subarray(q+20,next),size):u.subarray(q+20,q+20+size);
          }else a.skipped++;
          frame.cels[li]=cel;
        }else if(type===0x2019){
          var e=q+20;
          for(var i=D(q+4);i<=D(q+8);i++){var named=W(e)&1;a.pal[i]=[u[e+2],u[e+3],u[e+4],u[e+5]];e+=6;if(named)e+=2+W(e)}
        }else if(type===0x2018){
          var t=q+10;
          for(var j=0;j<W(q);j++){a.tags.push({name:str(t+17),a:W(t),b:W(t+2),dir:['forward','reverse','pingpong','pingpong'][u[t+4]]||'forward'});t+=19+W(t+17)}
        }
        p=next;
      }
      a.frames.push(frame);at=end;
    }
    a.draw=function(cel,li){
      var c=document.createElement('canvas');c.width=cel.w;c.height=cel.h;
      var x=c.getContext('2d'),im=x.createImageData(cel.w,cel.h),d=im.data,s=cel.data;
      for(var i=0;i<cel.w*cel.h;i++){
        var px;
        if(depth===32)px=s.subarray(i*4,i*4+4);
        else if(depth===16)px=[s[i*2],s[i*2],s[i*2],s[i*2+1]];
        else px=s[i]===clear?[0,0,0,0]:a.pal[s[i]]||[0,0,0,0];
        d.set(px,i*4);
      }
      x.putImageData(im,0,0);return c;
    };
    return a;
  }
  function open(name,a){
    var keep=a.layers.map(function(l,i){return {l:l,i:i}}).filter(function(o){return o.l.kind===0&&!o.l.ref});
    if(!keep.length)throw 0;
    if(!workspace.add(name,a.w,a.h))return say('Finish the current stroke, then import again');
    var fps=$('fps'),rates=[2,4,7,12,24],best,off=1e9;
    rates.forEach(function(r){var s=a.frames.reduce(function(s,f){return s+Math.abs(Math.max(1,Math.round(f.ms*r/1000))*1000/r-f.ms)},0);if(s<off){off=s;best=r}});
    fps.value=best;
    frames=a.frames.map(function(f){
      var row=keep.map(function(o){
        var c=blank(a.w,a.h),cel=f.cels[o.i];
        if(cel&&cel.link!==undefined)cel=(a.frames[cel.link]||{cels:[]}).cels[o.i];
        if(cel&&cel.data){var x=c.getContext('2d');x.globalAlpha=cel.op;x.drawImage(a.draw(cel,o.i),cel.x,cel.y);x.globalAlpha=1}
        return c;
      });
      setHold(row,Math.max(1,Math.round(f.ms*best/1000)));return row;
    });
    layers=keep.map(function(o){return {name:o.l.name,show:o.l.show,op:o.l.op,blend:o.l.blend}});
    tags=a.tags;cur=layer=0;ui();autosave();
    var lost=a.layers.length-keep.length+a.skipped;
    setTimeout(function(){say('Imported '+frames.length+' frame(s), '+layers.length+' layer(s)'+(lost?'. Groups, tilemaps and reference layers are not kept':''))},600);
  }
  var input=document.createElement('input');input.type='file';input.accept='.ase,.aseprite';input.id='aseF';input.hidden=true;document.body.appendChild(input);
  kit.add('impS','Import Aseprite',function(){input.click()});
  input.onchange=function(){
    var file=this.files[0];this.value='';if(!file)return;
    var r=new FileReader();
    r.onload=function(){
      try{open(file.name.replace(/\.(ase|aseprite)$/i,'').slice(0,30),read(r.result))}
      catch(e){dlg({title:'Cannot import',text:e==='big'?'The picture is larger than 512 x 512 pixels.':e==='long'?'The animation is too long.':'That file is not an Aseprite file this editor can read.',cancel:null})}
    };
    r.readAsArrayBuffer(file);
  };

  // Clipping mask: the layer shows only where the layer below it has pixels.
  kit.add('lprops','Clipping mask',function(){
    if(!layer)return say('The bottom layer has nothing to clip to');
    stop();save();layers[layer].clip=!layers[layer].clip;ui();
    setTimeout(function(){say(layers[layer].name+(layers[layer].clip?' is clipped to the layer below':' is not clipped'))},500);
  });

  // Dither patterns: true means the main color, false the second color.
  var B=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]];
  var PATTERNS=[['Checker',function(x,y){return !((x+y)&1)}],['Light 25%',function(x,y){return B[y&3][x&3]<4}],['Heavy 75%',function(x,y){return B[y&3][x&3]<12}],
    ['Faint 12%',function(x,y){return B[y&3][x&3]<2}],['Dots 6%',function(x,y){return !B[y&3][x&3]}],['Rows',function(x,y){return !(y&1)}],['Columns',function(x,y){return !(x&1)}],
    ['Diagonal',function(x,y){return !((x+y)&3)}],['Back diagonal',function(x,y){return !((x-y)&3)}],['Crosshatch',function(x,y){return !((x+y)&3)||!((x-y)&3)}],
    ['Bricks',function(x,y){return !(y&3)||!((x+(y&4))&7)}],['Blocks',function(x,y){return !(((x>>1)+(y>>1))&1)}],['Mesh',function(x,y){return !(x&3)||!(y&3)}]];
  var pick=0;try{pick=(+localStorage.getItem('pixel-dither')||0)%PATTERNS.length}catch(e){}
  window.ditherMain=function(x,y){return PATTERNS[pick][1](x,y)};
  kit.add('pp','Dither pattern...',function(){
    var d=document.createElement('dialog');d.style.maxWidth='340px';
    PATTERNS.forEach(function(p,i){
      var b=document.createElement('button'),c=document.createElement('canvas');b.type='button';b.title=p[0];b.setAttribute('aria-label',p[0]);
      c.width=c.height=16;c.style.cssText='width:48px;height:48px;image-rendering:pixelated;display:block';
      var x=c.getContext('2d');for(var py=0;py<16;py++)for(var px=0;px<16;px++){x.fillStyle=p[1](px,py)?'#222':'#ddd';x.fillRect(px,py,1,1)}
      b.style.cssText='width:auto;height:auto;margin:2px;padding:3px';if(i===pick)b.style.background='var(--sel)';
      b.appendChild(c);b.onclick=function(){pick=i;try{localStorage.setItem('pixel-dither',i)}catch(e){}d.close();tool='Dither';ui()};d.appendChild(b);
    });
    d.addEventListener('close',function(){d.remove()});document.body.appendChild(d);d.showModal();
  });
  GUIDE[0][1].push(['Aseprite, clipping, dither','Sprite menu: import .ase files. Layer menu: clipping mask. Draw menu: 13 dither patterns.']);
})();
