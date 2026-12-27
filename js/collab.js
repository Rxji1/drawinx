// Drawing together over live share. An approved viewer gets the full editor with the host's sprite.
// Each side edits its own copy at once; changes are found by comparing with the last synced copy and sent over.
// The host's copy is the real one. Pixels: last change wins. Undo only takes back your own changes.
// Written without newer syntax so it runs on Chrome 76.
(function(){
  var me=Math.random().toString(36).slice(2,7),count=0;
  var shadow={},meta='',known={l:[],f:[]},scan=true,timerId=0,inbox=[];
  var guests=[],host=null,pending=[],seq=0,dock=null,leaveUi=null;
  function el(tag,parent,text,cls){var n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n}
  function btn(parent,text,fn,cls){var b=el('button',parent,text,cls);b.type='button';b.onclick=fn;return b}
  var ui0=ui;ui=function(){ui0();scan=true};

  // ---------- The document ----------
  function ids(){
    var seen={};
    layers.forEach(function(l){if(!l.id||seen[l.id])l.id=me+'l'+ ++count;seen[l.id]=1});
    frames.forEach(function(f){if(!f.fid||seen[f.fid])f.fid=me+'f'+ ++count;seen[f.fid]=1});
  }
  function lids(){return layers.map(function(l){return l.id})}
  function fids(){return frames.map(function(f){return f.fid})}
  function image(c){return c.getContext('2d').getImageData(0,0,c.width,c.height)}
  function read(c){return new Uint32Array(image(c).data.buffer)}
  function info(){
    return {w:CW,h:CH,fps:+$('fps').value,tags:tags,slices:slices,
      layers:layers.map(function(l){return {id:l.id,name:l.name,show:l.show,op:l.op,blend:l.blend,locked:l.locked,group:l.group}}),
      frames:frames.map(function(f){return {id:f.fid,hold:holdOf(f),links:f.map(function(c){return c.link||0})}})};
  }
  function pack32(a){var out=[],i=0,j;while(i<a.length){for(j=i+1;j<a.length&&a[j]===a[i];j++);out.push(j-i,a[i]);i=j}return out}
  function unpack32(r,n){var a=new Uint32Array(n),at=0,i,k;for(i=0;i<r.length;i+=2)for(k=0;k<r[i]&&at<n;k++)a[at++]=r[i+1];return a}
  function fullDoc(){
    var d=info();d.cels={};
    frames.forEach(function(f){f.forEach(function(c,n){d.cels[layers[n].id+':'+f.fid]=pack32(read(c))})});
    return d;
  }
  // Remember the current state as already synced.
  function settle(){
    shadow={};frames.forEach(function(f){f.forEach(function(c,n){shadow[layers[n].id+':'+f.fid]=read(c)})});
    meta=JSON.stringify(info());known={l:lids(),f:fids()};
  }
  function cell(w,h,runs){
    var c=blank(w,h);
    if(runs){var im=image(c);new Uint32Array(im.data.buffer).set(unpack32(runs,w*h));c.getContext('2d').putImageData(im,0,0)}
    return c;
  }
  // Writes [index, value, index, value...] into a canvas.
  function write(c,list,skip){
    var im=image(c),a=new Uint32Array(im.data.buffer),i;
    for(i=0;i<list.length;i+=2)if(!skip||!skip[list[i]])a[list[i]]=list[i+1];
    c.getContext('2d').putImageData(im,0,0);
  }
  function find(list,ls,lid,fid){
    var n=ls.map(function(l){return l.id}).indexOf(lid);
    for(var i=0;i<list.length;i++)if(list[i].fid===fid)return n<0?null:list[i][n];
    return null;
  }

  // ---------- Finding and applying changes ----------
  // Returns changed pixels per cel. Mostly only the current frame is checked; everything after a redraw.
  function changes(){
    var out=[],all=scan||++count%10===0;scan=false;
    frames.forEach(function(f,i){
      if(!all&&i!==cur)return;
      f.forEach(function(c,n){
        var key=layers[n].id+':'+f.fid,old=shadow[key],now=read(c),list=[],k;
        if(old&&old.length===now.length)for(k=0;k<now.length;k++)if(now[k]!==old[k])list.push(k,now[k]);
        shadow[key]=now;
        if(list.length)out.push([layers[n].id,f.fid,list]);
      });
    });
    return out;
  }
  // Someone else's pixels go into the picture, into half-finished strokes and into undo history.
  function paintCels(cels,skip){
    cels.forEach(function(e){
      var lid=e[0],fid=e[1],s=skip&&skip[lid+':'+fid],c=find(frames,layers,lid,fid);
      if(!c)return;
      write(c,e[2],s);shadow[lid+':'+fid]=read(c);
      if(cel()===c.getContext('2d')){
        if(start&&before)write(before,e[2],s);
        if(sel&&sel.f&&sel.f.base&&sel.f.cel===c)write(sel.f.base,e[2],s);
      }
      undo.concat(redo).forEach(function(h){
        if(h.w!==CW||h.h!==CH)return;
        var o=find(h.list,h.layers,lid,fid);if(o){write(o,e[2],s);h.pk=null}
      });
    });
    render();scan=true;
  }
  // Adds and removes the other person's layers and frames in an undo step, so undoing keeps their work.
  function fixHistory(h,oldL,oldF){
    h.pk=null;
    var nowL=lids(),nowF=fids();
    nowL.forEach(function(id,n){
      if(oldL.indexOf(id)>=0)return;
      var at=Math.min(n,h.layers.length);
      h.layers.splice(at,0,Object.assign({},layers[n]));
      h.list.forEach(function(f){var j=nowF.indexOf(f.fid);f.splice(at,0,j<0?blank():copy(frames[j][n]))});
    });
    nowF.forEach(function(id,i){
      if(oldF.indexOf(id)>=0)return;
      var f=h.layers.map(function(l){var n=nowL.indexOf(l.id);return n<0?blank():copy(frames[i][n])});
      f.fid=id;h.list.splice(Math.min(i,h.list.length),0,f);
    });
    for(var n=h.layers.length-1;n>=0;n--)if(oldL.indexOf(h.layers[n].id)>=0&&nowL.indexOf(h.layers[n].id)<0){
      h.layers.splice(n,1);h.list.forEach(function(f){f.splice(n,1)});
    }
    h.list=h.list.filter(function(f){return oldF.indexOf(f.fid)<0||nowF.indexOf(f.fid)>=0});
    h.cur=Math.min(h.cur,h.list.length-1);h.layer=Math.min(h.layer,h.layers.length-1);
  }
  // Replaces layers and frames with a received document, staying on the same layer and frame.
  function load(d){
    var oldL=lids(),oldF=fids(),atL=oldL[layer],atF=oldF[cur],resized=d.w!==CW||d.h!==CH;
    var list=d.frames.map(function(fr){
      var f=d.layers.map(function(l){return cell(d.w,d.h,d.cels[l.id+':'+fr.id])});
      setHold(f,fr.hold);f.forEach(function(c,n){c.link=(fr.links&&fr.links[n])||null});f.fid=fr.id;return f;
    });
    if(resized)setSize(d.w,d.h);
    frames=list;layers=d.layers;tags=d.tags;slices=d.slices;$('fps').value=d.fps;
    cur=Math.max(0,fids().indexOf(atF));layer=Math.max(0,lids().indexOf(atL));
    if(resized){undo=[];redo=[];sel=null}
    else{
      if(sel)sel.f=null;
      undo.concat(redo).forEach(function(h){fixHistory(h,oldL,oldF)});
      // A shape being previewed redraws from this copy.
      if(start&&before){before=blank();before.getContext('2d').drawImage(frames[cur][layer],0,0)}
    }
    settle();ui();
  }

  // Previews in open windows must not be sent or overwritten, so syncing waits for them to close.
  function paused(){return !!document.querySelector('dialog[open]')}
  function send(c,msg){if(c.open)c.send(msg)}

  // ---------- Host ----------
  // A small toolbar chip stands for the list, so it stays off the canvas until opened.
  var box=null,chip=null,rows={},shown=false;
  function place(){
    if(!box)return;
    var asking=box.querySelectorAll('[data-ask]').length;
    var home=document.body.classList.contains('mob')?document.body:document.querySelector('#top .bar');
    if(chip.parentNode!==home){
      if(home===document.body)home.appendChild(chip);else home.insertBefore(chip,$('share').nextSibling);
    }
    chip.textContent=asking?asking+' asking':guests.length+' drawing';
    chip.className='collabchip'+(asking?' ask':'');
    chip.setAttribute('aria-expanded',shown);
    box.hidden=!shown;
    if(shown){
      var r=chip.getBoundingClientRect();
      box.style.top=r.bottom+4+'px';box.style.right=Math.max(4,innerWidth-r.right)+'px';
    }
  }
  // Once nobody is waiting for an answer, the list folds away.
  function settled(){if(box&&!box.querySelector('[data-ask]'))shown=false;place()}
  function row(c){
    if(rows[c.peer]){rows[c.peer].textContent='';return rows[c.peer]}
    if(!box){
      box=el('div',document.body,'','collab');
      chip=btn(document.body,'',function(){shown=!shown;place()},'collabchip');
    }
    return rows[c.peer]=el('div',box,'','person');
  }
  function forget(c){
    guests=guests.filter(function(g){return g!==c});c.editor=false;c.stale=true;
    if(rows[c.peer]){rows[c.peer].remove();delete rows[c.peer]}
    if(box&&!box.firstChild){box.remove();chip.remove();box=chip=null;shown=false}
    settled();
  }
  document.addEventListener('pointerdown',function(e){
    if(shown&&box&&!box.contains(e.target)&&e.target!==chip){shown=false;place()}
  },true);
  window.addEventListener('resize',place);
  function revoke(c){forget(c);send(c,{edit:'no'})}
  function request(c,name){
    if(c.editor)return;
    var who=String(name||'').slice(0,16)||'Guest',r=row(c);
    el('span',r,who+' wants to edit');r.setAttribute('data-ask','');
    btn(r,'Allow',function(){
      if(!c.open)return forget(c);
      // Bring the others up to date first, then give the newcomer the whole sprite.
      tick();ids();
      c.editor=true;guests.push(c);send(c,{edit:'ok'});send(c,{edit:'doc',doc:fullDoc()});
      if(guests.length===1)settle();
      var r2=row(c);r2.removeAttribute('data-ask');el('span',r2,who+' can edit');btn(r2,'Remove',function(){revoke(c)});
      settled();
    },'primary');
    btn(r,'Deny',function(){revoke(c)});
    shown=true;place();
  }
  // Applies a guest's layer or frame change, keeping anything the host added or removed meanwhile.
  function merge(d,base){
    var mine=fullDoc(),sized=d.w!==mine.w||d.h!==mine.h;
    function join(theirs,ours,old){
      var have=ours.map(function(x){return x.id}),got=theirs.map(function(x){return x.id});
      return theirs.filter(function(x){return have.indexOf(x.id)>=0||old.indexOf(x.id)<0})
        .concat(ours.filter(function(x){return got.indexOf(x.id)<0&&old.indexOf(x.id)<0}));
    }
    d.layers=join(d.layers,mine.layers,base.l);d.frames=join(d.frames,mine.frames,base.f);
    if(!d.layers.length||!d.frames.length)return;
    if(!sized)Object.keys(mine.cels).forEach(function(k){d.cels[k]=mine.cels[k]});
    load(d);
  }
  function fromGuest(c,m){
    if(guests.indexOf(c)<0)return;
    if(m.edit==='px'){
      paintCels(m.cels);
      guests.forEach(function(g){if(g!==c)send(g,{edit:'px',cels:m.cels})});
    }else if(m.edit==='meta'){save();merge(m.doc,m.base);meta=''}
    send(c,{edit:'ack',n:m.n});autosave();
  }

  // ---------- Guest ----------
  function fromHost(m){
    if(m.edit==='ack')pending=pending.filter(function(p){return p.n>m.n});
    else if(m.edit==='px'){
      // Skip pixels we changed that the host has not seen yet; ours will win there.
      var skip={};
      pending.forEach(function(p){(p.cels||[]).forEach(function(e){
        var s=skip[e[0]+':'+e[1]]||(skip[e[0]+':'+e[1]]={});
        for(var i=0;i<e[2].length;i+=2)s[e[2][i]]=1;
      })});
      paintCels(m.cels,skip);
    }else if(m.edit==='doc'){
      // With a layer or frame change of ours still on the way, a newer document will follow.
      if(pending.some(function(p){return p.meta}))return;
      // Save the guest's own sprite and stop saving before the host's replaces it.
      if(leaveUi){leaveUi();leaveUi=null}
      load(m.doc);
      pending.forEach(function(p){if(p.cels)paintCels(p.cels)});
    }
  }

  // ---------- Sync loop ----------
  function tick(){
    if(paused())return;
    if(host&&!leaveUi){
      ids();
      var changed=JSON.stringify(info())!==meta,cels=changes();
      if(cels.length){pending.push({n:++seq,cels:cels});send(host,{edit:'px',n:seq,cels:cels})}
      if(changed){
        var base=known;pending.push({n:++seq,meta:true});
        send(host,{edit:'meta',n:seq,doc:fullDoc(),base:base});meta=JSON.stringify(info());known={l:lids(),f:fids()};
      }
    }else if(guests.length){
      ids();
      if(JSON.stringify(info())!==meta){
        var msg={edit:'doc',doc:fullDoc()};guests.forEach(function(g){send(g,msg)});settle();
      }else{
        var out=changes();
        if(out.length)guests.forEach(function(g){send(g,{edit:'px',cels:out})});
      }
    }
    while(inbox.length&&!paused()){var x=inbox.shift();if(host)fromHost(x.m);else fromGuest(x.c,x.m)}
  }
  function run(){if(!timerId)timerId=setInterval(tick,50)}

  // Swaps the watch screen for the editor. The guest's own saved work is left untouched.
  function enter(dockEl,overlay){
    stop();store();ready=false;window.guestEditing=true;
    undo=[];redo=[];sel=null;
    document.body.appendChild(dockEl);dockEl.className='dock host guest';
    overlay.remove();document.body.classList.add('guest');
    $('status').textContent='Editing together';
  }
  function home(){location.href=location.href.split('#')[0]}

  window.Collab={
    host:function(c){
      run();
      c.on('data',function(d){
        if(!d||!d.edit)return;
        if(d.edit==='ask')request(c,d.name);
        else{inbox.push({c:c,m:d});tick()}
      });
      c.on('close',function(){forget(c)});
    },
    guest:function(c,dockEl,overlay,note){
      var bar=el('div',dockEl,'','px pill draw'),asked=false;
      var ask=btn(bar,'Ask to edit',function(){
        dlg({title:'Ask to edit',text:'Your name, so the host knows who is asking.',value:'Guest',type:'text',max:16,ok:'Ask'},function(name){
          if(!c.open)return;
          asked=true;ask.disabled=true;ask.textContent='Asking...';c.send({edit:'ask',name:name});
        });
      },'primary');
      c.on('data',function(d){
        if(!d||!d.edit)return;
        if(d.edit==='no'){
          if(host){location.reload();return}
          asked=false;ask.disabled=false;ask.textContent='Ask to edit';note('request declined');
        }else if(d.edit==='ok'){
          host=c;run();
          leaveUi=function(){
            enter(dockEl,overlay);bar.textContent='';
            btn(bar,'Leave session',function(){c.send({voice:'bye'});setTimeout(home,200)});
          };
        }else if(host){inbox.push({m:d});tick()}
      });
      c.on('close',function(){
        if(!window.guestEditing)return;
        host=null;clearInterval(timerId);
        // Back to the watch screen on the same link, which waits for the host to return.
        location.reload();
      });
    },
    end:function(){guests.slice().forEach(forget);Object.keys(rows).forEach(function(k){rows[k].remove();delete rows[k]});if(box){box.remove();chip.remove();box=chip=null;shown=false}inbox=[]}
  };
})();
