function paint(x,f,size){var ga=x.globalAlpha,gc=x.globalCompositeOperation;layers.forEach(function(l,n){if(l.show){x.globalAlpha=ga*(l.op==null?100:l.op)/100;x.globalCompositeOperation=l.blend||'source-over';var src=frames[f][n],b=n;if(l.clip){while(b&&layers[b].clip)b--;if(!layers[b].show)return;src=clipped(src,frames[f][b])}x.drawImage(src,0,0,CW*size,CH*size)}});x.globalAlpha=ga;x.globalCompositeOperation=gc}
var clipPad=document.createElement('canvas');
function clipped(top,base){var c=clipPad;c.width=CW;c.height=CH;var x=c.getContext('2d');x.drawImage(top,0,0);x.globalCompositeOperation='destination-in';x.drawImage(base,0,0);return c}
function cel(){return frames[cur][layer].getContext('2d')}
function render(){
  var i=timer?shown:cur;
  g.imageSmoothingEnabled=false;
  bgPaint(g,S);
  if(onion&&!timer&&cur>0){g.globalAlpha=.3;paint(g,cur-1,S);g.globalAlpha=1}
  paint(g,i,S);
  // Pixel grid: part of the redraw, and at least one screen pixel thick so scaling cannot drop lines.
  if(grid&&view.clientWidth/CW*(window.gridCell||1)>=4){
    var t=Math.max(1,Math.ceil(view.width/(view.clientWidth*Math.min(1,window.devicePixelRatio||1))));
    g.fillStyle=bgGrid();
    for(var a_=window.gridCell||1;a_<CW;a_+=window.gridCell||1)g.fillRect(Math.round(a_*view.width/CW),0,t,view.height);
    for(var b_=window.gridCell||1;b_<CH;b_+=window.gridCell||1)g.fillRect(0,Math.round(b_*view.height/CH),view.width,t);
  }
  var pv=$('preview'),px=pv.getContext('2d'),pk=Math.max(1,Math.floor(128/Math.max(CW,CH)));if(pv.width!==CW*pk||pv.height!==CH*pk){pv.width=CW*pk;pv.height=CH*pk}px.imageSmoothingEnabled=false;px.clearRect(0,0,pv.width,pv.height);paint(px,i,pk);if(window.placePreview)placePreview();
  
  if(sel&&!timer){
    if(sel.mask){
      var m=sel.mask,w=sel.w,h=sel.h;
      function on(x,y){return x>=0&&y>=0&&x<w&&y<h&&m[y*w+x]}
      g.fillStyle='rgba(255,255,255,.28)';
      for(var q=0;q<m.length;q++)if(m[q])g.fillRect((sel.x+q%w)*S,(sel.y+Math.floor(q/w))*S,S,S);
      [['#fff',4],['#000',2]].forEach(function(st){
        g.fillStyle=st[0];var t=st[1];
        for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(on(x,y)){
          var X=(sel.x+x)*S,Y=(sel.y+y)*S;
          if(!on(x,y-1))g.fillRect(X,Y,S,t/2);if(!on(x,y+1))g.fillRect(X,Y+S-t/2,S,t/2);
          if(!on(x-1,y))g.fillRect(X,Y,t/2,S);if(!on(x+1,y))g.fillRect(X+S-t/2,Y,t/2,S);
        }});
    }else{
    var a=[sel.x*S+1,sel.y*S+1,sel.w*S-2,sel.h*S-2];
    g.lineWidth=2;g.strokeStyle='#fff';g.strokeRect(a[0],a[1],a[2],a[3]);
    g.setLineDash([8,8]);g.strokeStyle='#000';g.strokeRect(a[0],a[1],a[2],a[3]);g.setLineDash([]);}
  }
}
function ui(){
  Array.prototype.forEach.call($('tools').children,function(b){b.className=b.dataset.name===tool?'on':''});
  paintIcons();
  var box=$('grid'),sx=box.scrollLeft,sy=box.scrollTop,t=document.createElement('table'),head=t.insertRow();
  box.textContent='';box.appendChild(t);
  var title=head.insertCell();title.className='name';title.textContent='Layers';
  frames.forEach(function(_,i){
    var b=button(head.insertCell(),i+1,function(){cur=i;ui()});
    b.title='Frame '+(i+1);b.className=i===cur?'on':'';
  });
  for(var n=layers.length-1;n>=0;n--)(function(n){
    var row=t.insertRow(),th=row.insertCell();th.className='name';
    var eye=button(th,'',function(){layers[n].show=!layers[n].show;ui()});
    var nm=button(th,layers[n].name,function(){layer=n;ui()});nm.className=n===layer?'on':'';
    draw(eye,layers[n].show?'......../..####../.#....#./#..##..#/#..##..#/.#....#./..####../........':'......../......../......../#......#/.#....#./..####../.#.##.#./........',(layers[n].show?'Hide ':'Show ')+layers[n].name);
    frames.forEach(function(fr,i){
      var b=button(row.insertCell(),'',function(){cur=i;layer=n;ui()});
      b.title=layers[n].name+', frame '+(i+1);b.setAttribute('aria-label',b.title);
      b.className=i===cur&&n===layer?'cel on':'cel';
      b.parentNode.className=i===cur||n===layer?'hl':'';
    });
  })(n);
  $('hold').value=holdOf(frames[cur]);
  $('onion').className=onion?'on':'';
  paintBar();
  box.scrollLeft=sx;box.scrollTop=sy;
  render();fit();autosave();
}
function thumb(b,draw,label){var c=blank();draw(c.getContext('2d'));b.appendChild(c);b.title=label;b.setAttribute('aria-label',label)}
function fit(){
  var w=$('wrap'),nav=$('frames');
  // Only the bottom bar sits under the canvas; the color picker is beside it.
  var low=(nav.hidden?0:+nav.dataset.base||nav.offsetHeight)+18,bar=$('fxbar');
  if(bar&&!document.body.classList.contains('mob')){bar.style.bottom=(nav.hidden?0:nav.offsetHeight)+18+'px';var cs=getComputedStyle(w);/* panels.js marks its own offsets important; keep those. */if(!bar.style.getPropertyPriority('left'))bar.style.left=cs.left;if(!bar.style.getPropertyPriority('right'))bar.style.right=cs.right;low+=44}
  w.style.bottom=low+'px';
  var unit=Math.floor(Math.min((w.clientWidth-28)/CW,(w.clientHeight-(document.body.classList.contains('float')?260:0)-28)/CH));
  view.style.width=Math.max(1,unit)*zoom*CW+4+'px';
}
function setZoom(z,cx,cy){
  z=Math.round(Math.max(1,Math.min(8,z))*100)/100;if(z===zoom)return;
  var w=$('wrap'),r=w.getBoundingClientRect(),x=cx===undefined?r.width/2:cx-r.left,y=cy===undefined?r.height/2:cy-r.top,k=z/zoom;
  var l=(w.scrollLeft+x)*k-x,t=(w.scrollTop+y)*k-y;
  zoom=z;$('zlevel').textContent=z+'x';fit();w.scrollLeft=l;w.scrollTop=t;
}
