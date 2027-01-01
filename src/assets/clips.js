// Story clips: <figure class="clip"><video ...></figure> plays silently while on screen.
(() => {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const clips = new Set();

  const play = (v) => v.play().catch(() => {}); // if autoplay is refused, the Play button stays

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(({ target: v, intersectionRatio }) => {
      if (intersectionRatio >= 0.5) {
        if (!reduce.matches && !v.dataset.stopped) play(v);
      } else {
        v.pause();
        v.muted = true;
      }
    });
  }, { threshold: [0, 0.5] });

  function button(parent, onClick) {
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", onClick);
    parent.appendChild(b);
    return b;
  }

  function setup(v) {
    if (clips.has(v)) return;
    clips.add(v);
    v.removeAttribute("controls"); // kept in the HTML for readers without JavaScript
    v.muted = v.loop = v.playsInline = true;

    const bar = document.createElement("div");
    bar.className = "clip-controls";
    v.after(bar);

    const toggle = button(bar, () => {
      if (v.paused) { delete v.dataset.stopped; play(v); }
      else { v.dataset.stopped = "1"; v.pause(); }
    });
    const label = () => { toggle.textContent = v.paused ? "Play" : "Pause"; };
    v.addEventListener("play", label);
    v.addEventListener("pause", label);
    label();

    if (v.hasAttribute("data-sound")) {
      const sound = button(bar, () => {
        const on = v.muted;
        clips.forEach((other) => { other.muted = true; });
        v.muted = !on;
        if (on) { delete v.dataset.stopped; play(v); }
      });
      const soundLabel = () => { sound.textContent = v.muted ? "Sound on" : "Sound off"; };
      v.addEventListener("volumechange", soundLabel);
      soundLabel();
    }
    observer.observe(v);
  }

  const scan = () => document.querySelectorAll(".clip video").forEach(setup);
  document.addEventListener("page:unlocked", scan); // password pages add their content late
  scan();
})();
