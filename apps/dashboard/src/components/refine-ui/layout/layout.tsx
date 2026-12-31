"use client";

import { Cinema } from "@/components/Cinema";
import { Header } from "@/components/refine-ui/layout/header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import type { PropsWithChildren } from "react";
import { useLocation } from "react-router";
import { Sidebar } from "./sidebar";

export function Layout({ children }: PropsWithChildren) {
  const { pathname } = useLocation();

  return (
    <SidebarProvider>
      <Sidebar />
      <SidebarInset>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div
            className="sticky top-0 overflow-hidden bg-[#050c17]"
            style={{
              height: "100dvh",
              maskImage: "linear-gradient(transparent 8%, #0003 28%, #000b 60%, black)",
              opacity: pathname === "/" ? 0.9 : 0.18,
            }}
          >
            <Cinema backdrop />
          </div>
        </div>
        <Header />
        <main
          className={cn(
            "@container/main",
            "container",
            "mx-auto",
            "relative",
            "w-full",
            "min-w-0",
            "flex",
            "flex-col",
            "flex-1",
            "px-2",
            "pt-4",
            "md:p-4",
            "lg:px-6",
            "lg:pt-6"
          )}
        >
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

Layout.displayName = "Layout";
