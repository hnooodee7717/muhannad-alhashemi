(function(){
  var d=document,w=window,root=d.documentElement;root.classList.add('js');
  /* لو ما تحمّل motion.js لأي سبب، المحتوى يظهر كامل بدون حركة */
  setTimeout(function(){if(!root.classList.contains('moving'))root.classList.remove('js')},3000);
  try{d.getElementById('yr').textContent=new Date().getFullYear()}catch(e){}
  var btn=d.getElementById('menuBtn'),menu=d.getElementById('menu');
  btn.addEventListener('click',function(){var o=menu.classList.toggle('open');btn.setAttribute('aria-expanded',o)});
  [].forEach.call(menu.querySelectorAll('a'),function(a){a.addEventListener('click',function(){menu.classList.remove('open')})});
  var words=[].slice.call(d.querySelectorAll('#statement .w')),stm=d.getElementById('statement'),dock=d.getElementById('dock'),hero=d.getElementById('home');
  var links=[].slice.call(menu.querySelectorAll('a')),secs=links.map(function(a){return d.querySelector(a.getAttribute('href'))});
  var ticking=false;
  function frame(){
    ticking=false;var y=w.scrollY,h=w.innerHeight;
        var r=stm.getBoundingClientRect(),prog=(h*.85-r.top)/(r.height+h*.35);prog=Math.max(0,Math.min(1,prog));
    var n=Math.round(prog*words.length);words.forEach(function(wd,i){var on=i<n;wd.classList.toggle('lit',on&&!wd.classList.contains('h'));wd.classList.toggle('hot',on&&wd.classList.contains('h'))});
    dock.classList.toggle('show',y>hero.offsetHeight*.7&&(d.getElementById('contact').getBoundingClientRect().top>h*.6));
    var idx=0;secs.forEach(function(s,i){if(s&&s.getBoundingClientRect().top<=h*.35)idx=i});links.forEach(function(a,i){a.classList.toggle('on',i===idx)});
  }
  w.addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(frame)}},{passive:true});frame();
  var list=d.getElementById('appList'),dots=[].slice.call(d.querySelectorAll('#dots i'));
  list.addEventListener('scroll',function(){var c=list.children,best=0,bd=1e9,mid=list.getBoundingClientRect().left+list.clientWidth/2;[].forEach.call(c,function(el,i){var b=el.getBoundingClientRect(),dd=Math.abs(b.left+b.width/2-mid);if(dd<bd){bd=dd;best=i}});dots.forEach(function(x,i){x.classList.toggle('on',i===best)})},{passive:true});
})();
