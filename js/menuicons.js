// One-color 8x8 pixel icons for the dropdown menus. The name stays as the tooltip and screen-reader label.
(function(){
  var ART={
    View:'......../......../..####../.#.##.#./#..##..#/.#....#./..####../........',
    Edit:'#......#/.#....#./..#..#../...##.../...##.../###..###/#.#..#.#/###..###',
    Effects:'..#...../.###..../..#...#./.....###/......#./..#...../.###..../..#.....',
    Color:'..####../.#....#./#.#..#.#/#......#/#.#..###/#....#../.#...#../..###...',
    Draw:'......##/.....###/....###./...##.../.###..../####..../###...../#.......',
    Export:'...##.../..####../.######./...##.../...##.../#......#/#......#/########',
    Sprite:'..####../..#..#../..####../...##.../.######./#.####.#/..#..#../.##..##.',
    Layer:'...##.../.##..##./#......#/.##..##./#..##..#/.##..##./...##.../........',
    Frame:'########/#.#..#.#/########/#......#/#......#/########/#.#..#.#/########'
  };
  Array.prototype.forEach.call(document.querySelectorAll('.bar details'),function(d){
    var s=d.firstChild,name=s.textContent,art=ART[name];if(!art)return;
    var c=document.createElement('canvas'),x=c.getContext('2d');c.width=c.height=8;
    art.split('/').forEach(function(row,j){for(var i=0;i<8;i++)if(row[i]==='#')x.fillRect(i,j,1,1)});
    // Used as a mask, so the icon follows the theme and the open-menu color like the menu text did.
    var icon=document.createElement('span'),url='url('+c.toDataURL()+')';
    icon.style.cssText='display:block;width:16px;height:16px;margin:5px 4px;background:currentColor;image-rendering:pixelated';
    ['-webkit-mask','mask'].forEach(function(m){icon.style.setProperty(m+'-image',url);icon.style.setProperty(m+'-size','16px 16px')});
    d.dataset.name=name;s.textContent='';s.appendChild(icon);s.title=name;s.setAttribute('aria-label',name+' menu');
  });
})();
