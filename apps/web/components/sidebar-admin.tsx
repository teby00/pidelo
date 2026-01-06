import {
  AudioWaveform,
  BookOpen,
  Command,
  Frame,
  GalleryVerticalEnd,
  Handshake,
  Home,
  type LucideIcon,
  PieChart,
  Settings2,
} from "lucide-react";
import Image from "next/image";
import { NavMain } from "@/components/nav-main";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { NavUser } from "./nav-user";

// This is sample data.
const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  teams: [
    {
      name: "Acme Inc",
      logo: GalleryVerticalEnd,
      plan: "Enterprise",
    },
    {
      name: "Acme Corp.",
      logo: AudioWaveform,
      plan: "Startup",
    },
    {
      name: "Evil Corp.",
      logo: Command,
      plan: "Free",
    },
  ],
  navMain: [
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
      title: "Documentation",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "Introduction",
          url: "#",
        },
        {
          title: "Get Started",
          url: "#",
        },
        {
          title: "Tutorials",
          url: "#",
        },
        {
          title: "Changelog",
          url: "#",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    },
  ],
  projects: [
    {
      name: "Design Engineering",
      url: "#",
      icon: Frame,
    },
    {
      name: "Sales & Marketing",
      url: "#",
      icon: PieChart,
    },
    {
      name: "Travel",
      url: "#",
      icon: Map,
    },
  ],
};

interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

export function SidebarAdmin({ items }: { items: NavItem[] }) {
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="flex flex-row items-center justify-between gap-2 p-4 group-data-[collapsible=icon]:p-3 transition-all duration-200 ease-linear">
        <div className="flex items-center gap-2">
          {/* Creamos un grupo local 'group/logo' para detectar el hover solo en esta área */}
          <div className="relative flex items-center justify-center group/logo cursor-pointer">
            {/* 1. La Imagen del Logo */}
            {/* Se oculta (opacity-0) solo si está colapsado Y pasas el mouse por encima */}
            <Image
              src="/logo.svg"
              alt="Logo"
              width={40}
              height={40}
              className="transition-opacity duration-200 group-data-[collapsible=icon]:group-hover/logo:opacity-0"
            />

            {/* 2. El botón Trigger (superpuesto) */}
            {/* Por defecto oculto. Se muestra (flex) solo si está colapsado Y pasas el mouse */}
            <div className="absolute transition-opacity duration-200 inset-0 hidden items-center justify-center group-data-[collapsible=icon]:group-hover/logo:flex">
              <SidebarTrigger />
            </div>
          </div>

          <span className="text-2xl font-bold group-data-[collapsible=icon]:hidden">
            Pídelo
          </span>
        </div>

        {/* Trigger original a la derecha (se oculta al colapsar) */}
        <SidebarTrigger className="group-data-[collapsible=icon]:hidden" />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={items} />
        {/* <NavProjects projects={data.projects} /> */}
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}
