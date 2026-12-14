// Moonlit pond background: iridescent amoebas drifting over dark green water.
// One fragment shader on a tiny canvas (stretched by CSS), ~24fps, paused when the tab is hidden.
(() => {
  const cv = document.getElementById("pond");
  if (!cv) return;
  const gl = cv.getContext("webgl", { antialias: false, alpha: false, depth: false, powerPreference: "low-power" });
  if (!gl) return; // CSS fallback is a plain dark green pond

  const VS = "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}";
  const FS = `
precision mediump float;
uniform vec2 r; uniform float t;
float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<4;i++){ v+=a*n(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return v; }
float field(vec2 p){
  vec2 q=vec2(fbm(p+vec2(0.,t*.045)), fbm(p+vec2(5.2,1.3)-vec2(t*.035,0.)));
  return fbm(p*.9+2.2*q+vec2(t*.02,-t*.03));
}
void main(){
  vec2 uv=gl_FragCoord.xy/r; float asp=r.x/r.y;
  vec2 p=vec2(uv.x*asp,uv.y)*3.3;

  // still water: black-green, a little lighter toward the far shore
  vec3 col=mix(vec3(.004,.02,.014),vec3(.015,.06,.045),uv.y);
  // moon glow + a shimmering reflection streak beneath it
  vec2 m=vec2(.72,.9);
  float ripple=sin(uv.y*140.+t*.9+n(vec2(uv.y*30.,t*.3))*6.)*.5+.5;
  float streak=exp(-pow((uv.x-m.x)*asp*5.5,2.))*smoothstep(.1,.9,uv.y)*(.35+.65*ripple);
  col+=vec3(.55,.8,.7)*(exp(-length((uv-m)*vec2(asp,1.))*3.2)*.10+streak*.06);

  // amoebas
  float e=.012;
  float f=field(p), fx=field(p+vec2(e,0.)), fy=field(p+vec2(0.,e));
  vec3 nrm=normalize(vec3(-(fx-f)/e*.05,-(fy-f)/e*.05,1.));
  float body=smoothstep(.46,.62,f);                   // soft-edged cell bodies
  float memb=exp(-pow((f-.5)*14.,2.));                 // glossy membrane rim
  float film=f*2.6+t*.04+nrm.x*1.5+nrm.y*1.1;         // thin-film phase
  vec3 irid=.5+.5*cos(6.2832*(vec3(.05,.3,.6)+film*.7));
  irid=mix(irid,vec3(.35,.95,.78),.4);                 // keep it pond-tinted
  vec3 L=normalize(vec3(.45,.7,.55));
  float spec=pow(max(dot(nrm,normalize(L+vec3(0.,0.,1.))),0.),55.);
  col+=irid*(body*.10+memb*.34);
  col+=mix(irid,vec3(1.),.55)*spec*(body*.7+memb*.9);

  col*=1.-.55*dot(uv-.5,uv-.5)*1.6;                    // vignette
  col+=(h(gl_FragCoord.xy+t)-.5)/255.;                 // dither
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
  const draw = (ms) => { gl.uniform2f(uR, cv.width, cv.height); gl.uniform1f(uT, ms / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3); };

  let raf = 0, last = 0, t0 = performance.now() - 20000;
  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (now - last < 41) return; // ~24fps
    last = now; draw(now - t0);
  };
  const start = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };
  const stop = () => { cancelAnimationFrame(raf); raf = 0; };

  size();
  draw(20000 + 3000);
  start();
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { size(); draw(performance.now() - t0); }, 150); });
})();
