import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  /** Evita "Can't resolve '@vercel/analytics/next'" no build (webpack / layout servidor). */
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      "@vercel/analytics/next": path.join(
        process.cwd(),
        "node_modules/@vercel/analytics/dist/react/index.js"
      ),
    };
    return config;
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com", pathname: "/**" }],
  },
  async redirects() {
    return [{ source: "/apoiadores", destination: "/apoie", permanent: true }];
  },
};

export default nextConfig;
