/* Shared behaviour for the Wild and Crazy lesson pages (m01-m08).
   Each page sets window.LESSON first:
   { key:'wc-m01', title:'...', hookRight:'yes' (tap hooks only),
     write:[ids that must be filled], afterGame:'s-read' (only if the game comes first), min:{id:words}, items:[[label, id or [ids]]],
     gameLabel:'...', hookLine:function(ans){...} (optional) } */
(function(){
  var L=window.LESSON, KEY=L.key, $=function(id){return document.getElementById(id)};
  var hookAns='', finished=false, stale=false; // stale = answers on this device belong to a finished run
  var typed=!!$('hook-input');

  /* ---------- storage (every call can fail in a private window) ---------- */
  function get(k){try{return localStorage.getItem(KEY+'-'+k)}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(KEY+'-'+k,v)}catch(e){}}
  function del(k){try{localStorage.removeItem(KEY+'-'+k)}catch(e){}}
  function saveState(){
    if(stale){stale=false;L.write.forEach(del);del('w-punch');var o=$('done-note');if(o)o.remove()}
    var a=document.querySelector('.step.active');
    set('state',JSON.stringify({step:a?a.id:'s-hook',hook:hookAns,score:$('game-score').value,done:finished}));
  }
  function clearAll(){L.write.forEach(del);del('w-punch');del('state')}

  /* ---------- hook ---------- */
  function showHook(a){
    hookAns=a;
    var r=$('hook-reveal');
    if(!r.dataset.base)r.dataset.base=r.innerHTML;
    var s=document.createElement('strong');
    if(typed)s.textContent='You said: “'+a+'”. ';
    else s.textContent='You said “'+a+'.” '+(a===L.hookRight?'Right! ':'Good guess, but not this time. ');
    r.innerHTML=r.dataset.base;r.insertBefore(s,r.firstChild);
    r.style.display='block';$('hook-next').style.display='inline-block';
    document.querySelectorAll('.hook-choices .btn').forEach(function(b){b.disabled=true});
    if(typed){$('hook-input').value=a;$('hook-input').disabled=true;$('hook-lock').disabled=true}
  }
  window.hookAnswer=function(a){showHook(a);saveState()};
  window.hookSubmit=function(){
    var v=$('hook-input').value.trim();
    if(!v){$('hook-input').focus();return}
    showHook(v);saveState();
  };

  /* ---------- steps ---------- */
  window.goStep=function(id){
    document.querySelectorAll('.step').forEach(function(s){s.classList.remove('active')});
    $(id).classList.add('active');
    window.scrollTo(0,0);
    if(id==='s-game'&&$('mic-set'))$('mic-set').textContent=$('w-set').value;
    if(id==='s-finish')buildFinish();
    saveState();
  };

  /* ---------- game: the score comes from the game, not from typing ---------- */
  function setScore(v){$('game-score').value=v;if($('game-next'))$('game-next').disabled=false}
  window.skipGame=function(){if(!$('game-score').value)setScore('(game didn’t load)');goStep(L.afterGame||'s-write')};
  window.addEventListener('message',function(e){
    var f=document.querySelector('.game-frame');
    if(!f||e.source!==f.contentWindow||!e.data)return;
    if(e.data.type==='gameScore'){setScore(String(e.data.score));saveState()}
    if(e.data.type==='gameHeight'&&e.data.h>0)f.style.height=Math.ceil(e.data.h)+'px';
    if(e.data.type==='gameTop'&&f.getBoundingClientRect().top<($('mic-set')?$('mic-set').offsetHeight:0))f.scrollIntoView({block:'start'});
  });

  /* ---------- writing gate: counts words, and names the box that is short ---------- */
  function checkWrite(){
    var short=[];
    L.write.forEach(function(id){
      var el=$(id),v=el.value.trim(),n=v.split(/\s+/).filter(Boolean).length,min=(L.min&&L.min[id])||4;
      if(n<min||v.replace(/[^\p{L}\p{N}]/gu,'').length<2)short.push(el.getAttribute('data-name'));
    });
    $('write-next').disabled=short.length>0;
    var h=$('write-hint');h.style.display=short.length?'block':'none';
    h.textContent=short.length?'Still needs a bit more: '+short.join(' · '):'';
  }

  /* ---------- lines from earlier modules (tap to show; same browser only) ---------- */
  document.querySelectorAll('.old-lines').forEach(function(b){
    var found=[];
    b.getAttribute('data-from').split('|').forEach(function(p){
      p=p.split('=');var v=null;try{v=localStorage.getItem(p[0])}catch(e){}
      if(v&&v.trim())found.push([p[1],v.trim()]);
    });
    if(!found.length){b.style.display='none';return}
    b.onclick=function(){
      var box=document.createElement('div');box.className='mic-set';
      found.forEach(function(r){
        var h=document.createElement('strong'),t=document.createElement('div');
        h.textContent=r[0];t.textContent=r[1];t.style.marginBottom='10px';box.appendChild(h);box.appendChild(t);
      });
      b.parentNode.replaceChild(box,b);
    };
  });

  /* ---------- finish ---------- */
  function val(ids){return [].concat(ids).map(function(i){return $(i).value.trim()}).filter(Boolean).join('\n')||'—'}
  function rows(){
    var out=L.items.map(function(i){return [i[0],val(i[1])]});
    out.push(L.hookLine?['Hook word',L.hookLine(hookAns)]:['Hook answer',hookAns||'—']);
    out.push([L.gameLabel||'Game (for fun)',$('game-score').value||'—']);
    return out;
  }
  function buildFinish(){
    var box=$('finish-items');box.innerHTML='';
    rows().forEach(function(r){
      var d=document.createElement('div'),l=document.createElement('label'),s=document.createElement('span');
      d.className='finish-item';l.textContent=r[0];s.textContent=r[1];
      d.appendChild(l);d.appendChild(s);box.appendChild(d);
    });
  }
  function copied(){$('copy-msg').textContent='Copied! Paste it to Rocky.';$('copy-msg').style.display='block'}
  function fallback(t){
    var old=$('copy-fallback');if(old)old.remove();
    var ta=document.createElement('textarea');ta.id='copy-fallback';ta.readOnly=true;ta.value=t;
    $('copy-msg').parentNode.insertBefore(ta,$('copy-msg'));ta.select();
    $('copy-msg').textContent='Couldn’t copy automatically. Select and copy the text above.';
    $('copy-msg').style.display='block';
  }
  window.copyFinish=function(){
    var t=L.title+'\n'+rows().map(function(r){return r[0]+': '+(r[1].indexOf('\n')>-1?'\n':'')+r[1]}).join('\n')+'\n';
    finished=true;saveState();
    try{navigator.clipboard.writeText(t).then(copied,function(){fallback(t)})}catch(e){fallback(t)}
  };

  /* ---------- start fresh: two taps, so nobody loses work by accident ---------- */
  document.querySelectorAll('.start-fresh').forEach(function(b){
    var armed=false;
    b.onclick=function(){
      if(!armed){armed=true;b.textContent='Tap again to erase the answers saved on this page';return}
      clearAll();location.reload();
    };
  });

  /* ---------- restore ---------- */
  function restore(s){
    L.write.forEach(function(id){var v=get(id);if(v)$(id).value=v});
    if(s){
      if(s.hook)showHook(s.hook);
      if(s.score)setScore(s.score);
    }
    if($('w-punch'))$('w-punch').value=get('w-punch')||'';
    checkWrite();
    if(s&&s.step&&s.step!=='s-hook'&&$(s.step))goStep(s.step);
  }
  var st=null;try{st=JSON.parse(get('state')||'null')}catch(e){}
  L.write.forEach(function(id){$(id).addEventListener('input',function(){set(id,$(id).value);checkWrite()})});
  if($('w-punch'))$('w-punch').addEventListener('input',function(){set('w-punch',this.value);$('punch-msg').textContent=this.value.trim()?'Saved on this device.':''});
  if(st&&st.done){
    /* Someone finished this page here. Don't show their jokes to the next person on a shared device. */
    checkWrite();
    var n=document.createElement('div');n.className='note';n.id='done-note';stale=true;
    n.appendChild(document.createTextNode('Someone already finished this module on this device. '));
    var a=document.createElement('button');a.className='linkbtn';a.textContent='That was me, show my answers';
    a.onclick=function(){stale=false;n.remove();finished=true;restore(st)};
    var b=document.createElement('button');b.className='linkbtn';b.textContent='Start fresh';
    b.onclick=function(){stale=false;clearAll();n.remove()};
    n.appendChild(a);n.appendChild(document.createTextNode(' · '));n.appendChild(b);
    $('s-hook').insertBefore(n,$('s-hook').firstChild);
  }else restore(st);
})();
