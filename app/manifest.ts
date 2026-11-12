import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Doménica Viandas",
    short_name: "Doménica",
    description: "Elegí tu vianda de la semana en menos de un minuto.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5EF",
    theme_color: "#2E5E45",
    lang: "es-AR",
    icons: [
      { src: "/icono-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icono-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
