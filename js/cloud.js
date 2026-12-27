// Cloud saves in the private Supabase Storage bucket "workspaces" (see supabase-setup.sql).
// One file per workspace at <user id>/<workspace id>.<name>.pxw, overwritten on each save.
(function(){
  if(/^#view=/.test(location.hash))return;
  var BUCKET='workspaces',SEEN='pixel-cloud';

  function enc(s){return btoa(unescape(encodeURIComponent(s))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
  function dec(s){try{return decodeURIComponent(escape(atob(s.replace(/-/g,'+').replace(/_/g,'/'))))}catch(e){return 'Workspace'}}
  // What this browser last saved or opened, to skip needless uploads and to notice other devices.
  function seen(){try{return JSON.parse(localStorage.getItem(SEEN))||{}}catch(e){return {}}}
  function remember(key,v){var s=seen();s[key]=v;try{localStorage.setItem(SEEN,JSON.stringify(s))}catch(e){}}

  function request(method,path,opts,done){
    account.session(function(problem,token,uid){
      if(problem)return done(problem);
      var x=new XMLHttpRequest();
      x.open(method,account.url+'/storage/v1/'+path(uid));
      x.setRequestHeader('apikey',account.key);
      x.setRequestHeader('Authorization','Bearer '+token);
      for(var h in opts.headers||{})x.setRequestHeader(h,opts.headers[h]);
      x.timeout=60000;
      if(opts.blob)x.responseType='blob';
      x.onload=function(){
        if(x.status>=200&&x.status<300){
          var r=x.response;
          if(!opts.blob)try{r=JSON.parse(x.responseText)}catch(e){}
          return done('',r,uid);
        }
        function report(text){
          var m='';try{var j=JSON.parse(text);m=j.message||j.error||''}catch(e){}
          if(/bucket not found|row-level security/i.test(m))m='Cloud storage is not set up. Run supabase-setup.sql in Supabase.';
          done(m||'The request failed (error '+x.status+').');
        }
        if(!opts.blob)return report(x.responseText);
        var f=new FileReader();f.onload=function(){report(f.result)};f.readAsText(x.response);
      };
      x.onerror=x.ontimeout=function(){done('Could not reach the server. Check your connection.')};
      x.send(opts.body||null);
    });
  }

  function list(done){
    account.session(function(problem,token,uid){
      if(problem)return done(problem);
      request('POST',function(){return 'object/list/'+BUCKET},{headers:{'Content-Type':'application/json'},
        body:JSON.stringify({prefix:uid,limit:1000,sortBy:{column:'updated_at',order:'desc'}})},function(problem,r){
        if(problem)return done(problem);
        var out=[];
        (r||[]).forEach(function(f){
          var p=f.name.split('.');
          if(p.length===3&&p[2]==='pxw')out.push({file:f.name,id:p[0],name:dec(p[1]),time:f.updated_at,size:f.metadata&&f.metadata.size||0,key:uid+'/'+p[0]});
        });
        done('',out);
      });
    });
  }

  function remove(file,done){
    request('DELETE',function(uid){return 'object/'+BUCKET+'/'+uid+'/'+file},{},done);
  }

  function hashOf(blob,done){
    var f=new FileReader();
    f.onload=function(){
      var b=new Uint8Array(f.result),h=2166136261;
      for(var i=0;i<b.length;i++)h=Math.imul(h^b[i],16777619);
      done(b.length+':'+(h>>>0));
    };
    f.readAsArrayBuffer(blob);
  }

  // conflict(go) is called when another device changed the cloud copy. done(problem, bytes, unchanged)
  function save(id,name,snap,conflict,done){
    var file=id+'.'+enc(name)+'.pxw';
    packer.encode(snap,function(problem,blob){
      if(problem)return done(problem);
      hashOf(blob,function(hash){
        list(function(problem,files){
          if(problem)return done(problem);
          var old=files.filter(function(f){return f.id===id}),now=old[0];
          var had=now&&seen()[now.key];
          if(now&&had&&had.time===now.time&&had.hash===hash&&now.file===file)return done('',blob.size,true);
          if(now&&(!had||had.time!==now.time))conflict(upload);else upload();
          function upload(){
            request('POST',function(uid){return 'object/'+BUCKET+'/'+uid+'/'+file},
              {body:blob,headers:{'Content-Type':'application/octet-stream','x-upsert':'true','cache-control':'no-cache'}},function(problem){
              if(problem)return done(problem);
              // A renamed workspace leaves a file under its old name.
              old.forEach(function(f){if(f.file!==file)remove(f.file,function(){})});
              list(function(problem,after){
                (after||[]).forEach(function(f){if(f.file===file)remember(f.key,{time:f.time,hash:hash})});
                done('',blob.size,false);
              });
            });
          }
        });
      });
    });
  }

  // done(problem, snap, opened) where opened() records that this copy is now in the browser.
  function load(entry,done){
    request('GET',function(uid){return 'object/authenticated/'+BUCKET+'/'+uid+'/'+entry.file+'?t='+Date.now()},{blob:true},function(problem,blob){
      if(problem)return done(problem);
      hashOf(blob,function(hash){
        packer.decode(blob,function(problem,snap){
          done(problem,snap,function(){remember(entry.key,{time:entry.time,hash:hash})});
        });
      });
    });
  }

  window.cloud={save:save,list:list,load:load,remove:remove};
})();
