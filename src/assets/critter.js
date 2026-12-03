// Spinning 8-bit voxel axolotl background. Tiny canvas, ~20fps, pauses when hidden.
(() => {
  const cv = document.getElementById("critter");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  const W = 128, S = 3; // logical size and per-voxel pixel scale
  cv.width = cv.height = W;

  // Build voxels: [x, y, z, colorKey]
  const v = [];
  const add = (x, y, z, c) => v.push([x, y, z, c]);
  for (let x = -5; x <= 5; x++) for (let y = 0; y <= 3; y++) for (let z = -3; z <= 3; z++) {
    if ((x / 5.4) ** 2 + ((y - 1.5) / 2.2) ** 2 + (z / 3.4) ** 2 <= 1) add(x, y, z, y === 0 ? "belly" : "body");
  }
  for (let i = 1; i <= 6; i++) add(-5 - i, 1 + (i > 3 ? 0 : 1), 0, "body"), add(-5 - i, 2, 0, i > 2 ? "fin" : "body"); // tail + fin
  for (let x = 5; x <= 8; x++) for (let y = 0; y <= 3; y++) for (let z = -2; z <= 2; z++) {
    if (((x - 6) / 2.6) ** 2 + ((y - 1.6) / 2.1) ** 2 + (z / 2.6) ** 2 <= 1) add(x, y, z, y === 0 ? "belly" : "body");
  }
  add(8, 2, -2, "eye"); add(8, 2, 2, "eye"); add(9, 1, -1, "blush"); add(9, 1, 1, "blush");
  for (const z of [-1, 1]) for (let k = 0; k < 3; k++) { // gills fan out on both sides of the head
    add(6, 3 + k, z * (3 + k), "gill"); add(7, 3 + k, z * (3 + k), "gill"); add(6, 4 + k, z * (3.7 + k), "gill");
  }
  for (const [x, z] of [[-3, -3], [-3, 3], [4, -3], [4, 3]]) { add(x, -1, z, "body"); add(x, -2, z, "belly"); }


  // 5x7 pixel font for the name tag
  const GLYPH = {
    W: ["10001","10001","10001","10101","10101","11011","10001"],
    O: ["01110","10001","10001","10001","10001","10001","01110"],
    P: ["11110","10001","10001","11110","10000","10000","10000"],
    Y: ["10001","10001","01010","00100","00100","00100","00100"],
  };
  const NAME = "WOOPY", PX = 3;
  function drawName(t, hue) {
    const w = NAME.length * 6 * PX - PX, x0 = Math.round((W - w) / 2);
    const y0 = 98 + Math.round(Math.sin(t * 3) * 4); // hover up and down
    ctx.fillStyle = `hsl(${(hue + 180) % 360} 70% 38%)`;
    [...NAME].forEach((ch, i) => GLYPH[ch].forEach((row, r) => [...row].forEach((bit, c) => {
      if (bit === "1") ctx.fillRect(x0 + (i * 6 + c) * PX, y0 + r * PX, PX, PX);
    })));
  }

  const base = { body: [345, 85, 72], belly: [20, 90, 88], fin: [300, 80, 62], gill: [310, 90, 55], eye: [250, 30, 10], blush: [350, 90, 70] };
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let last = 0, t = 0;

  function draw(ts) {
    t = ts / 1000;
    ctx.clearRect(0, 0, W, W);
    const a = t * 1.1, ca = Math.cos(a), sa = Math.sin(a);
    const wob = Math.sin(t * 3) * 0.25, cw = Math.cos(wob), sw = Math.sin(wob); // wacky roll
    const hue = (t * 25) % 360, bob = Math.sin(t * 4) * 2;
    const pts = v.map(([x, y, z, c]) => {
      const rx = x * ca + z * sa, rz = -x * sa + z * ca;       // spin around Y
      const ry = y * cw - rx * sw, rx2 = y * sw + rx * cw;     // roll around Z
      return [rx2, ry, rz, c];
    }).sort((p, q) => p[2] - q[2]);
    for (const [x, y, z, c] of pts) {
      const [h, s, l] = base[c];
      const shade = 0.85 + z * 0.02;
      ctx.fillStyle = `hsl(${(h + (c === "eye" ? 0 : hue)) % 360} ${s}% ${Math.min(90, l * 0.72 * shade)}%)`;
      ctx.fillRect(Math.round(W / 2 + x * S * 1.5 - S), Math.round(W / 2 + 4 - y * S * 1.5 + bob), S * 1.5 + 1, S * 1.5 + 1);
    }
    drawName(t, hue);
  }

  function loop(ts) {
    if (ts - last > 48) { last = ts; draw(ts); }
    requestAnimationFrame(loop);
  }
  draw(1.3);
  if (!reduce) requestAnimationFrame(loop);
})();
