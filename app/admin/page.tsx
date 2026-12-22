"use client";

import Link from "next/link";
import { useState } from "react";
import { Printer, Tags, MessageSquareText } from "lucide-react";
import { clasesBoton } from "@/components/ui/boton";
import { Encabezado, Kpi, Tarjeta, Vacio } from "@/components/ui/tarjeta";
import { Chip } from "@/components/ui/chip";
import { SelectorDia } from "@/components/admin/selector-dia";
import { useStore } from "@/lib/store";
import { menuDe, pedidosActivosDeDia, pedidosPorEmpresa, produccionDeDia } from "@/lib/consultas";
import { capitalizar, diaYNumero } from "@/lib/fechas";
import { limitePedido, primerDiaPedible, textoLimitePedido } from "@/lib/horarios";

export default function PedidosAdmin() {
  const { estado, ahora, demo } = useStore();
  const cfg = estado.configuracion;
  const [fecha, setFecha] = useState(() => primerDiaPedible(ahora, cfg, estado.feriados));

  const pedidos = pedidosActivosDeDia(estado, fecha);
  const produccion = produccionDeDia(estado, fecha);
  const grupos = pedidosPorEmpresa(estado, fecha);
  const conAclaraciones = pedidos.filter((p) => p.aclaracion || p.guarnicion).length;
  const menu = menuDe(estado, fecha);
  const cerrado = ahora.getTime() >= limitePedido(fecha, cfg, estado.feriados).getTime();

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo={`Pedidos para el ${diaYNumero(fecha)}`}
        descripcion={
          <>
            Cierre de pedidos: {textoLimitePedido(fecha, cfg, estado.feriados)}
            {menu?.tipo === "especial" && (
              <>
                {" · "}
                <Chip tono="madera">Menú especial{menu.nombre ? `: ${menu.nombre}` : ""}</Chip>
              </>
            )}
          </>
        }
        acciones={
          <>
            <Link href={`/admin/imprimir?fecha=${fecha}&vista=etiquetas` as never} className={clasesBoton("secundario")}>
              <Tags className="h-4 w-4" /> Imprimir etiquetas
            </Link>
            <Link href={`/admin/imprimir?fecha=${fecha}` as never} className={clasesBoton("primario")}>
              <Printer className="h-4 w-4" /> Imprimir hojas por empresa
            </Link>
          </>
        }
      />

      <SelectorDia fecha={fecha} onCambiar={setFecha} contador={(f) => pedidosActivosDeDia(estado, f).length} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Viandas a preparar" valor={pedidos.length} acento detalle={cerrado ? "Pedidos cerrados" : "Todavía pueden entrar pedidos"} />
        <Kpi etiqueta="Empresas a entregar" valor={grupos.length} />
        <Kpi etiqueta="Con aclaraciones" valor={conAclaraciones} detalle="Guarnición elegida o pedido especial" />
      </div>

      <Tarjeta className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-titulo text-xl font-bold">Producción: qué cocinar</h2>
          {produccion.length > 0 && (
            <Link href={`/admin/cocina?fecha=${fecha}` as never} className={clasesBoton("suave", "sm")}>
              Ver detalle para la cocina
            </Link>
          )}
        </div>
        {produccion.length === 0 ? (
          <p className="mt-3 text-sm text-muted">Todavía no hay pedidos para este día.</p>
        ) : (
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {produccion.map(({ plato, cantidad }) => (
              <div key={plato.id} className="flex items-center justify-between gap-3 rounded-[10px] bg-background px-4 py-3">
                <span className="text-[15px]">{plato.nombre}</span>
                <span className="font-titulo text-2xl font-bold">{cantidad}</span>
              </div>
            ))}
          </div>
        )}
      </Tarjeta>

      <section className="flex flex-col gap-4">
        <h2 className="font-titulo text-2xl font-bold">Por empresa</h2>
        {grupos.length === 0 && <Vacio titulo="Sin pedidos para este día" detalle="Cuando los empleados pidan, acá aparece la lista de cada empresa." />}
        <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
          {grupos.map(({ empresa, pedidos }) => (
            <Tarjeta key={empresa.id} className="overflow-hidden">
              <div className="flex items-start justify-between gap-3 border-b border-border p-4">
                <div>
                  <h3 className="font-titulo text-lg font-bold leading-tight">{empresa.nombre}</h3>
                  <p className="mt-0.5 text-sm text-muted">
                    Entrega {empresa.horarioEntrega} · {empresa.puntoEntrega.toLowerCase()}
                  </p>
                </div>
                <div className="text-right leading-none">
                  <p className="font-titulo text-2xl font-bold">{pedidos.length}</p>
                  <p className="text-xs text-muted">viandas</p>
                </div>
              </div>
              <ul className="divide-y divide-border">
                {pedidos.map(({ pedido, empleado, plato }) => (
                  <li key={pedido.id} className="flex items-start justify-between gap-3 px-4 py-2.5 text-[15px]">
                    <span className="shrink-0 font-medium">{empleado.nombre}</span>
                    <span className="text-right text-muted">
                      {plato.nombre}
                      {pedido.guarnicion && <span className="text-foreground/70"> · {pedido.guarnicion.toLowerCase()}</span>}
                      {pedido.aclaracion && (
                        <span className="ml-1 inline-flex items-center gap-1 text-wood">
                          <MessageSquareText className="inline h-3.5 w-3.5" /> {pedido.aclaracion}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </Tarjeta>
          ))}
        </div>
      </section>

      {demo && <p className="text-xs text-muted">{capitalizar(diaYNumero(fecha))} · Datos de ejemplo de la demo.</p>}
    </div>
  );
}
