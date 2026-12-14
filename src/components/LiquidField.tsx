"use client";

import { useEffect, useRef } from "react";
import type { WorkItem } from "@/lib/content";
import { getLiquidSettings, setLiquidFps } from "@/lib/liquidSettings";

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform vec2 uVel;
uniform float uTime;
uniform float uInvert;
uniform float uCool;
uniform float uMono;
uniform float uTint;
uniform float uOctaves;
uniform float uTimeSpeed;
uniform float uFalloff;
uniform float uPush;
uniform float uVelPush;
uniform float uWake;
uniform float uWakeSoft;
uniform float uEdge;
uniform float uFlip;
uniform vec3 uC0;
uniform vec3 uC1;
uniform vec3 uC2;
uniform vec3 uC3;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    if (float(i) >= uOctaves) break;
    v += a * noise(p);
    p = p * 2.07 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 iridescence(float t) {
  vec3 pearl = vec3(0.96, 0.95, 0.93);
  vec3 cyan = vec3(0.42, 0.86, 0.94);
  vec3 violet = vec3(0.68, 0.52, 0.96);
  vec3 gold = vec3(0.98, 0.78, 0.42);
  vec3 rose = vec3(0.94, 0.42, 0.68);
  vec3 teal = vec3(0.28, 0.72, 0.68);
  vec3 c = mix(cyan, violet, smoothstep(0.0, 0.28, t));
  c = mix(c, gold, smoothstep(0.28, 0.52, t));
  c = mix(c, rose, smoothstep(0.52, 0.76, t));
  c = mix(c, teal, smoothstep(0.76, 1.0, t));
  return mix(pearl, c, 0.82);
}

void main() {
  vec2 frag = gl_FragCoord.xy;
  if (uFlip > 0.5) frag.y = uRes.y - frag.y;
  vec2 uv = frag / uRes;
  float minSide = min(uRes.x, uRes.y);
  vec2 p = (frag - 0.5 * uRes) / minSide;
  vec2 m = (uMouse - 0.5 * uRes) / minSide;
  vec2 vel = uVel / minSide;

  vec2 fromMouse = p - m;
  float dist = length(fromMouse);
  float edge = 1.0 + uEdge * (noise(p * 1.5 + vec2(uTime * 0.04, -uTime * 0.03)) - 0.5) * 1.4;
  float shaped = dist * max(edge, 0.62);
  float near = exp(-shaped * shaped * uFalloff * 0.32);
  float wake = exp(-shaped * shaped * max(uWakeSoft * 0.28, 0.35));
  vec2 flow = vec2(
    noise(p * 1.7 + vec2(uTime * 0.07, -uTime * 0.05)),
    noise(p * 1.7 + vec2(4.6 - uTime * 0.05, 2.2 + uTime * 0.04))
  ) - 0.5;

  p += flow * near * uPush * 0.42;
  p -= vel * near * uVelPush * 0.16;
  p -= vel * wake * uWake * 0.12;

  p += vec2(
    sin(uTime * 0.35 + p.y * 2.4),
    cos(uTime * 0.28 + p.x * 2.1)
  ) * 0.035;

  float t = uTime * uTimeSpeed;
  vec2 q = vec2(
    fbm(p * 1.9 + vec2(t, -t * 0.6)),
    fbm(p * 1.9 + vec2(5.2, 1.3) - t * 0.8)
  );
  vec2 r = vec2(
    fbm(p * 2.15 + 3.4 * q + vec2(1.7, 9.2) + t * 0.4),
    fbm(p * 2.15 + 3.4 * q + vec2(8.3, 2.8) - t * 0.35)
  );
  float n = fbm(p * 2.35 + 3.8 * r);
  float n2 = fbm(p * 3.15 + r * 2.2 + q);
  float n3 = fbm(p * 2.7 + r * 1.4 - q + vec2(4.6, -3.2));

  float body = smoothstep(0.26, 0.74, n);
  float ribbon = smoothstep(0.34, 0.50, n) * (1.0 - smoothstep(0.56, 0.80, n));
  ribbon = max(ribbon, smoothstep(0.42, 0.56, n2) * (1.0 - smoothstep(0.62, 0.84, n2)) * 0.75);
  ribbon = max(ribbon, smoothstep(0.36, 0.52, n3) * (1.0 - smoothstep(0.58, 0.78, n3)) * 0.7);

  float hue = fract(n * 1.15 + r.x * 0.45 + q.y * 0.25 + uTime * 0.02);
  vec3 pearl = mix(vec3(0.90, 0.93, 0.92), vec3(0.97, 0.96, 0.94), body);
  vec3 liquid = iridescence(hue);
  vec3 col = mix(pearl, liquid, ribbon * 0.78 + body * 0.16);

  float shine = pow(clamp(n2, 0.0, 1.0), 5.0);
  shine = max(shine, pow(clamp(n3, 0.0, 1.0), 5.2) * 0.65);
  col = mix(col, vec3(1.0), shine * 0.42);

  float fringe = ribbon * 0.55;
  col.r += fringe * (r.x - 0.48) * 0.55;
  col.b += fringe * (0.52 - r.y) * 0.62;
  col.g += fringe * (q.x - 0.5) * 0.28;

  float wash = 0.08 + 0.06 * sin(uv.x * 3.0 + uv.y * 2.0 + uTime * 0.2);
  col = mix(col, vec3(0.91, 0.94, 0.93), wash);

  float gray = dot(col, vec3(0.2126, 0.7152, 0.0722));
  if (uMono > 0.5) col = vec3(gray);
  if (uInvert > 0.5) col = vec3(1.0) - col;
  if (uCool > 0.5) col.r = min(col.r, max(col.g, col.b));
  gray = dot(col, vec3(0.2126, 0.7152, 0.0722));

  if (uTint > 0.001) {
    vec3 tint = mix(uC0, uC1, smoothstep(0.15, 0.85, q.x));
    tint = mix(tint, uC2, ribbon);
    tint = mix(tint, uC3, body * 0.7);
    float tintL = max(dot(tint, vec3(0.2126, 0.7152, 0.0722)), 0.08);
    col = mix(col, (tint / tintL) * gray, uTint);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function mediaNode(id: string | undefined) {
  if (!id) return null;
  const hovered = document.querySelector(`[data-work-card]:hover[data-work-id="${id}"]`);
  const card = hovered ?? document.querySelector(`[data-work-id="${id}"]`);
  const node = card?.querySelector("video, img");
  if (node instanceof HTMLVideoElement || node instanceof HTMLImageElement) return node;
  return null;
}

function mediaSize(media: HTMLVideoElement | HTMLImageElement) {
  if (media instanceof HTMLVideoElement) return { width: media.videoWidth, height: media.videoHeight };
  return { width: media.naturalWidth, height: media.naturalHeight };
}

export function LiquidField({
  invert = false,
  look = "color",
  media = null,
}: {
  invert?: boolean;
  look?: "color" | "mono" | "sample";
  media?: WorkItem | null;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mediaRef = useRef(media);
  mediaRef.current = media;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, preserveDrawingBuffer: true });
    if (!gl) return;

    const vert = compile(gl, gl.VERTEX_SHADER, VERT);
    const frag = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vert || !frag) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(program, "uRes");
    const uMouse = gl.getUniformLocation(program, "uMouse");
    const uVel = gl.getUniformLocation(program, "uVel");
    const uTime = gl.getUniformLocation(program, "uTime");
    const uInvert = gl.getUniformLocation(program, "uInvert");
    const uCool = gl.getUniformLocation(program, "uCool");
    const uMono = gl.getUniformLocation(program, "uMono");
    const uTint = gl.getUniformLocation(program, "uTint");
    const uOctaves = gl.getUniformLocation(program, "uOctaves");
    const uTimeSpeed = gl.getUniformLocation(program, "uTimeSpeed");
    const uFalloff = gl.getUniformLocation(program, "uFalloff");
    const uPush = gl.getUniformLocation(program, "uPush");
    const uVelPush = gl.getUniformLocation(program, "uVelPush");
    const uWake = gl.getUniformLocation(program, "uWake");
    const uWakeSoft = gl.getUniformLocation(program, "uWakeSoft");
    const uEdge = gl.getUniformLocation(program, "uEdge");
    const uFlip = gl.getUniformLocation(program, "uFlip");
    const uC0 = gl.getUniformLocation(program, "uC0");
    const uC1 = gl.getUniformLocation(program, "uC1");
    const uC2 = gl.getUniformLocation(program, "uC2");
    const uC3 = gl.getUniformLocation(program, "uC3");

    const sampler = document.createElement("canvas");
    sampler.width = 32;
    sampler.height = 32;
    const sampleCtx = sampler.getContext("2d", { willReadFrequently: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const live = look === "sample";
    const mono = look !== "color";
    const cool = invert && look === "color";
    const target = { x: 0, y: 0 };
    const current = { ...target };
    const velocity = { x: 0, y: 0 };
    const palette = [
      [0.7, 0.7, 0.7],
      [0.7, 0.7, 0.7],
      [0.7, 0.7, 0.7],
      [0.7, 0.7, 0.7],
    ];
    let tint = 0;
    let frame = 0;
    let width = 0;
    let height = 0;
    let sampleTick = 0;
    let fpsFrames = 0;
    let fpsStamp = performance.now();
    let appliedRatio = 0;
    const start = performance.now();

    const resize = () => {
      const settings = getLiquidSettings();
      const dpr = Math.min(window.devicePixelRatio || 1, settings.pixelRatio);
      const box = canvas.parentElement ?? canvas;
      appliedRatio = settings.pixelRatio;
      width = Math.max(1, box.clientWidth);
      height = Math.max(1, box.clientHeight);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    const sampleMedia = () => {
      const node = mediaNode(mediaRef.current?.id);
      if (!node || !sampleCtx) return false;
      const size = mediaSize(node);
      if (!size.width || !size.height) return false;
      sampleCtx.drawImage(node, 0, 0, 32, 32);
      const pixels = sampleCtx.getImageData(0, 0, 32, 32).data;
      const sums = [
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
        [0, 0, 0, 0],
      ];
      for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 32; x++) {
          const i = (y * 32 + x) * 4;
          const bucket = (y < 16 ? 0 : 2) + (x < 16 ? 0 : 1);
          sums[bucket][0] += pixels[i];
          sums[bucket][1] += pixels[i + 1];
          sums[bucket][2] += pixels[i + 2];
          sums[bucket][3] += 1;
        }
      }
      sums.forEach((sum, index) => {
        const count = Math.max(sum[3], 1);
        palette[index][0] += (sum[0] / count / 255 - palette[index][0]) * 0.12;
        palette[index][1] += (sum[1] / count / 255 - palette[index][1]) * 0.12;
        palette[index][2] += (sum[2] / count / 255 - palette[index][2]) * 0.12;
      });
      return true;
    };

    const paint = (now: number) => {
      const settings = getLiquidSettings();
      if (settings.pixelRatio !== appliedRatio) resize();

      const prevX = current.x;
      const prevY = current.y;
      current.x += (target.x - current.x) * settings.follow;
      current.y += (target.y - current.y) * settings.follow;
      velocity.x += (current.x - prevX - velocity.x) * 0.1;
      velocity.y += (current.y - prevY - velocity.y) * 0.1;

      sampleTick += 1;
      const shouldSample =
        sampleTick === 1 || sampleTick % Math.max(1, Math.round(settings.sampleEvery)) === 0;
      const active = Boolean(mediaRef.current) && (shouldSample ? sampleMedia() : tint > 0.02);
      const wantTint = look === "sample" && active ? 1 : 0;
      tint += (wantTint - tint) * 0.14;

      const dpr = canvas.width / Math.max(width, 1);
      gl.uniform2f(uRes, canvas.width, canvas.height);
      const flipped = settings.flip > 0.5;
      gl.uniform2f(uMouse, current.x * dpr, flipped ? current.y * dpr : (height - current.y) * dpr);
      gl.uniform2f(uVel, velocity.x * dpr, flipped ? velocity.y * dpr : -velocity.y * dpr);
      gl.uniform1f(uTime, reduce ? 0 : (now - start) / 1000);
      gl.uniform1f(uInvert, invert ? 1 : 0);
      gl.uniform1f(uCool, cool ? 1 : 0);
      gl.uniform1f(uMono, mono ? 1 : 0);
      gl.uniform1f(uTint, tint);
      gl.uniform1f(uOctaves, settings.octaves);
      gl.uniform1f(uTimeSpeed, settings.timeSpeed);
      gl.uniform1f(uFalloff, settings.falloff);
      gl.uniform1f(uPush, settings.push);
      gl.uniform1f(uVelPush, settings.velocityPush);
      gl.uniform1f(uWake, settings.wake);
      gl.uniform1f(uWakeSoft, settings.wakeSoft);
      gl.uniform1f(uEdge, settings.edgeNoise);
      gl.uniform1f(uFlip, flipped ? 1 : 0);
      gl.uniform3f(uC0, palette[0][0], palette[0][1], palette[0][2]);
      gl.uniform3f(uC1, palette[1][0], palette[1][1], palette[1][2]);
      gl.uniform3f(uC2, palette[2][0], palette[2][1], palette[2][2]);
      gl.uniform3f(uC3, palette[3][0], palette[3][1], palette[3][2]);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      fpsFrames += 1;
      if (now - fpsStamp >= 500) {
        setLiquidFps(Math.round((fpsFrames * 1000) / (now - fpsStamp)));
        fpsFrames = 0;
        fpsStamp = now;
      }

      if (document.hidden) {
        frame = 0;
        return;
      }
      if (!reduce || live) frame = requestAnimationFrame(paint);
    };

    const onVisible = () => {
      if (!document.hidden && !frame) frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      target.x = event.clientX - rect.left;
      target.y = event.clientY - rect.top;
    };

    const observer = new ResizeObserver(() => resize());
    observer.observe(canvas.parentElement ?? canvas);

    resize();
    target.x = width * 0.5;
    target.y = height * 0.42;
    current.x = target.x;
    current.y = target.y;
    paint(performance.now());
    window.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("resize", resize);
    window.visualViewport?.addEventListener("scroll", resize);
    document.addEventListener("visibilitychange", onVisible);
    if (!reduce) window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("resize", resize);
      window.visualViewport?.removeEventListener("scroll", resize);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pointermove", onMove);
      gl.deleteProgram(program);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      gl.deleteBuffer(buffer);
    };
  }, [invert, look]);

  return (
    <canvas
      ref={canvasRef}
      data-liquid-field=""
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
