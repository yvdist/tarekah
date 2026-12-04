import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // In development Next.js prints every Server Action call with its
  // arguments. Here those are API keys being saved and the user's answers,
  // none of which belong in a terminal or a log file.
  logging: { serverFunctions: false },
  experimental: {
    serverActions: {
      // A recorded answer or PDF upload is sent to a Server Action: up to
      // 3 MB of PDF plus FormData overhead, over the default of 1 MB.
      bodySizeLimit: "4mb",
    },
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
