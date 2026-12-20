(function(){
  'use strict';

  /* أصوات من مكتبة Mixkit: 2568 Cool interface click tone و 2182 Wood hard hit */
  function sound(src){var a=new Audio(src);a.preload='auto';return a;}
  var click=sound('/links/click.wav');
  var hitPool=[sound('/links/hit.wav'),sound('/links/hit.wav'),sound('/links/hit.wav')],hitIx=0;
  function play(a,vol){
    try{a.volume=Math.max(0,Math.min(1,vol));a.currentTime=0;var p=a.play();if(p&&p.catch){p.catch(function(){});}}catch(e){}
  }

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
  var x=0,v=0,ang=0,g=0,gs=0,last=0,running=false,drag=null,intro=0;
  var FRICTION=1.6,REST=0.55,ACC=1400,MIN_HIT=60,INTRO_K=7;
  function limits(){var w=stage.clientWidth,b=roll.offsetWidth;return Math.max(0,(w-b)/2);}
  function render(){
    roll.style.transform='translateX('+x.toFixed(2)+'px)';
    badge.style.transform='rotate('+ang.toFixed(2)+'rad)';
    cast.style.transform='translateX('+(x+4).toFixed(2)+'px)';
  }
  /* خطوة فيزياء ثابتة 1/60 ثانية: الحركة بنفس السرعة على أي جوال حتى لو كان بطيئًا */
  function tick(dt){
    gs+= (g-gs)*Math.min(1,0.15*dt*60);
    var a=0;
    if(!drag){a=Math.max(-1,Math.min(1,gs/45))*ACC;}
    if(intro>0&&!drag){intro-=dt;a-=INTRO_K*x;}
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
    if(intro>0&&!drag&&Math.abs(v)<2&&Math.abs(x)<0.5){x=0;v=0;intro=0;}
    if(intro<=0&&Math.abs(v)<2&&Math.abs(a)<40&&!drag){v=0;}
  }
  function step(t){
    if(!last){last=t;}
    var left=Math.min(0.25,(t-last)/1000);last=t;
    while(left>0){var dt=Math.min(1/60,left);tick(dt);left-=dt;}
    render();
    requestAnimationFrame(step);
  }
  /* الختم يتحرك بفعل الزائر نفسه، فيعمل حتى مع تقليل الحركة في الجوال (جالكسي) */
  function start(){if(running){return;}running=true;requestAnimationFrame(step);}
  function deg(r){return Math.asin(Math.max(-1,Math.min(1,r)))*180/Math.PI;}
  function angle(){return (screen.orientation&&screen.orientation.angle)||window.orientation||0;}
  var hasOri=false;
  function onTilt(ev){
    if(typeof ev.gamma!=='number'||typeof ev.beta!=='number'){return;}
    hasOri=true;
    var o=angle();
    g=o===90?ev.beta:(o===270||o===-90)?-ev.beta:ev.gamma;
    start();
  }
  /* بديل أندرويد: حساس التسارع إذا ما وصلت زاوية الميلان */
  function onMotion(ev){
    if(hasOri){return;}
    var a=ev.accelerationIncludingGravity;
    if(!a||typeof a.x!=='number'||typeof a.y!=='number'){return;}
    var o=angle();
    g=o===90?deg(a.y/9.81):(o===270||o===-90)?-deg(a.y/9.81):deg(-a.x/9.81);
    start();
  }
  function listen(){
    window.addEventListener('deviceorientation',onTilt);
    window.addEventListener('deviceorientationabsolute',onTilt);
    window.addEventListener('devicemotion',onMotion);
  }
  var needsAsk=window.DeviceOrientationEvent&&typeof DeviceOrientationEvent.requestPermission==='function';
  if(needsAsk){
    btn.hidden=false;
    btn.addEventListener('click',function(){
      DeviceOrientationEvent.requestPermission().then(function(s){
        if(s==='granted'){window.addEventListener('deviceorientation',onTilt);}
        btn.hidden=true;
      }).catch(function(){btn.hidden=true;});
    });
  }else{
    listen();
    document.addEventListener('pointerdown',listen,{once:true});
  }
  /* بدون حساس (الكمبيوتر): الختم ساكن، ويندفع بالسحب */
  roll.addEventListener('dragstart',function(ev){ev.preventDefault();});
  roll.addEventListener('pointerdown',function(ev){
    ev.preventDefault();intro=0;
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
  /* أول ما تفتح الصفحة: الختم يندفع لليمين، يضرب الإطار بصوت الضربة، يرتد ويستقر (مرة وحدة) */
  function launch(){
    if(drag||Math.abs(v)>5){return;}
    v=300+limits()*8;
    intro=8;
    start();
  }
  function later(){setTimeout(launch,500);}
  if(document.readyState==='complete'){later();}else{window.addEventListener('load',later,{once:true});}
})();
