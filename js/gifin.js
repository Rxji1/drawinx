// GIF import: opens an animated GIF as a new sprite. Chrome 76 has no ImageDecoder, so it decodes here.
(function(){
  function readGif(b){
    var at=0;
    function byte(){if(at>=b.length)throw 0;return b[at++]}
    function word(){var a=byte();return a|byte()<<8}
    function table(n){var t=[];for(var i=0;i<n;i++)t.push([byte(),byte(),byte()]);return t}
    function blocks(){var out=[],n;while((n=byte()))for(var i=0;i<n;i++)out.push(byte());return out}
    if(String.fromCharCode(b[0],b[1],b[2])!=='GIF')throw 0;
    at=6;
    var w=word(),h=word(),flags=byte();at+=2;
    if(!w||!h||w>4096||h>4096)throw 'big';
    var global=flags&128?table(2<<(flags&7)):null;
    var screen=new Uint8ClampedArray(w*h*4),frames=[],gce={delay:0,clear:-1,dispose:0},total=0;
    while(at<b.length){
      var kind=byte();
      if(kind===0x3b)break;
      if(kind===0x21){
        var label=byte(),data=blocks();
        if(label===0xf9&&data.length>=4)gce={delay:data[1]|data[2]<<8,clear:data[0]&1?data[3]:-1,dispose:data[0]>>2&7};
        continue;
      }
      if(kind!==0x2c)throw 0;
      var x0=word(),y0=word(),fw=word(),fh=word(),f=byte(),pal=f&128?table(2<<(f&7)):global;
      var min=byte(),ix=lzw(blocks(),min,fw*fh);
      if(!pal)throw 0;
      total+=w*h;if(frames.length>=256||total>4e7)throw 'long';
      var before=gce.dispose===3?screen.slice():null;
      // Interlaced images store their rows in four passes.
      var rows=[];
      if(f&64)[[0,8],[4,8],[2,4],[1,2]].forEach(function(p){for(var y=p[0];y<fh;y+=p[1])rows.push(y)});
      for(var r=0;r<fh;r++)for(var x=0;x<fw;x++){
        var y=f&64?rows[r]:r,c=ix[r*fw+x];
        if(c===gce.clear||!pal[c]||x0+x>=w||y0+y>=h)continue;
        var o=((y0+y)*w+x0+x)*4;screen[o]=pal[c][0];screen[o+1]=pal[c][1];screen[o+2]=pal[c][2];screen[o+3]=255;
      }
      frames.push({data:screen.slice(),delay:gce.delay<2?10:gce.delay});
      if(before)screen=before;
      else if(gce.dispose===2)for(var yy=y0;yy<Math.min(h,y0+fh);yy++)screen.fill(0,(yy*w+x0)*4,(yy*w+Math.min(w,x0+fw))*4);
      gce={delay:0,clear:-1,dispose:0};
    }
    if(!frames.length)throw 0;
    return {w:w,h:h,frames:frames};
  }
  function lzw(data,min,size){
    if(min<2||min>8||size>16777216)throw 0;
    var out=new Uint8Array(size),n=0,clear=1<<min,prefix=new Int16Array(4096),suffix=new Uint8Array(4096),stack=new Uint8Array(4097);
    var width=min+1,next=clear+2,old=-1,first=0,bits=0,have=0,i=0;
    for(var k=0;k<clear;k++)suffix[k]=k;
    while(n<size){
      while(have<width){if(i>=data.length)return out;bits|=data[i++]<<have;have+=8}
      var code=bits&((1<<width)-1);bits>>=width;have-=width;
      if(code===clear){width=min+1;next=clear+2;old=-1;continue}
      if(code===clear+1)break;
      var c=code,top=0;
      if(old<0){if(code>=clear)throw 0;out[n++]=first=code;old=code;continue}
      if(code>next)throw 0;
      if(code===next){stack[top++]=first;c=old}
      while(c>=clear){stack[top++]=suffix[c];c=prefix[c]}
      first=c;stack[top++]=c;
      while(top&&n<size)out[n++]=stack[--top];
      if(next<4096){prefix[next]=old;suffix[next]=first;next++;if(next===1<<width&&width<12)width++}
      old=code;
    }
    return out;
  }
  // Exported GIFs are often enlarged. Find the block size shared by every frame.
  function blockSize(g){
    function gcd(a,b){while(b){var t=a%b;a=b;b=t}return a}
    var k=gcd(g.w,g.h);
    g.frames.forEach(function(f){
      if(k<2)return;
      var p=new Uint32Array(f.data.buffer);
      for(var y=0;y<g.h;y++)for(var x=0;x<g.w;x++){
        var i=y*g.w+x;
        if(x&&p[i]!==p[i-1])k=gcd(k,x);
        if(y&&p[i]!==p[i-g.w])k=gcd(k,y);
      }
    });
    // A very plain picture would shrink to almost nothing, so keep at least 16 pixels a side.
    while(k>1&&Math.min(g.w,g.h)/k<16){var d=2;while(k%d)d++;k/=d}
    return k;
  }
  function say(t){$('status').textContent=t}
  function fail(text){dlg({title:'Cannot import GIF',text:text,cancel:null})}
  function open(name,g){
    var k=blockSize(g),w=g.w/k,h=g.h/k;
    if(w>512||h>512)return fail('The picture is larger than 512 x 512 pixels.');
    if(!workspace.add(name,w,h))return say('Finish the current stroke, then import again');
    // Pick the frame rate whose whole-number holds match the GIF timing best.
    var fps=$('fps'),best=null;
    for(var rate=1;rate<=60;rate++){
      var off=g.frames.reduce(function(s,f){return s+Math.abs(Math.max(1,Math.round(f.delay*rate/100))/rate-f.delay/100)},0);
      if(!best||off<best.off-1e-9)best={rate:rate,off:off};
    }
    fps.value=best.rate;
    frames=g.frames.map(function(f){
      var c=blank(w,h),x=c.getContext('2d'),img=x.createImageData(w,h);
      for(var y=0;y<h;y++)for(var i=0;i<w;i++){
        var from=(y*k*g.w+i*k)*4;img.data.set(f.data.subarray(from,from+4),(y*w+i)*4);
      }
      x.putImageData(img,0,0);c.hold=Math.max(1,Math.round(f.delay*best.rate/100));return [c];
    });
    cur=layer=0;ui();autosave();
    var note='Imported '+frames.length+' frame'+(frames.length>1?'s':'')+(k>1?', shrunk '+k+'x to its original pixels':'');
    setTimeout(function(){say(note)},600); // after the autosave message
  }
  var input=document.createElement('input');input.type='file';input.accept='.gif,image/gif';input.id='gifF';input.hidden=true;document.body.appendChild(input);
  var btn=document.createElement('button');btn.type='button';btn.id='impG';btn.textContent='Import GIF';btn.dataset.name='Import GIF';btn.title='Open a GIF as a new sprite';
  $('impS').parentNode.insertBefore(btn,$('impS').nextSibling);
  btn.onclick=function(){input.click()};
  input.onchange=function(){
    var file=this.files[0];this.value='';if(!file)return;
    var r=new FileReader();
    r.onload=function(){
      var g;
      try{g=readGif(new Uint8Array(r.result))}
      catch(e){return fail(e==='long'?'The animation is too long for the editor.':e==='big'?'The picture is too large.':'That file is not a GIF this editor can read.')}
      open(file.name.replace(/\.gif$/i,'').slice(0,30),g);
    };
    r.readAsArrayBuffer(file);
  };
})();
