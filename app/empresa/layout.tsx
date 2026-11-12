"use client";

import { BarChart3, ClipboardList, LayoutDashboard, Users } from "lucide-react";
import { Guardia } from "@/components/shell/guardia";
import { PanelLateral, type ItemMenu } from "@/components/shell/panel-lateral";
import { useStore } from "@/lib/store";
import { empresaPorId } from "@/lib/consultas";

const ITEMS: ItemMenu[] = [
  { href: "/empresa", etiqueta: "Resumen", Icono: LayoutDashboard, exacto: true },
  { href: "/empresa/empleados", etiqueta: "Empleados", Icono: Users },
  { href: "/empresa/pedidos", etiqueta: "Pedidos de la planta", Icono: ClipboardList },
  { href: "/empresa/resumen", etiqueta: "Resumen del mes", Icono: BarChart3 },
];

export default function LayoutEmpresa({ children }: { children: React.ReactNode }) {
  const { estado } = useStore();
  return (
    <Guardia rol="empresa">
      {(usuario) => {
        const empresa = usuario.empresaId ? empresaPorId(estado, usuario.empresaId) : undefined;
        return (
          <PanelLateral usuario={usuario} items={ITEMS} titulo={empresa?.nombre ?? "Empresa"} subtitulo="Viandas de Doménica">
            {children}
          </PanelLateral>
        );
      }}
    </Guardia>
  );
}
