"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  BarChart3,
  CheckCircle2,
  Clock,
  Target,
  Layers,
  AlertTriangle,
  ArrowRight,
  Loader2,
  AlertCircle,
  Sparkles,
  BookOpen,
} from "lucide-react";
import type { DateRangeKey, StudyAnalyticsReport } from "@/lib/analytics";

const RANGE_OPTIONS: { value: DateRangeKey; label: string }[] = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
];

export default function AnalyticsPage() {
  const [range, setRange] = useState<DateRangeKey>("30d");
  const [analytics, setAnalytics] = useState<StudyAnalyticsReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAnalytics = useCallback(async (selectedRange: DateRangeKey) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/analytics?range=${selectedRange}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to load analytics");
        return;
      }
      setAnalytics(data.analytics);
    } catch {
      setError("Unable to load study analytics. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics(range);
  }, [range, fetchAnalytics]);

  const maxDailyTotal = analytics
    ? Math.max(1, ...analytics.learningActivity.map((d) => d.totalEvents))
    : 1;

  const getHeatmapColor = (count: number) => {
    if (count === 0) return "bg-[#0B1233] border-[rgba(148,163,184,0.14)]";
    if (count === 1) return "bg-[#168BFF]/25 border-[#168BFF]/40";
    if (count <= 3) return "bg-[#247BFF]/55 border-[#247BFF]/60";
    return "bg-[#744BFF]/75 border-[#744BFF]/80";
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#168BFF] mb-1.5">
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Study Analytics</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
            Your Learning Journey
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
            Understand your progress. Improve every day.
          </p>
        </div>

        <div
          role="group"
          aria-label="Date range selector"
          className="inline-flex p-1 rounded-xl bg-[#0B1233] border border-[rgba(148,163,184,0.16)] self-start sm:self-auto"
        >
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                range === opt.value
                  ? "sf-gradient-brand text-[#F8FAFF]"
                  : "text-[#AAB5D1] hover:text-[#F8FAFF]"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="sf-card p-14 text-center">
          <Loader2 className="w-8 h-8 text-[#247BFF] animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#AAB5D1]">Calculating your real study metrics...</p>
        </div>
      ) : error ? (
        <div className="sf-card p-8 text-center">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-[#F8FAFF]">{error}</p>
          <button
            type="button"
            onClick={() => fetchAnalytics(range)}
            className="mt-4 px-4 py-2 rounded-xl text-xs font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
          >
            Retry
          </button>
        </div>
      ) : analytics ? (
        <>
          {/* Overview Banner */}
          <div className="sf-card p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 bg-[#0B1233]">
            <div className="flex flex-wrap items-center gap-6 text-sm">
              <div>
                <span className="text-[#7785A8] text-xs block">Reviews in range</span>
                <span className="font-semibold text-[#F8FAFF]">
                  {analytics.overview.totalReviewsInRange}
                </span>
              </div>
              <div className="h-7 w-px bg-[rgba(148,163,184,0.16)]" />
              <div>
                <span className="text-[#7785A8] text-xs block">Quiz attempts</span>
                <span className="font-semibold text-[#F8FAFF]">
                  {analytics.overview.totalQuizAttemptsInRange}
                </span>
              </div>
              <div className="h-7 w-px bg-[rgba(148,163,184,0.16)]" />
              <div>
                <span className="text-[#7785A8] text-xs block">Total flashcards</span>
                <span className="font-semibold text-[#F8FAFF]">
                  {analytics.overview.totalCards}
                </span>
              </div>
            </div>
            <Link
              href="/flashcards?bucket=due_today"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Study Due Cards
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {/* 4 Stat Cards */}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sf-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#AAB5D1]">Study Sessions</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1.5">
                    {analytics.overview.studySessions}
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">
                    Flashcard &amp; quiz sessions
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#247BFF]/15 border border-[#247BFF]/30 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-[#247BFF]" />
                </div>
              </div>
            </div>

            <div className="sf-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#AAB5D1]">Topics Completed</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1.5">
                    {analytics.overview.topicsCompleted}
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">
                    Mastered cards or ≥70% quiz
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#168BFF]/15 border border-[#168BFF]/30 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-[#168BFF]" />
                </div>
              </div>
            </div>

            <div className="sf-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#AAB5D1]">Quiz Accuracy</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1.5">
                    {analytics.overview.quizAccuracy !== null
                      ? `${analytics.overview.quizAccuracy}%`
                      : "—"}
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">
                    {analytics.overview.totalQuizAttemptsInRange > 0
                      ? `Across ${analytics.overview.totalQuizAttemptsInRange} attempt(s)`
                      : "No completed quizzes yet"}
                  </p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#744BFF]/15 border border-[#744BFF]/30 flex items-center justify-center">
                  <Target className="w-5 h-5 text-[#744BFF]" />
                </div>
              </div>
            </div>

            <div className="sf-card p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-[#AAB5D1]">Flashcards Due</p>
                  <p className="text-3xl font-bold text-[#F8FAFF] mt-1.5">
                    {analytics.overview.flashcardsDue}
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">Scheduled for today</p>
                </div>
                <div className="w-11 h-11 rounded-xl bg-[#247BFF]/15 border border-[#744BFF]/30 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-[#168BFF]" />
                </div>
              </div>
            </div>
          </div>

          {/* Learning Activity Chart + Weekly Heatmap */}
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 sf-card p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-[#F8FAFF]">
                    Learning Activity
                  </h2>
                  <p className="text-xs text-[#7785A8] mt-0.5">
                    Daily flashcard reviews, quiz attempts, and study sessions
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs text-[#AAB5D1]">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#168BFF]" />
                    Reviews
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-xs bg-[#744BFF]" />
                    Quizzes &amp; Sessions
                  </span>
                </div>
              </div>

              {analytics.learningActivity.every((d) => d.totalEvents === 0) ? (
                <div className="h-48 flex flex-col items-center justify-center text-center border border-dashed border-[rgba(148,163,184,0.16)] rounded-xl bg-[#0B1233]/50 px-4">
                  <BarChart3 className="w-8 h-8 text-[#7785A8] mb-2" />
                  <p className="text-sm font-medium text-[#F8FAFF]">
                    No learning activity recorded in this window
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">
                    Review flashcards or complete a quiz to see your daily activity trend.
                  </p>
                </div>
              ) : (
                <div className="h-52 flex items-end gap-1.5 pt-4 overflow-x-auto pb-2">
                  {analytics.learningActivity.map((day) => {
                    const reviewPct = (day.flashcardReviews / maxDailyTotal) * 100;
                    const otherPct =
                      ((day.quizAttempts + day.studySessions) / maxDailyTotal) * 100;
                    return (
                      <div
                        key={day.date}
                        className="flex-1 min-w-[14px] flex flex-col items-center gap-1.5 group"
                        title={`${day.label}: ${day.flashcardReviews} reviews, ${day.quizAttempts} quizzes, ${day.studySessions} sessions`}
                      >
                        <div className="w-full h-36 flex flex-col justify-end gap-0.5 bg-[#0B1233] rounded-md p-0.5">
                          {otherPct > 0 && (
                            <div
                              className="w-full rounded-xs bg-[#744BFF] transition-all"
                              style={{ height: `${Math.max(8, otherPct)}%` }}
                            />
                          )}
                          {reviewPct > 0 && (
                            <div
                              className="w-full rounded-xs bg-[#168BFF] transition-all"
                              style={{ height: `${Math.max(8, reviewPct)}%` }}
                            />
                          )}
                        </div>
                        <span className="text-[10px] text-[#7785A8] truncate max-w-full hidden sm:block">
                          {analytics.learningActivity.length <= 14 ? day.label : day.date.slice(8)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Weekly Activity Heatmap */}
            <div className="sf-card p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-base font-semibold text-[#F8FAFF]">
                  Activity Heatmap
                </h2>
                <p className="text-xs text-[#7785A8] mt-0.5">
                  Recent {analytics.heatmap.length} days of study consistency
                </p>
              </div>
              <div className="grid grid-cols-7 gap-2">
                {analytics.heatmap.map((cell) => (
                  <div
                    key={cell.date}
                    title={`${cell.label}: ${cell.totalEvents} event(s)`}
                    className={`aspect-square rounded-md border flex items-center justify-center text-[10px] font-medium text-[#F8FAFF]/80 ${getHeatmapColor(
                      cell.totalEvents
                    )}`}
                  >
                    {cell.totalEvents > 0 ? cell.totalEvents : ""}
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between text-[11px] text-[#7785A8]">
                <span>Less</span>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-xs bg-[#0B1233] border border-[rgba(148,163,184,0.16)]" />
                  <span className="w-3 h-3 rounded-xs bg-[#168BFF]/25" />
                  <span className="w-3 h-3 rounded-xs bg-[#247BFF]/55" />
                  <span className="w-3 h-3 rounded-xs bg-[#744BFF]/75" />
                </div>
                <span>More</span>
              </div>
            </div>
          </div>

          {/* Subject Performance & Weak Topics */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="sf-card overflow-hidden min-w-0">
              <div className="p-5 border-b border-[rgba(148,163,184,0.16)]">
                <h2 className="text-base font-semibold text-[#F8FAFF] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#168BFF]" />
                  Subject Performance
                </h2>
              </div>
              {analytics.subjectPerformance.length === 0 ? (
                <div className="p-8 text-center text-sm text-[#7785A8]">
                  No subject activity recorded in this date range yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#0B1233] text-xs text-[#7785A8] uppercase">
                      <tr>
                        <th className="px-4 py-3 font-medium">Subject</th>
                        <th className="px-4 py-3 font-medium">Quizzes</th>
                        <th className="px-4 py-3 font-medium">Accuracy</th>
                        <th className="px-4 py-3 font-medium">Reviewed</th>
                        <th className="px-4 py-3 font-medium">Revision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[rgba(148,163,184,0.12)]">
                      {analytics.subjectPerformance.map((row) => (
                        <tr key={row.subject} className="hover:bg-[#17234A]/50">
                          <td className="px-4 py-3 font-medium text-[#F8FAFF]">
                            {row.subject}
                          </td>
                          <td className="px-4 py-3 text-[#AAB5D1]">{row.quizAttempts}</td>
                          <td className="px-4 py-3 text-[#AAB5D1]">
                            {row.quizAccuracy !== null ? `${row.quizAccuracy}%` : "—"}
                          </td>
                          <td className="px-4 py-3 text-[#AAB5D1]">
                            {row.flashcardsReviewed}
                          </td>
                          <td className="px-4 py-3 text-[#168BFF] font-medium">
                            {row.revisionActivity}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Weak Topics */}
            <div className="sf-card overflow-hidden min-w-0">
              <div className="p-5 border-b border-[rgba(148,163,184,0.16)]">
                <h2 className="text-base font-semibold text-[#F8FAFF] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  Weak Topics
                </h2>
              </div>
              {analytics.weakTopics.length === 0 ? (
                <div className="p-8 text-center">
                  <p className="text-sm font-medium text-[#F8FAFF]">
                    No weak topics flagged
                  </p>
                  <p className="text-xs text-[#7785A8] mt-1">
                    Topics appear here once sufficient quiz or flashcard review evidence
                    shows below 70% quiz accuracy or frequent &quot;Again&quot; ratings.
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-[rgba(148,163,184,0.12)]">
                  {analytics.weakTopics.map((item) => (
                    <div
                      key={`${item.subject}-${item.topic}`}
                      className="p-4 flex items-center justify-between gap-4 hover:bg-[#17234A]/50"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-[#F8FAFF] truncate">
                            {item.topic}
                          </span>
                          <span className="px-2 py-0.5 text-[11px] rounded-md bg-[#17234A] text-[#AAB5D1]">
                            {item.subject}
                          </span>
                        </div>
                        <p className="text-xs text-[#AAB5D1] mt-1">{item.reason}</p>
                      </div>
                      {item.documentId && (
                        <Link
                          href={`/chat?documentId=${item.documentId}`}
                          className="shrink-0 text-xs font-medium text-[#168BFF] hover:text-[#247BFF] inline-flex items-center gap-1"
                        >
                          Review Doc <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recommended Next Steps */}
          <div className="sf-card p-5 sm:p-6">
            <h2 className="text-base font-semibold text-[#F8FAFF] mb-4 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#744BFF]" />
              Recommended Next Steps
            </h2>
            {analytics.recommendations.length === 0 ? (
              <p className="text-sm text-[#AAB5D1]">
                You are all caught up! Upload a new document or review upcoming flashcards.
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {analytics.recommendations.map((rec) => (
                  <Link
                    key={rec.id}
                    href={rec.href}
                    className="p-4 rounded-xl bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:border-[#247BFF]/45 transition-all flex items-center justify-between gap-4 group"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#F8FAFF] group-hover:text-[#168BFF] transition-colors">
                        {rec.title}
                      </p>
                      <p className="text-xs text-[#AAB5D1] mt-1 leading-relaxed">
                        {rec.description}
                      </p>
                    </div>
                    <span className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#17234A] text-[#F8FAFF] border border-[rgba(148,163,184,0.16)] group-hover:border-[#247BFF]/50">
                      {rec.actionLabel}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
