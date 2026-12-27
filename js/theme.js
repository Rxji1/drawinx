// Application themes. Loaded in <head> so the saved theme is applied before the page paints.
var THEMES={
  auto:['Auto (system)'],
  sage:['Sage','light','#dfe3da','#eef0ea','#b7beb3','#3e4a46','#c5ccc2','#a9c3b5','#24332d','#e4aaa2','#b3392f'],
  classic:['Classic','light','#d3cbbe','#fffbf0','#968b82','#1b1a1f','#655561','#7d929e','#ffffff','#e0a39b','#a8322a'],
  sand:['Sand','light','#ece4d3','#f7f1e4','#c7bba3','#4a4130','#d6cbb2','#c9b27a','#33290f','#e0a58f','#a8322a'],
  rose:['Rose','light','#efdfe0','#fbf1f1','#cfb3b6','#5a3d44','#dcc3c6','#e3a6b4','#4a2630','#e8a49c','#b3392f'],
  ocean:['Ocean','light','#d9e6ea','#eaf3f5','#a9c0c8','#1f3b47','#bdd3da','#7fb5c7','#0f2a35','#e2a39b','#b3392f'],
  slate:['Slate (dark)','dark','#333a3d','#3f474a','#272d30','#cfd6d0','#262b2e','#56736a','#eef3ee','#8a4a46','#ff9d92'],
  midnight:['Midnight (dark)','dark','#232a3b','#2f3850','#171c29','#d6def2','#151a26','#4f6fc4','#ffffff','#8a4458','#ff9aa8'],
  mint:['Mint','light','#d5e8dc','#ecf6ef','#a5c3b1','#22443a','#bcd8c8','#6fbf9b','#0c2b1f','#e8a69c','#a8322a'],
  lavender:['Lavender','light','#e3ddef','#f4f0fa','#bbb1d1','#3b3357','#cfc7e2','#a996d6','#1f163d','#e6a3ac','#a8323f'],
  peach:['Peach','light','#f6ddcb','#fdefe4','#d9b39a','#57352a','#eac7b0','#f09a78','#3d1a0e','#e8918a','#a12a22'],
  forest:['Forest (dark)','dark','#2a3a2e','#384c3d','#1c2820','#dbe7d3','#18221b','#5f8a4c','#0b1406','#8a4a40','#ffa393'],
  plum:['Plum (dark)','dark','#3a2a40','#4b3752','#281c2d','#f0ddf2','#211725','#a4569c','#ffffff','#8f3f55','#ff9fb0'],
  handheld:['Handheld (dark)','dark','#1f3a1f','#2d502a','#112411','#c6e26a','#0f200f','#9bbc0f','#0f260f','#7a4a2a','#ffb08a'],
  contrast:['High contrast','dark','#111111','#333333','#8a8a8a','#ffffff','#000000','#ffd400','#000000','#ff5a5a','#ff8a8a']
},themeKey='auto',CUSTOM_DEFAULT={face:'#dfe3da',ink:'#24332d',work:'#c5ccc2',sel:'#a9c3b5'};
function themeLum(h){
  var c=[1,3,5].map(function(i){var v=parseInt(h.slice(i,i+2),16)/255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)});
  return .2126*c[0]+.7152*c[1]+.0722*c[2];
}
function themeContrast(a,b){var x=themeLum(a),y=themeLum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
// A full theme from the four colors the user picks.
function themeBuild(c){
  function mix(a,b,t){return '#'+[1,3,5].map(function(i){return ('0'+Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+parseInt(b.slice(i,i+2),16)*t).toString(16)).slice(-2)}).join('')}
  var dark=themeLum(c.face)<.18;
  return ['Custom',dark?'dark':'light',c.face,mix(c.face,'#ffffff',dark?.1:.5),mix(c.face,'#000000',.22),c.ink,c.work,c.sel,
    themeContrast(c.sel,'#111111')>themeContrast(c.sel,'#ffffff')?'#111111':'#ffffff',dark?'#8a4a46':'#e4aaa2',dark?'#ff9d92':'#a8322a'];
}
function themeCustom(){
  var c={};
  try{c=JSON.parse(localStorage.getItem('pixel-theme-custom'))||{}}catch(e){}
  Object.keys(CUSTOM_DEFAULT).forEach(function(k){if(!/^#[0-9a-f]{6}$/i.test(c[k]))c[k]=CUSTOM_DEFAULT[k]});
  return c;
}
THEMES.custom=themeBuild(themeCustom());
(function(){
  try{themeKey=localStorage.getItem('pixel-theme')||'auto'}catch(e){}
  if(!THEMES[themeKey])themeKey='auto';
  var st=document.createElement('style');document.head.appendChild(st);
  window.themeStyles=function(){
    var css='';
    Object.keys(THEMES).forEach(function(k){
      var t=THEMES[k];if(!t[1])return;
      css+='html[data-theme="'+k+'"]{color-scheme:'+t[1]+';--face:'+t[2]+';--light:'+t[3]+';--shade:'+t[4]+';--ink:'+t[5]+';--work:'+t[6]+';--sel:'+t[7]+';--seltx:'+t[8]+';--danger:'+t[9]+';--err:'+t[10]+'}\n';
    });
    st.textContent=css;
  };
  themeStyles();
  // Browser and installed-app title bars follow the theme. Auto reads the colors from style.css.
  var meta=document.querySelector('meta[name="theme-color"]'),dark=window.matchMedia&&matchMedia('(prefers-color-scheme:dark)');
  function paintBar(){
    var t=THEMES[themeKey];
    if(meta)meta.content=t[2]||(dark&&dark.matches?'#333a3d':'#dfe3da');
  }
  if(dark&&dark.addEventListener)dark.addEventListener('change',paintBar);
  window.themeApply=function(k){
    themeKey=k;
    if(k==='auto')document.documentElement.removeAttribute('data-theme');else document.documentElement.setAttribute('data-theme',k);
    try{localStorage.setItem('pixel-theme',k)}catch(e){}
    paintBar();
  };
  themeApply(themeKey);
})();
