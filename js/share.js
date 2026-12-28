// Live share: the host sends pictures of the current frame over WebRTC. Guests only watch unless the host
// lets them draw (see collab.js).
// Written without newer syntax so it runs on Chrome 76.
(function(){
  var LIB='https://cdn.jsdelivr.net/npm/peerjs@1.3.2/dist/peerjs.min.js';
  // STUN only finds a direct path. Some networks (often mobile data) block it and need a TURN relay.
  // Add yours here, for both host and viewer: {urls:'turn:HOST:3478',username:'...',credential:'...'}
  // TURN relays the call when two devices cannot reach each other directly. These are PeerJS's free ones.
  var ICE=[{urls:'stun:stun.l.google.com:19302'},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}].concat(window.ICE_SERVERS||[]);
  function newPeer(id){return new Peer(id,{config:{iceServers:ICE,sdpSemantics:'unified-plan'}})}
  // Keeps link names apart from other apps on the public sharing server.
  var PRE='pxed-';
  var peer=null,conns=[],link='',ticker=null,busy=false,count=null;
  // A reload always closes the connection, so the tab remembers what to start again.
  var LIVE='pixel-live',RETRY='pixel-retry',tries=0,pinged=0;
  function note(key,v){try{if(v===null)sessionStorage.removeItem(key);else if(v!==undefined)sessionStorage.setItem(key,v);return sessionStorage.getItem(key)}catch(e){return null}}
  function status(t){$('status').textContent=t}
  function el(tag,parent,text){var n=document.createElement(tag);if(text)n.textContent=text;parent.appendChild(n);return n}
  function load(done,fail){
    if(window.Peer)return done();
    var s=el('script',document.head);s.src=LIB;s.onload=done;s.onerror=function(){s.remove();fail()};
  }
  // Only the changed rectangle is sent, so updates can go out often without piling up.
  var frame=null,part=document.createElement('canvas'),last=null;
  function patch(x,y,w,h){
    part.width=w;part.height=h;part.getContext('2d').drawImage(frame,x,y,w,h,0,0,w,h);
    return {w:frame.width,h:frame.height,x:x,y:y,url:part.toDataURL()};
  }
  // A closed tab may never say goodbye, so drop connections that stay broken.
  function prune(){
    conns.slice().forEach(function(c){
      var p=c.peerConnection,st=p&&p.iceConnectionState;
      if(st!=='disconnected'&&st!=='failed'&&st!=='closed'){c.lost=0;return}
      if(!c.lost)c.lost=Date.now();else if(Date.now()-c.lost>6000)c.close();
    });
  }
  // Cursor position in art pixels, brush size and color. 0 means off the canvas.
  var at=0,atSent='';
  function track(e){
    if(!conns.length)return;
    if(e.type==='pointerleave'||e.type==='pointercancel'||(e.type==='pointerup'&&e.pointerType==='touch')){at=0;return}
    var p=pos(e),n=tool==='Pencil'||tool==='Eraser'?+$('brush').value:1;
    var c=color;
    if(tool==='Picker'&&p.x>=0&&p.y>=0&&p.x<CW&&p.y<CH){
      var d=cel().getImageData(p.x,p.y,1,1).data;
      if(d[3])c='#'+[0,1,2].map(function(i){return (256+d[i]).toString(16).slice(1)}).join('');
    }
    at=[p.x-(n>>1),p.y-(n>>1),n,c];
  }
  ['pointermove','pointerdown','pointerup','pointerleave','pointercancel'].forEach(function(t){view.addEventListener(t,track,true)});
  function point(){
    var msg=at&&at.slice(0,4).concat(tool),key=JSON.stringify(msg);if(key===atSent)return;
    atSent=key;
    conns.forEach(function(c){var dc=c.dataChannel;if(!dc||dc.bufferedAmount<=65536)c.send({at:msg})});
  }
  // Things drawn only on the editor screen: selection, lasso trail and mirror guides.
  var uiSent='';
  function marks(){
    var s=0,q=!timer&&sel,loop=window.lassoPath&&lassoPath();
    if(q)s=[q.x,q.y,q.w,q.h,q.mask?Array.prototype.map.call(q.mask,function(v){return v?1:0}).join(''):0,tool==='Select'&&(q.w>1||q.h>1)?1:0];
    var msg={s:s,l:loop?loop.map(function(p){return [p.x,p.y]}):0,x:!timer&&mirror?(CW+axis.x)/2:-1,y:!timer&&window.sym&&sym()?(CH+axis.y)/2:-1};
    var key=JSON.stringify(msg);if(key===uiSent)return;
    uiSent=key;conns.forEach(function(c){c.send({ui:msg})});
  }
  var soon=0;
  window.shareSoon=function(){if(!soon)soon=setTimeout(function(){soon=0;if(link)tick()},0)};
  var played=0;
  function playing(){
    var cv=$('stage'),url=0;
    if(cv){
      if(Date.now()-played<100)return;
      played=Date.now();
    }
    conns.forEach(function(c){
      if(c.editor||!c.open||(!cv&&!c.pg))return;
      // A slow connection skips pictures instead of falling behind.
      var dc=c.dataChannel;if(cv&&dc&&dc.bufferedAmount>65536)return;
      if(cv&&!url)url=cv.toDataURL();
      c.pg=!!cv;c.send({pg:url});
    });
  }
  function tick(){
    prune();
    point();marks();
    if(!conns.length)return;
    if(Date.now()-pinged>2000){pinged=Date.now();conns.forEach(function(c){if(c.open)c.send({ping:1})})}
    playing();
    if(!frame||frame.width!==CW||frame.height!==CH){frame=blank(CW,CH);last=null}
    var g=frame.getContext('2d');g.clearRect(0,0,CW,CH);paint(g,timer?shown:cur,1);
    var now=new Uint32Array(g.getImageData(0,0,CW,CH).data.buffer),x0=CW,y0=CH,x1=-1,y1=-1,i,x,y;
    for(i=0;i<now.length;i++)if(!last||now[i]!==last[i]){
      x=i%CW;y=(i-x)/CW;
      if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
    }
    var full=!last,diff=x1<0?null:patch(x0,y0,x1-x0+1,y1-y0+1),all=null;
    last=now;
    if(diff&&timer)diff.play=true;
    conns.forEach(function(c){
      // Editors sync the sprite itself, so they need no pictures.
      if(c.editor)return;
      // A slow connection skips updates, then gets one whole frame when it catches up.
      var dc=c.dataChannel;
      if(dc&&dc.bufferedAmount>65536){c.stale=true;return}
      if(c.stale||full){c.stale=false;c.send(all||(all=patch(0,0,CW,CH)))}else if(diff)c.send(diff);
    });
  }
  function showCount(){if(count)count.textContent='Viewers: '+conns.length}
  function stop(keep){
    if(!keep)note(LIVE,null);
    if(!keep)conns.forEach(function(c){if(c.open)c.send({bye:1})});
    Voice.end();Collab.end();clearInterval(ticker);
    // The short wait lets the goodbye leave first.
    var old=peer;if(old)setTimeout(function(){old.destroy()},300);
    peer=null;conns=[];link='';last=null;busy=false;$('share').className='';status('Sharing stopped');
  }
  function panel(){
    var d=el('dialog',document.body),back=document.activeElement;d.className='dlg';
    el('h2',d,'Live share');
    el('p',d,'Anyone with this link can watch and ask to edit. Keep this tab open.');
    var i=el('input',d);i.readOnly=true;i.value=link;i.style.width='100%';
    count=el('p',d);showCount();
    var row=el('div',d);row.className='row';
    function close(){count=null;d.close();d.remove();if(back&&back.focus)back.focus()}
    el('button',row,'Copy link').onclick=function(){
      var b=this;i.select();
      function ok(){b.textContent='Copied'}
      function old(){if(document.execCommand('copy'))ok()}
      if(navigator.clipboard)navigator.clipboard.writeText(link).then(ok,old);else old();
    };
    el('button',row,'Stop sharing').onclick=function(){close();stop()};
    el('button',row,'Close').onclick=close;
    d.addEventListener('cancel',function(e){e.preventDefault();close()});
    d.showModal();i.select();
  }
  function host(){
    if(link)return panel();
    if(busy)return;
    if(!/^https?:$/.test(location.protocol))return status('Live share needs the online version');
    ask('');
  }
  function ask(note){
    var name='';
    try{name=localStorage.getItem('pixel-share-name')||''}catch(e){}
    formDialog({title:'Live share',hint:note||'Name your link, or leave it blank for a random one. Anyone who guesses the name can watch.',okText:'Start sharing',
      fields:[{k:'n',label:'Link name',type:'text',value:name}],
      check:function(p){return /^$|^[a-z0-9]([a-z0-9-]{1,22})[a-z0-9]$/i.test(p.n.trim())?'':'Use 3 to 24 letters, numbers or hyphens, starting and ending with a letter or number.'},
      ok:function(p){
        var n=p.n.trim().toLowerCase();
        try{localStorage.setItem('pixel-share-name',n)}catch(e){}
        start(n||Math.random().toString(36).slice(2,10));
      }});
  }
  function start(name,resume){
    if(busy||link)return;
    busy=true;status('Starting live share...');
    function fail(){
      stop(resume);
      if(resume&&tries-->0){status('Restarting live share...');setTimeout(start,3000,name,true);return}
      note(LIVE,null);status('Live share could not connect');
    }
    load(function(){
      try{peer=newPeer(PRE+name)}catch(e){return fail()}
      peer.on('open',function(){
        if(link)return;
        link=location.href.split('#')[0]+'#view='+name;busy=false;$('share').className='on';
        ticker=setInterval(tick,40);status('Sharing');note(LIVE,name);if(!resume)panel();
      });
      peer.on('connection',function(c){
        c.on('open',function(){Voice.host(peer,c);Collab.host(c);c.stale=true;conns.push(c);uiSent=atSent='';showCount()});
        function drop(){conns=conns.filter(function(x){return x!==c});showCount()}
        c.on('close',drop);c.on('error',drop);
        c.on('data',function(d){if(d&&d.voice==='bye')c.close()});
      });
      peer.on('disconnected',function(){if(peer&&!peer.destroyed&&link)peer.reconnect()});
      // Errors after the link exists (such as one viewer failing) must not end the session.
      peer.on('error',function(e){
        if(link)return;
        if(e&&e.type==='unavailable-id'&&!resume){stop();ask('That name is in use. Pick another, or wait a minute and try again.')}else fail();
      });
    },fail);
  }
  // Frees the link name at once, so the reloaded page can take it again.
  window.addEventListener('pagehide',function(){if(peer)peer.destroy()});
  if(!/^#view=/.test(location.hash)&&note(LIVE)){
    var again=function(){tries=30;start(note(LIVE),true)};
    if(window.whenLoaded)whenLoaded(again);else setTimeout(again,0);
  }
  function watch(id){
    var o=el('div',document.body);o.className='vw';
    var top=el('header',o);
    var info=el('p',top);el('i',info);var msg=el('span',info,'Connecting...');msg.setAttribute('role','status');
    var role=el('small',info,id+' \u00b7 view only');
    var conn;
    function bye(){if(conn&&conn.open)conn.send({voice:'bye'})}
    window.addEventListener('pagehide',bye);
    // The short wait lets the goodbye go out before the page reloads.
    var leave=el('button',top);top.insertBefore(leave,info);
    leave.onclick=function(){note(RETRY,null);bye();setTimeout(function(){location.href=location.href.split('#')[0]},200)};
    window.draw(leave,'...#..../..##..../.#######/########/.#######/..##..../...#..../........','Leave');
    var stage=el('div',o);stage.className='stage';
    var card=el('div',stage);card.className='card';
    var img=el('canvas',card),help=el('p',card,'Waiting for the host\u2019s drawing.');
    img.setAttribute('aria-label','Shared sprite');var queue=[];
    // Patches are drawn strictly in the order they arrived.
    function draw(){
      var s=queue[0];
      var im=new Image();
      im.onload=function(){
        var same=img.width===s.w&&img.height===s.h;
        if(!same){img.width=s.w;img.height=s.h;fx.width=s.w*8;fx.height=s.h*8;pops=[]}
        var g=img.getContext('2d'),old=same&&!s.play&&!calm&&g.getImageData(s.x,s.y,im.width,im.height).data;
        g.clearRect(s.x,s.y,im.width,im.height);g.drawImage(im,s.x,s.y);
        // A whole-frame resend is a catch-up, not a brush stroke.
        if(old&&(im.width<s.w||im.height<s.h)){s.pw=im.width;pop(s,old,g.getImageData(s.x,s.y,im.width,im.height).data)}
        next();
      };
      im.onerror=next;im.src=s.url;
    }
    function next(){queue.shift();if(queue.length)draw()}img.hidden=true;
    var retry=el('button',card,'Retry');retry.hidden=true;retry.onclick=function(){location.reload()};
    var dock=el('footer',o);dock.className='dock';dock.hidden=true;
    var bar=el('div',dock);bar.className='px pill vzoom';
    var w=0,h=0,zoom=0,k=1,bg=0;
    // Same pop as the editor's brush, on a layer above the picture.
    var holder=el('div',card),fx=el('canvas',holder),pops=[],queued=0,calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
    holder.className='shot';holder.insertBefore(img,fx);fx.className='fx';
    var mark=el('b',holder),spot=0;mark.className='mark';mark.hidden=true;
    var tip=el('canvas',mark),shown='';tip.width=tip.height=26;
    // The host's tool, drawn like the editor's own cursor. Its painting pixel sits on the brush square.
    function toolIcon(name){
      if(name===shown||!ICONS.hasOwnProperty(name))return;
      shown=name;
      var g=tip.getContext('2d'),rows=ICONS[name].split('/'),hot={Pencil:[1,22],Eraser:[4,22],Fill:[23,17],Picker:[1,22]}[name];
      function stamp(dx,dy,col){g.fillStyle=col;rows.forEach(function(r,j){for(var i=0;i<8;i++)if(r[i]==='#')g.fillRect(1+dx+i*3,1+dy+j*3,3,3)})}
      g.clearRect(0,0,26,26);
      [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]].forEach(function(o){stamp(o[0],o[1],'#fff')});
      stamp(0,0,'#000');
      tip.style.left=hot?'calc(50% - '+hot[0]+'px)':'100%';tip.style.top=hot?'calc(50% - '+hot[1]+'px)':'100%';
      tip.title=name;
    }
    function place(){
      mark.hidden=!spot||!w;if(mark.hidden)return;
      mark.style.left=spot[0]*k+'px';mark.style.top=spot[1]*k+'px';
      mark.style.width=mark.style.height=spot[2]*k+'px';mark.style.background=spot[3];toolIcon(String(spot[4]));
    }
    var ov=el('canvas',holder),extra=null;ov.className='fx';
    function marksDraw(){
      var g=ov.getContext('2d'),S=8;
      if(ov.width!==w*S||ov.height!==h*S){ov.width=w*S;ov.height=h*S}
      g.clearRect(0,0,ov.width,ov.height);if(!extra||!w)return;
      var q=extra.s;
      if(q&&q[2]>0&&q[3]>0&&q[2]<=256&&q[3]<=256){
        var m=typeof q[4]==='string'?q[4]:0,on=function(x,y){return x>=0&&y>=0&&x<q[2]&&y<q[3]&&(!m||m[y*q[2]+x]==='1')};
        for(var y=0;y<q[3];y++)for(var x=0;x<q[2];x++)if(on(x,y)){
          var X=(q[0]+x)*S,Y=(q[1]+y)*S;
          if(m){g.fillStyle='rgba(255,255,255,.28)';g.fillRect(X,Y,S,S)}
          [[!on(x,y-1),X,Y,S,0],[!on(x,y+1),X,Y+S-2,S,0],[!on(x-1,y),X,Y,0,S],[!on(x+1,y),X+S-2,Y,0,S]].forEach(function(e){
            if(!e[0])return;
            g.fillStyle='#fff';g.fillRect(e[1],e[2],e[3]||2,e[4]||2);
            g.fillStyle='#000';g.fillRect(e[1],e[2],e[3]/2||2,e[4]/2||2);
          });
        }
        if(q[5])[[0,0],[.5,0],[1,0],[0,.5],[1,.5],[0,1],[.5,1],[1,1]].forEach(function(p){
          var X=Math.max(4,Math.min(ov.width-4,(q[0]+q[2]*p[0])*S)),Y=Math.max(4,Math.min(ov.height-4,(q[1]+q[3]*p[1])*S));
          g.fillStyle='#000';g.fillRect(X-4,Y-4,8,8);g.fillStyle='#fff';g.fillRect(X-2,Y-2,4,4);
        });
      }
      g.fillStyle='rgba(255,255,255,.6)';
      if(Array.isArray(extra.l))extra.l.forEach(function(p){g.fillRect(p[0]*S,p[1]*S,S,S)});
      g.fillStyle='#ff004d';var i;
      if(extra.x>=0)for(i=0;i<ov.height;i+=8)g.fillRect(extra.x*S-1,i,2,5);
      if(extra.y>=0)for(i=0;i<ov.width;i+=8)g.fillRect(i,extra.y*S-1,5,2);
    }
    function frame(now){
      queued=0;pops=pops.filter(function(p){return now-p.t<220});
      var g=fx.getContext('2d'),S=8;g.clearRect(0,0,fx.width,fx.height);
      pops.forEach(function(p){
        var q=Math.max(0,(now-p.t)/220),grow=Math.sin(q*Math.PI)*S*.35;
        g.globalAlpha=(1-q)*.85;g.fillStyle=p.c;g.fillRect(p.x*S-grow,p.y*S-grow,S+grow*2,S+grow*2);
        g.globalAlpha=(1-q)*.7;g.fillStyle='#fff';g.fillRect(p.x*S+S*.2,p.y*S+S*.2,S*.25,S*.25);
      });
      if(pops.length)queued=requestAnimationFrame(frame);
    }
    function pop(s,old,now){
      var found=[],i,j;
      for(i=0;i<now.length;i+=4){
        for(j=0;j<4&&old[i+j]===now[i+j];j++);
        if(j<4)found.push(i/4);
      }
      // Big changes are fills or frame switches, which do not pop in the editor either.
      if(found.length>150)return;
      found.forEach(function(n){
        var i=n*4;pops.push({x:s.x+n%s.pw,y:s.y+Math.floor(n/s.pw),t:performance.now(),c:now[i+3]?'rgb('+now[i]+','+now[i+1]+','+now[i+2]+')':'#fff'});
      });
      pops=pops.slice(-150);
      if(!queued)queued=requestAnimationFrame(frame);
    }
    function fit(){
      var s=getComputedStyle(stage);
      var n=Math.min((stage.clientWidth-28)/w,(stage.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-8)/h);
      return n>=1?Math.floor(n):Math.max(n,.1);
    }
    function size(){
      if(!w)return;
      k=zoom||fit();img.style.width=fx.style.width=w*k+'px';img.style.height=fx.style.height=h*k+'px';ov.style.width=w*k+'px';ov.style.height=h*k+'px';marksDraw();place();
      level.textContent=Math.round(k*10)/10+'x';fitB.className=zoom?'':'on';
    }
    function step(d){if(w){zoom=Math.max(1,Math.min(64,d>0?Math.floor(k)+1:Math.ceil(k)-1));size()}}
    function button(text,label,fn){var b=el('button',bar,text);b.setAttribute('aria-label',label);b.onclick=fn;return b}
    button('-','Zoom out',function(){step(-1)});
    var level=el('span',bar);level.className='zoom';
    button('+','Zoom in',function(){step(1)});
    var fitB=button('Fit','Fit to screen',function(){zoom=0;size()});
    function round(art,label,fn){var b=el('button',top);b.onclick=fn;window.draw(b,art,label);return b}
    round('########/#..#####/#..#####/#..#####/#..#####/#..#####/#..#####/########','Change backdrop',function(){o.classList.remove('bg'+bg);bg=(bg+1)%3;o.classList.add('bg'+bg)});
    if(o.requestFullscreen)round('###..###/#......#/#......#/......../......../#......#/#......#/###..###','Toggle full screen',function(){
      if(document.fullscreenElement)document.exitFullscreen();else o.requestFullscreen();
    });
    window.addEventListener('resize',size);
    // Keep editor shortcuts from changing the viewer's own project behind the overlay.
    ['keydown','keyup','paste'].forEach(function(t){window.addEventListener(t,function(e){
      if(window.guestEditing)return;
      e.stopImmediatePropagation();
      if(t!=='keydown'||e.ctrlKey||e.metaKey)return;
      if(e.key==='+'||e.key==='=')step(1);else if(e.key==='-')step(-1);else if(e.key==='0'){zoom=0;size()}
    },true)});
    var game=el('img',card);game.className='game';game.alt='Playground test';game.hidden=true;
    var got=false,over=false,phase='library',beat=0,gone=false,again=0;
    function alive(){
      beat=Date.now();
      if(!over||gone)return;
      clearTimeout(again);over=false;note(RETRY,20);
      holder.hidden=false;dock.hidden=false;help.hidden=true;retry.hidden=true;
      o.classList.remove('off');o.classList.add('live');msg.textContent='Live, '+w+' \u00d7 '+h;size();
    }
    // Only hosts that send heartbeats are timed, so an older host is never dropped by mistake.
    setInterval(function(){
      if(!beat||over||Date.now()-beat<8000)return;
      if(window.guestEditing)location.reload();else end('Host not active','The host closed the app or lost the connection.');
    },1000);
    var WHY={library:'The sharing library did not load. Check your internet, then retry.',
      server:'Could not reach the sharing server. Check your internet, then retry.',
      host:'The host did not connect. Ask them to keep the editor open on screen. If it is, the network may be blocking a direct connection: try another Wi-Fi.'};
    function end(title,text){
      if(over)return;over=true;clearTimeout(wait);o.classList.remove('live');o.classList.add('off');
      holder.hidden=true;game.hidden=true;dock.hidden=true;msg.textContent=title;help.textContent=text;help.hidden=false;retry.hidden=false;size();
      // After a session that was working, keep trying: the host may only be reloading.
      var left=+note(RETRY);
      if(left>0){note(RETRY,left-1);msg.textContent='Reconnecting...';again=setTimeout(function(){location.reload()},4000)}
    }
    function lost(){end('Disconnected','The host may have stopped sharing.')}
    function failed(e){
      if(e&&e.type==='peer-unavailable')return end('Link not active','Ask the host for a new link.');
      end('Could not connect',WHY[phase]);
    }
    var wait=setTimeout(failed,20000);
    load(function(){
      if(over)return;
      phase='server';
      var p;try{p=newPeer(undefined)}catch(e){return failed()}
      p.on('error',function(e){if(!got)failed(e)});
      p.on('open',function(){
        if(got||over)return;
        phase='host';
        var c=p.connect(PRE+id,{reliable:true});conn=c;
        c.on('open',function(){Voice.guest(p,c,dock);Collab.guest(c,dock,o,function(t){role.textContent=id+' \u00b7 '+t})});
        c.on('data',function(s){
          if(s&&s.ping)return alive();
          if(s&&s.bye){
            gone=true;note(RETRY,null);
            if(window.guestEditing)return location.reload();
            return end('Host left','The host stopped sharing.');
          }
          if(s&&s.pg!==undefined){
            var on=typeof s.pg==='string'&&s.pg.indexOf('data:image/png;base64,')===0;
            if(on)game.src=s.pg;
            game.hidden=!on;holder.hidden=on;return;
          }
          if(s&&s.ui){extra=s.ui;return marksDraw()}
          if(s&&s.at!==undefined){
            var a=s.at;
            spot=a&&typeof a[0]==='number'&&typeof a[1]==='number'&&a[2]>=1&&a[2]<=128&&/^#[0-9a-f]{3,8}$/i.test(a[3])?a:0;
            return place();
          }
          if(!s||typeof s.url!=='string'||s.url.indexOf('data:image/png;base64,')!==0||!(s.w>=1&&s.w<=512&&s.h>=1&&s.h<=512))return;
          if(!got)note(RETRY,20);got=true;over=false;holder.hidden=!game.hidden;clearTimeout(again);clearTimeout(wait);
          var resized=w!==s.w||h!==s.h;w=s.w;h=s.h;img.hidden=false;if(queue.push(s)===1)draw();help.hidden=true;retry.hidden=true;dock.hidden=false;
          o.classList.remove('off');o.classList.add('live');if(resized||msg.textContent.indexOf('Live')){msg.textContent='Live, '+w+' \u00d7 '+h;size()}
        });
        c.on('close',lost);c.on('error',function(){if(got)lost();else failed()});
      });
    },failed);
  }
  var b=document.createElement('button');b.id='share';b.textContent='Share';b.title='Live share: let others watch';
  b.style.cssText='width:auto;padding:0 10px';b.onclick=host;
  document.querySelector('#top .bar').insertBefore(b,$('status'));
  GUIDE[1][1].push(['Share','Makes a link, with a name you can choose, that lets others watch your current frame live. They only watch unless you allow them to edit your sprite with the full editor. Approved viewers can join voice chat. Needs the online version.']);
  var m=/^#view=([\w-]+)$/.exec(location.hash);
  if(m)watch(m[1]);
  window.addEventListener('hashchange',function(){if(/^#view=/.test(location.hash))location.reload()});
})();
