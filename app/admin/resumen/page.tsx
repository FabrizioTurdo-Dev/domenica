"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Plus, Trash2 } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { Campo, Entrada, Selector } from "@/components/ui/campos";
import { CampoPesos } from "@/components/ui/campo-pesos";
import { Dialogo } from "@/components/ui/dialogo";
import { Encabezado, Kpi, Tarjeta } from "@/components/ui/tarjeta";
import { useStore } from "@/lib/store";
import { empresaPorId, pesos, resumenMensual } from "@/lib/consultas";
import { aISO, fechaCorta, mesISO, nombreMes, sumarMeses } from "@/lib/fechas";

/** Número con coma decimal y sin puntos de miles, para que Excel en español lo sume. */
const decimal = (n: number) => n.toFixed(2).replace(".", ",");

interface Formulario {
  empresaId: string;
  mes: string;
  monto?: number | null;
  nota: string;
}

export default function ResumenAdmin() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const [form, setForm] = useState<Formulario | null>(null);
  const [mes, setMes] = useState(() => mesISO(aISO(ahora)));
  useEffect(() => {
    acciones.asegurarDesde(`${mes}-01`).catch(console.error);
  }, [acciones, mes]);
  const filas = resumenMensual(estado, mes);
  const total = filas.reduce((s, f) => s + f.viandas, 0);
  const cobrado = filas.reduce((s, f) => s + f.cobrado, 0);
  const ingresos = estado.ingresos.filter((i) => i.mes === mes).sort((a, b) => (a.creadoEl < b.creadoEl ? 1 : -1));
  const diasConPedidos = new Set(estado.pedidos.filter((p) => p.estado !== "cancelado" && mesISO(p.fecha) === mes).map((p) => p.fecha)).size;

  const formValido = !!form && !!form.empresaId && /^\d{4}-\d{2}$/.test(form.mes) && !!form.monto && form.monto > 0;

  const registrar = () => {
    if (!form || !formValido || !form.monto) return;
    const datos = { empresaId: form.empresaId, mes: form.mes, monto: form.monto, nota: form.nota.trim() || undefined };
    void ejecutar(async () => {
      await acciones.registrarIngreso(datos);
      setMes(datos.mes);
      setForm(null);
      avisar("Ingreso registrado");
    });
  };

  const quitar = (id: string, detalle: string) => {
    if (!window.confirm(`¿Borrar el ingreso de ${detalle}?`)) return;
    void ejecutar(async () => {
      await acciones.quitarIngreso(id);
      avisar("Ingreso borrado", "info");
    });
  };

  const exportar = () => {
    const lineas = [
      ["Empresa", "Viandas", "Empleados que pidieron", "Cobrado"],
      ...filas.map((f) => [f.empresa.nombre, String(f.viandas), String(f.empleados), decimal(f.cobrado)]),
    ];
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
        descripcion="Cuántas viandas pidió cada empresa y cuánto te pagó en el mes. Los importes los ve solo Doménica."
        acciones={
          <>
            <Boton variante="secundario" onClick={exportar} disabled={filas.length === 0}>
              <Download className="h-4 w-4" /> Exportar CSV
            </Boton>
            <Boton onClick={() => setForm({ empresaId: "", mes, nota: "" })}>
              <Plus className="h-4 w-4" /> Registrar ingreso
            </Boton>
          </>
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

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          etiqueta="Cobrado en el mes"
          valor={<span className="text-3xl">{pesos(cobrado)}</span>}
          acento
          detalle={ingresos.length === 0 ? "Todavía no registraste ingresos" : `${ingresos.length} ${ingresos.length === 1 ? "pago registrado" : "pagos registrados"}`}
        />
        <Kpi etiqueta="Viandas en el mes" valor={total} />
        <Kpi etiqueta="Empresas con pedidos" valor={filas.filter((f) => f.viandas > 0).length} />
        <Kpi etiqueta="Días con entregas" valor={diasConPedidos} detalle={diasConPedidos > 0 ? `${Math.round(total / diasConPedidos)} viandas por día en promedio` : undefined} />
      </div>

      <Tarjeta className="overflow-hidden">
        <table className="w-full text-[15px]">
          <thead>
            <tr className="border-b border-border bg-background text-left text-xs font-semibold uppercase tracking-wider text-muted">
              <th className="px-3 sm:px-5 py-3">Empresa</th>
              <th className="px-3 sm:px-5 py-3 text-right">Viandas</th>
              <th className="px-3 sm:px-5 py-3 text-right">Cobrado</th>
              <th className="hidden px-3 sm:px-5 py-3 text-right sm:table-cell">Empleados que pidieron</th>
              <th className="hidden px-3 sm:px-5 py-3 md:table-cell">Participación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filas.map((f) => (
              <tr key={f.empresa.id}>
                <td className="px-3 sm:px-5 py-3.5 font-medium">{f.empresa.nombre}</td>
                <td className="px-3 sm:px-5 py-3.5 text-right font-titulo text-xl font-bold">{f.viandas}</td>
                <td className="whitespace-nowrap px-3 sm:px-5 py-3.5 text-right font-medium">
                  {f.cobrado > 0 ? <span className="text-primary">{pesos(f.cobrado)}</span> : <span className="text-muted">—</span>}
                </td>
                <td className="hidden px-3 sm:px-5 py-3.5 text-right text-muted sm:table-cell">{f.empleados}</td>
                <td className="hidden px-3 sm:px-5 py-3.5 md:table-cell">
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
                <td colSpan={5} className="px-5 py-10 text-center text-sm text-muted">
                  Sin pedidos en este mes.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </Tarjeta>

      <Tarjeta className="p-5">
        <h2 className="font-titulo text-xl font-bold">Ingresos de {nombreMes(mes).toLowerCase()}</h2>
        {ingresos.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Cuando una empresa te pague, registralo acá. Podés cargar más de un pago por mes.</p>
        ) : (
          <ul className="mt-3 divide-y divide-border">
            {ingresos.map((i) => {
              const nombre = empresaPorId(estado, i.empresaId)?.nombre ?? "Empresa";
              return (
                <li key={i.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="font-medium">{nombre}</p>
                    <p className="break-words text-sm text-muted">
                      Cargado el {fechaCorta(aISO(new Date(i.creadoEl)))}
                      {i.nota && ` · ${i.nota}`}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="whitespace-nowrap font-medium text-primary">{pesos(i.monto)}</span>
                    <button
                      type="button"
                      onClick={() => quitar(i.id, `${nombre} por ${pesos(i.monto)}`)}
                      className="rounded-lg p-2 text-muted hover:bg-danger-soft hover:text-danger"
                      aria-label={`Borrar ingreso de ${nombre}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Tarjeta>

      <Dialogo
        abierto={!!form}
        onCerrar={() => setForm(null)}
        titulo="Registrar ingreso"
        descripcion="Lo que te pagó una empresa."
        ancho="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setForm(null)}>
              Cancelar
            </Boton>
            <Boton onClick={registrar} disabled={!formValido || ocupado}>
              Guardar
            </Boton>
          </>
        }
      >
        {form && (
          <div className="flex flex-col gap-4">
            <Campo etiqueta="Empresa">
              <Selector value={form.empresaId} onChange={(e) => setForm({ ...form, empresaId: e.target.value })}>
                <option value="">Elegí una empresa</option>
                {estado.empresas.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nombre}
                  </option>
                ))}
              </Selector>
            </Campo>
            <Campo etiqueta="Mes que te pagó">
              <Selector value={form.mes} onChange={(e) => setForm({ ...form, mes: e.target.value })}>
                {[...new Set([form.mes, ...Array.from({ length: 13 }, (_, n) => sumarMeses(mesISO(aISO(ahora)), 1 - n))])]
                  .sort()
                  .reverse()
                  .map((m) => (
                    <option key={m} value={m}>
                      {nombreMes(m)}
                    </option>
                  ))}
              </Selector>
            </Campo>
            <CampoPesos etiqueta="Monto" placeholder="Ej.: 1.250.000" onCambio={(monto) => setForm({ ...form, monto })} />
            <Campo etiqueta="Nota (opcional)">
              <Entrada value={form.nota} maxLength={200} onChange={(e) => setForm({ ...form, nota: e.target.value })} placeholder="Ej.: transferencia, primera quincena" />
            </Campo>
          </div>
        )}
      </Dialogo>
    </div>
  );
}
