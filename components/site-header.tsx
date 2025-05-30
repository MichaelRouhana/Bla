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
import { Button } from "./ui/button";
import { motion, AnimatePresence } from "framer-motion";
import socket from "@/lib/socket"; // instead of pusher
import Empersonate from "./ui/Empersonate";
import { useHeaderValue } from "@/context/HeaderValueContext";

interface SocketNotification extends Notification{
  _id: string;
}

export function SiteHeader() {
  const { data: session, status } = useSession();
  const userImage = session?.user.image || "/placeholder.png";
  const pathname = usePathname();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [creditDelta, setCreditDelta] = useState<number | null>(null);
  const {value, setValue} = useHeaderValue();

  useEffect(() => {
    setValue(session?.user.id.toString() || "")
  }, [session?.user.id, setValue])

  useEffect(() => {
    if (!value || value == "") return;

    socket.emit("join", { userId: value }); // join user-specific room

    socket.on("credits:update", (data: { credits: number }) => {
      setCredits((prevCredits) => {
        if (prevCredits !== null && data.credits !== prevCredits) {
          const delta = data.credits - prevCredits;
          setCreditDelta(delta);

          // Remove after animation
          setTimeout(() => setCreditDelta(null), 2500);
        }
        return data.credits;
      });
    });

    socket.on("notification:new", (newNotification: SocketNotification) => {

      const trueNotification: Notification = {
        id: newNotification._id,
        title: newNotification.title,
        body: newNotification.body,
        read: newNotification.read,
        createdAt: newNotification.createdAt,
        userId: newNotification.userId
      }

      setNotifications((prev) => {
        if (prev.find((n) => n.id === trueNotification.id)) return prev;
        return [trueNotification, ...prev];
      });
    });

    return () => {
      socket.off("credits:update");
      socket.off("notification:new");
    };
  }, [value]);

  useEffect(() => {
    if (status !== "authenticated") return;

    const fetchCredits = async () => {
      const res = await fetch(`/api/user/get-by-id/${value}`);
      const data = await res.json();
      setCredits(data.credits);
    };

    fetchCredits();

    const fetchNotifications = async () => {
      const res = await fetch("/api/notifications");
      const data = await res.json();
      setNotifications(data);
    };

    fetchNotifications();
  }, [value, status]);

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

        

        <div className="ml-auto flex items-center gap-4 justify-center">
        {session?.user.permissions.includes("user:delete") && 
              <label>View as <Empersonate onChange={(userId: string) => setValue(userId)} valuee={value} /></label>  
            }
          <div className="relative flex items-center gap-2">
            <div className="text-md px-2 py-1 rounded-md border bg-background shadow-sm flex items-center gap-1 text-primary">
              Credits: <span className="font-semibold">{credits}</span>
            </div>

            <AnimatePresence>
              {creditDelta !== null && (
                <motion.div
                  key={`delta-${Date.now()}`}
                  initial={{ opacity: 1, y: 0 }}
                  animate={{ opacity: 0, y: 30 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 2.5, ease: "easeOut" }}
                  className={`absolute left-full ml-3 text-xl font-bold pointer-events-none ${
                    creditDelta > 0 ? "text-green-500" : "text-red-500"
                  }`}
                >
                  {creditDelta > 0 ? `+${creditDelta}` : creditDelta}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Notifications */}
          <div style={{position:"relative"}}>
            {/* {notifications && notifications.some((n: Notification) => !n.read) && (
              <div className="glown-notifictaion" style={{position:"absolute", top:"110%", right:"-150%", backgroundColor:"#beff94", color:"black", width:"315px", padding:"10px", margin:"10px", borderRadius:"10px", zIndex:"2"}}>
                <div className="font-medium text-black font-extrabold">{notifications.filter((notf) => notf.read === false)[0].title}</div>
                <div className="text-sm text-muted-foreground">{notifications.filter((notf) => notf.read === false)[0].body}</div>
                <div style={{position:"absolute", top:"-4px", right:"11px", backgroundColor:"#beff94", width:"30px", height:"30px", borderRadius:"3px", transform:"Rotate(45deg)", zIndex:"0"}}/>
                
                <div style={{marginTop:"10px"}}>
                  <button className="text-sm text-muted-foreground" style={{marginLeft:"auto", display:"block", backgroundColor:"#00efa0", padding:"8px", borderRadius:"10px", fontSize:"12px"}}
                    onClick={
                      async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        const curNotif = notifications.filter((notf) => notf.read === false)[0]

                        setNotifications((prev) =>
                          prev.map((notif) =>
                            notif.id === curNotif.id
                              ? { ...notif, read: true }
                              : notif
                          )
                        );


                        await fetch(`/api/notifications/${curNotif.id}`, {
                          method: "PATCH",
                      });
                      setNotifications((prev) =>
                        prev.map((notif) =>
                          notif.id === curNotif.id
                            ? { ...notif, read: true }
                            : notif
                        )
                      );}
                    }
                    >
                      dismiss
                  </button>
                </div>
              </div>
            )} */}
            <Popover>
              <PopoverTrigger asChild>
                <div className="relative cursor-pointer">
                  <Bell size={18} />
                  {notifications &&
                    notifications.some((n: Notification) => !n.read) && (
                      <span className="absolute -top-1 -right-1 flex h-2 w-2">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-primary" />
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
                    <Button
                      className="text-sm"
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
                    </Button>
                  )}
                </div>

                <Separator />

                {notifications.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No notifications yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {notifications.map((n: Notification, i: number) => (
                      <div
                        key={`${String(n.id)}-${i}`}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          !n.read
                            ? "bg-primary hover:bg-muted/60 border-border text-black hover:text-white"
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
                        <h5
                          className={`font-medium ${
                            n.read ? "text-primary" : "text-black font-extrabold"
                          }`}
                        >
                          {n.title}
                        </h5>
                        <p className="text-sm text-muted-foreground">{n.body}</p>
                        <span className="text-xs text-muted-foreground block mt-1 ml-2">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </PopoverContent>
            </Popover>
          </div>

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
