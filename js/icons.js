function draw(b,art,label){
  var c=document.createElement('canvas');c.width=c.height=8;var x=c.getContext('2d');
  x.fillStyle=getComputedStyle(b).color;
  art.split('/').forEach(function(row,j){for(var i=0;i<8;i++)if(row[i]==='#')x.fillRect(i,j,1,1)});
  b.textContent='';b.appendChild(c);b.title=label;b.setAttribute('aria-label',label);
}
function icon(b,name){draw(b,ICONS[name],name+' ('+KEYS[name]+')')}
var ACT={addL:['New layer (Shift+N)','####..../#......./#..#..../#.###.../...#..##/.....###/...#####/...####.'],
delL:['Delete layer','####..../#......./#......./#.###.../......##/.....###/...#####/...####.'],
add:['New frame (N)','######../#....#../#....#../#....#../#....#.#/######.#/.....###/......#.'],
del:['Delete frame','######../#....#../#....#../#....#../#....#../######../.....###/........'],
onion:['Onion skin (O)','...##.../...#..../..####../.#.##.#./#.#..#.#/#.#..#.#/.#.##.#./..####..'],
play:['Play (Space)','.#....../.###..../.#####../.######./.#####../.###..../.#....../........'],
stop:['Stop (Space)','......../.######./.######./.######./.######./.######./.######./........'],
png:['Export PNG','...##.../...##.../...##.../.######./..####../...##.../#......#/########'],
sheet:['Export sprite sheet','########/#..#...#/#..#...#/########/########/#..#...#/#..#...#/########'],
nav:['Show layers (H)','...##.../.######./########/.######./#..##..#/###..###/..####../...##...'],
keys:['Shortcuts (?)','..####../.##..##./.....##./....##../...##.../...##.../......../...##...'],
mirror:['Mirror (X)','...##.../.#....#./##.##.##/###..###/##.##.##/.#....#./...##.../........'],
zout:['Zoom out (Shift+Z)','.####.../#....#../#....#../#.##.#../#....#../.####.../.....##./......##'],
zin:['Zoom in (Z)','.####.../#....#../#.#..#../####.#../#.#..#../.####.../.....##./......##'],
saveFile:['Save project (Ctrl+S)','#######./#.###.##/#.###..#/#......#/#.####.#/#.#..#.#/#.####.#/########'],
openFile:['Open project (Ctrl+O)','......../###...../#..####./#......#/#.######/##.....#/#.....#./#######.']};
function paintBar(){Object.keys(ACT).forEach(function(id){if(id==='stop')return;var k=id==='play'&&timer?'stop':id;draw($(id),ACT[k][1],ACT[k][0])})}
function paintIcons(){paintBar();Array.prototype.forEach.call($('tools').children,function(b){icon(b,b.dataset.name)})}
