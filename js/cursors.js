(function(){
  // hotspot = the pixel of the cursor that does the painting
  var HOT={Pencil:[1,22],Eraser:[4,22],Fill:[23,17],Picker:[1,22]},made={};
  function make(name){
    var c=document.createElement('canvas');c.width=c.height=26;var x=c.getContext('2d'),rows=ICONS[name].split('/');
    function stamp(dx,dy,col){x.fillStyle=col;rows.forEach(function(r,j){for(var i=0;i<8;i++)if(r[i]==='#')x.fillRect(1+dx+i*3,1+dy+j*3,3,3)})}
    [[-1,0],[1,0],[0,-1],[0,1],[-1,-1],[1,1],[-1,1],[1,-1]].forEach(function(o){stamp(o[0],o[1],'#fff')});
    stamp(0,0,'#000');
    return 'url('+c.toDataURL()+') '+HOT[name].join(' ')+', crosshair';
  }
  function set(){view.style.cursor=timer?'default':tool==='Pan'?'grab':HOT[tool]?made[tool]||(made[tool]=make(tool)):'crosshair'}
  var draw0=ui;ui=function(){draw0();set()};
  view.addEventListener('pointerdown',function(){if(tool==='Pan')view.style.cursor='grabbing'});
  view.addEventListener('pointerup',set);
  set();
})();
// no browser right-click menu anywhere in the editor
document.addEventListener('contextmenu',function(e){e.preventDefault()});
