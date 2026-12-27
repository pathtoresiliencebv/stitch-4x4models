import type { NextConfig } from "next";
import path from "node:path";

const nextConfig: NextConfig = {
  async redirects() {
    return [{ source: "/sitemap-0.xml", destination: "/sitemap.xml", permanent: true }];
  },
  async headers() {
    return [
      "/admin/:path*", "/api/:path*", "/login", "/register", "/checkout",
      "/shop/:step(cart|checkout|order-confirmed)",
      "/:lang(en|nl)/shop/:step(cart|checkout|order-confirmed)",
    ].map((source) => ({
      source,
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }],
    }));
  },
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
      {
        protocol: "https",
        hostname: "media.base44.com",
      },
      {
        protocol: "https",
        hostname: "*.cloudfront.net",
      },
      {
        protocol: "https",
        hostname: "stimulating-growth-suite-ai.base44.app",
      },
      {
        protocol: "https",
        hostname: "base44.com",
      },
      {
        protocol: "https",
        hostname: "**.base44.app",
      },
    ],
  },
};

export default nextConfig;
