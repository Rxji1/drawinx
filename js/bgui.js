(function(){
  var s=$('bgSel');
  Object.keys(BGS).forEach(function(k){s.add(new Option(BGS[k][0],k))});
  s.onchange=function(){bgKey=this.value;try{localStorage.setItem('pixel-bg',bgKey)}catch(e){}bgApply()};
  $('bgCol').oninput=function(){bgCustom=this.value;try{localStorage.setItem('pixel-bg-custom',bgCustom)}catch(e){}bgApply()};
  bgApply();
})();
