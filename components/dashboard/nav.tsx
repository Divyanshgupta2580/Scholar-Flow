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
} from "lucide-react";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { name: "My Documents", href: "/documents", icon: FileText },
  { name: "AI Assistant", href: "/chat", icon: MessageSquare },
  { name: "Study Notes", href: "/summaries", icon: FileStack },
  { name: "Quiz Generator", href: "/quizzes", icon: HelpCircle },
  { name: "Flashcards", href: "/flashcards", icon: Layers },
  { name: "Study Analytics", href: "/analytics", icon: BarChart3 },
  { name: "Settings", href: "/settings", icon: Settings },
];

export default function DashboardNav({
  userName,
  userEmail,
}: {
  userName?: string | null;
  userEmail?: string | null;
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
      <header className="lg:hidden fixed top-0 inset-x-0 z-40 h-16 bg-[#0B1233]/95 backdrop-blur-md border-b border-[rgba(148,163,184,0.16)] px-4 flex items-center justify-between">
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
          className="p-2 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)] text-[#F8FAFF] hover:bg-[#17234A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#0B1233] border-r border-[rgba(148,163,184,0.16)] transform transition-transform duration-200 lg:translate-x-0 ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col h-full">
          <div className="p-5 border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between">
            <Link
              href="/dashboard"
              onClick={() => setMobileMenuOpen(false)}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg"
            >
              <ScholarFlowLogo variant="sidebar" />
            </Link>
            <button
              type="button"
              aria-label="Close sidebar"
              onClick={() => setMobileMenuOpen(false)}
              className="lg:hidden p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav className="flex-1 p-3.5 space-y-1 overflow-y-auto">
            {navigation.map((item) => {
              const isActive =
                pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] ${
                    isActive
                      ? "sf-gradient-brand text-[#F8FAFF] shadow-sm shadow-[#247BFF]/25"
                      : "text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
                  }`}
                >
                  <item.icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? "text-[#F8FAFF]" : "text-[#7785A8]"
                    }`}
                  />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>

          <div className="p-3.5 border-t border-[rgba(148,163,184,0.16)] space-y-2.5">
            <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)]">
              <div className="w-9 h-9 rounded-lg sf-gradient-brand flex items-center justify-center text-sm font-bold text-[#F8FAFF] shrink-0">
                {initials}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-[#F8FAFF] truncate">
                  {userName || "Scholar"}
                </p>
                <p className="text-xs text-[#7785A8] truncate">{userEmail}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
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
