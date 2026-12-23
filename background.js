/* =========================================
   DREAMY BACKGROUND + FLOATING STARS
========================================= */

window.App = {
  reduced: () =>
    window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches,

  wait: (ms) =>
    new Promise((done) =>
      setTimeout(
        done,
        window.App.reduced() ? 0 : ms
      )
    ),

  random: (min, max) =>
    min + Math.random() * (max - min),
};

/* =========================================
   GENERATE MAGICAL BACKGROUND STARS
========================================= */

(() => {
  const layer = document.querySelector("#sparkles");

  if (!layer) {
    console.warn("Sparkle container #sparkles not found.");
    return;
  }

  // Remove previously generated stars
  layer.replaceChildren();

  // Fewer stars on small screens keeps phones smooth
  const small = window.matchMedia("(max-width: 640px)").matches;
  const totalStars = small ? 18 : 30;
  const largeStars = small ? 5 : 8;
  const mediumStars = small ? 6 : 10;

  for (let i = 0; i < totalStars; i++) {
    const star = document.createElement("span");

    star.classList.add("sparkle");

    let size;

    // 8 large prominent stars
    if (i < largeStars) {
      star.classList.add("sparkle--large");
      size = App.random(23, 32);
    }

    // 10 medium stars
    else if (i < largeStars + mediumStars) {
      star.classList.add("sparkle--medium");
      size = App.random(15, 21);
    }

    // 12 small decorative stars
    else {
      size = App.random(10, 15);
    }

    const duration = App.random(3, 6);
    const delay = App.random(0, 5);

    // Random screen positioning
    star.style.left = `${App.random(4, 96)}%`;
    star.style.top = `${App.random(5, 95)}%`;

    // Individual animation settings
    star.style.setProperty("--s", `${size}px`);
    star.style.setProperty("--d", `${duration}s`);
    star.style.setProperty("--w", `-${delay}s`);

    // Accessibility
    star.setAttribute("aria-hidden", "true");

    layer.appendChild(star);
  }
})();
