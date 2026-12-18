// Nébuleuse de la page Apprentissage : un nuage de gaz replié, traversé de poussière sombre.
(() => {
  const canvas = document.querySelector('.nebula canvas');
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
      vec2 q=vec2(.86*p.x+.51*p.y,-.51*p.x+.86*p.y);

      // Le gaz se replie sur lui-même, très lentement.
      vec2 warp=vec2(fbm(q*1.9+vec2(t*.014,0.)),fbm(q*1.9+vec2(5.2,1.3-t*.011)));
      vec2 fold=q+(warp-.5)*.62;
      float body=exp(-(fold.x*fold.x*2.4+fold.y*fold.y*8.));
      float halo=exp(-(fold.x*fold.x*1.1+fold.y*fold.y*3.4));
      float cloud=fbm(q*2.4+warp*2.3);
      float veins=fbm(q*5.2+warp*3.1+3.);
      float gas=body*smoothstep(.2,.62,cloud);

      vec3 c=ink;
      c+=petrol*halo*(1.-.85*body)*smoothstep(.15,.6,warp.y)*1.5;
      c+=lagoon*halo*(1.-body)*smoothstep(.42,.74,veins)*.55;
      c+=rust*gas*1.2;
      c+=gold*pow(gas,2.4)*.36;
      c+=cream*pow(gas,7.)*.12;
      // Filaments de poussière sombre devant le gaz.
      c*=1.-.86*smoothstep(.43,.62,veins)*body;
      c+=vec3(.92,.84,.72)*(.3*stars(sky,8.)+.28*stars(sky,21.));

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
    const narrow=w<h*1.1 || w<=760;
    gl.uniform2f(head,(narrow?.52:.71)*canvas.width,narrow?canvas.height-(78+w*.46)*ratio:canvas.height*.53);
    gl.uniform1f(unit,narrow?canvas.width*1.05:canvas.height);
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

// Les étoiles d'une constellation s'allument au fil de la lecture des apprentissages.
(() => {
  const skills=[...document.querySelectorAll('.skill')].map(section=>({
    items:[...section.querySelectorAll('.proof')],
    chart:section.querySelector('.chart'),
    stars:[...section.querySelectorAll('.star')],
    links:[...section.querySelectorAll('.link')],
    at:null
  }));
  let waiting=false;
  function light(){
    waiting=false;
    const line=innerHeight*.62;
    for(const skill of skills){
      const at=skill.items.filter(item=>item.getBoundingClientRect().top<line).length-1;
      if(at===skill.at) continue;
      skill.at=at;
      skill.stars.forEach((star,i)=>{star.classList.toggle('lit',i<=at);star.classList.toggle('now',i===at)});
      skill.links.forEach(link=>link.classList.toggle('lit',+link.dataset.to<=at));
      skill.items.forEach((item,i)=>item.classList.toggle('now',i===at));
    }
  }
  const ask=()=>{if(!waiting){waiting=true;requestAnimationFrame(light)}};
  skills.forEach(skill=>skill.chart.classList.add('live'));
  addEventListener('scroll',ask,{passive:true});
  addEventListener('resize',ask);
  light();
})();
