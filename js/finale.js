/* FinalSurprise */
(() => {
  const finale = document.querySelector("#finale");
  const hearts = document.querySelector("#hearts");
  const colors = ["#c9688f", "#DFA6BC", "#a98bc4", "#ffffff"];

  App.finale = {
    show() {
      document.querySelector("#reading").hidden = true;
      finale.hidden = false;
      window.scrollTo(0, 0);
      if (!App.reduced()) {
        for (let i = 0; i < 22; i++) {
          const h = document.createElement("span");
          h.textContent = i % 3 ? "♥" : "✦";
          h.style.cssText = `--x:${App.random(2, 95)}%;--s:${App.random(14, 34)}px;--c:${colors[i % colors.length]};--d:${App.random(8, 14)}s;--w:${App.random(-8, 3)}s;--dx:${App.random(-50, 50)}px`;
          hearts.append(h);
        }
      }
      document.querySelector("#finaleTitle").focus({ preventScroll: true });
    },
    reset() {
      finale.hidden = true;
      hearts.replaceChildren();
    },
  };
})();
