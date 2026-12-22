// La misma app tiene dos versiones:
//  - demo (NEXT_PUBLIC_DEMO=1): datos de ejemplo guardados en el navegador, con accesos de un clic.
//  - real: usuarios y datos en Supabase.
export const MODO_DEMO = process.env.NEXT_PUBLIC_DEMO === "1";
