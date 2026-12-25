import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  /* the overview used to be at /docs, and that's still what someone shortens a component's address to */
  async redirects() {
    return [{ source: "/docs", destination: "/overview", permanent: false }];
  },
  async rewrites() {
    /* a docs page as Markdown, for coding agents: its address with .md on the end */
    const markdown = { source: "/docs/:page([a-z-]+).md", destination: "/markdown/:page" };
    if (process.env.NODE_ENV === "production") return [markdown];
    /* and the playground, served off disk in development (app/dev-files) */
    return [
      markdown,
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
