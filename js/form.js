// Generic small form dialog. opts: title, hint, fields[], side, live(p), check(p)->error, ok(p), cancel(p), okText
function formDialog(o){
  document.querySelectorAll('details[open]').forEach(function(m){m.open=false});
  var back=document.activeElement,d=document.createElement('dialog'),p={},done=false,first=null;
  d.className='dlg'+(o.side?' side':'');
  d.innerHTML='<h2></h2><p class="msg"></p><div class="fx"></div><p class="err" role="alert"></p><div class="row"><button type="button" class="no">Cancel</button><button type="button" class="ok"></button></div>';
  var box=d.children[2],err=d.children[3];
  d.children[0].textContent=o.title;d.children[1].textContent=o.hint||'';
  d.querySelector('.ok').textContent=o.okText||'OK';
  o.fields.forEach(function(f){
    var l=document.createElement('label'),i,num=f.type==='range'||f.type==='number';l.textContent=f.label+' ';
    if(f.type==='select'){i=document.createElement('select');f.opts.forEach(function(x){i.add(new Option(x[1],x[0]))});i.value=f.value}
    else{i=document.createElement('input');i.type=f.type==='check'?'checkbox':f.type;if(num){i.min=f.min;i.max=f.max}if(f.type==='text')i.maxLength=24;
      if(f.type==='check')i.checked=!!f.value;else i.value=f.value}
    l.appendChild(i);box.appendChild(l);first=first||i;
    function read(){p[f.k]=f.type==='check'?i.checked:num?+i.value:i.value;if(f.type==='range')l.dataset.v=i.value}
    read();i.oninput=i.onchange=function(){read();err.textContent='';if(o.live)o.live(p)};
  });
  function end(ok){
    if(done)return;
    if(ok&&o.check){var m=o.check(p);if(m){err.textContent=m;return}}
    done=true;d.close();d.remove();if(back&&back.focus)back.focus();
    if(ok)o.ok(p);else if(o.cancel)o.cancel(p);
  }
  d.querySelector('.ok').onclick=function(){end(true)};d.querySelector('.no').onclick=function(){end(false)};
  d.addEventListener('cancel',function(e){e.preventDefault();end(false)});
  d.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();end(true)}});
  document.body.appendChild(d);d.showModal();if(o.live)o.live(p);if(first)first.focus();else d.querySelector('.ok').focus();
}
