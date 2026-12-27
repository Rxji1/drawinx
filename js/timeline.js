// Layer opacity/blend, frame tags (+ tag playback), shown in the timeline.
var BLENDS=[['source-over','Normal'],['multiply','Multiply'],['screen','Screen'],['overlay','Overlay'],['darken','Darken'],['lighten','Lighten'],['lighter','Add']];
var TAGCOL=['#e0877a','#7ab8e0','#8fd18a','#e0c46a','#b98ae0','#e08ab9'];
function opOf(l){return l.op==null?100:l.op}
$('lprops').onclick=function(){
  stop();var l=layers[layer],old={op:l.op,blend:l.blend,locked:l.locked,group:l.group};
  function back(){l.op=old.op;l.blend=old.blend}
  formDialog({title:'Opacity and blend ('+l.name+')',hint:'Opacity fades the layer. Blend changes how it mixes with layers below.',side:true,okText:'Apply',
    fields:[{k:'op',label:'Opacity',type:'range',min:0,max:100,value:opOf(l)},{k:'blend',label:'Blend',type:'select',opts:BLENDS,value:l.blend||'source-over'}],
    live:function(p){l.op=p.op;l.blend=p.blend;render()},
    cancel:function(){back();ui()},
    ok:function(p){back();save();l.op=p.op;l.blend=p.blend;ui()}});
};
function fixTags(i,add){
  tags.forEach(function(t){
    if(add){if(t.a>=i)t.a++;if(t.b>=i)t.b++}
    else{if(t.a>i)t.a--;if(t.b>=i)t.b--}
  });
  tags=tags.filter(function(t){return t.b>=t.a});
}
$('tagAdd').onclick=function(){
  stop();var n=frames.length;
  formDialog({title:'Add frame tag',hint:'Name a range of frames, such as walk or idle, then play just that range.',okText:'Add tag',
    fields:[{k:'name',label:'Name',type:'text',value:'Tag '+(tags.length+1)},{k:'from',label:'From frame',type:'number',min:1,max:n,value:cur+1},
      {k:'to',label:'To frame',type:'number',min:1,max:n,value:cur+1},
      {k:'dir',label:'Play',type:'select',opts:[['forward','Forward'],['reverse','Reverse'],['pingpong','Ping-pong']],value:'forward'}],
    check:function(p){if(!p.name.trim())return 'Please enter a name.';if(!(p.from>=1&&p.to<=n&&p.from<=p.to))return 'Use frames 1 to '+n+', with From not after To.';return ''},
    ok:function(p){save();tags.push({name:p.name.trim(),a:p.from-1,b:p.to-1,dir:p.dir});ui();$('playTag').value=String(tags.length-1)}});
};
$('tagDel').onclick=function(){
  if(!tags.length){dlg({title:'No tags yet',text:'Add a tag first from Frame > Add tag.',cancel:null});return}
  formDialog({title:'Remove frame tag',okText:'Remove',fields:[{k:'i',label:'Tag',type:'select',value:'0',opts:tags.map(function(t,i){return [String(i),t.name]})}],
    ok:function(p){save();tags.splice(+p.i,1);ui()}});
};
function seq(){
  var t=tags[+$('playTag').value];
  if($('playTag').value===''||!t)return frames.map(function(_,i){return i});
  var a=Math.min(t.a,frames.length-1),b=Math.min(t.b,frames.length-1),s=[],i;
  if(t.dir==='reverse')for(i=b;i>=a;i--)s.push(i);
  else{for(i=a;i<=b;i++)s.push(i);if(t.dir==='pingpong')for(i=b-1;i>a;i--)s.push(i)}
  return s;
}
$('play').onclick=function(){
  if(timer)stop();
  else{
    var s=seq(),k=0;shown=s[0];
    (function tick(){timer=setTimeout(function(){k=(k+1)%s.length;shown=s[k];render();tick()},1000*holdOf(frames[shown])/$('fps').value)})();
  }
  ui();
};
(function(){
  var ui0=ui;
  ui=function(){
    ui0();
    var sel_=$('playTag'),keep=sel_.value;
    sel_.textContent='';sel_.add(new Option('All frames',''));
    tags.forEach(function(t,i){sel_.add(new Option(t.name,String(i)))});
    sel_.value=tags[+keep]&&keep!==''?keep:'';
    var t=$('grid').firstChild;if(!t)return;
    // tag row under the frame numbers
    var r=t.insertRow(1),h=r.insertCell();h.className='name';h.textContent=tags.length?'Tags':'';
    frames.forEach(function(_,i){
      var c=r.insertCell(),k=-1;
      tags.forEach(function(g,j){if(k<0&&i>=g.a&&i<=g.b)k=j});
      c.className='tagcell';
      if(k>=0){var g=tags[k];c.style.background=TAGCOL[k%TAGCOL.length];c.title=g.name+' ('+g.dir+')';
        if(i===g.a)c.textContent=g.name;
        c.onclick=function(){$('playTag').value=String(k)}}
    });
    // layer rows: show opacity/blend next to the name
    for(var n=layers.length-1,ri=2;n>=0;n--,ri++){
      var l=layers[n],nm=t.rows[ri]&&t.rows[ri].cells[0].children[1];
      if(nm&&(opOf(l)<100||(l.blend&&l.blend!=='source-over')))nm.title=l.name+': '+opOf(l)+'%'+(l.blend&&l.blend!=='source-over'?', '+l.blend:'');
    }
  };
})();
