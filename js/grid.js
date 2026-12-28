// Timeline: cel grid with icon buttons, tags above frame numbers and a lock per layer.
(function(){
  var LOCK='..####../.#....#./.#....#./########/###..###/###..###/########/........',
      OPEN='..####../.#....../.#....../########/###..###/###..###/########/........';
  var ART={addL:['######../......../######../......../###...#./.....###/......#./........','Add layer'],
    delL:['######../......../######../......../###...../.....###/......../........','Delete layer'],
    dupL:['######../#....#../#.######/#.#....#/###....#/..#....#/..######/........','Copy layer'],
    add:['######../#....#../#....#../#....#../#....#../######.#/.....###/......#.','Add frame'],
    del:['######../#....#../#....#../#....#../#....#../######../.....###/........','Delete frame'],
    dupF:['#####.../#...#.../#.#####./#.#...#./###...#./..#...#./..#####./........','Copy frame'],
    onion:['...#..../..###.../.#.#.#../#..#..#./#..#..#./.#.#.#../..###.../........','Onion skin'],
    play:['.#....../.##...../.###..../.####.../.###..../.##...../.#....../........','Play']};
  var STOP='......../.#####../.#####../.#####../.#####../.#####../......../........';
  Object.keys(ART).forEach(function(id){if($(id))draw($(id),ART[id][0],ART[id][1])});
  // Other code writes "Play" or "Stop" as text; turn it back into an icon.
  new MutationObserver(function(){
    var t=$('play').textContent;if(t)draw($('play'),/stop|pause/i.test(t)?STOP:ART.play[0],t);
  }).observe($('play'),{childList:true});
  function jump(by,art,label,pick){
    var b=document.createElement('button');$('play').parentNode.insertBefore(b,by);draw(b,art,label);
    b.onclick=function(){stop();cur=pick();ui()};
  }
  jump($('play'),'#....#../#...##../#..###../#.####../#..###../#...##../#....#../........','First frame',function(){return 0});
  jump($('play').nextSibling,'#....#../##...#../###..#../####.#../###..#../##...#../#....#../........','Last frame',function(){return frames.length-1});

  function filled(c){var d=c.getContext('2d').getImageData(0,0,CW,CH).data;for(var i=3;i<d.length;i+=4)if(d[i])return true;return false}
  var ui0=ui;ui=function(){
    ui0();
    var t=$('grid').querySelector('table');if(!t||!t.rows.length)return;
    var tagged=t.rows[1]&&t.rows[1].querySelector('.tagcell'),first=tagged?2:1;
    for(var n=layers.length-1,r=first;n>=0;n--,r++)(function(n,row){
      if(!row)return;
      frames.forEach(function(f,i){
        var b=row.cells[i+1].firstChild;b.textContent=filled(f[n])?'\u25cf':'';
      });
      var th=row.cells[0],lock=document.createElement('button');lock.className='lock';
      th.insertBefore(lock,th.children[1]);
      draw(lock,layers[n].locked?LOCK:OPEN,(layers[n].locked?'Unlock ':'Lock ')+layers[n].name);
      if(layers[n].locked)lock.className='lock on';
      lock.onclick=function(){layers[n].locked=!layers[n].locked;ui()};
    })(n,t.rows[r]);
    if(tagged){t.className='tagged';t.rows[0].parentNode.insertBefore(t.rows[1],t.rows[0]);t.rows[0].cells[0].textContent='Tags'}
  };
  // A locked layer cannot be changed from the canvas.
  window.addEventListener('pointerdown',function(e){
    if(e.target!==view||!layers[layer].locked||e.altKey||e.ctrlKey||e.metaKey||/^(Picker|Pan|Select|Wand|Lasso)$/.test(tool))return;
    e.preventDefault();e.stopImmediatePropagation();$('status').textContent=layers[layer].name+' is locked';
  },true);
  // Keyboard and menu edits respect the lock too.
  function locked(n){var l=layers[n===undefined?layer:n];if(!l||!l.locked)return false;$('status').textContent=l.name+' is locked';return true}
  var nudge0=nudge,clear0=clearSel,paste0=paste;
  nudge=function(x,y){if(!locked())return nudge0(x,y)};
  clearSel=function(){if(!locked())return clear0()};
  paste=function(){if(!locked())return paste0()};
  var EDITS=/^(flipH|flipV|rot|fxGrad|fxOut|fxRand|fxBlur|fxAdj|rep|merge|delL)$/;
  window.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('button');
    if(!b||!EDITS.test(b.id))return;
    if(locked()||(b.id==='merge'&&locked(layer-1))){e.preventDefault();e.stopImmediatePropagation()}
  },true);
  ui();
})();
