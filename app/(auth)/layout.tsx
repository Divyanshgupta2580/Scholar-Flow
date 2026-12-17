import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft, BookOpen, BrainCircuit, Sparkles, ShieldCheck } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";
import { BlurText } from "@/components/react-bits/blur-text";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { AnimatedContent } from "@/components/react-bits/animated-content";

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
    <div className="relative min-h-screen bg-[#050A24] text-[#F8FAFF] overflow-hidden">
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/3 h-[500px] w-[760px] rounded-full opacity-25 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(36,123,255,0.36) 0%, rgba(116,75,255,0.22) 48%, transparent 72%)",
        }}
      />

      <div className="relative z-10 mx-auto min-h-screen max-w-7xl grid lg:grid-cols-12 items-stretch px-4 sm:px-6 lg:px-8 py-6 lg:py-10 gap-6 lg:gap-10">
        {/* Left Visual Showcase Panel */}
        <section className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-[rgba(148,163,184,0.18)] bg-[#0B1233] shadow-[0_24px_64px_-24px_rgba(22,139,255,0.32)] flex flex-col justify-between min-h-[280px] sm:min-h-[340px] lg:min-h-[680px]">
          <Image
            src="/images/scholarflow-auth-visual.jpg"
            alt="ScholarFlow 3D academic knowledge illustration"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover object-center opacity-85"
          />

          {/* Layered gradient scrims for crisp readability */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A24] via-[#050A24]/45 to-[#050A24]/70"
          />

          {/* Top Bar */}
          <div className="relative z-10 p-6 sm:p-8 flex items-center justify-between gap-4">
            <Link
              href="/"
              className="inline-flex rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF]"
            >
              <ScholarFlowLogo variant="sidebar" showTagline={false} />
            </Link>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#101A3D]/85 backdrop-blur-md border border-[#247BFF]/30 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5 text-[#168BFF]" />
              <ShinyText>AI Study Workspace</ShinyText>
            </span>
          </div>

          {/* Bottom Editorial Overlay */}
          <div className="relative z-10 p-6 sm:p-8 space-y-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFF] leading-tight">
                <BlurText
                  text="Learn deeper. Ask smarter."
                  className="justify-start"
                  delay={35}
                />{" "}
                <BlurText
                  text="Achieve mastery."
                  className="justify-start"
                  wordClassName="sf-gradient-text"
                  delay={45}
                />
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#AAB5D1] max-w-md leading-relaxed">
                Your private academic hub for citation-backed RAG chat, structured study notes,
                quizzes, and spaced-repetition flashcards.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#101A3D]/85 backdrop-blur-md border border-[rgba(148,163,184,0.2)] text-xs font-medium text-[#F8FAFF]">
                <BookOpen className="w-3.5 h-3.5 text-[#168BFF]" />
                Page-Cited PDFs
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#101A3D]/85 backdrop-blur-md border border-[rgba(148,163,184,0.2)] text-xs font-medium text-[#F8FAFF]">
                <BrainCircuit className="w-3.5 h-3.5 text-[#744BFF]" />
                SM-2 Flashcards
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#101A3D]/85 backdrop-blur-md border border-[rgba(148,163,184,0.2)] text-xs font-medium text-[#F8FAFF]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#247BFF]" />
                Private Workspace
              </span>
            </div>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="lg:col-span-6 flex flex-col justify-center">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-5 flex items-center justify-between">
              <Link
                href="/"
                className="sf-pressable inline-flex items-center gap-1.5 text-xs font-medium text-[#AAB5D1] hover:text-[#F8FAFF] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg px-2 py-1 -ml-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back to home
              </Link>
              <span className="text-xs text-[#7785A8]">ScholarFlow • Learn • Ask • Achieve</span>
            </div>

            <AnimatedContent delay={40} distance={12}>
              <div className="bg-[#101A3D]/95 backdrop-blur-xl rounded-2xl border border-[rgba(148,163,184,0.18)] shadow-2xl shadow-black/45 p-7 sm:p-8">
                {children}
              </div>
            </AnimatedContent>
          </div>
        </section>
      </div>
    </div>
  );
}
