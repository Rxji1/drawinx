// Animated GIF with standard LZW compression. Frames are encoded one at a time to keep memory low.
function gifScale(){return Math.max(1,Math.min(+$('scale').value,Math.floor(2048/Math.max(CW,CH))))}
function gif(){
  var k=gifScale(),w=CW*k,hh=CH*k;
  var data=frames.map(function(_,i){var c=blank();paint(c.getContext('2d'),i,1);return c.getContext('2d').getImageData(0,0,CW,CH).data});
  function collect(mask){
    var m=new Map(),list=[0];
    data.some(function(d){for(var i=0;i<d.length;i+=4)if(d[i+3]>127){var v=(d[i]<<16|d[i+1]<<8|d[i+2])&mask;if(!m.has(v)){m.set(v,list.length);list.push(v);if(list.length>256)return true}}return false});
    return {m:m,list:list,mask:mask};
  }
  var P=collect(0xffffff);if(P.list.length>256)P=collect(0xe0e0c0);if(P.list.length>256)P=collect(0xc0e0c0);
  var parts=[],o=[];
  function word(v){o.push(v&255,v>>8&255)}function str(t){for(var i=0;i<t.length;i++)o.push(t.charCodeAt(i))}
  function flush(){parts.push(new Uint8Array(o));o=[]}
  str('GIF89a');word(w);word(hh);o.push(0xf7,0,0);
  for(var i=0;i<256;i++){var v=P.list[i]||0;o.push(v>>16,v>>8&255,v&255)}
  o.push(0x21,0xff,11);str('NETSCAPE2.0');o.push(3,1,0,0,0);
  var done={};
  function image(fi){
    if(done[fi])return done[fi];
    var d=data[fi],ix=new Uint8Array(CW*CH);
    for(var i=0;i<ix.length;i++){var j=i*4;ix[i]=d[j+3]>127?P.m.get((d[j]<<16|d[j+1]<<8|d[j+2])&P.mask):0}
    var out=[8],block=[],bits=0,n=0,size=9,next=258,dict=new Map(),prefix=-1;
    function byte(b){block.push(b);if(block.length===255){out.push(255);for(var q=0;q<255;q++)out.push(block[q]);block=[]}}
    function emit(c){bits|=c<<n;n+=size;while(n>=8){byte(bits&255);bits>>=8;n-=8}}
    emit(256);
    for(var y=0;y<hh;y++){
      var row=(y/k|0)*CW;
      for(var x=0;x<w;x++){
        var p=ix[row+(x/k|0)];
        if(prefix<0){prefix=p;continue}
        var key=prefix*256+p,found=dict.get(key);
        if(found!==undefined){prefix=found;continue}
        emit(prefix);
        if(next===4096){emit(256);next=258;size=9;dict=new Map()}
        else{if(next>=(1<<size))size++;dict.set(key,next++)}
        prefix=p;
      }
    }
    emit(prefix);emit(257);if(n)byte(bits&255);
    if(block.length){out.push(block.length);for(var q=0;q<block.length;q++)out.push(block[q])}
    out.push(0);
    return done[fi]=new Uint8Array(out);
  }
  seq().forEach(function(fi){
    o.push(0x21,0xf9,4,9);word(Math.round(100*holdOf(frames[fi])/$('fps').value));o.push(0,0,0x2c);word(0);word(0);word(w);word(hh);o.push(0);
    flush();parts.push(image(fi));
  });
  o.push(0x3b);flush();
  var all=new Uint8Array(parts.reduce(function(s,p){return s+p.length},0)),at=0;
  parts.forEach(function(p){all.set(p,at);at+=p.length});
  return all;
}
$('gif').onclick=function(){
  $('status').textContent='Making GIF...';
  setTimeout(function(){
    var a=document.createElement('a');a.href=URL.createObjectURL(new Blob([gif()],{type:'image/gif'}));a.download='sprite.gif';document.body.appendChild(a);a.click();a.remove();
    $('status').textContent=gifScale()<+$('scale').value?'GIF saved at '+gifScale()+'x to keep it a workable size':'GIF saved';
  },30);
};
