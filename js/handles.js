// Drag handles around a selection: stretch, or skew (Ctrl/Cmd on a side handle, or Skew mode).
(function(){
  var job=null,skewMode=false,OUT=6;
  var HANDLES=[[0,0],[.5,0],[1,0],[0,.5],[1,.5],[0,1],[.5,1],[1,1]];
  function shown(){return tool==='Select'&&sel&&!timer&&(sel.w>1||sel.h>1)}
  // Handle centers in canvas pixels, just outside the box so dragging inside still moves it.
  function points(){
    function at(start_,size,t,max){return Math.max(5,Math.min(max-5,(start_+size*t)*S+(t-.5)*2*OUT))}
    return HANDLES.map(function(h){return {h:h,x:at(sel.x,sel.w,h[0],view.width),y:at(sel.y,sel.h,h[1],view.height)}});
  }
  // The round knob that rotates sits above the box, or below it when there is no room above.
  function knob(){
    var x=(sel.x+sel.w/2)*S,top=sel.y*S,bottom=(sel.y+sel.h)*S,y=top-28,edge=top;
    if(y<8){y=bottom+28;edge=bottom}
    if(y>view.height-8){y=top+28;edge=top}
    return {x:Math.max(8,Math.min(view.width-8,x)),y:y,edge:edge};
  }
  function drawKnob(){
    var k=knob();
    g.fillStyle='#000';g.fillRect(k.x-2,Math.min(k.y,k.edge),4,Math.abs(k.edge-k.y));
    g.beginPath();g.arc(k.x,k.y,8,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.arc(k.x,k.y,5,0,7);g.fill();
  }
  var draw=render;
  render=function(){
    draw();
    if(!shown())return;
    points().forEach(function(p){g.fillStyle='#000';g.fillRect(p.x-5,p.y-5,10,10);g.fillStyle='#fff';g.fillRect(p.x-3,p.y-3,6,6)});
    drawKnob();
  };
  function local(e){
    var r=view.getBoundingClientRect(),k=view.width/(r.width-4);
    return {x:(e.clientX-r.left-2)*k,y:(e.clientY-r.top-2)*k,k:k};
  }
  // Always resamples the original pixels, so dragging back and forth loses nothing.
  function apply(e){
    var p=local(e),dx=Math.round((p.x-job.from.x)/S),dy=Math.round((p.y-job.from.y)/S),h=job.h,w0=job.w,h0=job.hh;
    var x=job.x,y=job.y,W=w0,H=h0,src;
    if(job.skew){
      if(h[0]===.5){
        W=w0+Math.abs(dx);x+=Math.min(0,dx);
        src=function(i,j){var t=(j+.5)/h0;return [Math.floor(i+.5+Math.min(0,dx)-dx*(h[1]?t:1-t)),j]};
      }else{
        H=h0+Math.abs(dy);y+=Math.min(0,dy);
        src=function(i,j){var t=(i+.5)/w0;return [i,Math.floor(j+.5+Math.min(0,dy)-dy*(h[0]?t:1-t))]};
      }
    }else{
      if(h[0]!==.5)W=Math.max(1,w0+(h[0]?dx:-dx));
      if(h[1]!==.5)H=Math.max(1,h0+(h[1]?dy:-dy));
      if(e.shiftKey&&h[0]!==.5&&h[1]!==.5){var k=Math.max(W/w0,H/h0);W=Math.max(1,Math.round(w0*k));H=Math.max(1,Math.round(h0*k))}
      W=Math.min(W,CW*2);H=Math.min(H,CH*2);
      if(h[0]===0)x+=w0-W;if(h[1]===0)y+=h0-H;
      src=function(i,j){return [Math.floor((i+.5)*w0/W),Math.floor((j+.5)*h0/H)]};
    }
    var q=document.createElement('canvas');q.width=W;q.height=H;
    var out=q.getContext('2d').createImageData(W,H),mask=new Uint8Array(W*H);
    for(var j=0;j<H;j++)for(var i=0;i<W;i++){
      var s=src(i,j);
      if(s[0]<0||s[1]<0||s[0]>=w0||s[1]>=h0)continue;
      var a=(j*W+i)*4,b=(s[1]*w0+s[0])*4;
      for(var c=0;c<4;c++)out.data[a+c]=job.data[b+c];
      mask[j*W+i]=job.mask?job.mask[s[1]*w0+s[0]]:1;
    }
    q.getContext('2d').putImageData(out,0,0);
    job.f.pix=q;sel.w=W;sel.h=H;sel.mask=job.mask||job.skew?mask:null;
    place(job.f,x,y);render();
  }
  // Turns the selection around its center. Every angle is sampled from the unrotated pixels,
  // also on a second drag, so turning it repeatedly loses nothing. No new colors are made.
  function turn(e){
    var p=local(e),o=job.turn,d=(Math.atan2(p.y-o.cy*S,p.x-o.cx*S)-job.start)*180/Math.PI;
    var deg=job.deg0+d;
    deg=e.shiftKey?Math.round(deg/15)*15:Math.round(deg);
    deg=((deg%360)+360)%360;
    var r=deg*Math.PI/180,c=Math.cos(r),s=Math.sin(r),w=o.w,h=o.h;
    var W=Math.max(1,Math.ceil(Math.abs(w*c)+Math.abs(h*s)-1e-6)),H=Math.max(1,Math.ceil(Math.abs(w*s)+Math.abs(h*c)-1e-6));
    var q=document.createElement('canvas');q.width=W;q.height=H;
    var out=q.getContext('2d').createImageData(W,H),mask=new Uint8Array(W*H);
    for(var y=0;y<H;y++)for(var x=0;x<W;x++){
      var u=x+.5-W/2,v=y+.5-H/2,X=Math.floor(u*c+v*s+w/2),Y=Math.floor(v*c-u*s+h/2);
      if(X<0||Y<0||X>=w||Y>=h)continue;
      var a=(y*W+x)*4,b=(Y*w+X)*4;
      for(var n=0;n<4;n++)out.data[a+n]=o.data[b+n];
      mask[y*W+x]=o.data[b+3]?1:0;
    }
    q.getContext('2d').putImageData(out,0,0);
    o.deg=deg;o.pix=q;job.f.pix=q;sel.w=W;sel.h=H;sel.mask=mask;
    o.x=Math.round(o.cx-W/2);o.y=Math.round(o.cy-H/2);
    place(job.f,o.x,o.y);render();
    $('status').textContent='Rotated '+deg+' degrees';
  }
  var top_=$('wrap').parentNode;
  top_.addEventListener('pointerdown',function(e){
    if(e.button!==0||!shown()||(e.target!==view&&e.target!==$('wrap')))return;
    var p=local(e),k=knob();
    if(Math.abs(k.x-p.x)<=11*p.k&&Math.abs(k.y-p.y)<=11*p.k){
      e.stopImmediatePropagation();e.preventDefault();
      var fl=lift();
      // Carry on from the earlier turn if the pixels have not been changed since.
      var o=fl.turn&&fl.turn.pix===fl.pix?fl.turn:null;
      if(!o)o=fl.turn={w:sel.w,h:sel.h,cx:sel.x+sel.w/2,cy:sel.y+sel.h/2,deg:0,pix:fl.pix,
        x:sel.x,y:sel.y,
        data:fl.pix.getContext('2d').getImageData(0,0,sel.w,sel.h).data};
      else{o.cx+=sel.x-o.x;o.cy+=sel.y-o.y}  // follow a move, without rounding drift
      save();
      job={f:fl,turn:o,deg0:o.deg,start:Math.atan2(p.y-o.cy*S,p.x-o.cx*S)};
      view.setPointerCapture(e.pointerId);return;
    }
    var hit=points().filter(function(q){return Math.abs(q.x-p.x)<=8*p.k&&Math.abs(q.y-p.y)<=8*p.k})[0];
    if(!hit)return;
    e.stopImmediatePropagation();e.preventDefault();
    var f=lift();save();
    job={f:f,h:hit.h,from:p,x:sel.x,y:sel.y,w:sel.w,hh:sel.h,mask:sel.mask,
      data:f.pix.getContext('2d').getImageData(0,0,sel.w,sel.h).data,
      skew:(e.ctrlKey||e.metaKey||skewMode)&&(hit.h[0]===.5||hit.h[1]===.5)};
    view.setPointerCapture(e.pointerId);apply(e);
  },true);
  top_.addEventListener('pointermove',function(e){if(job){e.stopImmediatePropagation();(job.turn?turn:apply)(e)}},true);
  function end(e){if(job){e.stopImmediatePropagation();job=null;ui()}}
  top_.addEventListener('pointerup',end,true);top_.addEventListener('pointercancel',end,true);

  var b=document.createElement('button');b.textContent='Skew mode';
  b.onclick=function(){skewMode=!skewMode;this.className=skewMode?'on':'';tool='Select';ui()};
  $('flipH').parentNode.appendChild(b);
  GUIDE[0][1].push(['Stretch and skew','Select an area, then drag a handle. Drag the round knob to rotate; Shift snaps to 15 degrees. Shift on a corner keeps proportions. Ctrl or Cmd on a side handle skews; on touch, use Edit > Skew mode.']);
})();
