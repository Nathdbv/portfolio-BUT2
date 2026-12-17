// Comète de la page Projets : noyau, chevelure, queue de poussière courbée et queue d’ions.
// Les distances sont exprimées en hauteurs d’écran, à partir du noyau.
(() => {
  const canvas = document.querySelector('.comet canvas');
  if (!canvas) return;
  const sky = canvas.parentElement;
  // Le décor reste masqué jusqu'à la première image ; sans rendu, le dégradé CSS s'affiche quand même.
  setTimeout(() => sky.classList.add('on'), 2500);
  const gl = canvas.getContext('webgl', { alpha:false, antialias:false, depth:false });
  if (!gl) return;
  const vertex = `
    attribute vec2 point;
    void main(){ gl_Position=vec4(point,0.,1.); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 size, head;
    uniform float t, density, focus;
    const vec3 ink=vec3(.063,.067,.086);
    const vec3 petrol=vec3(.014,.194,.218);
    const vec3 lagoon=vec3(.06,.52,.56);
    const vec3 rust=vec3(.93,.135,.035);
    const vec3 gold=vec3(1.,.52,.185);
    const vec3 cream=vec3(1.,.9,.7);
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    float fbm(vec2 p){
      float v=0.,a=.5;
      for(int i=0;i<4;i++){v+=a*noise(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}
      return v;
    }
    float bell(float v){return exp(-v*v);}
    float stars(vec2 p,float frequency){
      vec2 grid=p*frequency, cell=floor(grid);
      float seed=hash(cell);
      vec2 delta=fract(grid)-.16-.68*vec2(hash(cell+17.),hash(cell-13.));
      float twinkle=.5+.5*sin(seed*435.+t*(.9+seed*1.6));
      return smoothstep(.75,.99,seed)*(.2+.8*twinkle)*(bell(length(delta)*15.)+.15*bell(length(delta)*5.));
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      float unit=size.y;
      vec2 p=(gl_FragCoord.xy-head)/unit;
      // La queue part vers le haut à droite, à l’opposé du Soleil.
      float angle=.52+.02*focus;
      vec2 dir=vec2(cos(angle),sin(angle));
      vec2 side=vec2(-dir.y,dir.x);
      float s=dot(p,dir), across=dot(p,side);
      float r=length(p);
      float behind=smoothstep(-.02,.05,s);

      // Fond : brouillard pétrole qui suit la queue, étoiles et léger voile chaud.
      vec3 c=ink;
      float veil=fbm(uv*vec2(2.2,1.6)+vec2(t*.01,0.));
      c=mix(c,petrol,.55*smoothstep(.35,.8,veil)*smoothstep(1.5,.2,abs(across-.08*s*s)+.2*max(-s,0.)));
      c+=vec3(.92,.8,.63)*(.3*stars(uv*vec2(size.x/size.y,1.),9.)+.25*stars(uv*vec2(size.x/size.y,1.),23.));

      // Queue de poussière : large, courbée, chaude, striée de jets.
      float bend=across-.2*s*s-.03*s;
      float wide=.014+.2*pow(max(s,0.),.85);
      float fade=exp(-max(s,0.)*.95);
      float jets=fbm(vec2(s*4.-t*.45,bend/wide*1.6))*.75+.45*noise(vec2(s*14.-t*.9,bend/wide*5.));
      float dust=bell(bend/wide)*fade*behind*(.45+.75*jets);
      vec3 dustCol=mix(gold,rust,smoothstep(.05,.9,s));
      dustCol=mix(cream,dustCol,smoothstep(0.,.18,s));
      c+=dustCol*dust*1.25;
      c+=rust*.28*bell(bend/(wide*2.4))*fade*behind;

      // Queue d’ions : fine, droite, bleu lagon, filaments qui défilent vite.
      float ion=across+.07*s;
      float thin=.004+.035*max(s,0.);
      float strands=.55+.6*noise(vec2(s*9.-t*1.6,ion/thin*2.));
      c+=lagoon*bell(ion/thin)*exp(-max(s,0.)*.5)*behind*strands*1.1;
      c+=lagoon*.18*bell(ion/(thin*4.))*exp(-max(s,0.)*.7)*behind;

      // Chevelure et noyau.
      c+=gold*.6*exp(-r*r*600.)+rust*.25*exp(-r*r*120.)+petrol*.5*exp(-r*r*25.);
      c+=cream*exp(-r*r*9000.)*1.4;
      float flare=bell(across*900.)*exp(-abs(s)*16.)+bell(s*900.)*exp(-abs(across)*16.);
      c+=cream*flare*.45*(1.+.15*sin(t*1.3));

      c=1.-exp(-c*1.35);
      vec2 px=gl_FragCoord.xy/density;
      float grain=hash(floor(px)+fract(t*24.))+hash(floor(px*.61))-1.;
      float vignette=smoothstep(1.25,.35,length((uv-vec2(.55,.5))*vec2(1.,1.2)));
      c=mix(ink,c+grain*.06,.35+.65*vignette);
      gl_FragColor=vec4(c,1.);
    }
  `;
  const program=gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(shader)); return; }
    gl.attachShader(program,shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const point=gl.getAttribLocation(program,'point');
  gl.enableVertexAttribArray(point);
  gl.vertexAttribPointer(point,2,gl.FLOAT,false,0,0);
  const loc=name=>gl.getUniformLocation(program,name);
  const time=loc('t'), focus=loc('focus'), head=loc('head');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=canvas.closest('.hero');
  let visible=true, frame, last=0, elapsed=0, cursor=0, target=0, w=1, h=1, ratio=1;
  function draw(now){
    if (!motion.matches) frame=requestAnimationFrame(draw);
    if (last && now-last<32) return;
    const dt=Math.min(.09,(now-last)/1000);
    last=now;
    elapsed+=dt;
    cursor+=(target-cursor)*(1-Math.exp(-dt*3));
    const still=motion.matches;
    // Le noyau dérive lentement, et la souris l’incline à peine.
    const drift=still?0:Math.sin(elapsed*.21)*.008;
    const narrow=w<h*1.1;
    const hx=(narrow?.36:.52)+drift+(still?0:cursor*.01);
    const hy=narrow?.66:.44;
    gl.uniform2f(head,hx*canvas.width,hy*canvas.height);
    gl.uniform1f(time,still?0:elapsed);
    gl.uniform1f(focus,still?0:cursor);
    gl.drawArrays(gl.TRIANGLES,0,3);
    sky.classList.add('on');
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    if (visible && !document.hidden && !gl.isContextLost()) frame=requestAnimationFrame(draw);
  }
  function resize(){
    w=sky.clientWidth; h=sky.clientHeight;
    ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1500000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc('size'),canvas.width,canvas.height);
    gl.uniform1f(loc('density'),ratio);
    refresh();
  }
  hero.addEventListener('pointermove',e=>target=e.clientX/hero.clientWidth*2-1);
  hero.addEventListener('pointerleave',()=>target=0);
  canvas.addEventListener('webglcontextlost',()=>refresh());
  new ResizeObserver(resize).observe(sky);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(sky);
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  resize();
})();
