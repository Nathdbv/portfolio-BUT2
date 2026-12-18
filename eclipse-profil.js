// Éclipse de la page À propos : un disque sombre plus grand que l'écran, bordé d'une lumière diffuse.
(() => {
  const canvas = document.querySelector('.corona canvas');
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
    uniform float t, density, unit;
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
      vec2 sky=uv*vec2(size.x/size.y,1.);
      vec2 p=(gl_FragCoord.xy-head)/unit;
      float r=length(p), d=max(0.,r-1.);
      vec2 n=p/max(r,.0001);

      // La lumière glisse lentement le long du bord gauche.
      float a=2.62+.16*sin(t*.11);
      float side=dot(n,vec2(cos(a),sin(a)));
      float heat=smoothstep(.1,1.,side);
      float cold=smoothstep(-1.,.35,side);

      // Grands plis de gaz, étirés le long du disque.
      vec2 q=vec2(r*1.5,0.)+n*1.7;
      vec2 warp=vec2(fbm(q+vec2(t*.016,0.)),fbm(q+vec2(5.2,1.3-t*.013)));
      float cloud=fbm(n*2.6+p*.7+warp*1.6);
      float reach=.45+1.1*cloud;

      vec3 c=ink;
      c+=petrol*cold*(1.-.85*heat)*exp(-d/(.5*reach))*1.6;
      c+=lagoon*cold*(1.-heat)*exp(-d/(.15*reach))*.5;
      c+=rust*heat*exp(-d/(.3*reach))*1.2;
      c+=gold*heat*heat*exp(-d/(.085*reach))*.6;
      c+=cream*pow(heat,3.)*exp(-d/.014)*.55;
      c+=vec3(.92,.84,.72)*.3*stars(sky,9.)*smoothstep(.12,.5,d);

      // Le disque : presque noir, à peine éclairé près du bord.
      float inside=max(0.,1.-r);
      vec3 disc=ink*.62+rust*.2*heat*exp(-inside*11.)+petrol*.3*exp(-inside*5.);
      // Un reflet pétrole donne du volume au côté nuit.
      disc+=petrol*(.35+1.1*cloud)*smoothstep(-.35,1.05,dot(p,vec2(.64,-.77)));
      disc+=rust*.16*smoothstep(.1,1.,dot(p,vec2(-.87,.5)));
      c=mix(disc,c,smoothstep(.989,1.007,r));

      c=1.-exp(-c*1.35);
      vec2 px=gl_FragCoord.xy/density;
      float grain=hash(floor(px)+fract(t*24.))+hash(floor(px*.61))-1.;
      gl_FragColor=vec4(c+grain*.06,1.);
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
  const time=loc('t'), head=loc('head'), unit=loc('unit');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let visible=true, frame, last=0, elapsed=0, w=1, h=1, ratio=1;
  function draw(now){
    if (!motion.matches) frame=requestAnimationFrame(draw);
    if (last && now-last<32) return;
    const dt=Math.min(.09,(now-last)/1000);
    last=now;
    elapsed+=dt;
    const narrow=w<h*1.1 || w<=760, small=Math.min(w*.5,innerHeight*.33);
    gl.uniform2f(head,(narrow?.86:.84)*canvas.width,narrow?canvas.height-(78+small*.72)*ratio:canvas.height*.47);
    gl.uniform1f(unit,narrow?small*ratio:Math.min(canvas.height*.58,canvas.width*.37));
    gl.uniform1f(time,motion.matches?0:elapsed);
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
    ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(900000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc('size'),canvas.width,canvas.height);
    gl.uniform1f(loc('density'),ratio);
    refresh();
  }
  canvas.addEventListener('webglcontextlost',()=>refresh());
  new ResizeObserver(resize).observe(sky);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(sky);
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  resize();
})();

// Le parcours tourne autour du disque : chaque étape suit la courbe et s'allume à son passage.
(() => {
  const limb=document.querySelector('.limb'), list=document.querySelector('#parcours ol');
  if(!limb) return;
  const steps=[...list.children], stage=limb.firstElementChild;
  const flat=matchMedia('(max-width:850px)');
  let waiting=false, current;
  function turn(){
    waiting=false;
    const box=stage.getBoundingClientRect(), top=list.getBoundingClientRect().top;
    const radius=stage.firstElementChild.offsetWidth/2, middle=box.top+box.height/2;
    let now=0;
    const shifts=steps.map((step,i)=>{
      const y=top+step.offsetTop;
      if(y<innerHeight*.52) now=i;
      const gap=Math.min(Math.abs(y+7-middle),radius*.8);
      return flat.matches?0:Math.sqrt(radius*radius-gap*gap)-radius;
    });
    steps.forEach((step,i)=>step.style.transform=shifts[i]?`translateX(${shifts[i].toFixed(1)}px)`:'');
    if(now!==current){current=now;steps.forEach((step,i)=>step.classList.toggle('now',i===now))}
  }
  const ask=()=>{if(!waiting){waiting=true;requestAnimationFrame(turn)}};
  list.classList.add('live');
  addEventListener('scroll',ask,{passive:true});
  new ResizeObserver(ask).observe(list);
  addEventListener('resize',ask);
  turn();
})();
