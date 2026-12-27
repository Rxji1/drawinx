// Canvas-first desktop layout, built to the "Canvas first, slim timeline" mockup.
// It has its own panels and passes each press on to the original controls.
(function(){
  var B=document.body;
  function el(tag,cls,parent){var e=document.createElement(tag);if(cls)e.className=cls;(parent||B).appendChild(e);return e}
  function btn(parent,html,label,fn,cls){var b=el('button',cls,parent);b.type='button';b.innerHTML=html;b.title=label;b.setAttribute('aria-label',label);b.onclick=fn;return b}
  function icon(d){return '<svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="'+d+'"/></svg>'}
  var list=null;
  var PEN='M3 13v-3l7-7 3 3-7 7zM8 5l3 3';
  var ICON={Pencil:PEN,Eraser:'M6 13l-3-3 6-7 4 4-5 6zM6 13h7',Fill:'M8 2l6 6-6 6-6-6z',Line:'M3 13L13 3',Rect:'M2 4h12v8H2z',
    Ellipse:'M8 3a5 5 0 1 0 .1 0z',Picker:PEN,Dither:'M7 2h2M7 14h2M2 8h2M12 8h2',Move:'M8 2v12M2 8h12',Text:'M3 3h10M8 3v11'};
  function orig(name){return $('tools').querySelector('[data-name="'+name+'"]')}

  var tl=el('div','f panel'),tr=el('div','f panel'),tools=el('div','f panel'),opts=el('div','f panel'),col=el('div','f panel'),bot=el('div','f panel'),pop=el('div','f panel');
  tl.id='fMenu';tr.id='fRight';tools.id='fTools';opts.id='fOpts';col.id='fCol';bot.id='fStrip';pop.id='fPop';
  function close(){list=null;pop.textContent='';var x=$('fSub');if(x)x.textContent='';B.classList.remove('menu','morec','tabsopen')}
  // A small drop-up or drop-down list of choices.
  function drop(anchor,items){
    var same=list===anchor;close();if(same)return;list=anchor;
    items.forEach(function(it){btn(pop,'',it[0],function(){close();it[1]()},it[2]?'on':'').textContent=it[0]});
    var r=anchor.getBoundingClientRect();pop.style.left=r.left+'px';
    pop.style.top=r.top>innerHeight/2?'auto':r.bottom+8+'px';pop.style.bottom=r.top>innerHeight/2?innerHeight-r.top+8+'px':'auto';
  }

  var burger=btn(tl,icon('M2 4h12M2 8h12M2 12h12'),'Menu',function(){var v=!B.classList.contains('menu');close();B.classList.toggle('menu',v)});
  var title=btn(tl,'','Sprites',function(){var v=!B.classList.contains('tabsopen');close();B.classList.toggle('tabsopen',v)});
  btn(tl,'+','New sprite',function(){close();var b=$('tabs').querySelectorAll(':scope>button');if(b.length)b[b.length-1].click()});
  btn(tr,icon('M14 8H3M7 4L3 8l4 4'),'Undo',function(){orig('Undo').click()});
  btn(tr,icon('M2 8h11M9 4l4 4-4 4'),'Redo',function(){orig('Redo').click()});
  var zoomB=btn(tr,'','Reset zoom',function(){setZoom(1)});
  btn(tr,'Share','Share',function(){var s=$('share');if(s)s.click()},'on');
  var toolB=Object.keys(ICON).map(function(n){var b=btn(tools,icon(ICON[n]),n,function(){orig(n).click();sync()});b.dataset.tool=n;return b});

  function brush(d){var s=$('brush'),n=s.options.length;s.selectedIndex=(s.selectedIndex+d+n)%n;s.dispatchEvent(new Event('change'));sync()}
  var sizeB=btn(opts,'','Brush size. Press for bigger, right-click for smaller.',function(){brush(1)});
  sizeB.oncontextmenu=function(e){e.preventDefault();brush(-1)};
  var ppB=btn(opts,'Pixel perfect','Pixel perfect',function(){$('pp').click()});
  var mirB=btn(opts,'Mirror','Mirror (X)',function(){$('mirror').click()});
  var tapB=btn(opts,'Tap draw','Tap draw (U)',function(){$('tapDraw').click()});

  var swatches=el('div','fSw',col);
  btn(col,'More colors','All colors and palettes',function(){var v=!B.classList.contains('morec');close();B.classList.toggle('morec',v)},'wide');

  var MOCK='000000 45455c a3a7c2 ffffff 1d2b53 2456a6 29adff a8e6ff 008751 00e436 ffa300 ffec27 b8002e ff004d ff77a8 ffccaa'.split(' ').map(function(h){return '#'+h});
  function drawSwatches(){
    var src=$('pal').querySelectorAll('.sw');swatches.textContent='';
    // The mockup's 16 colors when the palette has them all, else the first 16.
    var all=Array.prototype.slice.call(src),pick=MOCK.map(function(h){return all.filter(function(s){return s.title.toLowerCase()===h})[0]}).filter(Boolean);
    (pick.length===16?pick:all.slice(0,16)).forEach(function(s){
      var b=btn(swatches,'',s.title,function(){s.click();drawSwatches()},s.className.indexOf(' on')>0?'on':'');
      b.style.background=s.style.background||s.style.backgroundColor;
    });
  }
  function sync(){
    if(!wide)return;
    colB.style.background=color;
    var tab=$('tabs')&&$('tabs').querySelector('.tab.on button');title.textContent=tab?tab.textContent:'Sprite 1';
    zoomB.textContent=zoom*100+'%';
    toolB.forEach(function(b){b.className=b.dataset.tool===tool?'on':''});
    sizeB.textContent='Size '+$('brush').value;
    ppB.className=$('pp').className;mirB.className=$('mirror').className;tapB.className=$('tapDraw').className;
    drawSwatches();
    bot.textContent='';
    btn(bot,timer?'\u25a0':'\u25b6','Play or stop (Space)',function(){$('play').click()},'on play');
    var fps=$('fps');
    var f=btn(bot,'FPS '+fps.value,'Frames per second',function(){drop(f,Array.prototype.map.call(fps.options,function(o){return [o.value,function(){fps.value=o.value;sync()},o.value===fps.value]}))},'fps');
    var l=btn(bot,'','Layer',function(){drop(l,layers.map(function(x,n){return [x.name,function(){layer=n;ui()},n===layer]}).reverse())},'layer');
    l.textContent=layers[layer].name+' \u25be';
    var nums=el('div','fNums',bot);
    frames.forEach(function(_,i){btn(nums,i+1,'Frame '+(i+1),function(){stop();cur=i;ui()},i===cur?'on':'')});
    btn(bot,'+','Add frame (N)',function(){$('add').click()},'add');
    var open=B.classList.contains('tlopen');
    btn(bot,(open?'\u25bc':'\u25b2')+(innerWidth>700?' Layers':''),'Layers and cel grid',function(){B.classList.toggle('tlopen');sync();fit()},'layers');
  }

  // The menu: a list of the original toolbar's entries, with each group opening beside it.
  var bar=document.querySelector('#top .bar'),menu=el('div','f panel'),sub=el('div','f panel');menu.id='fList';sub.id='fSub';
  var NAMES={png:'Export PNG',sheet:'Export sheet',keys:'Shortcuts',saveFile:'Save',openFile:'Open'},SKIP=/^(nav|mirror|zout|zin|share)$/;
  function name(c){return NAMES[c.id]||c.textContent.trim()||c.title||c.getAttribute('aria-label')||''}
  function item(parent,text,fn,cls){var b=btn(parent,'',text,fn,cls);b.textContent=text;return b}
  // One row for a button, menu or colour box of the original toolbar.
  function row(c){
    if(c.tagName==='SELECT'){
      var label=c.parentNode.tagName==='LABEL'?c.parentNode.firstChild.textContent.trim():name(c),now=c.options[c.selectedIndex];
      item(sub,label+': '+(now?now.text:''),function(){
        sub.textContent='';
        Array.prototype.forEach.call(c.options,function(o){item(sub,o.text,function(){close();c.value=o.value;c.dispatchEvent(new Event('change',{bubbles:true}));sync()},o.selected?'on':'')});
      });
    }else if(!c.hidden&&name(c))item(sub,name(c),function(){close();c.click();sync()},c.className.split(' ').indexOf('on')>=0?'on':'');
    else if(c.type==='color'&&!c.hidden)item(sub,'Pick color',function(){close();c.click()});
  }
  function group(text,fill){
    var b=item(menu,text+' \u25b8',function(){
      Array.prototype.forEach.call(menu.children,function(o){o.className=''});b.className='on';
      sub.textContent='';fill();sub.style.top=Math.max(8,Math.min(b.getBoundingClientRect().top-7,innerHeight-sub.offsetHeight-8))+'px';
    });
  }
  function fillMenu(){
    menu.textContent='';sub.textContent='';
    Array.prototype.forEach.call(bar.children,function(c){
      if(c.tagName==='DETAILS')group(c.dataset.name||c.firstChild.textContent,function(){Array.prototype.forEach.call(c.lastChild.querySelectorAll('button,select,input[type=color]'),row)});
      else if(c.tagName==='BUTTON'&&!SKIP.test(c.id)&&!c.hidden&&name(c)&&name(c)!=='Share'&&!/color panel/.test(name(c)))item(menu,name(c),function(){close();c.click();sync()});
    });
    group('More tools',function(){
      Array.prototype.forEach.call($('tools').children,function(t){
        var n=t.dataset.name;if(n&&!ICON[n]&&!/^(Undo|Redo)$/.test(n))item(sub,n,function(){close();t.click();sync()},n===tool?'on':'');
      });
    });
  }
  burger.onclick=function(){var v=!B.classList.contains('menu');close();if(v){fillMenu();B.classList.add('menu')}};
  // Narrow screens only: the color panel opens from this swatch.
  var colB=btn(opts,'','Show or hide colors',function(){B.classList.toggle('colopen')},'narrow');
  // The color square and hue strip are shared with the phone layout, so move them with the layout.
  var svBox=$('sv').parentNode,hueBox=$('hue').parentNode,home=$('picker'),wide=null;
  function layout(){
    var v=!B.classList.contains('mob');if(v===wide)return;wide=v;
    close();B.classList.toggle('float',v);B.classList.remove('colopen','tlopen','clean');
    if(v){col.insertBefore(hueBox,col.firstChild);col.insertBefore(svBox,hueBox)}
    else{home.appendChild(svBox);home.appendChild(hueBox)}
    setTimeout(function(){window.dispatchEvent(new Event('resize'));ui()},0);
  }
  var ui0=ui;ui=function(){ui0();sync()};
  new MutationObserver(function(){zoomB.textContent=zoom*100+'%'}).observe($('zlevel'),{childList:true});
  window.addEventListener('pointerdown',function(e){if(!e.target.closest('#fPop,#fMenu,#fList,#fSub,#tabs,#pal,#picker,#fCol,dialog'))close()},true);
  document.addEventListener('click',function(){setTimeout(sync,0)});
  window.addEventListener('keyup',sync);
  window.addEventListener('keydown',function(e){
    if(e.key==='\\'&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName))B.classList.toggle('clean');
  });
  new MutationObserver(layout).observe(B,{attributes:true,attributeFilter:['class']});
  window.addEventListener('resize',sync);
  layout();window.dispatchEvent(new Event('resize'));ui();
})();
