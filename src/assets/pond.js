// Pond background: iridescent oil-slick amoebas drifting over dark green water.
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
uniform vec2 r; uniform float t;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }

// Five wobbly metaballs that drift, merge and split: the sum is > 1 inside an amoeba.
float field(vec2 q, float asp){
  float F=0.;
  for(int i=0;i<5;i++){
    float fi=float(i);
    vec2 c=vec2(asp*(.5+.4*sin(t*.045*(1.+fi*.31)+fi*2.1)), .5+.4*sin(t*.038*(1.+fi*.23)+fi*3.7+1.));
    vec2 dv=q-c; float a=atan(dv.y,dv.x);
    float re=(.12+.03*fi)*(1.+.16*sin(2.*a+t*.35+fi*1.7)+.1*sin(3.*a-t*.5+fi*2.3));
    F+=re*re/max(dot(dv,dv),1e-4);
  }
  return F;
}
float thick(float F){ return 1.-1./max(F,1.); }   // film thickness: 0 at the rim, thicker toward the middle

void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y;
  vec2 p=vec2(uv.x*asp,uv.y);

  vec3 col=mix(vec3(.004,.016,.012),vec3(.014,.055,.04),uv.y);   // still, dark green water

  float e=.006, F=field(p,asp), tf=thick(F);
  vec2 g=vec2(thick(field(p+vec2(e,0.),asp))-tf, thick(field(p+vec2(0.,e),asp))-tf)/e;
  vec3 n=normalize(vec3(-g*.35,1.));                // surface of the film, from its own thickness

  float mask=smoothstep(.97,1.03,F);
  float ph=tf*2.6+n.x*1.1+n.y*.8+t*.025;            // thin-film phase
  vec3 irid=.5+.5*cos(6.2832*(vec3(0.,.33,.67)+ph));
  irid=mix(irid,vec3(.4,.9,.75),.4);
  float rim=exp(-pow((F-1.)*5.,2.));
  vec3 L=normalize(vec3(-.45,.55,.7));
  float spec=pow(max(dot(n,normalize(L+vec3(0.,0.,1.))),0.),70.);

  col=mix(col,irid*.5,mask*(.24+.26*tf));
  col+=irid*rim*.3;
  col+=mix(irid,vec3(1.),.5)*spec*mask*.9;

  col*=1.-.5*dot(uv-.5,uv-.5)*1.6;                  // vignette
  col+=(h(gl_FragCoord.xy+t)-.5)/255.;              // dither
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
  const uR = gl.getUniformLocation(pr, "r"), uT = gl.getUniformLocation(pr, "t");

  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const size = () => { // ~1/3 resolution, capped, so phones stay cool
    const k = Math.max(3, Math.sqrt((innerWidth * innerHeight) / 90000));
    cv.width = Math.max(64, Math.round(innerWidth / k)); cv.height = Math.max(64, Math.round(innerHeight / k));
    gl.viewport(0, 0, cv.width, cv.height);
  };
  const draw = (ms) => {
    gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, ms / 1000 + 20);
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
  draw(3000);
  start();
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { size(); draw(reduce ? 3000 : performance.now() - t0); }, 150); });
})();
