/* LetterReveal + LetterPage: the small letter grows into the reading paper. */
(() => {
  const landing = document.querySelector("#landing");
  const reading = document.querySelector("#reading");
  const paper = document.querySelector("#paper");

  const paragraphs = document.querySelector("#paragraphs");
  for (const text of LETTER.letter.paragraphs) {
    const p = document.createElement("p");
    p.className = "reveal";
    p.textContent = text;
    paragraphs.append(p);
  }
  reading.querySelectorAll(".reveal").forEach((el, i) => (el.style.transitionDelay = `${i * 220}ms`));

  // String lights: rebuilt whenever the paper changes size, so the spacing stays even
  const lights = document.createElement("div");
  lights.className = "lights";
  lights.setAttribute("aria-hidden", "true");
  paper.append(lights);
  // First in the paper, so the words are painted on top of the glitter
  const stars = document.createElement("div");
  stars.className = "stars";
  stars.setAttribute("aria-hidden", "true");
  paper.prepend(stars);
  const STAR_COLORS = ["#e0ad3f", "#e27fa6", "#a98bd8", "#7fa6d9"];

  const COLORS = ["#f0789f", "#ffb347", "#ff9aa8", "#ffd27a"];
  // Stars already on the paper stay where they are. A taller paper only gets new ones below.
  let starW = 0, starH = 0;
  const addStars = (w, h) => {
    if (w !== starW) { stars.innerHTML = ""; starW = w; starH = 0; }
    if (h <= starH) return;
    // One dot for roughly every 4000 square pixels of paper
    stars.insertAdjacentHTML("beforeend", Array.from({ length: Math.round((w * (h - starH)) / 4000) }, (_, i) =>
      `<span class="star" style="left:${App.random(2, 98)}%;top:${App.random(starH, h)}px;--s:${App.random(2, 4)}px;--c:${STAR_COLORS[i % 4]};--d:${App.random(1.8, 3.6)}s;--w:-${App.random(0, 3)}s"></span>`
    ).join(""));
    starH = h;
  };

  const hang = () => {
    const w = paper.offsetWidth, h = paper.offsetHeight;
    if (!w || !h) return;
    addStars(w, h);
    const edge = parseFloat(getComputedStyle(paper).paddingLeft) / 2;
    const corners = [[edge, edge], [w - edge, edge], [w - edge, h - edge], [edge, h - edge]];
    const points = [];
    corners.forEach(([x, y], i) => {
      const [nx, ny] = corners[(i + 1) % 4];
      const n = Math.max(1, Math.round(Math.hypot(nx - x, ny - y) / 38));
      for (let k = 0; k < n; k++) points.push([x + ((nx - x) * k) / n, y + ((ny - y) * k) / n]);
    });
    // The wire sags a little towards the middle between two bulbs
    let d = `M${points[0]}`;
    points.forEach(([x, y], i) => {
      const [nx, ny] = points[(i + 1) % points.length];
      const mx = (x + nx) / 2, my = (y + ny) / 2;
      const sx = x === nx ? Math.sign(w / 2 - mx) * 5 : 0;
      const sy = y === ny ? Math.sign(h / 2 - my) * 5 : 0;
      d += ` Q${mx + sx},${my + sy} ${nx},${ny}`;
    });
    lights.innerHTML =
      `<svg width="${w}" height="${h}"><path d="${d}"/></svg>` +
      points.map(([x, y], i) =>
        `<span class="bulb" style="left:${x}px;top:${y}px;--c:${COLORS[i % 4]};--w:-${(i % 3) * 0.6}s"></span>`
      ).join("");
  };
  // While the hidden note slides open, the size changes on every frame.
  // Redraw once, after it has stopped, so the slide stays smooth.
  let timer = 0;
  new ResizeObserver(() => {
    clearTimeout(timer);
    if (!lights.firstChild) hang();
    else timer = setTimeout(hang, 120);
  }).observe(paper);

  App.letter = {
    async show() {
      const from = App.envelope.letter.getBoundingClientRect();
      paper.classList.add("arriving");
      // Take the envelope out of the page flow while the paper grows over it.
      const top = landing.getBoundingClientRect().top;
      Object.assign(landing.style, { position: "fixed", inset: `${top}px 0 auto 0`, pointerEvents: "none" });
      reading.hidden = false;
      window.scrollTo(0, 0);

      if (!App.reduced()) {
        const to = paper.getBoundingClientRect();
        const visible = Math.min(to.height, window.innerHeight);
        landing.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 550, fill: "forwards" });
        // Never wait on the animation alone: if a phone drops it, the letter still opens.
        await Promise.race([paper.animate(
          [
            { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / visible})` },
            { transform: "none" },
          ],
          { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" }
        ).finished.catch(() => {}), new Promise((done) => setTimeout(done, 1300))]);
      }
      landing.hidden = true;
      paper.classList.remove("arriving");
      reading.classList.add("shown");
      document.querySelector("#letterHeadline").focus({ preventScroll: true });
    },
    reset() {
      reading.hidden = true;
      reading.classList.remove("shown");
      landing.getAnimations().forEach((a) => a.cancel());
      landing.removeAttribute("style");
      landing.hidden = false;
    },
  };
})();
