/* Cover. Two small shaders: a cloud printed in her own lines that bends under the pointer,
   and lettering with light running through it. Both stop when the cover is out of view. */
(function(){
  var cover=document.querySelector('.cover');if(!cover)return;
  var stage=cover.querySelector('.stage'),words=cover.querySelector('.words'),pic=words.querySelector('img'),lit=words.querySelector('canvas');
  var still=matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* every line here is one she wrote; they are all quoted on this site */
  var LINES=["We don't ask khana khaya, we say khana kha ke jana.","Doctor, mujhe IVF chahiye ya ICSI?","Sunset plans? Sorted. Goa, we're coming in hot.","15 अंडे निकले, लेकिन ट्रांसफर के दिन सिर्फ 1 एम्ब्रियो?","Almost every client walks in with Pinterest boards. And I get it.","One venue. A hundred different wedding stories.","My name is Insurance, but people call me…","A Birkin's value isn't just craftsmanship. It's scarcity and status.","2016 mein Jio launch hua aur…","When a seat is an inch too high, your posture suffers.","Khush khabri sirf 5 minutes mein!","I don't need sleep, I need ideas.","Today, jewelry is becoming deeply personal. Something chosen, not assigned.","Attending Zamna? Here's how to make the most of the night.","Before you arrive, we're already getting everything ready.","Not suitable for Indian roads.","Light up your reading moments.","What starts as an open lawn… comes together as a fully planned reception.","Each and every colour is beautiful.","We have news."];

  var VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var NOISE='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.03+vec2(17.,9.);a*=.5;}return s;}';
  function setup(c,fs,alpha){
    var gl=c.getContext('webgl',{antialias:false,alpha:alpha,premultipliedAlpha:true,powerPreference:'low-power'});if(!gl)return null;
    function sh(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))console.warn(gl.getShaderInfoLog(o));return o}
    var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.bindAttribLocation(pr,0,'p');gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))return null;gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    var u={};return{gl:gl,u:function(k){return k in u?u[k]:(u[k]=gl.getUniformLocation(pr,k))}};
  }
  function texture(gl,src){
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
    [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)});[gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER].forEach(function(k){gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR)});
  }

  /* ---- the cloud ---- */
  var A=setup(stage,['precision highp float;uniform vec2 r,cell;uniform float t,push;uniform vec4 quiet;uniform vec2 m;uniform sampler2D txt;',NOISE,
'float ball(vec2 p,vec2 c,vec2 s){return exp(-dot((p-c)/s,(p-c)/s));}',
'void main(){float as=r.x/r.y;vec2 px=gl_FragCoord.xy,p=vec2((px.x/r.x-.5)*as,px.y/r.y);',
/* the pointer bends the page like something under cloth */
'vec2 mp=vec2((m.x-.5)*as,m.y),d=p-mp;float q=length(d)+.0001;vec2 bend=d/q*(sin(q*34.-t*5.)*.5+.5)*exp(-q*q*26.)*push*.055;p-=bend;px-=bend*r.y;',
'vec2 id=floor(px/cell),c=(id+.5)*cell;vec2 b=vec2((c.x/r.x-.5)*as,c.y/r.y);float H=as*.5;',
'float w=fbm(b*3.2+vec2(t*.09,-t*.05)),w2=fbm(b*7.+vec2(-t*.13,3.+t*.04));',
'vec2 bw=b+(vec2(w,w2)-.5)*.2;float s=min(as,1.4)/1.4;',
'float right=ball(bw,vec2(H*(1.02+.05*sin(t*.31)),.44+.05*sin(t*.23)),vec2(.27,.21)*s)*1.6+ball(bw,vec2(H*1.02,.72+.03*sin(t*.4)),vec2(.22,.1)*s)*.7;',
'float left=ball(bw,vec2(-H*(1.02+.05*sin(t*.27+2.)),.32+.05*sin(t*.21+1.)),vec2(.29,.19)*s)*1.4;',
'vec3 pink=vec3(1.,.16,.68),vio=vec3(.62,.16,1.),cob=vec3(.3,.22,1.),amb=vec3(1.,.55,.25);',
'vec3 col=mix(pink,vio,smoothstep(.35,.75,w2))*right+mix(pink,amb,smoothstep(.52,.9,w)*.8)*left;',
'col*=.45+1.1*w;',
/* keep it dark where people read */
'float calm=1.-.9*exp(-pow(length((b-vec2(0.,.53))/vec2(.5*s,.3)),4.));col*=calm;',
/* and behind the two lines of introduction, the menu and the email */
'vec2 gap=max(max(quiet.xy-px,px-quiet.zw),0.)/r.y;float hush=smoothstep(.0,.14,length(gap));col*=mix(.0,1.,hush)*smoothstep(.02,.24,c.y/r.y)*smoothstep(1.,.86,c.y/r.y);',
'float v=clamp(max(col.r,max(col.g,col.b)),0.,1.);v=floor(v*9.+h(id)*.8)/9.;',
'float ink=texture2D(txt,px/r).r;',
/* light runs along some of the lines, left to right, as if each were being said */
'float rw=h(vec2(id.y,7.)),say=0.;if(rw>.5){float span=as+1.2,x=mod(t*(.10+.16*h(vec2(id.y,3.)))+rw*31.,span)-H-.6,dx=b.x-x;say=exp(-pow(max(dx,0.)/.012,2.))*exp(-max(-dx,0.)*5.5);}',
'float edge=clamp((right+left)*1.5+.10,0.,1.);say*=calm*hush*edge*smoothstep(.02,.24,c.y/r.y)*smoothstep(1.,.86,c.y/r.y);',
'vec3 hue=col/max(max(col.r,max(col.g,col.b)),.001);',
'vec3 o=hue*(ink*(.1+1.15*v)*step(.06,v)+v*v*.34);',
'o+=ink*hue*.02*hush;o+=ink*say*mix(vec3(1.,.5,.86),vec3(1.,.9,.96),say)*1.15;',
'vec2 sid=floor(px/(cell.y*2.6)),sf=fract(px/(cell.y*2.6))-.5;float st=step(.984,h(sid+3.))*(.4+.6*sin(t*1.4+h(sid)*30.));float arm=max(exp(-abs(sf.x)*60.)*exp(-abs(sf.y)*9.),exp(-abs(sf.y)*60.)*exp(-abs(sf.x)*9.));o+=vec3(1.,.86,.95)*max(st,0.)*arm*.7*calm;',
'gl_FragColor=vec4(o+vec3(.02,.008,.027),1.);}'].join('\n'),false);

  /* ---- the lettering ---- */
  var B=setup(lit,['precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;uniform sampler2D map;',NOISE,
'float L(float k,vec2 p){return texture2D(map,vec2(p.x,(4.-k+clamp(p.y,.003,.997))/5.)).r;}',
'vec3 ramp(float v){v=fract(v)*5.;vec3 a=vec3(1.,.66,.9),b=vec3(1.,.3,.74),c=vec3(.93,.02,.5),d=vec3(1.,.3,.3),e=vec3(1.,.68,.22);',
'if(v<1.)return mix(a,b,smoothstep(0.,1.,v));if(v<2.)return mix(b,c,v-1.);if(v<3.)return mix(c,d,smoothstep(0.,1.,v-2.));if(v<4.)return mix(d,e,v-3.);return mix(e,a,smoothstep(0.,1.,v-4.));}',
'float star(vec2 p,vec2 c,float s){vec2 d=abs(p-c)/s;return exp(-d.x*7.)*exp(-d.y*42.)+exp(-d.y*7.)*exp(-d.x*42.)+exp(-dot(d,d)*60.);}',
'void main(){vec2 p=gl_FragCoord.xy/r;vec2 e=1.6/r;float as=r.x/r.y;',
'float face=L(0.,p),hh=L(1.,p),line=L(2.,p),deep=L(3.,p),glow=L(4.,p);',
'vec2 g=vec2(L(1.,p+vec2(e.x,0.))-L(1.,p-vec2(e.x,0.)),L(1.,p+vec2(0.,e.y))-L(1.,p-vec2(0.,e.y)));vec3 nn=normalize(vec3(-g*2.6,.5));',
'vec2 q=vec2(p.x*as,p.y);float f=fbm(q*2.1+nn.xy*.55+vec2(t*.10,-t*.06));f+=.35*fbm(q*4.3-vec2(t*.13,t*.04)+f*1.4);',
'vec3 col=ramp(f*1.25+nn.y*.16-p.y*.25+t*.035+(m.x-.5)*.12);',
'vec3 l=normalize(vec3((m.x-.5)*1.2-.35,(m.y-.5)*.9+.65,.75));float sp=pow(max(dot(nn,l),0.),26.);col+=sp*.72;col*=.84+.3*smoothstep(-.4,.7,nn.y);',
'col*=mix(vec3(.62,.2,.5),vec3(1.),smoothstep(.05,.62,hh));float band=exp(-pow((q.x+q.y*.55-mod(t*.42,4.2)+.7)/.075,2.));col+=band*(.35+.5*hh)*vec3(1.,.93,.98);',
'vec3 rim=mix(vec3(1.,.84,.94),vec3(1.,.98,1.),p.y)+band*.1;vec3 side=mix(vec3(.17,.07,.62),vec3(.42,.26,1.),p.y);',
'vec3 o=mix(side,rim,line);o=mix(o,col,face);',
'float a=max(deep,glow*.34*(1.-deep));vec3 pre=mix(vec3(1.,.2,.7)*glow*.34,o*deep,deep);',
'float s1=star(q,vec2(.055*as,.40),.17)*(.55+.45*sin(t*1.7)),s2=star(q,vec2(.945*as,.36),.2)*(.55+.45*sin(t*1.3+2.)),s3=star(q,vec2(.80*as,.93),.1)*(.5+.5*sin(t*2.1+4.));',
'float ss=clamp(s1+s2+s3,0.,1.);pre+=mix(vec3(1.,.55,.3),vec3(1.),clamp(ss*1.3-.2,0.,1.))*ss;a=max(a,ss);',
'gl_FragColor=vec4(pre,a);}'].join('\n'),true);
  if(!A&&!B)return;

  var D=Math.min(window.devicePixelRatio||1,1.6),ready=false,run=false,raf=0,last=0,T=6,mx=.5,my=.5,tx=.5,ty=.5,push=0;
  var fontRow=function(px){return '400 '+px+'px "DM Mono","Baloo 2",ui-monospace,monospace'};
  function print(){
    /* the page of text the cloud lights up */
    var W=stage.width,H=stage.height,c=document.createElement('canvas'),x=c.getContext('2d'),size=12*D,row=17*D;c.width=W;c.height=H;
    x.fillStyle='#000';x.fillRect(0,0,W,H);x.fillStyle='#fff';x.font=fontRow(size);x.textBaseline='middle';
    for(var y=0,i=0;y*row<H;y++){var at=-((y*137)%420)*D;while(at<W){var s=LINES[i++%LINES.length];x.fillText(s,at,H-(y+.5)*row);at+=x.measureText(s).width+28*D}}
    texture(A.gl,c);A.gl.uniform2f(A.u('cell'),7.2*D,row);
    var c0=cover.getBoundingClientRect(),q=cover.querySelector('.intro').getBoundingClientRect();A.gl.uniform4f(A.u('quiet'),(q.left-c0.left)*D,H-(q.bottom-c0.top)*D,(q.right-c0.left)*D,H-(q.top-c0.top)*D);
  }
  function size(){
    if(A){stage.width=Math.round(cover.clientWidth*D);stage.height=Math.round(cover.clientHeight*D);A.gl.viewport(0,0,stage.width,stage.height);A.gl.uniform2f(A.u('r'),stage.width,stage.height);print()}
    if(B&&ready){var b=Math.min(window.devicePixelRatio||1,2);lit.width=Math.round(words.clientWidth*b);lit.height=Math.round(words.clientHeight*b);B.gl.viewport(0,0,lit.width,lit.height);B.gl.uniform2f(B.u('r'),lit.width,lit.height)}
    draw();
  }
  function draw(){
    if(A){A.gl.uniform1f(A.u('t'),T);A.gl.uniform2f(A.u('m'),mx,my);A.gl.uniform1f(A.u('push'),push);A.gl.drawArrays(4,0,3)}
    if(B&&ready){B.gl.uniform1f(B.u('t'),T);B.gl.uniform2f(B.u('m'),mx,my);B.gl.drawArrays(4,0,3)}
  }
  function loop(now){
    if(!run)return;raf=requestAnimationFrame(loop);if(now-last<30)return;
    T+=Math.min(now-last,60)/1000;last=now;mx+=(tx-mx)*.1;my+=(ty-my)*.1;push*=.955;draw();
  }
  if(A){size();if(document.fonts&&document.fonts.load)Promise.all([document.fonts.load('400 12px "DM Mono"'),document.fonts.load('600 12px "Baloo 2"','अ')]).then(size,function(){})}
  if(B){var map=new Image();map.onload=function(){texture(B.gl,map);ready=true;size();words.classList.add('live')};map.src='art/words-map.webp'}
  var wait;addEventListener('resize',function(){clearTimeout(wait);wait=setTimeout(size,120)});
  if(still)return;
  if(matchMedia('(pointer:fine)').matches)cover.addEventListener('pointermove',function(e){
    var r=cover.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=1-(e.clientY-r.top)/r.height;push=Math.min(1,push+Math.hypot(x-tx,y-ty)*7);tx=x;ty=y;
    words.style.transform='perspective(1100px) rotateY('+((x-.5)*10)+'deg) rotateX('+((y-.5)*8)+'deg)';
  });
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){run=e[0].isIntersecting;cancelAnimationFrame(raf);if(run){last=performance.now();raf=requestAnimationFrame(loop)}}).observe(cover);else{run=true;raf=requestAnimationFrame(loop)}
})();
