// Adjustable mirror axes: drag to place, snapping to half pixels. Guide lines show where they are.
(function(){
  var moving=false,drag=false,say=function(t){$('status').textContent=t};
  function clamp(v,n){return Math.max(1-n,Math.min(n-1,v))}
  var move=document.createElement('button'),center=document.createElement('button');
  move.textContent='Move mirror axis';center.textContent='Center mirror axis';
  function mode(on){moving=on;drag=false;move.className=on?'on':'';if(on)say('Drag on the canvas to place the mirror axis. Esc cancels.')}
  move.onclick=function(){
    mode(!moving);
    if(moving&&!mirror&&!sym())$('mirror').click();
    render();
  };
  center.onclick=function(){axis.x=axis.y=0;mode(false);render()};
  function place(e){
    var r=view.getBoundingClientRect();
    function half(v,size,n){return clamp(Math.round((v-2)/(size-4)*n*2)-n,n)}
    if(mirror&&drag!=='y')axis.x=half(e.clientX-r.left,r.width,CW);
    if(sym()&&drag!=='x')axis.y=half(e.clientY-r.top,r.height,CH);
    say('Mirror axis: '+[mirror?'column '+(CW+axis.x)/2:'',sym()?'row '+(CH+axis.y)/2:''].filter(Boolean).join(', '));
    render();
  }
  // Captured above the canvas, so placing the axis never draws.
  var top_=$('wrap').parentNode;
  top_.addEventListener('pointerdown',function(e){
    if(e.target!==view||e.button!==0||timer)return;
    var r=view.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top,which=true;
    if(!moving){ // Handles sit at the top and left edges, so drawing elsewhere is unaffected.
      if(mirror&&py<18&&Math.abs(px-(CW+axis.x)/2/CW*r.width)<12)which='x';
      else if(sym()&&px<18&&Math.abs(py-(CH+axis.y)/2/CH*r.height)<12)which='y';
      else return;
    }
    e.stopImmediatePropagation();e.preventDefault();drag=which;view.setPointerCapture(e.pointerId);place(e);
  },true);
  top_.addEventListener('pointermove',function(e){if(drag){e.stopImmediatePropagation();place(e)}},true);
  top_.addEventListener('pointerup',function(e){if(drag){e.stopImmediatePropagation();mode(false)}},true);
  top_.addEventListener('pointercancel',function(){if(drag)mode(false)},true);
  window.addEventListener('keydown',function(e){if(moving&&e.key==='Escape')mode(false)});

  var draw=render;
  render=function(){
    draw();
    if(timer)return;
    axis.x=clamp(axis.x,CW);axis.y=clamp(axis.y,CH);
    g.fillStyle='#ff004d';
    var w=view.width,hh=view.height;
    if(mirror){var x=(CW+axis.x)/2*S,q=14*view.width/view.clientWidth;g.fillRect(x-q/2,0,q,q);for(var y=0;y<hh;y+=8)g.fillRect(x-1,y,2,5)}
    if(sym()){var yy=(CH+axis.y)/2*S,z=14*view.width/view.clientWidth;g.fillRect(0,yy-z/2,z,z);for(var k=0;k<w;k+=8)g.fillRect(k,yy-1,5,2)}
  };
  // The toggles only flip a flag, so redraw to show or hide the guides.
  ['mirror','symV'].forEach(function(id){$(id).addEventListener('click',function(){render()})});
  var box=$('symV').parentNode;
  box.insertBefore(move,$('symV').nextSibling);box.insertBefore(center,move.nextSibling);
  GUIDE[0][1].push(['Adjust the mirror','Options > Move mirror axis, then drag on the canvas. Center mirror axis resets it. Diagonal mirroring stays fixed.']);
})();
