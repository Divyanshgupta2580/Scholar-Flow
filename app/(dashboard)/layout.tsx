import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import DashboardNav from "@/components/dashboard/nav";
import { BrandFooter } from "@/components/ui/brand-footer";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentUser();

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-[#050A24] text-[#F8FAFF]">
      <DashboardNav userName={session.name} userEmail={session.email} />
      <main className="lg:pl-64 pt-16 lg:pt-0 min-h-screen flex flex-col">
        <div className="flex-1 p-5 sm:p-6 lg:p-8">{children}</div>
        <div className="px-5 sm:px-6 lg:px-8">
          <BrandFooter />
        </div>
      </main>
    </div>
  );
}
