import type { NextConfig } from "next";
import fs from "node:fs";
import path from "node:path";

// Country pages moved from /global-defence/[iso3] to /countries/[slug]; keep the old URLs working.
const world = JSON.parse(fs.readFileSync(path.join(__dirname, "src/data/world.generated.json"), "utf8")) as {
  countries: { iso3: string; slug: string }[];
};

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Database drivers load native/WASM files at runtime; keep them out of the server bundle.
  serverExternalPackages: ['@electric-sql/pglite', 'pg'],
  async redirects() {
    return [
      // The sources page became the fuller /data-sources catalogue.
      { source: '/sources', destination: '/data-sources', permanent: true },
      ...world.countries.map((c) => ({
        source: `/global-defence/${c.iso3.toLowerCase()}`,
        destination: `/countries/${c.slug}`,
        permanent: true,
      })),
    ];
  },
  async headers() {
    // Plate filenames contain a content hash, so they can be cached forever.
    return [{ source: '/plates/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] }, { source: '/flags/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }] }];
  },
  turbopack: {
    root: __dirname,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
