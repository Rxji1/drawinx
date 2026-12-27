function holdOf(f){return Math.max.apply(null,f.map(function(c){return c.hold||0}))||1}
function setHold(f,h){f.forEach(function(c){c.hold=h})}
$('hold').onchange=function(){save();setHold(frames[cur],+this.value);autosave()};
$('newP').onclick=function(){
  dlg({title:'Start a new project?',text:'The canvas will be cleared. Undo can bring the old art back.',ok:'Start new',danger:true},function(){
    stop();save();sel=null;layers=[{name:'Layer 1',show:true}];tags=[];slices=[];frames=[[blank()]];cur=layer=0;ui();
  });
};
$('delC').onclick=function(){
  var i=mine.indexOf(color);
  if(i<0){$('status').textContent='Pick one of your saved colors first';return}
  mine.splice(i,1);document.querySelector('.sw[title="'+color+'"]').remove();
  try{localStorage.setItem('pixel-pal',JSON.stringify(mine))}catch(e){}
};
var replacing=false;
$('rep').onclick=function(){replacing=!replacing;this.className=replacing?'on':'';$('status').textContent=replacing?'Choose the new color, then tap the pixel color to replace':''};
$('wrap').addEventListener('pointerdown',function(e){
  if(!replacing||e.target!==view||timer)return;
  e.stopPropagation();
  var p=pos(e),old=cel().getImageData(p.x,p.y,1,1).data;
  if(!old[3])return;
  save();sel=null;
  var to=[1,3,5].map(function(i){return parseInt(color.slice(i,i+2),16)});
  frames.forEach(function(f){f.forEach(function(c){
    var x=c.getContext('2d'),img=x.getImageData(0,0,CW,CH),d=img.data;
    for(var i=0;i<d.length;i+=4)if(d[i+3]&&d[i]===old[0]&&d[i+1]===old[1]&&d[i+2]===old[2]){d[i]=to[0];d[i+1]=to[1];d[i+2]=to[2]}
    x.putImageData(img,0,0);
  })});
  $('rep').click();ui();
},true);
$('impS').onclick=function(){$('sheetF').click()};
$('sheetF').onchange=function(){
  var f=this.files[0];this.value='';if(!f)return;
  var img=new Image();
  img.onload=function(){
    var t=img.height,count=img.width/t;URL.revokeObjectURL(img.src);
    if(count%1||count>256){$('status').textContent='Sheet must be one row of square frames';return}
    stop();save();sel=null;
    for(var i=0;i<count;i++){
      var fr=layers.map(function(){return blank()}),x=fr[layer].getContext('2d');
      x.imageSmoothingEnabled=false;x.drawImage(img,i*t,0,t,t,0,0,Math.min(CW,CH),Math.min(CW,CH));frames.push(fr);
    }
    cur=frames.length-count;ui();
  };
  img.src=URL.createObjectURL(f);
};
var pinch=0;
function gap(t){return Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)}
$('wrap').addEventListener('touchstart',function(e){
  if(e.touches.length!==2)return;
  pinch=gap(e.touches);grab=null;
  if(start){start=null;if(tool!=='Select')step(undo,redo)}
},{passive:true});
$('wrap').addEventListener('touchmove',function(e){
  if(e.touches.length!==2||!pinch)return;
  e.preventDefault();
  var d=gap(e.touches),t=e.touches;
  if(d>pinch*1.4||d<pinch/1.4){setZoom(d>pinch?zoom*2:zoom/2,(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2);pinch=d}
},{passive:false});
