import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Serve AVIF where the browser supports it (noticeably smaller than WebP
    // for the photo-heavy before/after and gallery sections).
    formats: ["image/avif", "image/webp"],
  },
  // Retired service pages. A permanent redirect keeps old links and search
  // results landing somewhere useful while Google drops the old URL.
  async redirects() {
    return [{ source: "/services/gutter-cleaning", destination: "/services", permanent: true }];
  },
};

export default nextConfig;
