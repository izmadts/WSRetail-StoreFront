import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces a self-contained server.js + minimal node_modules subset -
  // what a cPanel "Setup Node.js App" host runs directly, since it can't
  // run `next start` against the full project the way Vercel does.
  output: 'standalone',
};

export default nextConfig;
