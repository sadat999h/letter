/* IntroVideo: plays after the envelope opens, before the letter. */
(() => {
  const box = document.querySelector("#introVideo");
  const video = box.querySelector("video");
  const skip = box.querySelector("button");
  let done, watchdog, resumeMusic = false;

  const finish = () => { done?.(); done = null; };
  // If nothing has played for 6 seconds, carry on to the letter.
  const guard = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => (document.hidden ? guard() : finish()), 6000);
  };

  video.addEventListener("ended", () => setTimeout(finish, 600));
  video.addEventListener("error", finish);
  video.addEventListener("timeupdate", () => done && guard());
  skip.addEventListener("click", finish);

  App.intro = {
    // Must run directly inside the tap, so phones allow sound later.
    unlock() {
      video.play()?.catch(() => {});
      video.pause();
    },
    play() {
      const music = document.querySelector("#musicButton");
      resumeMusic = music.getAttribute("aria-pressed") === "true";
      if (resumeMusic) music.click();
      return new Promise((resolve) => {
        done = resolve;
        if (video.error) return finish();
        video.currentTime = 0;
        video.muted = false;
        box.classList.add("show");
        guard();
        setTimeout(() => skip.focus({ preventScroll: true }), 50);
        video.play().catch(() => {
          video.muted = true;
          video.play().catch(finish);
        });
      });
    },
    hide() {
      clearTimeout(watchdog);
      video.pause();
      box.classList.remove("show");
      if (resumeMusic) document.querySelector("#musicButton").click();
    },
  };
})();
