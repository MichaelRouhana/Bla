"use client";

import { useEffect } from "react";

export default function PushSetup() {
  useEffect(() => {
    if ("serviceWorker" in navigator && "PushManager" in window) {
      const registerAndSubscribe = async () => {
        try {
          await navigator.serviceWorker.register("/sw.js");
          const registration = await navigator.serviceWorker.ready; // ✅ ensures it's active

          console.log("Service Worker registered:", registration);

          const subscription = await registration.pushManager.subscribe({
            userVisibleOnly: true,
            applicationServerKey: urlBase64ToUint8Array(
              process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!
            ),
          });

          await fetch("/api/notifications/subscribe", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(subscription),
          });

          console.log("Subscribed to push notifications:", subscription);
        } catch (err) {
          console.error("Push subscription error:", err);
        }
      };

      registerAndSubscribe();
    }
  }, []);

  return null;
}

// Helper function to convert base64 VAPID key to Uint8Array
function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/\-/g, "+")
    .replace(/_/g, "/");
  const rawData = atob(base64);
  return Uint8Array.from([...rawData].map((char) => char.charCodeAt(0)));
}
