// Keep the selection from lingering: it only lives while you are using Select (or Pan, to look around).
(function(){
  var last={tool:tool,cur:cur,layer:layer},ui0=ui;
  ui=function(){
    if(sel&&(tool!==last.tool&&tool!=='Select'&&tool!=='Pan'&&tool!=='Wand'||cur!==last.cur||layer!==last.layer))sel=null;
    last={tool:tool,cur:cur,layer:layer};ui0();
  };
  // drawing with another tool, anywhere, drops the selection first
  $('wrap').addEventListener('pointerdown',function(e){
    if(sel&&e.target===view&&e.button===0&&!timer&&tool!=='Select'&&tool!=='Pan'&&tool!=='Wand'){sel=null;render()}
  },true);
  // a plain click on the canvas with Select just deselects
  view.addEventListener('pointerup',function(){
    if(tool==='Select'&&sel&&sel.w===1&&sel.h===1&&!sel.f){sel=null;render()}
  });
})();
