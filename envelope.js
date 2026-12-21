/* Envelope3D + WaxSeal: heart glows, seal fades, flap turns, letter rises. */
(() => {
  const landing = document.querySelector("#landing");
  const seal = document.querySelector("#seal");
  const flap = document.querySelector("#envFlap");
  const letter = document.querySelector("#envLetter");
  const burst = document.querySelector("#burst");

  function sparkle() {
    for (let i = 0; i < 14; i++) {
      const s = document.createElement("span");
      const angle = (i / 14) * Math.PI * 2;
      const distance = App.random(50, 110);
      s.className = "sparkle";
      s.style.cssText = `--s:${App.random(8, 18)}px;--x:${Math.cos(angle) * distance}px;--y:${Math.sin(angle) * distance}px`;
      burst.append(s);
    }
  }

  App.envelope = {
    seal,
    letter,
    async open() {
      seal.disabled = true;
      seal.classList.add("glow");
      await App.wait(450);
      if (!App.reduced()) sparkle();
      seal.classList.add("gone");
      landing.classList.add("opening");
      await App.wait(400);
      flap.classList.add("open");
      // Halfway round, the flap passes behind the letter.
      await App.wait(550);
      flap.classList.add("behind");
      await App.wait(550);
      letter.classList.add("rise");
      await App.wait(1150);
    },
    reset() {
      landing.classList.remove("opening");
      seal.classList.remove("glow", "gone");
      seal.disabled = false;
      flap.classList.remove("open", "behind");
      letter.classList.remove("rise");
      burst.replaceChildren();
    },
  };
})();
