/* Results: clips play only while in view */
(function(){
  var S=window.songbook||{},still='still' in S?S.still:matchMedia('(prefers-reduced-motion: reduce)').matches,all=function(s){return Array.prototype.slice.call(document.querySelectorAll('.scores '+s))};
  var watch=function(el,at,fn){if('IntersectionObserver' in window)new IntersectionObserver(function(e){fn(e[e.length-1].isIntersecting)},{threshold:at}).observe(el);else fn(true)};

  all('.r-play').forEach(function(b){
    var v=b.closest('.r-work').querySelector('video'),held=still,seen=false;
    function paint(){b.textContent=held?'Play':'Pause';b.setAttribute('aria-label',b.textContent+' '+b.dataset.clip)}
    function roll(){v.muted=true;var p=v.play();if(p)p.catch(function(e){if(e.name==='NotAllowedError'){held=true;paint()}})}
    v.controls=false;b.hidden=false;paint();
    b.addEventListener('click',function(){held=!held;paint();if(held)v.pause();else roll()});
    watch(v,.35,function(on){seen=on;if(!on)v.pause();else if(!held)roll()});
  });
})();
