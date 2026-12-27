(function(){
  var s=$('themeSel');
  Object.keys(THEMES).forEach(function(k){s.add(new Option(THEMES[k][0],k))});
  s.value=themeKey;
  function use(k){themeApply(k);s.value=k;ui()}
  // Edit the custom theme with a live preview. Cancel restores what was showing before.
  function edit(prev){
    var saved=themeCustom();
    function show(c){THEMES.custom=themeBuild(c);themeStyles();use('custom')}
    formDialog({title:'Custom theme',hint:'The app previews your colors as you pick them.',okText:'Save',side:true,
      fields:[{k:'face',label:'Panels',type:'color',value:saved.face},{k:'ink',label:'Text and icons',type:'color',value:saved.ink},
        {k:'work',label:'Canvas area',type:'color',value:saved.work},{k:'sel',label:'Highlight',type:'color',value:saved.sel}],
      live:show,
      check:function(p){return themeContrast(p.ink,p.face)>=3&&themeContrast(p.ink,p.work)>=3?'':'Text would be hard to read. Make it lighter or darker than the panels and canvas area.'},
      ok:function(p){
        try{localStorage.setItem('pixel-theme-custom',JSON.stringify({face:p.face,ink:p.ink,work:p.work,sel:p.sel}))}catch(e){$('status').textContent='Could not save the custom theme'}
        show(p);
      },
      cancel:function(){THEMES.custom=themeBuild(saved);themeStyles();use(prev)}});
  }
  var last=themeKey;
  s.onchange=function(){
    var k=this.value,first=false;
    try{first=k==='custom'&&!localStorage.getItem('pixel-theme-custom')}catch(e){}
    if(first)edit(last);else use(k);
    last=k;
  };
  var b=document.createElement('button');b.id='themeEdit';b.type='button';b.textContent='Edit custom theme...';
  b.onclick=function(){edit(themeKey)};
  s.parentNode.parentNode.insertBefore(b,s.parentNode.nextSibling);
})();
