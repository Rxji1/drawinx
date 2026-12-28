// Canvas-first desktop layout, built to the "Canvas first, slim timeline" mockup.
// It has its own panels and passes each press on to the original controls.
(function(){
  var B=document.body;
  function el(tag,cls,parent){var e=document.createElement(tag);if(cls)e.className=cls;(parent||B).appendChild(e);return e}
  function btn(parent,html,label,fn,cls){var b=el('button',cls,parent);b.type='button';b.innerHTML=html;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b}
  function icon(d){return '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="'+d+'"/></svg>'}
  var on=!B.classList.contains('mob'),list=null; // off while the phone layout shows
  var PEN='M3 13v-3l7-7 3 3-7 7zM8 5l3 3';
  var ICON={Pencil:PEN,Eraser:'M6 13l-4-4 7-7 5 5-6 6zM5 6l5 5M6 13h9',Fill:'M7 2l6 6-5 5-6-6zM2 7h11M14 10c1 2 1 3 0 3s-1-1 0-3',Line:'M3 13L13 3',Rect:'M2 4h12v8H2z',
    Ellipse:'M8 3a5 5 0 1 0 .1 0z',Picker:'M11 2l3 3-2 2-3-3zM8 3l5 5M9 6l-6 6v1h1l6-6',Dither:'M3 3h2M9 3h2M6 6h2M12 6h2M3 9h2M9 9h2M6 12h2M12 12h2',
    Move:'M8 1v14M1 8h14M6 3l2-2 2 2M6 13l2 2 2-2M3 6L1 8l2 2M13 6l2 2-2 2',Text:'M3 4V2h10v2M8 2v12M6 14h4',
    Pan:'M5 9V4M8 8V2M11 8V4M14 10V7M14 9l-2 5H6L2 9l1-1 2 2'};
  function orig(name){return $('tools').querySelector('[data-name="'+name+'"]')}

  var tl=el('div','f panel'),tr=el('div','f panel'),tools=el('div','f panel'),opts=el('div','f panel'),col=el('div','f panel'),bot=el('div','f panel'),pop=el('div','f panel');
  tl.id='fMenu';tr.id='fRight';tools.id='fTools';opts.id='fOpts';col.id='fCol';bot.id='fStrip';pop.id='fPop';
  function close(){list=null;pop.textContent='';B.classList.remove('menu','morec')}
  // A small drop-up or drop-down list of choices.
  function drop(anchor,items){
    var same=list===anchor;close();if(same)return;list=anchor;
    items.forEach(function(it){btn(pop,'',it[0],function(){close();it[1]()},it[2]?'on':'').textContent=it[0]});
    var r=anchor.getBoundingClientRect();pop.style.left=r.left+'px';
    pop.style.top=r.top>innerHeight/2?'auto':r.bottom+8+'px';pop.style.bottom=r.top>innerHeight/2?innerHeight-r.top+8+'px':'auto';
  }

  var burger=btn(tl,icon('M2 4h12M2 8h12M2 12h12'),'Menu',function(){var v=!B.classList.contains('menu');close();B.classList.toggle('menu',v)});
  var strip=el('div','fTabs',tl);
  // The hidden tab bar still does the work; this shows its sprites side by side.
  function drawTabs(){
    strip.textContent='';
    Array.prototype.forEach.call($('tabs').querySelectorAll('.tab'),function(t){
      var real=t.querySelectorAll('button'),name=real[0].textContent,active=t.classList.contains('on');
      var b=btn(strip,'',name,function(){close();real[0].click()},active?'name on':'name');b.textContent=name;
      if(active){
        btn(strip,'\u270e','Rename '+name,function(){close();real[1].click()});
        btn(strip,'\u00d7','Close '+name,function(){close();real[real.length-1].click()});
      }
    });
    var on=strip.querySelector('.on');
    if(on)strip.scrollLeft=Math.max(0,on.offsetLeft+on.offsetWidth+80-strip.clientWidth);
  }
  btn(tl,'+','New sprite',function(){close();var b=$('tabs').querySelectorAll(':scope>button');if(b.length)b[b.length-1].click()});
  btn(tr,icon('M14 8H3M7 4L3 8l4 4'),'Undo',function(){orig('Undo').click()});
  btn(tr,icon('M2 8h11M9 4l4 4-4 4'),'Redo',function(){orig('Redo').click()});
  btn(tr,'\u2212','Zoom out',function(){setZoom(zoom/2)}).id='fOut';
  var zoomB=btn(tr,'','Reset zoom',function(){setZoom(1)});zoomB.id='fZoom';
  btn(tr,'+','Zoom in',function(){setZoom(zoom*2)}).id='fIn';
  btn(tr,'Share','Share',function(){var s=$('share');if(s)s.click()},'on').id='fShare';
  var toolB=Object.keys(ICON).map(function(n){var b=btn(tools,icon(ICON[n]),n,function(){orig(n).click();sync()});b.dataset.tool=n;return b});

  function brush(d){var s=$('brush'),n=s.options.length;s.selectedIndex=(s.selectedIndex+d+n)%n;s.dispatchEvent(new Event('change'));sync()}
  // The brush options fold away behind an arrow next to the tools.
  var shut=false;try{shut=localStorage.getItem('pixel-opts-shut')==='1'}catch(e){}
  var fold=btn(opts,'','',function(){shut=!shut;try{localStorage.setItem('pixel-opts-shut',shut?'1':'0')}catch(e){}folded()});fold.id='fFold';
  function folded(){
    opts.classList.toggle('shut',shut);fold.textContent=shut?'\u25b6':'\u25c0';
    fold.title=(shut?'Show':'Hide')+' brush options';fold.setAttribute('aria-label',fold.title);
  }
  folded();
  var sizeB=btn(opts,'','Brush size. Press for bigger, right-click for smaller.',function(){brush(1)});
  sizeB.oncontextmenu=function(e){e.preventDefault();brush(-1)};
  var ppB=btn(opts,'Pixel perfect','Pixel perfect',function(){$('pp').click()});
  var mirB=btn(opts,'Mirror','Mirror (X)',function(){$('mirror').click()});
  var tapB=btn(opts,'Tap draw','Tap draw (U)',function(){$('tapDraw').click()});

  sizeB.id='fSize';ppB.id='fPP';mirB.id='fMir';tapB.id='fTap';

  var sv=$('sv').parentNode,hue=$('hue').parentNode,home=$('picker'),swatches=el('div','fSw',col);
  btn(col,'More colors','All colors and palettes',function(){var v=!B.classList.contains('morec');close();B.classList.toggle('morec',v)},'wide');

  // Every color of the current palette, in a list that scrolls.
  function drawSwatches(){
    var at=swatches.scrollTop;swatches.textContent='';
    Array.prototype.forEach.call($('pal').querySelectorAll('.sw'),function(s){
      var b=btn(swatches,'',s.title,function(){s.click();drawSwatches()},s.className.indexOf(' on')>0?'on':'');
      b.style.background=s.style.background||s.style.backgroundColor;
    });
    swatches.scrollTop=at;
  }
  // The other tools can be put on the toolbar with the + button. The choice is remembered.
  var MORE={Select:'M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3',Oval:'M6 3h4M13 6v4M10 13H6M3 10V6',
    Wand:'M3 13l7-7M11 2v3M9 3.5h4M13 9v3M4 3h3',Lasso:'M8 3c8 0 8 8 0 8S0 3 8 3M5 11c-2 2 1 2 0 4',Shade:'M3 3h10v10H3zM3 13L13 3M8 13l5-5'};
  var pins=[];try{pins=JSON.parse(localStorage.getItem('pixel-float-tools'))||[]}catch(e){}
  if(!Array.isArray(pins))pins=[];
  // Read from the real tool list each time, so tools added by later scripts can be pinned too.
  function extra(){return Array.prototype.map.call($('tools').children,function(b){return b.dataset.name}).filter(function(n){return n&&!ICON[n]&&!/^(Undo|Redo)$/.test(n)})}
  function pixels(n){
    if(MORE[n])return icon(MORE[n]);
    var d='';(ICONS[n]||'').split('/').forEach(function(row,y){row.split('').forEach(function(c,x){if(c==='#')d+='M'+x*2+' '+y*2+'h2v2h-2z'})});
    return '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="'+d+'"/></svg>';
  }
  function addExtra(){
    extra().forEach(function(n){
      if(toolB.some(function(b){return b.dataset.tool===n}))return;
      var b=btn(tools,pixels(n),n,function(){orig(n).click();sync()});b.dataset.tool=n;b.dataset.extra='1';toolB.push(b);
      if($('fAdd'))tools.insertBefore(b,$('fAdd'));
    });
    showPins();
  }
  var add=btn(tools,'+','Add or remove tools',function(){addList()});add.id='fAdd';
  function showPins(){toolB.forEach(function(b){var n=b.dataset.tool;if(b.dataset.extra)b.style.display=pins.indexOf(n)<0?'none':''})}
  function addList(){
    addExtra();drop(add,extra().map(function(n){
      var has=pins.indexOf(n)>=0;
      return [(has?'\u2713 ':'+ ')+n,function(){
        if(has)pins.splice(pins.indexOf(n),1);else pins.push(n);
        try{localStorage.setItem('pixel-float-tools',JSON.stringify(pins))}catch(e){}
        showPins();window.dispatchEvent(new Event('resize'));addList();
      },has?'on':''];
    }));
    if(list===add)pop.style.left=tools.getBoundingClientRect().right+7+'px';
  }
  addExtra();

  function sync(){
    addExtra();
    if(!on)return;
    zoomB.textContent=zoom*100+'%';
    toolB.forEach(function(b){b.className=b.dataset.tool===tool?'on':''});
    sizeB.textContent='Size '+$('brush').value;
    ppB.className=$('pp').className;mirB.className=$('mirror').className;tapB.className=$('tapDraw').className;
    drawSwatches();
    B.classList.toggle('notags',!tags.length);
    bot.textContent='';
    btn(bot,timer?'\u25a0':'\u25b6','Play or stop (Space)',function(){$('play').click()},'on play');
    var fps=$('fps');
    var f=btn(bot,'FPS '+fps.value,'Frames per second',function(){drop(f,['2','4','7','12','24'].map(function(v){return [v,function(){fps.value=v;fps.onchange();sync()},v===fps.value]}))},'fps');
    var l=btn(bot,'','Layer',function(){drop(l,layers.map(function(x,n){return [x.name,function(){layer=n;ui()},n===layer]}).reverse())},'layer');
    l.textContent=layers[layer].name+' \u25be';
    var nums=el('div','fNums',bot);
    frames.forEach(function(_,i){btn(nums,i+1,'Frame '+(i+1),function(){stop();cur=i;ui()},i===cur?'on':'')});
    btn(bot,'+','Add frame (N)',function(){$('add').click()},'add');
    var open=B.classList.contains('tlopen');
    btn(bot,(open?'\u25bc':'\u25b2')+' Layers','Layers and cel grid',function(){B.classList.toggle('tlopen');sync();fit()},'layers');
  }

  var bar=document.querySelector('#top .bar');
  var more=btn(bar,'More tools','Selection, pan and other tools',function(){
    drop(burger,Array.prototype.filter.call($('tools').children,function(b){return b.dataset.name&&!ICON[b.dataset.name]&&!/^(Undo|Redo)$/.test(b.dataset.name)})
      .map(function(b){return [b.dataset.name,function(){b.click();sync()},b.dataset.name===tool]}));
  });more.id='fTool';
  function move(v){ // The color square and hue strip are shared by both layouts.
    if(v){col.insertBefore(hue,col.firstChild);col.insertBefore(sv,hue)}
    else{home.insertBefore(sv,$('hsb'));home.insertBefore(hue,$('hsb'))}
  }
  // The simple menu also holds Sprite, Layer, Frame and the image exports. Classic layout puts them back.
  var exp=bar.querySelector('details[data-name=Export]>div'),moved=[];
  ['Sprite','Layer','Frame'].forEach(function(n){var d=document.querySelector('details[data-name='+n+']');if(d)moved.push([d,bar])});
  ['png','sheet'].forEach(function(id){if($(id)&&exp)moved.push([$(id),exp])});
  moved.forEach(function(m){m.push(m[0].parentNode.insertBefore(document.createComment(''),m[0]))});
  function place(v){moved.forEach(function(m){if(v)m[1].appendChild(m[0]);else m[2].parentNode.insertBefore(m[0],m[2].nextSibling)})}
  // Choosing a command closes the menu.
  bar.addEventListener('click',function(e){var b=e.target.closest('button');if(b&&b!==more&&B.classList.contains('menu'))close()});
  new MutationObserver(drawTabs).observe($('tabs'),{childList:true});drawTabs();
  var ui0=ui;ui=function(){ui0();sync()};
  new MutationObserver(function(){zoomB.textContent=zoom*100+'%'}).observe($('zlevel'),{childList:true});
  window.addEventListener('pointerdown',function(e){if(on&&!e.target.closest('#fPop,#fAdd,#fMenu,#top .bar,#pal,#picker,#fCol,dialog'))close()},true);
  document.addEventListener('click',function(){setTimeout(sync,0)});
  window.addEventListener('keyup',sync);
  window.addEventListener('keydown',function(e){
    if(on&&e.key==='\\'&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))B.classList.toggle('clean');
  });
  // Follow the phone and wide screen switch.
  new MutationObserver(function(){
    var v=!B.classList.contains('mob');if(v===on)return;
    on=v;close();B.classList.toggle('float',v);B.classList.remove('clean','tlopen');move(v);place(v);
    window.dispatchEvent(new Event('resize'));ui();
  }).observe(B,{attributes:true,attributeFilter:['class']});
  B.classList.toggle('float',on);move(on);place(on);window.dispatchEvent(new Event('resize'));ui();
})();
