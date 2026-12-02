import { redirect } from "next/navigation";
import { BarraMovil, Sidebar } from "@/components/Sidebar";
import { leerSesion } from "@/lib/server/session";

export default function PanelLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const sesion = leerSesion();
  if (!sesion) {
    redirect("/");
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <BarraMovil />
      <Sidebar sesion={sesion} />
      <div className="flex-1 overflow-x-hidden px-4 py-6 md:px-8 md:py-8">{children}</div>
    </div>
  );
}
