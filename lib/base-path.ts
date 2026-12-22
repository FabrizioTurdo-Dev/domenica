// Prefijo bajo el que se publica la app. En GitHub Pages es "/domenica"; en local queda vacío.
// next/link y el router lo agregan solos: esto es para las URLs que armamos a mano.
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Con trailingSlash, usePathname puede devolver "/admin/". Lo normalizamos para comparar rutas. */
export function sinBarraFinal(ruta: string) {
  return ruta.length > 1 ? ruta.replace(/\/+$/, "") : ruta;
}
