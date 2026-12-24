'use strict';

// Music background WebGL shader
// Dynamic fluid mesh background for Spotify (Emerald Green) & YouTube (Crimson Red)

(function () {
  const VERT = `attribute vec2 a_position;
void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

  const FRAG = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec3 u_colors[8];
uniform vec4 u_scene;      // resolution.xy, time, colour count
uniform vec4 u_shape;      // scale, intensity, paramA, warp
uniform vec4 u_surface;    // detail, contrast, brightness, saturation
uniform vec4 u_finish;     // hue, vignette, blur, grain
uniform vec4 u_transform;  // seed, rotation, drift, OKLab toggle
uniform vec4 u_space;      // offset.xy, pointer.xy
uniform vec4 u_cursor;

#define u_resolution u_scene.xy
#define u_time u_scene.z
#define u_colorCount u_scene.w
#define u_scale u_shape.x
#define u_intensity u_shape.y
#define u_paramA u_shape.z
#define u_warp u_shape.w
#define u_detail u_surface.x
#define u_contrast u_surface.y
#define u_brightness u_surface.z
#define u_saturation u_surface.w
#define u_hue u_finish.x
#define u_vignette u_finish.y
#define u_blur u_finish.z
#define u_grain u_finish.w
#ifdef GL_FRAGMENT_PRECISION_HIGH
#define u_seed u_transform.x
#else
#define u_seed mod(u_transform.x, 31.0)
#endif
#define u_rotate u_transform.y
#define u_drift u_transform.z
#define u_oklab u_transform.w
#define u_offset u_space.xy
#define u_mouse u_space.zw
#define u_cursorPresence u_cursor.x
#define u_cursorEffect u_cursor.y
#define u_cursorStrength u_cursor.z
#define u_cursorRadius u_cursor.w

float hash21(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#endif
  p = fract(p * vec2(234.34, 435.345));
  p += dot(p, p + 34.23);
  return fract(p.x * p.y);
}

float grainHash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
#ifndef GL_FRAGMENT_PRECISION_HIGH
  p = mod(p, 31.0);
#endif
  float n = sin(dot(p, vec2(41.0, 289.0)));
  return fract(vec2(15731.743, 7892.321) * n);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.03 + vec2(17.0, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 srgbToLinear(vec3 c) {
  return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)),
    step(0.04045, c));
}
vec3 linearToSrgb(vec3 c) {
  return mix(c * 12.92, 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055,
    step(0.0031308, c));
}
vec3 linToOklab(vec3 c) {
  float l = 0.4122214708 * c.r + 0.5363325363 * c.g + 0.0514459929 * c.b;
  float m = 0.2119034982 * c.r + 0.6806995451 * c.g + 0.1073969566 * c.b;
  float s = 0.0883024619 * c.r + 0.2817188376 * c.g + 0.6299787005 * c.b;
  l = pow(max(l, 0.0), 1.0 / 3.0);
  m = pow(max(m, 0.0), 1.0 / 3.0);
  s = pow(max(s, 0.0), 1.0 / 3.0);
  return vec3(
    0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s);
}
vec3 oklabToLin(vec3 c) {
  float l = c.x + 0.3963377774 * c.y + 0.2158037573 * c.z;
  float m = c.x - 0.1055613458 * c.y - 0.0638541728 * c.z;
  float s = c.x - 0.0894841775 * c.y - 1.2914855480 * c.z;
  l = l * l * l; m = m * m * m; s = s * s * s;
  return vec3(
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s);
}
vec3 mixColour(vec3 a, vec3 b, float t) {
  if (u_oklab > 0.5) {
    vec3 la = linToOklab(srgbToLinear(a));
    vec3 lb = linToOklab(srgbToLinear(b));
    return clamp(linearToSrgb(oklabToLin(mix(la, lb, t))), 0.0, 1.0);
  }
  return mix(a, b, t);
}

vec3 palette(float x) {
  float n = max(u_colorCount - 1.0, 1.0);
  float f = clamp(x, 0.0, 1.0) * n;
  vec3 col = u_colors[0];
  for (int i = 0; i < 7; i++) {
    if (float(i) < n)
      col = mixColour(col, u_colors[i + 1],
        smoothstep(0.0, 1.0, clamp(f - float(i), 0.0, 1.0)));
  }
  return col;
}

vec3 hueRotate(vec3 col, float a) {
  const mat3 toYIQ = mat3(0.299, 0.596, 0.211,
                          0.587, -0.274, -0.523,
                          0.114, -0.322, 0.312);
  const mat3 toRGB = mat3(1.0, 1.0, 1.0,
                          0.956, -0.272, -1.106,
                          0.621, -0.647, 1.703);
  vec3 yiq = toYIQ * col;
  float ca = cos(a), sa = sin(a);
  yiq = vec3(yiq.x, yiq.y * ca - yiq.z * sa, yiq.y * sa + yiq.z * ca);
  return toRGB * yiq;
}

vec3 shade(vec2 uv, vec2 p, float t) {
  vec3 acc = u_colors[0] * 0.15;
  float total = 0.15;
  for (int i = 0; i < 8; i++) {
    if (float(i) >= u_colorCount) break;
    float fi = float(i);
    vec2 c = vec2(
      sin(t * (0.21 + fi * 0.071) + fi * 2.4 + u_seed),
      cos(t * (0.17 + fi * 0.093) + fi * 1.7)) * (0.45 + u_intensity * 0.35);
    float w = exp(-dot(p - c, p - c) * 6.0);
    acc += u_colors[i] * w;
    total += w;
  }
  return acc / total;
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution.xy;
  vec2 screenUv = uv;
  vec2 p = (gl_FragCoord.xy - 0.5 * u_resolution.xy)
    / min(u_resolution.x, u_resolution.y);
  float cursorMask = 0.0;

  if (u_cursorPresence > 0.001) {
    vec2 cursor = (0.5 * u_mouse * u_resolution.xy)
      / min(u_resolution.x, u_resolution.y);
    vec2 cursorDelta = p - cursor;
    if (u_cursorEffect < 0.5) {
      p += cursor * u_cursorPresence * u_cursorStrength * 0.55;
    } else {
      float cursorDistance = length(cursorDelta);
      vec2 cursorDirection = cursorDelta / max(cursorDistance, 0.0001);
      cursorMask = u_cursorPresence
        * (1.0 - smoothstep(0.0, u_cursorRadius, cursorDistance));
      if (u_cursorEffect < 1.5) {
        p -= cursorDirection * cursorMask * u_cursorStrength * 0.24;
      } else if (u_cursorEffect < 2.5) {
        float cursorAngle = cursorMask * u_cursorStrength * 2.2;
        float cc = cos(cursorAngle), cs = sin(cursorAngle);
        p = cursor + mat2(cc, -cs, cs, cc) * cursorDelta;
      } else if (u_cursorEffect < 3.5) {
        float ripple = sin(
          cursorDistance / max(u_cursorRadius, 0.001) * 18.0 - u_time * 5.0);
        p -= cursorDirection * ripple * cursorMask * u_cursorStrength * 0.07;
      }
    }
  }

  uv = p * min(u_resolution.x, u_resolution.y) / u_resolution.xy + 0.5;
  p *= u_scale;
  if (abs(u_rotate) > 0.0001) {
    float cr = cos(u_rotate), sr = sin(u_rotate);
    p = mat2(cr, -sr, sr, cr) * p;
  }
  p += u_offset;
  if (u_drift > 0.0001)
    p += u_drift * vec2(sin(u_time * 0.31), cos(u_time * 0.23));
  if (u_warp > 0.0) {
    p += u_warp * (vec2(
      fbm(p * u_detail + u_seed),
      fbm(p * u_detail + vec2(5.2, 1.3))) - 0.5);
  }
  vec3 col;
  if (u_blur > 0.0) {
    float e = u_blur;
    float pe = e * u_scale;
    vec2 uvE = vec2(e) * min(u_resolution.x, u_resolution.y) / u_resolution.xy;
    col  = shade(uv, p, u_time) * 0.36;
    col += shade(uv + vec2(uvE.x, 0.0), p + vec2(pe, 0.0), u_time) * 0.16;
    col += shade(uv - vec2(uvE.x, 0.0), p - vec2(pe, 0.0), u_time) * 0.16;
    col += shade(uv + vec2(0.0, uvE.y), p + vec2(0.0, pe), u_time) * 0.16;
    col += shade(uv - vec2(0.0, uvE.y), p - vec2(0.0, pe), u_time) * 0.16;
  } else {
    col = shade(uv, p, u_time);
  }
  if (abs(u_contrast - 1.0) > 0.0001)
    col = (col - 0.5) * u_contrast + 0.5;
  if (abs(u_saturation - 1.0) > 0.0001) {
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(vec3(luma), col, u_saturation);
  }
  if (abs(u_hue) > 0.0001)
    col = hueRotate(col, u_hue);
  if (abs(u_brightness) > 0.0001)
    col += u_brightness;
  if (u_vignette > 0.0001) {
    float vd = length(screenUv - 0.5) * 1.41421356;
    col *= 1.0 - u_vignette * smoothstep(0.35, 1.0, vd);
  }
  if (u_cursorPresence > 0.001 && u_cursorEffect > 3.5)
    col += (vec3(0.18) + col * 0.12) * cursorMask * u_cursorStrength;
  if (u_grain > 0.0001)
    col += (grainHash(
      gl_FragCoord.xy + vec2(u_seed * 17.0, u_seed * 31.0)) - 0.5) * u_grain;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  // Spotify Green Palette (Deep obsidian green to vibrant emerald & mint)
  const SPOTIFY_COLORS = [
    [0.0117, 0.0705, 0.0549],
    [0.0549, 0.4862, 0.3529],
    [0.1176, 0.8431, 0.3764],
    [0.7200, 0.9800, 0.8000],
    [0.0117, 0.0705, 0.0549],
    [0.0549, 0.4862, 0.3529],
    [0.1176, 0.8431, 0.3764],
    [0.7200, 0.9800, 0.8000]
  ];

  // YouTube Red Palette (Pure ruby crimson to vibrant YouTube red - absolutely ZERO green)
  const YOUTUBE_COLORS = [
    [0.1000, 0.0050, 0.0050],
    [0.6500, 0.0250, 0.0400],
    [0.9800, 0.0600, 0.0800],
    [1.0000, 0.3200, 0.3500],
    [0.1000, 0.0050, 0.0050],
    [0.6500, 0.0250, 0.0400],
    [0.9800, 0.0600, 0.0800],
    [1.0000, 0.3200, 0.3500]
  ];

  // Apple Music Magenta / Pink Palette
  const WEB_COLORS = [
    [0.0300, 0.0400, 0.0600],
    [0.2200, 0.2800, 0.4000],
    [0.5200, 0.6000, 0.7800],
    [0.9000, 0.9300, 1.0000],
    [0.0300, 0.0400, 0.0600],
    [0.2200, 0.2800, 0.4000],
    [0.5200, 0.6000, 0.7800],
    [0.9000, 0.9300, 1.0000]
  ];

  const APPLE_COLORS = [
    [0.0800, 0.0100, 0.0300],
    [0.6500, 0.0600, 0.2200],
    [0.9800, 0.1500, 0.3500],
    [1.0000, 0.8200, 0.9000],
    [0.0800, 0.0100, 0.0300],
    [0.6500, 0.0600, 0.2200],
    [0.9800, 0.1500, 0.3500],
    [1.0000, 0.8200, 0.9000]
  ];

  const UNIFORMS = {
    colorCount: 4,
    scale: 1.100,
    intensity: 0.420,
    paramA: 0.500,
    warp: 0.000,
    detail: 2.400,
    contrast: 1.158,
    brightness: 0.000,
    saturation: 1.000,
    hue: 0.0000,
    vignette: 0.000,
    blur: 0.0000,
    grain: 0.091,
    seed: 1453.0,
    rotate: 0.0000,
    offsetX: 0.000,
    offsetY: 0.000,
    drift: 0.000,
    cursorEnabled: true,
    cursorEffect: 2.0,
    cursorStrength: 0.500,
    cursorRadius: 0.500,
    oklab: 0.0,
    timeScale: 0.727,
  };

  let gl = null;
  let canvas = null;
  let program = null;
  let uni = {};
  let raf = 0;
  let startTime = performance.now();
  let lastNow = null;
  let activeApp = 'spotify';
  let isRunning = false;
  let releaseTimer = null;
  let listenersAttached = false;
  let lastRenderedAt = 0;

  let currentColors = SPOTIFY_COLORS.map(c => [...c]);
  let targetColors = SPOTIFY_COLORS;

  let mouseX = 0, mouseY = 0, targetX = 0, targetY = 0;
  let cursorPresence = 0, targetPresence = 0;
  let bounds = { left: 0, top: 0, width: 392, height: 196 };

  function initGL() {
    canvas = document.getElementById('music-shader-bg');
    if (!canvas) return false;

    gl = canvas.getContext('webgl', { antialias: false, alpha: true });
    if (!gl) return false;

    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };

    program = gl.createProgram();
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    gl.useProgram(program);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    uni = {
      colors: gl.getUniformLocation(program, 'u_colors'),
      scene: gl.getUniformLocation(program, 'u_scene'),
      shape: gl.getUniformLocation(program, 'u_shape'),
      surface: gl.getUniformLocation(program, 'u_surface'),
      finish: gl.getUniformLocation(program, 'u_finish'),
      transform: gl.getUniformLocation(program, 'u_transform'),
      space: gl.getUniformLocation(program, 'u_space'),
      cursor: gl.getUniformLocation(program, 'u_cursor'),
    };

    gl.uniform4f(uni.shape, UNIFORMS.scale, UNIFORMS.intensity, UNIFORMS.paramA, UNIFORMS.warp);
    gl.uniform4f(uni.surface, UNIFORMS.detail, UNIFORMS.contrast, UNIFORMS.brightness, UNIFORMS.saturation);
    gl.uniform4f(uni.finish, UNIFORMS.hue, UNIFORMS.vignette, UNIFORMS.blur, UNIFORMS.grain);
    gl.uniform4f(uni.transform, UNIFORMS.seed, UNIFORMS.rotate, UNIFORMS.drift, UNIFORMS.oklab);
    gl.uniform4f(uni.cursor, 0, UNIFORMS.cursorEffect, UNIFORMS.cursorStrength, UNIFORMS.cursorRadius);

    attachListeners();
    return true;
  }

  function resize() {
    if (!canvas || !gl || !isRunning) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr)) || 392 * dpr;
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr)) || 196 * dpr;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
  }

  function attachListeners() {
    const parent = document.getElementById('v-music');
    if (!parent || listenersAttached) return;
    listenersAttached = true;

    parent.addEventListener('pointermove', (e) => {
      bounds = parent.getBoundingClientRect();
      if (bounds.width === 0 || bounds.height === 0) return;
      targetX = ((e.clientX - bounds.left) / bounds.width) * 2 - 1;
      targetY = -(((e.clientY - bounds.top) / bounds.height) * 2 - 1);
      targetPresence = 1;
    }, { passive: true });

    parent.addEventListener('pointerleave', () => {
      targetPresence = 0;
    }, { passive: true });
  }

  const paletteBuffer = new Float32Array(24);
  function render(now) {
    raf = 0;
    if (!isRunning || !gl) return;
    const softwareFrameMs = 1000 / 30;
    if (S.settings?._softwareRendering && now - lastRenderedAt < softwareFrameMs) {
      raf = requestAnimationFrame(render);
      return;
    }
    lastRenderedAt = now;

    const dt = lastNow === null ? 0 : Math.min((now - lastNow) / 1000, 0.1);
    lastNow = now;

    // Smooth color interpolation between Spotify (Green) & YouTube (Red)
    const lerpSpeed = Math.min(1, dt * 5);
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 3; j++) {
        currentColors[i][j] += (targetColors[i][j] - currentColors[i][j]) * lerpSpeed;
        paletteBuffer[i * 3 + j] = currentColors[i][j];
      }
    }
    gl.uniform3fv(uni.colors, paletteBuffer);

    // Cursor smoothing
    const follow = 1 - Math.exp(-12 * dt);
    mouseX += (targetX - mouseX) * follow;
    mouseY += (targetY - mouseY) * follow;
    cursorPresence += (targetPresence - cursorPresence) * follow;

    resize();
    const width = canvas.width;
    const height = canvas.height;

    gl.uniform4f(uni.scene, width, height, ((now - startTime) / 1000) * UNIFORMS.timeScale, UNIFORMS.colorCount);
    gl.uniform4f(uni.space, UNIFORMS.offsetX, UNIFORMS.offsetY, mouseX, mouseY);
    gl.uniform4f(uni.cursor, cursorPresence, UNIFORMS.cursorEffect, UNIFORMS.cursorStrength, UNIFORMS.cursorRadius);

    gl.drawArrays(gl.TRIANGLES, 0, 3);

    raf = requestAnimationFrame(render);
  }

  function setApp(appType, instant = true) {
    const prevApp = activeApp;
    activeApp = String(appType || 'spotify').toLowerCase();
    if (activeApp === 'youtube') {
      targetColors = YOUTUBE_COLORS;
    } else if (activeApp === 'web') {
      targetColors = WEB_COLORS;
    } else if (activeApp === 'apple') {
      targetColors = APPLE_COLORS;
    } else {
      targetColors = SPOTIFY_COLORS;
    }
    if (instant || prevApp !== activeApp) {
      currentColors = targetColors.map(c => [...c]);
      if (gl && uni.colors) {
        gl.uniform3fv(uni.colors, paletteBuffer);
      }
    }
  }

  // The 8 stops of the background taken from the album cover (js/music.js albumTones). Eased by the render loop unless instant.
  function setPalette(colors, instant = false) {
    if (!Array.isArray(colors) || colors.length !== 8) return;
    activeApp = 'album';
    targetColors = colors;
    if (instant) {
      currentColors = colors.map(c => [...c]);
      if (gl && uni.colors) gl.uniform3fv(uni.colors, paletteBuffer);
    }
  }

  function start() {
    clearTimeout(releaseTimer);
    releaseTimer = null;
    if (!gl && !initGL()) return;
    if (isRunning) return;
    isRunning = true;
    resize();
    lastNow = performance.now();
    lastRenderedAt = 0;
    raf = requestAnimationFrame(render);
    if (canvas) canvas.style.opacity = '0.72';
  }

  function stop() {
    if (!isRunning) return;
    isRunning = false;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    lastNow = null;
    if (canvas) canvas.style.opacity = '0';
    clearTimeout(releaseTimer);
    releaseTimer = setTimeout(() => {
      releaseTimer = null;
      if (!isRunning && canvas && gl) {
        const oldCanvas = canvas;
        const loseContext = gl.getExtension('WEBGL_lose_context');
        canvas.width = 1;
        canvas.height = 1;
        gl.viewport(0, 0, 1, 1);
        if (loseContext) loseContext.loseContext();
        const replacement = oldCanvas.cloneNode(false);
        oldCanvas.replaceWith(replacement);
        canvas = replacement;
        gl = null;
        program = null;
        uni = {};
      }
    }, 5000);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (typeof curKey !== 'undefined' && curKey === 'music' && typeof isPlaying === 'function' && isPlaying()) start();
  });

  window.musicShader = {
    init: initGL,
    setApp,
    setPalette,
    start,
    stop,
    resize
  };
})();
