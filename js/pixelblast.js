/* PixelBlast (vanilla WebGL2 port) drawing a red rose.

   Same ideas as the PixelBlast component: a grid of square pixels, an 8x8 Bayer
   dither, soft twinkle, a glow, a drifting pixel pattern that is revealed under
   the cursor, click ripples and an expanding intro ring. The rose itself is a
   shape function in the shader (see rose() below). */
(() => {
  const MAX_CLICKS = 10;
  const INTRO_SECONDS = 1.8;
  const bayer2 = (x, y) => (Math.floor(x) / 2 + Math.floor(y) * Math.floor(y) * 0.75) % 1;
  const bayer8 = (x, y) => (bayer2(x / 4, y / 4) * 0.25 + bayer2(x / 2, y / 2)) * 0.25 + bayer2(x, y);
  const BAYER_TABLE = Array.from({ length: 64 }, (_, i) => bayer8(i % 8, Math.floor(i / 8)).toFixed(6)).join(", ");

  const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;
precision highp int;

uniform vec2 uRes;
uniform float uTime;
uniform float uClock;
uniform float uBlock;
uniform vec2 uCenter;
uniform float uSize;
uniform float uIntro;
uniform float uMini;
uniform float uTwinkle;
uniform float uGlow;
uniform float uSoftness;
uniform vec2 uDrift;
uniform vec2 uMouse;
uniform float uMouseR;
uniform float uPresence;
uniform vec2 uClickPos[${MAX_CLICKS}];
uniform float uClickAge[${MAX_CLICKS}];
out vec4 fragColor;

const float BAYER[64] = float[64](${BAYER_TABLE});

float hash11(float n) { return fract(sin(n) * 43758.5453); }

float vnoise(vec3 p) {
  vec3 ip = floor(p);
  vec3 fp = fract(p);
  vec3 k = vec3(1.0, 57.0, 113.0);
  float n000 = hash11(dot(ip + vec3(0.0, 0.0, 0.0), k));
  float n100 = hash11(dot(ip + vec3(1.0, 0.0, 0.0), k));
  float n010 = hash11(dot(ip + vec3(0.0, 1.0, 0.0), k));
  float n110 = hash11(dot(ip + vec3(1.0, 1.0, 0.0), k));
  float n001 = hash11(dot(ip + vec3(0.0, 0.0, 1.0), k));
  float n101 = hash11(dot(ip + vec3(1.0, 0.0, 1.0), k));
  float n011 = hash11(dot(ip + vec3(0.0, 1.0, 1.0), k));
  float n111 = hash11(dot(ip + vec3(1.0, 1.0, 1.0), k));
  vec3 w = fp * fp * fp * (fp * (fp * 6.0 - 15.0) + 10.0);
  float x00 = mix(n000, n100, w.x);
  float x10 = mix(n010, n110, w.x);
  float x01 = mix(n001, n101, w.x);
  float x11 = mix(n011, n111, w.x);
  return mix(mix(x00, x10, w.y), mix(x01, x11, w.y), w.z) * 2.0 - 1.0;
}

float fbm2(vec2 uv, float t) {
  vec3 p = vec3(uv * 2.0, t);
  float sum = 1.0;
  float freq = 1.0;
  for (int i = 0; i < 4; ++i) {
    sum += vnoise(p * freq);
    freq *= 1.25;
  }
  return sum * 0.5 + 0.5;
}

float maskSquare(vec2 p, float cov) {
  float side = 0.5 * sqrt(clamp(cov, 0.0, 1.0));
  vec2 q = abs(p - 0.5) - side;
  float d = max(q.x, q.y);
  float aa = 1.0 / uBlock;
  return 1.0 - smoothstep(-aa * 0.5, aa * 0.5, d);
}

/* ---------- the rose (units: 1.0 = the rose's full height, y up) ---------- */

float sdBlade(vec2 p, vec2 a, vec2 b, float w0) {
  vec2 pa = p - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - w0 * (1.0 - h);
}

float stemX(float y) { return 0.03 * sin((y + 0.5) * 3.2); }

float sdLeaf(vec2 p, vec2 a, vec2 b, float w, out float v) {
  vec2 ba = b - a;
  float len = length(ba);
  vec2 dir = ba / len;
  vec2 nrm = vec2(-dir.y, dir.x);
  vec2 pa = p - a;
  float u = dot(pa, dir) / len;
  v = dot(pa, nrm);
  float prof = w * sin(3.14159 * clamp(u, 0.0, 1.0));
  return max(abs(v) - prof, max(-u, u - 1.0) * len);
}

// returns (feed, tone, kind, 0): kind 1 = petals, 2 = green parts, 0 = nothing
vec4 rose(vec2 q, float t, out float bloomD) {
  q.x += 0.012 * sin(t * 0.9 + q.y * 2.2);
  vec4 o = vec4(0.0);

  float sx = stemX(q.y);
  if (q.y < 0.0 && q.y > -0.5 && abs(q.x - sx) < 0.019) {
    o = vec4(1.1, 0.78 - 0.45 * smoothstep(-0.019, 0.019, q.x - sx), 2.0, 0.0);
  }
  float thorn = min(
    sdBlade(q, vec2(stemX(-0.2) + 0.012, -0.2), vec2(stemX(-0.2) + 0.06, -0.225), 0.016),
    sdBlade(q, vec2(stemX(-0.42) - 0.012, -0.42), vec2(stemX(-0.42) - 0.06, -0.445), 0.016));
  if (thorn < 0.0) o = vec4(1.1, 0.18, 2.0, 0.0);

  float v;
  float leafA = sdLeaf(q, vec2(stemX(-0.30), -0.30), vec2(-0.30, -0.15), 0.062, v);
  if (leafA < 0.0) {
    float tone = 0.62 - 0.30 * clamp(v / 0.05, -1.0, 1.0);
    if (abs(v) < 0.006) tone = 0.2;
    o = vec4(1.1, tone, 2.0, 0.0);
  }
  float leafB = sdLeaf(q, vec2(stemX(-0.40), -0.40), vec2(0.30, -0.25), 0.056, v);
  if (leafB < 0.0) {
    float tone = 0.62 + 0.30 * clamp(v / 0.05, -1.0, 1.0);
    if (abs(v) < 0.006) tone = 0.2;
    o = vec4(1.1, tone, 2.0, 0.0);
  }

  float hip = length((q - vec2(0.0, -0.095)) * vec2(1.0, 1.7)) - 0.052;
  float sepals = min(
    sdBlade(q, vec2(0.0, -0.07), vec2(-0.17, -0.135), 0.03),
    sdBlade(q, vec2(0.0, -0.07), vec2(0.17, -0.135), 0.03));
  if (min(hip, sepals) < 0.0) {
    o = vec4(1.1, 0.50 + 0.30 * smoothstep(-0.14, -0.05, q.y), 2.0, 0.0);
  }

  vec2 c = q - vec2(0.0, 0.20);
  float ang = atan(c.y, c.x);
  float rad = 0.27 * (1.0 + 0.04 * sin(ang * 7.0 + 1.3) * smoothstep(-0.1, 0.5, c.y));
  vec2 cc = vec2(c.x / mix(1.0, 0.8, smoothstep(0.0, -0.27, c.y)), c.y);
  bloomD = length(cc) - rad;
  if (bloomD < 0.0) {
    vec2 w = c - vec2(0.012, 0.03);
    float r = length(w) / 0.27;
    float a = atan(w.y, w.x);
    float rr = r * (1.0 + 0.06 * sin(a * 3.0 + 1.0));
    float u = rr * 3.3 - a / 6.28318;
    float tt = fract(u);
    float ln = smoothstep(0.0, 0.11, tt);
    float feed = mix(0.10, 1.2, ln);
    float tone = 0.20 + 0.62 * smoothstep(0.05, 0.95, tt);
    tone *= mix(0.30, 1.0, smoothstep(0.0, 0.32, rr));
    vec2 nd = w / max(length(w), 1e-4);
    tone += 0.20 * dot(nd, vec2(-0.6, 0.8)) * smoothstep(0.15, 0.9, rr);
    tone *= mix(0.62, 1.0, smoothstep(-0.27, 0.05, c.y));
    vec2 hl = (c - vec2(-0.11, 0.13)) / 0.07;
    tone += 0.35 * exp(-dot(hl, hl));
    float rim = smoothstep(-0.026, -0.008, bloomD);
    tone = mix(tone, 0.04, rim);
    feed = mix(feed, 1.2, rim);
    o = vec4(feed, clamp(tone, 0.0, 1.0), 1.0, 0.0);
  }
  return o;
}

vec3 redPalette(float t) {
  vec3 c0 = vec3(0.30, 0.03, 0.10);
  vec3 c1 = vec3(0.62, 0.07, 0.17);
  vec3 c2 = vec3(0.84, 0.15, 0.27);
  vec3 c3 = vec3(0.97, 0.36, 0.46);
  vec3 c4 = vec3(1.00, 0.72, 0.76);
  t = clamp(t, 0.0, 1.0) * 4.0;
  if (t < 1.0) return mix(c0, c1, t);
  if (t < 2.0) return mix(c1, c2, t - 1.0);
  if (t < 3.0) return mix(c2, c3, t - 2.0);
  return mix(c3, c4, t - 3.0);
}

vec3 greenPalette(float t) {
  vec3 g0 = vec3(0.22, 0.38, 0.29);
  vec3 g1 = vec3(0.43, 0.62, 0.48);
  vec3 g2 = vec3(0.66, 0.83, 0.68);
  t = clamp(t, 0.0, 1.0) * 2.0;
  if (t < 1.0) return mix(g0, g1, t);
  return mix(g1, g2, t - 1.0);
}

vec2 smooth5(vec2 x) { return x * x * x * (x * (x * 6.0 - 15.0) + 10.0); }

void main() {
  vec2 frag = gl_FragCoord.xy;
  vec2 blockId = floor(frag / uBlock);
  vec2 bc = (blockId + 0.5) * uBlock;
  vec2 pixelUV = fract(frag / uBlock);
  vec2 q = (bc - uCenter) / uSize;
  ivec2 bits = ivec2(mod(blockId, 8.0));
  float bayer = BAYER[bits.y * 8 + bits.x] - 0.5;
  float aspect = uRes.x / uRes.y;

  float shown = 1.0;
  float ringI = 0.0;
  if (uIntro < 1.0) {
    float eased = 1.0 - pow(1.0 - uIntro, 2.4);
    float front = eased * 1.5;
    float r = length(q);
    shown = smoothstep(front + 0.05, front - 0.08, r);
    ringI = exp(-pow((r - front) / 0.08, 2.0)) * (1.0 - uIntro);
  }

  vec2 md = (bc - uMouse) / max(uMouseR, 1.0);
  float brush = exp(-dot(md, md)) * uPresence;

  float bloomD;
  vec4 rs = rose(q, uTime, bloomD);

  // drifting pixel pattern behind the rose
  vec2 cell = floor(blockId / 8.0);
  vec2 uv = cell * 8.0 * uBlock / uRes * vec2(aspect, 1.0);
  float bgFeed = fbm2(uv + uDrift, uTime * 0.05) * 0.5 - 0.5;
  bgFeed -= 0.3 * uMini;
  for (int i = 0; i < ${MAX_CLICKS}; ++i) {
    vec2 pos = uClickPos[i];
    if (pos.x < 0.0) continue;
    float t = max(uClickAge[i], 0.0);
    float rr = distance(bc, pos) / uRes.y;
    float ring = exp(-pow((rr - 0.3 * t) / 0.1, 2.0));
    float atten = exp(-1.0 * t) * exp(-6.0 * rr);
    bgFeed = max(bgFeed, ring * atten * 1.2);
  }
  bgFeed += brush * 0.9;
  bgFeed = mix(-1.0, bgFeed, shown);
  bgFeed = max(bgFeed, ringI * 1.4);

  vec2 norm = frag / uRes;
  vec2 ea = smooth5(clamp(norm / 0.5, 0.0, 1.0));
  vec2 eb = smooth5(clamp((1.0 - norm) / 0.5, 0.0, 1.0));
  float edge = ea.x * ea.y * eb.x * eb.y;

  float h = fract(sin(dot(blockId, vec2(127.1, 311.7))) * 43758.5453);
  float tw = 1.0;
  if (uTwinkle > 0.0) {
    float rate = 1.5 + 3.0 * fract(h * 7.31);
    float wave = 0.5 + 0.5 * sin(uClock * rate + h * 37.0);
    tw = 1.0 - uTwinkle * 0.55 * wave * wave;
  }

  float bgMargin = bgFeed + bayer - 0.5;
  float bgBw = smoothstep(-0.12 * uSoftness, 0.12 * uSoftness, bgMargin);
  float bgTone = max(smoothstep(0.3, 1.0, clamp(bgFeed, 0.0, 1.0)) * 0.85, clamp(ringI + brush * 0.6, 0.0, 1.0));
  vec3 bgCol = mix(vec3(0.76, 0.66, 0.92), vec3(0.93, 0.62, 0.76), bgTone);
  float bgM = maskSquare(pixelUV, bgBw * (1.0 + brush * 0.35)) * edge * tw * 0.8;

  float isRose = step(0.5, rs.z);
  float roseMargin = rs.x * shown + bayer - 0.5;
  float roseBw = smoothstep(-0.12 * uSoftness, 0.12 * uSoftness, roseMargin);
  float roseM = isRose * maskSquare(pixelUV, roseBw) * tw;
  float tone = rs.y + brush * 0.22;
  float tq = clamp(floor(tone * 4.0 + bayer * 0.8 + 0.5), 0.0, 4.0) / 4.0;
  vec3 roseCol = rs.z < 1.5 ? redPalette(tq) : greenPalette(tq);

  float a = roseM + bgM * (1.0 - roseM);
  vec3 premul = roseCol * roseM + bgCol * bgM * (1.0 - roseM);

  float glow = exp(-max(bloomD, 0.0) * 9.0) * uGlow * 0.2 * (1.0 - 0.55 * uMini) * shown;
  premul += vec3(1.0, 0.56, 0.68) * glow * (1.0 - a);
  a = a + glow * (1.0 - a);
  fragColor = vec4(premul, a);
}`;

  const compile = (gl, type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn("PixelBlast shader error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  };

  const link = (gl) => {
    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const fragment = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
    const program = gl.createProgram();
    if (!vertex || !fragment || !program) return null;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("PixelBlast link error:", gl.getProgramInfoLog(program));
      return null;
    }
    const uniforms = {};
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < count; i++) {
      const name = gl.getActiveUniform(program, i).name.replace(/\[0\]$/, "");
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    return { program, uniforms };
  };

  /* Returns null when WebGL2 is not available, so the page can fall back to plain text. */
  App.PixelBlast = (canvas) => {
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    const shader = link(gl);
    if (!shader) return null;
    const u = shader.uniforms;
    const vao = gl.createVertexArray();
    const still = App.reduced();

    const pose = { x: 0, y: 0, size: 300, mini: 0, block: 4 };
    // The shader runs once per screen pixel, so very large screens are drawn at a
    // lower resolution and scaled up. It also lowers itself if the device is slow.
    const MAX_PIXELS = 800000;
    let cssW = 1, cssH = 1, scale = 1, quality = 1, ema = 0.016, counted = 0;
    const scaledClicks = new Float32Array(MAX_CLICKS * 2);
    const pointer = { x: 0, y: 0, inside: false };
    const mouse = { x: 0, y: 0 };
    const clickPos = new Float32Array(MAX_CLICKS * 2).fill(-1);
    const clickAt = new Float32Array(MAX_CLICKS);
    const clickAge = new Float32Array(MAX_CLICKS);
    const timeOffset = Math.random() * 1000;
    let clickIndex = 0;
    let intro = 1;
    let elapsed = 0;
    let clock = 0;
    let presence = 0;
    let driftX = 0;
    let driftY = 0;
    let raf = 0;
    let last = 0;
    let running = false;

    const draw = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(shader.program);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, timeOffset + elapsed * 0.5);
      gl.uniform1f(u.uClock, clock);
      gl.uniform1f(u.uBlock, pose.block * scale);
      gl.uniform2f(u.uCenter, pose.x * scale, (cssH - pose.y) * scale);
      gl.uniform1f(u.uSize, pose.size * scale);
      gl.uniform1f(u.uIntro, intro);
      gl.uniform1f(u.uMini, pose.mini);
      gl.uniform1f(u.uTwinkle, still ? 0 : 0.25);
      gl.uniform1f(u.uGlow, 0.9);
      gl.uniform1f(u.uSoftness, 0.6);
      gl.uniform2f(u.uDrift, driftX, driftY);
      gl.uniform2f(u.uMouse, mouse.x * scale, mouse.y * scale);
      gl.uniform1f(u.uMouseR, 140 * scale);
      gl.uniform1f(u.uPresence, presence);
      for (let k = 0; k < clickPos.length; k++) scaledClicks[k] = clickPos[k] < 0 ? -1 : clickPos[k] * scale;
      gl.uniform2fv(u.uClickPos, scaledClicks);
      gl.uniform1fv(u.uClickAge, clickAge);
      gl.bindVertexArray(vao);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    };

    const frame = (now) => {
      raf = 0;
      if (!running || document.hidden) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      elapsed += dt;
      clock += dt;
      driftX += Math.cos(Math.PI / 6) * 0.2 * dt * 0.05;
      driftY += Math.sin(Math.PI / 6) * 0.2 * dt * 0.05;
      for (let k = 0; k < MAX_CLICKS; k++) clickAge[k] = (clock - clickAt[k]) * 0.5;
      const follow = 1 - Math.exp(-dt / 0.08);
      if (pointer.inside) {
        mouse.x += (pointer.x - mouse.x) * follow;
        mouse.y += (pointer.y - mouse.y) * follow;
      }
      presence += ((pointer.inside ? 1 : 0) - presence) * (1 - Math.exp(-dt / 0.25));
      if (intro < 1) intro = Math.min(1, intro + dt / INTRO_SECONDS);
      draw();
      // If frames keep taking too long, draw fewer pixels
      if (dt > 0) {
        ema = ema * 0.9 + dt * 0.1;
        if (++counted > 60 && ema > 0.026 && quality > 0.5) {
          quality *= 0.8;
          counted = 0;
          ema = 0.016;
          resize();
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (still) return draw();
      if (running && !raf && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };

    const locate = (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      return { x, y: rect.height - y, inside: x >= 0 && y >= 0 && x <= rect.width && y <= rect.height };
    };
    const onMove = (event) => {
      const hit = locate(event);
      if (hit.inside && !pointer.inside) {
        mouse.x = hit.x;
        mouse.y = hit.y;
      }
      pointer.inside = hit.inside;
      if (hit.inside) {
        pointer.x = hit.x;
        pointer.y = hit.y;
      }
    };
    const onDown = (event) => {
      const hit = locate(event);
      if (!hit.inside) return;
      clickPos[clickIndex * 2] = hit.x;
      clickPos[clickIndex * 2 + 1] = hit.y;
      clickAt[clickIndex] = clock;
      clickIndex = (clickIndex + 1) % MAX_CLICKS;
    };
    const onLeave = () => { pointer.inside = false; };

    const resize = () => {
      const box = canvas.parentElement;
      cssW = Math.max(1, box.clientWidth);
      cssH = Math.max(1, box.clientHeight);
      scale = Math.min(1, Math.sqrt(MAX_PIXELS / (cssW * cssH))) * quality;
      const w = Math.max(1, Math.round(cssW * scale));
      const h = Math.max(1, Math.round(cssH * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      canvas.style.imageRendering = scale < 0.99 ? "auto" : "pixelated";
      draw();
    };
    const observer = new ResizeObserver(resize);

    return {
      /* x and y are CSS pixels from the top left of the canvas, size is the rose height. */
      setPose(x, y, size, mini) {
        Object.assign(pose, { x, y: y, size, mini });
        if (still) draw();
      },
      setBlock(px) {
        pose.block = px;
        if (still) draw();
      },
      resize,
      start() {
        if (running) return;
        running = true;
        clickPos.fill(-1);
        intro = still ? 1 : 0;
        observer.observe(canvas.parentElement);
        resize();
        if (!still) {
          window.addEventListener("pointermove", onMove, { passive: true });
          window.addEventListener("pointerdown", onDown, { passive: true });
          document.documentElement.addEventListener("pointerleave", onLeave);
          document.addEventListener("visibilitychange", wake);
        }
        wake();
      },
      stop() {
        running = false;
        cancelAnimationFrame(raf);
        raf = 0;
        observer.disconnect();
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerdown", onDown);
        document.documentElement.removeEventListener("pointerleave", onLeave);
        document.removeEventListener("visibilitychange", wake);
        pointer.inside = false;
        presence = 0;
      },
    };
  };
})();
