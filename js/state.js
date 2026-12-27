var CW=32,CH=32,S=16;
var slices=[];
['fillRect','clearRect','drawImage','putImageData','fill','stroke'].forEach(function(name){
  var p=CanvasRenderingContext2D.prototype,real=p[name];
  p[name]=function(){this.canvas.ver=(this.canvas.ver|0)+1;return real.apply(this,arguments)};
});
var strokes=0;
function newTl(){return 't'+Math.random().toString(36).slice(2,10)}
var tlid=newTl();
var $=function(id){return document.getElementById(id)};
var view=$('view'),g=view.getContext('2d');
function blank(w,h){var c=document.createElement('canvas');c.width=w||CW;c.height=h||w||CH;c.getContext('2d',{willReadFrequently:true});return c}
function copy(c){var d=blank();d.getContext('2d').drawImage(c,0,0);d.hold=c.hold;d.link=c.link;if(c.synced===(c.ver|0))d.synced=d.ver|0;return d}
var tags=[],layers=[{name:'Layer 1',show:true}],layer=0,frames=[[blank()]],cur=0,tool='Pencil',color='#1d2b53',onion=false,timer=null,shown=0;
var sel=null,clip=null,drag0=null,undo=[],redo=[],start=null,last=null,before=null;

var axis={x:0,y:0},zoom=1,mirror=false,ready=false,pending=null,grab=null,KEYS={Rect:'R, Shift fills',Ellipse:'C, Shift fills',Pan:'P',Pencil:'B',Eraser:'E',Fill:'G',Line:'L',Picker:'I',Select:'M',Wand:'W',Undo:'Ctrl+Z',Redo:'Ctrl+Y'};
var ICONS={Wand:'.....#../....###./.....#../...#..../..#...../.#....../#......./........',Rect:'......../########/#......#/#......#/#......#/#......#/########/........',
Ellipse:'..####../.#....#./#......#/#......#/#......#/#......#/.#....#./..####..',
Pan:'...#..../.#.#.#../.#.#.#../.#.#.#.#/.#####.#/.#######/..#####./...###..',
Select:'##.##.##/#......#/......../#......#/#......#/......../#......#/##.##.##',
Pencil:'.....##./....####/...####./..####../.####.../####..../###...../##......',
Eraser:'...###../..#####./.######./#.####../##.##.../.##.#.../..###.../########',
Fill:'...#..../..###.../.#####../#######./.#####.#/..###..#/...#...#/........',
Line:'......##/.....###/....###./...###../..###.../.###..../###...../##......',
Picker:'.....###/....####/...#.##./..#..#../.#..#.../#..#..../#.#...../##......',
Undo:'......../..#...../.##...../######../.##...#./..#...#./......#./...###..',
Redo:'......../.....#../.....##./..######/.#...##./.#...#../.#....../..###...'};
