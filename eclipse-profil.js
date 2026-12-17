(() => {
  const canvas = document.querySelector('.gravity');
  // Le décor reste masqué jusqu'à la première image ; sans rendu, l'éclipse CSS s'affiche quand même.
  setTimeout(()=>canvas.parentElement.classList.add('on'),2500);
  const gl = canvas.getContext('webgl', { alpha:false, antialias:false, depth:false });
  if (!gl) return;
  const vertex = `
    attribute vec2 point;
    void main(){ gl_Position=vec4(point,0.,1.); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 size;
    uniform float t, focus, density;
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
    float bell(float v){return exp(-v*v);}

    // Des cellules fixes gardent les étoiles en place pendant le scintillement.
    float stars(vec2 p,float frequency){
      vec2 grid=p*frequency;
      vec2 cell=floor(grid);
      float seed=hash(cell);
      vec2 delta=fract(grid)-.16-.68*vec2(hash(cell+17.),hash(cell-13.));
      float twinkle=.5+.5*sin(seed*435.+t*(.9+seed*1.6));
      float d=length(delta);
      return smoothstep(.73,.99,seed)*(.21+.79*twinkle)*
        (bell(d*15.)+.18*bell(d*5.));
    }
    float terrain(vec2 p){
      mat2 m=mat2(1.7,1.3,-1.3,1.7);
      float v=.55*noise(p);
      p=m*p;
      v+=.26*noise(p);
      p=m*p;
      return v+.13*noise(p)+.06*noise(m*p);
    }
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      float radius=size.x*.213;
      vec2 p=(gl_FragCoord.xy-size*.5)/radius;
      float r=length(p), d=r-1.;
      vec2 n=p/max(r,.0001);
      vec3 ink=vec3(.063,.067,.086);
      float angle=.68+.34*sin(t*.128)+.18*focus;
      vec2 sun=vec2(cos(angle),sin(angle));
      float side=dot(n,sun);
      float heat=smoothstep(-.55,1.,side);
      float cloud=terrain(n*3.4+p*1.6+vec2(.045*t,0.));
      float fog=bell(d*(2.25-.8*cloud));
      vec3 c=mix(ink,vec3(.012,.245,.27),fog*(.58+.65*cloud));
      c+=vec3(.94,.84,.72)*(.42*stars(p,4.)+.24*stars(p,12.));
      // La source décentrée n'émerge que sur un flanc du disque.
      float limb=length(p-.104*sun)-.973;
      float corona=exp(-max(0.,limb)*(7.8-3.*cloud));
      c=mix(c,vec3(.98,.18,.048),corona*heat);
      c+=vec3(.36,.047,.012)*heat*bell(d*2.7)*(.6+cloud);
      c=mix(c,vec3(1.,.51,.19),(1.-smoothstep(-.02,.16,limb))*heat);
      c+=vec3(.09,.23,.19)*heat*bell(max(0.,limb)*32.);
      // Relief projeté sur l'hémisphère, à peine révélé par la lumière rasante.
      float z=sqrt(max(0.,1.-r*r));
      float rock=terrain(13.*p+vec2(4.*z+.027*t,2.*z));
      vec3 shade=vec3(.046,.044,.068)+vec3(.016,.01,.012)*rock;
      shade+=vec3(.24,.083,.045)*heat*exp(-z*4.)*(.25+1.5*rock);
      shade+=vec3(.004,.07,.085)*(1.-heat)*exp(-z*4.);
      c=mix(shade,c,smoothstep(-.8,.8,d*radius));
      vec3 rim=mix(vec3(.17,.62,.65),vec3(1.,.52,.19),smoothstep(-.92,.1,side));
      c+=rim*(.23+.6*heat)*exp(-abs(d)*radius*.96);
      c+=rim*(.08+.31*heat)*exp(-abs(d)*46.);
      // L'éclat suit exactement le bord extérieur, même au survol.
      vec2 q=p-sun*(1.+.7/radius);
      float pulse=.91+.09*sin(t*2.3);
      c+=vec3(1.,.38,.13)*pulse*exp(-length(q)*9.);
      c+=vec3(1.,.87,.63)*bell(length(q)*33.);
      vec2 ray=mat2(.91,-.415,.415,.91)*q;
      float spark=exp(-abs(ray.x)*160.-abs(ray.y)*8.)
                 +exp(-abs(ray.y)*190.-abs(ray.x)*13.);
      c+=vec3(2.7,1.75,1.24)*spark*pulse;
      vec2 px=gl_FragCoord.xy/density;
      float grain=hash(floor(px))+hash(floor(px*.61))-1.;
      float vignette=1.-smoothstep(.68,1.,length((uv-.5)*2.));
      c=mix(ink,clamp(c,0.,1.),vignette)+grain*.033;
      gl_FragColor=vec4(c,1.);
    }
  `;
  const program=gl.createProgram();
  for (const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) return;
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
  const time=loc('t'), focus=loc('focus');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=canvas.closest('.profile');
  const sky=canvas.parentElement;
  let visible=true, frame, last=0, elapsed=0, cursor=0, target=0;
  function draw(now){
    if (!motion.matches) frame=requestAnimationFrame(draw);
    if (last && now-last<32) return;
    const dt=Math.min(.09,(now-last)/1000);
    last=now;
    elapsed+=dt;
    cursor+=(target-cursor)*(1-Math.exp(-dt*3));
    gl.uniform1f(time,motion.matches?0:elapsed);
    gl.uniform1f(focus,motion.matches?0:cursor);
    gl.drawArrays(gl.TRIANGLES,0,3);
    sky.classList.add('rendering','on');
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    if (visible && !document.hidden && !gl.isContextLost()) frame=requestAnimationFrame(draw);
  }
  function size(){
    const w=sky.clientWidth*1.44,h=sky.clientHeight*1.18;
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(1450000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc('size'),canvas.width,canvas.height);
    gl.uniform1f(loc('density'),ratio);
    refresh();
  }
  hero.addEventListener('pointermove',e=>target=e.clientX/hero.clientWidth*2-1);
  hero.addEventListener('pointerleave',()=>target=0);
  canvas.addEventListener('webglcontextlost',()=>{sky.classList.remove('rendering');refresh()});
  new ResizeObserver(size).observe(sky);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(hero);
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  size();
})();
