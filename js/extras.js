// Wrap-around drawing, palette from an image, smooth upscaling and color modes.
(function(){
  function all(fn){frames.forEach(function(f){f.forEach(function(c){var x=c.getContext('2d'),d=x.getImageData(0,0,CW,CH);fn(d.data);x.putImageData(d,0,0)})})}
  function say(t){$('status').textContent=t}
  function button(text){return Array.prototype.filter.call(document.querySelectorAll('button'),function(b){return b.textContent===text})[0]}
  function num(c){var n=parseInt(c.slice(1),16);return [n>>16,n>>8&255,n&255]}
  function to(r,g,b){return '#'+(16777216+(r<<16)+(g<<8)+b).toString(16).slice(1)}
  function luma(r,g,b){return Math.round(.299*r+.587*g+.114*b)}

  var wrap=false,plot0=plot,pos0=pos,PAINT=/^(Pencil|Eraser|Dither|Shade|Line|Rect|Ellipse)$/;
  plot=function(x,y){if(wrap){x=(x%CW+CW)%CW;y=(y%CH+CH)%CH}plot0(x,y)};
  pos=function(e){
    if(!wrap||!PAINT.test(tool))return pos0(e);
    var r=view.getBoundingClientRect();
    return {x:Math.floor((e.clientX-r.left-2)/(r.width-4)*CW),y:Math.floor((e.clientY-r.top-2)/(r.height-4)*CH)};
  };
  kit.add('flipH','Wrap drawing',function(){
    wrap=!wrap;this.className=wrap?'on':'';
    var t=button('Tiled preview');if(t&&(t.className.indexOf('on')>=0)!==wrap)t.click();
  });

  var file=document.createElement('input');file.type='file';file.accept='image/*';
  file.onchange=function(){
    var f=file.files[0],img=new Image();if(!f)return;
    img.onload=function(){
      var k=Math.min(1,512/Math.max(img.width,img.height)),c=blank(Math.max(1,Math.round(img.width*k)),Math.max(1,Math.round(img.height*k))),x=c.getContext('2d');
      x.imageSmoothingEnabled=false;x.drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);
      var list=imagePalette(x.getImageData(0,0,c.width,c.height).data,32);
      if(!list.length)return say('That image has no visible colors');
      var lock=button('Lock to palette'),was=lock&&lock.className==='on',old=color;
      if(was)lock.click();
      var before=$('pal').querySelectorAll('.sw').length;
      list.forEach(function(c){setColor(c);$('addC').click()});
      setColor(old);if(was)lock.click();
      say(($('pal').querySelectorAll('.sw').length-before)+' new colors added from the image');
    };
    img.onerror=function(){say('Could not read that image')};
    img.src=URL.createObjectURL(f);file.value='';
  };
  kit.add('addC','Palette from image...',function(){file.click()});

  function upscale(n){
    if(CW*n>512||CH*n>512)return say('The result would be larger than 512 pixels');
    stop();save();sel=null;var w=CW,h=CH,old=frames;setSize(w*n,h*n);
    frames=old.map(function(f){
      var a=f.map(function(c){
        var d=blank(),x=d.getContext('2d'),src=new Uint32Array(c.getContext('2d').getImageData(0,0,w,h).data.buffer),img=x.createImageData(w*n,h*n);
        new Uint32Array(img.data.buffer).set(epx(src,w,h,n));x.putImageData(img,0,0);d.hold=c.hold;d.link=c.link;return d;
      });
      a.fid=f.fid;return a;
    });
    slices=[];ui();
  }
  kit.add('flipH','Smooth upscale 2x',function(){upscale(2)});
  kit.add('flipH','Smooth upscale 3x',function(){upscale(3)});

  var gray=false,set0=setColor;
  setColor=function(c){if(gray){var v=num(c),l=luma(v[0],v[1],v[2]);c=to(l,l,l)}set0(c)};
  kit.add('addC','Grayscale mode',function(){
    gray=!gray;this.className=gray?'on':'';
    if(!gray)return say('Grayscale off. Undo brings the colors back.');
    stop();save();all(function(d){for(var i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=luma(d[i],d[i+1],d[i+2])});
    setColor(color);readColor();drawPicker();ui();
  });
  kit.add('addC','Convert to palette colors',function(){
    var p=Array.prototype.map.call($('pal').querySelectorAll('.sw'),function(b){return num(b.title)}),memo={};
    if(!p.length)return say('The palette is empty');
    stop();save();
    all(function(d){
      for(var i=0;i<d.length;i+=4){
        if(!d[i+3])continue;
        var key=d[i]<<16|d[i+1]<<8|d[i+2],c=memo[key];
        if(!c){
          var best=1e9;
          p.forEach(function(v){var q=Math.pow(v[0]-d[i],2)+Math.pow(v[1]-d[i+1],2)+Math.pow(v[2]-d[i+2],2);if(q<best){best=q;c=v}});
          memo[key]=c;
        }
        d[i]=c[0];d[i+1]=c[1];d[i+2]=c[2];
      }
    });
    var lock=button('Lock to palette');if(lock&&lock.className!=='on')lock.click();
    ui();
  });
})();
// Palette of an image (RGBA bytes). Pixel art keeps its exact colors. Photos and noisy files are
// grouped by how alike colors look (OKLab), so small accents survive and near-copies merge.
function imagePalette(d,max){
  var count={},keys=[],total=0,i;
  for(i=0;i<d.length;i+=4){
    if(d[i+3]<200)continue;
    var k=d[i]<<16|d[i+1]<<8|d[i+2];
    if(!count[k]){count[k]=0;keys.push(k)}
    count[k]++;total++;
  }
  function hex(k){return '#'+(16777216+k).toString(16).slice(1)}
  function lab(k){
    function lin(v){v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)}
    var r=lin(k>>16),g=lin(k>>8&255),b=lin(k&255),
      l=Math.cbrt(.4122*r+.5363*g+.0514*b),m=Math.cbrt(.212*r+.6807*g+.1074*b),s=Math.cbrt(.0883*r+.2817*g+.63*b);
    return [.2105*l+.7936*m-.0041*s,1.978*l-2.4286*m+.4506*s,.0259*l+.7828*m-.8087*s];
  }
  function gap(a,b){var x=a[0]-b[0],y=a[1]-b[1],z=a[2]-b[2];return x*x+y*y+z*z}
  // Grays first (dark to light), then each hue family as a dark-to-light ramp.
  function order(list){
    return list.map(function(k){
      var v=lab(k),gray=Math.sqrt(v[1]*v[1]+v[2]*v[2])<.035;
      return {k:k,g:gray?-1:Math.floor(((Math.atan2(v[2],v[1])*180/Math.PI+375)%360)/30),l:v[0]};
    }).sort(function(a,b){return a.g-b.g||a.l-b.l}).map(function(o){return hex(o.k)});
  }
  if(keys.length<=64)return order(keys);
  // Group into 32 levels per channel; each group is stood for by its most common real color.
  var bins={};
  keys.forEach(function(k){
    var q=(k>>19)<<10|(k>>11&31)<<5|(k>>3&31),o=bins[q]||(bins[q]={n:0,top:k});
    o.n+=count[k];if(count[k]>count[o.top])o.top=k;
  });
  var pts=Object.keys(bins).map(function(q){var o=bins[q];return {k:o.top,n:o.n,v:lab(o.top),d:1e9}});
  pts.sort(function(a,b){return b.n-a.n});
  // Ignore stray specks, unless that would leave too little to choose from.
  var solid=pts.filter(function(p){return p.n>=total*.0002});
  if(solid.length>=max)pts=solid;
  // Seeds: the commonest color, then whatever is both far from those chosen and well used.
  var centers=[],next=pts[0];
  while(next&&centers.length<max){
    centers.push(next.v);
    var best=0,far=null;
    pts.forEach(function(p){
      p.d=Math.min(p.d,gap(p.v,centers[centers.length-1]));
      var score=p.d*Math.sqrt(p.n);
      // Closer than .045 looks like the same color.
      if(p.d>.002&&score>best){best=score;far=p}
    });
    next=far;
  }
  var groups;
  function assign(){
    groups=centers.map(function(){return {n:0,s:[0,0,0],m:[]}});
    pts.forEach(function(p){
      var at=0,low=1e9;
      centers.forEach(function(c,j){var g=gap(p.v,c);if(g<low){low=g;at=j}});
      var o=groups[at];o.n+=p.n;o.m.push(p);
      for(var t=0;t<3;t++)o.s[t]+=p.v[t]*p.n;
    });
  }
  for(i=0;i<8;i++){
    assign();
    centers=groups.map(function(o,j){return o.n?[o.s[0]/o.n,o.s[1]/o.n,o.s[2]/o.n]:centers[j]});
  }
  assign();
  var out=[];
  groups.forEach(function(o,j){
    // Favor a well used color near the middle, not a muddy average.
    var pick=null,score=-1;
    o.m.forEach(function(p){var v=p.n/(1+gap(p.v,centers[j])*2000);if(v>score){score=v;pick=p}});
    if(pick)out.push(pick.k);
  });
  return order(out);
}
// Scale2x and Scale3x (EPX): enlarges while rounding off stair steps, using only existing colors.
function epx(s,w,h,n){
  var out=new Uint32Array(w*n*h*n);
  function at(x,y){return s[Math.max(0,Math.min(h-1,y))*w+Math.max(0,Math.min(w-1,x))]}
  for(var y=0;y<h;y++)for(var x=0;x<w;x++){
    var A=at(x-1,y-1),B=at(x,y-1),C=at(x+1,y-1),D=at(x-1,y),E=at(x,y),F=at(x+1,y),G=at(x-1,y+1),H=at(x,y+1),I=at(x+1,y+1),o=[];
    for(var i=0;i<n*n;i++)o[i]=E;
    if(B!==H&&D!==F){
      if(n===2)o=[D===B?D:E,B===F?F:E,D===H?D:E,H===F?F:E];
      else o=[D===B?D:E,(D===B&&E!==C)||(B===F&&E!==A)?B:E,B===F?F:E,
        (D===B&&E!==G)||(D===H&&E!==A)?D:E,E,(B===F&&E!==I)||(H===F&&E!==C)?F:E,
        D===H?D:E,(D===H&&E!==I)||(H===F&&E!==G)?H:E,H===F?F:E];
    }
    for(var j=0;j<n*n;j++)out[(y*n+(j/n|0))*w*n+x*n+j%n]=o[j];
  }
  return out;
}
