"use client";

import { useState, useSyncExternalStore } from "react";
import {
  getLiquidFps,
  getLiquidSettings,
  resetLiquidSettings,
  setLiquidSetting,
  subscribeLiquidSettings,
  type LiquidSettings,
} from "@/lib/liquidSettings";

const FIELDS: {
  key: keyof LiquidSettings;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "pixelRatio", label: "Pixel ratio", min: 0.5, max: 2, step: 0.05 },
  { key: "octaves", label: "Noise octaves", min: 1, max: 5, step: 1 },
  { key: "timeSpeed", label: "Drift speed", min: 0, max: 0.2, step: 0.005 },
  { key: "falloff", label: "Cursor falloff", min: 1, max: 12, step: 0.1 },
  { key: "push", label: "Cursor push", min: 0, max: 0.2, step: 0.005 },
  { key: "velocityPush", label: "Velocity push", min: 0, max: 4, step: 0.05 },
  { key: "wake", label: "Wake", min: 0, max: 1.5, step: 0.05 },
  { key: "wakeSoft", label: "Wake softness", min: 0.6, max: 6, step: 0.1 },
  { key: "follow", label: "Follow lag", min: 0.01, max: 0.2, step: 0.005 },
  { key: "edgeNoise", label: "Edge noise", min: 0, max: 0.8, step: 0.02 },
  { key: "sampleEvery", label: "Sample every", min: 1, max: 16, step: 1 },
  { key: "flip", label: "Flip canvas", min: 0, max: 1, step: 1 },
  { key: "grain", label: "Grain", min: 0, max: 0.6, step: 0.01 },
  { key: "grainSpeed", label: "Grain speed", min: 1, max: 24, step: 1 },
  { key: "grainSize", label: "Grain size", min: 0.6, max: 3, step: 0.05 },
];

export function LiquidControls() {
  const settings = useSyncExternalStore(subscribeLiquidSettings, getLiquidSettings, getLiquidSettings);
  const fps = useSyncExternalStore(subscribeLiquidSettings, getLiquidFps, () => 0);
  const [open, setOpen] = useState(true);

  return (
    <div className="fixed bottom-4 left-4 z-50 w-[min(280px,calc(100vw-2rem))] rounded-2xl border border-white/70 bg-white/80 p-3 text-[12px] text-ink shadow-[0_12px_31px_rgba(0,0,0,0.16)] backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="font-medium">Background controls</p>
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[#3d3d3d]">{fps} fps</span>
          <button type="button" className="underline" onClick={() => setOpen((value) => !value)}>
            {open ? "Hide" : "Show"}
          </button>
        </div>
      </div>
      {open ? (
        <div className="flex max-h-[min(52vh,420px)] flex-col gap-2 overflow-y-auto pr-1">
          {FIELDS.map((field) => (
            <label key={field.key} className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1">
              <span>{field.label}</span>
              <span className="tabular-nums text-[#3d3d3d]">{settings[field.key]}</span>
              <input
                className="col-span-2"
                type="range"
                min={field.min}
                max={field.max}
                step={field.step}
                value={settings[field.key]}
                onChange={(event) => setLiquidSetting(field.key, Number(event.target.value))}
              />
            </label>
          ))}
          <button
            type="button"
            className="mt-1 self-start underline"
            onClick={() => resetLiquidSettings()}
          >
            Reset defaults
          </button>
        </div>
      ) : null}
    </div>
  );
}
