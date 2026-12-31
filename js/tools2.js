// Move tool, pixel text, dithering brush and linked cels. Written for Chrome 76.
(function(){
  function say(t){$('status').textContent=t}
  var tools=$('tools'),undoB=tools.querySelector('[data-name="Undo"]');
  function addTool(name,key,art){ICONS[name]=art;KEYS[name]=key;tools.insertBefore(button(tools,name,function(){tool=name;ui()}),undoB)}
  addTool('Move','V','...##.../..####../...##.../.#.##.#./########/.#.##.#./..####../...##...');
  addTool('Text','T','########/#..##..#/...##.../...##.../...##.../...##.../..####../........');
  addTool('Dither','D','#.#.#.#./.#.#.#.#/#.#.#.#./.#.#.#.#/#.#.#.#./.#.#.#.#/#.#.#.#./.#.#.#.#');
  document.addEventListener('keydown',function(e){
    var t={v:'Move',t:'Text',d:'Dither'}[e.key.toLowerCase()];
    if(!t||e.ctrlKey||e.metaKey||e.altKey||start||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    e.preventDefault();tool=t;ui();
  });

  // Dithering brush: checkerboard of the main and second color.
  var gaps=false,plot0=plot;
  plot=function(x,y){
    if(tool!=='Dither'||!window.ditherMain||ditherMain(x,y))return plot0(x,y);
    if(gaps)return;
    var main=color;color=$('backC').style.backgroundColor;plot0(x,y);color=main;
  };
  kit.add('pp','Dither: skip 2nd color',function(){gaps=!gaps;this.className=gaps?'on':''});

  // Move: shifts the layer, or all layers and frames. Each drag starts from the original pixels.
  var allF=false,allL=false,job=null,top_=$('wrap').parentNode;
  kit.add('flipH','Move: all frames',function(){allF=!allF;this.className=allF?'on':''});
  kit.add('flipH','Move: all layers',function(){allL=!allL;this.className=allL?'on':''});
  top_.addEventListener('pointerdown',function(e){
    if(e.target!==view||e.button!==0||timer||replacing||(tool!=='Move'&&tool!=='Text'))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(!e.isPrimary||start)return;
    if(tool==='Text')return text(pos(e));
    view.setPointerCapture(e.pointerId);sel=null;start=pos(e);job={dx:0,dy:0,list:null};
  },true);
  top_.addEventListener('pointermove',function(e){
    if(!job)return;
    e.stopImmediatePropagation();
    if(!start){job=null;return}
    var p=pos(e),dx=p.x-start.x,dy=p.y-start.y;
    if(dx===job.dx&&dy===job.dy)return;
    if(!job.list){
      save();job.list=[];
      frames.forEach(function(f,i){if(allF||i===cur)f.forEach(function(c,n){if((allL||n===layer||layers[n].pick)&&!layers[n].locked)job.list.push({c:c,was:copy(c)})})});
    }
    job.dx=dx;job.dy=dy;
    job.list.forEach(function(m){var x=m.c.getContext('2d');x.clearRect(0,0,CW,CH);x.drawImage(m.was,dx,dy)});
    render();
  },true);
  function end(e){if(job){e.stopImmediatePropagation();job=null;start=null;ui()}}
  top_.addEventListener('pointerup',end,true);top_.addEventListener('pointercancel',end,true);

  // Text in a built-in 3x5 font, so letters stay hard-edged. Each digit is one row (4 2 1).
  var FONT={A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'65555',O:'25552',P:'65644',Q:'25563',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
    0:'75557',1:'26227',2:'61247',3:'61216',4:'55711',5:'74616',6:'34757',7:'71222',8:'75757',9:'75716','.':'00002',',':'00024','!':'22202','?':'61202','-':'00700',':':'02020',"'":'22000','+':'02720','/':'11244',' ':'00000'};
  function text(p){
    var c=cel(),was=copy(frames[cur][layer]);
    function reset(){c.clearRect(0,0,CW,CH);c.drawImage(was,0,0)}
    function draw(o){
      reset();c.fillStyle=color;
      var k=Math.max(1,Math.min(8,o.k|0));
      o.t.toUpperCase().split('').forEach(function(ch,i){
        var g_=FONT[ch]||FONT['?'];
        for(var y=0;y<5;y++)for(var x=0;x<3;x++)if(+g_[y]&(4>>x))c.fillRect(o.x+(i*4+x)*k,o.y+y*k,k,k);
      });
      render();
    }
    formDialog({title:'Add text',hint:'Uses your current color. A letter is 3 by 5 pixels at size 1.',side:true,okText:'Add',
      fields:[{k:'t',label:'Text',type:'text',value:''},{k:'k',label:'Size',type:'range',min:1,max:8,value:1},
        {k:'x',label:'X',type:'number',min:-512,max:512,value:p.x},{k:'y',label:'Y',type:'number',min:-512,max:512,value:p.y}],
      live:draw,cancel:function(){reset();render()},
      ok:function(o){reset();if(o.t){save();draw(o)}ui()}});
  }

  // Linked cels: cels on one layer with the same link id always show the same pixels.
  var paused=false;
  function sync(){
    if(paused||start)return;
    layers.forEach(function(_,n){
      var groups={};
      frames.forEach(function(f){var c=f[n];if(c.link)(groups[c.link]=groups[c.link]||[]).push(c)});
      Object.keys(groups).forEach(function(id){
        var list=groups[id],src=null,now=frames[cur][n];
        if(list.indexOf(now)>=0&&(now.ver|0)!==now.synced)src=now;
        else list.some(function(c){if(c.synced!==undefined&&(c.ver|0)!==c.synced){src=c;return true}return false});
        if(!src)return;
        list.forEach(function(c){
          if(c!==src){var x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);x.drawImage(src,0,0)}
          c.synced=c.ver|0;
        });
      });
    });
  }
  function fresh(){return 'k'+Math.random().toString(36).slice(2,9)}
  function join(c,src,id){var x=c.getContext('2d');x.clearRect(0,0,CW,CH);x.drawImage(src,0,0);c.link=id;c.synced=c.ver|0}
  kit.add('fl','Link cel to previous',function(){
    if(!cur)return say('There is no previous frame');
    stop();save();sel=null;
    var a=frames[cur-1][layer],id=a.link||fresh();
    join(a,copy(a),id);join(frames[cur][layer],a,id);ui();say('Linked to frame '+cur);
  });
  kit.add('fl','Link cel to all frames',function(){
    dlg({title:'Link this cel to all frames?',text:'This layer in every frame will be replaced by this picture.',ok:'Link'},function(){
      stop();save();sel=null;
      var src=copy(frames[cur][layer]),id=fresh();
      frames.forEach(function(f){join(f[layer],src,id)});ui();
    });
  });
  kit.add('fl','Unlink cel',function(){
    if(!frames[cur][layer].link)return say('This cel is not linked');
    stop();save();frames[cur][layer].link=null;ui();
  });
  // Merging must not copy one frame's result over the others, so the merged layer is unlinked.
  var merge=$('merge').onclick;
  $('merge').onclick=function(){
    var n=layers.length;paused=true;merge.apply(this,arguments);paused=false;
    if(layers.length<n)frames.forEach(function(f){f[layer].link=null});
    ui();
  };
  var ui0=ui;
  ui=function(){
    sync();ui0();
    var t=$('grid').querySelector('table');if(!t)return;
    for(var n=layers.length-1,r=t.rows.length-layers.length;n>=0;n--,r++)frames.forEach(function(f,i){
      var cell=t.rows[r].cells[i+1],b=cell&&cell.firstChild;
      if(b&&f[n].link){b.style.boxShadow='inset 0 -4px 0 #29adff';b.title+=' (linked)'}
    });
  };
  GUIDE[0][1].push(['Move (V)','Drag to shift the current layer. Edit menu: move all frames, all layers, or both. Pixels dropped off the canvas are removed.'],
    ['Text (T)','Click where the top-left corner should go, type, then adjust size and position.'],
    ['Dithering brush (D)','Paints a checkerboard of your main and second color. Draw menu: skip the second color.'],
    ['Linked cels','Frame menu: link a cel to the previous frame or all frames. Editing one edits them all. Blue underline marks linked cels.']);
  ui();
})();
// Quick bar: the most used Edit and Effects commands, one click away on the wide layout.
(function(){
  var bar=document.createElement('div');bar.id='fxbar';bar.setAttribute('role','toolbar');bar.setAttribute('aria-label','Edit and effects');
  function group(title,list){
    var t=document.createElement('b');t.textContent=title;bar.appendChild(t);
    list.forEach(function(a){
      var b=document.createElement('button');b.type='button';b.textContent=a[0];b.onclick=function(){$(a[1]).click()};bar.appendChild(b);
    });
  }
  var cv=document.createElement('button');cv.type='button';cv.textContent='Canvas size';cv.onclick=function(){var s=$('size');s.value='0';s.onchange()};bar.appendChild(cv);
  var rf=document.createElement('button');rf.type='button';rf.textContent='Reference';rf.onclick=function(){$('refB').click()};bar.appendChild(rf);
  group('Edit',[['Flip H','flipH'],['Flip V','flipV'],['Rotate','rot']]);
  group('Effects',[['Outline','fxOut'],['Gradient','fxGrad'],['Colors','fxAdj'],['Blur','fxBlur'],['Random','fxRand']]);
  document.querySelector('main').appendChild(bar);
  fit();
})();
// Shade tool (like Aseprite's shading ink) and quick brush sizes.
(function(){
  var ramp=[],flip=false,job=null,top_=$('wrap').parentNode;
  ICONS.Shade='......##/....####/..######/########/########/..######/....####/......##';KEYS.Shade='J';
  var tools=$('tools');
  tools.insertBefore(button(tools,'Shade',function(){tool='Shade';ui()}),tools.querySelector('[data-name="Undo"]'));

  var strip=document.createElement('div');strip.id='shadebar';document.body.appendChild(strip);
  function btn(to,label,fn){var b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=fn;to.appendChild(b);return b}
  function draw(){
    strip.innerHTML='';
    ramp.forEach(function(c,i){var b=btn(strip,'',function(){ramp.splice(i,1);draw()});b.className='chip';b.style.background=c;b.title='Remove '+c});
    btn(strip,'+ Current color',function(){if(ramp.indexOf(color)<0)ramp.push(color);draw()});
    btn(strip,flip?'Direction: back':'Direction: forward',function(){flip=!flip;draw()});
    btn(strip,'Clear',function(){ramp=[];draw()});
    var t=document.createElement('span');t.textContent=ramp.length<2?'Pick colors from dark to light, adding each one':'Right-drag goes the other way';strip.appendChild(t);
  }
  draw();
  function rgb(h){return [1,3,5].map(function(i){return parseInt(h.substr(i,2),16)}).concat(255)}
  function dab(x,y){
    var n=+$('brush').value,o=n>>1;
    for(var j=0;j<n;j++)for(var i=0;i<n;i++)if(brushHit(i,j,n))images(x-o+i,y-o+j).forEach(function(p){
      var key=p[0]+','+p[1];if(job.done[key])return;
      var d=job.img.data,at=(p[1]*CW+p[0])*4;if(!d[at+3])return;
      for(var r=0;r<ramp.length;r++){
        var t=rgb(ramp[r]);
        if(Math.abs(d[at]-t[0])<4&&Math.abs(d[at+1]-t[1])<4&&Math.abs(d[at+2]-t[2])<4){
          var to=ramp[Math.max(0,Math.min(ramp.length-1,r+job.dir))];
          job.done[key]=1;
          var v=rgb(to);d[at]=v[0];d[at+1]=v[1];d[at+2]=v[2];job.dirty=true;
          return;
        }
      }
    });
  }
  function put(){if(job.dirty){cel().putImageData(job.img,0,0);job.dirty=false}}
  top_.addEventListener('pointerdown',function(e){
    if(tool!=='Shade'||e.target!==view||timer||replacing||e.altKey||e.ctrlKey||e.metaKey||(e.button!==0&&e.button!==2))return;
    e.stopImmediatePropagation();e.preventDefault();
    if(!e.isPrimary||start)return;
    if(ramp.length<2){$('status').textContent='Add at least two ramp colors first';return}
    save();view.setPointerCapture(e.pointerId);sel=null;start=pos(e);
    job={last:start,done:{},dir:(e.button===2?-1:1)*(flip?-1:1)};
    job.img=cel().getImageData(0,0,CW,CH);dab(start.x,start.y);put();render();
  },true);
  top_.addEventListener('pointermove',function(e){
    if(!job)return;
    e.stopImmediatePropagation();
    if(!start){job=null;return}
    var p=pos(e),a=job.last,n=Math.max(Math.abs(p.x-a.x),Math.abs(p.y-a.y));
    for(var i=1;i<=n;i++)dab(Math.round(a.x+(p.x-a.x)*i/n),Math.round(a.y+(p.y-a.y)*i/n));
    job.last=p;put();render();
  },true);
  function end(e){if(job){e.stopImmediatePropagation();job=null;start=null;ui()}}
  top_.addEventListener('pointerup',end,true);top_.addEventListener('pointercancel',end,true);

  // Brush size: buttons at the start of the quick bar, and the [ ] keys.
  var box=document.createElement('span'),num=document.createElement('b');
  function size(d){var s=$('brush');s.value=Math.max(1,Math.min(16,+s.value+d));if(s.onchange)s.onchange();num.textContent='Size '+s.value}
  btn(box,'-',function(){size(-1)}).title='Smaller brush ([)';box.appendChild(num);btn(box,'+',function(){size(1)}).title='Bigger brush (])';
  var bar=$('fxbar');bar.insertBefore(box,bar.firstChild);box.style.display='flex';box.style.flex='none';box.style.alignItems='center';size(0);
  document.addEventListener('keydown',function(e){
    if(e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    if(e.key==='['||e.key===']'){e.preventDefault();size(e.key===']'?1:-1)}
    else if(e.key.toLowerCase()==='j'&&!start){e.preventDefault();tool='Shade';ui()}
  });
  $('brush').addEventListener('change',function(){num.textContent='Size '+this.value});
  var ui0=ui;ui=function(){ui0();strip.style.display=tool==='Shade'?'flex':'none';num.textContent='Size '+$('brush').value};
  GUIDE[0][1].push(['Shade (J)','Add a ramp of colors from dark to light, then paint. Pixels in the ramp move one step per stroke. Right-drag goes back.'],
    ['Brush size','Use - and + under the canvas, or the [ and ] keys.']);
  ui();
})();
// Several palettes: the swatches on screen are the current one. Q saves the current color.
(function(){
  var KEY='pixel-palettes',data=null;
  try{data=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!data||!data.list||!data.list[data.at])data={at:0,list:[{name:'Palette 1'}]};
  function sws(){return Array.prototype.slice.call($('pal').querySelectorAll('.sw'))}
  function el(tag,text){var n=document.createElement(tag);n.textContent=text;return n}
  var box=el('div',''),pick=el('select',''),make=el('button','New palette'),drop=el('button','\u00d7'),ren=el('button','\u270e');
  ren.type='button';ren.title='Rename this palette';ren.setAttribute('aria-label',ren.title);
  box.id='palbox';make.type=drop.type='button';drop.title='Delete this palette';drop.setAttribute('aria-label','Delete this palette');pick.setAttribute('aria-label','Palette');
  box.appendChild(pick);box.appendChild(ren);box.appendChild(drop);box.appendChild(make);
  $('pal').insertBefore(box,$('pal').querySelector('.sw'));
  function store_(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
  function remember(){var p=data.list[data.at];p.colors=sws().map(function(b){return b.title});p.mine=mine.slice()}
  function list(){
    pick.innerHTML='';data.list.forEach(function(p,i){pick.add(new Option(p.name,i))});
    pick.value=data.at;drop.disabled=data.list.length<2;
  }
  function show(i){
    data.at=i;var p=data.list[i];
    sws().forEach(function(b){b.remove()});
    mine=(p.mine||[]).slice();(p.colors||[]).forEach(swatch);
    try{localStorage.setItem('pixel-pal',JSON.stringify(mine));localStorage.setItem('pixel-pal-all',JSON.stringify(p.colors||[]))}catch(e){}
    store_();list();
  }
  pick.onchange=function(){var i=+pick.value;remember();show(i)};
  make.onclick=function(){
    remember();
    var n=data.list.length+1;
    while(data.list.some(function(p){return p.name==='Palette '+n}))n++;
    data.list.push({name:'Palette '+n,colors:[],mine:[]});show(data.list.length-1);
    $('status').textContent='New empty palette. Press Q to save the current color.';
  };
  ren.onclick=function(){
    var p=data.list[data.at];
    dlg({title:'Rename palette',value:p.name,type:'text',max:24,ok:'Rename'},function(v){
      v=String(v).trim();if(!v)return;p.name=v;store_();list();
    });
  };
  drop.onclick=function(){
    dlg({title:'Delete '+data.list[data.at].name+'?',text:'Its colors are removed from your palettes.',ok:'Delete',danger:true},function(){
      data.list.splice(data.at,1);show(Math.max(0,data.at-1));
    });
  };
  window.addEventListener('beforeunload',function(){remember();store_()});
  document.addEventListener('keydown',function(e){
    if(e.key.toLowerCase()!=='q'||e.ctrlKey||e.metaKey||e.altKey||e.repeat||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    e.preventDefault();$('addC').click();$('status').textContent='Color saved to '+data.list[data.at].name;
  });
  list();
  GUIDE[0][1].push(['Palettes','New palette starts an empty one; pick between them in the list above the colors. Q saves the current color.']);
})();
