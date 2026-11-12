"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Encabezado, Kpi, Tarjeta } from "@/components/ui/tarjeta";
import { useStore } from "@/lib/store";
import { resumenMensual } from "@/lib/consultas";
import { aISO, mesISO, nombreMes, sumarMeses } from "@/lib/fechas";

export default function ResumenAdmin() {
  const { estado, ahora } = useStore();
  const [mes, setMes] = useState(() => mesISO(aISO(ahora)));
  const filas = resumenMensual(estado, mes);
  const total = filas.reduce((s, f) => s + f.viandas, 0);
  const diasConPedidos = new Set(estado.pedidos.filter((p) => p.estado !== "cancelado" && mesISO(p.fecha) === mes).map((p) => p.fecha)).size;

  const exportar = () => {
    const lineas = [["Empresa", "Viandas", "Empleados que pidieron"], ...filas.map((f) => [f.empresa.nombre, String(f.viandas), String(f.empleados)])];
    const csv = lineas.map((l) => l.map((c) => `"${c.replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `viandas-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo="Resumen mensual"
        descripcion="Cuántas viandas pidió cada empresa en el mes, para controlar el abono."
        acciones={
          <Boton variante="secundario" onClick={exportar} disabled={filas.length === 0}>
            <Download className="h-4 w-4" /> Exportar CSV
          </Boton>
        }
      />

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
        <Kpi etiqueta="Viandas en el mes" valor={total} acento />
        <Kpi etiqueta="Empresas con pedidos" valor={filas.filter((f) => f.viandas > 0).length} />
        <Kpi etiqueta="Días con entregas" valor={diasConPedidos} detalle={diasConPedidos > 0 ? `${Math.round(total / diasConPedidos)} viandas por día en promedio` : undefined} />
      </div>

      <Tarjeta className="overflow-hidden">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-border bg-background text-left text-xs font-semibold uppercase tracking-wider text-muted">
              <th className="px-5 py-3">Empresa</th>
              <th className="px-5 py-3 text-right">Viandas</th>
              <th className="hidden px-5 py-3 text-right sm:table-cell">Empleados que pidieron</th>
              <th className="hidden px-5 py-3 md:table-cell">Participación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filas.map((f) => (
              <tr key={f.empresa.id}>
                <td className="px-5 py-3.5 font-medium">{f.empresa.nombre}</td>
                <td className="px-5 py-3.5 text-right font-titulo text-xl font-bold">{f.viandas}</td>
                <td className="hidden px-5 py-3.5 text-right text-muted sm:table-cell">{f.empleados}</td>
                <td className="hidden px-5 py-3.5 md:table-cell">
                  <div className="flex items-center gap-3">
                    <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted-soft">
                      <div className="h-full rounded-full bg-primary" style={{ width: total ? `${(f.viandas / total) * 100}%` : 0 }} />
                    </div>
                    <span className="w-10 text-right text-sm text-muted">{total ? Math.round((f.viandas / total) * 100) : 0}%</span>
                  </div>
                </td>
              </tr>
            ))}
            {filas.length === 0 && (
              <tr>
                <td colSpan={4} className="px-5 py-10 text-center text-sm text-muted">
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
