"use client";

import {
  IconBraces,
  IconDashboard,
  IconDatabase,
  IconFileWord,
  IconHelp,
  IconLogs,
  IconMoneybag,
  IconReport,
  IconSettings,
  IconUsersGroup,
} from "@tabler/icons-react";

import { NavMain } from "@/components/nav-main";
import { NavSecondary } from "@/components/nav-secondary";
import { NavUser } from "@/components/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useSession } from "next-auth/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasPermission } from "@/utils/permissions";

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/placeholder.png",
    permissions: [] as string[],
  },
  navMain: [
    {
      title: "Scans",
      url: "/scans",
      icon: IconDashboard,
    },
    {
      title: "Topup",
      url: "/topup",
      icon: IconMoneybag,
    },
    {
      title: "Users",
      url: "/users",
      icon: IconUsersGroup,
      permissions: ["user:create"],
    },
    {
      title: "Configuration",
      url: "/config",
      icon: IconBraces,
      permissions: ["user:delete"],
    },
    {
      title: "Logs",
      url: "/logs",
      icon: IconLogs,
      permissions: ["user:delete"],
    },
  ],

  navSecondary: [
    {
      title: "Settings",
      url: "/settings",
      icon: IconSettings,
    },
    {
      title: "Get Help",
      url: "/get-help",
      icon: IconHelp,
    },
  ],
  documents: [
    {
      name: "Broken Links",
      url: "#",
      icon: IconDatabase,
    },
    {
      name: "External Links",
      url: "#",
      icon: IconReport,
    },
    {
      name: "Business Information",
      url: "#",
      icon: IconFileWord,
    },
  ],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session, status } = useSession();
  data.user.name = session?.user.username as string;
  data.user.email = session?.user.email as string;
  data.user.avatar = session?.user.image as string;
  data.user.permissions = session?.user.permissions as string[];
  const pathname = usePathname();

  if (pathname === "/" || status === "unauthenticated") return null;

  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <Image
        src="/logo.png"
        alt="logo"
        width={200}
        height={200}
        className="pl-8 pt-6"
      />
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            {/* <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <Link href="/scans">
                <span className="text-xs font-semibold ml-22">
                  Adon GMC v2.0
                </span>
              </Link>
            </SidebarMenuButton> */}
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain
          items={data.navMain.filter((item) =>
            hasPermission(data.user.permissions, item.permissions)
          )}
        />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
    </Sidebar>
  );
}
