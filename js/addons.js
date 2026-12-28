// Curve, contour, spray, jumble, radial symmetry, color cycling, bead pattern, tilemap. Written for Chrome 76.
(function(){
  function say(t){$('status').textContent=t}
  function el(tag,text,parent){var e=document.createElement(tag);if(text)e.textContent=text;if(parent)parent.appendChild(e);return e}
  function btn(p,text,fn){var b=el('button',text,p);b.type='button';b.onclick=fn;return b}
  function pix(c){return c.getContext('2d').getImageData(0,0,c.width,c.height)}
  function flat(i){var c=blank();paint(c.getContext('2d'),i,1);return c}
  function key(d,i){return d[i+3]<4?'':hex(d,i)}

  var undoB=$('tools').querySelector('[data-name="Undo"]');
  [['Curve','......##/....##../...#..../..#...../.#....../.#....../#......./#.......'],
   ['Contour','..###.../.#####../#######./########/.#######/..#####./...###../........'],
   ['Spray','#..#..#./..#...../....#..#/.#...#../...#..../#....#.#/..#...../.....#..'],
   ['Jumble','##..##../##..##../..##..##/..##..##/##..##../..##..##/##....##/..##....']].forEach(function(a){
    var n=a[0];ICONS[n]=a[1];KEYS[n]='';
    $('tools').insertBefore(button($('tools'),n,function(){tool=n;ui()}),undoB);
  });

  var job=null,bend=null,spray=null,host=$('wrap').parentNode;
  function restore(c){var x=cel();x.clearRect(0,0,CW,CH);x.drawImage(c,0,0)}
  function curve(b,m){
    var cx=2*m.x-(b.a.x+b.b.x)/2,cy=2*m.y-(b.a.y+b.b.y)/2,n=(CW+CH)/2|0,prev=b.a;
    restore(b.was);
    for(var i=1;i<=n;i++){
      var t=i/n,u=1-t,q={x:Math.round(u*u*b.a.x+2*u*t*cx+t*t*b.b.x),y:Math.round(u*u*b.a.y+2*u*t*cy+t*t*b.b.y)};
      q.x=Math.max(-CW,Math.min(2*CW,q.x));q.y=Math.max(-CH,Math.min(2*CH,q.y));
      line(prev,q);prev=q;
    }
  }
  function puff(){
    var r=Math.max(3,+$('brush').value*2),p=job.p;
    for(var i=0;i<Math.ceil(r/3);i++){
      var a=Math.random()*7,d=Math.sqrt(Math.random())*r,x=Math.round(p.x+Math.cos(a)*d),y=Math.round(p.y+Math.sin(a)*d);
      if(x>=0&&y>=0&&x<CW&&y<CH)plot(x,y);
    }
    render();
  }
  function jumble(p){
    var r=Math.max(2,+$('brush').value),x0=Math.max(0,p.x-r),y0=Math.max(0,p.y-r),w=Math.min(CW,p.x+r+1)-x0,h=Math.min(CH,p.y+r+1)-y0;
    var c=cel(),im=c.getImageData(x0,y0,w,h),d=new Uint32Array(im.data.buffer);
    for(var i=0;i<d.length/3;i++){var a=Math.random()*d.length|0,b=Math.random()*d.length|0,t=d[a];d[a]=d[b];d[b]=t}
    c.putImageData(im,x0,y0);render();
  }
  // Even-odd scanline fill of the closed outline.
  function contour(pts){
    line(pts[pts.length-1],pts[0]);
    for(var y=0;y<CH;y++){
      var xs=[];
      pts.forEach(function(a,i){var b=pts[(i+1)%pts.length];if((a.y<=y)!==(b.y<=y))xs.push(a.x+(y-a.y)*(b.x-a.x)/(b.y-a.y))});
      xs.sort(function(a,b){return a-b});
      for(var i=0;i+1<xs.length;i+=2)for(var x=Math.ceil(xs[i]);x<=xs[i+1];x++)plot(x,y);
    }
  }
  host.addEventListener('pointerdown',function(e){
    if(e.target!==view||e.button!==0||timer||replacing||e.ctrlKey||e.altKey||e.metaKey||!/^(Curve|Contour|Spray|Jumble)$/.test(tool))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(job||start||!e.isPrimary)return;
    view.setPointerCapture(e.pointerId);
    var p=pos(e),bending=tool==='Curve'&&bend&&bend.cel===frames[cur][layer]&&bend.mark===undo[undo.length-1];
    if(!bending){save();bend=null}
    job={tool:tool,p:p,pts:[p],was:copy(frames[cur][layer]),bending:bending};start=p;
    if(bending)curve(bend,p);
    else if(tool==='Spray'){puff();spray=setInterval(puff,60)}
    else if(tool==='Jumble')jumble(p);
    else dot(p.x,p.y);
    render();
  },true);
  host.addEventListener('pointermove',function(e){
    if(!job)return;
    e.stopImmediatePropagation();
    var p=pos(e),was=job.p;job.p=p;
    if(job.bending)curve(bend,p);
    else if(job.tool==='Curve'){restore(job.was);line(job.pts[0],p)}
    else if(p.x===was.x&&p.y===was.y)return;
    else if(job.tool==='Contour'){job.pts.push(p);line(was,p)}
    else if(job.tool==='Jumble')jumble(p);
    render();
  },true);
  function end(e){
    if(!job)return;
    e.stopImmediatePropagation();clearInterval(spray);
    if(job.tool==='Contour')contour(job.pts);
    if(job.tool==='Curve'){
      if(job.bending)bend=null;
      else{bend={a:job.pts[0],b:job.p,was:job.was,cel:frames[cur][layer],mark:undo[undo.length-1]};say('Now drag to bend the curve')}
    }
    job=null;start=null;ui();
  }
  host.addEventListener('pointerup',end,true);host.addEventListener('pointercancel',end,true);

  // Radial symmetry: every plotted pixel is repeated around the mirror axis center.
  var ways=1,plot0=plot;
  plot=function(x,y){
    plot0(x,y);
    var cx=(CW+axis.x)/2,cy=(CH+axis.y)/2,dx=x+.5-cx,dy=y+.5-cy;
    for(var k=1;k<ways;k++){
      var a=k*2*Math.PI/ways,s=Math.sin(a),c=Math.cos(a),X=Math.floor(cx+dx*c-dy*s+1e-6),Y=Math.floor(cy+dx*s+dy*c+1e-6);
      if(X>=0&&Y>=0&&X<CW&&Y<CH)plot0(X,Y);
    }
  };
  kit.add('symV','Radial: off',function(){var o=[1,3,4,6,8,12];ways=o[(o.indexOf(ways)+1)%o.length];this.textContent='Radial: '+(ways>1?ways+'-way':'off');this.className=ways>1?'on':''});

  function modal(title){
    var d=el('dialog','',document.body);el('h3',title,d);
    d.style.maxWidth='95vw';d.style.maxHeight='90vh';d.style.overflow='auto';
    var body=el('div','',d),bar=el('div','',d);
    d.addEventListener('close',function(){if(d.onend)d.onend();d.remove()});
    btn(bar,'Close',function(){d.close()});d.showModal();
    return {d:d,body:body,bar:bar};
  }
  function canvas(p,w,h){var c=el('canvas','',p);c.width=w;c.height=h;c.style.maxWidth='100%';c.style.display='block';c.style.imageRendering='pixelated';return c}
  function colorsOf(c){var d=pix(c).data,n={};for(var i=0;i<d.length;i+=4){var k=key(d,i);if(k)n[k]=(n[k]||0)+1}return n}

  // Color cycling: tap colors in order, preview, then turn the cycle into frames (GIF export then works).
  kit.add('fl','Color cycling...',function(){
    stop();
    var m=modal('Color cycling'),all=Object.keys(colorsOf(flat(cur))).slice(0,64),pick=[],step_=0;
    el('p','Tap 2 or more colors in cycle order.',m.body);
    var sw=el('div','',m.body),out=canvas(m.body,CW,CH);out.style.width='256px';
    all.forEach(function(c){var b=btn(sw,' ',function(){var i=pick.indexOf(c);if(i<0)pick.push(c);else pick.splice(i,1);
      Array.prototype.forEach.call(sw.children,function(x){var n=pick.indexOf(x.title);x.textContent=n<0?' ':n+1})});b.title=c;b.style.background=c;b.style.color='#fff';b.style.textShadow='0 0 3px #000';b.style.minWidth='32px'});
    function shifted(src,s){
      var c=copy(src),im=pix(c),d=im.data;
      for(var i=0;i<d.length;i+=4){var n=pick.indexOf(key(d,i));if(n<0)continue;var t=pick[(n+s)%pick.length];for(var j=0;j<3;j++)d[i+j]=parseInt(t.substr(1+j*2,2),16)}
      c.getContext('2d').putImageData(im,0,0);c.link=null;return c;
    }
    var t=setInterval(function(){var x=out.getContext('2d');x.clearRect(0,0,CW,CH);x.drawImage(shifted(flat(cur),pick.length?step_++%pick.length:0),0,0)},1000/+$('fps').value);
    m.d.onend=function(){clearInterval(t)};
    btn(m.bar,'Add as frames',function(){
      if(pick.length<2)return;
      save();sel=null;var add=[];
      for(var s=1;s<pick.length;s++)add.push(frames[cur].map(function(c){var n=shifted(c,s);n.hold=c.hold;return n}));
      frames.splice.apply(frames,[cur+1,0].concat(add));
      tags.forEach(function(g){if(g.a>cur)g.a+=add.length;if(g.b>cur)g.b+=add.length});
      m.d.close();ui();
    });
  });

  // Bead pattern: one numbered bead per pixel, with a shopping count for each color.
  kit.add('json','Bead pattern',function(){
    var src=flat(cur),d=pix(src).data,n=colorsOf(src),list=Object.keys(n).sort(function(a,b){return n[b]-n[a]});
    if(!list.length)return say('Nothing to export');
    var k=Math.max(8,Math.min(24,Math.floor(4000/Math.max(CW,CH)))),w=Math.max(CW*k,220),c=document.createElement('canvas');
    c.width=w;c.height=CH*k+list.length*24+32;
    var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.textAlign='center';x.textBaseline='middle';
    function bead(X,Y,r,col,num){
      x.fillStyle=col;x.beginPath();x.arc(X,Y,r,0,7);x.fill();
      var v=parseInt(col.slice(1),16),light=(v>>16)*.3+(v>>8&255)*.6+(v&255)*.1>140;
      x.fillStyle=light?'#000':'#fff';x.font=Math.floor(r)+'px sans-serif';x.fillText(num,X,Y);
    }
    for(var i=0;i<CW*CH;i++){var col=key(d,i*4);if(col)bead((i%CW+.5)*k,(Math.floor(i/CW)+.5)*k,k*.46,col,list.indexOf(col)+1)}
    x.strokeStyle='#888';
    for(var g_=0;g_<=Math.max(CW,CH);g_+=10){x.beginPath();if(g_<=CW){x.moveTo(g_*k,0);x.lineTo(g_*k,CH*k)}if(g_<=CH){x.moveTo(0,g_*k);x.lineTo(CW*k,g_*k)}x.stroke()}
    list.forEach(function(col,i){var Y=CH*k+24+i*24;bead(16,Y,11,col,i+1);x.fillStyle='#000';x.textAlign='left';x.font='14px sans-serif';x.fillText(col+'  x '+n[col],36,Y);x.textAlign='center'});
    download(c,'bead-pattern.png');
  });

  // Tilemap: the current frame is the tileset; paint its tiles onto a map.
  var map={t:8,w:20,h:15,cells:{}};
  kit.add('json','Tilemap...',function(){
    stop();
    var m=modal('Tilemap'),set=flat(cur),tile=0,down=false,cols,rows;
    el('p','Draw tiles on the canvas first. Pick a tile, then paint. Tile 0 erases. The map is lost on reload: export it.',m.body);
    function num(label,k,max){var l=el('label',label,m.body),i=el('input','',l);i.type='number';i.min=1;i.max=max;i.value=map[k];i.style.width='64px';
      i.onchange=function(){map[k]=Math.max(1,Math.min(max,i.value|0));if(k==='t')map.cells={};tile=0;draw()}}
    num('Tile size ','t',64);num(' Width ','w',100);num(' Height ','h',100);
    var pickC=canvas(m.body,1,1),info=el('p','',m.body),mapC=canvas(m.body,1,1);
    function put(x,i,X,Y){var t=map.t;if(i>0&&i<=cols*rows)x.drawImage(set,(i-1)%cols*t,Math.floor((i-1)/cols)*t,t,t,X,Y,t,t)}
    function draw(){
      var t=map.t;cols=Math.floor(CW/t);rows=Math.floor(CH/t);
      pickC.width=Math.max(1,cols*t);pickC.height=Math.max(1,rows*t);pickC.style.width='256px';
      pickC.getContext('2d').drawImage(set,0,0);
      mapC.width=map.w*t;mapC.height=map.h*t;mapC.style.width=map.w*Math.max(t,24)+'px';mapC.style.border='1px solid';
      for(var y=0;y<map.h;y++)for(var x=0;x<map.w;x++)put(mapC.getContext('2d'),map.cells[x+','+y],x*t,y*t);
      info.textContent=cols*rows?'Tile '+tile+' of '+cols*rows:'Tile size is larger than the canvas';
    }
    function at(c,e){var r=c.getBoundingClientRect();return {x:Math.floor((e.clientX-r.left)/r.width*c.width/map.t),y:Math.floor((e.clientY-r.top)/r.height*c.height/map.t)}}
    pickC.onpointerdown=function(e){var p=at(pickC,e);if(p.x<cols&&p.y<rows){tile=p.y*cols+p.x+1;draw()}};
    function lay(e){var p=at(mapC,e);if(p.x<0||p.y<0||p.x>=map.w||p.y>=map.h)return;if(tile)map.cells[p.x+','+p.y]=tile;else delete map.cells[p.x+','+p.y];draw()}
    mapC.style.touchAction='none';
    mapC.onpointerdown=function(e){down=true;mapC.setPointerCapture(e.pointerId);lay(e)};
    mapC.onpointermove=function(e){if(down)lay(e)};
    mapC.onpointerup=mapC.onpointercancel=function(){down=false};
    btn(m.bar,'Erase',function(){tile=0;draw()});
    btn(m.bar,'Map PNG',function(){download(mapC,'map.png')});
    btn(m.bar,'Tileset PNG',function(){download(pickC,'tileset.png')});
    btn(m.bar,'Map JSON',function(){
      var data=[];for(var y=0;y<map.h;y++)for(var x=0;x<map.w;x++)data.push(map.cells[x+','+y]||0);
      var a=el('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({tileSize:map.t,width:map.w,height:map.h,data:data})],{type:'application/json'}));a.download='map.json';a.click();
    });
    draw();
  });

  GUIDE[0][1].push(['Curve, contour, spray, jumble','Curve: drag a line, then drag to bend it. Contour: draw an outline, it fills. Jumble shuffles pixels.'],
    ['Radial, cycling, beads, tilemap','Draw menu: radial symmetry. Frame menu: color cycling. Export menu: bead pattern and tilemap.']);
  ui();
})();
var fitNoGrid=fit;fit=function(){fitNoGrid.apply(this,arguments);if(grid)render()};
