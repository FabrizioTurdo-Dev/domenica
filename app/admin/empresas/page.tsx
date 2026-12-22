"use client";

import { useState } from "react";
import { Building2, KeyRound, MapPin, Clock, Phone, Plus, Users, Pencil } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { Campo, Entrada, Interruptor } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { Chip } from "@/components/ui/chip";
import { Encabezado, Tarjeta } from "@/components/ui/tarjeta";
import { useAvisar } from "@/components/ui/avisos";
import { useEjecutar } from "@/components/ui/ejecutar";
import { DialogoAccesos } from "@/components/ui/accesos";
import { useStore } from "@/lib/store";
import { empleadosDeEmpresa, viandasDelMes } from "@/lib/consultas";
import { aISO, mesISO } from "@/lib/fechas";
import type { Acceso, Empresa } from "@/lib/tipos";

type Formulario = Omit<Empresa, "id" | "activa"> & { id?: string; activa?: boolean; responsableNombre: string; responsableUsuario: string };

const VACIO: Formulario = {
  nombre: "",
  direccion: "",
  horarioEntrega: "12:00",
  puntoEntrega: "",
  contactoNombre: "",
  contactoTelefono: "",
  responsableNombre: "",
  responsableUsuario: "",
};

export default function Empresas() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const { ejecutar, ocupado } = useEjecutar();
  const [accesos, setAccesos] = useState<Acceso[] | null>(null);
  const [form, setForm] = useState<Formulario | null>(null);
  const mes = mesISO(aISO(ahora));

  const guardar = () => {
    if (!form || !form.nombre.trim()) return;
    const { id, activa, responsableNombre, responsableUsuario, ...datos } = form;
    void ejecutar(async () => {
      if (id) {
        await acciones.actualizarEmpresa(id, { ...datos, activa });
        avisar("Empresa actualizada");
      } else {
        const acceso = await acciones.crearEmpresa(datos, {
          nombre: responsableNombre.trim() || datos.contactoNombre || "Responsable",
          usuario: responsableUsuario.trim(),
        });
        setAccesos([acceso]);
      }
      setForm(null);
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo="Empresas"
        descripcion="Cada empresa tiene un responsable que da de alta a sus empleados. Doménica no carga empleados."
        acciones={
          <Boton onClick={() => setForm({ ...VACIO })}>
            <Plus className="h-4 w-4" /> Nueva empresa
          </Boton>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {estado.empresas.map((e) => {
          const empleados = empleadosDeEmpresa(estado, e.id);
          const activos = empleados.filter((x) => x.activo).length;
          const responsable = estado.usuarios.find((u) => u.rol === "empresa" && u.empresaId === e.id);
          return (
            <Tarjeta key={e.id} className={e.activa ? "flex flex-col gap-4 p-5" : "flex flex-col gap-4 p-5 opacity-60"}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-[10px] bg-sage-soft text-primary">
                    <Building2 className="h-5 w-5" strokeWidth={1.8} />
                  </span>
                  <div>
                    <h2 className="font-titulo text-lg font-bold leading-tight">{e.nombre}</h2>
                    {!e.activa && <Chip tono="gris">Inactiva</Chip>}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setForm({ ...e, responsableNombre: responsable?.nombre ?? "", responsableUsuario: responsable?.usuario ?? "" })
                  }
                  className="rounded-lg p-2 text-muted hover:bg-muted-soft hover:text-foreground"
                  aria-label="Editar"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              </div>

              <dl className="flex flex-col gap-1.5 text-sm text-muted">
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 shrink-0" /> {e.direccion || "Sin dirección"}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0" /> Entrega {e.horarioEntrega} · {e.puntoEntrega || "—"}
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" /> {e.contactoNombre} · {e.contactoTelefono}
                </div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 shrink-0" /> Responsable en la app: {responsable ? `${responsable.nombre} (@${responsable.usuario})` : "—"}
                </div>
              </dl>

              {responsable && e.activa && (
                <Boton
                  variante="secundario"
                  tamano="sm"
                  className="self-start"
                  disabled={ocupado}
                  onClick={() => {
                    if (!window.confirm(`¿Generar una clave nueva para ${responsable.nombre}? La anterior deja de servir.`)) return;
                    void ejecutar(async () => setAccesos([await acciones.nuevoAcceso(responsable.id)]));
                  }}
                >
                  <KeyRound className="h-4 w-4" /> Nueva clave
                </Boton>
              )}

              <div className="mt-auto grid grid-cols-2 gap-3 border-t border-border pt-3">
                <div>
                  <p className="text-xs text-muted">Empleados activos</p>
                  <p className="font-titulo text-2xl font-bold">{activos}</p>
                </div>
                <div>
                  <p className="text-xs text-muted">Viandas este mes</p>
                  <p className="font-titulo text-2xl font-bold text-primary">{viandasDelMes(estado, e.id, mes)}</p>
                </div>
              </div>
            </Tarjeta>
          );
        })}
      </div>

      <Dialogo
        abierto={!!form}
        onCerrar={() => setForm(null)}
        titulo={form?.id ? "Editar empresa" : "Nueva empresa"}
        descripcion={form?.id ? undefined : "Se crea la empresa y el usuario de su responsable."}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setForm(null)}>
              Cancelar
            </Boton>
            <Boton onClick={guardar} disabled={!form?.nombre.trim() || ocupado}>
              {ocupado ? "Guardando…" : form?.id ? "Guardar" : "Crear empresa"}
            </Boton>
          </>
        }
      >
        {form && (
          <div className="flex flex-col gap-4">
            <Campo etiqueta="Nombre de la empresa">
              <Entrada value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} autoFocus placeholder="Ej.: Metalúrgica Norte" />
            </Campo>
            <Campo etiqueta="Dirección">
              <Entrada value={form.direccion} onChange={(e) => setForm({ ...form, direccion: e.target.value })} placeholder="Calle y localidad" />
            </Campo>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Horario de entrega">
                <Entrada type="time" value={form.horarioEntrega} onChange={(e) => setForm({ ...form, horarioEntrega: e.target.value })} />
              </Campo>
              <Campo etiqueta="Punto de entrega">
                <Entrada value={form.puntoEntrega} onChange={(e) => setForm({ ...form, puntoEntrega: e.target.value })} placeholder="Ej.: Portería" />
              </Campo>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Campo etiqueta="Contacto">
                <Entrada value={form.contactoNombre} onChange={(e) => setForm({ ...form, contactoNombre: e.target.value })} placeholder="Nombre y apellido" />
              </Campo>
              <Campo etiqueta="Teléfono">
                <Entrada value={form.contactoTelefono} onChange={(e) => setForm({ ...form, contactoTelefono: e.target.value })} placeholder="11 5555 5555" inputMode="tel" />
              </Campo>
            </div>
            {!form.id && (
              <div className="rounded-[10px] bg-background p-4">
                <p className="text-sm font-medium">Usuario del responsable</p>
                <p className="mb-3 text-xs text-muted">Con este usuario la empresa entra a dar de alta a su gente. Al crearla te mostramos la clave inicial para que se la pases.</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Campo etiqueta="Nombre">
                    <Entrada value={form.responsableNombre} onChange={(e) => setForm({ ...form, responsableNombre: e.target.value })} placeholder="Quien gestiona las viandas" />
                  </Campo>
                  <Campo etiqueta="Usuario">
                    <Entrada value={form.responsableUsuario} onChange={(e) => setForm({ ...form, responsableUsuario: e.target.value })} placeholder="rrhh.empresa" />
                  </Campo>
                </div>
              </div>
            )}
            {form.id && (
              <label className="flex items-center justify-between rounded-[10px] bg-background p-4 text-sm">
                <span>
                  <span className="font-medium">Empresa activa</span>
                  <span className="block text-xs text-muted">Si se desactiva, sus empleados no pueden pedir.</span>
                </span>
                <Interruptor activo={form.activa ?? true} onCambio={(v) => setForm({ ...form, activa: v })} />
              </label>
            )}
          </div>
        )}
      </Dialogo>

      <DialogoAccesos accesos={accesos} onCerrar={() => setAccesos(null)} />
    </div>
  );
}
