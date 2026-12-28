// Group voice chat for live share. Audio goes directly between people; the host approves who joins.
(function(){
  var peer,isHost,conn,mic,dock,sheet,group,list,me,micB,allB,peopleB,joinB,hangB,nameI,allMuted=false,waiting=false;
  var countB,selfRow,people={},allowed={},pending={},guests={},names={};
  var ART={
    mic:['..###..','..###..','..###..','#.###.#','#.....#','.#####.','...#...','.#####.'],
    off:['#.###..','.####..','..###..','#.###.#','#...#.#','.#####.','...#.#.','.#####.'],
    people:['.##....','.##..##','.....##','####...','####.##','####.##','####.##'],
    speaker:['...#...','..##..#','####.#.','####.#.','####.#.','..##..#','...#...'],
    x:['#.....#','.#...#.','..#.#..','...#...','..#.#..','.#...#.','#.....#'],
    end:['.......','.#####.','#######','##...##','##...##','.......']
  };
  function el(tag,parent,text,cls){var n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;parent.appendChild(n);return n}
  // Pixel icons are drawn from the bitmaps above, so they follow the text color.
  function set(b,art,text){
    var d='';ART[art].forEach(function(r,y){for(var x=0;x<r.length;x++)if(r[x]==='#')d+='M'+x+' '+y+'h1v1h-1z'});
    b.innerHTML='<svg width="14" height="'+ART[art].length*2+'" viewBox="0 0 7 '+ART[art].length+'" shape-rendering="crispEdges" fill="currentColor"><path d="'+d+'"/></svg>';
    if(text)el('span',b,text);
  }
  function btn(parent,text,fn,cls){var b=el('button',parent,text,cls);b.onclick=fn;return b}
  function note(t){me.textContent=t}
  function clean(n){return String(n||'').slice(0,16)||'Guest'}
  function show(on){sheet.hidden=!on;peopleB.setAttribute('aria-expanded',on)}
  function refresh(){
    if(!dock)return;
    var live=!!mic&&(isHost||!!allowed[peer.id]),on=live&&mic.getAudioTracks()[0].enabled;
    micB.hidden=!live;allB.hidden=!live;
    set(micB,on?'mic':'off',on?'Mic on':'Muted');selfRow.hidden=!live;selfRow.lastChild.textContent=on?'Mic is on':'Muted';micB.className=on?'on':'warn';micB.setAttribute('aria-label',on?'Turn mic off':'Turn mic on');
    var asks=list.querySelectorAll('.ask').length,n=Object.keys(people).length;
    set(peopleB,'people','Call '+(live?n+1:n));countB.textContent=live?(n+1)+' in call':'';peopleB.setAttribute('aria-label','People in call: '+n+', requests: '+asks);
    if(asks)el('b',peopleB,String(asks));
    if(!isHost){joinB.hidden=live;joinB.disabled=waiting;joinB.textContent=waiting?'Asking...':'Join call';peopleB.hidden=hangB.hidden=!live;nameI.hidden=live}
  }
  function open(mount){
    dock=mount||el('div',document.body,'','dock host');
    sheet=el('div',dock,'','px sheet');dock.insertBefore(sheet,dock.firstChild);
    var inner=el('div',sheet,'','inner');
    var head=el('div',inner,'','head');el('strong',head,'Voice call');countB=el('span',head);
    var x=btn(head,'',function(){show(false)});set(x,'x');x.setAttribute('aria-label','Close call panel');
    me=el('p',inner);me.setAttribute('role','status');
    list=el('div',inner);
    selfRow=el('div',list,'','person');el('i',selfRow,'Y');el('span',selfRow,'You');el('small',selfRow);
    group=el('div',mount?mount.querySelector('.pill'):el('div',dock,'','px pill'),'','call');
    micB=btn(group,'',function(){var t=mic.getAudioTracks()[0];t.enabled=!t.enabled;refresh()});
    peopleB=btn(group,'',function(){show(sheet.hidden)});
    allB=btn(inner,'Mute everyone',function(){
      allMuted=!allMuted;allB.className=allMuted?'on wide':'wide';allB.textContent=allMuted?'Unmute everyone':'Mute everyone';
      Object.keys(people).forEach(apply);
    },'wide');
    if(!isHost){
      note('Enter your name, then tap Join call.');
      nameI=el('input',inner);nameI.placeholder='Your name';nameI.maxLength=16;nameI.setAttribute('aria-label','Your name');
      joinB=btn(group,'',function(){
        if(sheet.hidden){show(true);return nameI.focus()}
        getMic(function(){waiting=true;note('Waiting for the host to let you in.');refresh();conn.send({voice:'ask',name:nameI.value})});
      },'primary');
      hangB=btn(group,'',function(){conn.send({voice:'leave'});reset('You left the call.')},'danger');
      set(hangB,'end');hangB.setAttribute('aria-label','Hang up');
    }
    show(false);refresh();
  }
  function getMic(done){
    if(mic)return done();
    if(!navigator.mediaDevices)return note('This browser cannot use the mic here.');
    navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}}).then(function(s){
      if(!dock)return s.getTracks().forEach(function(t){t.stop()});
      mic=s;refresh();done();
    },function(){note('Mic access was blocked. Allow it in your browser, then try again.')});
  }
  function apply(id){var p=people[id];p.audio.muted=allMuted||p.muted}
  function drop(id){
    var p=people[id];delete allowed[id];delete pending[id];
    if(!p)return;delete people[id];p.call.close();p.audio.srcObject=null;p.row.remove();refresh();
  }
  // Leaves the call but keeps the controls, so a viewer can ask again.
  function reset(text){
    Object.keys(people).forEach(drop);
    if(mic)mic.getTracks().forEach(function(t){t.stop()});
    mic=null;allowed={};pending={};names={};waiting=false;allMuted=false;
    allB.className='wide';allB.textContent='Mute everyone';note(text);refresh();
  }
  // Short tones made in the browser. Audio must be unlocked by a tap or key press first.
  var ac;
  function unlock(){
    var A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    if(!ac)ac=new A();
    if(ac.state==='suspended')ac.resume();
  }
  document.addEventListener('pointerdown',unlock,true);
  document.addEventListener('keydown',unlock,true);
  function chime(notes){
    unlock();if(!ac)return;
    notes.forEach(function(f,i){
      var o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+i*.16;
      o.frequency.value=f;g.gain.setValueAtTime(.2,t);g.gain.exponentialRampToValueAtTime(.001,t+.15);
      o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+.16);
    });
  }
  function attach(call){
    var id=call.peer,pc=call.peerConnection;
    if(pc)pc.addEventListener('iceconnectionstatechange',function(){if(pc.iceConnectionState==='failed'){note('Could not connect the audio. This network may be blocking calls.');show(true)}});
    call.on('stream',function(stream){
      if(!allowed[id])return call.close();
      if(people[id]){people[id].audio.srcObject=stream;return}
      var who=names[id]||'Guest',row=el('div',list,'','person'),audio=new Audio(),p=people[id]={call:call,row:row,audio:audio,muted:false};
      var av=el('i',row,who.charAt(0).toUpperCase());el('span',row,who);
      av.style.background=['#8a5a9e','#3f7f8c','#a8652f','#4f7d4a','#a34a62'][who.charCodeAt(0)%5];
      var m=btn(row,'',function(){p.muted=!p.muted;m.className=p.muted?'icon warn':'icon';apply(id)},'icon');
      set(m,'speaker');m.setAttribute('aria-label','Mute '+who);
      if(isHost){var k=btn(row,'',function(){remove(id,true)},'icon');set(k,'x');k.setAttribute('aria-label','Remove '+who)}
      var v=el('input',row);v.type='range';v.min=0;v.max=100;v.value=100;
      v.setAttribute('aria-label','Volume for '+who);
      v.oninput=function(){audio.volume=v.value/100};
      audio.srcObject=stream;apply(id);refresh();
      var r=audio.play();if(r)r.catch(function(){btn(row,'Play',function(){audio.play();this.remove()})});
    });
  }
  function answer(call){
    if(!allowed[call.peer]){pending[call.peer]=call;return}
    call.answer(mic);attach(call);
  }
  function send(msg,skip){Object.keys(guests).forEach(function(id){if(id!==skip&&allowed[id])guests[id].send(msg)})}
  function remove(id,tell){
    if(tell&&guests[id])guests[id].send({voice:'no'});
    drop(id);send({voice:'gone',id:id});
  }
  function request(c,name){
    var id=c.peer;if(allowed[id]||document.getElementById('ask-'+id))return;
    show(true);chime([880,660,880]);
    var row=el('div',list,'','person ask');row.id='ask-'+id;
    el('span',row,clean(name)+' wants to join');
    function gone(){row.remove();refresh()}
    btn(row,'Allow',function(){
      getMic(function(){
        gone();if(!c.open)return;
        note('');
        var roster=Object.keys(allowed).map(function(k){return {id:k,name:names[k]}});
        roster.push({id:peer.id,name:'Host'});
        send({voice:'allow',id:id,name:clean(name)});
        allowed[id]=true;names[id]=clean(name);
        c.send({voice:'ok',roster:roster});
        if(pending[id])answer(pending[id]);
      });
    },'primary');
    btn(row,'Deny',function(){gone();c.send({voice:'no'})});
    refresh();
  }
  function end(){
    if(!dock)return;
    Object.keys(people).forEach(drop);
    if(mic)mic.getTracks().forEach(function(t){t.stop()});
    sheet.remove();if(isHost)dock.remove();else group.remove();
    mic=dock=micB=null;allowed={};pending={};guests={};names={};allMuted=waiting=false;
  }
  window.Voice={
    end:end,
    host:function(p,c){
      if(!dock){peer=p;isHost=true;open();note('Viewers can ask to join.');p.on('call',answer)}
      guests[c.peer]=c;
      c.on('data',function(d){
        if(d&&d.voice==='ask')request(c,d.name);
        if(d&&d.voice==='leave')remove(c.peer);
      });
      c.on('close',function(){
        var row=document.getElementById('ask-'+c.peer);if(row)row.remove();
        delete guests[c.peer];remove(c.peer);refresh();
      });
    },
    guest:function(p,c,mount){
      if(dock)return;
      peer=p;conn=c;isHost=false;open(mount);p.on('call',answer);
      c.on('data',function(d){
        if(!d||!d.voice)return;
        if(d.voice==='ok'&&mic){
          waiting=false;allowed[p.id]=true;note('You are in. Your mic is on.');chime([523,659,784]);show(true);
          d.roster.forEach(function(m){allowed[m.id]=true;names[m.id]=m.name;attach(peer.call(m.id,mic))});
          refresh();
        }
        if(d.voice==='allow'){allowed[d.id]=true;names[d.id]=d.name;if(pending[d.id])answer(pending[d.id])}
        if(d.voice==='gone')drop(d.id);
        if(d.voice==='no'){reset(waiting?'The host declined your request.':'The host removed you.');show(true)}
      });
      c.on('close',end);
    }
  };
})();
