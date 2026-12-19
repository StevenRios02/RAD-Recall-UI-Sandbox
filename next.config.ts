import type { NextConfig } from "next";

const dashboardResponsePaths = [
  "/dashboard",
  "/dashboard.rsc",
  "/dashboard.segments/_tree.segment.rsc",
  "/dashboard.segments/_full.segment.rsc",
  "/dashboard.segments/dashboard/__PAGE__.segment.rsc",
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        condition: { path: /(?:^|\/)src\/app\/globals\.css$/ },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      // Cover both the incoming path and the emitted RSC and prefetch paths.
      ...dashboardResponsePaths.map((source) => ({
        source,
        headers: [
          { key: "Cache-Control", value: "private, no-store" },
          { key: "CDN-Cache-Control", value: "no-store" },
          { key: "Vercel-CDN-Cache-Control", value: "no-store" },
        ],
      })),
      {
        source: "/auth/recovery",
        headers: [
          { key: "Cache-Control", value: "private, no-cache, no-store, must-revalidate, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
