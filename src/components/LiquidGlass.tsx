"use client";

import { useEffect, useRef } from "react";

// Adapted from OverShifted/LiquidGlass (MIT): superellipse-style refraction,
// separable blur, rim glow, and an optional noise grain.
// https://github.com/OverShifted/LiquidGlass

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const BLUR = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uDir;
varying vec2 vUv;

void main() {
  vec2 off1 = vec2(1.411764705882353) * uDir;
  vec2 off2 = vec2(3.2941176470588234) * uDir;
  vec2 off3 = vec2(5.176470588235294) * uDir;
  vec4 color = texture2D(uTex, vUv) * 0.1964825501511404;
  color += texture2D(uTex, vUv + off1 / uRes) * 0.2969069646728344;
  color += texture2D(uTex, vUv - off1 / uRes) * 0.2969069646728344;
  color += texture2D(uTex, vUv + off2 / uRes) * 0.09447039785044732;
  color += texture2D(uTex, vUv - off2 / uRes) * 0.09447039785044732;
  color += texture2D(uTex, vUv + off3 / uRes) * 0.010381362401148057;
  color += texture2D(uTex, vUv - off3 / uRes) * 0.010381362401148057;
  gl_FragColor = color;
}
`;

const GLASS = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uSource;
uniform float uPad;
uniform float uRadius;
uniform float uGrain;
uniform float uDark;
varying vec2 vUv;

const float M_E = 2.718281828459045;
const float U_A = 0.7;
const float U_B = 2.3;
const float U_C = 5.2;
const float U_D = 6.9;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + vec2(r);
  return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
}

float f(float x) {
  return 1.0 - U_B * pow(U_C * M_E, -U_D * x - U_A);
}

float rand(vec2 co) {
  return fract(sin(dot(co, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec2 px = vUv * uRes;
  vec2 halfSize = uRes * 0.5;
  float distPx = -sdRoundBox(px - halfSize, halfSize, uRadius);
  if (distPx < 0.0) discard;

  float dist = distPx / max(min(halfSize.x, halfSize.y), 1.0);
  float scale = pow(max(f(dist), 0.08), 1.0);
  vec2 samplePx = halfSize + (px - halfSize) * scale;
  vec2 sourcePx = samplePx + vec2(uPad);
  vec2 coord = clamp(sourcePx / uSource, 0.0, 1.0);

  float noise = (rand(gl_FragCoord.xy * 0.001) - 0.5) * 0.06 * uGrain;
  vec3 color = texture2D(uTex, coord).rgb + vec3(noise);

  float glow = sin(atan(vUv.y * 2.0 - 1.0, vUv.x * 2.0 - 1.0) - 0.5);
  float mul = glow * 0.25 * smoothstep(0.5, -0.5, dist) + 1.0;
  color *= mul;
  color = mix(color, vec3(1.0), uDark > 0.5 ? 0.04 : 0.12);

  float edge = 1.0 - smoothstep(0.0, 1.6, distPx);
  color += vec3(0.18) * edge;

  float alpha = uDark > 0.5 ? 0.58 : 1.0;
  gl_FragColor = vec4(color, alpha);
}
`;

const PAD = 56;

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn(gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function makeProgram(gl: WebGLRenderingContext, fragSource: string) {
  const vert = compile(gl, gl.VERTEX_SHADER, VERT);
  const frag = compile(gl, gl.FRAGMENT_SHADER, fragSource);
  if (!vert || !frag) return null;
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vert);
  gl.attachShader(program, frag);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn(gl.getProgramInfoLog(program));
    return null;
  }
  return { program, vert, frag };
}

function makeTexture(gl: WebGLRenderingContext) {
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  return texture;
}

function makeTarget(gl: WebGLRenderingContext, width: number, height: number) {
  const texture = makeTexture(gl);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const framebuffer = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
  return { texture, framebuffer, width, height };
}

function drawCover(
  ctx: CanvasRenderingContext2D,
  media: CanvasImageSource,
  width: number,
  height: number,
  viewW: number,
  viewH: number,
  originX: number,
  originY: number,
) {
  const mediaW =
    media instanceof HTMLVideoElement
      ? media.videoWidth
      : media instanceof HTMLImageElement
        ? media.naturalWidth
        : 0;
  const mediaH =
    media instanceof HTMLVideoElement
      ? media.videoHeight
      : media instanceof HTMLImageElement
        ? media.naturalHeight
        : 0;
  if (!mediaW || !mediaH) return false;
  const scale = Math.max(viewW / mediaW, viewH / mediaH);
  const drawW = mediaW * scale;
  const drawH = mediaH * scale;
  ctx.drawImage(
    media,
    originX + (viewW - drawW) / 2,
    originY + (viewH - drawH) / 2,
    drawW,
    drawH,
  );
  return true;
}

export function LiquidGlass({
  radius = 28,
  grain = true,
  dark = false,
}: {
  radius?: number;
  grain?: boolean;
  dark?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const panel = canvas?.parentElement;
    if (!canvas || !panel) return;

    const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: true });
    if (!gl) return;

    const blur = makeProgram(gl, BLUR);
    const glass = makeProgram(gl, GLASS);
    if (!blur || !glass) return;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

    const sourceCanvas = document.createElement("canvas");
    const sourceCtx = sourceCanvas.getContext("2d");
    if (!sourceCtx) return;

    const sourceTex = makeTexture(gl);
    let blurA: ReturnType<typeof makeTarget> | null = null;
    let blurB: ReturnType<typeof makeTarget> | null = null;
    let frame = 0;
    let cssW = 0;
    let cssH = 0;
    let pixelW = 0;
    let pixelH = 0;
    let sourceW = 0;
    let sourceH = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const bindQuad = (program: WebGLProgram) => {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      const loc = gl.getAttribLocation(program, "aPos");
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    };

    const resize = () => {
      const rect = panel.getBoundingClientRect();
      cssW = Math.max(1, Math.round(rect.width));
      cssH = Math.max(1, Math.round(rect.height));
      pixelW = Math.round(cssW * dpr);
      pixelH = Math.round(cssH * dpr);
      sourceW = Math.round((cssW + PAD * 2) * dpr);
      sourceH = Math.round((cssH + PAD * 2) * dpr);
      canvas.width = pixelW;
      canvas.height = pixelH;
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;
      sourceCanvas.width = sourceW;
      sourceCanvas.height = sourceH;
      if (blurA) {
        gl.deleteTexture(blurA.texture);
        gl.deleteFramebuffer(blurA.framebuffer);
      }
      if (blurB) {
        gl.deleteTexture(blurB.texture);
        gl.deleteFramebuffer(blurB.framebuffer);
      }
      blurA = makeTarget(gl, sourceW, sourceH);
      blurB = makeTarget(gl, sourceW, sourceH);
    };

    const capture = () => {
      const rect = panel.getBoundingClientRect();
      sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      sourceCtx.fillStyle = dark ? "#14110f" : "#e7f0ec";
      sourceCtx.fillRect(0, 0, cssW + PAD * 2, cssH + PAD * 2);

      const originX = PAD - rect.left;
      const originY = PAD - rect.top;
      const field = document.querySelector<HTMLCanvasElement>(
        "[data-liquid-field], [data-glass-tubes], [data-glass-hand]",
      );
      if (field) {
        sourceCtx.drawImage(field, originX, originY, window.innerWidth, window.innerHeight);
      }

      const backdrop = document.querySelector("[data-hero-backdrop]");
      const media = backdrop?.querySelector("video, img");
      if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement) {
        drawCover(sourceCtx, media, cssW, cssH, window.innerWidth, window.innerHeight, originX, originY);
      }
    };

    const paint = () => {
      if (!blurA || !blurB) return;
      capture();

      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.bindTexture(gl.TEXTURE_2D, sourceTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sourceCanvas);

      bindQuad(blur.program);
      gl.uniform1i(gl.getUniformLocation(blur.program, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(blur.program, "uRes"), sourceW, sourceH);
      gl.activeTexture(gl.TEXTURE0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, blurA.framebuffer);
      gl.viewport(0, 0, sourceW, sourceH);
      gl.bindTexture(gl.TEXTURE_2D, sourceTex);
      gl.uniform2f(gl.getUniformLocation(blur.program, "uDir"), 2.0, 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      gl.bindFramebuffer(gl.FRAMEBUFFER, blurB.framebuffer);
      gl.bindTexture(gl.TEXTURE_2D, blurA.texture);
      gl.uniform2f(gl.getUniformLocation(blur.program, "uDir"), 0.0, 2.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      bindQuad(glass.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, pixelW, pixelH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, blurB.texture);
      gl.uniform1i(gl.getUniformLocation(glass.program, "uTex"), 0);
      gl.uniform2f(gl.getUniformLocation(glass.program, "uRes"), pixelW, pixelH);
      gl.uniform2f(gl.getUniformLocation(glass.program, "uSource"), sourceW, sourceH);
      gl.uniform1f(gl.getUniformLocation(glass.program, "uPad"), PAD * dpr);
      gl.uniform1f(gl.getUniformLocation(glass.program, "uRadius"), radius * dpr);
      gl.uniform1f(gl.getUniformLocation(glass.program, "uGrain"), grain ? 1 : 0);
      gl.uniform1f(gl.getUniformLocation(glass.program, "uDark"), dark ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      frame = requestAnimationFrame(paint);
    };

    resize();
    const observer = new ResizeObserver(() => {
      const rect = panel.getBoundingClientRect();
      if (Math.round(rect.width) !== cssW || Math.round(rect.height) !== cssH) resize();
    });
    observer.observe(panel);
    paint();

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      gl.deleteProgram(blur.program);
      gl.deleteProgram(glass.program);
      gl.deleteShader(blur.vert);
      gl.deleteShader(blur.frag);
      gl.deleteShader(glass.vert);
      gl.deleteShader(glass.frag);
      gl.deleteBuffer(buffer);
      gl.deleteTexture(sourceTex);
      if (blurA) {
        gl.deleteTexture(blurA.texture);
        gl.deleteFramebuffer(blurA.framebuffer);
      }
      if (blurB) {
        gl.deleteTexture(blurB.texture);
        gl.deleteFramebuffer(blurB.framebuffer);
      }
    };
  }, [radius, grain, dark]);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
