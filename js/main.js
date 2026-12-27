var saved=null;try{saved=localStorage.getItem('pixel-editor')}catch(e){}
ui();
if(saved)unpack(saved,function(apply){apply()},function(){$('status').textContent='Old autosave unreadable, not overwritten'});
else ready=true;
matchMedia('(prefers-color-scheme:dark)').addListener(ui);
