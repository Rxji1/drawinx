var grid=false;
function setSize(w,h){
  h=h||w;CW=w;CH=h;S=Math.max(1,Math.floor(512/Math.max(w,h)));view.width=S*w;view.height=S*h;
  var n=w===h?w:0;
  var o=$('size');if(![].some.call(o.options,function(a){return +a.value===n}))o.add(new Option(n,n),o.options.length-1);o.value=n;if(!n)o.selectedIndex=-1;
}
$('size').onchange=function(){
  var box=this,n=+this.value;
  function reset(){setSize(CW,CH)}
  function apply(m,m2){stop();save();sel=null;setSize(m,m2);frames=frames.map(function(f){var a=f.map(copy);a.fid=f.fid;return a});ui()}
  function check(m){
    if(m===CW&&m===CH)return reset();
    if(m<CW||m<CH)dlg({title:'Shrink the canvas?',text:'Going down to '+m+'\u00d7'+m+' crops the right and bottom edges.',ok:'Shrink',danger:true},function(){apply(m)},reset);
    else apply(m);
  }
  if(n)check(n);
  else askSize('Canvas size','Set size',function(w,h){
    reset();if(w===CW&&h===CH)return;
    if(w<CW||h<CH)dlg({title:'Shrink the canvas?',text:'Going down to '+w+'\u00d7'+h+' crops the right and bottom edges.',ok:'Shrink',danger:true},function(){apply(w,h)});
    else apply(w,h);
  });
};
$('fps').onchange=function(){if(timer){stop();$('play').click()}autosave()};
$('gridB').onclick=function(){grid=!grid;this.className=grid?'on':'';render()};
function turn(m){stop();
  if(sel){
    var f=lift(),w=sel.w,h=sel.h,r=m[1]!==0,p=document.createElement('canvas');p.width=r?h:w;p.height=r?w:h;
    var x=p.getContext('2d');x.translate(p.width/2,p.height/2);x.transform(m[0],m[1],m[2],m[3],0,0);x.drawImage(f.pix,-w/2,-h/2);
    save();f.pix=p;sel.mask=null;sel.w=p.width;sel.h=p.height;place(f,sel.x,sel.y);ui();return;
  }
  save();var c=cel(),d=copy(frames[cur][layer]);c.clearRect(0,0,CW,CH);c.save();c.setTransform.apply(c,m);c.drawImage(d,0,0);c.restore();ui()}
$('flipH').onclick=function(){turn([-1,0,0,1,CW,0])};
$('flipV').onclick=function(){turn([1,0,0,-1,0,CH])};
$('rot').onclick=function(){turn([0,1,-1,0,Math.round((CW+CH)/2),Math.round((CH-CW)/2)])};
$('ren').onclick=function(){dlg({title:'Rename layer',value:layers[layer].name,type:'text',max:30,ok:'Rename'},function(v){save();layers[layer].name=v;ui()})};
$('dup').onclick=function(){stop();save();layers.splice(layer+1,0,{name:layers[layer].name+' copy',show:layers[layer].show,op:layers[layer].op,blend:layers[layer].blend,clip:layers[layer].clip});frames.forEach(function(f){f.splice(layer+1,0,copy(f[layer]))});layer++;ui()};
function swap(a,i,j){var t=a[i];a[i]=a[j];a[j]=t}
function moveLayer(d){var j=layer+d;if(j<0||j>=layers.length)return;stop();save();swap(layers,layer,j);frames.forEach(function(f){swap(f,layer,j)});layer=j;ui()}
$('up').onclick=function(){moveLayer(1)};$('down').onclick=function(){moveLayer(-1)};
function moveFrame(d){var j=cur+d;if(j<0||j>=frames.length)return;stop();save();swap(frames,cur,j);cur=j;ui()}
$('fl').onclick=function(){moveFrame(-1)};$('fr').onclick=function(){moveFrame(1)};
$('merge').onclick=function(){
  if(!layer)return;
  if(!layers[layer].show||!layers[layer-1].show){$('status').textContent='Show both layers before merging';return}
  stop();save();var L=layers[layer];frames.forEach(function(f){var x=f[layer-1].getContext('2d');x.globalAlpha=(L.op==null?100:L.op)/100;x.globalCompositeOperation=L.blend||'source-over';var b=layer;while(b&&layers[b].clip)b--;x.drawImage(L.clip?clipped(f[layer],f[b]):f[layer],0,0);x.globalAlpha=1;x.globalCompositeOperation='source-over';f.splice(layer,1)});layers.splice(layer,1);layer--;ui();
};
var mine=[];
function swatch(c){var b=button($('pal'),'',function(){setColor(c);readColor();drawPicker()});b.className='sw';b.title=c;b.style.background=c;b.setAttribute('aria-label',c)}
try{mine=JSON.parse(localStorage.getItem('pixel-pal'))||[]}catch(e){}
mine.forEach(swatch);
$('addC').onclick=function(){if(document.querySelector('.sw[title="'+color+'"]'))return;mine.push(color);swatch(color);setColor(color);try{localStorage.setItem('pixel-pal',JSON.stringify(mine))}catch(e){}};
$('imp').onclick=function(){$('impF').click()};
$('impF').onchange=function(){
  var f=this.files[0];this.value='';if(!f)return;
  var img=new Image();
  img.onload=function(){
    stop();save();sel=null;
    layers.splice(layer+1,0,{name:'Import',show:true});layer++;
    frames.forEach(function(fr){fr.splice(layer,0,blank())});
    cel().drawImage(img,0,0);URL.revokeObjectURL(img.src);ui();
    if(img.width>CW||img.height>CH)$('status').textContent='Image cropped to '+CW+'x'+CH;
  };
  img.src=URL.createObjectURL(f);
};
