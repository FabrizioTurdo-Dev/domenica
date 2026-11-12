import { clsx } from "clsx";

// Sello provisorio inspirado en el logo verde del local ("Domenica · Casa de comidas · Artesanales").
// Se reemplaza por el logo real cuando Doménica lo pase en buena calidad.

export function Sello({ tamano = 40, className, invertido = false }: { tamano?: number; className?: string; invertido?: boolean }) {
  const fondo = invertido ? "#FFFFFF" : "#2E5E45";
  const trazo = invertido ? "#2E5E45" : "#F7F5EF";
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 64 64"
      className={clsx("shrink-0", className)}
      aria-hidden
    >
      <circle cx="32" cy="32" r="30" fill={fondo} />
      <circle cx="32" cy="32" r="25" fill="none" stroke={trazo} strokeWidth="1.5" opacity="0.7" />
      <text
        x="32"
        y="39"
        textAnchor="middle"
        fontFamily="Bitter, Georgia, serif"
        fontWeight="700"
        fontSize="26"
        fill={trazo}
      >
        D
      </text>
      <path d="M20 46 q12 6 24 0" fill="none" stroke={trazo} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
    </svg>
  );
}

export function Marca({ claro = false, subtitulo }: { claro?: boolean; subtitulo?: string }) {
  return (
    <div className="flex items-center gap-3">
      <Sello tamano={40} invertido={claro} />
      <div className="leading-tight">
        <p className={clsx("font-titulo text-lg font-bold", claro ? "text-white" : "text-foreground")}>Doménica</p>
        <p className={clsx("text-xs", claro ? "text-white/75" : "text-muted")}>{subtitulo ?? "Casa de comidas · Viandas"}</p>
      </div>
    </div>
  );
}
