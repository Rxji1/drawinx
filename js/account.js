// Sign up, log in and log out through Supabase Auth, using its REST endpoints (no library).
// The publishable key is meant to be public. Never put a secret or service_role key here.
(function(){
  if(/^#view=/.test(location.hash))return;
  var URL_='https://gxukvgurmtzhxfqgvvpp.supabase.co',KEY='sb_publishable_9IEvlkSOwmxVB3zFtW_4rw_BYrci48a';
  var SITE=/^https?:$/.test(location.protocol)?location.origin+location.pathname:'https://nixlet.vercel.app/';
  var SESSION='pixel-account';

  function note(title,text){dlg({title:title,text:text,cancel:null})}
  function read(){
    try{var s=JSON.parse(localStorage.getItem(SESSION));if(s&&s.email&&s.access)return s}catch(e){}
    return null;
  }
  // Returns false when the browser will not store the session.
  function save(r,email){
    try{
      localStorage.setItem(SESSION,JSON.stringify({email:r.user&&r.user.email||email,access:r.access_token,refresh:r.refresh_token,
        until:Date.now()+(r.expires_in||3600)*1000}));
      return true;
    }catch(e){return false}
  }
  function forget(){try{localStorage.removeItem(SESSION)}catch(e){}}

  function post(path,body,token,done){
    var x=new XMLHttpRequest();
    x.open('POST',URL_+'/auth/v1/'+path);
    x.setRequestHeader('apikey',KEY);
    if(token)x.setRequestHeader('Authorization','Bearer '+token);
    x.setRequestHeader('Content-Type','application/json');
    x.timeout=20000;
    x.onload=function(){
      var r={};
      try{r=JSON.parse(x.responseText)||{}}catch(e){}
      if(x.status>=200&&x.status<300)return done('',r);
      if(x.status===429)return done('Too many tries. Please wait a while, then try again.');
      done(r.msg||r.message||r.error_description||'The request failed (error '+x.status+').');
    };
    x.onerror=x.ontimeout=function(){done('Could not reach the server. Check your connection.')};
    x.send(body?JSON.stringify(body):null);
  }

  // The dialog for both signing up (create) and logging in.
  function ask(create,after){
    var back=document.activeElement,d=document.createElement('dialog'),busy=false,closed=false;
    var title=create?'Sign up':'Log in',pw='<input type="password" maxlength="72" autocomplete="'+(create?'new-password':'current-password')+'">';
    d.className='dlg account';
    d.innerHTML='<h2>'+title+'</h2>'+
      '<label>Email<input type="email" autocomplete="email" maxlength="254"></label>'+
      '<label>Password'+pw+'</label>'+
      (create?'<label>Repeat password'+pw+'</label>':'')+
      '<p class="err" role="alert"></p><div class="row"><button type="button" class="no">Cancel</button><button type="button" class="ok">'+title+'</button></div>';
    var inp=d.querySelectorAll('input'),err=d.querySelector('.err'),ok=d.querySelector('.ok'),no=d.querySelector('.no');
    function close(){if(closed)return;closed=true;d.close();d.remove();if(back&&back.focus)back.focus()}
    function fail(text,field){err.textContent=text;field.focus()}
    function submit(){
      if(busy)return;
      var email=inp[0].value.trim(),pass=inp[1].value;
      if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return fail('Enter a valid email address.',inp[0]);
      if(!pass)return fail('Enter your password.',inp[1]);
      if(create&&pass.length<6)return fail('Use at least 6 characters.',inp[1]);
      if(create&&pass!==inp[2].value)return fail('The passwords do not match.',inp[2]);
      busy=true;ok.disabled=true;ok.textContent='Please wait...';err.textContent='';
      var path=create?'signup?redirect_to='+encodeURIComponent(SITE):'token?grant_type=password';
      post(path,{email:email,password:pass},null,function(problem,r){
        if(closed)return;
        busy=false;ok.disabled=false;ok.textContent=title;
        if(problem)return fail(problem,inp[0]);
        // Signup only returns a session when email confirmation is switched off.
        if(r.access_token){
          if(!save(r,email))return fail('This browser would not save the login. Check its storage settings.',inp[0]);
          close();after();
        }else{
          close();
          note('Check your email','Open the confirmation link sent to '+email+', then log in. If nothing arrives, you may already have an account.');
        }
      });
    }
    d.addEventListener('input',function(){err.textContent=''});
    ok.onclick=submit;no.onclick=close;
    d.addEventListener('cancel',function(e){e.preventDefault();close()});
    // Typing here must not trigger editor shortcuts.
    d.addEventListener('keydown',function(e){
      e.stopPropagation();
      if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();submit()}
    });
    document.body.appendChild(d);d.showModal();inp[0].focus();
  }

  // Logs out here right away, then tells the server to end the session.
  function logOut(after){
    var s=read();
    forget();after();
    if(!s)return;
    function end(token){
      post('logout?scope=local',null,token,function(problem){
        if(problem)note('Logged out','You are logged out in this browser, but the server could not be told. '+problem);
      });
    }
    // An expired token cannot end its session, so renew it first.
    if(Date.now()<s.until-30000)return end(s.access);
    post('token?grant_type=refresh_token',{refresh_token:s.refresh},null,function(problem,r){end(problem?s.access:r.access_token)});
  }

  // done(problem, token, userId). Renews an expired token; callers that arrive meanwhile wait for it.
  var waiting=[];
  function session(done){
    var s=read();
    if(!s)return done('Please log in again.');
    function give(token){
      var id;
      try{id=JSON.parse(atob(token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}catch(e){}
      return id?['',token,id]:['Please log out and log in again.'];
    }
    if(Date.now()<s.until-60000)return done.apply(null,give(s.access));
    waiting.push(done);
    if(waiting.length>1)return;
    post('token?grant_type=refresh_token',{refresh_token:s.refresh},null,function(problem,r){
      var out;
      // Logged out, or into another account, while waiting.
      var now=read();
      if(!now||now.email!==s.email)out=['Please log in again.'];
      else if(problem){
        if(/refresh token/i.test(problem)){forget();problem='Your login has expired. Please log in again.'}
        out=[problem];
      }else{save(r,s.email);out=give(r.access_token)}
      waiting.splice(0).forEach(function(f){f.apply(null,out)});
    });
  }

  window.account={
    url:URL_,key:KEY,session:session,
    email:function(){var s=read();return s?s.email:''},
    signUp:function(after){ask(true,after)},
    logIn:function(after){ask(false,after)},
    logOut:logOut
  };

  // Coming back from a confirmation email: report the result and remove the tokens from the address bar.
  var hash=location.hash,failed=/[#&]error_description=([^&]*)/.exec(hash),good=/[#&]access_token=/.test(hash)&&/[#&]type=signup(&|$)/.test(hash);
  if(failed||good){
    history.replaceState(null,'',location.pathname+location.search);
    var text='Your account is ready. You can now log in.';
    if(failed)try{text=decodeURIComponent(failed[1].replace(/\+/g,' '))}catch(e){text='The link did not work. Try signing up again.'}
    // Wait for the start menu to open first, so this shows on top of it.
    window.addEventListener('load',function(){
      whenLoaded(function(){setTimeout(function(){note(failed?'Confirmation failed':'Email confirmed',text)},0)});
    });
  }
})();
