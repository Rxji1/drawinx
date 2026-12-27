// Selection grow/shrink/border/scale/rotate, next-frame onion, hex color, palette from sprite, more blend modes.
(function(){
  var add=kit.add,full=kit.full,fromFull=kit.fromFull,next=false;
  function say(t){$('status').textContent=t}
  function morph(mode){
    if(!sel)return say('Select an area first');
    var m=full(sel),o=new Uint8Array(CW*CH);
    for(var y=0;y<CH;y++)for(var x=0;x<CW;x++){
      var i=y*CW+x,any=0,all=1;
      [[0,0],[1,0],[-1,0],[0,1],[0,-1]].forEach(function(d){
        var X=x+d[0],Y=y+d[1],v=X>=0&&Y>=0&&X<CW&&Y<CH?m[Y*CW+X]:0;any|=v;all&=v;
      });
      o[i]=mode==='grow'?any:mode==='shrink'?all:m[i]&(all^1);
    }
    sel=fromFull(o);tool='Select';ui();
  }
  add('flipH','Expand selection',function(){morph('grow')});
  add('flipH','Contract selection',function(){morph('shrink')});
  add('flipH','Border selection',function(){morph('border')});

  // Nearest-neighbor, so no new in-between colors appear.
  function transform(k,deg){
    var f=lift(),src=f.pix,w=src.width,h=src.height,r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
    var W=Math.max(1,Math.ceil((Math.abs(w*c)+Math.abs(h*s))*k-1e-6)),H=Math.max(1,Math.ceil((Math.abs(w*s)+Math.abs(h*c))*k-1e-6));
    var q=document.createElement('canvas');q.width=W;q.height=H;
    var a=src.getContext('2d').getImageData(0,0,w,h).data,out=q.getContext('2d').createImageData(W,H),mask=new Uint8Array(W*H),big=null;
    // RotSprite: enlarge 8x with Scale2x before sampling, so rotated edges stay clean.
    if(k===1&&deg%90&&w*h<=65536){
      var p=new Uint32Array(a.slice().buffer);
      for(var m=1;m<8;m*=2)p=epx(p,w*m,h*m,2);
      big=new Uint8Array(p.buffer);
    }
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){
      var u=(x+.5-W/2)/k,v=(y+.5-H/2)/k,X=Math.floor(u*c+v*s+w/2),Y=Math.floor(v*c-u*s+h/2);
      if(X<0||Y<0||X>=w||Y>=h)continue;
      var i=(y*W+x)*4,j=(Y*w+X)*4;
      if(big)j=(Math.floor((v*c-u*s+h/2)*8)*w*8+Math.floor((u*c+v*s+w/2)*8))*4;
      for(var n=0;n<4;n++)out.data[i+n]=(big||a)[j+n];
      mask[y*W+x]=out.data[i+3]?1:0;
    }
    q.getContext('2d').putImageData(out,0,0);
    var nx=sel.x+Math.round((sel.w-W)/2),ny=sel.y+Math.round((sel.h-H)/2);
    save();f.pix=q;sel.w=W;sel.h=H;sel.mask=mask;place(f,nx,ny);tool='Select';ui();
  }
  function ask(title,text,value,min,max,fn){
    if(!sel)return say('Select an area first');
    stop();dlg({title:title,text:text,value:value,type:'number',min:min,max:max,ok:'Apply'},fn);
  }
  add('flipH','Scale selection...',function(){ask('Scale selection','Percent of current size.',200,10,800,function(p){transform(p/100,0)})});
  add('flipH','Rotate by angle...',function(){ask('Rotate selection','Degrees clockwise.',45,-359,359,function(d){transform(1,d)})});

  var draw=render;
  render=function(){
    draw();
    if(next&&!timer&&cur<frames.length-1){g.globalAlpha=.2;paint(g,cur+1,S);g.globalAlpha=1}
  };
  add('fl','Onion next frame',function(){next=!next;this.className=next?'on':'';render()});

  function pick(c){setColor(c);readColor();drawPicker()}
  add('addC','Hex color...',function(){
    dlg({title:'Hex color',value:color,type:'text',max:7,ok:'Use'},function(v){
      if(!/^#[0-9a-f]{6}$/i.test(v))return say('Use a color like #ff8800');
      pick(v.toLowerCase());
    });
  });
  add('addC','Palette from sprite',function(){
    var found={},old=color;
    frames.forEach(function(f){f.forEach(function(c){
      var d=c.getContext('2d').getImageData(0,0,CW,CH).data;
      for(var i=0;i<d.length;i+=4)if(d[i+3]===255)found[hex(d,i)]=1;
    })});
    var list=Object.keys(found);
    list.slice(0,64).forEach(function(c){setColor(c);$('addC').click()});
    pick(old);say(list.length>64?'Added from the first 64 colors':'Sprite colors are in the palette');
  });

  ['color-dodge:Color dodge','color-burn:Color burn','hard-light:Hard light','soft-light:Soft light','difference:Difference','exclusion:Exclusion','hue:Hue','saturation:Saturation','color:Color','luminosity:Luminosity'].forEach(function(s){BLENDS.push(s.split(':'))});
  GUIDE[0][1].push(['Transform a selection','Edit menu: expand, contract, border, scale or rotate by any angle.']);
})();
