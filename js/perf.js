// Loaded last: many render() calls within one screen frame become a single redraw.
(function(){
  var paintNow=render,queued=0;
  render=function(){
    if(!queued)queued=requestAnimationFrame(function(){queued=0;paintNow()});
  };
  window.paintNow=paintNow;
})();
