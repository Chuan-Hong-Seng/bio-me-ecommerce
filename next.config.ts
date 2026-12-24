import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  async redirects() {
    return [
      {
        source: "/",
        has: [{ type: "host", value: "bio-me-ecommerce.vercel.app" }],
        destination: "https://www.biomewellness.co/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "bio-me-ecommerce.vercel.app" }],
        destination: "https://www.biomewellness.co/:path*",
        permanent: true,
      },
      {
        source: "/",
        has: [{ type: "host", value: "biomewellness.co" }],
        destination: "https://www.biomewellness.co/",
        permanent: true,
      },
      {
        source: "/:path*",
        has: [{ type: "host", value: "biomewellness.co" }],
        destination: "https://www.biomewellness.co/:path*",
        permanent: true,
      },
    ];
  },
  outputFileTracingIncludes: { "/api/auth/*": ["./emails/verify-email.html"] },
  partialPrefetching: true,
  images: {
    remotePatterns: [
      // Profile photos from Google sign-in.
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      // Product images uploaded from Admin to S3.
      { protocol: "https", hostname: "biome-assets-2026.s3.ap-southeast-1.amazonaws.com", pathname: "/products/**" },
    ],
  },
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
