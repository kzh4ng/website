// Moonlit pond background: ripples from raindrops, a glittering moon reflection, and oil-slick amoebas.
// One fragment shader on a tiny canvas (stretched by CSS), ~24fps, paused when the tab is hidden.
(() => {
  const cv = document.getElementById("pond");
  if (!cv) return;
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" });
  if (!gl) return; // CSS fallback is a plain dark green pond

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 r; uniform float t; uniform vec3 uD[8]; // drops: x, y, age in seconds (<0 = unused)
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }

// Water surface: ring-wave packets spreading from raindrops (front moves at c, packet widens, amplitude decays
// with distance and age), plus a few faint long waves so the pond never goes perfectly flat.
float height(vec2 p){
  float s=0.;
  for(int i=0;i<8;i++){
    vec3 d=uD[i];
    if(d.z<0.) continue;
    float rr=length(p-d.xy), R=.2*d.z, w=.05+.012*d.z, e=(rr-R)/w;
    s+=.0026*exp(-d.z*.4)/(1.+rr*5.)*exp(-e*e)*sin(125.*(rr-R));
  }
  s+=.00025*(sin(dot(p,vec2(41.,23.))+t*.7)+sin(dot(p,vec2(-27.,37.))+t*.55)+sin(dot(p,vec2(11.,-53.))+t*.9));
  return s;
}

void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y;
  vec2 p=vec2(uv.x*asp,uv.y);

  // surface normal from the height field
  float e=.004, h0=height(p);
  vec2 sl=vec2(height(p+vec2(e,0.))-h0, height(p+vec2(0.,e))-h0)/e;
  vec3 n=normalize(vec3(-sl*1.25,1.));

  // looking across the pond: view ray varies over the screen; the moon sits at a fixed spot in the sky
  vec3 D=normalize(vec3((uv.x-.5)*.8,.25+.5*uv.y,-.7));
  vec3 M=normalize(vec3(-.176,.525,.7));          // reflects to roughly (.28,.55) on a flat pond
  vec3 rf=reflect(D,n);
  float s=max(dot(rf,M),0.);
  float glint=pow(s,1400.)*1.4+pow(s,70.)*.05;     // sharp glitter + soft halo

  // dim sky reflected in the water, with a few stars that shimmer as ripples pass
  vec3 sky=mix(vec3(.008,.025,.02),vec3(.03,.085,.065),smoothstep(.1,.9,rf.y));
  vec2 sc=rf.xy/max(rf.z,.2)*38.; vec2 ci=floor(sc);
  float star=step(.985,h(ci))*smoothstep(.45,0.,length(fract(sc)-.5));
  vec3 col=vec3(.003,.014,.01)+sky*.35+vec3(.8,.95,.9)*star*.35;
  col+=vec3(.75,.95,.85)*glint;
  col+=vec3(.05,.13,.1)*clamp(dot(n.xy,vec2(.55,.85))*5.,-1.,1.);   // ripples catching the light

  // oil-slick amoebas: merging metaballs floating on the surface, distorted by the ripples
  vec2 q=p+n.xy*.035; float F=0.;
  for(int i=0;i<5;i++){
    float fi=float(i);
    vec2 c=vec2(asp*(.5+.4*sin(t*.045*(1.+fi*.31)+fi*2.1)), .5+.4*sin(t*.038*(1.+fi*.23)+fi*3.7+1.));
    vec2 dv=q-c; float a=atan(dv.y,dv.x);
    float re=(.12+.03*fi)*(1.+.16*sin(2.*a+t*.35+fi*1.7)+.1*sin(3.*a-t*.5+fi*2.3));
    F+=re*re/max(dot(dv,dv),1e-4);
  }
  float mask=smoothstep(.97,1.03,F);
  float tf=1.-1./max(F,1.);                        // film thickness: thin at the rim, thick inside
  float ph=tf*2.6+n.x*.5+n.y*.4+t*.02;
  vec3 irid=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+ph));
  irid=mix(irid,vec3(.4,.9,.75),.45);
  float rim=exp(-pow((F-1.)*5.,2.));
  vec3 nf=normalize(vec3(n.xy*1.9,1.));
  float fs=pow(max(dot(reflect(D,nf),M),0.),600.)*2.2;
  col=mix(col,irid*.5,mask*(.22+.25*tf));
  col+=irid*rim*.28;
  col+=mix(irid,vec3(1.),.5)*fs*mask;

  col*=1.-.5*dot(uv-.5,uv-.5)*1.6;                 // vignette
  col+=(h(gl_FragCoord.xy+t)-.5)/255.;             // dither
  gl_FragColor=vec4(col,1.);
}`;

  const mk = (type, src) => {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
  };
  const vs = mk(gl.VERTEX_SHADER, VS), fs = mk(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return;
  const pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t"), uD = gl.getUniformLocation(pr, "uD");

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => { // ~1/3 resolution, capped, so phones stay cool
    const k = Math.max(3, Math.sqrt((innerWidth * innerHeight) / 90000));
    cv.width = Math.max(64, Math.round(innerWidth / k)); cv.height = Math.max(64, Math.round(innerHeight / k));
    gl.viewport(0, 0, cv.width, cv.height);
  };
  // raindrops: each spawns a ring wave; 8 slots reused round-robin
  const drops = Array.from({ length: 8 }, () => ({ x: 0, y: 0, t0: -1e9 }));
  let slot = 0, nextDrop = 0;
  const spawn = (sec, age) => {
    const d = drops[slot++ % 8];
    d.x = Math.random() * (cv.width / cv.height); d.y = 0.1 + Math.random() * 0.8; d.t0 = sec - (age || 0);
  };
  const buf = new Float32Array(24);
  const draw = (ms) => {
    const sec = ms / 1000;
    if (!reduce && sec >= nextDrop) { spawn(sec); nextDrop = sec + 1.4 + Math.random() * 3; }
    for (let i = 0; i < 8; i++) {
      const age = sec - drops[i].t0;
      buf[i * 3] = drops[i].x; buf[i * 3 + 1] = drops[i].y; buf[i * 3 + 2] = age > 10 ? -1 : age;
    }
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, sec); gl.uniform3fv(uD, buf);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  let raf = 0, last = 0, t0 = performance.now();
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 41) return; // ~24fps
    last = now; draw(now - t0);
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  size();
  [0.8, 2.2, 3.6, 5].forEach((a) => spawn(4, a)); nextDrop = 4 + 1;
  draw(4000);
  start();
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { size(); draw(reduce ? 4000 : performance.now() - t0); }, 150); });
})();
