// Select layer contents and outlines, copy merged, moving several layers, and layer groups.
(function(){
  function say(t){$('status').textContent=t}
  function mask(c){var d=c.getContext('2d').getImageData(0,0,CW,CH).data,m=new Uint8Array(CW*CH);for(var i=0;i<m.length;i++)m[i]=d[i*4+3]?1:0;return m}
  function select(m){
    var a=CW,b=CH,c=-1,d=-1,x,y;
    for(y=0;y<CH;y++)for(x=0;x<CW;x++)if(m[y*CW+x]){a=Math.min(a,x);b=Math.min(b,y);c=Math.max(c,x);d=Math.max(d,y)}
    if(c<0)return say('Nothing to select');
    var w=c-a+1,h=d-b+1,o=new Uint8Array(w*h);
    for(y=0;y<h;y++)for(x=0;x<w;x++)o[y*w+x]=m[(y+b)*CW+x+a];
    stop();tool='Select';ui();sel={x:a,y:b,w:w,h:h,mask:o};ui();
  }
  function contents(){select(mask(frames[cur][layer]))}
  // outer: the empty pixels touching the shape. Inner: the shape's own edge pixels.
  function outline(outer){
    var m=mask(frames[cur][layer]),o=new Uint8Array(CW*CH);
    for(var y=0;y<CH;y++)for(var x=0;x<CW;x++){
      var i=y*CW+x,l=x>0&&m[i-1],r=x<CW-1&&m[i+1],u=y>0&&m[i-CW],d=y<CH-1&&m[i+CW];
      o[i]=outer?(!m[i]&&(l||r||u||d)?1:0):(m[i]&&!(l&&r&&u&&d)?1:0);
    }
    select(o);
  }
  function copyMerged(){
    var all=blank();paint(all.getContext('2d'),cur,1);
    var s=sel||{x:0,y:0,w:CW,h:CH},c=blank(s.w,s.h),x=c.getContext('2d');x.drawImage(all,-s.x,-s.y);
    if(s.mask){var im=x.getImageData(0,0,s.w,s.h);for(var i=0;i<s.mask.length;i++)if(!s.mask[i])im.data[i*4+3]=0;x.putImageData(im,0,0)}
    clip={pix:c,x:s.x,y:s.y};say('Copied all visible layers');
  }
  kit.add('flipH','Select layer contents',contents);
  kit.add('flipH','Select outer outline',function(){outline(true)});
  kit.add('flipH','Select inner edge',function(){outline(false)});
  kit.add('flipH','Copy merged',copyMerged);
  window.addEventListener('keydown',function(e){
    if((e.ctrlKey||e.metaKey)&&e.shiftKey&&e.key.toLowerCase()==='c'&&!/^(INPUT|TEXTAREA)$/.test(e.target.tagName)){e.preventDefault();e.stopImmediatePropagation();copyMerged()}
  },true);

  function picked(){return layers.filter(function(l,n){return l.pick||n===layer})}
  // Keep a group's layers next to each other, at the height of its topmost member.
  function gather(list){
    var active=layers[layer],top=layers.indexOf(list[list.length-1]),order=layers.filter(function(l){return list.indexOf(l)<0});
    var at=layers.slice(0,top+1).filter(function(l){return list.indexOf(l)<0}).length;
    Array.prototype.splice.apply(order,[at,0].concat(list));
    var from=order.map(function(l){return layers.indexOf(l)});
    frames.forEach(function(f){var was=f.slice();from.forEach(function(n,i){f[i]=was[n]})});
    layers.splice.apply(layers,[0,layers.length].concat(order));layer=layers.indexOf(active);
  }
  kit.add('flipH','Group picked layers',function(){
    var list=picked();if(list.length<2)return say('Shift+click another layer name first');
    var k=1;while(layers.some(function(l){return l.group==='Group '+k}))k++;
    stop();save();list.forEach(function(l){l.group='Group '+k});gather(list);ui();
  });
  kit.add('flipH','Ungroup',function(){
    var g=layers[layer].group;if(!g)return say('This layer is not in a group');
    save();layers.forEach(function(l){if(l.group===g){delete l.group;delete l.fold}});ui();
  });

  var ui0=ui;ui=function(){
    ui0();
    var t=$('grid').querySelector('table');if(!t)return;
    var first=t.rows.length-layers.length,rows=[];
    for(var n=layers.length-1,r=first;n>=0;n--,r++)rows[n]=t.rows[r];
    layers.forEach(function(l,n){
      var row=rows[n],name=row.cells[0].lastChild;
      if(l.pick)name.className='pick';
      name.title=l.name+' (Shift+click to move with others, Ctrl+click to select contents)';
      var go=name.onclick;
      name.onclick=function(e){
        if(e.ctrlKey||e.metaKey){layer=n;return contents()}
        if(e.shiftKey){l.pick=!l.pick;return ui()}
        layers.forEach(function(o){o.pick=false});go.call(name,e);
      };
      if(!l.group)return;
      if(l.fold)row.style.display='none';
      row.cells[0].className='name grouped';
      if(layers[n+1]&&layers[n+1].group===l.group)return;
      var members=layers.filter(function(o){return o.group===l.group});
      var head=document.createElement('tr'),td=document.createElement('td');td.className='name group';head.appendChild(td);
      function add(text,label,fn){var b=document.createElement('button');b.textContent=text;b.title=label;b.onclick=fn;td.appendChild(b)}
      add(l.fold?'\u25b8':'\u25be',l.fold?'Open group':'Close group',function(){var v=!l.fold;members.forEach(function(o){o.fold=v});ui()});
      var on=members.some(function(o){return o.show});
      add(on?'\u25c9':'\u25cb',on?'Hide group':'Show group',function(){members.forEach(function(o){o.show=!on});ui()});
      add(l.group,'Pick the whole group',function(){members.forEach(function(o){o.pick=true});layer=layers.indexOf(l);ui()});
      var fill=document.createElement('td');fill.colSpan=frames.length;head.appendChild(fill);
      row.parentNode.insertBefore(head,row);
    });
  };
  ui();
})();
