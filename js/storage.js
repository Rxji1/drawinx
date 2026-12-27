function pack(){return JSON.stringify({v:1,tl:tlid,size:Math.max(CW,CH),w:CW,h:CH,fps:+$('fps').value,layers:layers,tags:tags,slices:slices,cur:cur,layer:layer,color:color,holds:frames.map(holdOf),links:frames.map(function(f){return f.map(function(c){return c.link||0})}),frames:frames.map(function(f){return f.map(function(c){return (c.urlVer===(c.ver|0)?c.url:(c.urlVer=c.ver|0,c.url=c.toDataURL()))})})})}
function unpack(text,done,fail){
  try{
    var d=JSON.parse(text);
    var dw=d.w||d.size,dh=d.h||d.size;
    if(![dw,dh].every(function(v){return v>=1&&v<=512&&v%1===0})||!d.layers.length||!d.frames.length)throw 0;
    var left=d.frames.length*d.layers.length,bad=false;
    var list=d.frames.map(function(f,fi){
      if(f.length!==d.layers.length)throw 0;
      return f.map(function(url,li){
        if(url.indexOf('data:image/png;base64,')!==0)throw 0;
        var c=blank(dw,dh),img=new Image();c.link=((d.links||[])[fi]||[])[li]||null;
        img.onload=function(){c.getContext('2d').drawImage(img,0,0);if(!--left&&!bad)done()};
        img.onerror=function(){if(!bad){bad=true;fail()}};
        img.src=url;return c;
      });
    });
    function apply(){tlid=d.tl||newTl();setSize(dw,dh);if(d.fps)$('fps').value=d.fps;frames=list;tags=Array.isArray(d.tags)?d.tags:[];slices=Array.isArray(d.slices)?d.slices:[];(d.holds||[]).forEach(function(h,i){if(list[i])setHold(list[i],h)});layers=d.layers;cur=Math.min(d.cur|0,list.length-1);layer=Math.min(d.layer|0,d.layers.length-1);sel=null;if(/^#[0-9a-f]{6}$/i.test(d.color))setColor(d.color);ready=true;ui()}
    var finish=done;done=function(){finish(apply)};
  }catch(e){fail()}
}
function store(){
  clearTimeout(pending);
  if(!ready)return;
  try{localStorage.setItem('pixel-editor',pack());$('status').textContent='Autosaved'}
  catch(e){$('status').textContent='Autosave off, use Save'}
}
function autosave(){clearTimeout(pending);pending=setTimeout(store,400)}
function button(parent,label,fn){var b=document.createElement('button');b.textContent=label;b.dataset.name=label;b.onclick=fn;parent.appendChild(b);return b}

