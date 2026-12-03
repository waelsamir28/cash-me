import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The desktop EXE hides a hidden copy of Electron's binary/Node runtime around
  // the app, so every page is rendered on demand instead of at build time.
  output: "standalone",

  // Keep the embedded PostgreSQL engine (WASM + its data files) out of the
  // bundler: it must be copied as-is into the standalone server.
  serverExternalPackages: ["@electric-sql/pglite"],

  // Make sure the WASM/database assets follow the standalone server when the
  // Electron installer is packaged (GitHub Actions copies .next/standalone).
  outputFileTracingIncludes: {
    "/api/**": ["./node_modules/@electric-sql/pglite/dist/**"],
  },

  env: {
    CASHYOU_DESKTOP_BUILD: process.env.CASHYOU_DESKTOP_BUILD ?? "",
  },
};

export default nextConfig;
