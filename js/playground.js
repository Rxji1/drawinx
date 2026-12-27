// Playground: walk and jump your sprite, using frame tags named idle, walk and jump. Art should face right.
(function(){
  var mode='character',ratio=1;
  function playground(){
    stop();sel=null;ui();
    var Z=Math.max(CW,CH),art=frames.map(function(_,i){var c=blank(Z),x=c.getContext('2d');x.translate((Z-CW)>>1,Z-CH);paint(x,i,1);return c});
    var foot=0,L=Z,R=0;
    art.forEach(function(c){var d=c.getContext('2d').getImageData(0,0,Z,Z).data;for(var i=3;i<d.length;i+=4)if(d[i]){var px=(i>>2)%Z;L=Math.min(L,px);R=Math.max(R,px+1);foot=Math.max(foot,Math.floor(i/4/Z)+1)}});
    foot=foot||Z;if(!R){L=0;R=Z}
    var loop=clip('idle')||frames.map(function(_,i){return i}),obj=0,shot=null,away=0;

    function clip(name){
      var t=tags.filter(function(t){return t.name.trim().toLowerCase()===name})[0];if(!t)return null;
      var s=[],i;
      for(i=t.a;i<=t.b&&i<frames.length;i++)s.push(i);
      if(t.dir==='reverse')s.reverse();
      if(t.dir==='pingpong')s=s.concat(s.slice(1,-1).reverse());
      return s.length?s:null;
    }
    var found={idle:clip('idle'),walk:clip('walk'),jump:clip('jump')};
    var walk=found.walk||frames.map(function(_,i){return i});
    var clips={idle:found.idle||[0],walk:walk,jump:found.jump||[walk[0]]};

    var H=Math.max(96,Z*3),W=Math.round(H*16/9),floor=H-12;
    var d=document.createElement('dialog');d.className='dlg';d.style.cssText='width:640px;max-width:92vw';
    var h=document.createElement('h2');h.textContent='Playground';d.appendChild(h);
    var pick=document.createElement('select');pick.id='kind';
    [['character','Character'],['pickup','Pickup (coin, potion)'],['prop','Prop (crate, rock)'],['shot','Projectile (arrow, fireball)']].forEach(function(o){pick.add(new Option(o[1],o[0]))});
    pick.value=mode;d.appendChild(pick);
    var size=document.createElement('select');size.id='rel';
    [[1,'Sprite size: normal'],[2,'Sprite size: small'],[3,'Sprite size: tiny']].forEach(function(o){size.add(new Option(o[1],o[0]))});
    size.value=ratio;d.appendChild(size);
    var cv=document.createElement('canvas');cv.width=W;cv.height=H;cv.id='stage';
    cv.style.cssText='width:100%;image-rendering:pixelated;display:block;touch-action:none';d.appendChild(cv);
    var note=document.createElement('p'),missing=Object.keys(found).filter(function(k){return !found[k]});
    note.className='msg';
    function explain(){
      var t={pickup:'Walk into your object to collect it.',prop:'Walk into your object to push it.',shot:'Space fires your object. Draw it pointing right.'}[mode];
      note.textContent=t?'Arrows or A/D move the stand-in. '+t+' It loops the idle tag, or all frames.':'Arrows or A/D walk, Space jumps, Esc closes.'+(missing.length?' No tag named '+missing.join(', ')+': using a stand-in. Add tags in the Frame menu.':'');
    }
    d.appendChild(note);
    var row=document.createElement('div');row.className='row';d.appendChild(row);
    var held={},x=(W-Z)/2,y=0,vy=0,face=1,state='idle',at=0,time=0,prev=null,raf,jumping=false;
    function btn(label,key){
      var b=document.createElement('button');b.type='button';b.textContent=label;row.appendChild(b);
      if(key){b.style.touchAction='none';b.onpointerdown=function(){held[key]=true};b.onpointerup=b.onpointerleave=b.onpointercancel=function(){held[key]=false}}
      return b;
    }
    btn('\u25c0','left');btn('\u25b6','right');btn('Jump','jump');
    var MAP={arrowleft:'left',a:'left',arrowright:'right',d:'right',' ':'jump',arrowup:'jump',w:'jump'};
    function key(e){
      var k=MAP[e.key.toLowerCase()];if(!k)return;
      e.preventDefault();held[k]=e.type==='keydown';
    }
    d.addEventListener('keydown',key);d.addEventListener('keyup',key);
    function release(){held={}}
    window.addEventListener('blur',release);
    function close(){cancelAnimationFrame(raf);window.removeEventListener('blur',release);d.close();d.remove()}
    btn('Close').onclick=close;
    d.addEventListener('cancel',function(e){e.preventDefault();close()});

    var g2=cv.getContext('2d');
    function reset(){mode=pick.value;ratio=+size.value;
      H=Math.max(96,Z*3,Math.round(Z*ratio*2.5));W=Math.round(H*16/9);floor=H-12;cv.width=W;cv.height=H;
      x=mode==='character'?(W-Z)/2:8-(Z-Math.round(Z*ratio/2))/2;y=vy=0;jumping=false;face=1;obj=Math.round(W*.6);shot=null;away=0;state='idle';at=time=0;explain()}
    pick.onchange=size.onchange=function(){reset();cv.focus()};reset();
    function stamp(img,px,py,dir){g2.save();g2.translate(Math.round(px)+(dir<0?Z:0),Math.round(py));g2.scale(dir,1);g2.drawImage(img,0,0);g2.restore()}
    function tick(now){
      var dt=prev===null?0:Math.min(.05,(now-prev)/1000);prev=now;
      var move=(held.right?1:0)-(held.left?1:0),U=mode==='character'?Z:Z*ratio,G=U*9;
      if(move)face=move;
      var pad=mode==='character'?0:(Z-Math.round(U/2))/2;
      x=Math.max(-pad,Math.min(W-Z+pad,x+move*U*1.5*dt));
      if(held.jump&&!jumping&&mode!=='shot'){jumping=true;vy=Math.sqrt(2*G*U)}
      if(jumping){vy-=G*dt;y+=vy*dt;if(y<=0){y=0;vy=0;jumping=false}}
      var hero=mode==='character';
      var next=!hero?'loop':jumping?'jump':move?'walk':'idle';
      if(next!==state){state=next;at=0;time=0}
      var q=hero?clips[state]:loop;
      time+=dt;
      var len=holdOf(frames[q[at%q.length]])/$('fps').value;
      if(time>=len){time-=len;at=state==='jump'?Math.min(q.length-1,at+1):(at+1)%q.length}
      var img=art[q[at%q.length]],ground=floor-foot,pw=Math.round(U/2);
      g2.imageSmoothingEnabled=false;
      g2.fillStyle='#a8e6ff';g2.fillRect(0,0,W,H);
      g2.fillStyle='#008751';g2.fillRect(0,floor,W,H-floor);
      g2.fillStyle='#0b4a3a';for(var i=4;i<W;i+=16)g2.fillRect(i,floor+4,6,2);
      if(hero)stamp(img,x,ground-y,face);
      else{
        var px=x+(Z-pw)/2;
        g2.fillStyle='#3d1f54';g2.fillRect(Math.round(px),Math.round(floor-U-y),pw,U);
        g2.fillStyle='#fff';g2.fillRect(Math.round(px+(face>0?pw*.6:pw*.2)),Math.round(floor-U*.8-y),Math.max(1,U>>3),Math.max(1,U>>3));
        if(mode==='pickup'){
          var bob=Math.sin(now/250)*Z/10-Z/8;
          away=Math.max(0,away-dt);
          if(!away&&px+pw>obj+L&&px<obj+R&&y<foot){away=1.5}
          if(!away)stamp(img,obj,ground+bob,1);
        }else if(mode==='prop'){
          if(y<foot&&px+pw>obj+L&&px<obj+R){
            if(px+pw/2<obj+(L+R)/2)obj=Math.min(W-R,px+pw-L);else obj=Math.max(-L,px-R);
            x=(px+pw/2<obj+(L+R)/2?obj+L-pw:obj+R)-(Z-pw)/2;
          }
          stamp(img,obj,ground,1);
        }else{
          if(held.jump&&!shot)shot={x:x+face*pw/2,dir:face};
          if(shot){shot.x+=shot.dir*U*4*dt;stamp(img,shot.x,floor-U/2-img.height/2,shot.dir);if(shot.x>W||shot.x<-Z)shot=null}
        }
      }
      cv.dataset.state=state;cv.dataset.x=Math.round(x);
      raf=requestAnimationFrame(tick);
    }
    document.body.appendChild(d);d.showModal();cv.tabIndex=0;cv.focus();raf=requestAnimationFrame(tick);
  }
  var b=document.createElement('button');b.id='playground';b.textContent='Playground';b.title='Walk and jump your sprite';
  b.style.cssText='width:auto;padding:0 10px';b.onclick=playground;
  document.querySelector('#top .bar').insertBefore(b,$('status'));
  GUIDE.push(['Playground',[['Try your sprite','Draw facing right, then press Playground. Pick Character (tags idle, walk, jump), Pickup, Prop or Projectile.']]]);
})();
