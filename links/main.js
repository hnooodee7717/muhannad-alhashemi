(function(){
  var snd=new Audio('/links/click.wav');snd.preload='auto';
  function tap(){
    try{snd.currentTime=0;var p=snd.play();if(p&&p.catch){p.catch(function(){});}}catch(e){}
  }
  function press(el){
    el.classList.remove('pop');
    el.classList.add('down');
    tap();
  }
  function release(el){
    if(!el.classList.contains('down')){return;}
    el.classList.remove('down');
    void el.offsetWidth;
    el.classList.add('pop');
  }
  document.querySelectorAll('a.app,a.mail').forEach(function(el){
    el.addEventListener('pointerdown',function(){press(el);});
    el.addEventListener('pointerup',function(){release(el);});
    el.addEventListener('pointercancel',function(){el.classList.remove('down');});
    el.addEventListener('animationend',function(){el.classList.remove('pop');});
    el.addEventListener('keydown',function(ev){if(ev.key==='Enter'){press(el);release(el);}});
  });
})();
