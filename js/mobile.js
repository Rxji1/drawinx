// Phone layout: full-screen canvas with floating controls and bottom sheets.
// The controls here press the existing buttons, so behavior stays in one place.
(function(){
  var mq=matchMedia('(max-width:700px),(max-width:960px) and (max-height:500px) and (pointer:coarse)');
  var KEY='pixel-layout',choice=null,pickerWas=false;
  try{choice=localStorage.getItem(KEY)}catch(e){}
  if(choice!=='phone'&&choice!=='wide')choice=null; // drop values saved by the old desktop layout switch
  function isMob(){return choice?choice==='phone':mq.matches}
  var body=document.body,tools=$('tools'),status=$('status'),statusHome=status.parentNode,moved=[],plainFit=fit;
  function el(tag,parent,id,text){var e=document.createElement(tag);if(id)e.id=id;if(text)e.textContent=text;parent.appendChild(e);return e}
  function btn(parent,id,text,fn){var b=el('button',parent,id,text);b.type='button';b.onclick=fn;return b}
  function press(id){var b=$(id);if(b)b.click()}
  function tool_(name){Array.prototype.some.call(tools.children,function(b){if(b.dataset.name===name){b.click();return true}})}

  var ui_=el('div',body,'mui'),top=el('div',ui_,'mtop'),left=el('span',top),right=el('span',top),icons=[];
  function round(parent,id,art,label,fn){icons.push([btn(parent,id,'',fn),art,label])}
  round(left,'mBack','...#..../..##..../.#######/########/.#######/..##..../...#..../........','Start menu',function(){press('homeB')});
  round(left,'mUndo',ICONS.Undo,'Undo',function(){tool_('Undo')});
  round(left,'mRedo',ICONS.Redo,'Redo',function(){tool_('Redo')});
  round(right,'mFx','..#...../.###..../..#...#./.....###/......#./..#...../.###..../..#.....','Edit and effects',editPage);
  round(right,'mLay',ACT.nav[1],'Layers and frames',function(){sheet('mtl')});
  round(right,'mMenu','......../########/......../########/......../########/......../........','Menu',function(){menu()});

  var row=el('div',ui_,'mrow'),pill=el('label',row,'msize'),num=el('span',pill),range=el('input',pill);
  range.type='range';range.min=1;range.max=16;range.setAttribute('aria-label','Brush size');
  range.oninput=function(){var s=$('brush');s.value=range.value;if(s.onchange)s.onchange();sync()};
  var swatch=btn(row,'mcolor','',function(){sheet('mcol');drawPicker()});swatch.setAttribute('aria-label','Colors');
  el('div',ui_,'mdock');
  var name=el('div',ui_,'mname'),scrim=el('div',ui_,'mscrim'),panel=el('div',ui_,'mmenu');
  scrim.onclick=close;

  function restore(){
    while(moved.length){var m=moved.pop();m[1].parentNode.replaceChild(m[0],m[1])}
    panel.textContent='';
  }
  function close(){
    restore();body.classList.remove('mtl','mcol','mmn');
    if(body.classList.contains('mob'))$('picker').hidden=true;
    paint();
  }
  function sheet(cls){var was=body.classList.contains(cls);close();if(!was){body.classList.add(cls);if(cls==='mcol')$('picker').hidden=false}}

  // Borrow a real control group for the sheet; restore() puts it back.
  function borrow(node){
    if(!node)return;
    var mark=document.createComment('');node.parentNode.replaceChild(mark,node);panel.appendChild(node);moved.push([node,mark]);
  }
  function box(title){
    Array.prototype.some.call(document.querySelectorAll('details'),function(d){
      if((d.dataset.name||d.querySelector('summary').textContent)!==title)return false;
      el('h3',panel,'',title);borrow(d.lastChild);return true;
    });
  }
  function item(text,fn,hint){
    var b=btn(panel,'',text,fn);b.className='mitem';
    if(hint)el('small',b,'',hint);
  }
  function act(text,id){if($(id))item(text,function(){close();press(id)})}
  function page(title,fill){
    close();body.classList.add('mmn');
    var head=el('div',panel,'mhead');
    if(title!=='Menu')btn(head,'','<',menu).setAttribute('aria-label','Back to menu');
    el('h2',head,'',title);fill();panel.scrollTop=0;
  }
  function editPage(){page('Edit and effects',function(){['Effects','Edit','Draw','Color','Layer','Frame'].forEach(box)})}
  function menu(){
    var guest=body.classList.contains('guest');
    page('Menu',function(){
      if(!guest)act('New sprite','newP');
      item('Open / save',function(){page('Open / save',function(){
        borrow($('tabs'));
        if(!guest)act('Open project','openFile');
        act('Save project','saveFile');box('Sprite');
      })},'>');
      item('Export',function(){page('Export',function(){
        act('PNG','png');act('GIF','gif');act('Sprite sheet','sheet');box('Export');
      })},'PNG, GIF, sheet >');
      if(!guest)act('Share live','share');
      item('Edit and effects',editPage,'>');
      item('View and theme',function(){page('View and theme',function(){
        act('Zoom in','zin');act('Zoom out','zout');act('Mirror','mirror');box('View');
      })},'>');
      item('Wide screen layout',switchLayout);
      item('Help',function(){page('Help',function(){act('Guide','guide');act('Shortcuts','keys')})},'>');
    });
  }
  // A command run from a borrowed group closes the sheet; dropdowns and tabs keep it open.
  panel.addEventListener('click',function(e){
    var t=e.target.closest('button');
    if(t&&t.parentNode!==panel&&!t.closest('#mhead,#tabs,.mitem'))setTimeout(close,0);
  });

  var last='';
  function sync(){
    var n=$('brush').value;range.value=n;num.textContent='Size '+n;
    swatch.style.background=color;name.textContent=tool;
    if(!isMob()||tool===last)return;
    var on=tools.querySelector('.on');
    if(on&&tools.clientWidth){tools.scrollLeft=on.offsetLeft-(tools.clientWidth-on.offsetWidth)/2;last=tool}
  }
  function paint(){icons.forEach(function(i){draw(i[0],i[1],i[2])});sync()}
  function mobFit(){
    if(!isMob())return plainFit();
    var w=$('wrap'),s=getComputedStyle(w);
    var wide=w.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight)-4;
    var high=w.clientHeight-parseFloat(s.paddingTop)-parseFloat(s.paddingBottom)-4;
    var unit=Math.max(1,Math.floor(Math.min(wide/CW,high/CH)));
    view.style.width=unit*zoom*CW+4+'px';
  }
  window.fit=mobFit;
  function mode(){
    var was=body.classList.contains('mob'),now=isMob();
    close();
    if(now&&!was)pickerWas=$('picker').hidden;
    body.classList.toggle('mob',now);
    if(now){$('picker').hidden=true;body.appendChild(status)}
    else{if(was)$('picker').hidden=pickerWas;statusHome.appendChild(status)}
    swap.textContent=now?'Wide screen layout':'Phone layout';
    last='';paint();fit();
  }
  function switchLayout(){
    choice=isMob()?'wide':'phone';
    try{localStorage.setItem(KEY,choice)}catch(e){}
    mode();dispatchEvent(new Event('resize'));
  }
  var swap;
  Array.prototype.forEach.call(document.querySelectorAll('details'),function(d){
    if((d.dataset.name||d.querySelector('summary').textContent)!=='View')return;
    swap=btn(d.lastChild,'layoutB','',function(){d.open=false;switchLayout()});
  });
  mq.addListener(mode);
  addEventListener('resize',function(){if(isMob()){last='';sync();fit()}});
  new MutationObserver(function(){setTimeout(sync,0)}).observe(tools,{subtree:true,attributes:true,childList:true});
  ['pointerup','keyup','change'].forEach(function(t){document.addEventListener(t,function(){setTimeout(sync,0)},true)});
  mode();
})();
