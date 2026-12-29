// Stray pixel finder and a grouped Color menu. Written for Chrome 76.
(function(){
  var on=false,pad=document.createElement('canvas'),render0=render;
  function strays(){
    pad.width=CW;pad.height=CH;var x=pad.getContext('2d');paint(x,cur,1);
    var p=new Uint32Array(x.getImageData(0,0,CW,CH).data.buffer),out=[];
    for(var y=0;y<CH;y++)for(var i=0;i<CW;i++){
      var c=p[y*CW+i];if(!(c>>>24))continue;
      var alone=true;
      for(var b=Math.max(0,y-1);alone&&b<=Math.min(CH-1,y+1);b++)for(var a=Math.max(0,i-1);a<=Math.min(CW-1,i+1);a++)if((a!==i||b!==y)&&p[b*CW+a]===c){alone=false;break}
      if(alone)out.push([i,y]);
    }
    return out;
  }
  render=function(){
    render0();
    if(!on||timer)return;
    var list=strays(),t=Math.max(2,Math.round(view.width/(view.clientWidth||view.width)*2));
    list.forEach(function(q){
      g.lineWidth=t*2;g.strokeStyle='#fff';g.strokeRect(q[0]*S,q[1]*S,S,S);
      g.lineWidth=t;g.strokeStyle='#ff00ff';g.strokeRect(q[0]*S,q[1]*S,S,S);
    });
    $('status').textContent=list.length+' stray pixel'+(list.length===1?'':'s');
  };
  kit.add('gridB','Find stray pixels',function(){on=!on;this.className=on?'on':'';render()});
  GUIDE.push(['Stray pixels',[['Find stray pixels','View menu: outlines pixels with no neighbor of the same color. Some, like eye shine, may be on purpose.']]]);
  window.addEventListener('load',function(){
    var menu=$('addC').parentNode,all=Array.prototype.slice.call(menu.children);
    function find(text){return all.filter(function(e){return e.textContent===text})[0]}
    [['Colors',['Shade ramp...','Replace color','Edit swatch...','Name this color...']],
     ['Palette',['Save color','Remove color','Sort by hue','Sort by brightness','Lock to palette','Import palette...','Export palette']]].forEach(function(group){
      var head=document.createElement('div');head.className='mhead';head.textContent=group[0];menu.appendChild(head);
      group[1].forEach(function(text){var e=find(text);if(e)menu.appendChild(e)});
    });
    all.forEach(function(e){if(['Colors','Palette'].indexOf(e.textContent)<0&&menu.children[0]===e&&!e.className){menu.appendChild(e)}});
  });
})();
