"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";

const TRAIL_SIZE = 256;

function hash(x: number, y: number) {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function noise(x: number, y: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const n00 = hash(x0, y0);
  const n10 = hash(x0 + 1, y0);
  const n01 = hash(x0, y0 + 1);
  const n11 = hash(x0 + 1, y0 + 1);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(n00, n10, sx),
    THREE.MathUtils.lerp(n01, n11, sx),
    sy,
  );
}

function makeHeightCanvas() {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  const image = context.createImageData(size, size);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const n =
        noise(x / 42, y / 42) * 0.55 +
        noise(x / 16, y / 16) * 0.3 +
        noise(x / 6, y / 6) * 0.15;
      const value = Math.round(40 + n * 70);
      const index = (y * size + x) * 4;
      image.data[index] = value;
      image.data[index + 1] = value;
      image.data[index + 2] = value;
      image.data[index + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);

  const stamp = (x: number, y: number, rx: number, ry: number, rotate: number, alpha: number) => {
    context.save();
    context.translate(x, y);
    context.rotate(rotate);
    const gradient = context.createRadialGradient(0, 0, 4, 0, 0, Math.max(rx, ry));
    gradient.addColorStop(0, `rgba(255,255,255,${alpha})`);
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  stamp(150, 170, 78, 32, -0.6, 1);
  stamp(188, 148, 60, 26, 0.4, 0.95);
  stamp(330, 250, 96, 34, 0.9, 1);
  stamp(372, 286, 54, 24, -0.3, 0.9);
  stamp(240, 360, 72, 72, 0, 0.85);
  stamp(96, 390, 46, 22, 1.1, 0.95);
  stamp(420, 120, 42, 20, -1.2, 1);

  return canvas;
}

export function PlasterWall() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xe4ebe7, 1);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 2;

    const heightCanvas = makeHeightCanvas();
    const heightTexture = new THREE.CanvasTexture(heightCanvas);
    heightTexture.wrapS = THREE.RepeatWrapping;
    heightTexture.wrapT = THREE.RepeatWrapping;

    const trailCanvas = document.createElement("canvas");
    trailCanvas.width = TRAIL_SIZE;
    trailCanvas.height = TRAIL_SIZE;
    const trailContext = trailCanvas.getContext("2d");
    if (!trailContext) return;
    trailContext.fillStyle = "#000";
    trailContext.fillRect(0, 0, TRAIL_SIZE, TRAIL_SIZE);

    const trailTexture = new THREE.CanvasTexture(trailCanvas);
    trailTexture.minFilter = THREE.LinearFilter;
    trailTexture.magFilter = THREE.LinearFilter;

    const material = new THREE.ShaderMaterial({
      uniforms: {
        uHeight: { value: heightTexture },
        uTrail: { value: trailTexture },
        uTexel: { value: new THREE.Vector2(1 / 512, 1 / 512) },
      },
      vertexShader: `
        uniform sampler2D uHeight;
        uniform sampler2D uTrail;
        varying vec2 vUv;
        varying float vTrail;
        varying float vHeight;

        void main() {
          vUv = uv;
          vTrail = texture2D(uTrail, uv).r;
          vHeight = texture2D(uHeight, uv * 1.6).r;
          float lift = smoothstep(0.0, 1.0, vTrail);
          lift *= lift;
          vec3 pos = position;
          pos.z += (vHeight - 0.28) * lift * 0.55;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        uniform sampler2D uHeight;
        uniform vec2 uTexel;
        varying vec2 vUv;
        varying float vTrail;
        varying float vHeight;

        void main() {
          float lift = smoothstep(0.0, 1.0, vTrail);
          lift *= lift;
          vec2 uv = vUv * 1.6;
          float left = texture2D(uHeight, uv - vec2(uTexel.x, 0.0)).r;
          float right = texture2D(uHeight, uv + vec2(uTexel.x, 0.0)).r;
          float down = texture2D(uHeight, uv - vec2(0.0, uTexel.y)).r;
          float up = texture2D(uHeight, uv + vec2(0.0, uTexel.y)).r;
          vec3 lightDir = normalize(vec3(-0.48, 0.62, 0.62));
          vec3 flatNormal = vec3(0.0, 0.0, 1.0);
          vec3 normal = normalize(vec3((left - right) * lift * 6.5, (down - up) * lift * 6.5, 1.0));
          float flatLight = dot(flatNormal, lightDir);
          float light = dot(normal, lightDir);
          float relief = (light - flatLight) * lift;
          vec3 plaster = mix(vec3(0.86, 0.89, 0.87), vec3(0.78, 0.83, 0.80), vHeight * lift);
          float shade = 0.92 + relief * 1.35 + vHeight * lift * 0.08;
          vec3 color = plaster * shade;
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });

    const geometry = new THREE.PlaneGeometry(2, 2, 180, 180);
    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let frame = 0;
    let last = { x: 0, y: 0, active: false };

    const resize = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      renderer.setSize(width, height, false);
      const aspect = width / Math.max(height, 1);
      camera.left = -aspect;
      camera.right = aspect;
      camera.top = 1;
      camera.bottom = -1;
      camera.updateProjectionMatrix();
      mesh.scale.set(aspect, 1, 1);
    };

    const stamp = (x: number, y: number) => {
      const radius = TRAIL_SIZE * 0.28;
      const gradient = trailContext.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, "rgba(255,255,255,0.95)");
      gradient.addColorStop(0.28, "rgba(255,255,255,0.62)");
      gradient.addColorStop(0.58, "rgba(255,255,255,0.24)");
      gradient.addColorStop(0.82, "rgba(255,255,255,0.06)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      trailContext.globalCompositeOperation = "source-over";
      trailContext.fillStyle = gradient;
      trailContext.beginPath();
      trailContext.arc(x, y, radius, 0, Math.PI * 2);
      trailContext.fill();
    };

    const paint = () => {
      trailContext.globalCompositeOperation = "source-over";
      trailContext.fillStyle = "rgba(0,0,0,0.07)";
      trailContext.fillRect(0, 0, TRAIL_SIZE, TRAIL_SIZE);
      trailTexture.needsUpdate = true;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (reduce.matches) return;
      const x = (event.clientX / window.innerWidth) * TRAIL_SIZE;
      const y = (event.clientY / window.innerHeight) * TRAIL_SIZE;
      if (last.active) {
        const dx = x - last.x;
        const dy = y - last.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4));
        for (let step = 1; step <= steps; step += 1) {
          stamp(last.x + (dx * step) / steps, last.y + (dy * step) / steps);
        }
      } else {
        stamp(x, y);
      }
      last = { x, y, active: true };
    };

    resize();
    frame = requestAnimationFrame(paint);
    const onLeave = () => {
      last.active = false;
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
      geometry.dispose();
      material.dispose();
      heightTexture.dispose();
      trailTexture.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
