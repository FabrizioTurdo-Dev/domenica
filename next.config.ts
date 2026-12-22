import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Export estático: genera la carpeta out/ que sirve GitHub Pages (y también funciona en Vercel).
  output: "export",
  trailingSlash: true,
  // En GitHub Pages la app vive en /domenica; el workflow define esta variable. En local queda vacía.
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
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
