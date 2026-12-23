/* Shared by every page: sound switch, text that unscrambles, lit squares, email copy */
(function(){
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};

  /* Sound is made here with an oscillator. Off until someone asks. */
  var ctx=null,on=false;
  try{on=sessionStorage.getItem('songbook-sound')==='1'}catch(e){}
  function tone(freq,len,type,vol,at){
    if(!on||!ctx) return;
    var t=ctx.currentTime+(at||0),o=ctx.createOscillator(),g=ctx.createGain();
    o.type=type||'triangle';o.frequency.setValueAtTime(freq,t);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol||.05,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+len);
    o.connect(g).connect(ctx.destination);o.start(t);o.stop(t+len+.02);
  }
  function wake(){var A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=ctx||new A();if(ctx.state==='suspended')ctx.resume()}
  var sound={
    get on(){return on},
    note:function(i){tone([261.6,293.7,329.6,392,440,523.3,587.3,659.3][i%8],.28,'triangle',.05)},
    tick:function(){tone(880,.05,'square',.012)},
    win:function(){[523.3,659.3,784,1046.5].forEach(function(f,i){tone(f,.4,'triangle',.05,i*.09)})}
  };
  window.songbook={sound:sound,still:still};
  var sw=document.querySelector('.sound');
  function paint(){if(sw)sw.setAttribute('aria-pressed',on?'true':'false')}
  if(sw){paint();sw.addEventListener('click',function(){on=!on;try{sessionStorage.setItem('songbook-sound',on?'1':'0')}catch(e){}paint();if(on){wake();sound.win()}})}
  if(on)addEventListener('pointerdown',wake,{once:true});

  /* text settles out of noise, left to right. The real text stays in aria-label while it runs. */
  var junk='#%&*+=<>/[]{}01ABCDEFKMNRSTXZ';
  window.songbook.scramble=function(el,ms){
    if(still||el.dataset.busy) return;
    var node=el.firstChild;if(!node||node.nodeType!==3||el.childNodes.length>1) return;
    var text=node.nodeValue,t0=performance.now();ms=ms||Math.min(900,260+text.length*12);
    el.dataset.busy='1';var hadLabel=el.hasAttribute('aria-label');if(!hadLabel)el.setAttribute('aria-label',text);
    (function step(now){
      var k=Math.min(1,(now-t0)/ms),n=Math.floor(k*text.length),out=text.slice(0,n);
      for(var i=n;i<text.length;i++) out+=/\s/.test(text[i])?text[i]:junk[Math.random()*junk.length|0];
      node.nodeValue=out;
      if(k<1) requestAnimationFrame(step); else{node.nodeValue=text;delete el.dataset.busy;if(!hadLabel)el.removeAttribute('aria-label')}
    })(t0);
  };
  if(!still&&'IntersectionObserver' in window){
    var seen=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){window.songbook.scramble(e.target);seen.unobserve(e.target)}})},{threshold:.6});
    $('[data-scramble]').forEach(function(el){seen.observe(el)});
  }

  /* lit squares, 60 px, like tiles on a dance floor; a few change every so often */
  $('.band').forEach(function(b){
    var title=b.querySelector('.script'); /* no square behind the title */
    var c=document.createElement('canvas'),x=c.getContext('2d'),cell=60,cols,cells,timer;b.prepend(c);c.setAttribute('aria-hidden','true');
    function size(){var w=b.clientWidth,h=b.clientHeight;cell=h/2;c.width=w;c.height=h;cols=Math.ceil(w/cell/2)*2+2;cells=[];for(var i=0;i<cols*2;i++)cells.push(Math.random()<.24?.12+Math.random()*.3:0);draw()}
    function draw(){x.clearRect(0,0,c.width,c.height);var off=(c.width-cols*cell)/2,box=b.getBoundingClientRect(),r=title&&title.getBoundingClientRect(),k=c.width/box.width;cells.forEach(function(a,i){if(a){var l=off+(i%cols)*cell,y=(i/cols|0)*cell;if(r&&l<(r.right-box.left+14)*k&&l+cell>(r.left-box.left-14)*k&&y<(r.bottom-box.top)*k&&y+cell>(r.top-box.top)*k)return;x.fillStyle='rgba('+(i%5?'255,77,190':'94,74,255')+','+a+')';x.fillRect(off+(i%cols)*cell,(i/cols|0)*cell,cell,cell)}})}
    size();addEventListener('resize',size);
    if(!still&&'IntersectionObserver' in window) new IntersectionObserver(function(es){clearInterval(timer);if(es[0].isIntersecting)timer=setInterval(function(){for(var n=0;n<3;n++){var i=Math.random()*cells.length|0;cells[i]=cells[i]?0:.12+Math.random()*.3}draw()},420)}).observe(b);
  });

  /* the footer has its own contact links, so the pinned ones step aside */
  var end=document.querySelector('.encore');
  if(end&&'IntersectionObserver' in window)new IntersectionObserver(function(e){document.documentElement.classList.toggle('at-end',e[0].isIntersecting)},{rootMargin:'0px 0px -30% 0px'}).observe(end);

  $('[data-copy]').forEach(function(b){b.addEventListener('click',function(){
    var t=b.dataset.copy,old=b._label=b._label||b.textContent;clearTimeout(b._timer);
    (navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){b.textContent='Copied'},function(){b.textContent=t}).then(function(){b._timer=setTimeout(function(){b.textContent=old},2200)});
  })});
  if(still)$('video[autoplay]').forEach(function(v){v.removeAttribute('autoplay');v.pause();v.controls=true});
})();
