import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// La clave "publishable" es pública por diseño: lo que cada uno puede ver o tocar lo deciden
// los permisos (RLS) de la base. La clave secreta vive solo en la función `usuarios`, en el servidor.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://yrhzkqsrnvdrfrkfqsdy.supabase.co";
const CLAVE = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "sb_publishable_GLfVhnXoqYD7TPwgm0UXxg_gfkaiJpT";

/** Dominio interno de los usuarios que entran con legajo o alias. Tiene que coincidir con la función `usuarios`. */
const DOMINIO = "viandas.invalid";

let cliente: SupabaseClient | undefined;

export function supabase() {
  cliente ??= createClient(URL, CLAVE);
  return cliente;
}

export function emailDe(usuario: string) {
  const u = usuario.trim().toLowerCase();
  return u.includes("@") ? u : `${u}@${DOMINIO}`;
}
