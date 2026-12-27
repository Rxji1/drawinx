// After an outline rectangle or ellipse, offer to fill it with the current color.
(function(){
  var rec=null,solid=false,b=document.createElement('button');
  b.id='fillShape';b.textContent='Fill shape';b.hidden=true;document.body.appendChild(b);
  function hide(){rec=null;b.hidden=true}
  function stale(){return rec&&(tool!==rec.tool||cur!==rec.cur||layer!==rec.layer||undo[undo.length-1]!==rec.mark)}
  view.addEventListener('pointerdown',function(e){
    hide();solid=e.shiftKey;
    if(start&&(tool==='Rect'||tool==='Ellipse'))rec={a:start,tool:tool,cur:cur,layer:layer,oc:color,mark:undo[undo.length-1]};
  });
  view.addEventListener('pointermove',function(e){if(start)solid=e.shiftKey});
  view.addEventListener('pointerup',function(){
    if(!rec||!b.hidden)return;
    rec.b=last;
    if(solid||Math.abs(last.x-rec.a.x)<2||Math.abs(last.y-rec.a.y)<2)return hide();
    var r=$('wrap').getBoundingClientRect();
    b.style.left=(r.left+r.width/2)+'px';b.style.top=(r.bottom-44)+'px';b.hidden=false;
  });
  view.addEventListener('pointercancel',hide);
  function apply(){
    if(!rec||stale())return hide();
    var r=rec,c=color,round=r.tool==='Ellipse';hide();save();
    shape(r.a,r.b,round,true);
    color=r.oc;shape(r.a,r.b,round,false);color=c;
    ui();
  }
  b.onclick=apply;
  document.addEventListener('keydown',function(e){
    if(e.key!=='Enter'||b.hidden||document.querySelector('dialog[open]')||/^(SELECT|INPUT)$/.test(e.target.tagName))return;
    e.preventDefault();e.stopPropagation();apply();
  },true);
  var ui0=ui;
  ui=function(){ui0();if(stale())hide()};
})();
