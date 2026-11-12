import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // El mockup es 100% cliente (estado en localStorage), así que no usamos Cache Components.
  // Cuando conectemos Supabase y haya datos del servidor, se evalúa volver a activarlo.
  cacheComponents: false,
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
