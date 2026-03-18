import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "img.youtube.com", pathname: "/**" }],
  },
  async redirects() {
    return [{ source: "/apoiadores", destination: "/apoie", permanent: true }];
  },
};

export default nextConfig;
