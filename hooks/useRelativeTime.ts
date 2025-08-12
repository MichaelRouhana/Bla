"use client";

import { useEffect, useMemo, useRef, useState } from "react";

function formatAbsolute(date: Date): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    // Fallback
    const pad = (n: number) => String(n).padStart(2, "0");
    const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    return `${months[date.getMonth()]} ${date.getDate()}, ${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }
}

function manualRelative(secondsDiff: number): string {
  const abs = Math.abs(secondsDiff);
  if (abs < 10) return "just now";
  if (abs < 60) return `${Math.floor(abs)} seconds ago`;
  const minutes = Math.floor(abs / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  return ""; // caller will fall back to absolute
}

function formatRelative(date: Date): string {
  const now = new Date();
  const seconds = (now.getTime() - date.getTime()) / 1000;

  // Rules
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${Math.floor(seconds)} seconds ago`;
  if (seconds < 3600) {
    const minutes = Math.floor(seconds / 60);
    if (typeof (Intl as any).RelativeTimeFormat === "function") {
      const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
      return rtf.format(-minutes, "minute");
    }
    return manualRelative(seconds);
  }
  if (seconds < 86400) {
    const hours = Math.floor(seconds / 3600);
    if (typeof (Intl as any).RelativeTimeFormat === "function") {
      const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
      return rtf.format(-hours, "hour");
    }
    return manualRelative(seconds);
  }
  // >= 24h → absolute
  return formatAbsolute(date);
}

export default function useRelativeTime(dateISO: string): { label: string; tooltip: string } {
  const date = useMemo(() => new Date(dateISO), [dateISO]);
  const [label, setLabel] = useState<string>(() => formatAbsolute(date));
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function schedule() {
      const now = Date.now();
      const elapsed = now - date.getTime();
      const nextDelay = elapsed < 60_000 ? 1000 : 60_000; // update every sec for first minute, then every 60s
      timerRef.current = setTimeout(() => {
        setLabel(formatRelative(date));
        schedule();
      }, nextDelay);
    }

    // Initial compute immediately on mount (client-only enhancement)
    setLabel(formatRelative(date));
    schedule();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [date]);

  const tooltip = formatAbsolute(date);
  return { label, tooltip };
}

