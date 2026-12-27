// Effects: gradient, outline, randomizer, blur, color adjust. Apply to the selection, or the whole layer.
function rgbOf(h){return [1,3,5].map(function(i){return parseInt(h.slice(i,i+2),16)})}
function rand(seed){return function(){seed|=0;seed=seed+0x6D2B79F5|0;var t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fxRun(title,fields,fn){
  stop();
  var c=cel(),R=sel?{x:Math.max(0,sel.x),y:Math.max(0,sel.y),w:0,h:0}:{x:0,y:0},p={},d=document.createElement('dialog');
  R.w=(sel?Math.min(CW,sel.x+sel.w):CW)-R.x;R.h=(sel?Math.min(CH,sel.y+sel.h):CH)-R.y;
  if(R.w<1||R.h<1)return;
  var base=c.getImageData(R.x,R.y,R.w,R.h),done=false;
  function put(img){c.putImageData(img,R.x,R.y)}
  function keep(img){var m=sel.mask;for(var y=0;y<R.h;y++)for(var x=0;x<R.w;x++){if(!m[(y+R.y-sel.y)*sel.w+(x+R.x-sel.x)]){var i=(y*R.w+x)*4;for(var j=0;j<4;j++)img.data[i+j]=base.data[i+j]}}}
  function show(){var img=new ImageData(new Uint8ClampedArray(base.data),R.w,R.h);fn(img,p,R);if(sel&&sel.mask)keep(img);put(img);render()}
  d.className='dlg side';d.innerHTML='<h2></h2><div class="fx"></div><p class="msg"></p><div class="row"><button type="button" class="no">Cancel</button><button type="button" class="ok">Apply</button></div>';
  d.children[0].textContent=title+(sel?' (selection)':' (whole layer)');d.children[2].textContent=(typeof HINTS!=='undefined'&&HINTS[title])||'';
  var box=d.children[1];
  fields.forEach(function(f){
    var l=document.createElement('label'),i;l.textContent=f.label+' ';
    if(f.type==='select'){i=document.createElement('select');f.opts.forEach(function(o){i.add(new Option(o[1],o[0]))});i.value=f.value}
    else if(f.type==='button'){i=document.createElement('button');i.type='button';i.textContent=f.label;l.textContent='';i.onclick=function(){f.onclick(p);show()}}
    else{i=document.createElement('input');i.type=f.type==='check'?'checkbox':f.type;if(f.type==='range'){i.min=f.min;i.max=f.max;i.step=f.step||1}
      if(f.type==='check')i.checked=!!f.value;else i.value=f.value}
    l.appendChild(i);box.appendChild(l);
    function read(){p[f.k]=f.type==='check'?i.checked:f.type==='range'?+i.value:i.value;if(f.type==='range')l.dataset.v=i.value}
    if(f.k){read();i.oninput=i.onchange=function(){read();show()}}
  });
  function end(ok){
    if(done)return;done=true;put(base);d.close();d.remove();
    if(ok){save();if(sel)sel.f=null;show();ui()}else render();
  }
  d.querySelector('.ok').onclick=function(){end(true)};d.querySelector('.no').onclick=function(){end(false)};
  d.addEventListener('cancel',function(e){e.preventDefault();end(false)});
  d.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();end(true)}});
  document.querySelectorAll('details[open]').forEach(function(m){m.open=false});
  document.body.appendChild(d);d.showModal();d.querySelector('.ok').focus();show();
}
var SIDES=[['0','Left to right'],['90','Top to bottom'],['180','Right to left'],['270','Bottom to top'],['45','Diagonal \u2198'],['135','Diagonal \u2199'],['225','Diagonal \u2196'],['315','Diagonal \u2197']];
var BAYER=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
$('fxGrad').onclick=function(){fxRun('Gradient',[
  {k:'a',label:'From',type:'color',value:color},{k:'b',label:'To',type:'color',value:'#ffffff'},
  {k:'ang',label:'Direction',type:'select',opts:SIDES,value:'90'},
  {k:'steps',label:'Shades',type:'range',min:2,max:12,value:5},
  {k:'dith',label:'Dither',type:'check',value:true},{k:'keep',label:'Only existing pixels',type:'check',value:true}
],function(img,p,R){
  var A=rgbOf(p.a),B=rgbOf(p.b),r=p.ang*Math.PI/180,dx=Math.cos(r),dy=Math.sin(r),ext=Math.abs(R.w*dx)+Math.abs(R.h*dy)||1,D=img.data;
  for(var y=0;y<R.h;y++)for(var x=0;x<R.w;x++){
    var i=(y*R.w+x)*4;if(p.keep&&D[i+3]<128)continue;
    var t=((x+.5-R.w/2)*dx+(y+.5-R.h/2)*dy)/ext+.5,v=Math.min(1,Math.max(0,t))*(p.steps-1),lo=Math.floor(v),L=p.dith?lo+(v-lo>(BAYER[(y%4)*4+x%4]+.5)/16?1:0):Math.round(v),k=L/(p.steps-1);
    for(var j=0;j<3;j++)D[i+j]=A[j]+(B[j]-A[j])*k;D[i+3]=255;
  }})};
$('fxOut').onclick=function(){fxRun('Outline',[
  {k:'c',label:'Color',type:'color',value:color},{k:'diag',label:'Include corners',type:'check',value:false}
],function(img,p,R){
  var C=rgbOf(p.c),D=img.data,S=new Uint8ClampedArray(D),W=R.w,H=R.h;
  function solid(x,y){return x>=0&&y>=0&&x<W&&y<H&&S[(y*W+x)*4+3]>127}
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
    if(solid(x,y))continue;
    var n=solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)||(p.diag&&(solid(x-1,y-1)||solid(x+1,y-1)||solid(x-1,y+1)||solid(x+1,y+1)));
    if(n){var i=(y*W+x)*4;D[i]=C[0];D[i+1]=C[1];D[i+2]=C[2];D[i+3]=255}
  }})};
var rseed=1;
$('fxRand').onclick=function(){rseed=Math.floor(Math.random()*1e6);fxRun('Randomizer',[
  {k:'mode',label:'Mode',type:'select',opts:[['dots','Scatter color'],['shade','Shade jitter']],value:'dots'},
  {k:'c',label:'Color',type:'color',value:color},
  {k:'amt',label:'Amount %',type:'range',min:1,max:100,value:15},
  {k:'keep',label:'Only existing pixels',type:'check',value:true},
  {label:'Reroll',type:'button',onclick:function(){rseed=Math.floor(Math.random()*1e6)}}
],function(img,p,R){
  var rnd=rand(rseed),C=rgbOf(p.c),D=img.data;
  for(var i=0;i<D.length;i+=4){
    var r=rnd();if(p.keep&&D[i+3]<128)continue;
    if(p.mode==='dots'){if(r*100<p.amt){D[i]=C[0];D[i+1]=C[1];D[i+2]=C[2];D[i+3]=255}}
    else{var s=Math.round((rnd()-.5)*2.55*p.amt);for(var j=0;j<3;j++)D[i+j]=Math.min(255,Math.max(0,D[i+j]+s))}
  }})};
$('fxBlur').onclick=function(){fxRun('Blur',[{k:'r',label:'Radius',type:'range',min:1,max:4,value:1}],function(img,p,R){
  var D=img.data,S=new Uint8ClampedArray(D),W=R.w,H=R.h,r=p.r;
  for(var y=0;y<H;y++)for(var x=0;x<W;x++){
    var i=(y*W+x)*4;if(S[i+3]<128)continue;
    var s=[0,0,0],n=0;
    for(var v=-r;v<=r;v++)for(var u=-r;u<=r;u++){
      var X=x+u,Y=y+v;if(X<0||Y<0||X>=W||Y>=H)continue;
      var k=(Y*W+X)*4,a=S[k+3];if(a<128)continue;
      s[0]+=S[k];s[1]+=S[k+1];s[2]+=S[k+2];n++;
    }
    for(var j=0;j<3;j++)D[i+j]=s[j]/n;
  }})};
function toHsl(r,g,b){r/=255;g/=255;b/=255;var M=Math.max(r,g,b),m=Math.min(r,g,b),l=(M+m)/2,h=0,s=0,d=M-m;
  if(d){s=d/(1-Math.abs(2*l-1));h=M===r?((g-b)/d+6)%6:M===g?(b-r)/d+2:(r-g)/d+4}return [h*60,s,l]}
function fromHsl(h,s,l){var c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2,q=[[c,x,0],[x,c,0],[0,c,x],[0,x,c],[x,0,c],[c,0,x]][Math.floor(h/60)%6];
  return q.map(function(v){return Math.round((v+m)*255)})}
$('fxAdj').onclick=function(){fxRun('Adjust colors',[
  {k:'h',label:'Hue',type:'range',min:-180,max:180,value:0},{k:'s',label:'Saturation',type:'range',min:-100,max:100,value:0},
  {k:'l',label:'Brightness',type:'range',min:-100,max:100,value:0},{k:'inv',label:'Invert',type:'check',value:false}
],function(img,p){
  var D=img.data;
  for(var i=0;i<D.length;i+=4){
    if(!D[i+3])continue;
    var c=toHsl(D[i],D[i+1],D[i+2]);
    c[0]=(c[0]+p.h+360)%360;c[1]=Math.min(1,Math.max(0,c[1]+p.s/100));c[2]=Math.min(1,Math.max(0,c[2]+p.l/200));
    c=fromHsl(c[0],c[1],c[2]);
    for(var j=0;j<3;j++)D[i+j]=p.inv?255-c[j]:c[j];
  }})};
