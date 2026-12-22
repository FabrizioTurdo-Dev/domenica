"use client";

import { useState } from "react";
import { clsx } from "clsx";
import { Plus, Trash2 } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada } from "@/components/ui/campos";
import { Encabezado, Tarjeta } from "@/components/ui/tarjeta";
import { RelojDemo } from "@/components/demo/reloj-demo";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { useStore } from "@/lib/store";
import { fechaLarga } from "@/lib/fechas";

const DIAS = [
  { n: 1, nombre: "Lun" },
  { n: 2, nombre: "Mar" },
  { n: 3, nombre: "Mié" },
  { n: 4, nombre: "Jue" },
  { n: 5, nombre: "Vie" },
  { n: 6, nombre: "Sáb" },
];

export default function Configuracion() {
  const { estado, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const cfg = estado.configuracion;
  const [form, setForm] = useState(cfg);
  const [feriado, setFeriado] = useState({ fecha: "", motivo: "" });

  const guardar = () => {
    if (form.horaCambios > form.horaCorte) {
      avisar("La hora de cambios no puede ser más tarde que la de cierre.", "aviso");
      return;
    }
    void ejecutar(async () => {
      await acciones.actualizarConfiguracion({ ...form, platosPorDia: Math.max(1, Math.min(6, Number(form.platosPorDia) || 3)) });
      avisar("Configuración guardada");
    });
  };

  const alternarDia = (n: number) => {
    const tiene = form.diasServicio.includes(n);
    const nuevos = tiene ? form.diasServicio.filter((d) => d !== n) : [...form.diasServicio, n].sort();
    if (nuevos.length === 0) return;
    setForm({ ...form, diasServicio: nuevos });
  };

  const agregarFeriado = () => {
    if (!feriado.fecha) return;
    void ejecutar(async () => {
      await acciones.agregarFeriado({ fecha: feriado.fecha, motivo: feriado.motivo.trim() || "Feriado" });
      setFeriado({ fecha: "", motivo: "" });
      avisar("Feriado agregado");
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Encabezado titulo="Configuración" descripcion="Horarios de corte, cantidad de platos por día, días de servicio y feriados." />

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Tarjeta className="flex flex-col gap-5 p-5">
          <div>
            <h2 className="font-titulo text-xl font-bold">Horarios y menú</h2>
            <p className="text-sm text-muted">Los horarios se aplican al día de servicio anterior a cada entrega.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Campo etiqueta="Cierre de pedidos" ayuda="Hasta esta hora del día anterior se puede pedir.">
              <Entrada type="time" value={form.horaCorte} onChange={(e) => setForm({ ...form, horaCorte: e.target.value })} />
            </Campo>
            <Campo etiqueta="Cambios hasta" ayuda="Hasta esta hora se puede cambiar o cancelar.">
              <Entrada type="time" value={form.horaCambios} onChange={(e) => setForm({ ...form, horaCambios: e.target.value })} />
            </Campo>
            <Campo etiqueta="Platos por día" ayuda="Opciones que ofrece el menú automático.">
              <Entrada
                type="number"
                min={1}
                max={6}
                value={form.platosPorDia}
                onChange={(e) => setForm({ ...form, platosPorDia: Number(e.target.value) })}
              />
            </Campo>
          </div>
          <div>
            <p className="text-sm font-medium">Días de servicio</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {DIAS.map((d) => {
                const sel = form.diasServicio.includes(d.n);
                return (
                  <button
                    key={d.n}
                    type="button"
                    onClick={() => alternarDia(d.n)}
                    className={clsx(
                      "h-11 w-14 rounded-[10px] border text-sm font-medium transition-colors",
                      sel ? "border-primary bg-primary text-white" : "border-border bg-card hover:bg-muted-soft",
                    )}
                  >
                    {d.nombre}
                  </button>
                );
              })}
            </div>
          </div>
          <Campo etiqueta="Nombre de la casa" ayuda="Como aparece para empresas y empleados.">
            <Entrada value={form.nombreCasa} onChange={(e) => setForm({ ...form, nombreCasa: e.target.value })} />
          </Campo>
          <div className="flex justify-end">
            <Boton onClick={guardar} disabled={ocupado}>Guardar cambios</Boton>
          </div>
        </Tarjeta>

        <div className="flex flex-col gap-5">
          <Tarjeta className="flex flex-col gap-4 p-5">
            <div>
              <h2 className="font-titulo text-xl font-bold">Feriados</h2>
              <p className="text-sm text-muted">Días sin servicio. El menú automático los saltea y el corte se corre al día anterior.</p>
            </div>
            <ul className="divide-y divide-border">
              {estado.feriados.map((f) => (
                <li key={f.fecha} className="flex items-center justify-between gap-3 py-2.5 text-[15px]">
                  <div>
                    <p className="font-medium">{fechaLarga(f.fecha)}</p>
                    <p className="text-xs text-muted">{f.motivo}</p>
                  </div>
                  <button type="button" disabled={ocupado} onClick={() => void ejecutar(() => acciones.quitarFeriado(f.fecha))} className="rounded-lg p-2 text-muted hover:bg-danger-soft hover:text-danger" aria-label="Quitar">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
              {estado.feriados.length === 0 && <li className="py-3 text-sm text-muted">No hay feriados cargados.</li>}
            </ul>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <Campo etiqueta="Fecha" className="sm:w-44">
                <Entrada type="date" value={feriado.fecha} onChange={(e) => setFeriado({ ...feriado, fecha: e.target.value })} />
              </Campo>
              <Campo etiqueta="Motivo" className="flex-1">
                <Entrada value={feriado.motivo} onChange={(e) => setFeriado({ ...feriado, motivo: e.target.value })} placeholder="Ej.: Día del Trabajador" />
              </Campo>
              <Boton variante="secundario" onClick={agregarFeriado} disabled={!feriado.fecha || ocupado}>
                <Plus className="h-4 w-4" /> Agregar
              </Boton>
            </div>
          </Tarjeta>

          <RelojDemo />
        </div>
      </div>
    </div>
  );
}
