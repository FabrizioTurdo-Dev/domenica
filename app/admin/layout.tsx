"use client";

import { BarChart3, Building2, ChefHat, ClipboardList, Settings, UtensilsCrossed } from "lucide-react";
import { Guardia } from "@/components/shell/guardia";
import { PanelLateral, type ItemMenu } from "@/components/shell/panel-lateral";

const ITEMS: ItemMenu[] = [
  { href: "/admin", etiqueta: "Pedidos", Icono: ClipboardList, exacto: true },
  { href: "/admin/cocina", etiqueta: "Cocina", Icono: ChefHat },
  { href: "/admin/menu", etiqueta: "Menú y platos", Icono: UtensilsCrossed, rutas: ["/admin/platos"] },
  { href: "/admin/empresas", etiqueta: "Empresas", Icono: Building2 },
  { href: "/admin/resumen", etiqueta: "Resumen mensual", Icono: BarChart3 },
  { href: "/admin/configuracion", etiqueta: "Configuración", Icono: Settings },
];

export default function LayoutAdmin({ children }: { children: React.ReactNode }) {
  return (
    <Guardia rol="admin">
      {(usuario) => (
        <PanelLateral usuario={usuario} items={ITEMS} titulo="Casa de comidas" subtitulo="Panel de la cocina">
          {children}
        </PanelLateral>
      )}
    </Guardia>
  );
}
