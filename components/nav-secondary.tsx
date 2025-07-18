"use client";

import * as React from "react";
import { type Icon } from "@tabler/icons-react";
import { ListItemIcon } from "@mui/material";

import {
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useDrawer } from "@/context/DrawerContext";
import { usePathname, useRouter } from "next/navigation";

export function NavSecondary({
  items,
  ...props
}: {
  items: {
    title: string;
    url: string;
    icon?: Icon;
  }[];
} & React.ComponentPropsWithoutRef<typeof SidebarGroup>) {
  const pathname = usePathname();
  const router = useRouter();
  const { isMobile, setOpenMobile } = useDrawer();

  return (
    <SidebarGroup {...props}>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((item) => {
            const isActive = pathname === item.url;

            return (
              <SidebarMenuItem key={item.title}>
                <SidebarMenuButton
                  tooltip={item.title}
                  isActive={isActive}
                  onClick={() => {
                    if (isMobile) setOpenMobile(false);
                    router.push(item.url);
                  }}
                >
                  {item.icon && (
                    <ListItemIcon>
                      <item.icon size={20} />
                    </ListItemIcon>
                  )}
                  <span>{item.title}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
