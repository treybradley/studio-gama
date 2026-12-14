export type LiquidSettings = {
  pixelRatio: number;
  octaves: number;
  timeSpeed: number;
  falloff: number;
  push: number;
  velocityPush: number;
  wake: number;
  wakeSoft: number;
  follow: number;
  edgeNoise: number;
  sampleEvery: number;
  flip: number;
  grain: number;
  grainSize: number;
  grainSpeed: number;
};

export const LIQUID_DEFAULTS: LiquidSettings = {
  pixelRatio: 1,
  octaves: 2,
  timeSpeed: 0.02,
  falloff: 1.8,
  push: 0.2,
  velocityPush: 0.45,
  wake: 0.2,
  wakeSoft: 2.1,
  follow: 0.145,
  edgeNoise: 0.8,
  sampleEvery: 12,
  flip: 1,
  grain: 0.16,
  grainSize: 1.35,
  grainSpeed: 8,
};

let settings: LiquidSettings = { ...LIQUID_DEFAULTS };
let fps = 0;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((listener) => listener());
}

export function getLiquidSettings() {
  return settings;
}

export function getLiquidFps() {
  return fps;
}

export function setLiquidSetting<K extends keyof LiquidSettings>(key: K, value: LiquidSettings[K]) {
  settings = { ...settings, [key]: value };
  emit();
}

export function setLiquidFps(next: number) {
  if (next === fps) return;
  fps = next;
  emit();
}

export function resetLiquidSettings() {
  settings = { ...LIQUID_DEFAULTS };
  emit();
}

export function subscribeLiquidSettings(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}
