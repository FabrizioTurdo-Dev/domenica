import type { Metadata, Viewport } from "next";
import { Bitter, DM_Sans } from "next/font/google";
import "./globals.css";
import { StoreProvider } from "@/lib/store";
import { ProveedorAvisos } from "@/components/ui/avisos";

const bitter = Bitter({
  variable: "--font-bitter",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: {
    default: "Doménica Viandas",
    template: "%s · Doménica Viandas",
  },
  description:
    "Plataforma de viandas para empresas: menú semanal, pedidos de empleados y producción por empresa.",
  applicationName: "Doménica Viandas",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Doménica",
  },
};

export const viewport: Viewport = {
  themeColor: "#2E5E45",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-AR" className={`${bitter.variable} ${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <StoreProvider>
          <ProveedorAvisos>{children}</ProveedorAvisos>
        </StoreProvider>
      </body>
    </html>
  );
}
