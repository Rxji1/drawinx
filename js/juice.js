// Brush effects: new pixels pop and fade, and the cursor previews the color. Drawn on an overlay, so the art is never touched.
(function(){
  var on=true,pops=[],ghost=null,queued=0,drawing=false,LIFE=220;
  try{var saved=localStorage.getItem('pixel-juice');on=saved?saved==='1':!matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
  var style='drop';
  try{style=localStorage.getItem('pixel-anim')||'drop'}catch(e){}
  var fx=document.createElement('canvas'),x=fx.getContext('2d');
  fx.id='juice';fx.style.cssText='position:fixed;pointer-events:none;z-index:1;display:none';
  document.body.appendChild(fx);

  function wake(){if(!queued)queued=requestAnimationFrame(frame)}
  function frame(now){
    queued=0;
    pops=pops.filter(function(p){return now-p.t<LIFE});
    if(!on||timer||(!pops.length&&!ghost)){fx.style.display='none';return}
    var r=view.getBoundingClientRect(),w=$('wrap').getBoundingClientRect();
    if(fx.width!==view.width||fx.height!==view.height){fx.width=view.width;fx.height=view.height}
    fx.style.cssText+=';display:block;left:'+(r.left+2)+'px;top:'+(r.top+2)+'px;width:'+(r.width-4)+'px;height:'+(r.height-4)+'px';
    // Keep the overlay inside the visible canvas area when zoomed and scrolled.
    fx.style.clipPath='inset('+Math.max(0,w.top-r.top-2)+'px '+Math.max(0,r.right-2-w.right)+'px '+Math.max(0,r.bottom-2-w.bottom)+'px '+Math.max(0,w.left-r.left-2)+'px)';
    x.clearRect(0,0,fx.width,fx.height);
    if(ghost){
      var n=+$('brush').value,o=n>>1,far=mirrorAll(ghost.x-o+n-1,ghost.y-o+n-1);
      x.globalAlpha=.5;x.fillStyle=color;
      mirrorAll(ghost.x-o,ghost.y-o).forEach(function(q,k){for(var j=0;j<n;j++)for(var i=0;i<n;i++)if(brushHit(i,j,n))x.fillRect((Math.min(q[0],far[k][0])+i)*S,(Math.min(q[1],far[k][1])+j)*S,S,S)});
    }
    pops.forEach(function(p){
      var k=Math.max(0,(now-p.t)/LIFE),grow=Math.sin(k*Math.PI)*S*.35;
      if(style==='drop'){grow=(1-k)*(1-k)*S*.75;x.globalAlpha=.35+k*.65}
      else x.globalAlpha=(1-k)*.85;
      x.fillStyle=p.erase?'#ffffff':p.color;
      x.fillRect(p.x*S-grow,p.y*S-grow,S+grow*2,S+grow*2);
    });
    x.globalAlpha=1;
    if(pops.length)wake();
  }

  var plot_=plot;
  plot=function(px,py){
    plot_(px,py);
    if(!on||!drawing||px<0||py<0||px>=CW||py>=CH)return;
    pops.push({x:px,y:py,t:performance.now(),color:color,erase:tool==='Eraser'});
    if(pops.length>150)pops.shift();
    wake();
  };
  // Capture runs before the stroke's first dot.
  view.addEventListener('pointerdown',function(){drawing=true},true);
  window.addEventListener('pointerup',function(){drawing=false});
  window.addEventListener('pointercancel',function(){drawing=false});
  view.addEventListener('pointermove',function(e){ghost=tool==='Pencil'&&!e.buttons&&e.pointerType!=='touch'?pos(e):null;wake()});
  view.addEventListener('pointerdown',function(){ghost=null;wake()});
  view.addEventListener('pointerleave',function(){ghost=null;wake()});

  var b=document.createElement('button');b.textContent='Brush effects';b.className=on?'on':'';
  b.onclick=function(){on=!on;this.className=on?'on':'';try{localStorage.setItem('pixel-juice',on?'1':'0')}catch(e){}wake()};
  $('pp').parentNode.appendChild(b);
  var a=document.createElement('button');a.id='fAnim';a.type='button';a.title='Brush animation';
  function label(){a.textContent=style==='drop'?'Drop-in':'Pop'}
  a.onclick=function(){style=style==='drop'?'pop':'drop';try{localStorage.setItem('pixel-anim',style)}catch(e){}label()};
  label();var opts=$('fOpts')||b.parentNode;opts.insertBefore(a,$('fShape')?$('fShape').nextSibling:null);
  GUIDE[0][1].push(['Brush effects','Draw menu. Pixels drop in or pop as you paint and the cursor previews your color. They never change the art.']);
})();
