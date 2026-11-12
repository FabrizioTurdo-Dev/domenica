"use client";

import { usePathname } from "next/navigation";
import { Guardia } from "@/components/shell/guardia";
import { AppMovil } from "@/components/shell/app-movil";

export default function LayoutEmpleado({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sinTabs = pathname.startsWith("/app/pedido");
  return (
    <Guardia rol="empleado">
      {() => <AppMovil sinTabs={sinTabs}>{children}</AppMovil>}
    </Guardia>
  );
}
