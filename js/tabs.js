// Sprite tabs: each tab keeps its own canvas, layers, frames and undo history.
(function(){
  var KEY='pixel-tabs',tabs=[{name:'Sprite 1'}],at=0,busy=false;
  try{
    var s=JSON.parse(localStorage.getItem(KEY));
    if(s&&s.list[s.at]){tabs=s.list;at=s.at}
  }catch(e){}
  var bar=document.createElement('div');bar.id='tabs';bar.setAttribute('role','tablist');document.querySelector('main').appendChild(bar);

  function saveTabs(){
    if(!ready)return;
    try{localStorage.setItem(KEY,JSON.stringify({at:at,list:tabs.map(function(t,i){return {name:t.name,data:i===at?null:t.data}})}))}
    catch(e){$('status').textContent='Tabs too big to autosave, use Save'}
  }
  var store0=store;
  store=function(){store0();saveTabs()};
  window.addEventListener('beforeunload',saveTabs);

  function free(){return ready&&!busy&&!start}
  function stash(){
    stop();sel=null;var t=tabs[at];
    if(window.History_)History_.keep();
    t.data=pack();
    t.doc={tl:tlid,w:CW,h:CH,frames:frames,layers:layers,tags:tags,slices:slices,cur:cur,layer:layer,undo:undo,redo:redo,fps:$('fps').value,zoom:zoom};
  }
  function show(i){
    var t=tabs[i],d=t.doc,c=color;at=i;
    if(d){
      tlid=d.tl;setSize(d.w,d.h);frames=d.frames;layers=d.layers;tags=d.tags;slices=d.slices;cur=d.cur;layer=d.layer;undo=d.undo;redo=d.redo;$('fps').value=d.fps;
      ui();setZoom(d.zoom);draw();autosave();
    }else{
      busy=true;undo=[];redo=[];
      unpack(t.data,function(apply){busy=false;apply();setColor(c);setZoom(1);draw();if(window.History_)History_.restore()},function(){busy=false;blankDoc(CW,CH);$('status').textContent='Could not restore that tab'});
    }
  }
  function blankDoc(n,hh){
    tlid=newTl();setSize(n,hh);layers=[{name:'Layer 1',show:true}];tags=[];slices=[];frames=[[blank()]];cur=layer=0;undo=[];redo=[];sel=null;ui();setZoom(1);draw();
  }
  function add(name,n,m){
    stash();
    var k=1;while(!name){name='Sprite '+k++;if(tabs.some(function(t){return t.name===name}))name=''}
    tabs.push({name:name});at=tabs.length-1;blankDoc(n,m);
  }
  function go(i){if(i!==at&&free()){stash();show(i)}}
  function newTab(){
    if(!free())return;
    askSize('New sprite','Create',function(w,h){add('',w,h)});
  }
  function close(i){
    if(!free())return;
    dlg({title:'Close '+tabs[i].name+'?',text:'This cannot be undone. Use Save first to keep a copy.',ok:'Close',danger:true},function(){
      if(tabs.length===1){tabs[0]={name:'Sprite 1'};blankDoc(CW,CH);return draw()}
      if(i===at){tabs.splice(i,1);show(Math.min(i,tabs.length-1))}
      else{tabs.splice(i,1);if(i<at)at--;draw();autosave()}
    });
  }
  function draw(){
    bar.textContent='';
    tabs.forEach(function(t,i){
      var w=document.createElement('span');w.className=i===at?'tab on':'tab';bar.appendChild(w);
      var b=button(w,t.name,function(){go(i)});b.title='Double-click to rename';b.setAttribute('role','tab');b.setAttribute('aria-selected',i===at);
      function rename(){dlg({title:'Rename sprite',value:t.name,type:'text',max:30,ok:'Rename'},function(v){t.name=v;draw();autosave()})}
      b.ondblclick=rename;
      if(i===at){var r=button(w,'\u270e',rename);r.title='Rename';r.setAttribute('aria-label','Rename '+t.name)}
      button(w,'\u00d7',function(){close(i)}).setAttribute('aria-label','Close '+t.name);
    });
    button(bar,'+',newTab).setAttribute('aria-label','New sprite');
  }

  // Used by the start menu to move whole sets of tabs in and out.
  window.workspace={
    free:free,go:go,
    // Opens a blank sprite in a new tab, keeping the current one.
    add:function(name,w,h){if(!free())return false;add(name,w,h);draw();return true},
    read:function(){
      if(!free())return null;
      return {at:at,list:tabs.map(function(t,i){return {name:t.name,data:i===at?pack():t.data}})};
    },
    load:function(s,done,kept){
      var data=s.list[s.at].data,before;
      clearTimeout(pending);stop();
      if(!kept)try{
        before=localStorage.getItem('pixel-editor');
        localStorage.setItem('pixel-editor',data);
        localStorage.setItem(KEY,JSON.stringify({at:s.at,list:s.list.map(function(t,i){return {name:t.name,data:i===s.at?null:t.data}})}));
      }catch(e){
        try{if(before)localStorage.setItem('pixel-editor',before)}catch(x){}
        return false;
      }
      var c=color;busy=true;ready=false;
      unpack(data,function(apply){
        busy=false;tabs=s.list.map(function(t){return {name:t.name,data:t.data}});at=s.at;undo=[];redo=[];
        apply();setColor(c);setZoom(1);draw();if(kept&&window.bigRestored)bigRestored();store();if(window.History_)History_.restore();done(true);
      },function(){busy=false;ready=true;done(false)});
      return true;
    }
  };

  $('newP').onclick=newTab;
  $('file').onchange=function(){
    var f=this.files[0];this.value='';if(!f)return;
    var r=new FileReader(),no=function(){dlg({title:'Cannot open file',text:'That file is not a project saved by this editor.',cancel:null})};
    r.onload=function(){unpack(r.result,function(apply){if(free()){add(f.name.replace(/\.json$/i,''),CW,CH);apply();draw()}},no)};
    r.readAsText(f);
  };
  document.addEventListener('keydown',function(e){
    if(!e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open]'))return;
    var c=e.code;
    if(c==='KeyN')newTab();else if(c==='KeyW')close(at);
    else if(c==='Comma')go((at+tabs.length-1)%tabs.length);else if(c==='Period')go((at+1)%tabs.length);
    else return;
    e.preventDefault();
  });
  draw();
})();
readColor();drawPicker();
// The tab strip spans exactly the canvas area, so the active tab joins it at every screen size.
(function(){
  var w=$('wrap'),bar=$('tabs');
  function line(){bar.style.left=w.offsetLeft+'px';bar.style.width=w.offsetWidth+'px'}
  if(window.ResizeObserver)new ResizeObserver(line).observe(w);
  window.addEventListener('resize',line);line();
})();
