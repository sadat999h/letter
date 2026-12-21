
/* =========================================
   DREAMY BACKGROUND + FLOATING SPARKLES
========================================= */

window.App = {
  reduced: () =>
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches,

  wait: (ms) =>
    new Promise((done) =>
      setTimeout(done, window.App.reduced() ? 0 : ms)
    ),

  random: (min, max) =>
    min + Math.random() * (max - min),
};

/* =========================================
   GENERATE BACKGROUND SPARKLES
========================================= */

(() => {
  const layer = document.querySelector("#sparkles");

  if (!layer) return;

  // Clear previously generated sparkles
  layer.replaceChildren();

  // Number of background sparkles
  const sparkleCount = 30;

  for (let i = 0; i < sparkleCount; i++) {
    const sparkle = document.createElement("span");

    sparkle.className = "sparkle";

    const size = App.random(7, 16);
    const duration = App.random(3.5, 7);
    const delay = App.random(0, 6);

    sparkle.style.left = `${App.random(2, 96)}%`;
    sparkle.style.top = `${App.random(2, 96)}%`;

    sparkle.style.setProperty("--s", `${size}px`);
    sparkle.style.setProperty("--d", `${duration}s`);
    sparkle.style.setProperty("--w", `-${delay}s`);

    // Decorative elements should not interrupt navigation
    sparkle.setAttribute("aria-hidden", "true");

    layer.appendChild(sparkle);
  }
})();
