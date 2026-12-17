import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentUser();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center bg-[#050A24] text-[#F8FAFF] px-4 py-12 overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 h-80 w-[560px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(36,123,255,0.35) 0%, rgba(116,75,255,0.22) 50%, transparent 75%)",
        }}
      />

      <div className="relative z-10 w-full max-w-md">
        <div className="flex flex-col items-center text-center mb-8">
          <Link
            href="/"
            className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
          >
            <ScholarFlowLogo variant="full" size="sm" />
          </Link>
        </div>

        <div className="bg-[#101A3D] rounded-2xl border border-[rgba(148,163,184,0.16)] shadow-2xl shadow-black/40 p-7 sm:p-8">
          {children}
        </div>

        <p className="text-center text-xs text-[#7785A8] mt-6">
          ScholarFlow • Learn • Ask • Achieve
        </p>
      </div>
    </div>
  );
}
