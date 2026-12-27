// Timelapse, like ibisPaint: every drawing records itself, and you export the video whenever you like.
// Steps are kept per drawing in IndexedDB, so they survive reloads. Written for Chrome 76.
(function(){
  if(/^#view=/.test(location.hash))return;
  function say(t){$('status').textContent=t}
  var db=null,queue=[],last={},n=0,moved=0,busy=false,failed=false,uids=0;
  function when(fn){if(db)fn();else queue.push(fn)}
  try{
    var open=indexedDB.open('drawinx-timelapse',1);
    open.onupgradeneeded=function(){open.result.createObjectStore('s')};
    open.onsuccess=function(){db=open.result;queue.forEach(function(f){f()});queue=[]};
    open.onerror=function(){say('Timelapse is unavailable in this browser')};
  }catch(e){say('Timelapse is unavailable in this browser')}
  function steps(mode){return db.transaction('s',mode).objectStore('s')}
  function range(id){return IDBKeyRange.bound(id+':',id+':~')}

  function capture(){
    if(!ready||timer||window.guestEditing||document.querySelector('dialog[open]'))return;
    var f=frames[cur],id=tlid;
    var mark=id+JSON.stringify(layers.map(function(l){return [l.show,l.op,l.blend]}))+f.map(function(x){return (x.uid||(x.uid=++uids))+'.'+(x.ver|0)}).join();
    if(f.tl===mark)return;
    f.tl=mark;
    var c=blank();paint(c.getContext('2d'),cur,1);
    var url=c.toDataURL();
    // Only real changes are kept, so switching frames or tools adds nothing.
    if(last[id]===url)return;
    last[id]=url;
    var key=id+':'+(Date.now()*1000+n++%1000),step={w:CW,h:CH,u:url};
    when(function(){
      var t=db.transaction('s','readwrite');t.objectStore('s').put(step,key);
      t.onabort=function(){if(!failed){failed=true;say('Storage is full: timelapse stopped recording')}};
    });
  }
  view.addEventListener('pointermove',function(){if(start&&Date.now()-moved>(CW*CH>16384?600:100)){moved=Date.now();capture()}});
  window.addEventListener('pointerup',function(){setTimeout(capture,0)});
  var store0=store;
  store=function(){store0();capture()};

  function load(src){return new Promise(function(ok,no){var i=new Image();i.onload=function(){ok(i)};i.onerror=no;i.src=src})}
  function video(list,o){
    var type=['video/mp4;codecs=avc1.42E01E','video/mp4','video/webm;codecs=vp9','video/webm'].filter(function(t){return window.MediaRecorder&&MediaRecorder.isTypeSupported(t)})[0];
    var out=document.createElement('canvas'),secs=+o.len||Math.max(3,list.length/10);
    if(!type||!out.captureStream)return say('This browser cannot record video.');
    var total=Math.round(secs*30),count=Math.min(total,list.length),pick=[],i;
    for(i=0;i<count;i++)pick.push(list[count>1?Math.round(i*(list.length-1)/(count-1)):list.length-1]);
    var end=pick[pick.length-1],z=Math.max(1,Math.floor(+o.size/Math.max(end.w,end.h)));
    out.width=end.w*z+(end.w*z%2);out.height=end.h*z+(end.h*z%2);
    busy=true;say('Preparing video...');
    Promise.all(pick.map(function(s){return load(s.u)})).then(function(imgs){
      var g2=out.getContext('2d');
      function show(img){
        var k=Math.min(out.width/img.width,out.height/img.height),w=img.width*k,h=img.height*k;
        g2.imageSmoothingEnabled=false;g2.fillStyle='#fff';g2.fillRect(0,0,out.width,out.height);
        g2.drawImage(img,(out.width-w)/2,(out.height-h)/2,w,h);
      }
      var intro=o.intro?30:0,all=intro+total+60,parts=[],t=0;
      var r=new MediaRecorder(out.captureStream(30),{mimeType:type,videoBitsPerSecond:4e6}),ext=/mp4/.test(type)?'mp4':'webm';
      r.ondataavailable=function(e){if(e.data.size)parts.push(e.data)};
      r.onstop=function(){
        var a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:type}));a.download='timelapse.'+ext;
        document.body.appendChild(a);a.click();a.remove();busy=false;say('Saved timelapse.'+ext);
      };
      function frame(){
        show(t<intro?imgs[imgs.length-1]:imgs[Math.min(imgs.length-1,Math.floor((t-intro)*imgs.length/total))]);
      }
      frame();r.start();
      var clock=setInterval(function(){
        frame();
        if(t%15===0)say('Making video '+Math.min(100,Math.round(100*t/all))+'%. Keep this tab visible.');
        if(++t>all){clearInterval(clock);r.stop()}
      },1000/30);
    })['catch'](function(){busy=false;say('Could not make the video')});
  }

  function save_(){
    if(busy)return;
    stop();capture();
    when(function(){
      var list=[],req=steps('readonly').openCursor(range(tlid));
      req.onsuccess=function(){
        var c=req.result;
        if(c){list.push(c.value);c['continue']();return}
        if(!list.length)return say('Nothing recorded yet');
        formDialog({title:'Save timelapse',hint:list.length+' steps recorded for this drawing.',okText:'Save video',
          fields:[{k:'len',label:'Length',type:'select',value:'15',opts:[['15','15 seconds'],['30','30 seconds'],['60','60 seconds'],['0','All steps']]},
            {k:'size',label:'Size',type:'select',value:'720',opts:[['720','720 px'],['1080','1080 px'],['1280','1280 px']]},
            {k:'intro',label:'Show finished art first',type:'check',value:true}],
          ok:function(o){video(list,o)}});
      };
    });
  }
  function clear(){
    dlg({title:'Delete this timelapse?',text:'The recording for this drawing is erased and starts again from now.',ok:'Delete',danger:true},function(){
      var id=tlid;
      when(function(){steps('readwrite')['delete'](range(id));delete last[id];frames.forEach(function(f){delete f.tl});say('Timelapse deleted')});
    });
  }
  var box=Array.prototype.filter.call(document.querySelectorAll('#top details'),function(d){return (d.dataset.name||d.firstChild.textContent)==='Export'})[0].lastChild;
  [['tlSave','Save timelapse...',save_],['tlClear','Delete timelapse',clear]].forEach(function(a){
    var b=document.createElement('button');b.type='button';b.id=a[0];b.textContent=a[1];b.onclick=a[2];box.appendChild(b);
  });
  GUIDE[0][1].push(['Timelapse','Recorded automatically for every drawing, even after a reload. Export menu: Save timelapse. It stays in this browser and is not part of project files.']);
})();
