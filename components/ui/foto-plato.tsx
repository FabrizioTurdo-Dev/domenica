import {
  Beef,
  Drumstick,
  Fish,
  Ham,
  Sandwich,
  Pizza,
  Salad,
  Soup,
  Egg,
  Leaf,
  CookingPot,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";
import { clsx } from "clsx";
import type { CategoriaPlato } from "@/lib/tipos";

// Muestra la foto del plato o, si no tiene, una ficha con un ícono por categoría.

const ICONOS: Record<CategoriaPlato, { Icono: LucideIcon; fondo: string }> = {
  carnes: { Icono: Beef, fondo: "bg-[#efe3d6] text-[#8a5a3a]" },
  pollo: { Icono: Drumstick, fondo: "bg-[#f4ead8] text-[#9a6a2a]" },
  pescado: { Icono: Fish, fondo: "bg-[#e1ebee] text-[#3f6b7a]" },
  cerdo: { Icono: Ham, fondo: "bg-[#f2e2e0] text-[#9a4f4a]" },
  milanesas: { Icono: UtensilsCrossed, fondo: "bg-[#f1e8d3] text-[#8c6a24]" },
  hamburguesas: { Icono: Sandwich, fondo: "bg-[#efe0d0] text-[#8a5a3a]" },
  sandwiches: { Icono: Sandwich, fondo: "bg-[#efe6d6] text-[#7c6440]" },
  pastas: { Icono: CookingPot, fondo: "bg-[#f3e9d4] text-[#9a6a2a]" },
  pizzas: { Icono: Pizza, fondo: "bg-[#f4e1d5] text-[#a24d2f]" },
  tartas: { Icono: Soup, fondo: "bg-[#eee7d9] text-[#7c6440]" },
  tortillas: { Icono: Egg, fondo: "bg-[#f5ecd3] text-[#9a7a24]" },
  ensaladas: { Icono: Salad, fondo: "bg-sage-soft text-primary" },
  vegetariano: { Icono: Leaf, fondo: "bg-sage-soft text-primary" },
};

export function FotoPlato({
  categoria,
  foto,
  tamano = "md",
  className,
}: {
  categoria: CategoriaPlato;
  foto?: string;
  tamano?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const { Icono, fondo } = ICONOS[categoria];
  const dims = { xs: "h-10 w-10 rounded-lg", sm: "h-14 w-14 rounded-[10px]", md: "h-20 w-20 rounded-[12px]", lg: "h-28 w-28 rounded-[14px]" }[tamano];
  const icono = { xs: "h-5 w-5", sm: "h-6 w-6", md: "h-8 w-8", lg: "h-10 w-10" }[tamano];
  if (foto) {
    // eslint-disable-next-line @next/next/no-img-element -- export estático: no hay servidor que optimice imágenes
    return <img src={foto} alt="" loading="lazy" className={clsx("shrink-0 object-cover", dims, className)} />;
  }
  return (
    <div className={clsx("flex shrink-0 items-center justify-center", dims, fondo, className)} aria-hidden>
      <Icono className={clsx(icono, "opacity-80")} strokeWidth={1.6} />
    </div>
  );
}
