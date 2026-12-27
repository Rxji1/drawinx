// Outline shortcut, duplicate buttons, table toggle, bottom-bar menus, custom FPS.
(function(){
  var tl=$('tl'),nav=$('frames');
  function btn(id,after,label,art,fn){
    var b=document.createElement('button');b.id=id;b.type='button';b.onclick=fn;
    tl.insertBefore(b,after?$(after).nextSibling:tl.firstChild);ACT[id]=[label,art];return b;
  }
  var two='..######/..#....#/######.#/#....#.#/#....###/#....#../######../........';
  btn('dupL','delL','Duplicate layer',two,function(){$('dup').click()});
  btn('dupF','del','Duplicate frame',two,function(){
    stop();save();
    var f=frames[cur].map(copy),hold=holdOf(frames[cur]);
    frames.splice(cur+1,0,f);setHold(f,hold);fixTags(cur+1,true);cur++;ui();
  });

  var closed=false;try{closed=localStorage.getItem('pixel-notl')==='1'}catch(e){}
  function table(){
    document.body.classList.toggle('notl',closed);
    ACT.tlB[0]=(closed?'Show':'Hide')+' layer/frame table';paintBar();fit();
  }
  btn('tlB',null,'','########/#......#/########/#.#..#.#/########/#.#..#.#/########/........',function(){
    closed=!closed;try{localStorage.setItem('pixel-notl',closed?'1':'0')}catch(e){}table();
  });

  // Sprite, Layer and Frame menus move down here and open upward.
  var group=document.createElement('span');group.className='bar';group.style.display='contents';
  Array.prototype.slice.call(document.querySelectorAll('#top details')).forEach(function(d){
    var s=d.querySelector('summary');if(!/^(Sprite|Layer|Frame)$/.test(s.textContent))return;
    group.appendChild(d);
    d.addEventListener('toggle',function(){
      var box=d.lastChild,top=s.getBoundingClientRect().top;
      box.style.top='auto';box.style.bottom=innerHeight-top+2+'px';box.style.maxHeight=top-8+'px';
      box.style.left=Math.max(0,Math.min(s.getBoundingClientRect().left,innerWidth-box.offsetWidth-4))+'px';
      nav.style.zIndex=group.querySelector('details[open]')?8:'';
    });
  });
  tl.appendChild(group);

  // Frame rate stepper: [-] value [+]. A span, because a label would forward clicks to the first button.
  var old=$('fps'),changed=old.onchange,label=old.parentNode;
  var box=document.createElement('span'),name=document.createElement('span'),fps=document.createElement('input');
  box.id='fpsL';name.textContent='FPS';
  fps.id='fps';fps.type='text';fps.inputMode='numeric';fps.maxLength=2;fps.setAttribute('aria-label','Frames per second');
  function step(cls,text,by){
    var b=document.createElement('button');b.type='button';b.className=cls;b.title=text;b.setAttribute('aria-label',text);
    b.onclick=function(){fps.value=+fps.value+by;fps.onchange()};return b;
  }
  var less=step('minus','Slower',-1),more=step('plus','Faster',1),last=+old.value||7;
  function limits(){less.disabled=+fps.value<=1;more.disabled=+fps.value>=60}
  box.appendChild(name);box.appendChild(less);box.appendChild(fps);box.appendChild(more);
  label.parentNode.removeChild(label);
  fps.value=last;tl.appendChild(box);
  fps.onchange=function(){
    var n=Math.round(Number(this.value));
    if(this.value===''||isNaN(n))n=last;
    this.value=last=Math.max(1,Math.min(60,n));limits();changed.call(this);
  };
  fps.onfocus=function(){last=+this.value||last;this.select()};
  fps.onkeydown=function(e){
    if(e.key==='Enter'){e.preventDefault();this.blur()}
    else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();this.value=+this.value+(e.key==='ArrowUp'?1:-1);this.onchange()}
  };
  // Opening a project or switching tabs sets the value from code, so refresh the buttons with the UI.
  var ui0=ui;ui=function(){ui0();limits()};
  limits();

  // Shift+O outlines the selected pixels, or the whole layer, in the current color.
  function outline(){
    stop();var m=kit.full(sel),c=cel(),d=c.getImageData(0,0,CW,CH).data,at=[];
    function solid(x,y){var i=y*CW+x;return x>=0&&y>=0&&x<CW&&y<CH&&d[i*4+3]>127&&(!sel||m[i])}
    for(var y=0;y<CH;y++)for(var x=0;x<CW;x++)
      if(d[(y*CW+x)*4+3]<=127&&(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)))at.push([x,y]);
    if(!at.length)return;
    save();c.fillStyle=color;at.forEach(function(p){c.fillRect(p[0],p[1],1,1)});ui();
  }
  // Capture phase, so Shift+O does not also toggle onion skin.
  window.addEventListener('keydown',function(e){
    if(e.key.toLowerCase()!=='o'||!e.shiftKey||e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    e.preventDefault();e.stopImmediatePropagation();if(!start&&!e.repeat)outline();
  },true);

  
  GUIDE[0][1].push(['Outline','Shift+O outlines your art, or the selection, in the current color.'],['Bottom bar','Sprite, Layer and Frame menus, duplicate buttons, FPS (1 to 60) and the table toggle.']);
  table();ui();
})();
