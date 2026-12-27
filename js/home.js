// Start screen and workspaces. A workspace is a named set of sprite tabs.
// The open workspace stays in the usual autosave keys; the others are kept in pixel-ws-<id>.
(function(){
  if(/^#view=/.test(location.hash))return;
  var INDEX='pixel-ws',hadWork=false;
  // Which screen was showing last, so a reload returns to it.
  var SCREEN='pixel-screen';
  function screenIs(name){try{localStorage.setItem(SCREEN,name)}catch(e){}}
  try{hadWork=!!localStorage.getItem('pixel-editor')}catch(e){}

  function readIndex(){
    try{var s=JSON.parse(localStorage.getItem(INDEX));if(s&&Array.isArray(s.list))return s}catch(e){}
    return {cur:null,list:[]};
  }
  function writeIndex(s){try{localStorage.setItem(INDEX,JSON.stringify(s));return true}catch(e){return false}}
  function newId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6)}
  function find(s,id){return s.list.filter(function(w){return w.id===id})[0]}

  var index=readIndex();
  // Work made before workspaces existed becomes the first one.
  if(!find(index,index.cur)){
    index.cur=null;
    if(hadWork){var first={id:newId(),name:'My workspace',time:Date.now(),count:1};index.list.push(first);index.cur=first.id;writeIndex(index)}
  }
  var mine=index.cur;

  // Another browser tab switched workspaces: stop autosaving so this page cannot overwrite it.
  window.addEventListener('storage',function(e){
    if(e.key!==INDEX||readIndex().cur===mine)return;
    ready=false;clearTimeout(pending);
    dlg({title:'Workspace changed',text:'Another browser tab opened a different workspace. Reload to continue here.',ok:'Reload',cancel:null},
      function(){location.reload()},function(){location.reload()});
  });

  function el(tag,parent,cls,text){
    var n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;
    if(parent)parent.appendChild(n);return n;
  }
  function btn(parent,cls,text,fn){var b=el('button',parent,cls,text);b.type='button';b.onclick=fn;return b}
  function fail(title,text){dlg({title:title,text:text,cancel:null})}

  // Records the open workspace in the index (creating its entry the first time it is kept).
  function touch(s,snap){
    var w=find(s,mine);
    if(!w){w={id:newId(),name:'My workspace'};s.list.push(w);mine=s.cur=w.id}
    w.time=Date.now();w.count=snap.list.length;
    return w;
  }

  // Work drawn on a first visit, before any reload, also counts as a workspace.
  function adopt(){
    var snap=!mine&&workspace.read();
    if(!snap||!(undo.length||snap.list.length>1))return;
    var s=readIndex();touch(s,snap);writeIndex(s);
  }

  // Draws the first frame of a saved sprite.
  function thumb(data){
    var c=document.createElement('canvas');c.className='thumb';
    try{
      var d=JSON.parse(data),w=d.w||d.size,h=d.h||d.size,f=d.frames[0];
      c.width=w;c.height=h;
      var x=c.getContext('2d'),imgs=f.map(function(){return new Image()}),left=imgs.length;
      imgs.forEach(function(img,n){
        img.onload=function(){
          if(--left)return;
          d.layers.forEach(function(l,k){
            if(!l.show)return;
            x.globalAlpha=(l.op==null?100:l.op)/100;x.globalCompositeOperation=l.blend||'source-over';x.drawImage(imgs[k],0,0);
          });
        };
        img.src=f[n];
      });
    }catch(e){}
    return c;
  }

  var home=null,side,main,foot;
  var ART={
    home:'...##.../..####../.######./########/.#....#./.#.##.#./.#.##.#./.######.',
    play:ACT.play[1],open:ACT.openFile[1],
    plus:'...##.../...##.../...##.../########/########/...##.../...##.../...##...',
    recent:'..####../.#....#./#..#...#/#..#...#/#..###.#/#......#/.#....#./..####..',
    up:'...##.../..####../.######./...##.../...##.../...##.../######../########',
    down:'...##.../...##.../...##.../.######./..####../...##.../......../########',
    user:'..####../..####../..####../...##.../.######./########/########/########'
  };
  // Same mask technique as the menu icons, so they follow the button's text color.
  function pix(parent,name){
    var c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=8;
    ART[name].split('/').forEach(function(row,j){for(var i=0;i<8;i++)if(row[i]==='#')x.fillRect(i,j,1,1)});
    var n=el('i',parent,'pix'),url='url('+c.toDataURL()+')';
    ['-webkit-mask-image','mask-image'].forEach(function(p){n.style.setProperty(p,url)});
    return n;
  }
  function item(label,icon,fn,cls){var b=btn(main,cls?'item '+cls:'item','',fn);pix(b,icon);el('span',b,'',label);return b}
  // A framed window with a title strip, matching the editor's outlined tabs.
  function panel(title){
    main.textContent='';
    var p=el('div',main,title==='Recent works'?'win wide':'win');el('h1',p,'',title);return el('div',p,'body');
  }
  function status(){
    var n=readIndex().list.length;
    foot.textContent=n+(n===1?' workspace':' workspaces')+' \u00b7 saved in this browser';
  }

  function close(){if(!home)return;screenIs('editor');home.close();home.remove();home=null}

  // Saves the open workspace aside, then loads another one. target: {id, snap, name}
  function switchTo(target){
    if(!workspace.free())return fail('Please wait','The current sprite is still loading.');
    adopt();
    var old=workspace.read(),s=readIndex(),oldId=null;
    if(mine){
      touch(s,old);oldId=mine;
      try{localStorage.setItem(INDEX+'-'+oldId,JSON.stringify(old))}
      catch(e){return fail('Storage is full','Nothing was changed. Save your sprites to files, or delete an old workspace, then try again.')}
    }
    var key=INDEX+'-'+target.id,kept=null;
    try{kept=localStorage.getItem(key);localStorage.removeItem(key)}catch(e){}
    function undoIt(){
      try{if(kept)localStorage.setItem(key,kept)}catch(e){}
      fail('Could not open workspace','Your current workspace was kept. Storage may be full or the saved data damaged.');
    }
    var started=workspace.load(target.snap,function(ok){
      if(!ok){workspace.load(old,function(){try{if(oldId)localStorage.removeItem(INDEX+'-'+oldId)}catch(e){}});return undoIt()}
      var w=find(s,target.id);
      if(!w){w={id:target.id,name:target.name};s.list.push(w)}
      w.time=Date.now();w.count=target.snap.list.length;
      s.cur=mine=target.id;writeIndex(s);
      close();
    });
    if(!started)undoIt();
  }

  function openWorkspace(id,sprite){
    if(id===mine){close();if(sprite!==undefined)workspace.go(sprite);return}
    var snap=null;
    try{snap=JSON.parse(localStorage.getItem(INDEX+'-'+id))}catch(e){}
    if(!snap||!snap.list||!snap.list[snap.at])return fail('Cannot open workspace','Its saved data is missing.');
    if(sprite!==undefined)snap.at=sprite;
    switchTo({id:id,snap:snap});
  }

  function newWorkspace(){
    var n=readIndex().list.length+1;
    formDialog({title:'New workspace',hint:'Size is in pixels, 1 to 512.',okText:'Create',
      fields:[{k:'name',label:'Name',type:'text',value:'Workspace '+n},{k:'w',label:'Width',type:'number',min:1,max:512,value:32},{k:'h',label:'Height',type:'number',min:1,max:512,value:32}],
      check:function(p){
        if(!p.name.trim())return 'Please enter a name.';
        return [+p.w,+p.h].every(function(v){return v>=1&&v<=512&&v%1===0})?'':'Use whole numbers from 1 to 512.';
      },
      ok:function(p){
        var w=+p.w,h=+p.h,data=JSON.stringify({v:1,size:Math.max(w,h),w:w,h:h,fps:7,layers:[{name:'Layer 1',show:true}],tags:[],slices:[],cur:0,layer:0,color:color,holds:[1],frames:[[blank(w,h).toDataURL()]]});
        switchTo({id:newId(),name:p.name.trim(),snap:{at:0,list:[{name:'Sprite 1',data:data}]}});
      }});
  }

  function drawSide(){
    side.textContent='';status();
    el('h2',side,'tabhead','Last opened');
    var w=find(readIndex(),mine),snap=workspace.read(),box=el('div',side,'sidebody');
    if(!snap){el('p',box,'','Loading\u2026');return}
    if(!w){el('p',box,'','Nothing yet. Start a new workspace.');return}
    el('h3',box,'',w.name);
    var list=el('div',box,'sprites');
    snap.list.forEach(function(t,i){
      var b=btn(list,i===snap.at?'sprite on':'sprite','',function(){openWorkspace(w.id,i)});
      b.appendChild(thumb(t.data));el('span',b,'',t.name);
    });
  }

  function drawMenu(){
    var box=panel('Start'),head=main.firstChild;
    var has=!!find(readIndex(),mine),saved=main;
    // The first few palette colors, as on the editor's sidebar.
    var strip=el('div',box,'strip');
    Array.prototype.slice.call(document.querySelectorAll('.sw'),0,10).forEach(function(s){el('i',strip).style.background=s.title});
    main=box;
    item(has?'Continue':'Start drawing','play',close,'primary');
    item('New workspace','plus',newWorkspace);
    item('Recent works','recent',drawRecent);
    item('Open sprite file','open',function(){close();$('openFile').click()});
    var who=account.email();
    if(who){
      el('p',box,'who','Logged in as '+who);
      var up=item('Save to cloud','up',function(){saveCloud(up)});
      item('Cloud saves','down',drawCloud);
      item('Log out','user',function(){account.logOut(redraw)})}
    else{item('Log in','user',function(){account.logIn(redraw)});item('Sign up','user',function(){account.signUp(redraw)})}
    main=saved;status();
    box.querySelector('button').focus();
  }

  function kb(n){return n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(1)+' MB'}

  function saveCloud(button){
    adopt();
    var snap=workspace.read();
    if(!snap)return fail('Please wait','The current sprite is still loading.');
    var s=readIndex(),w=touch(s,snap);
    if(!writeIndex(s))return fail('Storage is full','Free some space, then try again.');
    var label=button.querySelector('span');
    function busy(on){button.disabled=on;label.textContent=on?'Saving...':'Save to cloud'}
    busy(true);
    cloud.save(w.id,w.name,snap,function(go){
      busy(false);
      dlg({title:'Replace cloud copy?',text:'The cloud copy of '+w.name+' was saved by another device or browser. Saving replaces it.',ok:'Replace',danger:true},
        function(){busy(true);go()});
    },function(problem,size,same){
      busy(false);
      if(problem)return fail('Not saved',problem);
      dlg({title:same?'Already saved':'Saved to cloud',text:same?'Nothing changed, so nothing was uploaded.':w.name+' was saved ('+kb(size)+').',cancel:null});
    });
  }

  // Puts a downloaded workspace into this browser and opens it.
  function openCloud(entry,snap,opened){
    function finish(){
      var s=readIndex(),w=find(s,entry.id);
      if(w){w.name=entry.name;writeIndex(s)}
      opened();
    }
    function go(){
      if(entry.id!==mine){
        switchTo({id:entry.id,name:entry.name,snap:snap});
        // switchTo closes the menu once the workspace has loaded.
        (function wait(n){if(mine===entry.id&&!home)finish();else if(n<100)setTimeout(function(){wait(n+1)},100)})(0);
        return;
      }
      var old=workspace.read();
      if(!old)return fail('Please wait','The current sprite is still loading.');
      var started=workspace.load(snap,function(ok){
        if(!ok){workspace.load(old,function(){});return fail('Could not open','Your copy in this browser was kept.')}
        var s=readIndex(),w=find(s,mine);
        if(w){w.time=Date.now();w.count=snap.list.length;writeIndex(s)}
        finish();close();
      });
      if(!started)fail('Could not open','Storage may be full. Your copy in this browser was kept.');
    }
    adopt();
    if(!find(readIndex(),entry.id))return go();
    dlg({title:'Replace local copy?',text:entry.name+' is already in this browser. Opening the cloud copy replaces it.',ok:'Replace',danger:true},go);
  }

  function drawCloud(){
    var body=panel('Cloud saves'),box=el('div',body,'works'),saved=main;
    var msg=el('p',box,'','Loading...');
    main=body;var back=btn(body,'item back','Back',drawMenu);main=saved;back.focus();
    cloud.list(function(problem,files){
      if(!home||!box.parentNode||!msg.parentNode)return;
      if(problem){msg.textContent=problem;return}
      if(!files.length){msg.textContent='No cloud saves yet.';return}
      msg.remove();
      files.forEach(function(f){
        var row=el('div',box,'work'),open=btn(row,'open','',function(){
          var label=open.querySelector('span'),text=label.textContent;
          open.disabled=true;label.textContent='Downloading...';
          cloud.load(f,function(problem,snap,opened){
            open.disabled=false;label.textContent=text;
            if(!home||!box.parentNode)return;
            if(problem)return fail('Could not open',problem);
            openCloud(f,snap,opened);
          });
        });
        el('b',open,'',f.name);
        el('span',open,'',kb(f.size)+' \u00b7 '+new Date(f.time).toLocaleDateString());
        btn(row,'','Delete',function(){
          dlg({title:'Delete '+f.name+'?',text:'The cloud copy will be removed. Copies in this browser are kept.',ok:'Delete',danger:true},function(){
            cloud.remove(f.file,function(problem){
              if(problem)return fail('Not deleted',problem);
              if(home&&box.parentNode)drawCloud();
            });
          });
        });
      });
    });
  }

  // After logging in or out: refresh the start menu if it is still the screen showing.
  function redraw(){if(home&&main.querySelector('h1').textContent==='Start')drawMenu()}

  function drawRecent(){
    var body=panel('Recent works'),s=readIndex(),box=el('div',body,'works'),saved=main;
    if(!s.list.length)el('p',box,'','No saved workspaces yet.');
    s.list.slice().sort(function(a,b){return b.time-a.time}).forEach(function(w){
      var row=el('div',box,w.id===mine?'work on':'work'),open=btn(row,'open','',function(){openWorkspace(w.id)});
      el('b',open,'',w.name);
      el('span',open,'',w.count+(w.count===1?' sprite':' sprites')+' \u00b7 '+(w.id===mine?'open now':new Date(w.time).toLocaleDateString()));
      btn(row,'','Rename',function(){
        dlg({title:'Rename workspace',value:w.name,type:'text',max:24,ok:'Rename'},function(v){
          var t=readIndex();find(t,w.id).name=v;writeIndex(t);drawRecent();drawSide();
        });
      });
      var del=btn(row,'','Delete',function(){
        dlg({title:'Delete '+w.name+'?',text:'All its sprites will be removed. This cannot be undone.',ok:'Delete',danger:true},function(){
          var t=readIndex();t.list=t.list.filter(function(x){return x.id!==w.id});
          if(writeIndex(t))try{localStorage.removeItem(INDEX+'-'+w.id)}catch(e){}
          drawRecent();
        });
      });
      del.disabled=w.id===mine;if(del.disabled)del.title='Open another workspace first';
    });
    main=body;var back=btn(body,'item back','Back',drawMenu);main=saved;
    status();back.focus();
  }

  function show(){
    if(home)return;
    document.querySelectorAll('details[open]').forEach(function(m){m.open=false});
    stop();ui();adopt();screenIs('home');
    home=el('dialog',document.body,'home');home.setAttribute('aria-label','Start menu');
    var top=el('header',home);pix(top,'home');el('strong',top,'','Drawinx');el('small',top,'','v'+VERSION);
    var box=el('div',home,'homebox');side=el('aside',box);main=el('div',box,'menu');foot=el('footer',home);
    home.addEventListener('cancel',function(e){e.preventDefault();close()});
    home.showModal();drawMenu();drawSide();
    // The saved sprite loads just after startup.
    (function wait(n){if(home&&!workspace.read()&&n<50)setTimeout(function(){if(home){drawSide();wait(n+1)}},100)})(0);
  }

  var b=document.createElement('button');b.id='homeB';b.type='button';b.onclick=show;
  var bar=document.querySelector('#top .bar');bar.insertBefore(b,bar.firstChild);
  b.style.marginRight='6px';ACT.homeB=['Start menu',ART.home];paintBar();
  GUIDE.push(['Start menu & workspaces',[
    ['Menu (house button)','Opens the start screen. It also appears on your first visit. A reload returns you to the screen you were on.'],
    ['Workspace','A named set of sprite tabs. Each one is saved in this browser only, so keep files of work you care about.'],
    ['Last opened','Lists the sprites in your latest workspace. Click one to jump to it.'],
    ['Recent works','Open, rename or delete a workspace. Undo history is cleared when you switch.'],
    ['Sign up, Log in, Log out','Account with an email and password. It needs a connection. Logging in adds cloud saves.'],
    ['Save to cloud','Uploads the open workspace, compressed. It replaces that workspace\u2019s previous cloud copy. Undo history and the reference picture are not included.'],
    ['Cloud saves','Open or delete the workspaces saved to your account.']]]);
  var last=null;try{last=localStorage.getItem(SCREEN)}catch(e){}
  if(last!=='editor'){if(window.whenLoaded)whenLoaded(show);else show()}
})();
