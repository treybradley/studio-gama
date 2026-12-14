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

type GlassPanel = {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  radius: number;
  grain: boolean;
  dark: boolean;
  cssW: number;
  cssH: number;
};

type Program = {
  program: WebGLProgram;
  vert: WebGLShader;
  frag: WebGLShader;
};

type Target = {
  texture: WebGLTexture;
  framebuffer: WebGLFramebuffer;
  width: number;
  height: number;
};

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader);
    if (log) console.warn(log);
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
    const log = gl.getProgramInfoLog(program);
    if (log) console.warn(log);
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
  if (!texture) return null;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const framebuffer = gl.createFramebuffer();
  if (!framebuffer) return null;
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

const panels = new Set<GlassPanel>();
let frame = 0;
let renderer: SharedGlassRenderer | null = null;

class SharedGlassRenderer {
  readonly canvas: HTMLCanvasElement;
  readonly gl: WebGLRenderingContext;
  readonly blur: Program;
  readonly glass: Program;
  readonly buffer: WebGLBuffer;
  readonly sourceCanvas: HTMLCanvasElement;
  readonly sourceCtx: CanvasRenderingContext2D;
  readonly sourceTex: WebGLTexture;
  blurA: Target | null = null;
  blurB: Target | null = null;
  readonly dpr = Math.min(window.devicePixelRatio || 1, 2);
  sourceW = 0;
  sourceH = 0;

  constructor(
    canvas: HTMLCanvasElement,
    gl: WebGLRenderingContext,
    blur: Program,
    glass: Program,
    buffer: WebGLBuffer,
    sourceCanvas: HTMLCanvasElement,
    sourceCtx: CanvasRenderingContext2D,
    sourceTex: WebGLTexture,
  ) {
    this.canvas = canvas;
    this.gl = gl;
    this.blur = blur;
    this.glass = glass;
    this.buffer = buffer;
    this.sourceCanvas = sourceCanvas;
    this.sourceCtx = sourceCtx;
    this.sourceTex = sourceTex;
  }

  bindQuad(program: WebGLProgram) {
    const { gl, buffer } = this;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const loc = gl.getAttribLocation(program, "aPos");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  }

  resizeSource(sourceW: number, sourceH: number) {
    if (this.sourceW === sourceW && this.sourceH === sourceH && this.blurA && this.blurB) return;
    const { gl } = this;
    this.sourceW = sourceW;
    this.sourceH = sourceH;
    this.sourceCanvas.width = sourceW;
    this.sourceCanvas.height = sourceH;
    if (this.blurA) {
      gl.deleteTexture(this.blurA.texture);
      gl.deleteFramebuffer(this.blurA.framebuffer);
    }
    if (this.blurB) {
      gl.deleteTexture(this.blurB.texture);
      gl.deleteFramebuffer(this.blurB.framebuffer);
    }
    this.blurA = makeTarget(gl, sourceW, sourceH);
    this.blurB = makeTarget(gl, sourceW, sourceH);
  }

  capture(panel: GlassPanel) {
    const { sourceCtx, dpr } = this;
    const rect = panel.canvas.parentElement?.getBoundingClientRect();
    if (!rect) return;
    sourceCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sourceCtx.fillStyle = panel.dark ? "#14110f" : "#e7f0ec";
    sourceCtx.fillRect(0, 0, panel.cssW + PAD * 2, panel.cssH + PAD * 2);

    const originX = PAD - rect.left;
    const originY = PAD - rect.top;
    const field = document.querySelector<HTMLCanvasElement>(
      "[data-liquid-field], [data-glass-tubes], [data-glass-hand]",
    );
    if (field) {
      const fieldRect = field.getBoundingClientRect();
      sourceCtx.drawImage(
        field,
        originX + fieldRect.left,
        originY + fieldRect.top,
        fieldRect.width,
        fieldRect.height,
      );
    }

    const backdrop = document.querySelector("[data-hero-backdrop]");
    const media = backdrop?.querySelector("video, img");
    if (media instanceof HTMLVideoElement || media instanceof HTMLImageElement) {
      drawCover(sourceCtx, media, panel.cssW, panel.cssH, window.innerWidth, window.innerHeight, originX, originY);
    }
  }

  paint(panel: GlassPanel) {
    const panelEl = panel.canvas.parentElement;
    if (!panelEl) return;
    const rect = panelEl.getBoundingClientRect();
    const cssW = Math.max(1, Math.round(rect.width));
    const cssH = Math.max(1, Math.round(rect.height));
    panel.cssW = cssW;
    panel.cssH = cssH;

    const pixelW = Math.round(cssW * this.dpr);
    const pixelH = Math.round(cssH * this.dpr);
    const sourceW = Math.round((cssW + PAD * 2) * this.dpr);
    const sourceH = Math.round((cssH + PAD * 2) * this.dpr);
    if (panel.canvas.width !== pixelW || panel.canvas.height !== pixelH) {
      panel.canvas.width = pixelW;
      panel.canvas.height = pixelH;
      panel.canvas.style.width = `${cssW}px`;
      panel.canvas.style.height = `${cssH}px`;
    }

    this.resizeSource(sourceW, sourceH);
    if (!this.blurA || !this.blurB || this.gl.isContextLost()) return;

    this.capture(panel);

    const { gl, blur, glass } = this;
    if (this.canvas.width !== pixelW || this.canvas.height !== pixelH) {
      this.canvas.width = pixelW;
      this.canvas.height = pixelH;
    }

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
    gl.bindTexture(gl.TEXTURE_2D, this.sourceTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.sourceCanvas);

    this.bindQuad(blur.program);
    gl.uniform1i(gl.getUniformLocation(blur.program, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(blur.program, "uRes"), sourceW, sourceH);
    gl.activeTexture(gl.TEXTURE0);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurA.framebuffer);
    gl.viewport(0, 0, sourceW, sourceH);
    gl.bindTexture(gl.TEXTURE_2D, this.sourceTex);
    gl.uniform2f(gl.getUniformLocation(blur.program, "uDir"), 2.0, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.blurB.framebuffer);
    gl.bindTexture(gl.TEXTURE_2D, this.blurA.texture);
    gl.uniform2f(gl.getUniformLocation(blur.program, "uDir"), 0.0, 2.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    this.bindQuad(glass.program);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, pixelW, pixelH);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.blurB.texture);
    gl.uniform1i(gl.getUniformLocation(glass.program, "uTex"), 0);
    gl.uniform2f(gl.getUniformLocation(glass.program, "uRes"), pixelW, pixelH);
    gl.uniform2f(gl.getUniformLocation(glass.program, "uSource"), sourceW, sourceH);
    gl.uniform1f(gl.getUniformLocation(glass.program, "uPad"), PAD * this.dpr);
    gl.uniform1f(gl.getUniformLocation(glass.program, "uRadius"), panel.radius * this.dpr);
    gl.uniform1f(gl.getUniformLocation(glass.program, "uGrain"), panel.grain ? 1 : 0);
    gl.uniform1f(gl.getUniformLocation(glass.program, "uDark"), panel.dark ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    panel.ctx.setTransform(1, 0, 0, 1, 0, 0);
    panel.ctx.clearRect(0, 0, pixelW, pixelH);
    panel.ctx.drawImage(this.canvas, 0, 0);
  }
}

function createRenderer() {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: true,
    preserveDrawingBuffer: true,
  });
  if (!gl) return null;

  const blur = makeProgram(gl, BLUR);
  const glass = makeProgram(gl, GLASS);
  const buffer = gl.createBuffer();
  const sourceCanvas = document.createElement("canvas");
  const sourceCtx = sourceCanvas.getContext("2d");
  const sourceTex = makeTexture(gl);
  if (!blur || !glass || !buffer || !sourceCtx || !sourceTex) return null;

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  return new SharedGlassRenderer(canvas, gl, blur, glass, buffer, sourceCanvas, sourceCtx, sourceTex);
}

function ensureRenderer() {
  if (renderer && !renderer.gl.isContextLost()) return renderer;
  renderer = createRenderer();
  return renderer;
}

function panelVisible(panel: GlassPanel) {
  const rect = panel.canvas.parentElement?.getBoundingClientRect();
  if (!rect) return false;
  return rect.right > -80 && rect.left < window.innerWidth + 80 && rect.bottom > -80 && rect.top < window.innerHeight + 80;
}

function tick() {
  const current = ensureRenderer();
  if (current && !document.hidden) {
    for (const panel of panels) {
      if (panel.cssW === 0 || panelVisible(panel)) current.paint(panel);
    }
  }
  frame = panels.size ? requestAnimationFrame(tick) : 0;
}

function startLoop() {
  if (!frame && panels.size) frame = requestAnimationFrame(tick);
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
    const panelEl = canvas?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !panelEl || !ctx) return;

    const panel: GlassPanel = {
      canvas,
      ctx,
      radius,
      grain,
      dark,
      cssW: 0,
      cssH: 0,
    };
    panels.add(panel);
    startLoop();

    return () => {
      panels.delete(panel);
      if (!panels.size && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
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
