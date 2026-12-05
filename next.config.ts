import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Phones on the same network can open the dev server: DEV_ORIGINS="172.16.x.x" in .env (comma-separated).
  allowedDevOrigins: process.env.DEV_ORIGINS?.split(",").map((o) => o.trim()).filter(Boolean) ?? [],
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Verification documents may be up to 5 MB; the default Server Action body limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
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
