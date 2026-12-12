"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import type { WorkItem } from "@/lib/content";

const DESKTOP_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

const TUBES: { points: [number, number, number][]; radius: number }[] = [
  {
    radius: 0.28,
    points: [
      [-2.6, 1.7, 0.4],
      [-1.1, 2.1, -0.3],
      [0.8, 1.2, 0.7],
      [1.5, -0.2, -0.2],
      [0.2, -1.5, 0.5],
      [-1.6, -0.8, -0.4],
      [-2.4, 0.6, 0.2],
    ],
  },
  {
    radius: 0.34,
    points: [
      [2.4, 1.9, -0.6],
      [1.1, 0.7, 0.8],
      [2.2, -0.6, 0.1],
      [0.6, -1.8, -0.5],
      [-0.8, -1.1, 0.6],
      [0.4, 0.2, -0.2],
    ],
  },
  {
    radius: 0.22,
    points: [
      [-0.4, 2.3, -0.8],
      [1.4, 1.6, 0.3],
      [2.6, 0.2, -0.4],
      [1.8, -1.4, 0.7],
      [0.1, -2.1, -0.1],
    ],
  },
  {
    radius: 0.3,
    points: [
      [-2.8, -1.6, 0.3],
      [-1.4, -2.2, -0.5],
      [0.3, -1.4, 0.8],
      [-0.2, 0.1, -0.6],
      [-1.7, 0.9, 0.4],
      [-2.7, -0.2, -0.2],
    ],
  },
  {
    radius: 0.2,
    points: [
      [0.7, 2.2, 0.9],
      [-0.6, 1.1, -0.7],
      [0.9, 0.1, 0.4],
      [2.1, 1.1, -0.3],
      [1.2, 2.0, 0.2],
    ],
  },
];

function makeColorEnvironment() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  context.fillStyle = "#c8c9cb";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const blobs: [number, number, number, string][] = [
    [180, 140, 220, "rgba(90, 210, 230, 0.85)"],
    [420, 90, 180, "rgba(170, 120, 240, 0.7)"],
    [680, 180, 240, "rgba(250, 190, 90, 0.72)"],
    [860, 320, 200, "rgba(240, 110, 170, 0.68)"],
    [300, 360, 210, "rgba(70, 190, 170, 0.7)"],
    [540, 400, 160, "rgba(255, 255, 255, 0.8)"],
  ];

  for (const [x, y, radius, color] of blobs) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(200, 201, 203, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  return canvas;
}

const DEFAULT_TUNE = {
  fov: 38,
  cameraZ: 6.2,
  radius: 1,
  transmission: 1,
  thickness: 1.4,
  roughness: 0.04,
  ior: 1.48,
  iridescence: 1,
  clearcoat: 1,
  env: 1.35,
  exposure: 1.05,
  key: 1.4,
  rim: 0.7,
  reveal: 0.16,
  fade: 0.045,
};

type Tune = typeof DEFAULT_TUNE;

function coverRect(sourceWidth: number, sourceHeight: number, width: number, height: number) {
  const scale = Math.max(width / sourceWidth, height / sourceHeight);
  const drawWidth = sourceWidth * scale;
  const drawHeight = sourceHeight * scale;
  return {
    x: (width - drawWidth) / 2,
    y: (height - drawHeight) / 2,
    width: drawWidth,
    height: drawHeight,
  };
}

export function GlassTubes({ item }: { item: WorkItem | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef(item);
  const tuneRef = useRef<Tune>(DEFAULT_TUNE);
  const redrawRef = useRef<(() => void) | null>(null);
  const [tune, setTune] = useState<Tune>(DEFAULT_TUNE);
  const [copied, setCopied] = useState(false);
  itemRef.current = item;
  tuneRef.current = tune;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 40);
    camera.position.set(0, 0, 6.2);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envCanvas = makeColorEnvironment();
    const envTexture = new THREE.CanvasTexture(envCanvas);
    envTexture.mapping = THREE.EquirectangularReflectionMapping;
    envTexture.colorSpace = THREE.SRGBColorSpace;
    const envTarget = pmrem.fromEquirectangular(envTexture);
    scene.environment = envTarget.texture;

    const backdrop = document.createElement("canvas");
    const backdropContext = backdrop.getContext("2d");
    const mask = document.createElement("canvas");
    const maskContext = mask.getContext("2d");
    const mediaCanvas = document.createElement("canvas");
    const mediaContext = mediaCanvas.getContext("2d");
    if (!backdropContext || !maskContext || !mediaContext) return;

    const backdropTexture = new THREE.CanvasTexture(backdrop);
    backdropTexture.colorSpace = THREE.SRGBColorSpace;
    scene.background = backdropTexture;

    const material = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#f4f6f7"),
      metalness: 0,
      roughness: 0.04,
      transmission: 1,
      thickness: 1.4,
      ior: 1.48,
      transparent: true,
      iridescence: 1,
      iridescenceIOR: 1.35,
      iridescenceThicknessRange: [120, 420],
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.35,
      attenuationColor: new THREE.Color("#d7e4ea"),
      attenuationDistance: 2.4,
    });

    const meshes: THREE.Mesh[] = [];
    const curves = TUBES.map(
      (tube) =>
        new THREE.CatmullRomCurve3(tube.points.map((point) => new THREE.Vector3(...point))),
    );
    let builtRadius = -1;
    const rebuildTubes = (radiusScale: number) => {
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
      }
      meshes.length = 0;
      curves.forEach((curve, index) => {
        const geometry = new THREE.TubeGeometry(curve, 140, TUBES[index].radius * radiusScale, 28, false);
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
        meshes.push(mesh);
      });
      builtRadius = radiusScale;
    };
    rebuildTubes(DEFAULT_TUNE.radius);

    scene.add(new THREE.AmbientLight("#ffffff", 0.35));
    const key = new THREE.DirectionalLight("#ffffff", 1.4);
    key.position.set(-3, 4, 5);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#9ad7ff", 0.7);
    rim.position.set(4, -1, 2);
    scene.add(rim);

    const image = new Image();
    const video = document.createElement("video");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";

    const desktop = window.matchMedia(DESKTOP_QUERY);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let width = 0;
    let height = 0;
    let lastPoint: { x: number; y: number } | null = null;
    let loadedId: string | null = null;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      renderer.setSize(width, height, false);
      camera.aspect = width / Math.max(height, 1);
      camera.updateProjectionMatrix();
      const ratio = renderer.getPixelRatio();
      backdrop.width = Math.round(width * ratio);
      backdrop.height = Math.round(height * ratio);
      mask.width = backdrop.width;
      mask.height = backdrop.height;
      mediaCanvas.width = backdrop.width;
      mediaCanvas.height = backdrop.height;
    };

    const loadItem = (next: WorkItem | null) => {
      if (!next || loadedId === next.id) return;
      loadedId = next.id;
      video.pause();
      video.removeAttribute("src");
      video.load();
      if (next.kind === "video") {
        video.src = next.src;
        void video.play().catch(() => undefined);
      } else {
        image.src = next.src;
      }
    };

    const stamp = (x: number, y: number) => {
      const ratio = backdrop.width / Math.max(width, 1);
      const radius = Math.max(80, Math.min(width, height) * tuneRef.current.reveal) * ratio;
      const gradient = maskContext.createRadialGradient(x * ratio, y * ratio, 0, x * ratio, y * ratio, radius);
      gradient.addColorStop(0, "rgba(255,255,255,0.95)");
      gradient.addColorStop(0.55, "rgba(255,255,255,0.45)");
      gradient.addColorStop(1, "rgba(255,255,255,0)");
      maskContext.fillStyle = gradient;
      maskContext.beginPath();
      maskContext.arc(x * ratio, y * ratio, radius, 0, Math.PI * 2);
      maskContext.fill();
    };

    const paintBackdrop = (next: WorkItem | null) => {
      backdropContext.fillStyle = "#c5c6c8";
      backdropContext.fillRect(0, 0, backdrop.width, backdrop.height);

      let drew = false;
      if (next?.kind === "video" && video.readyState >= 2 && video.videoWidth) {
        const box = coverRect(video.videoWidth, video.videoHeight, mediaCanvas.width, mediaCanvas.height);
        mediaContext.drawImage(video, box.x, box.y, box.width, box.height);
        drew = true;
      } else if (next?.kind === "image" && image.complete && image.naturalWidth) {
        const box = coverRect(image.naturalWidth, image.naturalHeight, mediaCanvas.width, mediaCanvas.height);
        mediaContext.drawImage(image, box.x, box.y, box.width, box.height);
        drew = true;
      }

      if (drew) {
        backdropContext.drawImage(mediaCanvas, 0, 0);
        backdropContext.globalCompositeOperation = "destination-in";
        backdropContext.drawImage(mask, 0, 0);
        backdropContext.globalCompositeOperation = "destination-over";
        backdropContext.fillStyle = "#c5c6c8";
        backdropContext.fillRect(0, 0, backdrop.width, backdrop.height);
        backdropContext.globalCompositeOperation = "source-over";
      }

      backdropTexture.needsUpdate = true;
    };

    const applyTune = () => {
      const next = tuneRef.current;
      if (next.radius !== builtRadius) rebuildTubes(next.radius);
      camera.fov = next.fov;
      camera.position.z = next.cameraZ;
      camera.updateProjectionMatrix();
      material.transmission = next.transmission;
      material.thickness = next.thickness;
      material.roughness = next.roughness;
      material.ior = next.ior;
      material.iridescence = next.iridescence;
      material.clearcoat = next.clearcoat;
      material.envMapIntensity = next.env;
      renderer.toneMappingExposure = next.exposure;
      key.intensity = next.key;
      rim.intensity = next.rim;
    };

    const paint = () => {
      const next = itemRef.current;
      loadItem(next);
      applyTune();
      maskContext.fillStyle = `rgba(0,0,0,${tuneRef.current.fade})`;
      maskContext.fillRect(0, 0, mask.width, mask.height);
      paintBackdrop(next);
      renderer.render(scene, camera);
      if (!reduce.matches) frame = requestAnimationFrame(paint);
    };
    redrawRef.current = () => {
      applyTune();
      paintBackdrop(itemRef.current);
      renderer.render(scene, camera);
    };

    const onMove = (event: PointerEvent) => {
      if (!desktop.matches || reduce.matches || !itemRef.current) return;
      const hit = event.target;
      if (hit instanceof Element && hit.closest("[data-work-card]")) {
        lastPoint = null;
        return;
      }
      const point = { x: event.clientX, y: event.clientY };
      if (lastPoint) {
        const dx = point.x - lastPoint.x;
        const dy = point.y - lastPoint.y;
        const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 18));
        for (let step = 1; step <= steps; step += 1) {
          stamp(lastPoint.x + (dx * step) / steps, lastPoint.y + (dy * step) / steps);
        }
      } else {
        stamp(point.x, point.y);
      }
      lastPoint = point;
    };

    resize();
    paint();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      video.pause();
      for (const mesh of meshes) mesh.geometry.dispose();
      material.dispose();
      backdropTexture.dispose();
      envTexture.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
      redrawRef.current = null;
    };
  }, []);

  useEffect(() => {
    redrawRef.current?.();
  }, [tune]);

  const fields: { key: keyof Tune; label: string; min: number; max: number; step: number }[] = [
    { key: "fov", label: "FOV", min: 18, max: 70, step: 1 },
    { key: "cameraZ", label: "Camera distance", min: 3.2, max: 12, step: 0.1 },
    { key: "radius", label: "Tube radius", min: 0.35, max: 2.2, step: 0.05 },
    { key: "transmission", label: "Transmission", min: 0, max: 1, step: 0.01 },
    { key: "thickness", label: "Thickness", min: 0, max: 4, step: 0.05 },
    { key: "roughness", label: "Roughness", min: 0, max: 0.6, step: 0.01 },
    { key: "ior", label: "IOR", min: 1, max: 2.2, step: 0.01 },
    { key: "iridescence", label: "Iridescence", min: 0, max: 1, step: 0.01 },
    { key: "clearcoat", label: "Clearcoat", min: 0, max: 1, step: 0.01 },
    { key: "env", label: "Reflection", min: 0, max: 3, step: 0.05 },
    { key: "exposure", label: "Exposure", min: 0.4, max: 2.2, step: 0.05 },
    { key: "key", label: "Key light", min: 0, max: 3, step: 0.05 },
    { key: "rim", label: "Rim light", min: 0, max: 3, step: 0.05 },
    { key: "reveal", label: "Reveal size", min: 0.06, max: 0.36, step: 0.01 },
    { key: "fade", label: "Reveal fade", min: 0.01, max: 0.16, step: 0.005 },
  ];

  return (
    <>
      <canvas
        ref={canvasRef}
        data-glass-tubes=""
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      />
      <aside className="fixed bottom-4 left-4 z-40 max-h-[70vh] w-64 overflow-auto rounded-2xl border border-white/70 bg-bone/90 p-3 text-[12px] text-ink shadow-[0_12px_31px_rgba(0,0,0,0.16)] backdrop-blur-[18px]">
        <p className="mb-2 font-medium">Exp6 glass knobs</p>
        <div className="flex flex-col gap-2">
          {fields.map((field) => (
            <label key={field.key} className="flex flex-col gap-1">
              <span className="flex justify-between gap-2">
                <span>{field.label}</span>
                <span>{tune[field.key]}</span>
              </span>
              <input
                type="range"
                min={field.min}
                max={field.max}
                step={field.step}
                value={tune[field.key]}
                onChange={(event) =>
                  setTune((current) => ({
                    ...current,
                    [field.key]: Number(event.target.value),
                  }))
                }
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          className="mt-3 w-full rounded-full border border-white bg-[#f2efe8] px-3 py-2 font-medium"
          onClick={() => {
            void navigator.clipboard.writeText(JSON.stringify(tune, null, 2)).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1200);
            });
          }}
        >
          {copied ? "Copied" : "Copy values"}
        </button>
      </aside>
    </>
  );
}
