(() => {
  'use strict';
  const one = s => document.querySelector(s);
  const all = s => [...document.querySelectorAll(s)];
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-width: 760px)');
  const mast = one('.mast'), menu = one('#menu'), opener = one('.menu-btn');
  const chapters = all('main > [data-mood], footer');
  const label = one('.mood b'), portrait = one('.switch');
  const tabs = all('.story-nav button'), stories = all('.stories article');
  let selected = 0;
  const settle = () => {
    all('img[src^="drawings/"], img[src^="ink/"]').forEach(image => {
      const source = image.getAttribute('src').split('#')[0] + (motion.matches ? '#still' : '');
      if (source !== image.getAttribute('src')) image.setAttribute('src',source);
    });
  };
  settle();
  motion.addEventListener('change',settle);
  function showMenu(open) {
    menu.classList.toggle('open',open);
    opener.setAttribute('aria-expanded',String(open));
    opener.setAttribute('aria-label',open ? 'Close menu' : 'Open menu');
    if (open) menu.querySelector("a").focus({preventScroll:true});
  }
  opener.addEventListener('click',() => showMenu(!menu.classList.contains('open')));
  document.addEventListener('click',e => {
    if (!opener.contains(e.target) && menu.classList.contains('open')) showMenu(false);
  });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) {showMenu(false); opener.focus();}
  });
  mast.addEventListener('focusout',e => {
    if (e.relatedTarget && !mast.contains(e.relatedTarget)) showMenu(false);
  });
  narrow.addEventListener('change',() => showMenu(false));
  let frame = false, current;
  function paint() {
    frame = false;
    const y = window.scrollY;
    const max = Math.max(document.documentElement.scrollHeight - innerHeight,1);
    let active = chapters[0];
    for (const next of chapters) {
      if (next.getBoundingClientRect().top < innerHeight * .45) active = next;
    }
    if (y >= max - 2) active = chapters[chapters.length - 1];
    const mood = active.id === 'results' ? stories[selected].dataset.mood : active.dataset.mood;
    if (label.textContent !== mood) {
      label.textContent = mood;
      if (!motion.matches) label.animate([{opacity:.1,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:220});
    }
    if (active !== current) {
      current = active;
      all('#menu a').forEach(link => link.classList.toggle('current', link.getAttribute('href') === '#' + current.id));
    }
    document.documentElement.style.setProperty('--read', (Math.min(1,Math.max(y/max,0))*100).toFixed(3)+'%');
    mast.classList.toggle('stuck', y>25);
  }
  const schedule = () => {if (!frame) {frame = true; requestAnimationFrame(paint);}};
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  new ResizeObserver(schedule).observe(document.body);
  paint();
  if (portrait) {
    portrait.addEventListener('click',() => {
      const showingPhoto = portrait.getAttribute('aria-pressed') !== 'true';
      portrait.setAttribute('aria-pressed',String(showingPhoto));
      one('.flip span').textContent = showingPhoto ? 'drawn me' : 'real me';
    });
    const art = one('.hero-art'), front = one('.cover.paper');
    const friend = one('.friend'), gaze = friend.querySelector('.gaze');
    function lookAt(x,y) {
      const bounds=friend.getBoundingClientRect();
      const dx=x-bounds.left-bounds.width*.45, dy=y-bounds.top-bounds.height*.46;
      const depth=Math.max(Math.hypot(dx,dy),60);
      gaze.style.transform='translate('+(dx/depth*4.7)+'px,'+(dy/depth*3.6)+'px)';
    }
    portrait.addEventListener('click',()=>{
      if(motion.matches) return;
      const at=portrait.getBoundingClientRect();
      lookAt(at.left+at.width*.5,at.top+at.height*.3);
      friend.animate([{rotate:'0deg'},{rotate:'-8deg',translate:'0 -8px'},{rotate:'4deg'},{rotate:'0deg'}],{duration:520});
    });
    front.addEventListener('pointermove',e => {
      if (motion.matches || e.pointerType !== 'mouse') return;
      lookAt(e.clientX,e.clientY);
      const r = front.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width - .5, v = (e.clientY - r.top) / r.height - .5;
      art.style.setProperty('--dx',u.toFixed(3));
      art.style.setProperty('--dy',v.toFixed(3));
    });
    front.addEventListener('pointerleave',() => {
      gaze.style.transform='';
      art.style.setProperty('--dx',0); art.style.setProperty('--dy',0);
    });
    const panel = one('.story-panel');
    // Share a result at the chapter heading so the three controls stay in view.
    const storyLinks = all('#results .story-anchor').map(anchor => '#' + anchor.id);
    function change(i,keyboard=false) {
      selected=(i+tabs.length)%tabs.length;
      tabs.forEach((tab,j) => {
        tab.setAttribute('aria-pressed',String(selected === j));
        stories[j].setAttribute('aria-hidden',String(selected !== j));
        stories[j].inert=selected!==j;
      });
      if (keyboard) tabs[selected].focus({preventScroll:true});
      one('.turn span').textContent = (selected+1) + ' / ' + tabs.length;
      if (location.hash !== storyLinks[selected]) {
        const inChapter = location.hash === '#results' || storyLinks.includes(location.hash);
        if (inChapter) history.replaceState(history.state, '', storyLinks[selected]);
        else history.pushState(null, '', storyLinks[selected]);
      }
      schedule();
    }
    function followStoryLink() {
      const index = storyLinks.indexOf(location.hash);
      if (index >= 0) change(index);
    }
    followStoryLink();
    window.addEventListener('hashchange',followStoryLink);
    tabs.forEach((tab,i) => {
      tab.addEventListener('click',() => change(i));
      tab.addEventListener('keydown',e => {
        if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
        if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
          e.preventDefault();change(i + (e.key==='ArrowRight'?1:-1),true);
        }
      });
    });
    one('.next').addEventListener('click',()=>change(selected+1));
    one('.prev').addEventListener('click',()=>change(selected-1));
    let start;
    panel.addEventListener('touchstart',e=>{start=e.touches.length===1 ? e.touches[0] : null;},{passive:true});
    panel.addEventListener('touchend',e=>{
      if (!start) return;
      const dx=e.changedTouches[0].clientX-start.clientX;
      const dy=e.changedTouches[0].clientY-start.clientY;
      if (Math.abs(dx)>56 && Math.abs(dx)>1.5*Math.abs(dy)) change(selected+(dx<0?1:-1));
      start=null;
    },{passive:true});
    const hasEntered = new IntersectionObserver(items=>{
      if (items[0].isIntersecting) {panel.classList.add('playing'); hasEntered.disconnect();}
    },{threshold:.12});
    hasEntered.observe(panel);
    const archive=one('.extras'), expand=one('.archive-toggle'), filters=all('.filters button');
    const pieces=all('.gallery figure');
    let open=false, mode='All';
    function refreshArchive() {
      expand.setAttribute('aria-expanded',String(open));
      expand.firstChild.textContent=open?'Show fewer ':'See all '+pieces.length+' ';
      one('.filters').hidden=!open;
      filters.forEach(btn=>btn.setAttribute('aria-pressed',String(mode===btn.textContent)));
      const subset = narrow.matches ? [0,3,9,10] : [0,1,9,10];
      pieces.forEach((figure,i)=>{
        figure.hidden=open ? mode!=='All' && figure.dataset.cat!==mode : !subset.includes(i);
        if (figure.hidden) figure.querySelector('video')?.pause();
      });
    }
    expand.addEventListener('click',()=>{open=!open; mode='All';refreshArchive();});
    filters.forEach(btn=>btn.addEventListener('click',()=>{mode=btn.textContent;refreshArchive();}));
    narrow.addEventListener('change',refreshArchive);
    refreshArchive();
    const topButton=document.createElement('button');
    topButton.className='pill fold';
    topButton.textContent='Close archive ↑';
    topButton.onclick=()=>{expand.click();expand.focus({preventScroll:true});archive.scrollIntoView();};
    one('#archive').append(topButton);
  }
  // Stop old previews when someone plays another one.
  document.addEventListener('play',e=>{
    if (e.target.tagName==='VIDEO') all('video').forEach(v=>{if(v!==e.target) v.pause();});
  },true);
  let clear;
  one('.copy').addEventListener('click',async()=>{
    const status=one('.mail [role]'), address=one('.mail a');
    try {await navigator.clipboard.writeText(address.textContent);status.textContent='Email copied';}
    catch {
      const selection=getSelection(), range=document.createRange();
      range.selectNodeContents(address);selection.removeAllRanges();selection.addRange(range);
      status.textContent=document.execCommand('copy')?'Email copied':'Select and copy';
    }
    clearTimeout(clear);clear=setTimeout(()=>{status.textContent='';},2100);
  });
})();
