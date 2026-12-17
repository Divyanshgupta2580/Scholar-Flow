"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  MessageSquare,
  FileStack,
  HelpCircle,
  Plus,
  Brain,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { KnowledgeConstellation } from "@/components/three/knowledge-constellation";
import { SpotlightCard } from "@/components/react-bits/spotlight-card";
import { ShinyText } from "@/components/react-bits/shiny-text";
import { AnimatedContent } from "@/components/react-bits/animated-content";

interface Document {
  id: string;
  title: string;
  fileName: string;
  fileSize: number;
  pageCount: number;
  subject: string | null;
  processingStatus: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
}

interface Quiz {
  id: string;
  title: string;
  difficulty: string;
  createdAt: string;
}

interface Stats {
  totalDocuments: number;
  recentDocuments: Document[];
  recentConversations: Conversation[];
  recentQuizzes: Quiz[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard")
      .then((res) => res.json())
      .then((data) => {
        if (data.stats) {
          setStats(data.stats);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25";
      case "processing":
        return "bg-amber-500/15 text-amber-300 border border-amber-500/25";
      case "failed":
        return "bg-red-500/15 text-red-300 border border-red-500/25";
      default:
        return "bg-[#17234A] text-[#AAB5D1] border border-[rgba(148,163,184,0.16)]";
    }
  };

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 rounded-2xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)]" />
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div
              key={i}
              className="h-28 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)]"
            />
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)]" />
          <div className="h-72 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)]" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-[#101A3D] border border-[rgba(148,163,184,0.16)] p-6 sm:p-7 shadow-[0_18px_42px_-24px_rgba(22,139,255,0.35)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-25 blur-3xl"
          style={{
            background: "linear-gradient(135deg, #168BFF 0%, #744BFF 100%)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute right-6 top-1/2 -translate-y-1/2 w-44 h-44 opacity-55"
        >
          <KnowledgeConstellation variant="ambient" className="w-full h-full" />
        </div>
        <div className="relative flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#168BFF] mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <ShinyText>ScholarFlow Workspace</ShinyText>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
              Welcome back
            </h1>
            <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
              Learn • Ask • Achieve — your documents, study notes, and AI assistant in one place.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/documents"
              className="sf-pressable inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#F8FAFF] bg-[#17234A] border border-[rgba(148,163,184,0.2)] hover:border-[#247BFF]/50 transition-colors"
            >
              <Plus className="w-4 h-4 text-[#168BFF]" />
              Upload PDF
            </Link>
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
            >
              <MessageSquare className="w-4 h-4" />
              Ask ScholarFlow
            </Link>
          </div>
        </div>
      </section>

      {/* Stat Cards */}
      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
        <AnimatedContent delay={0} distance={12}>
          <Link href="/documents" className="block sf-pressable">
            <SpotlightCard spotlightColor="rgba(36, 123, 255, 0.18)" className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#AAB5D1]">Total Documents</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1">
                    {stats?.totalDocuments ?? 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#247BFF]/15 border border-[#247BFF]/30 rounded-xl flex items-center justify-center">
                  <FileText className="w-6 h-6 text-[#247BFF]" />
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </AnimatedContent>

        <AnimatedContent delay={50} distance={12}>
          <Link href="/chat" className="block sf-pressable">
            <SpotlightCard spotlightColor="rgba(22, 139, 255, 0.18)" className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#AAB5D1]">AI Conversations</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1">
                    {stats?.recentConversations.length ?? 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#168BFF]/15 border border-[#168BFF]/30 rounded-xl flex items-center justify-center">
                  <MessageSquare className="w-6 h-6 text-[#168BFF]" />
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </AnimatedContent>

        <AnimatedContent delay={100} distance={12}>
          <Link href="/summaries" className="block sf-pressable">
            <SpotlightCard spotlightColor="rgba(116, 75, 255, 0.18)" className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#AAB5D1]">Study Notes</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1">
                    {stats?.recentQuizzes.length ?? 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#247BFF]/15 border border-[#744BFF]/30 rounded-xl flex items-center justify-center">
                  <FileStack className="w-6 h-6 text-[#168BFF]" />
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </AnimatedContent>

        <AnimatedContent delay={150} distance={12}>
          <Link href="/quizzes" className="block sf-pressable">
            <SpotlightCard spotlightColor="rgba(116, 75, 255, 0.2)" className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-[#AAB5D1]">Quizzes Created</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1">
                    {stats?.recentQuizzes.length ?? 0}
                  </p>
                </div>
                <div className="w-12 h-12 bg-[#744BFF]/15 border border-[#744BFF]/30 rounded-xl flex items-center justify-center">
                  <HelpCircle className="w-6 h-6 text-[#744BFF]" />
                </div>
              </div>
            </SpotlightCard>
          </Link>
        </AnimatedContent>
      </div>

      {/* Recent Documents & Conversations */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="sf-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F8FAFF] flex items-center gap-2.5">
              <FileText className="w-5 h-5 text-[#168BFF]" />
              Recent Documents
            </h2>
            <Link
              href="/documents"
              className="text-sm text-[#168BFF] hover:text-[#247BFF] flex items-center gap-1 font-medium transition-colors"
            >
              View all <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {stats?.recentDocuments.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-6 h-6 text-[#7785A8]" />
                </div>
                <p className="text-sm font-medium text-[#F8FAFF]">No documents yet</p>
                <p className="text-xs text-[#7785A8] mt-1">
                  Upload course PDFs to start asking questions
                </p>
                <Link
                  href="/documents"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Upload your first document
                </Link>
              </div>
            ) : (
              stats?.recentDocuments.map((doc) => (
                <Link
                  key={doc.id}
                  href={`/chat?documentId=${doc.id}`}
                  className="block p-4 hover:bg-[#17234A]/70 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#F8FAFF] truncate">
                        {doc.title}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB5D1] mt-1.5">
                        <span>{doc.pageCount} pages</span>
                        <span className="text-[#7785A8]">•</span>
                        <span>{formatFileSize(doc.fileSize)}</span>
                        {doc.subject && (
                          <>
                            <span className="text-[#7785A8]">•</span>
                            <span className="px-2 py-0.5 bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25 rounded-md">
                              {doc.subject}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 shrink-0">
                      <span
                        className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${getStatusColor(doc.processingStatus)}`}
                      >
                        {doc.processingStatus}
                      </span>
                      <span className="text-xs text-[#7785A8]">
                        {formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        <div className="sf-card overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#F8FAFF] flex items-center gap-2.5">
              <MessageSquare className="w-5 h-5 text-[#744BFF]" />
              Recent Conversations
            </h2>
            <Link
              href="/chat"
              className="text-sm text-[#168BFF] hover:text-[#247BFF] flex items-center gap-1 font-medium transition-colors"
            >
              Open chat <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {stats?.recentConversations.length === 0 ? (
              <div className="p-10 text-center">
                <div className="w-12 h-12 rounded-xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-3">
                  <MessageSquare className="w-6 h-6 text-[#7785A8]" />
                </div>
                <p className="text-sm font-medium text-[#F8FAFF]">No conversations yet</p>
                <p className="text-xs text-[#7785A8] mt-1">
                  Ask ScholarFlow anything about your uploaded materials
                </p>
                <Link
                  href="/chat"
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
                >
                  Start a new chat
                </Link>
              </div>
            ) : (
              stats?.recentConversations.map((conv) => (
                <Link
                  key={conv.id}
                  href={`/chat?conversationId=${conv.id}`}
                  className="block p-4 hover:bg-[#17234A]/70 transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-[#F8FAFF] truncate">
                        {conv.title}
                      </p>
                      <p className="text-xs text-[#7785A8] mt-1">
                        {formatDistanceToNow(new Date(conv.updatedAt), { addSuffix: true })}
                      </p>
                    </div>
                    <MessageSquare className="w-4 h-4 text-[#7785A8] shrink-0" />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="sf-card p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-[#F8FAFF] mb-4 flex items-center gap-2.5">
          <Brain className="w-5 h-5 text-[#247BFF]" />
          Quick Actions
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href="/documents"
            className="p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl hover:bg-[#17234A] hover:border-[#247BFF]/45 transition-all group"
          >
            <div className="w-10 h-10 bg-[#247BFF]/15 border border-[#247BFF]/25 rounded-lg flex items-center justify-center mb-3 group-hover:bg-[#247BFF]/25 transition-colors">
              <FileText className="w-5 h-5 text-[#247BFF]" />
            </div>
            <h3 className="font-medium text-[#F8FAFF]">Upload Document</h3>
            <p className="text-sm text-[#AAB5D1] mt-1">
              Add PDFs for AI analysis
            </p>
          </Link>

          <Link
            href="/chat"
            className="p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl hover:bg-[#17234A] hover:border-[#168BFF]/45 transition-all group"
          >
            <div className="w-10 h-10 bg-[#168BFF]/15 border border-[#168BFF]/25 rounded-lg flex items-center justify-center mb-3 group-hover:bg-[#168BFF]/25 transition-colors">
              <MessageSquare className="w-5 h-5 text-[#168BFF]" />
            </div>
            <h3 className="font-medium text-[#F8FAFF]">Ask AI Assistant</h3>
            <p className="text-sm text-[#AAB5D1] mt-1">
              Chat with grounded citations
            </p>
          </Link>

          <Link
            href="/summaries"
            className="p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl hover:bg-[#17234A] hover:border-[#247BFF]/45 transition-all group"
          >
            <div className="w-10 h-10 bg-[#247BFF]/15 border border-[#744BFF]/25 rounded-lg flex items-center justify-center mb-3 group-hover:bg-[#247BFF]/25 transition-colors">
              <FileStack className="w-5 h-5 text-[#168BFF]" />
            </div>
            <h3 className="font-medium text-[#F8FAFF]">Generate Summary</h3>
            <p className="text-sm text-[#AAB5D1] mt-1">
              Create structured study notes
            </p>
          </Link>

          <Link
            href="/quizzes"
            className="p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl hover:bg-[#17234A] hover:border-[#744BFF]/45 transition-all group"
          >
            <div className="w-10 h-10 bg-[#744BFF]/15 border border-[#744BFF]/25 rounded-lg flex items-center justify-center mb-3 group-hover:bg-[#744BFF]/25 transition-colors">
              <HelpCircle className="w-5 h-5 text-[#744BFF]" />
            </div>
            <h3 className="font-medium text-[#F8FAFF]">Create Quiz</h3>
            <p className="text-sm text-[#AAB5D1] mt-1">
              Test your mastery with MCQs
            </p>
          </Link>
        </div>
      </div>
    </div>
  );
}
