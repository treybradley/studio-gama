"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { WorkItem } from "@/lib/content";

const DESKTOP_QUERY = "(min-width: 768px) and (hover: hover) and (pointer: fine)";

function makeColorEnvironment() {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext("2d");
  if (!context) return canvas;

  context.fillStyle = "#8ea0b4";
  context.fillRect(0, 0, canvas.width, canvas.height);

  const blobs: [number, number, number, string][] = [
    [160, 120, 240, "rgba(80, 210, 235, 0.9)"],
    [390, 80, 190, "rgba(176, 112, 245, 0.78)"],
    [640, 160, 250, "rgba(255, 196, 84, 0.8)"],
    [860, 300, 210, "rgba(245, 108, 168, 0.75)"],
    [280, 360, 220, "rgba(64, 196, 176, 0.78)"],
    [520, 390, 170, "rgba(255, 255, 255, 0.88)"],
  ];

  for (const [x, y, radius, color] of blobs) {
    const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color);
    gradient.addColorStop(1, "rgba(142, 160, 180, 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }

  return canvas;
}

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

export function GlassHand({ item, pair = false }: { item: WorkItem | null; pair?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const itemRef = useRef(item);
  itemRef.current = item;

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
    renderer.toneMappingExposure = 1.08;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(pair ? 36 : 34, 1, 0.1, 40);
    camera.position.set(0, 0.05, pair ? 5.8 : 4.4);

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
      color: new THREE.Color("#f7fbff"),
      metalness: 0,
      roughness: 0.035,
      transmission: 1,
      thickness: 1.15,
      ior: 1.46,
      transparent: true,
      iridescence: 1,
      iridescenceIOR: 1.4,
      iridescenceThicknessRange: [140, 480],
      clearcoat: 1,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.55,
      attenuationColor: new THREE.Color("#d5e4f2"),
      attenuationDistance: 1.8,
    });

    const rig = new THREE.Group();
    const hand = new THREE.Group();
    rig.add(hand);
    scene.add(rig);
    const look = { x: 0, y: 0 };
    const lookTarget = { x: 0, y: 0 };

    scene.add(new THREE.AmbientLight("#ffffff", 0.28));
    const key = new THREE.DirectionalLight("#ffffff", 1.55);
    key.position.set(-2.4, 3.2, 4.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight("#9ad4ff", 0.85);
    rim.position.set(3.2, -0.6, 1.6);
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
    let disposed = false;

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
      const radius = Math.max(120, Math.min(width, height) * 0.16) * ratio;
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
      backdropContext.fillStyle = "#8b9aab";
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
        backdropContext.fillStyle = "#8b9aab";
        backdropContext.fillRect(0, 0, backdrop.width, backdrop.height);
        backdropContext.globalCompositeOperation = "source-over";
      }

      backdropTexture.needsUpdate = true;
    };

    const paint = () => {
      if (disposed) return;
      const next = itemRef.current;
      loadItem(next);
      maskContext.fillStyle = "rgba(0,0,0,0.045)";
      maskContext.fillRect(0, 0, mask.width, mask.height);
      paintBackdrop(next);
      if (!reduce.matches) {
        look.x += (lookTarget.x - look.x) * 0.06;
        look.y += (lookTarget.y - look.y) * 0.06;
        rig.rotation.x = look.x;
        rig.rotation.y = look.y;
      }
      renderer.render(scene, camera);
      if (!reduce.matches) frame = requestAnimationFrame(paint);
    };

    const onMove = (event: PointerEvent) => {
      if (!reduce.matches && width > 0 && height > 0) {
        lookTarget.y = (event.clientX / width - 0.5) * 0.2;
        lookTarget.x = (event.clientY / height - 0.5) * -0.12;
      }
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

    new GLTFLoader().load("/models/open-palm-hand.glb", (gltf) => {
      if (disposed) return;
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.material = material;
          child.castShadow = false;
        }
      });
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      gltf.scene.position.sub(center);

      if (!pair) {
        const scale = 3.35 / Math.max(size.y, 0.001);
        hand.scale.setScalar(scale);
        hand.position.set(0.15, -0.35, 0);
        hand.add(gltf.scene);
        return;
      }

      material.side = THREE.DoubleSide;
      const scale = 2.55 / Math.max(size.y, 0.001);

      const left = gltf.scene;
      left.rotation.set(0.18, 0.42, -0.92);
      const leftHold = new THREE.Group();
      leftHold.scale.setScalar(scale);
      leftHold.position.set(-1.45, -0.62, 0);
      leftHold.add(left);
      rig.add(leftHold);

      const right = gltf.scene.clone(true);
      right.traverse((child) => {
        if (child instanceof THREE.Mesh) child.material = material;
      });
      right.scale.x = -1;
      right.rotation.set(0.12, -0.38, 0.78);
      const rightHold = new THREE.Group();
      rightHold.scale.setScalar(scale);
      rightHold.position.set(1.42, 0.48, 0.08);
      rightHold.add(right);
      rig.add(rightHold);
    });

    resize();
    paint();
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", onMove, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      video.pause();
      material.dispose();
      backdropTexture.dispose();
      envTexture.dispose();
      envTarget.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, [pair]);

  return (
    <canvas
      ref={canvasRef}
      data-glass-hand=""
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    />
  );
}
