// Canvas background (view only, never exported). Remembered between visits.
var BGS={
  checker:['Checkered',['#c4c4cc','#e4e4ea'],'#e4e4ea'],
  dchecker:['Dark checkered',['#2b2b36','#3b3b48'],'#2b2b36'],
  light:['Light gray',['#e4e4ea'],'#e4e4ea'],
  mid:['Mid gray',['#8a8a96'],'#8a8a96'],
  dark:['Dark gray',['#2b2b36'],'#2b2b36'],
  black:['Black',['#000000'],'#000000'],
  white:['White',['#ffffff'],'#ffffff'],
  green:['Green',['#3fa34d'],'#3fa34d'],
  magenta:['Magenta',['#ff00ff'],'#ff00ff'],
  custom:['Custom...',null,null]
},bgKey='checker',bgCustom='#5b6ee1';
try{bgKey=localStorage.getItem('pixel-bg')||bgKey;bgCustom=localStorage.getItem('pixel-bg-custom')||bgCustom}catch(e){}
if(!BGS[bgKey])bgKey='checker';
function bgColors(){return bgKey==='custom'?[bgCustom]:BGS[bgKey][1]}
function bgPaint(g,S){
  var c=bgColors();
  if(c.length===1){g.fillStyle=c[0];g.fillRect(0,0,S*CW,S*CH);return}
  // Like Aseprite: each square covers 16x16 canvas pixels. Sprites 16px or smaller use 1px squares, or the backdrop would be one flat color.
  var n=Math.max(CW,CH)>bgCell?bgCell:1;
  var key=c.join()+'|'+S+'|'+CW+'x'+CH+'|'+n;
  if(bgKeyed!==key){
    bgKeyed=key;bgTile.width=S*CW;bgTile.height=S*CH;var t=bgTile.getContext('2d');
    for(var y=0;y<CH;y+=n)for(var x=0;x<CW;x+=n){t.fillStyle=c[(x/n+y/n+1)%2];t.fillRect(x*S,y*S,n*S,n*S)}
  }
  g.drawImage(bgTile,0,0);
}
var bgCell=16;try{bgCell=+localStorage.getItem('pixel-bg-cell')||16}catch(e){}
var bgTile=document.createElement('canvas'),bgKeyed='';
function bgGrid(){
  var h=bgColors()[0],v=[1,3,5].map(function(i){return parseInt(h.slice(i,i+2),16)}),lum=.3*v[0]+.59*v[1]+.11*v[2];
  return lum<110?'rgba(255,255,255,.25)':'rgba(0,0,0,.2)';
}
function bgApply(){
  document.documentElement.style.setProperty('--bg',bgKey==='custom'?bgCustom:BGS[bgKey][2]);
  if($('bgSel')){$('bgSel').value=bgKey;$('bgCol').hidden=bgKey!=='custom';$('bgCol').value=bgCustom}
  if(typeof render==='function'&&typeof frames!=='undefined')render();
}
