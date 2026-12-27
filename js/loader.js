// Loading screen: shown from the first paint until the interface and saved sprite are ready.
(function(){
  var MIN=800,MAX=10000,t0=Date.now(),waiting=[],done=false,loaded=false;
  var box=document.getElementById('loader');
  // Keys pressed while loading must not reach the editor underneath.
  function block(e){e.stopImmediatePropagation()}
  window.addEventListener('keydown',block,true);
  window.addEventListener('load',function(){loaded=true});
  // Run fn once the loading screen is gone (dialogs would otherwise open on top of it).
  window.whenLoaded=function(fn){if(done)fn();else waiting.push(fn)};
  function finish(){
    done=true;window.removeEventListener('keydown',block,true);
    box.parentNode.removeChild(box);
    waiting.forEach(function(fn){fn()});
  }
  (function check(){
    var age=Date.now()-t0,ok=loaded&&typeof ready!=='undefined'&&ready;
    // MAX: never stay stuck, for example when the autosave cannot be read or a font never arrives.
    if(age>=MAX||(age>=MIN&&(ok||(loaded&&age>=3000))))finish();
    else setTimeout(check,100);
  })();
})();
