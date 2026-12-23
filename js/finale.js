/* FinalSurprise: a pixel rose blooms, shrinks as the visitor scrolls, and the
   closing message is revealed word by word. */
(() => {
  const section = document.querySelector("#finale");
  const stage = document.querySelector("#finaleStage");
  const canvas = document.querySelector("#roseCanvas");
  const hint = document.querySelector("#roseHint");
  const hearts = document.querySelector("#hearts");
  const title = document.querySelector("#finaleTitle");
  const message = document.querySelector("#finaleMessage");
  const replay = document.querySelector("#replayButton");
  const colors = ["#c9688f", "#DFA6BC", "#a98bc4", "#ffffff"];
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const smooth = (v) => v * v * (3 - 2 * v);

  let rose = null;
  let titleReveal = null;
  let messageReveal = null;
  let shown = false;
  let queued = 0;
  let size = {};
  let sectionTop = 0;
  let range = 0;
  let lastW = 0;
  let lastH = 0;

  // The page is pinned and scrubbed by scrolling, unless the screen is too short,
  // motion is reduced or WebGL is missing. Then everything is simply visible.
  function measure() {
    lastW = window.innerWidth;
    lastH = window.innerHeight;
    const pinned = Boolean(rose) && !App.reduced() && window.innerHeight >= 480;
    section.classList.toggle("static", !pinned);
    hint.hidden = !pinned;
    canvas.hidden = !rose;
    const width = stage.clientWidth;
    const view = stage.clientHeight || window.innerHeight;
    sectionTop = section.getBoundingClientRect().top + window.scrollY;
    range = Math.max(0, section.offsetHeight - view);
    const full = Math.min(view * 0.6, width * 1.15, 540);
    const small = Math.min(full * 0.34, 150);
    const pad = parseFloat(getComputedStyle(stage).paddingTop);
    size = {
      pinned, width, full, small,
      startY: view * 0.46,
      endY: Math.max(small / 2 + 12, pad - 24 - small / 2),
    };
    if (rose) {
      rose.setBlock(Math.round(Math.min(6, Math.max(3, full / 95))));
      rose.resize();
    }
  }

  function update() {
    queued = 0;
    if (!shown) return;
    let p = 1;
    if (size.pinned) {
      p = range > 0 ? clamp((window.scrollY - sectionTop) / range) : 1;
    }
    const mini = smooth(clamp(p / 0.45));
    rose?.setPose(size.width / 2, size.startY + (size.endY - size.startY) * mini, size.full + (size.small - size.full) * mini, mini);

    titleReveal.update(clamp((p - 0.3) / 0.25));
    messageReveal.update(clamp((p - 0.42) / 0.45));
    const button = clamp((p - 0.88) / 0.1);
    replay.style.opacity = button >= 1 ? "" : button.toFixed(3);
    replay.style.transform = button >= 1 ? "" : `translateY(${((1 - button) * 12).toFixed(1)}px)`;
    replay.style.pointerEvents = button < 0.5 ? "none" : "";
    hint.style.opacity = (1 - clamp(p / 0.08)).toFixed(3);
    hearts.style.opacity = smooth(clamp((p - 0.5) / 0.4)).toFixed(3);
  }

  const schedule = () => { if (!queued) queued = requestAnimationFrame(update); };
  // Phones fire resize while the address bar slides in and out; ignore those.
  const onResize = () => {
    if (window.innerWidth === lastW && Math.abs(window.innerHeight - lastH) < 160) return;
    measure();
    schedule();
  };
  // Tabbing to the button before it has appeared brings the end of the page into view.
  const onFocus = () => {
    if (size.pinned) window.scrollTo({ top: sectionTop + range, behavior: App.reduced() ? "auto" : "smooth" });
  };

  App.finale = {
    show() {
      document.querySelector("#reading").hidden = true;
      section.hidden = false;
      window.scrollTo(0, 0);
      if (!App.reduced()) {
        for (let i = 0; i < 22; i++) {
          const h = document.createElement("span");
          h.textContent = i % 3 ? "♥" : "✦";
          h.style.cssText = `--x:${App.random(2, 95)}%;--s:${App.random(14, 34)}px;--c:${colors[i % colors.length]};--d:${App.random(8, 14)}s;--w:${App.random(-8, 3)}s;--dx:${App.random(-50, 50)}px`;
          hearts.append(h);
        }
      }
      rose = rose || App.PixelBlast(canvas);
      titleReveal = App.scrollReveal(title);
      messageReveal = App.scrollReveal(message);
      shown = true;
      measure();
      rose?.start();
      update();
      window.addEventListener("scroll", schedule, { passive: true });
      window.addEventListener("resize", onResize);
      replay.addEventListener("focus", onFocus);
      title.focus({ preventScroll: true });
    },
    reset() {
      shown = false;
      cancelAnimationFrame(queued);
      queued = 0;
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", onResize);
      replay.removeEventListener("focus", onFocus);
      rose?.stop();
      titleReveal?.destroy();
      messageReveal?.destroy();
      replay.removeAttribute("style");
      hint.removeAttribute("style");
      section.hidden = true;
      hearts.replaceChildren();
      hearts.removeAttribute("style");
    },
  };
})();
