/* Homepage: the pinned menu, the TV that lights her lines word by word, and the list of smaller work.
   The cover is in hero.js and the results are in results.js. */
(function(){
  var S=window.songbook,still=S.still,$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))},one=function(s,r){return(r||document).querySelector(s)};
  var watch=function(el,fn,opt){if('IntersectionObserver' in window)new IntersectionObserver(function(e){fn(e[e.length-1].isIntersecting,e[e.length-1])},opt||{}).observe(el);else fn(true)};

  var roll=function(v){v.muted=true;var p=v.play();if(p)p.catch(function(){})};
  /* work clips play while the pointer or the keyboard is on them; otherwise they are still pictures */
  if(!still&&matchMedia('(hover:hover)').matches)$('.piece').forEach(function(a){
    var v=one('video',a);if(!v)return;
    ['pointerenter','focus'].forEach(function(n){a.addEventListener(n,function(){roll(v)})});['pointerleave','blur'].forEach(function(n){a.addEventListener(n,function(){v.pause()})});
  });

  /* pinned sound switch hides while reading down */
  var lastY=scrollY;addEventListener('scroll',function(){var y=scrollY;if(Math.abs(y-lastY)<8)return;document.documentElement.classList.toggle('down',y>lastY&&y>200);lastY=y},{passive:true});
  watch(one('#top'),function(v){document.documentElement.classList.toggle('past',!v)},{rootMargin:'-90px 0px 0px 0px'});

  /* ---- the TV ---- */
  (function(){
    var box=one('.screen'),tracks=$('.track',box),ball=one('.ball',box),at=0,playing=!still,seen=false,timers=[],btns=$('[data-play]'),btn=one('.remote [data-play]'),num=one('[data-at]');
    var later=function(f,ms){timers.push(setTimeout(f,ms))},clear=function(){timers.forEach(clearTimeout);timers=[]};
    function hop(w,ms){
      var b=box.getBoundingClientRect(),r=w.getBoundingClientRect(),x=r.left-b.left-box.clientLeft+Math.min(r.width/2,60),y=r.top-b.top-box.clientTop+2,px=ball._x==null?x-40:ball._x,py=ball._y==null?y:ball._y;
      ball._x=x;ball._y=y;ball.classList.add('up');
      if(ball.animate)ball.animate([{transform:'translate('+px+'px,'+py+'px)'},{transform:'translate('+(px+x)/2+'px,'+(Math.min(py,y)-26)+'px)',easing:'ease-in'},{transform:'translate('+x+'px,'+y+'px)'}],{duration:Math.min(ms,320),fill:'forwards',easing:'ease-out'});
    }
    function stop(){clear();tracks.forEach(function(t){var v=one('video',t);if(v)v.pause()})}
    function light(){
      stop();var t=tracks[at],ws=$('.w',t),v=one('video',t);
      ws.forEach(function(w){w.classList.remove('lit')});ball._x=null;ball.classList.remove('up');void t.offsetWidth;
      if(v){var p=v.play();if(p)p.catch(function(){})}
      var wait=700;
      ws.forEach(function(w,i){var ms=150+Math.min(w.textContent.length,12)*46;w.style.setProperty('--t',ms+'ms');later(function(){w.classList.add('lit');hop(w,ms);S.sound.note(i*3+at)},wait);wait+=ms+40});
      later(function(){ball.classList.remove('up')},wait+500);
      /* never change the line under someone who is on its link */
      later(function on(){if(box.contains(document.activeElement))later(on,1000);else show(at+1)},wait+2600);
    }
    function show(n,quiet){
      at=(n+tracks.length)%tracks.length;tracks.forEach(function(t,i){t.classList.toggle('on',i===at);t.inert=i!==at});if(num)num.textContent=at+1;
      if(playing&&seen)light();else{stop();$('.w',tracks[at]).forEach(function(w){w.style.setProperty('--t','0s');w.classList.add('lit')});ball.classList.remove('up')}
    }
    function set(p){playing=p;btn.textContent=p?'Pause':'Play';show(at)}
    $('[data-go]').forEach(function(b){b.addEventListener('click',function(){S.sound.tick();show(at+Number(b.dataset.go))})});
    btns.forEach(function(b){b.addEventListener('click',function(){S.sound.tick();set(!playing)})});
    tracks.forEach(function(t){var v=one('video',t);if(v)v.controls=false});btn.textContent=playing?'Pause':'Play';show(0);
    watch(box,function(v){if(v===seen)return;seen=v;if(v)show(at);else stop()},{threshold:.35});
    document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(seen)show(at)});
  })();

  /* ---- more work ---- */
  (function(){
    var rows=$('.list a'),peek=one('.peek-s'),pn=one('.peek-n'),dlg=one('.view'),vm=one('.view-m'),vt=one('.view-t'),bar=one('.view-c'),shut=one('[data-shut]'),opener=null,at=0,FIRST=8; /* rows shown before "Show all"; the same number is in home.css */
    function media(a,big){
      var src=a.getAttribute('href'),el;
      if(/\.mp4$/.test(src)){el=document.createElement('video');el.src=src;el.poster=a.dataset.thumb;el.muted=el.loop=el.playsInline=true;el.controls=!!big;if(!still)el.autoplay=true}
      else{el=new Image();el.src=src}
      if(el.alt!==undefined)el.alt=one('.row-t',a).textContent;return el;
    }
    function look(i,quiet){at=i;rows.forEach(function(r,k){r.classList.toggle('at',k===i)});if(quiet){var pic=new Image();pic.alt='';pic.src=rows[i].dataset.thumb;peek.replaceChildren(pic)}else peek.replaceChildren(media(rows[i]));pn.textContent=one('.row-a',rows[i]).textContent}
    function open(i){at=(i+rows.length)%rows.length;if(at>=FIRST)all();vm.replaceChildren(media(rows[at],true));vt.textContent=one('.row-t',rows[at]).textContent+' · '+one('.row-a',rows[at]).textContent;if(!dlg.open){opener=rows[at];dlg.showModal();shut.focus()}else if(!bar.contains(document.activeElement))shut.focus()}
    if(!dlg.showModal)return;
    rows.forEach(function(a,i){
      a.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){look(i);S.sound.note(i)}});a.addEventListener('focus',function(){look(i)});
      a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();open(i)});
    });
    var list=one('.list'),more=one('.more');
    function all(){list.classList.add('all')}
    more.addEventListener('click',function(){all();rows[FIRST].focus()});
    if(/^#b\d+$/.test(location.hash)){all();var hit=one(location.hash);if(hit)hit.scrollIntoView()}
    look(0,true);
    $('[data-step]',dlg).forEach(function(b){b.addEventListener('click',function(){open(at+Number(b.dataset.step))})});
    shut.addEventListener('click',function(){dlg.close()});
    dlg.addEventListener('click',function(e){if(e.target===dlg||e.target===vm)dlg.close()});
    dlg.addEventListener('keydown',function(e){if(e.key==='ArrowRight')open(at+1);if(e.key==='ArrowLeft')open(at-1)});
    dlg.addEventListener('close',function(){vm.replaceChildren();if(opener)opener.focus()});
  })();
})();
