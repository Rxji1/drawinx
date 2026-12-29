// Shade ramp, palette sorting and color names, checker size, preview background. Written for Chrome 76.
(function(){
  function say(t){$('status').textContent=t}
  function read(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function keep(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  function hsv3(c){
    var r=parseInt(c.slice(1,3),16)/255,gr=parseInt(c.slice(3,5),16)/255,b=parseInt(c.slice(5),16)/255,v=Math.max(r,gr,b),d=v-Math.min(r,gr,b),h=0;
    if(d)h=v===r?((gr-b)/d+6)%6:v===gr?(b-r)/d+2:(r-gr)/d+4;
    return [h*60,v?d/v:0,v];
  }
  function hex(h,s,v){return '#'+[5,3,1].map(function(n){var k=(n+h/60)%6;return ('0'+Math.round(255*v*(1-s*Math.max(0,Math.min(k,4-k,1)))).toString(16)).slice(-2)}).join('')}
  // Move a hue part of the way toward another, the short way round.
  function toward(h,to,by){var d=((to-h+540)%360)-180;return (h+Math.sign(d)*Math.min(Math.abs(d),by)+360)%360}
  kit.add('addC','Shade ramp...',function(){
    var base=color,had=color,c=hsv3(base),h=c[0],s=c[1],v=c[2],list=[],d=document.createElement('dialog');
    function el(tag,parent,text){var e=document.createElement(tag);if(text)e.textContent=text;parent.appendChild(e);return e}
    d.className='dlg';el('h3',d,'Shade ramp');
    var bl=el('label',d,'Base color '),pickBase=el('input',bl);
    pickBase.type='color';pickBase.value=base;
    pickBase.oninput=pickBase.onchange=function(){base=this.value;var n=hsv3(base);h=n[0];s=n[1];v=n[2];draw()};
    var row=el('div',d);row.style.display='flex';
    function slider(label,min,max,value){
      var l=el('label',d),t=el('span',l),i=el('input',l);l.style.display='block';
      i.type='range';i.min=min;i.max=max;i.value=value;i.oninput=draw;
      return function(){t.textContent=label+': '+i.value;return +i.value};
    }
    var count=slider('Shades',2,9,5),strength=slider('Light and dark strength',0,100,50),shift=slider('Hue shift',0,60,24);
    function draw(){
      var n=count(),str=strength()/100,turn=shift(),dark=Math.floor((n-1)/2),light=n-1-dark;
      list=[];row.textContent='';
      for(var k=-dark;k<=light;k++){
        var t=k<0?-k/dark:light?k/light:0,shade=base;
        // Shadows lean toward blue and highlights toward yellow. Grays stay gray.
        if(k<0)shade=hex(toward(h,240,turn*t),s&&Math.min(1,s+.16*t),v*(1-.9*str*t));
        if(k>0)shade=hex(toward(h,60,turn*t),s*(1-.44*t),Math.min(1,v+(1-v)*1.4*str*t));
        // A gray has no hue to turn, so tint it instead: blue shadows, yellow highlights.
        if(k&&s<.08&&turn)shade=hex(k<0?240:60,s+turn/60*.3*t,k<0?v*(1-.9*str*t):Math.min(1,v+(1-v)*1.4*str*t)-(v>.95?.06*t*turn/60:0));
        list.push(shade);
        var box=el('span',row);box.title=shade;box.style.cssText='flex:1;height:36px;background:'+shade;
      }
    }
    var bar=el('div',d);
    el('button',bar,'Add to palette').onclick=function(){
      // Palette lock would snap new shades to old colors, so pause it.
      var lock=Array.prototype.filter.call(document.querySelectorAll('button'),function(b){return b.textContent==='Lock to palette'&&b.className==='on'})[0];
      if(lock)lock.click();
      list.forEach(function(x){setColor(x);$('addC').click()});
      setColor(had);if(lock)lock.click();readColor();drawPicker();sortPal();say('Shades added to the palette');d.close();
    };
    el('button',bar,'Cancel').onclick=function(){d.close()};
    d.addEventListener('close',function(){d.remove()});
    document.body.appendChild(d);draw();d.showModal();
  });
  var mode=read('pixel-pal-sort');
  function rank(c){var x=hsv3(c),lum=.3*parseInt(c.slice(1,3),16)+.59*parseInt(c.slice(3,5),16)+.11*parseInt(c.slice(5),16);
    // Hue order keeps grays together at the end, each group dark to light.
    return mode==='hue'?(x[1]<.1?100000:Math.floor(x[0]/30)*1000)+lum:lum}
  function sortPal(){
    if(!mode)return;
    var list=Array.prototype.slice.call($('pal').querySelectorAll('.sw'));
    if(list.length){
      var box=list[0].parentNode,after=list[list.length-1].nextSibling;
      list.sort(function(a,b){return rank(a.title)-rank(b.title)}).forEach(function(b){box.insertBefore(b,after)});
    }
    mine.sort(function(a,b){return rank(a)-rank(b)});keep('pixel-pal',JSON.stringify(mine));
  }
  [['light','Sort by brightness']].forEach(function(m){
    kit.add('addC',m[1],function(){mode=m[0];keep('pixel-pal-sort',mode);sortPal();say('Palette sorted')});
  });
  var names={};try{names=JSON.parse(read('pixel-pal-names'))||{}}catch(e){}
  kit.add('addC','Name this color...',function(){
    var c=color;
    dlg({title:'Color name',text:'A name for '+c+'. Leave empty to remove it.',value:names[c]||'',type:'text',ok:'Save'},function(t){
      t=String(t).slice(0,30);if(t)names[c]=t;else delete names[c];
      keep('pixel-pal-names',JSON.stringify(names));say(t?c+' is now "'+t+'"':'Name removed');
    });
  });
  $('pal').addEventListener('click',function(e){var b=e.target.closest('.sw');if(b&&names[b.title])say(names[b.title]+' ('+b.title+')')});
  // The older Sort by hue button replaces a remembered brightness order.
  $('pal').parentNode&&document.addEventListener('click',function(e){if(e.target.textContent==='Sort by hue'){mode='';keep('pixel-pal-sort','')}},true);
  if(mode==='hue')mode='';
  sortPal();
  function pick(label,options,value,change){
    var l=document.createElement('label'),s=document.createElement('select');
    l.textContent=label+' ';options.forEach(function(o){s.add(new Option(o[1],o[0]))});s.value=value;
    s.onchange=function(){change(this.value)};l.appendChild(s);
    var at=$('bgSel').parentNode;at.parentNode.insertBefore(l,at.nextSibling);
    return l;
  }
  var pv=read('pixel-pv-bg')||'same',own=read('pixel-pv-color')||'#5b6ee1',col=document.createElement('input');
  col.type='color';col.value=own;
  function preview(){
    var v={light:'#e4e4ea',dark:'#2b2b36',white:'#ffffff',black:'#000000',custom:own,
      checker:'#e4e4ea conic-gradient(#c4c4cc 25%,#e4e4ea 0 50%,#c4c4cc 0 75%,#e4e4ea 0) 0 0/16px 16px'}[pv];
    if(v)document.documentElement.style.setProperty('--pvbg',v);else document.documentElement.style.removeProperty('--pvbg');
    col.hidden=pv!=='custom';
  }
  pick('Preview background',[['same','Same as canvas'],['checker','Checkered'],['light','Light'],['dark','Dark'],['white','White'],['black','Black'],['custom','Custom...']],pv,
    function(v){pv=v;keep('pixel-pv-bg',v);preview()}).appendChild(col);
  col.oninput=function(){own=this.value;keep('pixel-pv-color',own);preview()};
  preview();
  pick('Checker size',[['1','1px'],['8','8px'],['16','16px'],['32','32px']],String(bgCell),function(v){bgCell=+v;keep('pixel-bg-cell',v);bgApply()});
  GUIDE.push(['Palette and backdrop',[['Make shade ramp','Color menu: preview shades of your color, set how many and how far the hue shifts, then add them.'],
    ['Sort and name','Color menu: sort by hue or brightness, or name the current color. Tap a swatch to see its name.'],
    ['Checker size and preview background','Beside Background. 16px is the default checker size.']]]);
})();
// Stray pixel finder and a grouped Color menu. Written for Chrome 76.
(function(){
  var on=false,pad=document.createElement('canvas'),render0=render;
  function strays(){
    pad.width=CW;pad.height=CH;var x=pad.getContext('2d');paint(x,cur,1);
    var p=new Uint32Array(x.getImageData(0,0,CW,CH).data.buffer),out=[];
    for(var y=0;y<CH;y++)for(var i=0;i<CW;i++){
      var c=p[y*CW+i];if(!(c>>>24))continue;
      var alone=true;
      for(var b=Math.max(0,y-1);alone&&b<=Math.min(CH-1,y+1);b++)for(var a=Math.max(0,i-1);a<=Math.min(CW-1,i+1);a++)if((a!==i||b!==y)&&p[b*CW+a]===c){alone=false;break}
      if(alone)out.push([i,y]);
    }
    return out;
  }
  render=function(){
    render0();
    if(!on||timer)return;
    var list=strays(),t=Math.max(2,Math.round(view.width/(view.clientWidth||view.width)*2));
    list.forEach(function(q){
      g.lineWidth=t*2;g.strokeStyle='#fff';g.strokeRect(q[0]*S,q[1]*S,S,S);
      g.lineWidth=t;g.strokeStyle='#ff00ff';g.strokeRect(q[0]*S,q[1]*S,S,S);
    });
    $('status').textContent=list.length+' stray pixel'+(list.length===1?'':'s');
  };
  kit.add('gridB','Find stray pixels',function(){on=!on;this.className=on?'on':'';render()});
  GUIDE.push(['Stray pixels',[['Find stray pixels','View menu: outlines pixels with no neighbor of the same color. Some, like eye shine, may be on purpose.']]]);
  window.addEventListener('load',function(){
    var menu=$('addC').parentNode,all=Array.prototype.slice.call(menu.children);
    function find(text){return all.filter(function(e){return e.textContent===text})[0]}
    [['Colors',['Shade ramp...','Replace color','Edit swatch...','Name this color...']],
     ['Palette',['Save color','Remove color','Sort by hue','Sort by brightness','Lock to palette','Import palette...','Export palette']]].forEach(function(group){
      var head=document.createElement('div');head.className='mhead';head.textContent=group[0];menu.appendChild(head);
      group[1].forEach(function(text){var e=find(text);if(e)menu.appendChild(e)});
    });
    all.forEach(function(e){if(['Colors','Palette'].indexOf(e.textContent)<0&&menu.children[0]===e&&!e.className){menu.appendChild(e)}});
  });
})();
