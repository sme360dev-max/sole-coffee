import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Static export: `next build` writes plain HTML/CSS/JS to ./out. No server, no functions.
  output: "export",
  trailingSlash: true,
  // Images are pre-optimised to AVIF/WebP by scripts/build-images.mjs.
  images: { unoptimized: true },
  devIndicators: false,
};

export default nextConfig;
