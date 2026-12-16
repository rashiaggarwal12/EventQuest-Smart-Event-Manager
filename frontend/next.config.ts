import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server build, used by the Docker image (Vercel ignores it)
  output: "standalone",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
};

export default nextConfig;
