/* Fills in the text and connects the parts. */
(() => {
  document.querySelectorAll("[data-text]").forEach((el) => {
    el.textContent = el.dataset.text.split(".").reduce((value, key) => value[key], LETTER);
  });

  let state = "closed"; // closed > opening > reading > finished

  App.envelope.seal.addEventListener("click", async () => {
    if (state !== "closed") return;
    state = "opening";
    try {
      await App.envelope.open();
      await App.letter.show();
    } catch (error) {
      console.error(error);
    }
    state = "reading";
  });

  document.querySelector("#finishButton").addEventListener("click", () => {
    if (state !== "reading") return;
    state = "finished";
    App.finale.show();
  });

  document.querySelector("#replayButton").addEventListener("click", () => {
    if (state !== "finished") return;
    App.finale.reset();
    App.secret.reset();
    App.letter.reset();
    App.envelope.reset();
    window.scrollTo(0, 0);
    state = "closed";
    App.envelope.seal.focus({ preventScroll: true });
  });
  // Welcome gate first (if its file is there), then the New Year intro.
  (App.welcome ? App.welcome.run() : Promise.resolve()).then(() => App.intro.play());
})();
