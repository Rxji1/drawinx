// Compact binary form of a workspace for cloud saves. Lossless.
// Every cel becomes indexes into one shared palette, LZ then removes what repeats between
// frames and layers, and the result is carried in a PNG so the browser's deflate shrinks it further.
(function(){
  var MAXPX=32e6;

  function loadImage(src,ok,bad){var i=new Image();i.onload=function(){ok(i)};i.onerror=bad;i.src=src}
  function canvas(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c}

  function lz(src){
    var n=src.length,out=new Uint8Array(n+(n>>3)+64),o=0,head=new Int32Array(65536),i=0,lit=0;
    function num(v){while(v>127){out[o++]=v&127|128;v>>>=7}out[o++]=v}
    function hash(p){return Math.imul(src[p]|src[p+1]<<8|src[p+2]<<16|src[p+3]<<24,-1640531535)>>>16}
    function flush(end){if(end>lit){num((end-lit)*2);out.set(src.subarray(lit,end),o);o+=end-lit}}
    // The last offset used is tried too: an unchanged area of the next frame repeats at the same distance.
    var last=0;
    function run(at){var m=0;while(i+m<n&&src[at+m]===src[i+m])m++;return m}
    while(i<n){
      var len=0,dist=0;
      if(last&&i>=last){len=run(i-last);dist=last}
      if(i+4<=n){
        var h=hash(i),at=head[h]-1;head[h]=i+1;
        if(at>=0){var l=run(at);if(l>len){len=l;dist=i-at}}
      }
      if(len>=8){
        flush(i);num(len*2+1);num(dist);last=dist;
        for(var k=i+1,end=Math.min(i+len,n-3),step=len>512?16:1;k<end;k+=step)head[hash(k)]=k+1;
        i+=len;lit=i;
      }else i++;
    }
    flush(n);
    return out.subarray(0,o);
  }
  function unlz(src,size){
    var out=new Uint8Array(size),i=0,o=0;
    function num(){var v=0,s=0,b;do{b=src[i++];v+=(b&127)*Math.pow(2,s);s+=7}while(b&128);return v}
    while(o<size){
      var t=num(),len=Math.floor(t/2);
      if(!len||o+len>size)throw 0;
      if(t%2){var d=num();if(!d||d>o)throw 0;for(var k=0;k<len;k++,o++)out[o]=out[o-d]}
      else{out.set(src.subarray(i,i+len),o);i+=len;o+=len}
    }
    return out;
  }

  // File layout inside the PNG: 4 bytes length, then the LZ data. Three bytes per opaque pixel.
  function toPng(bytes,done){
    var total=bytes.length+4,w=Math.min(1024,Math.ceil(Math.sqrt(total/3))),h=Math.ceil(total/3/w);
    var c=canvas(w,h),x=c.getContext('2d'),img=x.createImageData(w,h),d=img.data,all=new Uint8Array(total);
    new DataView(all.buffer).setUint32(0,bytes.length);all.set(bytes,4);
    for(var p=0,q=0;q<d.length;q+=4){d[q]=all[p++]|0;d[q+1]=all[p++]|0;d[q+2]=all[p++]|0;d[q+3]=255}
    x.putImageData(img,0,0);
    c.toBlob(done,'image/png');
  }
  function fromPng(blob,done,bad){
    var url=URL.createObjectURL(blob);
    loadImage(url,function(img){
      URL.revokeObjectURL(url);
      var c=canvas(img.width,img.height),x=c.getContext('2d');x.drawImage(img,0,0);
      var d=x.getImageData(0,0,c.width,c.height).data,all=new Uint8Array(c.width*c.height*3);
      for(var p=0,q=0;q<d.length;q+=4){all[p++]=d[q];all[p++]=d[q+1];all[p++]=d[q+2]}
      var len=new DataView(all.buffer).getUint32(0);
      if(len>all.length-4)return bad();
      done(all.subarray(4,4+len));
    },function(){URL.revokeObjectURL(url);bad()});
  }

  // snap is what workspace.read() returns. done(problem, blob)
  function encode(snap,done){
    var urls=[],sizes=[],px=0,head;
    try{
      head={at:snap.at,list:snap.list.map(function(t){
        var d=JSON.parse(t.data),w=d.w||d.size,h=d.h||d.size;
        d.frames=d.frames.map(function(f){f.forEach(function(u){urls.push(u);sizes.push([w,h]);px+=w*h});return f.length});
        // The session's history id is only meaningful in this browser.
        delete d.tl;
        return {name:t.name,d:d};
      })};
    }catch(e){return done('This workspace could not be read.')}
    if(px>MAXPX)return done('This workspace is too big for a cloud save. Save its sprites to files instead.');
    var cels=[],i=0,colors=[0],seen=new Map([[0,0]]);
    (function next(){
      if(i===urls.length)return finish();
      loadImage(urls[i],function(img){
        var w=sizes[i][0],h=sizes[i][1],x=canvas(w,h).getContext('2d');x.drawImage(img,0,0);
        var p=new Uint32Array(x.getImageData(0,0,w,h).data.buffer),ix=new Uint32Array(p.length);
        for(var k=0;k<p.length;k++){
          var v=seen.get(p[k]);
          if(v===undefined){v=colors.length;colors.push(p[k]);seen.set(p[k],v)}
          ix[k]=v;
        }
        cels.push(ix);i++;setTimeout(next,0);
      },function(){done('A frame could not be read.')});
    })();
    function finish(){
      var blob;
      try{
        var wide=colors.length<=256?1:colors.length<=65536?2:4;
        var json=new TextEncoder().encode(JSON.stringify({wide:wide,px:px,colors:colors,snap:head}));
        var all=new Uint8Array(4+json.length+px*wide),view=new DataView(all.buffer),o=4+json.length;
        view.setUint32(0,json.length);all.set(json,4);
        cels.forEach(function(ix){
          for(var k=0;k<ix.length;k++,o+=wide){
            if(wide===1)all[o]=ix[k];else if(wide===2)view.setUint16(o,ix[k]);else view.setUint32(o,ix[k]);
          }
        });
        var small=lz(all),framed=new Uint8Array(small.length+4);
        new DataView(framed.buffer).setUint32(0,all.length);framed.set(small,4);
        toPng(framed,function(b){done(b?'':'Could not compress the workspace.',b)});
      }catch(e){done('Not enough memory to compress this workspace.')}
    }
  }

  // done(problem, snap)
  function decode(blob,done){
    function bad(){done('This cloud save is damaged or from a newer version.')}
    fromPng(blob,function(framed){
      var snap;
      try{
        var size=new DataView(framed.buffer,framed.byteOffset).getUint32(0);
        if(size>MAXPX*4+4e6)throw 0;
        var all=unlz(framed.subarray(4),size),view=new DataView(all.buffer),n=view.getUint32(0);
        var meta=JSON.parse(new TextDecoder().decode(all.subarray(4,4+n))),o=4+n,wide=meta.wide;
        var colors=new Uint32Array(meta.colors);
        snap={at:meta.snap.at,list:meta.snap.list.map(function(t){
          var d=t.d,w=d.w||d.size,h=d.h||d.size;
          d.frames=d.frames.map(function(layers){
            var f=[];
            for(var l=0;l<layers;l++){
              var c=canvas(w,h),x=c.getContext('2d'),img=x.createImageData(w,h),p=new Uint32Array(img.data.buffer);
              for(var k=0;k<p.length;k++,o+=wide)p[k]=colors[wide===1?all[o]:wide===2?view.getUint16(o):view.getUint32(o)];
              x.putImageData(img,0,0);f.push(c.toDataURL());
            }
            return f;
          });
          return {name:t.name,data:JSON.stringify(d)};
        })};
      }catch(e){return bad()}
      done('',snap);
    },bad);
  }

  window.packer={encode:encode,decode:decode};
})();
