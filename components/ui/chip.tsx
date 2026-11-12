import { clsx } from "clsx";
import type { ReactNode } from "react";

type Tono = "verde" | "gris" | "madera" | "aviso" | "peligro" | "contorno";

const tonos: Record<Tono, string> = {
  verde: "bg-sage-soft text-primary",
  gris: "bg-muted-soft text-muted",
  madera: "bg-wood-soft text-wood",
  aviso: "bg-warning-soft text-warning",
  peligro: "bg-danger-soft text-danger",
  contorno: "border border-border text-muted bg-card",
};

export function Chip({ tono = "gris", children, className }: { tono?: Tono; children: ReactNode; className?: string }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium leading-none whitespace-nowrap",
        tonos[tono],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ChipEstadoPedido({ estado }: { estado: "confirmado" | "cancelado" | "entregado" }) {
  if (estado === "confirmado") return <Chip tono="verde">Confirmado</Chip>;
  if (estado === "entregado") return <Chip tono="gris">Entregado</Chip>;
  return <Chip tono="peligro">Cancelado</Chip>;
}
