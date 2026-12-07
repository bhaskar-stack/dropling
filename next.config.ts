import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  /* the playground, served off disk in development (app/dev-files) */
  async rewrites() {
    if (process.env.NODE_ENV === "production") return [];
    return [
      { source: "/playground", destination: "/dev-files/playground" },
      ...["playground", "core", "engines", "components", "theme"].map((dir) => ({
        source: `/${dir}/:path*`,
        destination: `/dev-files/${dir}/:path*`,
      })),
    ];
  },
  partialPrefetching: true,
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
