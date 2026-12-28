// Changelog button beside Open: shows the version entries from CHANGELOG.md.
(function(){
  var btn=document.createElement('button'),box=document.createElement('dialog'),list=document.createElement('div'),close=document.createElement('button');
  btn.id='logB';$('openFile').parentNode.insertBefore(btn,$('openFile').nextSibling);
  draw(btn,'######../#....#../#.##.#../#....#../#.##.#../#....#../######../........','Changelog');
  box.id='log';close.textContent='Close';close.onclick=function(){box.close()};
  var win=document.createElement('div');win.appendChild(list);win.appendChild(close);box.appendChild(win);document.body.appendChild(box);
  box.onmousedown=function(e){if(e.target===box)box.close()};
  function add(tag,text){var e=document.createElement(tag);e.textContent=text.replace(/`/g,'');list.appendChild(e)}
  function show(md){
    list.textContent='';var on=false;
    md.split('\n').forEach(function(line){
      if(/^## /.test(line)){on=/^## \d/.test(line);if(on)add('h2',line.slice(3))}
      else if(on&&/^### /.test(line))add('h3',line.slice(4));
      else if(on&&/^- /.test(line))add('p','\u2022 '+line.slice(2));
    });
    list.scrollTop=0;
  }
  btn.onclick=function(){
    box.showModal();
    // The single-file build carries the text inside it, since a local file cannot fetch.
    if(window.CHANGELOG_TEXT)return show(window.CHANGELOG_TEXT);
    fetch('CHANGELOG.md').then(function(r){if(!r.ok)throw 0;return r.text()}).then(show).catch(function(){list.textContent='The changelog could not be loaded.'});
  };
})();
