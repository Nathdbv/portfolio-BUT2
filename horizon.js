// Le repÃ¨re du shader est centrÃ© sur le point culminant de lâ€™horizon.
(() => {
  const canvas = document.querySelector('.sunrise canvas');
  // Le décor reste masqué jusqu'à la première image ; sans rendu, le dégradé CSS s'affiche quand même.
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
    uniform float t, frame, level, focus, density;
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
    void main(){
      float unit=min(size.x,size.y*1.72);
      vec2 p=(gl_FragCoord.xy-size*vec2(.5,level))/unit;
      float x=p.x,y=p.y;
      float mobile=1.-smoothstep(.72,1.35,size.x/size.y);
      float zoom=1.+.58*mobile;
      float width=1.+.12*mobile;
      float pixel=1./unit;
      float h=y+(.36+.16*mobile)*x*x*unit/size.x;
      vec3 base=vec3(.061,.065,.085);
      vec3 amber=vec3(1.,.39,.105);
      vec3 ivory=vec3(1.,.92,.68);
      // Fines couches de brume, Ã©tirÃ©es parallÃ¨lement Ã  lâ€™horizon.
      vec2 wind=vec2(x*6.+t*.047,h*112./zoom);
      float mist=.55*noise(wind)+.3*noise(wind*2.7)+.15*noise(wind*6.);
      float glow=bell(x/(.22*zoom));
      float haze=exp(-abs(h)/(.092*zoom));
      vec3 c=mix(base,vec3(.018,.32,.36),haze*(.9+.3*mist));
      c=mix(c,vec3(.87,.094,.035),bell(x/(.253*width))*bell(y/(.113*zoom))*(.84+.2*mist));
      float sunlight=1.+.17*sin(t*.78)+.06*sin(t*1.31);
      float spread=bell((x-focus*.024)/(.19*width));
      c+=vec3(.64,.16,.025)*sunlight*spread*exp(-abs(h)/(.079*zoom));
      c+=sunlight*amber*bell(x/(.31*width))*bell(h/(.046*zoom))*(.32+mist*.62);
      c+=vec3(.13,.14,.12)*(mist-.4)*bell(h/(.06*zoom));
      // La face sombre occulte le disque, la lumiÃ¨re rase encore son bord.
      vec3 land=base+vec3(.16,.024,.009)*glow*exp(-abs(h)/(.044*zoom));
      c=mix(land,c,smoothstep(-pixel,pixel,h));
      c+=mix(vec3(.085,.42,.46),amber,bell(x/.38))*exp(-abs(h)/(.008*zoom))*.75;
      c+=mix(amber,ivory,glow)*bell(h/(.00078+pixel))*.94;
      float flare=bell((x-focus*.024)/(.092*zoom));
      c+=ivory*flare*exp(-abs(y)/(.013*zoom))*sunlight;
      c+=sunlight*ivory*bell(h/(.0012+pixel))*bell(x/(.23*zoom))*.84;
      vec2 px=gl_FragCoord.xy/density;
      // Renouveler les deux tailles de grain, surtout dans les ombres.
      vec2 offset=fract(frame*vec2(.75487766,.56984029))*256.;
      float fine=hash(floor(px)+offset)-.5;
      float coarse=hash(floor(px*.61)-offset.yx)-.5;
      float shadows=1.-smoothstep(.06,.85,dot(c,vec3(.2126,.7152,.0722)));
      c=clamp(c,0.,1.)+(fine+.55*coarse)*(.023+.052*shadows);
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
  const time=loc('t'), grainFrame=loc('frame'), focus=loc('focus');
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  const hero=canvas.closest('.dawn');
  let visible=true, frame, last=0, elapsed=0, cursor=0, target=0;
  function draw(now){
    if (!motion.matches) frame=requestAnimationFrame(draw);
    if (last && Math.floor(now*24/1000)===Math.floor(last*24/1000)) return;
    const dt=Math.min(.09,(now-last)/1000);
    last=now;
    elapsed+=dt;
    gl.uniform1f(grainFrame,motion.matches?0:Math.floor(now*24/1000)%4096);
    cursor+=(target-cursor)*(1-Math.exp(-dt*3));
    gl.uniform1f(time,motion.matches?0:elapsed);
    gl.uniform1f(focus,motion.matches?0:cursor);
    gl.drawArrays(gl.TRIANGLES,0,3);
    canvas.classList.add('ready');
    canvas.parentElement.classList.add('on');
  }
  function refresh(){
    cancelAnimationFrame(frame);
    last=0;
    if (visible && !document.hidden && !gl.isContextLost()) frame=requestAnimationFrame(draw);
  }
  function size(){
    const w=hero.clientWidth,h=hero.clientHeight;
    const ratio=Math.min(devicePixelRatio,2,Math.sqrt(2200000/(w*h)));
    canvas.width=Math.round(w*ratio);
    canvas.height=Math.round(h*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(loc('size'),canvas.width,canvas.height);
    gl.uniform1f(loc('density'),ratio);
    gl.uniform1f(loc('level'),1-parseFloat(getComputedStyle(hero).getPropertyValue('--line'))/100);
    refresh();
  }
  hero.addEventListener('pointermove',e=>target=e.clientX/hero.clientWidth*2-1);
  hero.addEventListener('pointerleave',()=>target=0);
  canvas.addEventListener('webglcontextlost',()=>{canvas.classList.remove('ready');refresh()});
  new ResizeObserver(size).observe(hero);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(hero);
  motion.addEventListener('change',refresh);
  document.addEventListener('visibilitychange',refresh);
  size();
})();
