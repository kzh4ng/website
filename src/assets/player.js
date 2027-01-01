// Fading audio player: replaces the browser's default controls with a play/pause button,
// seek bar and time. Pausing and leaving the page (clicking a link) fade the sound out first.
(() => {
  const FADE_MS = 400;
  const audios = [...document.querySelectorAll("audio.fade-player")];
  if (!audios.length) return;

  // iOS Safari ignores programmatic volume, so fades can't work there; detect and skip them.
  const canFade = (() => { const a = new Audio(); a.volume = 0.5; return a.volume === 0.5; })();

  function fade(a, to, ms) {
    if (a._fade) { clearInterval(a._fade.timer); a._fade.done(); a._fade = null; }
    if (!canFade || a.volume === to) { a.volume = to; return Promise.resolve(); }
    const from = a.volume, t0 = performance.now();
    return new Promise((done) => {
      const timer = setInterval(() => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        a.volume = from + (to - from) * k;
        if (k >= 1) { clearInterval(timer); a._fade = null; done(); }
      }, 20);
      a._fade = { timer, done };
    });
  }

  async function play(a) {
    a._want = "play";
    a.volume = canFade ? 0 : 1;
    try { await a.play(); } catch { return; }
    if (a._want === "play") fade(a, 1, FADE_MS);
  }

  async function pause(a) {
    a._want = "pause";
    if (a.paused) return;
    await fade(a, 0, FADE_MS);
    if (a._want !== "pause") return; // user pressed play again mid-fade
    a.pause();
    a.volume = 1;
  }

  const fmt = (s) => {
    s = Math.max(0, Math.floor(s || 0));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };

  audios.forEach((a) => {
    a.removeAttribute("controls");
    a.preload = "metadata";
    const wrap = document.createElement("div");
    wrap.className = "player";
    wrap.innerHTML =
      '<button type="button" class="play" aria-label="Play" data-state="paused">' +
      '<svg class="i-play" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' +
      '<svg class="i-pause" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg></button>' +
      '<input class="seek" type="range" min="0" max="0" step="0.1" value="0" aria-label="Seek" disabled>' +
      '<span class="time" aria-hidden="true">0:00 / 0:00</span>';
    a.after(wrap);
    const btn = wrap.querySelector(".play"), seek = wrap.querySelector(".seek"), time = wrap.querySelector(".time");
    let dragging = false;

    const draw = () => {
      if (!dragging) seek.value = a.currentTime;
      time.textContent = fmt(a.currentTime) + " / " + fmt(a.duration);
    };
    const state = () => {
      const playing = !a.paused;
      btn.dataset.state = playing ? "playing" : "paused";
      btn.setAttribute("aria-label", playing ? "Pause" : "Play");
    };
    a.addEventListener("loadedmetadata", () => { seek.max = a.duration; seek.disabled = false; draw(); });
    a.addEventListener("timeupdate", draw);
    a.addEventListener("play", state);
    a.addEventListener("pause", state);
    a.addEventListener("ended", () => { a.volume = 1; state(); draw(); });
    if (a.readyState >= 1) a.dispatchEvent(new Event("loadedmetadata"));

    btn.addEventListener("click", () => (a.paused || a._want === "pause" ? play(a) : pause(a)));
    seek.addEventListener("input", () => { dragging = true; a.currentTime = seek.value; time.textContent = fmt(seek.value) + " / " + fmt(a.duration); });
    seek.addEventListener("change", () => { dragging = false; });
  });

  // Fade out before following a link that leaves this page.
  document.addEventListener("click", (e) => {
    const link = e.target.closest && e.target.closest("a[href]");
    if (!link || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
    const url = new URL(link.href, location.href);
    if (!/^https?:$/.test(url.protocol)) return;
    if (url.pathname === location.pathname && url.search === location.search) return; // same-page link
    const playing = audios.filter((a) => !a.paused);
    if (!playing.length) return;
    e.preventDefault();
    Promise.all(playing.map((a) => pause(a))).then(() => { location.href = link.href; });
  });
})();
