import type { NextConfig } from "next";

const hiddenExperiments = [
  "/exp1",
  "/exp2",
  "/exp3",
  "/exp4",
  "/exp5",
  "/exp6",
  "/exp7",
  "/exp8",
  "/exp9",
  "/exp10",
  "/exp10-1",
  "/exp10-2",
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return hiddenExperiments.map((source) => ({
      source,
      destination: "/",
      permanent: false,
    }));
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
