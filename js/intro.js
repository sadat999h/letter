/* IntroVideo: tap to begin, watch the video, then the envelope appears. */
(() => {
  const box = document.querySelector("#introVideo");
  const video = box.querySelector("video");
  const start = box.querySelector("button");
  const main = document.querySelector("main");
  let watchdog, finished = false;

  const finish = () => {
    if (finished) return;
    finished = true;
    clearTimeout(watchdog);
    video.pause();
    main.inert = false;
    box.classList.add("done");
    document.querySelector("#seal").focus({ preventScroll: true });
  };
  // If nothing has played for 6 seconds, carry on to the envelope.
  const guard = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => (document.hidden ? guard() : finish()), 6000);
  };

  main.inert = true;
  video.addEventListener("ended", () => setTimeout(finish, 600));
  video.addEventListener("error", finish);
  video.addEventListener("timeupdate", () => finished || guard());

  // The tap is what lets the video play with sound.
  start.addEventListener("click", () => {
    if (video.error) return finish();
    start.hidden = true;
    box.classList.add("playing");
    guard();
    video.play().catch(() => {
      video.muted = true;
      video.play().catch(finish);
    });
  });
})();
