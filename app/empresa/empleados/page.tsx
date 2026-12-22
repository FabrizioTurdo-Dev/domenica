"use client";

import { useMemo, useState } from "react";
import { clsx } from "clsx";
import { FileSpreadsheet, MessageCircle, Search, UserPlus } from "lucide-react";
import { Boton } from "@/components/ui/boton";
import { AreaTexto, Campo, Entrada } from "@/components/ui/campos";
import { Dialogo } from "@/components/ui/dialogo";
import { Chip } from "@/components/ui/chip";
import { Encabezado, Kpi, Tarjeta } from "@/components/ui/tarjeta";
import { useAvisar } from "@/components/ui/avisos";
import { useStore } from "@/lib/store";
import { BASE_PATH } from "@/lib/base-path";
import { empleadosDeEmpresa, empresaPorId, pedidoActivoDe, platoPorId, viandasDelMes } from "@/lib/consultas";
import { aISO, mesISO, diaYNumero } from "@/lib/fechas";
import { proximoDiaServicio } from "@/lib/horarios";
import type { Usuario } from "@/lib/tipos";

export default function Empleados() {
  const { estado, ahora, acciones } = useStore();
  const avisar = useAvisar();
  const usuario = estado.usuarios.find((u) => u.id === estado.sesion?.usuarioId) as Usuario;
  const empresa = empresaPorId(estado, usuario.empresaId!)!;
  const hoy = aISO(ahora);
  const manana = proximoDiaServicio(aISO(new Date(ahora.getTime() + 86400000)), estado.configuracion, estado.feriados);

  const [form, setForm] = useState({ nombre: "", telefono: "", legajo: "" });
  const [busqueda, setBusqueda] = useState("");
  const [importando, setImportando] = useState(false);
  const [textoImport, setTextoImport] = useState("");
  const [creado, setCreado] = useState<Usuario | null>(null);

  const empleados = empleadosDeEmpresa(estado, empresa.id);
  const q = busqueda.trim().toLowerCase();
  const lista = empleados.filter((e) => !q || e.nombre.toLowerCase().includes(q) || e.legajo?.includes(q) || e.usuario.includes(q));
  const activos = empleados.filter((e) => e.activo);
  const pidieron = activos.filter((e) => pedidoActivoDe(estado, e.id, manana)).length;

  const crear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre.trim()) return;
    const nuevo = acciones.crearEmpleado(empresa.id, form);
    setForm({ nombre: "", telefono: "", legajo: "" });
    setCreado(nuevo);
  };

  const filasImport = useMemo(() => {
    return textoImport
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [nombre = "", telefono = "", legajo = ""] = l.split(/[;,\t]/).map((c) => c.trim());
        return { nombre, telefono, legajo };
      })
      .filter((f) => f.nombre && !/^nombre/i.test(f.nombre));
  }, [textoImport]);

  const importar = () => {
    const n = acciones.importarEmpleados(empresa.id, filasImport);
    setImportando(false);
    setTextoImport("");
    avisar(`${n} empleado${n === 1 ? "" : "s"} dado${n === 1 ? "" : "s"} de alta`);
  };

  const linkWhatsApp = (u: Usuario) => {
    const texto = `Hola ${u.nombre.split(" ")[0]}! Ya tenés tu acceso para elegir la vianda de ${estado.configuracion.nombreCasa}.\n\nEntrá en ${typeof window !== "undefined" ? `${window.location.origin}${BASE_PATH}/` : ""}\nUsuario: ${u.usuario}\nClave inicial: ${empresa.nombre.slice(0, 3).toLowerCase()}${u.usuario}\n\nLa primera vez te va a pedir cambiarla.`;
    const tel = (u.telefono ?? "").replace(/\D/g, "");
    return `https://wa.me/${tel ? `549${tel}` : ""}?text=${encodeURIComponent(texto)}`;
  };

  return (
    <div className="flex flex-col gap-6">
      <Encabezado
        titulo="Empleados"
        descripcion="Cada empleado entra con su usuario y elige su vianda. Vos solo los das de alta o de baja."
        acciones={
          <Boton variante="secundario" onClick={() => setImportando(true)}>
            <FileSpreadsheet className="h-4 w-4" /> Cargar lista (Excel)
          </Boton>
        }
      />

      <form onSubmit={crear} className="rounded-[12px] border-2 border-primary/50 bg-card p-4">
        <div className="grid gap-3 md:grid-cols-[1.3fr_1fr_0.8fr_auto] md:items-end">
          <Campo etiqueta="Nombre y apellido">
            <Entrada value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} placeholder="Valentina Medina" required />
          </Campo>
          <Campo etiqueta="Celular">
            <Entrada value={form.telefono} onChange={(e) => setForm({ ...form, telefono: e.target.value })} placeholder="11 5555 5555" inputMode="tel" />
          </Campo>
          <Campo etiqueta="Legajo (opcional)" ayuda="Si lo cargás, es su usuario.">
            <Entrada value={form.legajo} onChange={(e) => setForm({ ...form, legajo: e.target.value })} placeholder="1234" />
          </Campo>
          <Boton type="submit" className="md:mb-[1.4rem]">
            <UserPlus className="h-4 w-4" /> Crear y enviar acceso
          </Boton>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-3">
        <Kpi etiqueta="Empleados activos" valor={activos.length} />
        <Kpi etiqueta={`Pidieron para el ${diaYNumero(manana)}`} valor={pidieron} acento detalle={`${activos.length - pidieron} sin pedir`} />
        <Kpi etiqueta="Viandas en el mes" valor={viandasDelMes(estado, empresa.id, mesISO(hoy))} />
      </div>

      <Tarjeta className="overflow-hidden">
        <div className="flex items-center gap-3 border-b border-border p-3">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <Entrada placeholder="Buscar por nombre o legajo…" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} className="h-10 pl-9" />
          </div>
          <span className="text-sm text-muted">{lista.length} de {empleados.length}</span>
        </div>
        <div className="scroll-fino overflow-x-auto">
          <table className="w-full min-w-[720px] text-[15px]">
            <thead>
              <tr className="text-left text-xs font-semibold uppercase tracking-wider text-muted">
                <th className="px-4 py-3">Empleado</th>
                <th className="px-4 py-3">Usuario</th>
                <th className="px-4 py-3">Celular</th>
                <th className="px-4 py-3">Pedido para el {diaYNumero(manana)}</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {lista.map((e) => {
                const pedido = pedidoActivoDe(estado, e.id, manana);
                return (
                  <tr key={e.id} className={clsx(!e.activo && "text-muted")}>
                    <td className="px-4 py-3 font-medium text-foreground">{e.nombre}</td>
                    <td className="px-4 py-3 text-muted">{e.usuario}</td>
                    <td className="px-4 py-3 text-muted">{e.telefono ? ocultar(e.telefono) : "—"}</td>
                    <td className="px-4 py-3">{pedido ? platoPorId(estado, pedido.platoId)?.nombre : <span className="text-muted">—</span>}</td>
                    <td className="px-4 py-3">{e.activo ? <Chip tono="verde">Activo</Chip> : <Chip tono="gris">Dado de baja</Chip>}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        {e.activo && (
                          <a
                            href={linkWhatsApp(e)}
                            target="_blank"
                            rel="noreferrer"
                            className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-border text-primary hover:bg-sage-soft"
                            title="Reenviar acceso por WhatsApp"
                            aria-label="Reenviar acceso por WhatsApp"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        )}
                        {e.activo ? (
                          <Boton
                            variante="secundario"
                            tamano="sm"
                            onClick={() => {
                              if (window.confirm(`¿Dar de baja a ${e.nombre}? Sus pedidos futuros se cancelan.`)) {
                                acciones.darDeBaja(e.id);
                                avisar(`${e.nombre} dado de baja`, "info");
                              }
                            }}
                          >
                            Dar de baja
                          </Boton>
                        ) : (
                          <Boton
                            variante="secundario"
                            tamano="sm"
                            onClick={() => {
                              acciones.reactivar(e.id);
                              avisar(`${e.nombre} reactivado`);
                            }}
                          >
                            Reactivar
                          </Boton>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Tarjeta>

      {/* Acceso creado */}
      <Dialogo
        abierto={!!creado}
        onCerrar={() => setCreado(null)}
        titulo="Acceso creado"
        descripcion={creado ? `${creado.nombre} ya puede entrar a elegir su vianda.` : undefined}
        ancho="sm"
        pie={
          <>
            <Boton variante="secundario" onClick={() => setCreado(null)}>
              Listo
            </Boton>
            {creado && (
              <a href={linkWhatsApp(creado)} target="_blank" rel="noreferrer" className="inline-flex h-11 items-center gap-2 rounded-[10px] bg-[#25D366] px-4 font-medium text-white hover:brightness-95">
                <MessageCircle className="h-4 w-4" /> Enviar por WhatsApp
              </a>
            )}
          </>
        }
      >
        {creado && (
          <div className="rounded-[10px] bg-background p-4 text-[15px]">
            <p>
              <span className="text-muted">Usuario:</span> <strong>{creado.usuario}</strong>
            </p>
            <p className="mt-1">
              <span className="text-muted">Clave inicial:</span> <strong>{empresa.nombre.slice(0, 3).toLowerCase()}{creado.usuario}</strong>
            </p>
            <p className="mt-3 text-sm text-muted">La primera vez que entre, la app le pide cambiar la clave.</p>
          </div>
        )}
      </Dialogo>

      {/* Importar */}
      <Dialogo
        abierto={importando}
        onCerrar={() => setImportando(false)}
        titulo="Cargar lista de empleados"
        descripcion="Pegá las filas de tu Excel: nombre, celular y legajo (una por línea)."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setImportando(false)}>
              Cancelar
            </Boton>
            <Boton onClick={importar} disabled={filasImport.length === 0}>
              Dar de alta {filasImport.length > 0 ? `${filasImport.length} empleado${filasImport.length === 1 ? "" : "s"}` : ""}
            </Boton>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <AreaTexto
            value={textoImport}
            onChange={(e) => setTextoImport(e.target.value)}
            rows={6}
            placeholder={"Valentina Medina\t11 5555 5555\t1077\nNicolás Benítez\t11 7781 2290\t1080"}
            className="font-mono text-sm"
          />
          <p className="text-xs text-muted">
            En la versión final vas a poder subir el archivo .xlsx o .csv directamente. Acá alcanza con copiar y pegar las celdas.
          </p>
          {filasImport.length > 0 && (
            <div className="overflow-hidden rounded-[10px] border border-border">
              <table className="w-full text-sm">
                <thead className="bg-background text-left text-xs uppercase tracking-wider text-muted">
                  <tr>
                    <th className="px-3 py-2">Nombre</th>
                    <th className="px-3 py-2">Celular</th>
                    <th className="px-3 py-2">Legajo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filasImport.slice(0, 20).map((f, i) => (
                    <tr key={i}>
                      <td className="px-3 py-2 font-medium">{f.nombre}</td>
                      <td className="px-3 py-2 text-muted">{f.telefono || "—"}</td>
                      <td className="px-3 py-2 text-muted">{f.legajo || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filasImport.length > 20 && <p className="px-3 py-2 text-xs text-muted">y {filasImport.length - 20} más</p>}
            </div>
          )}
        </div>
      </Dialogo>
    </div>
  );
}

function ocultar(tel: string) {
  const digitos = tel.replace(/\D/g, "");
  if (digitos.length < 6) return tel;
  return `${digitos.slice(0, 2)} •••• ${digitos.slice(-4)}`;
}
