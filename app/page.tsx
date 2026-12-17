import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";
import { BrandFooter } from "@/components/ui/brand-footer";
import {
  FileText,
  MessageSquare,
  FileStack,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

const features = [
  {
    title: "Academic PDF Library",
    description:
      "Upload textbooks, lecture slides, and research papers. Automatically extract, chunk, and index pages for instant search.",
    icon: FileText,
    accent: "text-[#168BFF] bg-[#168BFF]/10 border-[#168BFF]/25",
  },
  {
    title: "Grounded RAG Chat",
    description:
      "Ask complex questions across one document or your entire library with accurate answers and page-level source citations.",
    icon: MessageSquare,
    accent: "text-[#247BFF] bg-[#247BFF]/10 border-[#247BFF]/25",
  },
  {
    title: "Structured Study Notes",
    description:
      "Generate complete overviews, chapter breakdowns, key concepts, definitions, and exam-ready revision sheets.",
    icon: FileStack,
    accent: "text-[#744BFF] bg-[#744BFF]/10 border-[#744BFF]/25",
  },
  {
    title: "Adaptive MCQ Quizzes",
    description:
      "Create difficulty-calibrated practice quizzes from your study materials with instant grading and clear explanations.",
    icon: HelpCircle,
    accent: "text-[#168BFF] bg-[#744BFF]/10 border-[#744BFF]/25",
  },
];

export default async function HomePage() {
  const session = await getCurrentUser();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#050A24] text-[#F8FAFF] overflow-hidden">
      {/* Subtle ambient background accents */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[420px] w-[760px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(36,123,255,0.35) 0%, rgba(116,75,255,0.22) 45%, transparent 72%)",
        }}
      />

      {/* Top header */}
      <header className="relative z-10 border-b border-[rgba(148,163,184,0.16)] bg-[#0B1233]/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg">
            <ScholarFlowLogo variant="sidebar" showTagline={false} />
          </Link>
          <nav className="flex items-center gap-3">
            <Link
              href="/login"
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <main className="relative z-10 flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-16 pb-14 sm:pt-24 sm:pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101A3D] border border-[rgba(148,163,184,0.16)] text-xs font-medium text-[#AAB5D1] mb-8">
            <Sparkles className="w-3.5 h-3.5 text-[#168BFF]" />
            <span>AI-Powered Academic Knowledge Assistant</span>
          </div>

          <div className="flex justify-center mb-8">
            <ScholarFlowLogo variant="full" size="lg" />
          </div>

          <h1 className="mx-auto max-w-3xl text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFF] leading-tight">
            Turn course documents into{" "}
            <span className="sf-gradient-text">clear answers, notes, and mastery</span>
          </h1>

          <p className="mx-auto max-w-2xl mt-5 text-base sm:text-lg text-[#AAB5D1] leading-relaxed">
            Upload your academic PDFs and ask questions grounded directly in your readings,
            generate structured revision notes, and test yourself with AI-crafted quizzes.
          </p>

          <div className="mt-9 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Create Free Account
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/login"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#F8FAFF] bg-[#101A3D] border border-[rgba(148,163,184,0.22)] hover:bg-[#17234A] hover:border-[#247BFF]/40 transition-colors"
            >
              Sign in to Workspace
            </Link>
          </div>

          <div className="mt-6 flex items-center justify-center gap-2 text-xs text-[#7785A8]">
            <ShieldCheck className="w-4 h-4 text-[#247BFF]" />
            <span>Private workspace with citation-backed answers from your own documents</span>
          </div>
        </section>

        {/* Feature grid */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature) => (
              <div key={feature.title} className="sf-card-interactive p-6">
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${feature.accent}`}
                >
                  <feature.icon className="w-5 h-5" />
                </div>
                <h2 className="text-base font-semibold text-[#F8FAFF]">{feature.title}</h2>
                <p className="mt-2 text-sm text-[#AAB5D1] leading-relaxed">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
        <BrandFooter />
      </div>
    </div>
  );
}
