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
  // OKLCH keeps equal number steps looking like equal lightness steps.
  function toLch(c){
    var q=[1,3,5].map(function(i){var v=parseInt(c.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
    var l=Math.cbrt(.4122214708*q[0]+.5363325363*q[1]+.0514459929*q[2]),m=Math.cbrt(.2119034982*q[0]+.6806995451*q[1]+.1073969566*q[2]),z=Math.cbrt(.0883024619*q[0]+.2817188376*q[1]+.6299787005*q[2]);
    var A=1.9779984951*l-2.428592205*m+.4505937099*z,B=.0259040371*l+.7827717662*m-.808675766*z;
    return [.2104542553*l+.793617785*m-.0040720468*z,Math.sqrt(A*A+B*B),(Math.atan2(B,A)*180/Math.PI+360)%360];
  }
  function fromLch(L,C,H){
    var A=Math.cos(H*Math.PI/180),B=Math.sin(H*Math.PI/180),q;
    // Lower the saturation until the screen can show the color.
    for(;;C-=.004){
      var c=Math.max(0,C),l=Math.pow(L+c*(.3963377774*A+.2158037573*B),3),m=Math.pow(L-c*(.1055613458*A+.0638541728*B),3),z=Math.pow(L-c*(.0894841775*A+1.291485548*B),3);
      q=[4.0767416621*l-3.3077115913*m+.2309699292*z,-1.2684380046*l+2.6097574011*m-.3413193965*z,-.0041960863*l-.7034186147*m+1.707614701*z];
      if(c===0||q.every(function(v){return v>=-.001&&v<=1.001}))break;
    }
    return '#'+q.map(function(v){v=Math.max(0,Math.min(1,v));v=v<=.0031308?v*12.92:1.055*Math.pow(v,1/2.4)-.055;return ('0'+Math.round(v*255).toString(16)).slice(-2)}).join('');
  }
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
    var count=slider('Shades',2,9,5),strength=slider('Light and dark strength',0,100,85),shift=slider('Hue shift',0,150,100);
    function draw(){
      var n=count(),str=strength()/100,turn=shift(),o=toLch(base),L=o[0],C=o[1],H=o[2];
      var lo=L*(1-.8*str),hi=L+Math.max(0,.97-L)*str,gray=C<.02,warm=H<=110||H>=300;
      // The base sits where its lightness falls, so a bright color gets more shadows than highlights.
      var at=hi-lo>0?Math.round((n-1)*(L-lo)/(hi-lo)):0;
      if(n>2&&hi-L>.02&&L-lo>.02)at=Math.max(1,Math.min(n-2,at));
      list=[];row.textContent='';
      for(var k=0;k<n;k++){
        var t=k<at?(at-k)/at:k>at?(k-at)/(n-1-at):0,shade=base;
        if(k<at){
          var hd=warm?H-Math.min(turn*t,(H-300+360)%360):H+Math.min(turn*.6*t,Math.max(0,285-H));
          shade=fromLch(L+(lo-L)*t,gray?C+.035*t*Math.min(turn,100)/100:C*(1-.5*t),gray?285:hd);
        }
        if(k>at)shade=fromLch(L+(hi-L)*t,gray?C+.035*t*Math.min(turn,100)/100:C*(1-.4*t),gray?95:toward(H,100,turn*.15*t));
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
// Right-click (two-finger tap) a swatch to delete or change it in one place.
(function(){
  var menu=null;
  function close(){if(menu){menu.remove();menu=null}}
  function hex3(c){return [1,3,5].map(function(i){return parseInt(c.slice(i,i+2),16)})}
  function store(){
    var list=Array.prototype.map.call($('pal').querySelectorAll('.sw'),function(b){return b.title});
    try{localStorage.setItem('pixel-pal',JSON.stringify(mine));localStorage.setItem('pixel-pal-all',JSON.stringify(list))}catch(e){}
  }
  function recolor(from,to){
    var a=hex3(from),b=hex3(to);stop();save();sel=null;
    frames.forEach(function(f){f.forEach(function(c){
      var x=c.getContext('2d'),img=x.getImageData(0,0,CW,CH),d=img.data;
      for(var i=0;i<d.length;i+=4)if(d[i+3]&&d[i]===a[0]&&d[i+1]===a[1]&&d[i+2]===a[2]){d[i]=b[0];d[i+1]=b[1];d[i+2]=b[2]}
      x.putImageData(img,0,0);
    })});
    ui();
  }
  document.addEventListener('contextmenu',function(e){
    var hit=e.target.closest&&e.target.closest('#pal .sw,#fSw button,.fSw button');
    if(!hit)return;
    e.preventDefault();close();
    var old=hit.title,real=Array.prototype.filter.call($('pal').querySelectorAll('.sw'),function(b){return b.title===old})[0];
    if(!real)return;
    function el(tag,parent,text){var n=document.createElement(tag);if(text)n.textContent=text;parent.appendChild(n);return n}
    menu=el('div',document.body);menu.id='swMenu';
    el('button',menu,'Delete').onclick=function(){
      var i=mine.indexOf(old);if(i>=0)mine.splice(i,1);
      real.remove();if(hit!==real)hit.remove();store();close();
    };
    var label=el('label',menu,'Change to '),to=el('input',label);to.type='color';to.value=old;
    var tick=el('label',menu),box=el('input',tick);box.type='checkbox';el('span',tick,' Recolor drawing too');
    to.onchange=function(){
      var v=this.value,i=mine.indexOf(old);if(i>=0)mine[i]=v;
      [real,hit].forEach(function(b){b.title=v;b.style.background=v;b.setAttribute('aria-label',v)});
      store();if(box.checked)recolor(old,v);setColor(v);readColor();drawPicker();close();
    };
    menu.style.left=Math.max(0,Math.min(e.clientX,innerWidth-menu.offsetWidth-4))+'px';
    menu.style.top=Math.max(0,Math.min(e.clientY,innerHeight-menu.offsetHeight-4))+'px';
  });
  document.addEventListener('pointerdown',function(e){if(menu&&!menu.contains(e.target))close()},true);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  GUIDE.push(['Quick swatch menu',[['Right-click a swatch','Deletes it. Shift + right-click opens a menu to delete it or change its color.']]]);
})();
