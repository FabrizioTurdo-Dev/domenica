"use client";

import { useState } from "react";
import { Encabezado, Kpi, Tarjeta, Vacio } from "@/components/ui/tarjeta";
import { SelectorDia } from "@/components/admin/selector-dia";
import { useStore } from "@/lib/store";
import { empresaPorId, pedidosActivosDeDia, platoPorId, usuarioPorId } from "@/lib/consultas";
import { diaYNumero } from "@/lib/fechas";
import { primerDiaPedible, textoLimitePedido } from "@/lib/horarios";
import type { Usuario } from "@/lib/tipos";

export default function PedidosEmpresa() {
  const { estado, ahora } = useStore();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = empresaPorId(estado, usuario.empresaId!)!;
  const cfg = estado.configuracion;
  const [fecha, setFecha] = useState(() => primerDiaPedible(ahora, cfg, estado.feriados));

  const pedidos = pedidosActivosDeDia(estado, fecha, empresa.id)
    .map((p) => ({ pedido: p, empleado: usuarioPorId(estado, p.empleadoId), plato: platoPorId(estado, p.platoId) }))
    .sort((a, b) => (a.empleado?.nombre ?? "").localeCompare(b.empleado?.nombre ?? "", "es"));

  const porPlato = new Map<string, number>();
  for (const { plato } of pedidos) if (plato) porPlato.set(plato.nombre, (porPlato.get(plato.nombre) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo={`Pedidos de la planta · ${diaYNumero(fecha)}`}
        descripcion={`Cierre de pedidos: ${textoLimitePedido(fecha, cfg, estado.feriados)}. Entrega ${empresa.horarioEntrega} en ${empresa.puntoEntrega.toLowerCase()}.`}
      />

      <SelectorDia fecha={fecha} onCambiar={setFecha} contador={(f) => pedidosActivosDeDia(estado, f, empresa.id).length} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Viandas" valor={pedidos.length} acento />
        <Kpi etiqueta="Platos distintos" valor={porPlato.size} />
        <Kpi etiqueta="Con aclaraciones" valor={pedidos.filter((p) => p.pedido.aclaracion).length} />
      </div>

      {pedidos.length === 0 ? (
        <Vacio titulo="Sin pedidos para este día" detalle="Cuando tu gente elija su vianda, aparece acá." />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
          <Tarjeta className="overflow-hidden">
            <table className="w-full text-[15px]">
              <thead>
                <tr className="border-b border-border bg-background text-left text-xs font-semibold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Empleado</th>
                  <th className="px-4 py-3">Plato</th>
                  <th className="hidden px-4 py-3 sm:table-cell">Aclaración</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pedidos.map(({ pedido, empleado, plato }) => (
                  <tr key={pedido.id}>
                    <td className="px-4 py-3 font-medium">{empleado?.nombre}</td>
                    <td className="px-4 py-3">
                      {plato?.nombre}
                      {pedido.guarnicion && <span className="text-muted"> · {pedido.guarnicion.toLowerCase()}</span>}
                    </td>
                    <td className="hidden px-4 py-3 text-muted sm:table-cell">{pedido.aclaracion ?? "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Tarjeta>
          <Tarjeta className="h-fit p-5">
            <h2 className="font-titulo text-lg font-bold">Resumen por plato</h2>
            <ul className="mt-3 divide-y divide-border">
              {[...porPlato.entries()]
                .sort((a, b) => b[1] - a[1])
                .map(([nombre, n]) => (
                  <li key={nombre} className="flex items-center justify-between py-2 text-[15px]">
                    <span>{nombre}</span>
                    <span className="font-titulo text-xl font-bold">{n}</span>
                  </li>
                ))}
            </ul>
          </Tarjeta>
        </div>
      )}
    </div>
  );
}
