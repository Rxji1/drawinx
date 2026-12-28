// In-app guide, hint lines for effect panels, and tooltips for menu items.
var GUIDE=[
['Drawing tools',[
 ['Pencil (B)','Draws single pixels. Hold and drag for strokes. Brush size is under Edit.'],
 ['Eraser (E)','Clears pixels back to transparent.'],
 ['Fill (G)','Floods a connected area of the same color with your current color.'],
 ['Line (L)','Drag to draw a straight line.'],
 ['Rectangle (R) / Ellipse (C)','Drag to draw an outline. Hold Shift to fill the shape.'],
 ['Picker (I)','Click a pixel to take its color from the current layer.'],
 ['Select (M)','Drag a box, then drag inside it to move those pixels. Click elsewhere or press Esc to deselect.'],
 ['Pan (P)','Drag to move the view when zoomed in. Pan keeps your selection.']]],
['Top bar',[
 ['PNG','Downloads the current frame as an image, at the Export scale (Sprite menu).'],
 ['Sheet','Downloads every frame side by side as one sprite sheet.'],
 ['Layers','Shows or hides the layers and frames table.'],
 ['Keys','Lists the keyboard shortcuts.'],
 ['Mirror (X)','Draws a mirrored copy on the other side, for symmetrical sprites.'],
 ['Zoom - / +','Zoom the canvas. Keyboard: Z, Shift+Z, or Ctrl with = / - / 0.'],
 ['Save / Open','Saves the current sprite, with its layers and frames, to a file, or opens a saved one in a new tab. To back up several sprites, save each tab.']]],
['Sprite menu',[
 ['New','Opens a new sprite in its own tab at the size you choose. Your other sprites stay open.'],
 ['Size','Canvas size: 16, 32, 64 or a custom width and height from 1 to 512 each. Shrinking crops the right and bottom.'],
 ['Import PNG','Adds an image as a new layer. Anything bigger than the canvas is cropped.'],
 ['Import sheet','Splits a PNG made of one row of square frames into new frames.'],
 ['GIF','Exports your animation as a GIF using the FPS and Hold settings.'],
 ['Export','Scale for PNG, sheet and GIF exports: 1x, 4x or 8x.'],
 ['FPS','Playback speed in frames per second.']]],
['View and Edit menus',[
 ['Theme','Changes the colors of the whole app: Sage, Classic, Sand, Rose, Ocean, Mint, Lavender, Peach, Slate, Midnight, Forest, Plum, Handheld, High contrast or Custom. Auto follows your device\u2019s light or dark setting. The title bar of the installed app, and the address bar in some mobile browsers, match the theme.'],
 ['Edit custom theme','Pick your own colors for panels, text, canvas area and highlight, with a live preview. Saved in this browser.'],
 ['Background','Changes what you see behind the sprite. Dark options help white pixels stand out. Exports stay transparent.'],
 ['Grid','Shows lines between pixels.'],
 ['Flip H / Flip V','Mirrors the selection, or the whole layer, left-right or up-down.'],
 ['Rotate','Turns the selection or layer 90 degrees clockwise.'],
 ['Brush','Pencil and eraser size, 1 to 4 pixels.']]],
['Effects menu',[
 ['Gradient','Blends two colors across the sprite with a direction, shade count and optional dither.'],
 ['Outline','Adds a one-pixel border around the sprite in the color you choose.'],
 ['Randomizer','Scatters random dots of your color, or randomly lightens and darkens pixels. Reroll for a new pattern.'],
 ['Blur','Softly blends neighboring colors on the sprite while keeping its edges sharp.'],
 ['Adjust colors','Shifts hue, saturation and brightness, or inverts colors.'],
 ['How they work','Effects apply to your selection, or the whole layer if nothing is selected. You get a live preview, then Apply or Cancel.']]],
['Layer menu',[
 ['Rename layer','Gives the current layer a new name.'],
 ['Copy layer','Duplicates the current layer in every frame.'],
 ['Layer up / down','Moves the current layer above or below its neighbor.'],
 ['Merge down','Combines the current layer into the one below it. Both must be visible.']]],
['Frame menu',[
 ['Hold','Keeps this frame on screen for 1 to 4 beats during playback and in GIFs.'],
 ['Frame left / right','Moves the current frame earlier or later in the animation.']]],
['Color menu',[
 ['Save color','Adds your current color to the palette so you can reuse it.'],
 ['Remove color','Deletes the current color from your saved colors.'],
 ['Replace color','Choose a new color, press this, then tap a color on the canvas to swap it everywhere in every frame.']]],
['Layers and frames table',[
 ['Rows and columns','Each row is a layer and each column is a frame. Click a preview to jump to that layer and frame.'],
 ['Eye','Shows or hides a layer. Painting on a hidden layer won\u2019t be visible.'],
 ['+ / - Layer, + / - Frame','Add or remove layers and frames.'],
 ['Onion','Shows the previous frame faintly so you can line up movement.'],
 ['Play','Plays the animation. Drawing is paused while it plays.']]]
];
var HINTS={
 'Gradient':'Blends two colors across the area. Dither gives the checkerboard pixel-art look.',
 'Outline':'Adds a one-pixel border around the sprite.',
 'Randomizer':'Adds texture with random dots or random light and dark shifts.',
 'Blur':'Softens shading by blending neighboring colors. Edges stay sharp.',
 'Adjust colors':'Shift hue, saturation and brightness, or invert the colors.'
};
(function(){
  var TIPS={newP:'Start a new project',imp:'Add a PNG as a new layer',impS:'Split a one-row sheet into frames',gif:'Export the animation as a GIF',
   gridB:'Show or hide pixel grid',flipH:'Flip left-right',flipV:'Flip up-down',rot:'Rotate 90 degrees',
   fxGrad:'Blend two colors across the sprite',fxOut:'Add a border around the sprite',fxRand:'Add random texture',fxBlur:'Soften shading',fxAdj:'Hue, saturation, brightness, invert',
   ren:'Rename the current layer',dup:'Duplicate the current layer',up:'Move layer up',down:'Move layer down',merge:'Merge into the layer below',
   fl:'Move frame earlier',fr:'Move frame later',addC:'Save current color to your palette',delC:'Remove current color from your palette',rep:'Swap one color for another everywhere',
   bgSel:'Background behind the sprite (view only)',size:'Canvas size',fps:'Playback speed',scale:'Export scale',brush:'Pencil and eraser size',hold:'How long this frame stays on screen'};
  Object.keys(TIPS).forEach(function(id){var el=$(id);if(el){el.title=TIPS[id];if(el.parentNode.tagName==='LABEL')el.parentNode.title=TIPS[id]}});

  var bar=document.querySelector('#top .bar'),b=document.createElement('button');
  b.id='guide';b.textContent='Guide';b.style.cssText='width:auto;padding:0 10px';b.title='How every feature works';
  bar.insertBefore(b,$('status'));
  b.onclick=function(){
    document.querySelectorAll('details[open]').forEach(function(m){m.open=false});
    var back=document.activeElement,d=document.createElement('dialog');d.className='dlg guide';
    var h=document.createElement('h2');h.textContent='Guide (v'+VERSION+')';d.appendChild(h);
    var x=document.createElement('button');x.type='button';x.textContent='\u00d7';x.className='gx';x.setAttribute('aria-label','Close guide');d.appendChild(x);d.insertBefore(x,h);
    var body=document.createElement('div');body.className='gbody';
    GUIDE.forEach(function(s,i){
      var det=document.createElement('details'),sum=document.createElement('summary');sum.textContent=s[0];det.appendChild(sum);det.open=i===0;
      s[1].forEach(function(it){var p=document.createElement('p'),n=document.createElement('b');n.textContent=it[0]+' ';p.appendChild(n);p.appendChild(document.createTextNode(it[1]));det.appendChild(p)});
      body.appendChild(det);
    });
    d.appendChild(body);
    var row=document.createElement('div');row.className='row';var c=document.createElement('button');c.textContent='Close';row.appendChild(c);d.appendChild(row);
    // Center in whole pixels, so the pixel font stays sharp. Repeated when the height or window changes.
    function center(){
      d.style.left=Math.max(0,Math.round((document.documentElement.clientWidth-d.offsetWidth)/2))+'px';
      d.style.top=Math.max(0,Math.round((window.innerHeight-d.offsetHeight)/2))+'px';
    }
    d.addEventListener('toggle',center,true);window.addEventListener('resize',center);
    function close(){window.removeEventListener('resize',center);d.close();d.remove();if(back&&back.focus)back.focus()}
    c.onclick=close;x.onclick=close;d.addEventListener('cancel',function(e){e.preventDefault();close()});
    d.addEventListener('mousedown',function(e){if(e.target===d)close()});
    document.body.appendChild(d);d.showModal();center();c.focus();
  };
})();
GUIDE[0][1].splice(7,0,['Magic wand (W)','Click to select the connected area of the same color on the current layer. Effects, Flip, Rotate, Delete and moving then work on just that shape. Click an empty area to select the background.']);
GUIDE[4][1].push(['Opacity & blend','Fade a layer (0 to 100%) or mix it with layers below using Multiply, Screen, Overlay, Darken, Lighten or Add. Names show the setting in a tooltip.']);
GUIDE[5][1].push(['Add tag','Name a range of frames, like walk or idle, and choose Forward, Reverse or Ping-pong. Tags appear as colored bars above the frames.'],['Remove tag','Deletes a tag you made. Your frames are not touched.'],['Play','Chooses what Play and GIF export use: all frames or one tag. You can also click a tag bar in the table.']);

GUIDE[0][1].push(['Move the canvas','Pick the Hand tool (P) and drag. Double-click to center it again.']);
