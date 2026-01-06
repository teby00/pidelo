import type { Metadata } from "next";
import "@/app/globals.css";
import { Home, Package } from "lucide-react";
import { SidebarAdmin } from "@/components/sidebar-admin";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";

export const metadata: Metadata = {
  title: "Panel de administración",
  description: "Panel de administración",
};

export default async function LayoutDashboard(
  props: LayoutProps<"/dashboard/[organizationId]">
) {
  const navMain = [
    {
      title: "Inicio",
      url: "/dashboard",
      icon: Home,
      isActive: true,
    },
    {
      title: "Productos",
      url: `/dashboard/${(await props.params).organizationId}/products`,
      icon: Package,
    },
  ];
  return (
    <main>
      <SidebarProvider>
        <SidebarAdmin items={navMain} />
        <SidebarInset>{props.children}</SidebarInset>
      </SidebarProvider>
    </main>
  );
}
