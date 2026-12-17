"use client";

import { useState, type ReactNode } from "react";
import { PanelLeftOpen } from "lucide-react";
import DashboardNav from "@/components/dashboard/nav";
import { BrandFooter } from "@/components/ui/brand-footer";

export function DashboardShell({
  userName,
  userEmail,
  children,
}: {
  userName?: string | null;
  userEmail?: string | null;
  children: ReactNode;
}) {
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);

  return (
    <div className="min-h-screen bg-[#050A24] text-[#F8FAFF]">
      <DashboardNav
        userName={userName}
        userEmail={userEmail}
        desktopOpen={desktopSidebarOpen}
        onDesktopToggle={() => setDesktopSidebarOpen((prev) => !prev)}
      />
      <main
        className={`pt-16 lg:pt-0 min-h-screen flex flex-col transition-[padding] duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          desktopSidebarOpen ? "lg:pl-64" : "lg:pl-0"
        }`}
      >
        {!desktopSidebarOpen && (
          <div className="hidden lg:flex items-center px-6 pt-5">
            <button
              type="button"
              onClick={() => setDesktopSidebarOpen(true)}
              aria-label="Open sidebar"
              className="sf-pressable inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#101A3D]/95 backdrop-blur-md border border-[rgba(148,163,184,0.18)] text-xs font-medium text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] hover:border-[#247BFF]/45 shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
            >
              <PanelLeftOpen className="w-4 h-4 text-[#168BFF]" />
              <span>Open Sidebar</span>
            </button>
          </div>
        )}
        <div className="flex-1 p-5 sm:p-6 lg:p-8">{children}</div>
        <div className="px-5 sm:px-6 lg:px-8">
          <BrandFooter />
        </div>
      </main>
    </div>
  );
}
