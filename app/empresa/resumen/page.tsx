"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Encabezado, Kpi, Tarjeta } from "@/components/ui/tarjeta";
import { useStore } from "@/lib/store";
import { empleadosDeEmpresa, empresaPorId, usuarioPorId } from "@/lib/consultas";
import { aISO, mesISO, nombreMes, sumarMeses } from "@/lib/fechas";
import type { Usuario } from "@/lib/tipos";

export default function ResumenMesEmpresa() {
  const { estado, ahora, acciones } = useStore();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = empresaPorId(estado, usuario.empresaId!)!;
  const [mes, setMes] = useState(() => mesISO(aISO(ahora)));
  useEffect(() => {
    acciones.asegurarDesde(`${mes}-01`).catch(console.error);
  }, [acciones, mes]);

  const pedidos = estado.pedidos.filter((p) => p.empresaId === empresa.id && p.estado !== "cancelado" && mesISO(p.fecha) === mes);
  const porEmpleado = new Map<string, number>();
  for (const p of pedidos) porEmpleado.set(p.empleadoId, (porEmpleado.get(p.empleadoId) ?? 0) + 1);
  const dias = new Set(pedidos.map((p) => p.fecha)).size;
  const activos = empleadosDeEmpresa(estado, empresa.id).filter((e) => e.activo).length;

  return (
    <div className="flex flex-col gap-6">
      <Encabezado titulo="Resumen del mes" descripcion="Cuántas viandas pidió tu planta. Es lo que Doménica usa para el abono mensual." />

      <div className="flex items-center gap-3">
        <button type="button" onClick={() => setMes(sumarMeses(mes, -1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card hover:bg-muted-soft" aria-label="Mes anterior">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <h2 className="min-w-44 text-center font-titulo text-xl font-bold">{nombreMes(mes)}</h2>
        <button type="button" onClick={() => setMes(sumarMeses(mes, 1))} className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card hover:bg-muted-soft" aria-label="Mes siguiente">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Viandas en el mes" valor={pedidos.length} acento />
        <Kpi etiqueta="Días con entregas" valor={dias} detalle={dias ? `${(pedidos.length / dias).toFixed(1)} por día` : undefined} />
        <Kpi etiqueta="Empleados que pidieron" valor={porEmpleado.size} detalle={`de ${activos} activos`} />
      </div>

      <Tarjeta className="overflow-hidden">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-border bg-background text-left text-xs font-semibold uppercase tracking-wider text-muted">
              <th className="px-5 py-3">Empleado</th>
              <th className="px-5 py-3 text-right">Viandas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {[...porEmpleado.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([id, n]) => (
                <tr key={id}>
                  <td className="px-5 py-3 font-medium">{usuarioPorId(estado, id)?.nombre}</td>
                  <td className="px-5 py-3 text-right font-titulo text-xl font-bold">{n}</td>
                </tr>
              ))}
            {porEmpleado.size === 0 && (
              <tr>
                <td colSpan={2} className="px-5 py-10 text-center text-sm text-muted">
                  Sin pedidos en este mes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Tarjeta>
    </div>
  );
}
