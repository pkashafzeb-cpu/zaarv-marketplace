import type { NextConfig } from "next";

const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "https://zaarv-marketplace.onrender.com";

const nextConfig: NextConfig = {
  // Bake public env vars at build time so they are available in production
  // even when no .env file is present (Vercel reads from project settings)
  env: {
    NEXT_PUBLIC_API_URL:
      process.env.NEXT_PUBLIC_API_URL ||
      "https://zaarv-marketplace.onrender.com/api/v1",
    NEXT_PUBLIC_BACKEND_URL: BACKEND_URL,
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "zaarv-marketplace.onrender.com",
        pathname: "/uploads/**",
      },
      {
        protocol: "http",
        hostname: "localhost",
        port: "5000",
        pathname: "/uploads/**",
      },
    ],
  },
};

export default nextConfig;
