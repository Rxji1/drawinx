// Show or hide the color sidebar (palette and picker). Remembered between visits.
(function(){
  var hidden=false,b=document.createElement('button');
  try{hidden=localStorage.getItem('pixel-nocol')==='1'}catch(e){}
  var art='########/#.#....#/###....#/#.#....#/###....#/#.#....#/###....#/########';
  b.id='colbar';b.type='button';
  $('zin').parentNode.insertBefore(b,$('zin').nextSibling);
  ACT.colbar=['',art];
  function apply(){
    document.body.classList.toggle('nocol',hidden);
    b.className=hidden?'':'on';b.setAttribute('aria-pressed',!hidden);
    ACT.colbar[0]=(hidden?'Show':'Hide')+' color panel (K)';
    paintBar();fit();
  }
  b.onclick=function(){hidden=!hidden;try{localStorage.setItem('pixel-nocol',hidden?'1':'0')}catch(e){}apply()};
  document.addEventListener('keydown',function(e){
    if(e.key.toLowerCase()!=='k'||e.ctrlKey||e.metaKey||e.altKey||/^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]'))return;
    b.click();
  });
  GUIDE[0][1].push(['Hide the color panel','The panel button beside zoom in the top bar, or press K.']);
  apply();
})();
