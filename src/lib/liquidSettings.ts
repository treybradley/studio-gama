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
};

export function getLiquidSettings() {
  return LIQUID_DEFAULTS;
}
