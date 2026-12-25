/* MusicPlayer: starts when the intro hands over to the envelope (the visitor has already tapped), and the button toggles it. */
(() => {
  const { src, title } = LETTER.music;
  if (!src) return;
  const box = document.querySelector("#music");
  const button = document.querySelector("#musicButton");
  const label = document.querySelector("#musicLabel");
  const audio = new Audio();
  audio.preload = "none";
  audio.loop = true;
  audio.src = src;

  const show = (text, playing) => {
    label.textContent = text;
    button.setAttribute("aria-pressed", String(playing));
  };
  const fail = () => {
    show("Song unavailable", false);
    button.disabled = true;
  };
  show(`Play ${title}`, false);
  box.hidden = false;
  audio.addEventListener("play", () => show(`Pause ${title}`, true));
  audio.addEventListener("pause", () => show(`Play ${title}`, false));
  audio.addEventListener("error", fail);
  // Auto-start as the envelope appears. If the browser blocks it, the button still works.
  let chosen = false; // the visitor pressed the button themselves
  const autoplay = () => { if (!chosen && audio.paused) audio.play().catch(() => {}); };
  document.addEventListener("intro:end", autoplay, { once: true });
  // Tapping the seal is a direct touch, so this one is allowed on every browser.
  // Start it after the envelope has opened, so decoding the song never competes with the animation.
  document.querySelector("#seal")?.addEventListener("click", () => setTimeout(autoplay, 4300));
  button.addEventListener("click", () => {
    chosen = true;
    if (!audio.paused) return audio.pause();
    audio.play().catch((error) => { if (error.name !== "AbortError") fail(); });
  });
})();
