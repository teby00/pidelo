import "@/app/globals.css";
import { GalleryHorizontal, Handshake, Home } from "lucide-react";
import type { Metadata } from "next";
import { SidebarAdmin } from "@/components/sidebar-admin";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const metadata: Metadata = {
  title: "Panel de administración",
  description: "Panel de administración",
};

const navMain = [
  {
    title: "Inicio",
    url: "/dashboard-admin",
    icon: Home,
    isActive: true,
  },
  {
    title: "Solicitudes de colaboración",
    url: "/dashboard-admin/solicitudes",
    icon: Handshake,
  },
  {
    title: "Banners",
    url: "/dashboard-admin/banners",
    icon: GalleryHorizontal,
  },
];

export default function RootLayout(props: LayoutProps<"/dashboard-admin">) {
  return (
    <main>
      {" "}
      <SidebarProvider>
        <SidebarAdmin items={navMain} />
        <SidebarInset>{props.children}</SidebarInset>
      </SidebarProvider>
    </main>
  );
}
