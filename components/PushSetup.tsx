"use client";
import { useSession } from "next-auth/react";
import { useEffect } from "react";

const VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!;

export default function PushSetup() {
  const { data: session } = useSession();
  useEffect(() => {
    if (!VAPID_KEY || !session?.user || typeof window === "undefined") {
      return;
    }

    const registerAndSubscribe = async () => {
      try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          console.warn("Notification permission denied");
          return;
        }

        await navigator.serviceWorker.register("/sw.js");
        const registration = await navigator.serviceWorker.ready;

        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(VAPID_KEY),
        });

        const res = await fetch("/api/notifications/subscribe", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(subscription),
        });

        if (!res.ok) {
          throw new Error("Failed to store push subscription");
        }

        console.log("Push subscribed:", subscription);
      } catch (err) {
        console.error("Push subscription error:", err);
      }
    };

    registerAndSubscribe();
  }, [session?.user]);

  return null;
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}
