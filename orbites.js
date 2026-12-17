// La scène n'utilise aucune texture. Les distances sont exprimées en rayons.
(() => {
  const canvas = document.querySelector('.art canvas');
  const orbit = document.querySelector('.orbit');
  const hero = document.querySelector('.hero');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const art = canvas.parentElement;
  // Le décor reste masqué jusqu'à la première image ; sans rendu, la référence s'affiche quand même.
  const reveal = () => art.classList.add('on');
  setTimeout(reveal, 2500);
  const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false});
  function fallback() {
    // Affiche la référence uniquement si le navigateur ne peut pas rendre la scène.
    canvas.style.background = 'url("' + (document.documentElement.dataset.root || '') + 'Images/orbites/prisme.jpg") 50% 50% / cover';
    orbit.style.translate = '';
    reveal();
  }
  if (!gl) return fallback();

  const vertex = `
    attribute vec2 position;
    void main(){ gl_Position = vec4(position,0.,1.); }
  `;
  const fragment = `
    precision highp float;
    uniform vec2 center, mouse;
    uniform float radius, t, scale;
    const vec3 ink = vec3(.064,.069,.086);
    const vec3 sea = vec3(.034,.215,.226);
    const vec3 amber = vec3(1.,.57,.27);
    const vec3 fire = vec3(1.,.195,.078);
    const vec3 ember = vec3(.29,.027,.093);

    float bell(float x){return exp(-x*x);}
    float grain(vec2 p){
      vec3 a = fract(p.xyx*vec3(.1031,.1030,.0973));
      a += dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }

    vec3 stream(vec2 p){
      float y = p.y;
      float upper = smoothstep(-.65,.65,y);
      float d = max(abs(y)-.8,0.);
      float wave = .065*sin(y*2.-t*.62)+.04*sin(y*1.35+t*.47);
      float axis = .69*y + .13*d*d*sign(y) + wave
                   + (mouse.x-.63*mouse.y)*(.24-.13*d);
      float x = p.x-axis;
      float pulse = 1.+.085*sin(t*.8-y*2.7)+.035*sin(t*1.2+y*4.);
      float width = mix(.38+.095*d,.198-.022*min(d,3.),upper)*pulse;
      float u = x/width;
      float glow = bell(x/(width+.59))*mix(.95,.65,upper);
      vec3 c = mix(ink,sea,glow);
      c = mix(c,amber, 1.-smoothstep(.15,1.55,abs(u)*mix(x<0.?.76:1.22,1.,upper)));
      c = mix(c,fire,bell((u-.035)*1.6)*mix(1.,.29,upper));
      c = mix(c,ember,bell((u-.13)*2.65)*(1.-upper)*smoothstep(.42,1.22,-y));
      return c;
    }

    vec3 sphere(vec2 p, float r){
      // La normale de la surface incurve le reflet vers le bord.
      float z = sqrt(max(0.,1.-r*r));
      vec2 q = p - mouse*.155*z - vec2(.052*sin(t*.53),.046*cos(t*.65));
      float across = dot(q,vec2(.81,-.586)) + .16*(1.-z);
      float along = dot(q,vec2(.586,.81));
      float lobe = length(vec2(across/.36,along/.66));
      float rim = (1.-z)*smoothstep(-.56,.74,-p.y-.42*p.x);
      float sweep = -q.y-.44*q.x-.29*sin(3.*q.x+.24*sin(t*.7));
      float light = smoothstep(-.18,.79,sweep+.46*rim);
      vec3 c = mix(ink,sea,clamp(.65-.49*p.x+.21*p.y,0.,1.));
      c = mix(c,amber,1.-(1.-light)*smoothstep(.42,1.48,lobe));
      c = mix(c,ink,smoothstep(.55,1.12,p.y)*.65);
      c = mix(c,amber,smoothstep(.22,.91,rim));
      c = mix(c,fire,exp(-1.75*lobe*lobe)*1.15);
      c = mix(c,ember,exp(-5.3*lobe*lobe)*.93);
      return c;
    }

    void main(){
      vec2 p = (gl_FragCoord.xy-center)/radius;
      float r = length(p);
      vec3 c = stream(p);
      if(r<1.024) c = mix(sphere(p,r),c,smoothstep(.977,1.024,r));
      vec2 pixel = gl_FragCoord.xy/scale;
      float noise = grain(floor(pixel)) + grain(floor(pixel*.56)) - 1.;
      gl_FragColor = vec4(c+noise*.043,1.);
    }
  `;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex],[gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      console.warn(gl.getShaderInfoLog(shader));
      return fallback();
    }
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return fallback();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program,'position');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
  const uniform = name => gl.getUniformLocation(program,name);
  const center = uniform('center'), mouse = uniform('mouse'), time = uniform('t');
  const radius = uniform('radius'), scale = uniform('scale');
  let x=0, y=0, targetX=0, targetY=0, cx, cy, unit, ratio;
  let frame=0, last=0, elapsed=0, visible=true;
  function resize(){
    const rect = canvas.getBoundingClientRect();
    ratio = Math.min(devicePixelRatio, 1.75, Math.sqrt(1600000/(rect.width*rect.height)));
    canvas.width = Math.round(rect.width*ratio);
    canvas.height = Math.round(rect.height*ratio);
    gl.viewport(0,0,canvas.width,canvas.height);
    unit = orbit.clientWidth*.288;
    const anchor = getComputedStyle(orbit);
    cx = parseFloat(anchor.left) - canvas.offsetLeft;
    cy = rect.height - parseFloat(anchor.top);
    gl.uniform1f(radius,unit*ratio);
    gl.uniform1f(scale,ratio);
    refresh();
  }
  function draw(now){
    frame=0;
    const dt = Math.min(.06,(now-last)/1000);
    last=now;
    const still = reduced.matches;
    if (!still) elapsed+=dt;
    const t = still ? 0 : elapsed;
    const ease = 1-Math.exp(-dt*4.2);
    x = still ? 0 : x+(targetX-x)*ease;
    y = still ? 0 : y+(targetY-y)*ease;
    const dx = unit*(.056*Math.sin(t*.49)+x*.115);
    const dy = unit*(.046*Math.sin(t*.67)+y*.115);
    orbit.style.translate = dx+'px '+(-dy)+'px';
    gl.uniform2f(center,(cx+dx)*ratio,(cy+dy)*ratio);
    gl.uniform2f(mouse,x,y);
    gl.uniform1f(time,t);
    gl.drawArrays(gl.TRIANGLES,0,3);
    reveal();
    if (!still) frame=requestAnimationFrame(draw);
  }
  function refresh(){
    cancelAnimationFrame(frame);
    if (visible && !document.hidden) {
      frame=requestAnimationFrame(draw);
    } else {
      orbit.style.translate='';
    }
  }
  hero.addEventListener('pointermove',event=>{
    if (event.pointerType==='touch' || reduced.matches) return;
    const rect = canvas.getBoundingClientRect();
    targetX=Math.tanh((event.clientX-rect.left-cx)/(unit*1.65));
    targetY=Math.tanh((rect.bottom-event.clientY-cy)/(unit*1.65));
  });
  hero.addEventListener('pointerleave',()=>{ targetX=targetY=0; });
  new ResizeObserver(resize).observe(canvas);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()}).observe(canvas);
  document.addEventListener('visibilitychange',refresh);
  reduced.addEventListener('change',refresh);
  canvas.addEventListener('webglcontextlost',()=>{visible=false;refresh();fallback()});
  resize();
})();
