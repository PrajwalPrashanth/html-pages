/* Reading pages: the page menu, videos that play only in view, lines that light up word by word */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches,io='IntersectionObserver' in window;
  var $=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};

  /* page menu on small screens */
  var hud=document.querySelector('.hud'),btn=document.querySelector('.menu');
  function open(v){btn.setAttribute('aria-expanded',v?'true':'false')}
  btn.addEventListener('click',function(){open(btn.getAttribute('aria-expanded')!=='true')});
  addEventListener('keydown',function(e){if(e.key==='Escape'&&btn.getAttribute('aria-expanded')==='true'){open(false);btn.focus()}});
  document.addEventListener('click',function(e){if(!e.target.closest('.hud-top'))open(false)});

  /* the lower bar steps aside while you read down a phone, and once the closing block says the same thing */
  var last=scrollY,end=false;
  addEventListener('scroll',function(){
    var y=scrollY;if(Math.abs(y-last)<8)return;
    hud.classList.toggle('down',y>last&&y>200);last=y;
    if(y>200)open(false);
  },{passive:true});
  if(io)new IntersectionObserver(function(es){hud.classList.toggle('end',es[0].isIntersecting)}).observe(document.querySelector('.close'));

  /* videos: without this script, or with reduced motion, they keep their own controls */
  if(!still&&io){
    var play=new IntersectionObserver(function(es){es.forEach(function(e){
      var v=e.target;
      if(e.isIntersecting&&!v.dataset.held){v.muted=true;var p=v.play();if(p)p.catch(function(){})}
      else v.pause();
    })},{threshold:.25});
    $('video').forEach(function(v){
      var what=v.getAttribute('aria-label');
      function name(){v.setAttribute('aria-label',(v.dataset.held?'Play':'Pause')+' video: '+what)}
      function flip(){if(v.dataset.held){delete v.dataset.held;v.play()}else{v.dataset.held='1';v.pause()}name()}
      v.controls=false;v.tabIndex=0;v.setAttribute('role','button');name();
      v.addEventListener('click',flip);
      v.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}});
      play.observe(v);
    });
  }

  /* a line lights up once, word by word, when it comes into view; with sound on, each word has a note */
  if(!still&&io){
    var sing=new IntersectionObserver(function(es){es.forEach(function(e){
      if(!e.isIntersecting)return;
      var el=e.target;sing.unobserve(el);el.classList.remove('unsung');
      if(window.songbook&&songbook.sound.on)el.querySelectorAll('.w').forEach(function(w,i){setTimeout(function(){songbook.sound.note(i)},i*170)});
    })},{threshold:.6,rootMargin:'0px 0px -12% 0px'});
    $('.sung').forEach(function(el){if(el.getBoundingClientRect().top>innerHeight){el.classList.add('unsung');sing.observe(el)}});
  }

  /* carousels and rows of phones that scroll on a small screen can be reached with the keyboard */
  function reach(){$('.deck-in,.strip').forEach(function(d){if(d.scrollWidth>d.clientWidth+2)d.tabIndex=0;else d.removeAttribute('tabindex')})}
  reach();addEventListener('resize',reach);addEventListener('load',reach);
})();
