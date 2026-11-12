import { clsx } from "clsx";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

const baseCampo =
  "w-full rounded-[10px] border border-border bg-card px-3.5 text-[15px] text-foreground placeholder:text-muted/70 " +
  "focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 disabled:bg-muted-soft disabled:text-muted";

export function Campo({
  etiqueta,
  ayuda,
  children,
  className,
}: {
  etiqueta?: ReactNode;
  ayuda?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={clsx("flex flex-col gap-1.5", className)}>
      {etiqueta && <span className="text-sm font-medium text-foreground">{etiqueta}</span>}
      {children}
      {ayuda && <span className="text-xs text-muted">{ayuda}</span>}
    </label>
  );
}

export function Entrada({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx(baseCampo, "h-11", className)} {...props} />;
}

export function AreaTexto({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx(baseCampo, "min-h-24 py-2.5 resize-y", className)} {...props} />;
}

export function Selector({ className, children, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={clsx(baseCampo, "h-11 appearance-none bg-no-repeat pr-9", className)} style={{ backgroundImage: flecha, backgroundPosition: "right 0.75rem center", backgroundSize: "16px" }} {...props}>
      {children}
    </select>
  );
}

const flecha =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%235E665F' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")";

export function Interruptor({
  activo,
  onCambio,
  etiqueta,
}: {
  activo: boolean;
  onCambio: (v: boolean) => void;
  etiqueta?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={() => onCambio(!activo)}
      className={clsx(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
        activo ? "bg-primary" : "bg-border",
      )}
    >
      <span
        className={clsx(
          "inline-block h-5 w-5 rounded-full bg-white shadow transition-transform",
          activo ? "translate-x-6" : "translate-x-1",
        )}
      />
    </button>
  );
}
