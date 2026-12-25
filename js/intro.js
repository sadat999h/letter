/* NewYearIntro: light four fireworks with a match, each one leaves a digit of the
   new year in the sky, then the sky turns to dawn, the message is revealed and the
   envelope floats down. Sound is made in the browser (no audio files). */
(() => {
  const cfg = LETTER.intro;
  const root = document.querySelector("#intro");
  const landing = document.querySelector("#landing");
  const canvas = document.querySelector("#introCanvas");
  const g = canvas.getContext("2d");
  const digitsBox = document.querySelector("#introDigits");
  const message = document.querySelector("#introMessage");
  const tray = document.querySelector("#introTray");
  const match = document.querySelector("#match");
  const stars = document.querySelector("#introStars");
  const skip = document.querySelector("#skipButton");

  /* ---------- sound ---------- */
  const sound = (() => {
    let ctx, master, noise;
    const ready = () => {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume();
        return true;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.5;
        master.connect(ctx.destination);
        noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
        const data = noise.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        return true;
      } catch { ctx = null; return false; }
    };
    const hush = (type, freq, q, peak, attack, dur, when = 0, sweepTo) => {
      const t = ctx.currentTime + when;
      const src = ctx.createBufferSource();
      src.buffer = noise;
      const filter = ctx.createBiquadFilter();
      filter.type = type;
      filter.Q.value = q;
      filter.frequency.setValueAtTime(freq, t);
      if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(filter).connect(gain).connect(master);
      src.start(t, Math.random() * 0.8, dur + 0.1);
    };
    const tone = (from, to, peak, dur, when = 0, type = "sine") => {
      const t = ctx.currentTime + when;
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(to, t + dur);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain).connect(master);
      osc.start(t);
      osc.stop(t + dur + 0.05);
    };
    const play = (fn) => { if (ready()) { try { fn(); } catch { /* sound is optional */ } } };
    return {
      unlock: () => ready(),
      strike: () => play(() => hush("bandpass", 3500, 1.2, 0.5, 0.005, 0.18)),
      hiss: (s) => play(() => hush("highpass", 5000, 0.7, 0.16, 0.1, s)),
      whoosh: () => play(() => hush("bandpass", 500, 1, 0.45, 0.3, 1.0, 0, 2800)),
      boom: () => play(() => {
        tone(150, 38, 0.9, 0.7);
        hush("lowpass", 900, 0.7, 0.6, 0.005, 0.5);
      }),
      crackle: () => play(() => {
        for (let i = 0; i < 14; i++) hush("highpass", 3500 + Math.random() * 3000, 0.7, 0.22, 0.002, 0.04 + Math.random() * 0.04, 0.12 + Math.random() * 0.8);
      }),
      /* Waves on a beach: a swell of soft noise that rises, breaks with a little fizz, and pulls back */
      sea: (() => {
        let src, lowpass, swellGain, fizzGain, timer;
        const swell = () => {
          if (!ctx || !swellGain) return;
          const t = ctx.currentTime;
          swellGain.gain.cancelScheduledValues(t);
          swellGain.gain.setValueAtTime(Math.max(swellGain.gain.value, 0.03), t);
          swellGain.gain.linearRampToValueAtTime(1.0, t + 2.2);
          swellGain.gain.linearRampToValueAtTime(0.5, t + 3.4);
          swellGain.gain.exponentialRampToValueAtTime(0.03, t + 7);
          lowpass.frequency.cancelScheduledValues(t);
          lowpass.frequency.setValueAtTime(260, t);
          lowpass.frequency.exponentialRampToValueAtTime(1500, t + 2.2);
          lowpass.frequency.exponentialRampToValueAtTime(300, t + 6.5);
          fizzGain.gain.cancelScheduledValues(t);
          fizzGain.gain.setValueAtTime(0.0001, t + 1.6);
          fizzGain.gain.linearRampToValueAtTime(0.16, t + 2.6);
          fizzGain.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
        };
        return {
          start: () => play(() => {
            if (src) return;
            src = ctx.createBufferSource();
            src.buffer = noise;
            src.loop = true;
            lowpass = ctx.createBiquadFilter();
            lowpass.type = "lowpass";
            lowpass.Q.value = 0.5;
            swellGain = ctx.createGain();
            swellGain.gain.value = 0.03;
            const bed = ctx.createGain();
            bed.gain.value = 0.9;
            const hp = ctx.createBiquadFilter();
            hp.type = "highpass";
            hp.frequency.value = 2800;
            fizzGain = ctx.createGain();
            fizzGain.gain.value = 0.0001;
            src.connect(lowpass).connect(swellGain).connect(bed).connect(master);
            src.connect(hp).connect(fizzGain).connect(master);
            src.start();
            swell();
            timer = setInterval(swell, 7000);
          }),
          stop: () => {
            clearInterval(timer);
            if (!src || !ctx) return;
            const t = ctx.currentTime;
            const s = src;
            src = null;
            try {
              swellGain.gain.cancelScheduledValues(t);
              swellGain.gain.setValueAtTime(Math.max(swellGain.gain.value, 0.0001), t);
              swellGain.gain.exponentialRampToValueAtTime(0.0001, t + 1);
              fizzGain.gain.cancelScheduledValues(t);
              fizzGain.gain.setValueAtTime(Math.max(fizzGain.gain.value, 0.0001), t);
              fizzGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
              s.stop(t + 1.1);
            } catch { /* sound is optional */ }
          },
        };
      })(),
      twinkle: () => play(() => {
        for (let i = 0; i < 6; i++) {
          const f = 1200 + Math.random() * 1500;
          tone(f, f * 1.01, 0.1, 0.6, i * 0.14, "triangle");
        }
      }),
    };
  })();

  /* ---------- sky ---------- */
  const starCount = window.innerWidth < 640 ? 26 : 44;
  for (let i = 0; i < starCount; i++) {
    const s = document.createElement("span");
    s.className = "sparkle";
    s.style.cssText = `left:${App.random(1, 98)}%;top:${App.random(1, 80)}%;--s:${App.random(5, 12)}px;--d:${App.random(3, 7)}s;--w:-${App.random(0, 7)}s`;
    stars.append(s);
  }
  const digits = cfg.year.split("");
  const digitEls = digits.map((ch) => {
    const el = document.createElement("span");
    el.className = "digit";
    el.textContent = ch;
    digitsBox.append(el);
    return el;
  });
  digitsBox.setAttribute("aria-label", cfg.year);

  /* ---------- particles ---------- */
  const palette = ["#FCE4EC", "#E9DDFB", "#FFF3E8", "#DFA6BC", "#ffc6dc", "#cbb5f5", "#ffe9a8"];
  const pick = () => palette[Math.floor(Math.random() * palette.length)];
  const particles = [];
  const rockets = [];
  const burning = [];
  let W = 0, H = 0, dpr = 1, raf = 0, last = 0, ended = false, dirty = false;

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  const spark = (x, y, vx, vy, life, color, size) => particles.push({ x, y, vx, vy, life, max: life, color, size });
  const burst = (x, y, count = 70, power = 1) => {
    if (App.reduced()) return;
    const tint = [pick(), pick()];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = (i % 2 ? 170 : 50 + Math.random() * 190) * power;
      spark(x, y, Math.cos(a) * speed, Math.sin(a) * speed, 1.1 + Math.random() * 0.9, tint[i % 2], 3 + Math.floor(Math.random() * 2));
    }
  };
  const fly = (x0, y0, x1, y1, dur) => new Promise((resolve) => rockets.push({ x0, y0, x1, y1, t: 0, dur, resolve }));

  const frame = (now) => {
    raf = 0;
    if (ended) return;
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
    last = now;
    glide(dt);
    if (!particles.length && !rockets.length && !burning.length) {
      if (dirty) { g.clearRect(0, 0, canvas.width, canvas.height); dirty = false; }
      raf = requestAnimationFrame(frame);
      return;
    }
    dirty = true;
    g.clearRect(0, 0, canvas.width, canvas.height);
    const cell = 3;
    const square = (x, y, size, color, alpha) => {
      g.globalAlpha = alpha;
      g.fillStyle = color;
      g.fillRect(Math.round(x / cell) * cell * dpr, Math.round(y / cell) * cell * dpr, size * dpr, size * dpr);
    };
    for (const tip of burning) {
      for (let i = 0; i < 2; i++) spark(tip.x, tip.y, App.random(-30, 30), App.random(-80, -20), 0.35, i ? "#ffe9a8" : "#ffb36b", 3);
    }
    for (let i = rockets.length - 1; i >= 0; i--) {
      const r = rockets[i];
      r.t += dt / r.dur;
      const k = Math.min(r.t, 1);
      const u = 1 - Math.pow(1 - k, 2.2);
      const x = r.x0 + (r.x1 - r.x0) * u + Math.sin(k * 14) * 7 * (1 - k);
      const y = r.y0 + (r.y1 - r.y0) * u;
      spark(x, y, App.random(-12, 12), App.random(10, 40), 0.55, Math.random() < 0.5 ? "#ffe9a8" : "#ffc6dc", 3);
      square(x, y, 5, "#ffffff", 1);
      if (r.t >= 1) { rockets.splice(i, 1); r.resolve(); }
    }
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      p.vy += 90 * dt;
      p.vx *= 0.985;
      p.vy *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      square(p.x, p.y, p.size, p.color, Math.min(1, (p.life / p.max) * 1.5));
    }
    g.globalAlpha = 1;
    raf = requestAnimationFrame(frame);
  };

  /* ---------- the match ---------- */
  const target = { x: 0, y: 0 };
  const pos = { x: 0, y: 0 };
  const matchAt = (x, y) => { match.style.transform = `translate(${x - 12}px, ${y - 2}px) rotate(-16deg)`; };
  let snapped = 0;
  const onPointer = (e) => {
    target.x = e.clientX;
    // On touch screens the flame sits above the finger, so it is not hidden
    target.y = e.clientY - (e.pointerType === "touch" ? 40 : 0);
  };
  // Each frame the match eases part of the way to the pointer
  const glide = (dt) => {
    if (snapped) return;
    const k = 1 - Math.exp(-dt / 0.05);
    pos.x += (target.x - pos.x) * k;
    pos.y += (target.y - pos.y) * k;
    matchAt(pos.x, pos.y);
  };
  const tipOf = (btn) => {
    const r = btn.querySelector(".fuse-tip").getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  const centerOf = (el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };

  /* ---------- the show ---------- */
  const ABORT = Symbol("abort");
  const sleep = async (ms) => { await App.wait(ms); if (ended) throw ABORT; };
  const guard = () => { if (ended) throw ABORT; };
  const lit = new Set();
  let landed = 0;
  const swatches = [["#f7b9cf", "#dfa6bc"], ["#d9c8fa", "#b79be8"], ["#ffe2c9", "#f0b98c"], ["#fcd0df", "#e58fb0"]];
  const buttons = digits.map((ch, i) => {
    const c = swatches[i % swatches.length];
    const b = document.createElement("button");
    b.type = "button";
    b.className = "fw";
    b.setAttribute("aria-label", `Light firework ${i + 1} of ${digits.length}`);
    b.innerHTML = `<svg viewBox="0 0 60 130" aria-hidden="true"><rect x="28" y="100" width="4" height="30" rx="2" fill="#d9b98f"/><rect x="14" y="40" width="32" height="64" rx="5" fill="${c[0]}"/><path d="M14 42 30 10 46 42Z" fill="${c[1]}"/><rect x="14" y="62" width="32" height="9" fill="#fffaf2" opacity=".85"/><path d="M30 10Q30 3 37 3" fill="none" stroke="#76536f" stroke-width="2" stroke-linecap="round"/></svg><span class="fuse-tip"></span>`;
    b.addEventListener("click", () => light(i, b).catch((e) => { if (e !== ABORT) throw e; }));
    tray.append(b);
    return b;
  });

  const light = async (i, btn) => {
    if (lit.has(i) || ended) return;
    lit.add(i);
    sound.unlock();
    btn.classList.add("lit");
    document.querySelector("#introHint").classList.add("quiet");
    const target = centerOf(digitEls[i]);
    if (App.reduced()) {
      digitEls[i].classList.add("on");
      if (++landed === digits.length) finale().catch((e) => { if (e !== ABORT) throw e; });
      return;
    }
    const tip = tipOf(btn);
    snapped++;
    match.classList.add("snap");
    Object.assign(pos, tip);
    matchAt(tip.x, tip.y);
    sound.strike();
    await sleep(220);
    sound.hiss(0.8);
    const fuse = { ...tip };
    burning.push(fuse);
    await sleep(800);
    burning.splice(burning.indexOf(fuse), 1);
    if (--snapped === 0) match.classList.remove("snap");
    btn.classList.add("spent");
    sound.whoosh();
    await fly(tip.x, tip.y, target.x, target.y, 1.1);
    guard();
    sound.boom();
    sound.crackle();
    burst(target.x, target.y, 80);
    digitEls[i].classList.add("on");
    if (++landed === digits.length) await finale();
  };

  const run = (ms) => new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      if (ended) return resolve();
      const p = Math.min(1, (now - start) / ms);
      reveal.update(p);
      if (p < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });

  /* The sea rises from the bottom of the screen, uncovers the year, then
     slides back down to rest as a shoreline with a line of foam. */
  const sea = App.reduced() ? null : App.Heatwave(document.querySelector("#seaCanvas"), { introSeconds: 3.4 });
  const seaEl = document.querySelector("#sea");
  const foamEl = document.querySelector("#foam");
  const timers = [];
  const setTop = (px) => {
    seaEl.style.setProperty("--top", `${px}px`);
    foamEl.style.transform = `translateY(${px - 14}px)`;
  };
  const slide = (from, to, ms) => new Promise((resolve) => {
    const start = performance.now();
    const step = (now) => {
      if (ended) return resolve();
      const p = Math.min(1, (now - start) / ms);
      const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      setTop(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step); else resolve();
    };
    requestAnimationFrame(step);
  });
  const beach = async () => {
    if (!sea) {
      digitEls.forEach((el) => el.classList.add("on"));
      await sleep(1200);
      return;
    }
    setTop(-200);
    root.classList.add("sea-on");
    sea.start();
    sound.sea.start();
    digitEls.forEach((el) => {
      const r = el.getBoundingClientRect();
      const delay = sea.reachTime((r.left + r.width / 2) / W, 1 - (r.top + r.height / 2) / H);
      timers.push(setTimeout(() => el.classList.add("on"), delay * 1000 + 250));
    });
    await sleep(3000);
    await slide(-200, H * 0.66, 2600);
    guard();
  };

  let reveal;
  const finale = async () => {
    await sleep(800);
    if (!App.reduced()) {
      for (let i = 0; i < 5; i++) {
        burst(App.random(W * 0.15, W * 0.85), App.random(H * 0.12, H * 0.5), 90, 1.25);
        sound.boom();
        sound.crackle();
        await sleep(300);
      }
      sound.twinkle();
    }
    await sleep(900);
    root.classList.add("dawn");
    digitEls.forEach((el) => el.classList.remove("on"));
    await sleep(900);
    await beach();
    reveal = App.scrollReveal(message, { baseRotation: 0, stagger: 0.12 });
    message.classList.add("show");
    if (App.reduced()) reveal.update(1);
    else { reveal.update(0); await run(7000); }
    guard();
    await sleep(5000);
    end();
  };

  /* ---------- hand over to the envelope ---------- */
  const end = async () => {
    if (ended) return;
    ended = true;
    timers.forEach(clearTimeout);
    sound.sea.stop();
    cancelAnimationFrame(raf);
    rockets.splice(0).forEach((r) => r.resolve());
    window.removeEventListener("resize", resize);
    window.removeEventListener("pointermove", onPointer);
    window.removeEventListener("pointerdown", onPointer);
    root.classList.add("leaving");
    document.body.classList.remove("intro-on");
    landing.inert = false;
    document.dispatchEvent(new Event("intro:end"));
    if (!App.reduced()) {
      landing.classList.add("arriving");
      landing.querySelector(".envelope").addEventListener("animationend", () => landing.classList.remove("arriving"), { once: true });
    }
    await App.wait(900);
    sea?.stop();
    root.remove();
    App.envelope.seal.focus({ preventScroll: true });
  };

  App.intro = {
    play() {
      landing.inert = true;
      document.body.classList.add("intro-on");
      resize();
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onPointer, { passive: true });
      window.addEventListener("pointerdown", onPointer, { passive: true });
      Object.assign(target, { x: W / 2 + 40, y: H * 0.42 });
      Object.assign(pos, target);
      matchAt(pos.x, pos.y);
      skip.addEventListener("click", end);
      if (!App.reduced()) raf = requestAnimationFrame(frame);
    },
  };
})();
