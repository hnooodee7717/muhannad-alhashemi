(function(){
  'use strict';
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* أصوات من مكتبة Mixkit: 2568 Cool interface click tone و 2182 Wood hard hit */
  function sound(src){var a=new Audio(src);a.preload='auto';return a;}
  var click=sound('/links/click.wav');
  var hitPool=[sound('/links/hit.wav'),sound('/links/hit.wav'),sound('/links/hit.wav')],hitIx=0;
  function play(a,vol){
    try{a.volume=Math.max(0,Math.min(1,vol));a.currentTime=0;var p=a.play();if(p&&p.catch){p.catch(function(){});}}catch(e){}
  }

  /* موسيقى «أجمل ما رأيت» الرسمية: تشتغل مع فتح الصفحة، والمتصفح لو منعها تبدأ مع أول لمسة */
  var music=sound('/links/music.mp3');music.loop=true;music.volume=1;
  var musicOn=false;
  function startMusic(){
    if(musicOn){return;}
    try{var p=music.play();if(p&&p.then){p.then(function(){musicOn=true;}).catch(function(){});}else{musicOn=true;}}catch(e){}
  }
  startMusic();
  ['pointerdown','keydown','touchstart'].forEach(function(t){document.addEventListener(t,startMusic,{passive:true});});

  /* الضغطة: انضغاط مع النقرة، ثم ارتداد مثل الكرة، والرابط يفتح بعد ثانية من النقرة */
  var OPEN_AT=1000;
  function bind(el,target,url){
    var busy=false,t0=0;
    function press(){
      if(busy){return;}
      t0=performance.now();
      target.classList.remove('pop');
      target.classList.add('down');
      play(click,1);
    }
    function release(){
      if(!target.classList.contains('down')){return;}
      target.classList.remove('down');
      void target.offsetWidth;
      target.classList.add('pop');
      if(url){
        busy=true;
        setTimeout(function(){busy=false;location.assign(url);},Math.max(0,OPEN_AT-(performance.now()-t0)));
      }
    }
    el.addEventListener('pointerdown',press);
    el.addEventListener('pointerup',release);
    el.addEventListener('pointerleave',function(){target.classList.remove('down');});
    el.addEventListener('pointercancel',function(){target.classList.remove('down');});
    target.addEventListener('animationend',function(ev){if(ev.animationName==='pop'){target.classList.remove('pop');}});
    if(url){el.addEventListener('click',function(ev){ev.preventDefault();});}
    el.addEventListener('keydown',function(ev){
      if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();press();release();}
    });
  }
  document.querySelectorAll('a.app').forEach(function(a){bind(a,a,a.href);});
  var mail=document.querySelector('a.mail');
  if(mail){bind(mail,mail,mail.href);}
  var qr=document.querySelector('.qrbox');
  if(qr){bind(qr,qr,null);}

  /* ختم «أجمل ما رأيت»: يتدحرج مع ميلان الجوال ويرتد من الإطار */
  var stage=document.querySelector('.stage');
  if(!stage){return;}
  var roll=stage.querySelector('.roll'),badge=stage.querySelector('.badge'),cast=stage.querySelector('.cast'),btn=stage.querySelector('.motion');
  var x=0,v=0,ang=0,g=0,gs=0,last=0,running=false,drag=null;
  var FRICTION=1.6,REST=0.55,ACC=1400,MIN_HIT=60;
  function limits(){var w=stage.clientWidth,b=roll.offsetWidth;return Math.max(0,(w-b)/2);}
  function render(){
    roll.style.transform='translateX('+x.toFixed(2)+'px)';
    badge.style.transform='rotate('+ang.toFixed(2)+'rad)';
    cast.style.transform='translateX('+(x+4).toFixed(2)+'px)';
  }
  function step(t){
    if(!last){last=t;}
    var dt=Math.min(0.033,(t-last)/1000);last=t;
    gs+= (g-gs)*0.15;
    var a=0;
    if(!drag){a=Math.max(-1,Math.min(1,gs/45))*ACC;}
    v+=a*dt;
    v-=v*FRICTION*dt;
    var r=roll.offsetWidth/2,max=limits(),nx=x+v*dt;
    if(nx>max||nx<-max){
      var speed=Math.abs(v);
      nx=nx>max?max:-max;
      v=-v*REST;
      if(speed>MIN_HIT){play(hitPool[hitIx],Math.min(1,speed/900));hitIx=(hitIx+1)%hitPool.length;}
    }
    if(!drag){ang+=(nx-x)/r;x=nx;}
    render();
    if(Math.abs(v)<2&&Math.abs(a)<40&&!drag){v=0;}
    requestAnimationFrame(step);
  }
  function start(){if(running||reduce){return;}running=true;requestAnimationFrame(step);}
  function onTilt(ev){
    if(ev.gamma===null||ev.gamma===undefined){return;}
    var o=(screen.orientation&&screen.orientation.angle)||0;
    g=o===90?ev.beta:(o===270||o===-90)?-ev.beta:ev.gamma;
    start();
  }
  var needsAsk=window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function';
  if(needsAsk&&!reduce){
    btn.hidden=false;
    btn.addEventListener('click',function(){
      DeviceOrientationEvent.requestPermission().then(function(s){
        if(s==='granted'){window.addEventListener('deviceorientation',onTilt);}
        btn.hidden=true;
      }).catch(function(){btn.hidden=true;});
    });
  }else if(window.DeviceOrientationEvent){
    window.addEventListener('deviceorientation',onTilt);
  }
  /* بدون حساس (الكمبيوتر): الختم ساكن، ويندفع بالسحب */
  roll.addEventListener('pointerdown',function(ev){
    if(reduce){return;}
    drag={x0:ev.clientX,x:x,t:performance.now(),px:ev.clientX};
    roll.setPointerCapture(ev.pointerId);start();
  });
  roll.addEventListener('pointermove',function(ev){
    if(!drag){return;}
    var max=limits(),nx=Math.max(-max,Math.min(max,drag.x+(ev.clientX-drag.x0)));
    var now=performance.now(),dt=Math.max(1,now-drag.t)/1000;
    v=(ev.clientX-drag.px)/dt;drag.px=ev.clientX;drag.t=now;
    ang+=(nx-x)/(roll.offsetWidth/2);x=nx;
  });
  function endDrag(){drag=null;}
  roll.addEventListener('pointerup',endDrag);
  roll.addEventListener('pointercancel',endDrag);
  render();
})();
