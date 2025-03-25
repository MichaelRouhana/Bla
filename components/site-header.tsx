"use client";

import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { signOut, useSession } from "next-auth/react";
import Image from "next/image";
import { Bell } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Notification } from "@prisma/client";

export function SiteHeader() {
  const { data: session, status } = useSession();
  const userImage = session?.user.avatar || "/placeholder.png";
  const pathname = usePathname();

  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (status !== "authenticated") return;

    const fetchNotifications = async () => {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data);
    };

    fetchNotifications();
  }, [status]);

  if (pathname === "/") return null;

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <h1 className="text-base font-medium">
          Welcome, {session?.user.username || "Guest"}!
        </h1>

        <div className="ml-auto flex items-center gap-2">
          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <div className="relative cursor-pointer">
                <Bell size={18} />
                {notifications.some((n: Notification) => !n.read) && (
                  <span className="absolute -top-1 -right-1 flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
                  </span>
                )}
              </div>
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="end"
              className="w-80 max-h-96 overflow-y-auto p-4 space-y-4"
            >
              <div className="flex justify-between items-center">
                <h4 className="text-base font-semibold">Notifications</h4>
                {notifications.some((n) => !n.read) && (
                  <button
                    className="text-xs text-blue-600 hover:underline"
                    onClick={async () => {
                      await fetch("/api/notifications/mark-all-read", {
                        method: "PATCH",
                      });
                      setNotifications((prev) =>
                        prev.map((n) => ({ ...n, read: true }))
                      );
                    }}
                  >
                    Mark all as read
                  </button>
                )}
              </div>

              <Separator />

              {notifications.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No notifications yet.
                </p>
              ) : (
                <div className="flex flex-col gap-3">
                  {notifications.map((n: Notification) => (
                    <div
                      key={n.id}
                      className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                        !n.read
                          ? "bg-muted hover:bg-muted/60 border-border"
                          : "bg-background hover:bg-muted/20 border-border text-muted-foreground"
                      }`}
                      onClick={async () => {
                        if (!n.read) {
                          await fetch(`/api/notifications/${n.id}`, {
                            method: "PATCH",
                          });
                          setNotifications((prev) =>
                            prev.map((notif) =>
                              notif.id === n.id
                                ? { ...notif, read: true }
                                : notif
                            )
                          );
                        }
                      }}
                    >
                      <h5 className="font-medium">{n.title}</h5>
                      <p className="text-sm text-muted-foreground">{n.body}</p>
                      <span className="text-xs text-muted-foreground block mt-1">
                        {new Date(n.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* Avatar */}
          <Image
            src={userImage}
            alt="Profile"
            width={32}
            height={32}
            className="w-8 h-8 rounded-full cursor-pointer"
            onClick={() => signOut()}
          />
        </div>
      </div>
    </header>
  );
}
