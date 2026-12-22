import type { MetadataRoute } from "next";
import { BASE_PATH } from "@/lib/base-path";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Doménica Viandas",
    short_name: "Doménica",
    description: "Elegí tu vianda de la semana en menos de un minuto.",
    start_url: `${BASE_PATH}/`,
    display: "standalone",
    background_color: "#F7F5EF",
    theme_color: "#2E5E45",
    lang: "es-AR",
    icons: [
      { src: `${BASE_PATH}/icono-192.png`, sizes: "192x192", type: "image/png" },
      { src: `${BASE_PATH}/icono-512.png`, sizes: "512x512", type: "image/png" },
      { src: `${BASE_PATH}/icono-512.png`, sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
