"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { ChevronLeft, Printer } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Sello } from "@/components/marca/logo";
import { useStore } from "@/lib/store";
import { pedidosPorEmpresa, produccionDeDia } from "@/lib/consultas";
import { fechaLarga } from "@/lib/fechas";
import { primerDiaPedible } from "@/lib/horarios";

export default function Pagina() {
  return (
    <Suspense fallback={null}>
      <Imprimir />
    </Suspense>
  );
}

// Hojas por empresa (una por página) y etiquetas para rotular cada vianda.

function Imprimir() {
  const { estado, ahora } = useStore();
  const router = useRouter();
  const params = useSearchParams();
  const fecha = params.get("fecha") ?? primerDiaPedible(ahora, estado.configuracion, estado.feriados);
  const vista = params.get("vista") === "etiquetas" ? "etiquetas" : "hojas";
  const grupos = pedidosPorEmpresa(estado, fecha);
  const produccion = produccionDeDia(estado, fecha);

  return (
    <div className="flex flex-col gap-6">
      <div className="no-imprimir flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={() => router.back()} className="flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ChevronLeft className="h-4 w-4" /> Volver a pedidos
        </button>
        <div className="flex gap-2">
          <Boton variante={vista === "hojas" ? "primario" : "secundario"} tamano="sm" onClick={() => router.replace(`/admin/imprimir?fecha=${fecha}` as never)}>
            Hojas por empresa
          </Boton>
          <Boton variante={vista === "etiquetas" ? "primario" : "secundario"} tamano="sm" onClick={() => router.replace(`/admin/imprimir?fecha=${fecha}&vista=etiquetas` as never)}>
            Etiquetas
          </Boton>
          <Boton tamano="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4" /> Imprimir
          </Boton>
        </div>
      </div>

      {vista === "hojas" ? (
        <div className="flex flex-col gap-6">
          <div className="salto-pagina rounded-[12px] border border-border bg-white p-8 print:rounded-none print:border-0 print:p-0">
            <CabeceraHoja titulo="Producción" fecha={fecha} />
            <table className="mt-6 w-full text-[15px]">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
                  <th className="pb-2">Plato</th>
                  <th className="pb-2 text-right">Cantidad</th>
                </tr>
              </thead>
              <tbody>
                {produccion.map(({ plato, cantidad }) => (
                  <tr key={plato.id} className="border-b border-border/60">
                    <td className="py-2.5">{plato.nombre}</td>
                    <td className="py-2.5 text-right font-titulo text-xl font-bold">{cantidad}</td>
                  </tr>
                ))}
                <tr>
                  <td className="pt-3 font-semibold">Total</td>
                  <td className="pt-3 text-right font-titulo text-xl font-bold">{produccion.reduce((s, x) => s + x.cantidad, 0)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {grupos.map(({ empresa, pedidos }) => (
            <div key={empresa.id} className="salto-pagina rounded-[12px] border border-border bg-white p-8 print:rounded-none print:border-0 print:p-0">
              <CabeceraHoja titulo={empresa.nombre} fecha={fecha} detalle={`${empresa.direccion} · Entrega ${empresa.horarioEntrega} · ${empresa.puntoEntrega}`} />
              <p className="mt-4 text-sm text-muted">
                {pedidos.length} vianda{pedidos.length === 1 ? "" : "s"} · Responsable: {empresa.contactoNombre} ({empresa.contactoTelefono})
              </p>
              <table className="mt-4 w-full text-[15px]">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
                    <th className="w-8 pb-2">#</th>
                    <th className="pb-2">Empleado</th>
                    <th className="pb-2">Plato</th>
                    <th className="pb-2">Aclaración</th>
                    <th className="w-10 pb-2 text-center">✓</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidos.map(({ pedido, empleado, plato }, i) => (
                    <tr key={pedido.id} className="border-b border-border/60">
                      <td className="py-2 text-muted">{i + 1}</td>
                      <td className="py-2 font-medium">{empleado.nombre}</td>
                      <td className="py-2">
                        {plato.nombre}
                        {pedido.guarnicion && <span className="text-muted"> · {pedido.guarnicion.toLowerCase()}</span>}
                      </td>
                      <td className="py-2 text-muted">{pedido.aclaracion ?? "—"}</td>
                      <td className="py-2 text-center">
                        <span className="inline-block h-4 w-4 rounded border border-foreground/50" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[12px] border border-border bg-white p-6 print:rounded-none print:border-0 print:p-0">
          <p className="no-imprimir mb-4 text-sm text-muted">
            Una etiqueta por vianda, pensada para hojas autoadhesivas de 3 columnas. Se corta y se pega en la tapa.
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 print:grid-cols-3 print:gap-2">
            {grupos.flatMap(({ empresa, pedidos }) =>
              pedidos.map(({ pedido, empleado, plato }) => (
                <div key={pedido.id} className="flex min-h-[7.5rem] flex-col rounded-[10px] border border-dashed border-border p-3 print:break-inside-avoid">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold uppercase tracking-wider text-primary">{empresa.nombre}</span>
                    <Sello tamano={18} />
                  </div>
                  <p className="mt-1.5 font-titulo text-lg font-bold leading-tight">{empleado.nombre}</p>
                  <p className="mt-1 text-sm leading-snug">
                    {plato.nombre}
                    {pedido.guarnicion && <span className="text-muted"> · {pedido.guarnicion.toLowerCase()}</span>}
                  </p>
                  {pedido.aclaracion && <p className="mt-0.5 text-sm font-medium text-wood">⚠ {pedido.aclaracion}</p>}
                  <p className="mt-auto pt-2 text-[11px] text-muted">{fechaLarga(fecha)}</p>
                </div>
              )),
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function CabeceraHoja({ titulo, fecha, detalle }: { titulo: string; fecha: string; detalle?: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
      <div>
        <h1 className="font-titulo text-3xl font-bold leading-tight">{titulo}</h1>
        <p className="mt-1 text-[15px] text-muted">{fechaLarga(fecha)}</p>
        {detalle && <p className="text-sm text-muted">{detalle}</p>}
      </div>
      <div className="flex items-center gap-2">
        <Sello tamano={36} />
        <div className="leading-tight">
          <p className="font-titulo font-bold">Doménica</p>
          <p className="text-xs text-muted">Casa de comidas</p>
        </div>
      </div>
    </div>
  );
}
