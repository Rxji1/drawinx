(function(){
  var bar=document.querySelector('#top .bar'),menus=[];
  [['Sprite',['newP','size','imp','impS','gif','scale','fps']],
   ['View',['themeSel','themeEdit','bgSel','gridB']],
   ['Edit',['flipH','flipV','rot','brush']],
   ['Effects',['fxGrad','fxOut','fxRand','fxBlur','fxAdj']],
   ['Layer',['lprops','ren','dup','up','down','merge']],
   ['Frame',['hold','tagAdd','tagDel','playTag','fl','fr']],
   ['Color',['addC','delC','rep','palIn','palOut','swEdit','palSort','palLock']],
   ['Draw',['symV','symD','pp','ink','tiled','refB','stampB']],
   ['Export',['scaleS','cropS','trimS','sliceAdd','sliceClear','json']]].forEach(function(m){
    var d=document.createElement('details'),s=document.createElement('summary'),box=document.createElement('div');
    s.textContent=m[0];d.appendChild(s);d.appendChild(box);
    m[1].forEach(function(id){var el=$(id);box.appendChild(el.parentNode.tagName==='LABEL'?el.parentNode:el)});
    bar.insertBefore(d,$('status'));menus.push(d);
    s.onclick=function(){menus.forEach(function(o){if(o!==d)o.open=false});};
    d.addEventListener('toggle',function(){if(d.open)box.style.left=Math.max(0,Math.min(s.getBoundingClientRect().left,innerWidth-box.offsetWidth-4))+'px'});
    box.addEventListener('click',function(e){if(e.target.tagName==='BUTTON')d.open=false});
  });
  ['impF','sheetF'].forEach(function(id){document.body.appendChild($(id))});
  $('opt').remove();
  document.addEventListener('pointerdown',function(e){menus.forEach(function(d){if(!d.contains(e.target))d.open=false})});
  fit();
})();
