"use client";

import React from "react";
import { SessionProvider } from "next-auth/react";
import AuthContext from "@/context/AuthContext";
import { ThemeProvider } from "@/components/theme-provider";
import { HeaderValueProvider } from "@/context/HeaderValueContext";
import { DrawerProvider } from "@/context/DrawerContext";
import { ToastProvider } from "@/components/ui/sonner";
import { LayoutShell } from "./LayoutShell"; 

export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <AuthContext>
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <HeaderValueProvider>
            <DrawerProvider defaultOpen={true}>
              <ToastProvider>
                <LayoutShell>{children}</LayoutShell>
              </ToastProvider>
            </DrawerProvider>
          </HeaderValueProvider>
        </ThemeProvider>
      </AuthContext>
    </SessionProvider>
  );
}
