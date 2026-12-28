// Desktop comforts: shortcuts, trackpad, tooltips, collapsible bars, a sharp pixel grid and the menu guide.
(function(){
  var B=document.body;
  function typing(e){return /^(SELECT|INPUT|TEXTAREA)$/.test(e.target.tagName)||document.querySelector('dialog[open]')}
  // Layer and flip shortcuts. Captured first, so letter tools do not also react.
  window.addEventListener('keydown',function(e){
    if(B.classList.contains('mob')||typing(e)||e.altKey||start)return;
    var k=e.key.toLowerCase(),c=e.ctrlKey||e.metaKey,s=e.shiftKey,id=null;
    if(k==='f2'||(s&&!c&&k==='r'))id='ren';
    else if(c&&k==='e')id='merge';
    else if(c&&k==='j')id='dup';
    else if(c&&(k===']'||k==='}'))id='up';
    else if(c&&(k==='['||k==='{'))id='down';
    else if(s&&!c&&k==='h')id='flipH';
    else if(s&&!c&&k==='v')id='flipV';
    if(id){e.preventDefault();e.stopImmediatePropagation();$(id).click()}
  },true);

  // Trackpad: two fingers move the canvas, pinch (or Ctrl+scroll) zooms one step at a time.
  var sum=0,STEPS=[1,2,3,4,6,8];
  window.addEventListener('wheel',function(e){
    if(B.classList.contains('mob')||!e.target.closest('#wrap'))return;
    e.preventDefault();e.stopImmediatePropagation();
    var m=e.deltaMode===1?16:1;
    if(!e.ctrlKey){panBy(-e.deltaX*m,-e.deltaY*m);lines();return}
    sum+=e.deltaY*m;if(Math.abs(sum)<30)return;
    var up=sum<0,next=up?STEPS.filter(function(z){return z>zoom})[0]:STEPS.filter(function(z){return z<zoom}).pop();
    sum=0;if(next)setZoom(next,e.clientX,e.clientY);
  },{capture:true,passive:false});

  // Shortcuts in tooltips, added as the pointer reaches a button.
  var KEYS={Pencil:'B',Eraser:'E',Fill:'G',Line:'L',Rect:'R',Ellipse:'C',Picker:'I',Dither:'D',Move:'V',Text:'T',Pan:'P',Select:'M',Wand:'W',Shade:'J',Lasso:'Q',
    Undo:'Ctrl+Z',Redo:'Ctrl+Y','Zoom in':'Ctrl+=','Zoom out':'Ctrl+-','Reset zoom':'Ctrl+0','Add frame':'N',addL:'Shift+N',ren:'F2',merge:'Ctrl+E',dup:'Ctrl+J',
    up:'Ctrl+]',down:'Ctrl+[',flipH:'Shift+H',flipV:'Shift+V',saveFile:'Ctrl+S',openFile:'Ctrl+O',onion:'O',nav:'H'};
  document.addEventListener('mouseover',function(e){
    var b=e.target.closest('button');if(!b)return;
    var name=b.dataset.tool||b.title||b.textContent.trim(),key=KEYS[b.id]||KEYS[name];
    if(!key||b.title.indexOf('(')>=0)return;
    b.title=(b.title||name)+' ('+key+')';
  });

  // Each floating bar can be folded away; its button stays behind to bring it back.
  var BARS={fMenu:'Menu',fRight:'Actions',fTools:'Tools',fCol:'Color',fStrip:'Timeline'},shut={},tabs={};
  try{shut=JSON.parse(localStorage.getItem('pixel-shut'))||{}}catch(e){}
  Object.keys(BARS).forEach(function(id){
    var t=document.createElement('button');t.className='fold';t.type='button';B.appendChild(t);tabs[id]=t;
    t.onclick=function(){shut[id]=!shut[id];try{localStorage.setItem('pixel-shut',JSON.stringify(shut))}catch(e){}folds()};
  });
  function folds(){
    Object.keys(BARS).forEach(function(id){
      var t=tabs[id],el=$(id);B.classList.toggle('shut-'+id,!!shut[id]);
      t.textContent=shut[id]?BARS[id]:'\u2013';t.title=(shut[id]?'Show ':'Hide ')+BARS[id].toLowerCase()+' bar';
      t.hidden=!B.classList.contains('float')||B.classList.contains('clean');
      var s=t.style;s.left=s.right=s.top=s.bottom='';
      var low=id==='fStrip',right=id==='fRight'||id==='fCol';
      if(shut[id]){
        if(low){s.bottom='13px';s.left='50%'}
        else{s[right?'right':'left']='13px';s.top=(id==='fTools'||id==='fCol'?72:13)+'px'}
      }else{
        // Open bars carry the button on an outer corner.
        var r=el.getBoundingClientRect();if(!r.width){t.hidden=true;return}
        s.left=(right?r.left-9:r.right-9)+'px';s.top=r.top-9+'px';
      }
    });
  }

  // The grid is drawn at screen resolution. Drawn inside the small canvas, Windows scaling dropped lines.
  var over=document.createElement('canvas'),was='';over.id='gridOver';$('wrap').appendChild(over);
  function lines(){
    var w=view.clientWidth,h=view.clientHeight,d=window.devicePixelRatio||1,show=grid&&w/CW>=4;
    over.style.display=show?'block':'none';if(!show)return;
    over.style.left=view.offsetLeft+view.clientLeft+'px';over.style.top=view.offsetTop+view.clientTop+'px';
    var color=bgGrid(),key=[w,h,d,CW,CH,color].join();if(key===was)return;was=key;
    over.style.width=w+'px';over.style.height=h+'px';over.width=Math.round(w*d);over.height=Math.round(h*d);
    var x=over.getContext('2d'),t=Math.max(1,Math.floor(d));x.fillStyle=color;
    for(var i=1;i<CW;i++)x.fillRect(Math.round(i*over.width/CW),0,t,over.height);
    for(var j=1;j<CH;j++)x.fillRect(0,Math.round(j*over.height/CH),over.width,t);
  }
  var render0=render;render=function(){render0.apply(this,arguments);lines()};
  var fit0=fit;fit=function(){fit0();lines()};
  $('wrap').addEventListener('pointermove',function(){if(tool==='Pan')lines()});
  window.addEventListener('resize',lines);
  setInterval(function(){folds();lines()},250);
  document.addEventListener('click',function(){setTimeout(folds,20)});

  // Guide: every tool and menu command.
  function section(title,text){GUIDE.push([title,text.split('|').map(function(p){var i=p.indexOf(':');return [p.slice(0,i),p.slice(i+1)]})])}
  section('All tools','Pencil (B):Draws single pixels or a brush.|Eraser (E):Clears pixels.|Fill (G):Floods an area of one color.|Line (L):Drag a straight line.|Rect (R):Drag a rectangle; Shift fills.|Ellipse (C):Drag an ellipse; Shift fills.|Picker (I):Takes a color from the canvas.|Dither (D):Paints a checkerboard of two colors.|Move (V):Shifts the layer.|Text (T):Places pixel text.|Hand (P):Drags the view; double-click centers.|Select (M):Drag a box to move or copy.|Oval:Selects an oval area.|Wand (W):Selects touching pixels of one color.|Lasso (Q):Draw around an area to select it.|Shade (J):Steps pixels along a color ramp.|+ button:Adds or removes toolbar tools.');
  section('Menu: Sprite','New:Starts a new sprite.|Size:Changes canvas size.|Import PNG:Adds a picture as a layer.|Import sheet:Splits a one-row sheet into frames.|Import GIF:Opens a GIF as a new sprite.|GIF:Saves the animation.|Scale:Export enlargement.|FPS:Playback speed.');
  section('Menu: View','Theme:Picks the colors of the app.|Edit custom theme:Makes your own colors.|Background:What shows behind clear pixels.|Grid:Lines between pixels.|Phone layout:Switches to the touch layout.');
  section('Menu: Edit','Flip H (Shift+H):Mirrors left to right.|Flip V (Shift+V):Mirrors top to bottom.|Rotate:Turns 90 degrees.|Brush:Pencil and eraser size; [ and ] also work.|Invert selection:Selects everything else.|Expand, Contract:Grows or shrinks the selection.|Border selection:Keeps only a rim.|Scale, Rotate by angle, Skew:Transforms the selection.|Move all frames, layers:Makes Move affect them all.|Wrap drawing:Strokes continue on the opposite edge.|Smooth upscale:Enlarges with softer edges.|Select contents, outlines:Selects by the layer pixels.|Copy merged:Copies all visible layers.|Group, Ungroup:Organizes picked layers.');
  section('Menu: Effects and Color','Gradient:Blends two colors.|Outline:Adds a border.|Randomizer:Adds texture.|Blur:Softens shading.|Adjust colors:Hue, saturation, brightness.|Save, Remove color:Edits your palette.|Replace color:Swaps one color everywhere.|Import, Export palette:Loads or saves colors.|Edit swatch, Hex color:Sets an exact color.|Sort by hue:Orders swatches.|Lock to palette:Limits drawing to it.|Palette from sprite or image:Collects colors.|Grayscale mode:Previews values.|Convert to palette:Maps art to the palette.');
  section('Menu: Draw','Mirror modes and axis:Draws symmetrically.|Pixel-perfect:Removes doubled corners.|Ink:How paint combines.|Tiled preview:Shows the sprite repeating.|Reference image:A picture to trace.|Brush from selection:Stamps what you selected.|Contiguous:Fill and Wand stay in touching areas.|Lock alpha:Paints only over existing pixels.|Brush effects:Changes how the brush lays paint.');
  section('Menu: Layer and Frame','Opacity and blend:How a layer mixes.|Rename (F2 or Shift+R):Names the layer.|Copy (Ctrl+J):Duplicates it.|Up, Down (Ctrl+] and Ctrl+[):Reorders layers.|Merge down (Ctrl+E):Joins with the layer below.|Hold and Frame duration:Time on screen.|Tags:Name and play frame ranges.|Frame left, right:Reorders frames.|Onion next:Shows the following frame.|Link, Unlink cel:Shares one drawing between frames.');
  section('Menu: Export','Scale sprite:Resizes the artwork.|Crop, Trim:Cuts the canvas down.|Slices:Marks regions for export.|Export JSON, PNG, sprite sheet:Saves files.|Timelapse:Saves or deletes the drawing recording.');
  folds();render();
})();
