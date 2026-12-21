/* DreamyBackground + FloatingParticles */
window.App = {
  reduced: () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  wait: (ms) => new Promise((done) => setTimeout(done, window.App.reduced() ? 0 : ms)),
  random: (min, max) => min + Math.random() * (max - min),
};

(() => {
  const layer = document.querySelector("#sparkles");
  for (let i = 0; i < 24; i++) {
    const s = document.createElement("span");
    s.className = "sparkle";
    s.style.cssText = `left:${App.random(2, 96)}%;top:${App.random(2, 96)}%;--s:${App.random(7, 16)}px;--d:${App.random(4, 8)}s;--w:-${App.random(0, 8)}s`;
    layer.append(s);
  }
})();
