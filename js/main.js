// Meta tracking: browser Pixel + Conversions API (CAPI) with a shared event ID so Meta de-duplicates them.
// Set CAPI_ENDPOINT to your deployed Worker URL (see capi-worker.js). While it is a placeholder, only the Pixel fires.
(function(){
  var CAPI_ENDPOINT='https://capi.yourname.workers.dev/capi/capi';
  function newId(){return 'e_'+Date.now()+'_'+Math.random().toString(36).slice(2,10);}
  function cookie(n){var m=document.cookie.match('(?:^|; )'+n+'=([^;]*)');return m?decodeURIComponent(m[1]):undefined;}
  function sendCapi(name,id,params){
    if(CAPI_ENDPOINT.indexOf('YOUR-WORKER')!==-1)return;
    try{
      var fbc=cookie('_fbc');
      if(!fbc){var q=new URLSearchParams(location.search).get('fbclid');if(q)fbc='fb.1.'+Date.now()+'.'+q;}
      fetch(CAPI_ENDPOINT,{
        method:'POST',
        headers:{'Content-Type':'application/json'},
        body:JSON.stringify({
          event_name:name,event_id:id,
          event_time:Math.floor(Date.now()/1000),
          event_source_url:location.href,
          fbp:cookie('_fbp'),fbc:fbc,
          custom_data:params||undefined
        }),
        keepalive:true
      }).catch(function(){});
    }catch(e){}
  }
  // serverOnly=true is used for PageView, whose browser copy already fired in <head>
  window.metaTrack=function(name,params,eventId,serverOnly){
    var id=eventId||newId();
    try{if(!serverOnly&&window.fbq)fbq('track',name,params||{},{eventID:id});}catch(e){}
    sendCapi(name,id,params);
  };
  // Server copy of PageView, same ID as the browser PageView in <head>
  if(window.pageViewId)window.metaTrack('PageView',{},window.pageViewId,true);
  // WhatsApp link click = Lead (the visitor is starting a conversation with you)
  // Instagram link click = Contact
  // The form's own fallback link (#f-link) is skipped because the form already fired Lead
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href*="wa.me"], a[href*="instagram.com"]');
    if(!a||a.id==='f-link')return;
    if(a.href.indexOf('wa.me')!==-1)window.metaTrack('Lead',{content_name:'WhatsApp click'});
    else window.metaTrack('Contact');
  });
})();

(function(){
  var btn=document.querySelector('.menu'),nav=document.getElementById('nav');
  btn.addEventListener('click',function(){
    var open=nav.classList.toggle('open');
    btn.setAttribute('aria-expanded',open);
  });
  nav.addEventListener('click',function(e){
    if(e.target.tagName==='A'){nav.classList.remove('open');btn.setAttribute('aria-expanded','false');}
  });
  document.getElementById('yr').textContent=new Date().getFullYear();

  // Count-up for case study figures (final values are in the HTML, so it works without JS)
  var els=document.querySelectorAll('[data-count]');
  if(!('IntersectionObserver' in window)||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  var io=new IntersectionObserver(function(entries){
    entries.forEach(function(en){
      if(!en.isIntersecting)return;
      io.unobserve(en.target);
      var el=en.target,end=parseFloat(el.dataset.count),fmt=el.dataset.format,t0=performance.now(),dur=1100;
      function show(v){
        el.textContent=fmt==='rs'?'Rs '+v.toFixed(2):Math.round(v).toLocaleString('en-US');
      }
      function tick(t){
        var p=Math.min((t-t0)/dur,1),e=1-Math.pow(1-p,3);
        show(end*e);
        if(p<1)requestAnimationFrame(tick);else show(end);
      }
      requestAnimationFrame(tick);
    });
  },{threshold:.5});
  els.forEach(function(el){io.observe(el)});
})();

// Enquiry form: fires a Lead event (Pixel + CAPI), then opens WhatsApp with the answers pre-filled.
// No personal details are sent to the Pixel or stored by this site.
(function(){
  var form=document.getElementById('enquiry');
  if(!form)return;
  var NUMBER='923072061061';
  function track(name,params){if(window.metaTrack)window.metaTrack(name,params);}
  form.addEventListener('submit',function(e){
    e.preventDefault();
    var f=form.elements,bad=false;
    ['name','biz','type','where','budget'].forEach(function(k){
      var ok=f[k].value.trim()!=='';
      f[k].setAttribute('aria-invalid',ok?'false':'true');
      if(!ok)bad=true;
    });
    var err=document.getElementById('f-error');
    err.hidden=!bad;
    if(bad){form.querySelector('[aria-invalid="true"]').focus();return;}
    var text='Hi Huzaifa, I am '+f.name.value.trim()+' from '+f.biz.value.trim()+'.\n'+
      'I sell: '+f.type.value+'\n'+
      'Customers buy: '+f.where.value+'\n'+
      'Monthly ad budget: '+f.budget.value+
      (f.msg.value.trim()?'\n'+f.msg.value.trim():'');
    var url='https://wa.me/'+NUMBER+'?text='+encodeURIComponent(text);
    var link=document.getElementById('f-link');
    link.href=url;
    document.getElementById('f-fallback').hidden=false;
    track('Lead',{content_name:'Enquiry form'});
    setTimeout(function(){window.location.href=url;},400);
  });
})();
