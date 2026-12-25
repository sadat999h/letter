/* Welcome gate: type the name, shake the phone, the name is written out like a first "hello". */
(() => {
  const cfg = Object.assign({
    name: "Wasir",                       // the name that is written out at the end
    accept: ["wasir"],                   // what she can type (lower case, no spaces)
    ask: "Write down your sweetuuu's name",
    shake: "Now shake your phone",
    sub: "has something for you",
  }, window.LETTER && window.LETTER.welcome);

  const root = document.querySelector("#welcome");
  if (!root) return;
  const $ = (s) => root.querySelector(s);
  const form = $("#wName"), input = $("#wInput"), msg = $("#wMsg");
  const shakeStep = $("#wShake"), tap = $("#wTap"), hello = $("#wHello"), svg = $("#wSvg"), sub = $("#wSub"), later = $("#wLater");
  const norm = (v) => v.toLowerCase().normalize("NFKD").replace(/[^a-z0-9\u0980-\u09ff]/g, "");
  const show = (step) => { root.querySelectorAll(".w-step").forEach((s) => s.classList.toggle("on", s === step)); };
  const sleep = (ms) => new Promise((r) => setTimeout(r, App.reduced() ? Math.min(ms, 300) : ms));

  $("#wAsk").textContent = cfg.ask;
  $("#wShakeText").textContent = cfg.shake;
  sub.textContent = `${cfg.name} ${cfg.sub}`;

  /* ----- shake detection ----- */
  const waitForShake = () => new Promise((done) => {
    let hits = [], last = 0, got = false, finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      window.removeEventListener("devicemotion", onMotion); clearTimeout(t1); clearTimeout(t2);
      if (navigator.vibrate) navigator.vibrate(40);
      done();
    };
    const onMotion = (e) => {
      const a = e.accelerationIncludingGravity; if (!a) return;
      got = true;
      const m = Math.hypot(a.x || 0, a.y || 0, a.z || 0), now = performance.now();
      if (last && Math.abs(m - last) > 11) {
        hits = hits.filter((t) => now - t < 900); hits.push(now);
        if (hits.length >= 3) finish();
      }
      last = m;
    };
    window.addEventListener("devicemotion", onMotion);
    tap.onclick = finish;
    // No sensor (laptop) or it never answers: offer a tap instead.
    const coarse = matchMedia("(pointer: coarse)").matches;
    const t1 = setTimeout(() => { if (!got) tap.hidden = false; }, coarse ? 1800 : 0);
    const t2 = setTimeout(() => { tap.hidden = false; }, 5000);
    if (!coarse || !("DeviceMotionEvent" in window)) tap.hidden = false;
  });

  /* ----- the written name ----- */
  async function write() {
    try { await Promise.race([document.fonts.load('700 120px "Dancing Script"', cfg.name), sleep(1500)]); } catch (e) {}
    const NS = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";
    const defs = document.createElementNS(NS, "defs");
    defs.innerHTML = '<linearGradient id="wg" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="600" y2="0"><stop offset="0" stop-color="#e0709b"/><stop offset=".38" stop-color="#a47be8"/><stop offset=".7" stop-color="#5aa6e8"/><stop offset="1" stop-color="#f0a070"/></linearGradient>';
    const text = document.createElementNS(NS, "text");
    text.setAttribute("x", "300"); text.setAttribute("y", "130"); text.setAttribute("text-anchor", "middle");
    text.setAttribute("font-family", '"Dancing Script", "Segoe Script", cursive'); text.setAttribute("font-weight", "700"); text.setAttribute("font-size", "130");
    [...cfg.name].forEach((ch, i) => {
      const t = document.createElementNS(NS, "tspan");
      t.textContent = ch; t.style.setProperty("--d", `${0.15 + i * 0.3}s`);
      text.append(t);
    });
    svg.append(defs, text);
    svg.setAttribute("viewBox", "0 0 600 200");
    // Fit the viewBox around whatever the name measures
    const b = text.getBBox();
    if (b.width > 0) {
      const pad = 30, w = b.width + pad * 2;
      svg.setAttribute("viewBox", `${b.x - pad} 0 ${w} 200`);
      const g = defs.firstChild; g.setAttribute("x1", b.x); g.setAttribute("x2", b.x + b.width);
    }
    show(hello);
    const total = 0.15 + cfg.name.length * 0.3 + 1.9;
    await sleep(total * 1000);
    sub.classList.add("on");
    await sleep(2600);
  }

  /* ----- the flow ----- */
  App.welcome = {
    run: () => new Promise((resolve) => {
      document.querySelector("#landing").inert = true;
      document.body.classList.add("welcome-on");
      root.hidden = false;
      show(form);
      let tries = 0;
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        if (!cfg.accept.includes(norm(input.value))) {
          tries++;
          input.classList.remove("nope"); void input.offsetWidth; input.classList.add("nope");
          msg.textContent = tries < 2 ? "Hmm, that's not him. Try again 💗" : "Think of who loves you the most 💗";
          if (tries >= 3) later.hidden = false;
          return;
        }
        input.blur();
        // iPhones ask permission for motion sensors, and only after a tap like this one.
        try { if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission === "function") await DeviceMotionEvent.requestPermission(); } catch (err) {}
        await proceed();
      });
      later.onclick = () => proceed();
      let started = false;
      async function proceed() {
        if (started) return; started = true;
        show(shakeStep);
        await waitForShake();
        await write();
        root.classList.add("leaving");
        await sleep(900);
        root.remove();
        document.body.classList.remove("welcome-on");
        resolve();
      }
    }),
  };
})();
