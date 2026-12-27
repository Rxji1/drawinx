// Themed replacement for confirm/prompt/alert. dlg(options, onOk, onCancel)
// options: title, text, value (adds an input), type ('number'|'text'), min, max, ok, cancel (null hides it), danger
function dlg(o,onOk,onCancel){
  document.querySelectorAll('details[open]').forEach(function(m){m.open=false});
  var back=document.activeElement,d=document.createElement('dialog'),finished=false;
  d.className='dlg';
  d.innerHTML='<h2></h2><p class="msg"></p><input><p class="err" role="alert"></p><div class="row"><button type="button" class="no"></button><button type="button" class="ok"></button></div>';
  var h=d.children[0],msg=d.children[1],inp=d.children[2],err=d.children[3],no=d.querySelector('.no'),ok=d.querySelector('.ok'),isNum=o.type==='number';
  h.textContent=o.title||'';msg.textContent=o.text||'';msg.hidden=!o.text;
  inp.hidden=o.value===undefined;
  if(!inp.hidden){inp.type=o.type||'text';inp.value=o.value;if(isNum){inp.min=o.min;inp.max=o.max;inp.inputMode='numeric'}else inp.maxLength=o.max||40;inp.setAttribute('aria-label',o.title||'Value')}
  ok.textContent=o.ok||'OK';no.textContent=o.cancel||'Cancel';no.hidden=o.cancel===null;
  if(o.danger)ok.classList.add('danger');
  function close(){if(finished)return false;finished=true;d.close();d.remove();if(back&&back.focus)back.focus();return true}
  function cancel(){if(close()&&onCancel)onCancel()}
  function accept(){
    var v=true;
    if(!inp.hidden){
      v=inp.value.trim();
      if(isNum){v=Number(v);if(!(v>=o.min&&v<=o.max&&v%1===0)){err.textContent='Enter a whole number from '+o.min+' to '+o.max+'.';inp.focus();return}}
      else if(!v){err.textContent='Please enter a name.';inp.focus();return}
    }
    if(close()&&onOk)onOk(v);
  }
  ok.onclick=accept;no.onclick=cancel;
  d.addEventListener('cancel',function(e){e.preventDefault();cancel()});
  d.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();accept()}});
  d.addEventListener('mousedown',function(e){if(e.target===d)cancel()});
  document.body.appendChild(d);d.showModal();
  if(!inp.hidden){inp.focus();inp.select()}else ok.focus();
}
