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
        await paper.animate(
          [
            { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / visible})` },
            { transform: "none" },
          ],
          { duration: 900, easing: "cubic-bezier(.4,0,.2,1)" }
        ).finished;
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
