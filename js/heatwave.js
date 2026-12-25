/* Heatwave (vanilla WebGL2 port of the Heatwave component), used here as the sea.

   Bands of light rise from the bottom of the screen like swells rolling in.
   The intro sweep is the first wave climbing the screen; after that the
   bands keep flowing. Tapping adds a ripple. It draws at a reduced
   resolution because the bands are soft, which keeps phones smooth. */
(() => {
  const MAX_COLORS = 8;
  const MAX_WAVES = 3;
  const WAVE_SECONDS = 2.8;
  const MAX_PIXELS = 420000;

  const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  const FRAGMENT = `#version 300 es
precision highp float;

uniform vec2 uRes;
uniform float uTime;
uniform vec3 uColors[${MAX_COLORS}];
uniform float uColorCount;
uniform vec2 uOrigin;
uniform float uScale;
uniform float uAngle;
uniform float uSpacing;
uniform float uSpread;
uniform float uStretch;
uniform float uSharpness;
uniform float uHeat;
uniform float uFill;
uniform float uHaze;
uniform float uShimmer;
uniform float uFlow;
uniform vec2 uWaves[${MAX_WAVES}];
uniform vec2 uIntro;
uniform float uOpacity;
out vec4 outColor;

uint hashu(uint x) {
  x ^= x >> 16u; x *= 0x7feb352du;
  x ^= x >> 15u; x *= 0x846ca68bu;
  x ^= x >> 16u; return x;
}
float hash12(vec2 p) {
  ivec2 c = ivec2(floor(p));
  uint h = hashu(uint(c.x) * 0x9e3779b9u ^ hashu(uint(c.y) + 0x7f4a7c15u));
  return float(h) / 4294967295.0;
}
float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

vec4 ramp(float v) {
  float x = clamp(v, 0.0, 1.0) * uColorCount;
  vec3 c = vec3(0.0);
  float keep = 1.0;
  for (int i = 0; i < ${MAX_COLORS}; i++) {
    if (float(i) >= uColorCount) break;
    float w = smoothstep(float(i), float(i) + 1.0, x);
    c = mix(c, uColors[i], w);
    keep *= 1.0 - w;
  }
  return vec4(c, 1.0 - keep);
}

void main() {
  vec2 R  = max(uRes, vec2(1.0));
  vec2 uv = gl_FragCoord.xy / R;
  float t = uTime;

  vec2 P = (uv - uOrigin) * vec2(R.x / R.y, 1.0) * uScale;
  if (uShimmer > 0.0) {
    vec2 drift = vec2(0.0, -uFlow);
    float n1 = noise(P * vec2(6.0, 4.0) + drift) + 0.5 * noise(P * vec2(13.0, 9.0) + drift * 1.7 + 17.0);
    float n2 = noise(P * vec2(5.0, 7.0) + drift * 1.3 + 31.0);
    P += uShimmer * vec2(0.02 * (n1 - 0.75), 0.01 * (n2 - 0.5));
  }
  float ca = cos(uAngle);
  float sa = sin(uAngle);
  P = vec2(ca * P.x - sa * P.y, sa * P.x + ca * P.y);
  vec2 Q = P * vec2(uStretch, 1.0);
  float r  = length(Q);
  float th = atan(Q.x, Q.y);

  float rise = pow(max(r, 1e-4), 0.65) * 6.5;
  float u = rise / uSpacing - t * 0.15;
  float f = fract(u);

  float sp = f < 0.6 ? 0.5 * f / 0.6 : 0.5 + 0.5 * (f - 0.6) / 0.4;

  float ang  = exp(-pow(abs(th) / (0.68 * uSpread), 2.4));
  float wave = pow(sin(3.14159265 * sp), (1.6 + 2.6 * (1.0 - ang)) * uSharpness);

  float amp = 0.55 + 0.10 * smoothstep(0.14, 0.28, r)
                   + 0.10 * smoothstep(0.28, 0.43, r)
                   + 0.13 * smoothstep(0.43, 0.63, r)
                   + 0.12 * smoothstep(0.63, 0.85, r);
  float core = smoothstep(0.02, 0.12, r);
  amp *= core;

  float floorv = uFill * smoothstep(0.45, 0.85, r);
  float v = amp * ang * mix(wave, 1.0, floorv);
  v += uHaze * exp(-pow(th / uSpread, 2.0)) * smoothstep(0.03, 0.3, r);
  v *= uHeat;

  for (int k = 0; k < ${MAX_WAVES}; k++) {
    vec2 pulse = uWaves[k];
    if (pulse.y <= 0.0) continue;
    float band = rise - pulse.x;
    v += pulse.y * exp(-band * band / 0.2) * ang * core * mix(0.35, 1.0, wave);
  }
  v *= 1.0 - smoothstep(uIntro.x - 1.1, uIntro.x, rise);
  v += uIntro.y * exp(-pow((rise - uIntro.x + 0.45) / 0.4, 2.0)) * ang * core * mix(0.3, 1.0, wave) * 0.5;

  vec4 ink = ramp(v);
  outColor = vec4(clamp(ink.rgb, 0.0, ink.a), ink.a) * uOpacity;
}`;

  const UNIFORMS = ["uRes", "uTime", "uColors", "uColorCount", "uOrigin", "uScale", "uAngle", "uSpacing", "uSpread", "uStretch", "uSharpness", "uHeat", "uFill", "uHaze", "uShimmer", "uFlow", "uWaves", "uIntro", "uOpacity"];

  const DEFAULTS = {
    colors: ["#bfe9ef", "#8fd2e2", "#a8c3f1", "#dccffb", "#f6f3fc"],
    spacing: 1.5,
    spread: 5,
    stretch: 3.5,
    sharpness: 0.55,
    heat: 0.9,
    fill: 0.4,
    haze: 0.3,
    shimmer: 0.7,
    speed: 0.8,
    opacity: 0.85,
    originY: -0.45,
    introSeconds: 3.4,
  };

  const hexToRgb = (hex) => {
    let h = String(hex).replace("#", "");
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    const n = parseInt(h.slice(0, 6), 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

  const link = (gl) => {
    const make = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        console.warn("Heatwave shader error:", gl.getShaderInfoLog(shader));
        return null;
      }
      return shader;
    };
    const vertex = make(gl.VERTEX_SHADER, VERTEX);
    const fragment = make(gl.FRAGMENT_SHADER, FRAGMENT);
    if (!vertex || !fragment) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    const uniforms = {};
    for (const name of UNIFORMS) uniforms[name] = gl.getUniformLocation(program, name);
    return { program, uniforms };
  };

  /* Returns null when WebGL2 is not available, so the page can carry on without the sea. */
  App.Heatwave = (canvas, options = {}) => {
    const o = { ...DEFAULTS, ...options };
    const gl = canvas.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) return null;
    const scene = link(gl);
    if (!scene) return null;
    const u = scene.uniforms;
    const vao = gl.createVertexArray();
    const colors = new Float32Array(MAX_COLORS * 3);
    o.colors.slice(0, MAX_COLORS).forEach((c, i) => colors.set(hexToRgb(c), i * 3));
    const waveData = new Float32Array(MAX_WAVES * 2);
    const origin = { x: 0.5, y: o.originY };
    const state = { time: 0, flow: 0, clock: 0, intro: 0, surge: 0, w: 1, h: 1, waves: [] };
    let raf = 0;
    let last = 0;
    let running = false;

    const render = () => {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.useProgram(scene.program);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.uRes, canvas.width, canvas.height);
      gl.uniform1f(u.uTime, state.time);
      gl.uniform3fv(u.uColors, colors);
      gl.uniform1f(u.uColorCount, Math.min(o.colors.length, MAX_COLORS));
      gl.uniform2f(u.uOrigin, origin.x, origin.y);
      gl.uniform1f(u.uScale, 1);
      gl.uniform1f(u.uAngle, 0);
      gl.uniform1f(u.uSpacing, o.spacing);
      gl.uniform1f(u.uSpread, o.spread);
      gl.uniform1f(u.uStretch, 0.68 / o.stretch);
      gl.uniform1f(u.uSharpness, o.sharpness);
      gl.uniform1f(u.uHeat, o.heat);
      gl.uniform1f(u.uFill, o.fill);
      gl.uniform1f(u.uHaze, o.haze * 0.1);
      gl.uniform1f(u.uShimmer, o.shimmer);
      gl.uniform1f(u.uFlow, state.flow);
      waveData.fill(0);
      state.waves.forEach((pulse, i) => {
        const age = state.clock - pulse.start;
        waveData[i * 2] = -0.4 + age * 3.8;
        waveData[i * 2 + 1] = 0.7 * Math.pow(clamp(1 - age / WAVE_SECONDS, 0, 1), 1.6);
      });
      gl.uniform2fv(u.uWaves, waveData);
      const ramp = clamp(state.intro / o.introSeconds, 0, 1);
      const eased = 1 - (1 - ramp) * (1 - ramp);
      gl.uniform2f(u.uIntro, ramp >= 1 ? 1000 : -0.6 + eased * 10.6, ramp >= 1 ? 0 : 1 - eased);
      gl.uniform1f(u.uOpacity, o.opacity);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.bindVertexArray(null);
    };

    const resize = () => {
      const box = canvas.parentElement;
      state.w = Math.max(1, box.clientWidth);
      state.h = Math.max(1, box.clientHeight);
      const k = Math.min(0.75, Math.sqrt(MAX_PIXELS / (state.w * state.h)));
      const w = Math.max(1, Math.round(state.w * k));
      const h = Math.max(1, Math.round(state.h * k));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      render();
    };

    const frame = (now) => {
      raf = 0;
      if (!running || document.hidden) return;
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      state.clock += dt;
      state.intro += dt;
      state.surge *= Math.exp(-dt / 0.6);
      state.time += dt * o.speed * (1 + state.surge * 2.5);
      state.flow += dt * (0.7 + Math.abs(o.speed) * 0.3);
      state.waves = state.waves.filter((p) => state.clock - p.start < WAVE_SECONDS);
      render();
      raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (running && !raf && !document.hidden) {
        last = 0;
        raf = requestAnimationFrame(frame);
      }
    };
    const onDown = (event) => {
      if (event.target instanceof Element && event.target.closest("button")) return;
      state.surge = Math.min(1.5, state.surge + 1);
      state.waves.push({ start: state.clock });
      while (state.waves.length > MAX_WAVES) state.waves.shift();
    };
    const observer = new ResizeObserver(resize);

    return {
      start() {
        if (running) return;
        running = true;
        state.intro = 0;
        observer.observe(canvas.parentElement);
        resize();
        window.addEventListener("pointerdown", onDown, { passive: true });
        document.addEventListener("visibilitychange", wake);
        wake();
      },
      stop() {
        running = false;
        cancelAnimationFrame(raf);
        raf = 0;
        observer.disconnect();
        window.removeEventListener("pointerdown", onDown);
        document.removeEventListener("visibilitychange", wake);
        gl.getExtension("WEBGL_lose_context")?.loseContext();
      },
      /* Seconds after start() until the first wave reaches a point, given as
         fractions of the canvas from the left (x) and from the bottom (y). */
      reachTime(x, y) {
        const aspect = state.w / state.h;
        const dx = (x - origin.x) * aspect * (0.68 / o.stretch);
        const dy = y - origin.y;
        const r = Math.hypot(dx, Math.max(dy, 0));
        const rise = Math.pow(Math.max(r, 1e-4), 0.65) * 6.5;
        const eased = clamp((rise + 0.6) / 10.6, 0, 1);
        return (1 - Math.sqrt(1 - eased)) * o.introSeconds;
      },
    };
  };
})();
