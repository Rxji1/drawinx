// Oval marquee. It works as the Select tool with an elliptical mask.
(function(){
  var oval=false,making=false;
  var tools=$('tools'),rect=Array.prototype.filter.call(tools.children,function(b){return b.dataset.name==='Select'})[0];
  var b=document.createElement('button');b.type='button';b.dataset.name='Oval';
  ICONS.Oval='..####../.#....#./#......./.......#/#......./.......#/.#....#./..####..';
  KEYS.Oval='Shift+M';
  tools.insertBefore(b,rect.nextSibling);
  b.onclick=function(){oval=true;tool='Select';ui()};
  rect.addEventListener('click',function(){oval=false;ui()});
  var draw_=ui;
  ui=function(){draw_();if(oval&&tool==='Select'){rect.className='';b.className='on'}};
  window.addEventListener('keydown',function(e){
    if(e.key.toLowerCase()!=='m'||e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    if(e.shiftKey){e.preventDefault();e.stopImmediatePropagation();b.click()}
    else{oval=false;setTimeout(ui,0)}
  },true);
  view.addEventListener('pointerdown',function(e){making=oval&&tool==='Select'&&e.button===0&&!drag0&&!!sel});
  view.addEventListener('pointermove',function(){
    if(!making||!start||!sel)return;
    var w=sel.w,h=sel.h,m=new Uint8Array(w*h);
    for(var y=0;y<h;y++)for(var x=0;x<w;x++){
      var u=(x+.5)*2/w-1,v=(y+.5)*2/h-1;
      if(u*u+v*v<=1)m[y*w+x]=1;
    }
    sel.mask=m;render();
  });
  view.addEventListener('pointerup',function(){making=false});
  icon(b,'Oval');
  GUIDE[0][1].push(['Oval marquee','Shift+M selects an oval. M returns to the rectangle. Shift or Alt still add or subtract.']);
})();
