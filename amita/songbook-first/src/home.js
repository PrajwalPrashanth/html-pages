/* Homepage: stage lights, the karaoke screen, score lights, the songbook */
(function(){
  var S=window.songbook,still=S.still,$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))},one=function(s,r){return(r||document).querySelector(s)};
  var watch=function(el,fn,opt){if('IntersectionObserver' in window)new IntersectionObserver(function(e){fn(e[e.length-1].isIntersecting,e[e.length-1])},opt||{}).observe(el);else fn(true)};

  /* ---- stage lights: beams and haze, drawn as halftone dots ---- */
  (function(){
    var c=one('.stage'),cover=one('.cover'),gl=c.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
    if(!gl){c.style.background='radial-gradient(60% 70% at 100% 60%,#6b1450,transparent),radial-gradient(50% 60% at 0 80%,#2a1f9a,transparent)';return}
    var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
    var fs=[
'precision highp float;uniform vec2 r;uniform float t,cell;uniform vec2 m;',
'float h(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*45758.5);}',
'float beam(vec2 p,vec2 o,float a,float w){vec2 d=p-o;float s=sin(a),k=cos(a);vec2 q=vec2(d.x*k-d.y*s,d.x*s+d.y*k);float y=-q.y;return smoothstep(0.,.15,y)*exp(-pow(q.x/(w*(y+.05)),2.))*exp(-y*1.15);}',
'void main(){vec2 id=floor(gl_FragCoord.xy/cell),f=fract(gl_FragCoord.xy/cell)-.5;vec2 u=(id+.5)*cell/r;float as=r.x/r.y;vec2 p=vec2((u.x-.5)*as,u.y);',
'float half_=as*.5;',
'float a=beam(p,vec2(-half_*.92,1.12),.62+sin(t*.31)*.2,.17);',
'float b=beam(p,vec2(half_*.95,1.1),-.66+sin(t*.27+1.7)*.2,.19);',
'float d=beam(p,vec2(-half_*.35,1.15),.16+sin(t*.23+4.)*.26,.09)*.7;',
'float e=beam(p,vec2(half_*.4,1.15),-.2+sin(t*.29+2.6)*.24,.09)*.7;',
'float haze=exp(-pow(length((p-vec2(half_*1.02,.3+.04*sin(t*.4)))/vec2(.34,.3)),2.))*.95;',
'float haze2=exp(-pow(length((p-vec2(-half_*1.04,.2+.04*cos(t*.33)))/vec2(.4,.26)),2.))*.9;',
'vec2 mp=vec2((m.x-.5)*as,m.y);float spot=exp(-pow(length(p-mp)/.16,2.))*.34;',
'vec3 pink=vec3(1.,.2,.7),cob=vec3(.27,.2,1.),amb=vec3(1.,.62,.2);',
'vec3 col=pink*(a+haze+spot)+cob*(b+haze2*1.1)+amb*e*.75+pink*d*.8;',
'float calm=1.-.62*exp(-pow(length((p-vec2(0.,.5))/vec2(.56*min(as,1.3),.27)),4.));col*=calm;',
'float v=clamp(max(col.r,max(col.g,col.b)),0.,1.);',
'float rad=sqrt(v)*.52;float dot_=smoothstep(rad,rad-.16,length(f))*step(.03,v);',
'float star=step(.9965,h(id))*(.35+.65*sin(t*1.3+h(id+7.)*40.));star*=smoothstep(.34,.1,length(f));',
'gl_FragColor=vec4(col/max(v,.001)*(.3+.8*v)*dot_+vec3(1.,.93,.98)*max(star,0.)*.8+vec3(.02,.008,.027),1.);}'].join('\n');
    function sh(ty,s){var o=gl.createShader(ty);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o}
    var pr=gl.createProgram();gl.attachShader(pr,sh(35633,vs));gl.attachShader(pr,sh(35632,fs));gl.linkProgram(pr);gl.useProgram(pr);
    gl.bindBuffer(34962,gl.createBuffer());gl.bufferData(34962,new Float32Array([-1,-1,3,-1,-1,3]),35044);gl.enableVertexAttribArray(0);gl.bindAttribLocation(pr,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(pr,'p'),2,5126,false,0,0);
    var U=function(n){return gl.getUniformLocation(pr,n)},ur=U('r'),ut=U('t'),um=U('m'),uc=U('cell'),mx=.5,my=.5,tx=.5,ty=.5,run=false,raf,last=0,h1=one('.cover h1');
    function size(){var d=Math.min(devicePixelRatio||1,1.5);c.width=cover.clientWidth*d;c.height=cover.clientHeight*d;gl.viewport(0,0,c.width,c.height);gl.uniform2f(ur,c.width,c.height);gl.uniform1f(uc,Math.round(8*d));if(!run)draw(4000)}
    function draw(n){gl.uniform1f(ut,n/1000);gl.uniform2f(um,mx,my);gl.drawArrays(4,0,3)}
    function loop(n){if(!run)return;raf=requestAnimationFrame(loop);if(n-last<32)return;last=n;mx+=(tx-mx)*.08;my+=(ty-my)*.08;draw(n)}
    size();addEventListener('resize',size);
    if(still)return;
    if(matchMedia('(pointer:fine)').matches)cover.addEventListener('pointermove',function(e){tx=e.clientX/cover.clientWidth;ty=1-e.clientY/cover.clientHeight;h1.style.transform='perspective(1200px) rotateY('+((tx-.5)*9)+'deg) rotateX('+((ty-.5)*7)+'deg)'});
    watch(cover,function(v){run=v;cancelAnimationFrame(raf);if(v)raf=requestAnimationFrame(loop)});
  })();

  /* ---- clips play only while you can see them ---- */
  var roll=function(v){v.muted=true;var p=v.play();if(p)p.catch(function(){})};
  (function(){
    var v=one('.reel video'),b=one('.reel-b'),held=still,seen=false;
    function paint(){b.textContent=held?'Play':'Pause';b.setAttribute('aria-label',(held?'Play':'Pause')+" Dr. Kanak's reel")}
    v.controls=false;paint();
    b.addEventListener('click',function(){held=!held;paint();if(held)v.pause();else roll(v)});
    watch(v,function(on){seen=on;if(on&&!held)roll(v);else v.pause()},{threshold:.35});
  })();
  /* work clips play while the pointer or the keyboard is on them; otherwise they are still pictures */
  if(!still&&matchMedia('(hover:hover)').matches)$('.song').forEach(function(a){
    var v=one('video',a);if(!v)return;
    ['pointerenter','focus'].forEach(function(n){a.addEventListener(n,function(){roll(v)})});['pointerleave','blur'].forEach(function(n){a.addEventListener(n,function(){v.pause()})});
  });

  /* pinned sound switch hides while reading down */
  var lastY=scrollY;addEventListener('scroll',function(){var y=scrollY;if(Math.abs(y-lastY)<8)return;document.documentElement.classList.toggle('down',y>lastY&&y>200);lastY=y},{passive:true});
  watch(one('.cover'),function(v){document.documentElement.classList.toggle('past',!v)},{rootMargin:'-90px 0px 0px 0px'});

  /* ---- the karaoke screen ---- */
  (function(){
    var box=one('.screen'),tracks=$('.track',box),ball=one('.ball',box),at=0,playing=!still,seen=false,timers=[],btns=$('[data-play]'),btn=one('.remote [data-play]'),num=one('[data-at]');
    var later=function(f,ms){timers.push(setTimeout(f,ms))},clear=function(){timers.forEach(clearTimeout);timers=[]};
    function hop(w,ms){
      var b=box.getBoundingClientRect(),r=w.getBoundingClientRect(),x=r.left-b.left-box.clientLeft+Math.min(r.width/2,60),y=r.top-b.top-box.clientTop+2,px=ball._x==null?x-40:ball._x,py=ball._y==null?y:ball._y;
      ball._x=x;ball._y=y;ball.classList.add('up');
      if(ball.animate)ball.animate([{transform:'translate('+px+'px,'+py+'px)'},{transform:'translate('+(px+x)/2+'px,'+(Math.min(py,y)-26)+'px)',easing:'ease-in'},{transform:'translate('+x+'px,'+y+'px)'}],{duration:Math.min(ms,320),fill:'forwards',easing:'ease-out'});
    }
    function stop(){clear();tracks.forEach(function(t){var v=one('video',t);if(v)v.pause()})}
    function sing(){
      stop();var t=tracks[at],ws=$('.w',t),v=one('video',t);
      ws.forEach(function(w){w.classList.remove('sung')});ball._x=null;ball.classList.remove('up');void t.offsetWidth;
      if(v){var p=v.play();if(p)p.catch(function(){})}
      var wait=700;
      ws.forEach(function(w,i){var ms=150+Math.min(w.textContent.length,12)*46;w.style.setProperty('--t',ms+'ms');later(function(){w.classList.add('sung');hop(w,ms);S.sound.note(i*3+at)},wait);wait+=ms+40});
      later(function(){ball.classList.remove('up')},wait+500);
      /* never change the song under someone who is on its link */
      later(function on(){if(box.contains(document.activeElement))later(on,1000);else show(at+1)},wait+2600);
    }
    function show(n,quiet){
      at=(n+tracks.length)%tracks.length;tracks.forEach(function(t,i){t.classList.toggle('on',i===at);t.inert=i!==at});if(num)num.textContent=at+1;
      if(playing&&seen)sing();else{stop();$('.w',tracks[at]).forEach(function(w){w.style.setProperty('--t','0s');w.classList.add('sung')});ball.classList.remove('up')}
    }
    function set(p){playing=p;btn.textContent=p?'Pause':'Play';show(at)}
    $('[data-go]').forEach(function(b){b.addEventListener('click',function(){S.sound.tick();show(at+Number(b.dataset.go))})});
    btns.forEach(function(b){b.addEventListener('click',function(){S.sound.tick();set(!playing)})});
    tracks.forEach(function(t){var v=one('video',t);if(v)v.controls=false});btn.textContent=playing?'Pause':'Play';show(0);
    watch(box,function(v){if(v===seen)return;seen=v;if(v)show(at);else stop()},{threshold:.35});
    document.addEventListener('visibilitychange',function(){if(document.hidden)stop();else if(seen)show(at)});
  })();

  /* ---- every light on the score screens is a real count ---- */
  if(!still)$('.lights').forEach(function(l){
    var n=l.querySelectorAll('use').length;l.style.setProperty('--gap',Math.round(1300/n)+'ms');
    if(l.getBoundingClientRect().top<innerHeight)return;l.classList.add('wait');var done=false;
    watch(l,function(v){if(v&&!done){done=true;l.classList.remove('wait');S.sound.win()}},{threshold:.3});
  });

  /* ---- songbook ---- */
  (function(){
    var rows=$('.list a'),peek=one('.peek-s'),pc=one('.peek .code'),pn=one('.peek-n'),dlg=one('.view'),vm=one('.view-m'),vt=one('.view-t'),bar=one('.view-c'),shut=one('[data-shut]'),opener=null,at=0;
    function media(a,big){
      var src=a.getAttribute('href'),el;
      if(/\.mp4$/.test(src)){el=document.createElement('video');el.src=src;el.poster=a.dataset.thumb;el.muted=el.loop=el.playsInline=true;el.controls=!!big;if(!still)el.autoplay=true}
      else{el=new Image();el.src=src}
      if(el.alt!==undefined)el.alt=one('.song-t',a).textContent;return el;
    }
    function look(i,quiet){at=i;rows.forEach(function(r,k){r.classList.toggle('at',k===i)});if(quiet){var pic=new Image();pic.alt='';pic.src=rows[i].dataset.thumb;peek.replaceChildren(pic)}else peek.replaceChildren(media(rows[i]));pc.textContent=one('.code',rows[i]).textContent;pn.textContent=one('.song-a',rows[i]).textContent}
    function open(i){at=(i+rows.length)%rows.length;if(at>11)all();vm.replaceChildren(media(rows[at],true));vt.textContent=one('.song-t',rows[at]).textContent+' · '+one('.song-a',rows[at]).textContent;if(!dlg.open){opener=rows[at];dlg.showModal();shut.focus()}else if(!bar.contains(document.activeElement))shut.focus()}
    if(!dlg.showModal)return;
    rows.forEach(function(a,i){
      a.addEventListener('pointerenter',function(e){if(e.pointerType==='mouse'){look(i);S.sound.note(i)}});a.addEventListener('focus',function(){look(i)});
      a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();open(i)});
    });
    var list=one('.list'),more=one('.more');
    function all(){list.classList.add('all')}
    more.addEventListener('click',function(){all();rows[12].focus()});
    if(/^#b\d+$/.test(location.hash)){all();var hit=one(location.hash);if(hit)hit.scrollIntoView()}
    look(0,true);
    $('[data-step]',dlg).forEach(function(b){b.addEventListener('click',function(){open(at+Number(b.dataset.step))})});
    shut.addEventListener('click',function(){dlg.close()});
    dlg.addEventListener('click',function(e){if(e.target===dlg||e.target===vm)dlg.close()});
    dlg.addEventListener('keydown',function(e){if(e.key==='ArrowRight')open(at+1);if(e.key==='ArrowLeft')open(at-1)});
    dlg.addEventListener('close',function(){vm.replaceChildren();if(opener)opener.focus()});
  })();
})();
