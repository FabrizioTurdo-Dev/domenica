import { clsx } from "clsx";
import type { HTMLAttributes, ReactNode } from "react";

export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={clsx("rounded-[12px] border border-border bg-card", className)} {...props} />;
}

export function Kpi({
  etiqueta,
  valor,
  detalle,
  acento,
}: {
  etiqueta: string;
  valor: ReactNode;
  detalle?: ReactNode;
  acento?: boolean;
}) {
  return (
    <Tarjeta className="p-5">
      <p className="text-sm font-medium text-muted">{etiqueta}</p>
      <p className={clsx("mt-1 font-titulo text-4xl font-bold leading-none", acento ? "text-primary" : "text-foreground")}>{valor}</p>
      {detalle && <p className="mt-2 text-sm text-muted">{detalle}</p>}
    </Tarjeta>
  );
}

export function Encabezado({
  titulo,
  descripcion,
  acciones,
}: {
  titulo: ReactNode;
  descripcion?: ReactNode;
  acciones?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
      <div className="min-w-0">
        <h1 className="font-titulo text-3xl font-bold leading-tight text-foreground md:text-4xl">{titulo}</h1>
        {descripcion && <p className="mt-1.5 text-[15px] text-muted">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap gap-2 md:shrink-0">{acciones}</div>}
    </div>
  );
}

export function Vacio({ titulo, detalle, accion }: { titulo: string; detalle?: string; accion?: ReactNode }) {
  return (
    <div className="rounded-[12px] border border-dashed border-border bg-card/60 px-6 py-10 text-center">
      <p className="font-medium text-foreground">{titulo}</p>
      {detalle && <p className="mt-1 text-sm text-muted">{detalle}</p>}
      {accion && <div className="mt-4 flex justify-center">{accion}</div>}
    </div>
  );
}
