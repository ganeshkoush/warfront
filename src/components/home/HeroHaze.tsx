'use client';

/**
 * HeroHaze — a WebGL layer that redraws the hero photograph with:
 *   - heat haze: a rising, noise-driven ripple that is strongest near the bottom of the frame
 *     (hot air over a runway or deck), weak at the top;
 *   - a slow "drift": the image creeps and breathes by a fraction of a percent, so the aircraft
 *     seems to move without any visible looping;
 *   - a soft atmospheric mist that slides across the frame;
 *   - the same colour grade as the <img> underneath (.grade in globals.css), so the swap is invisible.
 *
 * The plain <img> plates stay underneath: they are what loads first, what search engines and
 * screen readers see, and what you get with Motion ≠ full or Quality = low. This canvas only
 * fades in once its texture is ready, and stops drawing whenever the hero is off-screen.
 *
 * Why raw WebGL and not three.js? One full-screen quad and one shader don't need a scene graph;
 * this keeps ~600 KB of 3D code off the home page's critical path.
 */
import { useEffect, useRef } from 'react';
import { plateUrl, getImage } from '@/lib/images';

export interface HazePlate {
  id: string;
  /** CSS object-position as fractions (0.5, 0.7 = "50% 70%") for narrow and wide screens */
  pos: [number, number];
  posLg?: [number, number];
}

const VERT = `
attribute vec2 a;
varying vec2 vUv;
void main() { vUv = a * 0.5 + 0.5; gl_Position = vec4(a, 0.0, 1.0); }`;

const FRAG = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uA;      // current plate
uniform sampler2D uB;      // next plate (during a cross-fade)
uniform vec4 uFitA;        // xy = uv scale, zw = uv offset (object-fit: cover + object-position)
uniform vec4 uFitB;
uniform float uMix;        // 0 = A, 1 = B
uniform float uTime;
uniform vec2 uMouse;       // -1..1, eases towards the pointer
uniform float uStrength;   // haze amount (0 with Quality=low)

// Value noise: cheap, smooth, good enough for air.
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}

vec3 grade(vec3 c) {
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, 0.78);            // saturate(0.78)
  c = (c - 0.5) * 1.06 + 0.5;           // contrast(1.06)
  return c * 0.9;                       // brightness(0.9)
}

void main() {
  vec2 uv = vUv;
  // Drift + breathing zoom around the centre, plus a little pointer parallax.
  float t = uTime;
  vec2 drift = vec2(sin(t * 0.045), cos(t * 0.037)) * 0.006 + uMouse * 0.008;
  float zoom = 1.0 - 0.012 * (0.5 + 0.5 * sin(t * 0.06));
  uv = (uv - 0.5) * zoom + 0.5 + drift;

  // Heat haze: two octaves of noise scrolling upwards, masked towards the bottom of the frame.
  float mask = smoothstep(0.75, 0.0, vUv.y) * 0.85 + 0.15;
  vec2 q = vec2(uv.x * 7.0, uv.y * 16.0 - t * 0.9);
  float n = noise(q) + 0.5 * noise(q * 2.3 + 4.0);
  vec2 d = vec2(n - 0.75, (noise(q + 9.0) - 0.5) * 0.6) * 0.0045 * uStrength * mask;
  uv += d;

  vec2 ta = uv * uFitA.xy + uFitA.zw;
  vec2 tb = uv * uFitB.xy + uFitB.zw;
  vec3 col = mix(texture2D(uA, ta).rgb, texture2D(uB, tb).rgb, uMix);
  col = grade(col);

  // Atmosphere: a faint mist band sliding across the lower half.
  float mist = noise(vec2(vUv.x * 2.0 + t * 0.03, vUv.y * 3.0)) * smoothstep(0.7, 0.1, vUv.y);
  col += vec3(0.75, 0.78, 0.8) * mist * 0.05 * uStrength;

  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? 'shader');
  return s;
}

/** UV transform that reproduces CSS `object-fit: cover` with a given object-position. */
function coverFit(canvasW: number, canvasH: number, imgW: number, imgH: number, pos: [number, number]) {
  const ca = canvasW / canvasH;
  const ia = imgW / imgH;
  // Fraction of the image visible on each axis.
  const sx = ca > ia ? 1 : ca / ia;
  const sy = ca > ia ? ia / ca : 1;
  // object-position: the leftover is split by the position fraction. GL v runs bottom-up, CSS top-down.
  const ox = (1 - sx) * pos[0];
  const oy = (1 - sy) * (1 - pos[1]);
  return [sx, sy, ox, oy] as const;
}

export function HeroHaze({ plates, index, strength = 1 }: { plates: HazePlate[]; index: number; strength?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const indexRef = useRef(index);
  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const cv = canvas.current;
    if (!cv) return;
    const gl = cv.getContext('webgl', {
      antialias: false,
      alpha: false,
      premultipliedAlpha: false,
      powerPreference: 'low-power',
    });
    if (!gl) return; // no WebGL: the <img> plates underneath simply stay visible

    let prog: WebGLProgram;
    try {
      prog = gl.createProgram()!;
      gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    } catch {
      return;
    }
    gl.useProgram(prog);

    // One quad covering the canvas (two triangles as a strip).
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const U = (n: string) => gl.getUniformLocation(prog, n);
    const u = {
      A: U('uA'),
      B: U('uB'),
      fitA: U('uFitA'),
      fitB: U('uFitB'),
      mix: U('uMix'),
      time: U('uTime'),
      mouse: U('uMouse'),
      strength: U('uStrength'),
    };
    gl.uniform1i(u.A, 0);
    gl.uniform1i(u.B, 1);
    gl.uniform1f(u.strength, strength);

    // Textures load lazily, one per plate, the first time that plate is needed.
    const tex: ({ t: WebGLTexture; w: number; h: number } | null)[] = plates.map(() => null);
    const loading = new Set<number>();
    const load = (i: number) => {
      if (tex[i] || loading.has(i)) return;
      loading.add(i);
      const im = getImage(plates[i].id);
      const widths = im.local.widths;
      const want = Math.min(1920, cv.width);
      const w = widths.find((x) => x >= want) ?? widths[widths.length - 1];
      const img = new Image();
      img.decoding = 'async';
      img.src = plateUrl(plates[i].id, w);
      img
        .decode()
        .then(() => {
          const t = gl.createTexture()!;
          gl.bindTexture(gl.TEXTURE_2D, t);
          gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img);
          // Non-power-of-two images: no mipmaps, clamp at the edges.
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          tex[i] = { t, w: img.naturalWidth, h: img.naturalHeight };
        })
        .catch(() => loading.delete(i));
    };

    const lg = window.matchMedia('(min-width: 1024px)');
    const fitFor = (i: number) => {
      const p = plates[i];
      const t = tex[i]!;
      return coverFit(cv.width, cv.height, t.w, t.h, lg.matches && p.posLg ? p.posLg : p.pos);
    };

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      const r = cv.getBoundingClientRect();
      cv.width = Math.max(1, Math.round(r.width * dpr));
      cv.height = Math.max(1, Math.round(r.height * dpr));
      gl.viewport(0, 0, cv.width, cv.height);
    };
    const ro = new ResizeObserver(resize);
    ro.observe(cv);
    resize();
    load(indexRef.current);

    // Pointer parallax, eased.
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    // Cross-fade state between plates.
    let shown = indexRef.current; // plate fully visible
    let target = shown;
    let mixV = 0;
    let visible = true;
    let raf = 0;
    let ready = false;
    const t0 = performance.now();

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const want = indexRef.current;
      if (want !== target && mixV === 0) target = want;
      load(target);
      load((target + 1) % plates.length); // prefetch the next one
      if (!tex[shown]) {
        raf = requestAnimationFrame(frame);
        return;
      }
      if (target !== shown && tex[target]) mixV = Math.min(1, mixV + 1 / (60 * 1.8)); // ~1.8 s like the CSS fade
      if (mixV >= 1) {
        shown = target;
        mixV = 0;
      }
      mouse.x += (mouse.tx - mouse.x) * 0.04;
      mouse.y += (mouse.ty - mouse.y) * 0.04;

      const b = target !== shown && tex[target] ? target : shown;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex[shown]!.t);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tex[b]!.t);
      gl.uniform4fv(u.fitA, fitFor(shown));
      gl.uniform4fv(u.fitB, fitFor(b));
      gl.uniform1f(u.mix, mixV);
      gl.uniform1f(u.time, (now - t0) / 1000);
      gl.uniform2f(u.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!ready) {
        ready = true;
        cv.style.opacity = '1';
      }
      raf = requestAnimationFrame(frame);
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    // Only draw while the hero is on screen.
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      if (visible) start();
    });
    io.observe(cv);
    const onVis = () => !document.hidden && start();
    document.addEventListener('visibilitychange', onVis);
    start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', onVis);
      tex.forEach((t) => t && gl.deleteTexture(t.t));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
    };
  }, [plates, strength]);

  return <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full opacity-0 transition-opacity duration-1000" />;
}
