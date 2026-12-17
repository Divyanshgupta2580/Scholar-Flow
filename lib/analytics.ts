import { isCardDueToday } from "./spaced-repetition";

export type DateRangeKey = "7d" | "30d" | "90d";

export interface AnalyticsFlashcard {
  id: string;
  documentId: string | null;
  subject: string | null;
  topic: string | null;
  intervalDays: number;
  reviewCount: number;
  nextReviewAt: Date | string;
  createdAt: Date | string;
}

export interface AnalyticsFlashcardReview {
  id: string;
  flashcardId: string;
  rating: "again" | "hard" | "good" | "easy";
  reviewedAt: Date | string;
}

export interface AnalyticsQuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  documentId: string;
  documentTitle: string;
  subject: string | null;
  score: number | null;
  totalQuestions: number;
  completedAt: Date | string | null;
  createdAt: Date | string;
}

export interface AnalyticsStudyActivity {
  id: string;
  activityType: "flashcard_session" | "quiz_completed" | "summary_generated" | "document_studied";
  documentId: string | null;
  subject: string | null;
  topic: string | null;
  itemsCount: number;
  sourceEventId: string | null;
  createdAt: Date | string;
}

export interface AnalyticsSummary {
  id: string;
  documentId: string;
  subject: string | null;
  createdAt: Date | string;
}

export interface DailyActivityPoint {
  date: string; // YYYY-MM-DD
  label: string;
  flashcardReviews: number;
  quizAttempts: number;
  studySessions: number;
  totalEvents: number;
}

export interface SubjectPerformanceItem {
  subject: string;
  quizAttempts: number;
  quizAccuracy: number | null;
  flashcardsReviewed: number;
  revisionActivity: number;
}

export interface WeakTopicItem {
  topic: string;
  subject: string;
  documentId: string | null;
  documentTitle: string | null;
  quizAccuracy: number | null;
  againRate: number | null;
  evidenceCount: number;
  reason: string;
}

export interface RecommendationItem {
  id: string;
  title: string;
  description: string;
  href: string;
  actionLabel: string;
  priority: "high" | "medium" | "low";
}

export interface StudyAnalyticsReport {
  range: DateRangeKey;
  rangeDays: number;
  overview: {
    studySessions: number;
    topicsCompleted: number;
    quizAccuracy: number | null;
    flashcardsDue: number;
    totalReviewsInRange: number;
    totalQuizAttemptsInRange: number;
    totalCards: number;
  };
  learningActivity: DailyActivityPoint[];
  heatmap: DailyActivityPoint[];
  subjectPerformance: SubjectPerformanceItem[];
  weakTopics: WeakTopicItem[];
  recommendations: RecommendationItem[];
}

export function getRangeDays(range: DateRangeKey): number {
  switch (range) {
    case "7d":
      return 7;
    case "90d":
      return 90;
    case "30d":
    default:
      return 30;
  }
}

function toDateKey(input: Date | string): string {
  const d = input instanceof Date ? input : new Date(input);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function normalizeSubject(subject: string | null | undefined): string {
  const trimmed = subject?.trim();
  return trimmed && trimmed.length > 0 ? trimmed : "General";
}

export function calculateStudyAnalytics(input: {
  range: DateRangeKey;
  now?: Date;
  flashcards: AnalyticsFlashcard[];
  reviews: AnalyticsFlashcardReview[];
  quizAttempts: AnalyticsQuizAttempt[];
  activities: AnalyticsStudyActivity[];
  summaries: AnalyticsSummary[];
}): StudyAnalyticsReport {
  const now = input.now ?? new Date();
  const rangeDays = getRangeDays(input.range);

  const rangeStart = new Date(now);
  rangeStart.setHours(0, 0, 0, 0);
  rangeStart.setDate(rangeStart.getDate() - (rangeDays - 1));

  const inRange = (d: Date | string | null | undefined) => {
    if (!d) return false;
    const ts = (d instanceof Date ? d : new Date(d)).getTime();
    return ts >= rangeStart.getTime() && ts <= now.getTime();
  };

  const cardById = new Map(input.flashcards.map((c) => [c.id, c]));

  const reviewsInRange = input.reviews.filter((r) => inRange(r.reviewedAt));
  const attemptsInRange = input.quizAttempts.filter(
    (a) => a.completedAt && a.score !== null && a.totalQuestions > 0 && inRange(a.completedAt)
  );
  const activitiesInRange = input.activities.filter((a) => inRange(a.createdAt));
  const summariesInRange = input.summaries.filter((s) => inRange(s.createdAt));

  // 1. Study Sessions: distinct flashcard sessions + completed quiz attempts (deduplicated by sourceEventId)
  const flashcardSessions = new Set<string>();
  for (const act of activitiesInRange) {
    if (act.activityType === "flashcard_session") {
      flashcardSessions.add(act.sourceEventId || act.id);
    }
  }
  const completedAttemptIds = new Set(attemptsInRange.map((a) => a.id));
  const studySessions = flashcardSessions.size + completedAttemptIds.size;

  // 2. Topics Completed: distinct topics/subjects with >= 70% quiz score OR mastered flashcards (intervalDays >= 6)
  const completedTopics = new Set<string>();
  for (const card of input.flashcards) {
    if (card.intervalDays >= 6 || card.reviewCount >= 2) {
      const label = (card.topic || card.subject || card.documentId || "").trim();
      if (label) completedTopics.add(label.toLowerCase());
    }
  }
  for (const attempt of attemptsInRange) {
    const pct = ((attempt.score ?? 0) / attempt.totalQuestions) * 100;
    if (pct >= 70) {
      const label = (attempt.subject || attempt.documentTitle || attempt.documentId).trim();
      if (label) completedTopics.add(label.toLowerCase());
    }
  }

  // 3. Quiz Accuracy
  const totalQuizScore = attemptsInRange.reduce((sum, a) => sum + (a.score ?? 0), 0);
  const totalQuizQuestions = attemptsInRange.reduce((sum, a) => sum + a.totalQuestions, 0);
  const quizAccuracy =
    totalQuizQuestions > 0 ? Math.round((totalQuizScore / totalQuizQuestions) * 100) : null;

  // 4. Flashcards Due
  const flashcardsDue = input.flashcards.filter((c) => isCardDueToday(c.nextReviewAt, now)).length;

  // Daily series across selected range
  const dayMap = new Map<string, DailyActivityPoint>();
  for (let i = 0; i < rangeDays; i++) {
    const d = new Date(rangeStart);
    d.setDate(rangeStart.getDate() + i);
    const key = toDateKey(d);
    dayMap.set(key, {
      date: key,
      label: toShortLabel(key),
      flashcardReviews: 0,
      quizAttempts: 0,
      studySessions: 0,
      totalEvents: 0,
    });
  }

  for (const rev of reviewsInRange) {
    const point = dayMap.get(toDateKey(rev.reviewedAt));
    if (point) {
      point.flashcardReviews += 1;
      point.totalEvents += 1;
    }
  }

  for (const att of attemptsInRange) {
    if (!att.completedAt) continue;
    const point = dayMap.get(toDateKey(att.completedAt));
    if (point) {
      point.quizAttempts += 1;
      point.studySessions += 1;
      point.totalEvents += 1;
    }
  }

  const seenSessionKeys = new Set<string>();
  for (const act of activitiesInRange) {
    if (act.activityType === "flashcard_session") {
      const dedupeKey = act.sourceEventId || act.id;
      if (seenSessionKeys.has(dedupeKey)) continue;
      seenSessionKeys.add(dedupeKey);
      const point = dayMap.get(toDateKey(act.createdAt));
      if (point) {
        point.studySessions += 1;
        point.totalEvents += 1;
      }
    }
  }

  const learningActivity = Array.from(dayMap.values());
  const heatmap = learningActivity.slice(-Math.min(rangeDays, 28));

  // Subject Performance
  const subjectStats = new Map<
    string,
    {
      quizAttempts: number;
      quizScoreSum: number;
      quizTotalSum: number;
      flashcardsReviewed: number;
      revisionActivity: number;
    }
  >();

  const ensureSubject = (subj: string) => {
    let entry = subjectStats.get(subj);
    if (!entry) {
      entry = {
        quizAttempts: 0,
        quizScoreSum: 0,
        quizTotalSum: 0,
        flashcardsReviewed: 0,
        revisionActivity: 0,
      };
      subjectStats.set(subj, entry);
    }
    return entry;
  };

  for (const att of attemptsInRange) {
    const entry = ensureSubject(normalizeSubject(att.subject));
    entry.quizAttempts += 1;
    entry.quizScoreSum += att.score ?? 0;
    entry.quizTotalSum += att.totalQuestions;
    entry.revisionActivity += 1;
  }

  for (const rev of reviewsInRange) {
    const card = cardById.get(rev.flashcardId);
    const entry = ensureSubject(normalizeSubject(card?.subject));
    entry.flashcardsReviewed += 1;
    entry.revisionActivity += 1;
  }

  for (const sum of summariesInRange) {
    const entry = ensureSubject(normalizeSubject(sum.subject));
    entry.revisionActivity += 1;
  }

  const subjectPerformance: SubjectPerformanceItem[] = Array.from(subjectStats.entries())
    .map(([subject, s]) => ({
      subject,
      quizAttempts: s.quizAttempts,
      quizAccuracy:
        s.quizTotalSum > 0 ? Math.round((s.quizScoreSum / s.quizTotalSum) * 100) : null,
      flashcardsReviewed: s.flashcardsReviewed,
      revisionActivity: s.revisionActivity,
    }))
    .sort((a, b) => b.revisionActivity - a.revisionActivity);

  // Weak Topics (only when sufficient evidence exists: >= 2 questions or >= 2 reviews)
  const weakTopics: WeakTopicItem[] = [];
  const docEvidence = new Map<
    string,
    {
      topic: string;
      subject: string;
      documentId: string | null;
      documentTitle: string | null;
      quizScore: number;
      quizQuestions: number;
      reviews: number;
      againCount: number;
    }
  >();

  for (const att of attemptsInRange) {
    const key = att.documentId;
    const entry = docEvidence.get(key) ?? {
      topic: att.documentTitle || att.quizTitle,
      subject: normalizeSubject(att.subject),
      documentId: att.documentId,
      documentTitle: att.documentTitle,
      quizScore: 0,
      quizQuestions: 0,
      reviews: 0,
      againCount: 0,
    };
    entry.quizScore += att.score ?? 0;
    entry.quizQuestions += att.totalQuestions;
    docEvidence.set(key, entry);
  }

  for (const rev of reviewsInRange) {
    const card = cardById.get(rev.flashcardId);
    if (!card) continue;
    const key = card.documentId || `topic:${card.topic || card.subject || "general"}`;
    const entry = docEvidence.get(key) ?? {
      topic: card.topic || card.subject || "General Study",
      subject: normalizeSubject(card.subject),
      documentId: card.documentId,
      documentTitle: null,
      quizScore: 0,
      quizQuestions: 0,
      reviews: 0,
      againCount: 0,
    };
    entry.reviews += 1;
    if (rev.rating === "again") entry.againCount += 1;
    docEvidence.set(key, entry);
  }

  for (const entry of docEvidence.values()) {
    const qAcc =
      entry.quizQuestions >= 2
        ? Math.round((entry.quizScore / entry.quizQuestions) * 100)
        : null;
    const againRate =
      entry.reviews >= 2 ? Math.round((entry.againCount / entry.reviews) * 100) : null;

    const isWeakQuiz = qAcc !== null && qAcc < 70;
    const isWeakRecall = againRate !== null && againRate >= 40;

    if (isWeakQuiz || isWeakRecall) {
      const reasons: string[] = [];
      if (isWeakQuiz) reasons.push(`${qAcc}% quiz accuracy (${entry.quizQuestions} questions)`);
      if (isWeakRecall) reasons.push(`${againRate}% "Again" recall rate (${entry.reviews} reviews)`);

      weakTopics.push({
        topic: entry.topic,
        subject: entry.subject,
        documentId: entry.documentId,
        documentTitle: entry.documentTitle,
        quizAccuracy: qAcc,
        againRate,
        evidenceCount: entry.quizQuestions + entry.reviews,
        reason: reasons.join(" • "),
      });
    }
  }
  weakTopics.sort((a, b) => b.evidenceCount - a.evidenceCount);

  // Recommended Next Steps (deterministic, actionable)
  const recommendations: RecommendationItem[] = [];

  if (flashcardsDue > 0) {
    recommendations.push({
      id: "due-flashcards",
      title: `Review ${flashcardsDue} flashcard${flashcardsDue === 1 ? "" : "s"} due today`,
      description:
        "Complete your scheduled spaced-repetition reviews to strengthen long-term recall.",
      href: "/flashcards?bucket=due_today",
      actionLabel: "Start Study Session",
      priority: "high",
    });
  }

  if (weakTopics.length > 0) {
    const topWeak = weakTopics[0];
    recommendations.push({
      id: `weak-${topWeak.topic}`,
      title: `Reinforce "${topWeak.topic}"`,
      description: `Recent performance shows ${topWeak.reason}. Revisit the material or practice flashcards.`,
      href: topWeak.documentId
        ? `/flashcards?documentId=${topWeak.documentId}`
        : "/quizzes",
      actionLabel: "Practice Topic",
      priority: "high",
    });
  }

  if (input.flashcards.length === 0) {
    recommendations.push({
      id: "create-first-deck",
      title: "Generate your first AI flashcard deck",
      description:
        "Turn an uploaded PDF into spaced-repetition flashcards for active recall.",
      href: "/flashcards",
      actionLabel: "Generate Flashcards",
      priority: "medium",
    });
  }

  if (attemptsInRange.length === 0) {
    recommendations.push({
      id: "take-quiz",
      title: "Take a practice quiz to benchmark accuracy",
      description:
        "Quiz attempts unlock subject accuracy insights and weak-topic detection.",
      href: "/quizzes",
      actionLabel: "Open Quizzes",
      priority: "medium",
    });
  }

  return {
    range: input.range,
    rangeDays,
    overview: {
      studySessions,
      topicsCompleted: completedTopics.size,
      quizAccuracy,
      flashcardsDue,
      totalReviewsInRange: reviewsInRange.length,
      totalQuizAttemptsInRange: attemptsInRange.length,
      totalCards: input.flashcards.length,
    },
    learningActivity,
    heatmap,
    subjectPerformance,
    weakTopics,
    recommendations: recommendations.slice(0, 4),
  };
}
