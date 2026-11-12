"use client";

import Link from "next/link";
import { ArrowRight, Clock, MapPin } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { Encabezado, Kpi, Tarjeta } from "@/components/ui/tarjeta";
import { useStore } from "@/lib/store";
import { empleadosDeEmpresa, empresaPorId, pedidosActivosDeDia, platoPorId, viandasDelMes } from "@/lib/consultas";
import { aISO, diaYNumero, mesISO, nombreMes } from "@/lib/fechas";
import { primerDiaPedible, proximoDiaServicio, textoLimitePedido } from "@/lib/horarios";
import type { Usuario } from "@/lib/tipos";

export default function ResumenEmpresa() {
  const { estado, ahora } = useStore();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = empresaPorId(estado, usuario.empresaId!)!;
  const cfg = estado.configuracion;
  const hoy = aISO(ahora);
  const mes = mesISO(hoy);

  const empleados = empleadosDeEmpresa(estado, empresa.id);
  const activos = empleados.filter((e) => e.activo);
  const proximaEntrega = proximoDiaServicio(hoy > "" ? aISO(new Date(ahora.getTime() + 86400000)) : hoy, cfg, estado.feriados);
  const pedidosProx = pedidosActivosDeDia(estado, proximaEntrega, empresa.id);
  const sinPedir = activos.filter((e) => !pedidosProx.some((p) => p.empleadoId === e.id));
  const pedible = primerDiaPedible(ahora, cfg, estado.feriados);

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo={empresa.nombre}
        descripcion={
          <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <span className="flex items-center gap-1.5">
              <MapPin className="h-4 w-4" /> {empresa.direccion}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="h-4 w-4" /> Entrega {empresa.horarioEntrega} · {empresa.puntoEntrega}
            </span>
          </span>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Empleados activos" valor={activos.length} detalle={`${empleados.length - activos.length} dados de baja`} />
        <Kpi etiqueta={`Pidieron para el ${diaYNumero(proximaEntrega)}`} valor={pedidosProx.length} acento detalle={`${sinPedir.length} todavía no pidieron`} />
        <Kpi etiqueta={`Viandas en ${nombreMes(mes).toLowerCase()}`} valor={viandasDelMes(estado, empresa.id, mes)} />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Tarjeta className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-titulo text-xl font-bold">Pedidos para el {diaYNumero(proximaEntrega)}</h2>
              <p className="text-sm text-muted">Los pedidos para el {diaYNumero(pedible)} cierran el {textoLimitePedido(pedible, cfg, estado.feriados)}.</p>
            </div>
            <Link href="/empresa/pedidos" className={clasesBoton("fantasma", "sm", "-mr-2 text-primary")}>
              Ver todos <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-border">
            {pedidosProx.slice(0, 8).map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                <span className="font-medium">{estado.usuarios.find((u) => u.id === p.empleadoId)?.nombre}</span>
                <span className="text-right text-muted">
                  {platoPorId(estado, p.platoId)?.nombre}
                  {p.aclaracion && ` · ${p.aclaracion}`}
                </span>
              </li>
            ))}
            {pedidosProx.length === 0 && <li className="py-6 text-center text-sm text-muted">Todavía nadie pidió para ese día.</li>}
            {pedidosProx.length > 8 && <li className="py-2.5 text-center text-sm text-muted">y {pedidosProx.length - 8} más</li>}
          </ul>
        </Tarjeta>

        <Tarjeta className="flex flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-titulo text-xl font-bold">Sin pedido todavía</h2>
              <p className="text-sm text-muted">Empleados activos que no eligieron vianda para el {diaYNumero(proximaEntrega)}.</p>
            </div>
            <Link href="/empresa/empleados" className={clasesBoton("fantasma", "sm", "-mr-2 text-primary")}>
              Empleados <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {sinPedir.map((e) => (
              <span key={e.id} className="rounded-full border border-border bg-background px-3 py-1.5 text-sm">
                {e.nombre}
              </span>
            ))}
            {sinPedir.length === 0 && <p className="py-6 text-center text-sm text-muted w-full">Todos los activos ya pidieron.</p>}
          </div>
        </Tarjeta>
      </div>
    </div>
  );
}
