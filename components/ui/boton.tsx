import Link from "next/link";
import { clsx } from "clsx";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type Variante = "primario" | "secundario" | "fantasma" | "peligro" | "suave";
type Tamano = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium whitespace-nowrap transition-colors select-none " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "disabled:opacity-50 disabled:pointer-events-none active:scale-[0.99]";

const variantes: Record<Variante, string> = {
  primario: "bg-primary text-primary-foreground hover:bg-primary-hover shadow-sm",
  secundario: "bg-card text-foreground border border-border hover:bg-muted-soft",
  fantasma: "text-foreground hover:bg-muted-soft",
  peligro: "bg-card text-danger border border-border hover:bg-danger-soft",
  suave: "bg-sage-soft text-primary hover:bg-sage/50",
};

const tamanos: Record<Tamano, string> = {
  sm: "h-9 px-3 text-sm",
  md: "h-11 px-4 text-[15px]",
  lg: "h-13 px-6 text-base",
};

export function clasesBoton(variante: Variante = "primario", tamano: Tamano = "md", extra?: string) {
  return clsx(base, variantes[variante], tamanos[tamano], extra);
}

interface PropsBoton extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante;
  tamano?: Tamano;
}

export function Boton({ variante = "primario", tamano = "md", className, type = "button", ...props }: PropsBoton) {
  return <button type={type} className={clasesBoton(variante, tamano, className)} {...props} />;
}

interface PropsLink {
  href: string;
  variante?: Variante;
  tamano?: Tamano;
  className?: string;
  children: ReactNode;
}

export function BotonLink({ href, variante = "primario", tamano = "md", className, children }: PropsLink) {
  return (
    <Link href={href as never} className={clasesBoton(variante, tamano, className)}>
      {children}
    </Link>
  );
}
