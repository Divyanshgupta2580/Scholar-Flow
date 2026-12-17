"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  FileText,
  MessageSquare,
  FileStack,
  HelpCircle,
  Layers,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  PanelLeftClose,
} from "lucide-react";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";

const navigationGroups = [
  {
    label: "Workspace",
    items: [
      { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
      { name: "My Documents", href: "/documents", icon: FileText },
    ],
  },
  {
    label: "Study Studio",
    items: [
      { name: "AI Assistant", href: "/chat", icon: MessageSquare },
      { name: "Study Notes", href: "/summaries", icon: FileStack },
      { name: "Quiz Generator", href: "/quizzes", icon: HelpCircle },
      { name: "Flashcards", href: "/flashcards", icon: Layers },
    ],
  },
  {
    label: "Insights & Account",
    items: [
      { name: "Study Analytics", href: "/analytics", icon: BarChart3 },
      { name: "Settings", href: "/settings", icon: Settings },
    ],
  },
];

export default function DashboardNav({
  userName,
  userEmail,
  desktopOpen = true,
  onDesktopToggle,
}: {
  userName?: string | null;
  userEmail?: string | null;
  desktopOpen?: boolean;
  onDesktopToggle?: () => void;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const initials = (userName || userEmail || "S")
    .trim()
    .charAt(0)
    .toUpperCase();

  return (
    <>
      {/* Mobile top header bar */}
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[#0B1233]/90 backdrop-blur-xl border-b border-[rgba(148,163,184,0.16)] px-4 flex items-center justify-between">
        <Link
          href="/dashboard"
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg"
        >
          <ScholarFlowLogo variant="sidebar" showTagline={false} />
        </Link>
        <button
          type="button"
          aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={mobileMenuOpen}
          className="sf-pressable p-2 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.18)] text-[#F8FAFF] hover:bg-[#17234A] hover:border-[#247BFF]/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1233]/95 backdrop-blur-xl border-r border-[rgba(148,163,184,0.16)] shadow-[4px_0_32px_-16px_rgba(5,10,36,0.9)] transform transition-transform duration-250 ease-[cubic-bezier(0.32,0.72,0,1)] ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        } ${desktopOpen ? "lg:translate-x-0" : "lg:-translate-x-full"}`}
      >
        {/* Subtle top-edge radial accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 opacity-30"
          style={{
            background:
              "radial-gradient(220px circle at 25% 0%, rgba(22,139,255,0.22), transparent 70%)",
          }}
        />

        <div className="relative flex flex-col h-full">
          {/* Header with Logo & Collapse Trigger */}
          <div className="px-4 py-4 border-b border-[rgba(148,163,184,0.14)] flex items-center justify-between gap-2">
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg min-w-0"
            >
              <ScholarFlowLogo variant="sidebar" />
            </Link>
            <button
              type="button"
              aria-label="Close mobile sidebar"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden sf-pressable p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] border border-transparent hover:border-[rgba(148,163,184,0.16)] transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
            {onDesktopToggle && (
              <button
                type="button"
                aria-label="Close sidebar"
                title="Close sidebar"
                onClick={onDesktopToggle}
                className="hidden lg:inline-flex sf-pressable p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] border border-transparent hover:border-[rgba(148,163,184,0.18)] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Grouped Navigation */}
          <nav className="flex-1 px-3 py-4 space-y-5 overflow-y-auto">
            {navigationGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-[#7785A8]">
                  {group.label}
                </p>
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.href || pathname.startsWith(item.href + "/");
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`group relative flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] ${
                        isActive
                          ? "bg-[#17234A]/95 text-[#F8FAFF] border border-[#247BFF]/35 shadow-[0_6px_18px_-10px_rgba(36,123,255,0.65)]"
                          : "text-[#AAB5D1] border border-transparent hover:text-[#F8FAFF] hover:bg-[#101A3D]/90 hover:border-[rgba(148,163,184,0.14)]"
                      }`}
                    >
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full sf-gradient-brand"
                        />
                      )}
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${
                          isActive
                            ? "bg-[#247BFF]/20 text-[#168BFF]"
                            : "bg-[#101A3D]/80 text-[#7785A8] group-hover:text-[#AAB5D1] group-hover:bg-[#17234A]"
                        }`}
                      >
                        <item.icon className="w-4 h-4" />
                      </span>
                      <span className="truncate">{item.name}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Footer Profile & Sign Out */}
          <div className="p-3.5 border-t border-[rgba(148,163,184,0.14)] bg-[#080E2B]/60 space-y-2">
            <Link
              href="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#101A3D]/90 border border-[rgba(148,163,184,0.16)] hover:border-[#247BFF]/35 hover:bg-[#17234A]/80 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
            >
              <div className="relative w-9 h-9 rounded-lg sf-gradient-brand flex items-center justify-center text-sm font-bold text-[#F8FAFF] shrink-0 shadow-sm shadow-[#247BFF]/30">
                {initials}
                <span
                  aria-hidden="true"
                  className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#101A3D]"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#F8FAFF] truncate">
                  {userName || "Scholar"}
                </p>
                <p className="text-xs text-[#7785A8] truncate">{userEmail}</p>
              </div>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="sf-pressable w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] border border-transparent hover:border-[rgba(148,163,184,0.14)] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
            >
              <LogOut className="w-4 h-4 text-[#7785A8]" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </aside>

      {mounted && mobileMenuOpen && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[#050A24]/75 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
    </>
  );
}
