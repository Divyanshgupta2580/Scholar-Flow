import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { ScholarFlowLogo } from "@/components/brand/scholarflow-logo";
import { BrandFooter } from "@/components/ui/brand-footer";
import { KnowledgeConstellation } from "@/components/three/knowledge-constellation";
import { BlurText } from "@/components/react-bits/blur-text";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { SpotlightCard } from "@/components/react-bits/spotlight-card";
import { TiltedCard } from "@/components/react-bits/tilted-card";
import { AnimatedContent } from "@/components/react-bits/animated-content";
import {
  FileText,
  MessageSquare,
  FileStack,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Sparkles,
  Layers,
  BarChart3,
} from "lucide-react";

const features = [
  {
    title: "Academic PDF Library",
    description:
      "Upload textbooks, lecture slides, and research papers. Automatically extract, chunk, and index pages for instant search.",
    icon: FileText,
    accent: "text-[#168BFF] bg-[#168BFF]/10 border-[#168BFF]/25",
    spotlight: "rgba(22, 139, 255, 0.18)",
  },
  {
    title: "Grounded RAG Chat",
    description:
      "Ask complex questions across one document or your entire library with accurate answers and page-level source citations.",
    icon: MessageSquare,
    accent: "text-[#247BFF] bg-[#247BFF]/10 border-[#247BFF]/25",
    spotlight: "rgba(36, 123, 255, 0.18)",
  },
  {
    title: "Structured Study Notes",
    description:
      "Generate complete overviews, chapter breakdowns, key concepts, definitions, and exam-ready revision sheets.",
    icon: FileStack,
    accent: "text-[#744BFF] bg-[#744BFF]/10 border-[#744BFF]/25",
    spotlight: "rgba(116, 75, 255, 0.18)",
  },
  {
    title: "Quizzes, Flashcards & Analytics",
    description:
      "Test yourself with AI MCQs, master recall with SM-2 spaced repetition flashcards, and track real study progress.",
    icon: HelpCircle,
    accent: "text-[#168BFF] bg-[#744BFF]/10 border-[#744BFF]/25",
    spotlight: "rgba(22, 139, 255, 0.18)",
  },
];

export default async function HomePage() {
  const session = await getCurrentUser();

  if (session) {
    redirect("/dashboard");
  }

  return (
    <div className="relative min-h-screen flex flex-col bg-[#050A24] text-[#F8FAFF] overflow-hidden">
      {/* Subtle ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 -translate-x-1/2 h-[480px] w-[860px] rounded-full opacity-30 blur-3xl"
        style={{
          background:
            "radial-gradient(circle, rgba(36,123,255,0.38) 0%, rgba(116,75,255,0.24) 45%, transparent 72%)",
        }}
      />

      {/* Top header */}
      <header className="relative z-20 border-b border-[rgba(148,163,184,0.16)] bg-[#0B1233]/80 backdrop-blur-xl">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link
            href="/"
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#247BFF] rounded-lg"
          >
            <ScholarFlowLogo variant="sidebar" showTagline={false} />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              href="/login"
              className="sf-pressable whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] transition-colors"
            >
              Sign in
            </Link>
            <Link
              href="/register"
              className="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-sm font-medium text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero with interactive Three.js 3D Knowledge Constellation */}
      <main className="relative z-10 flex-1">
        <section className="relative mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 min-w-0 text-center lg:text-left">
              <AnimatedContent delay={0} distance={10}>
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#101A3D]/90 border border-[#247BFF]/30 text-xs font-medium mb-6 shadow-[0_0_24px_-8px_rgba(22,139,255,0.45)]">
                  <Sparkles className="w-3.5 h-3.5 text-[#168BFF]" />
                  <ShinyText>AI-Powered Academic Knowledge Workspace</ShinyText>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={60} distance={12}>
                <div className="flex justify-center lg:justify-start mb-6">
                  <ScholarFlowLogo variant="full" size="lg" />
                </div>
              </AnimatedContent>

              <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFF] leading-[1.12]">
                <BlurText
                  text="Turn course documents into"
                  className="justify-center lg:justify-start"
                  delay={35}
                />{" "}
                <BlurText
                  text="clear answers, notes, and mastery"
                  className="justify-center lg:justify-start"
                  wordClassName="sf-gradient-text"
                  delay={45}
                />
              </h1>

              <AnimatedContent delay={180} distance={12}>
                <p className="mx-auto lg:mx-0 max-w-2xl mt-5 text-base sm:text-lg text-[#AAB5D1] leading-relaxed">
                  Upload your academic PDFs and ask questions grounded directly in your readings,
                  generate structured revision notes, and master concepts with spaced repetition.
                </p>
              </AnimatedContent>

              <AnimatedContent delay={240} distance={12}>
                <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <Link
                    href="/register"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
                  >
                    Create Free Account
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  <Link
                    href="/login"
                    className="sf-pressable w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-[#F8FAFF] bg-[#101A3D] border border-[rgba(148,163,184,0.22)] hover:bg-[#17234A] hover:border-[#247BFF]/45 transition-colors"
                  >
                    Sign in to Workspace
                  </Link>
                </div>
              </AnimatedContent>

              <AnimatedContent delay={300} distance={10}>
                <div className="mt-6 flex flex-wrap items-center justify-center lg:justify-start gap-4 text-xs text-[#7785A8]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#247BFF]" />
                    Citation-backed RAG answers
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="w-4 h-4 text-[#744BFF]" />
                    SM-2 spaced repetition
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BarChart3 className="w-4 h-4 text-[#168BFF]" />
                    Real study analytics
                  </span>
                </div>
              </AnimatedContent>
            </div>

            {/* 3D Interactive Three.js Constellation Showcase */}
            <div className="lg:col-span-5 min-w-0 flex justify-center">
              <TiltedCard maxTilt={5} className="w-full max-w-[420px]">
                <div className="relative aspect-square w-full rounded-3xl bg-[#0B1233]/85 border border-[rgba(148,163,184,0.2)] shadow-[0_24px_60px_-20px_rgba(22,139,255,0.35)] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 opacity-60"
                    style={{
                      background:
                        "radial-gradient(circle at 50% 45%, rgba(36,123,255,0.18), rgba(116,75,255,0.12) 45%, transparent 75%)",
                    }}
                  />
                  <KnowledgeConstellation variant="hero" className="w-full h-full" />
                  <div className="pointer-events-none absolute inset-x-4 bottom-4 flex items-center justify-between px-3.5 py-2 rounded-xl bg-[#050A24]/80 backdrop-blur-md border border-[rgba(148,163,184,0.16)] text-xs">
                    <span className="text-[#AAB5D1] font-medium">3D Knowledge Graph</span>
                    <span className="text-[#168BFF] font-semibold">Learn • Ask • Achieve</span>
                  </div>
                </div>
              </TiltedCard>
            </div>
          </div>
        </section>

        {/* Feature grid with React Bits SpotlightCard & TiltedCard */}
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-20">
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((feature, index) => (
              <AnimatedContent key={feature.title} delay={index * 70} distance={16}>
                <TiltedCard maxTilt={4} className="h-full">
                  <SpotlightCard spotlightColor={feature.spotlight} className="h-full p-6">
                    <div
                      className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${feature.accent}`}
                    >
                      <feature.icon className="w-5 h-5" />
                    </div>
                    <h2 className="text-base font-semibold text-[#F8FAFF]">{feature.title}</h2>
                    <p className="mt-2 text-sm text-[#AAB5D1] leading-relaxed">
                      {feature.description}
                    </p>
                  </SpotlightCard>
                </TiltedCard>
              </AnimatedContent>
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
