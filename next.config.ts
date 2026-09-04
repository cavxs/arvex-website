import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    "192.168.0.136",
    "localhost:3000",
    "192.168.0.136:3000",
    "192.168.0.102:3000",
    "192.168.0.137",
    "192.168.0.102",
    "192.168.0.123",
  ],
};

export default nextConfig;
