"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Layers,
  Plus,
  Search,
  Sparkles,
  Play,
  Pencil,
  Trash2,
  Loader2,
  X,
  ChevronLeft,
  RotateCw,
  CheckCircle2,
  Clock,
  BookOpen,
  FileText,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import {
  calculateNextReview,
  formatIntervalLabel,
  type ReviewRating,
} from "@/lib/spaced-repetition";

interface FlashcardItem {
  id: string;
  documentId: string | null;
  documentTitle: string | null;
  subject: string | null;
  topic: string | null;
  question: string;
  answer: string;
  explanation: string | null;
  difficulty: "easy" | "medium" | "hard";
  pageNumber: number | null;
  reviewCount: number;
  easeFactor: number;
  intervalDays: number;
  lastReviewedAt: string | null;
  nextReviewAt: string;
  createdAt: string;
}

interface DocumentItem {
  id: string;
  title: string;
  subject: string | null;
  processingStatus: string;
}

type BucketKey = "all" | "study_now" | "due_today" | "upcoming" | "recent";

const BUCKET_TABS: { key: BucketKey; label: string }[] = [
  { key: "all", label: "All Cards" },
  { key: "study_now", label: "Study Now" },
  { key: "due_today", label: "Due Today" },
  { key: "upcoming", label: "Upcoming" },
  { key: "recent", label: "Recently Created" },
];

export default function FlashcardsPage() {
  const searchParams = useSearchParams();
  const initialBucket = (searchParams.get("bucket") as BucketKey) || "all";
  const initialDocumentId = searchParams.get("documentId") || "";

  const [cards, setCards] = useState<FlashcardItem[]>([]);
  const [counts, setCounts] = useState<Record<BucketKey, number>>({
    all: 0,
    study_now: 0,
    due_today: 0,
    upcoming: 0,
    recent: 0,
  });
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [bucket, setBucket] = useState<BucketKey>(
    BUCKET_TABS.some((t) => t.key === initialBucket) ? initialBucket : "all"
  );
  const [search, setSearch] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [documentFilter, setDocumentFilter] = useState(initialDocumentId);
  const [difficultyFilter, setDifficultyFilter] = useState("");

  // Generate Modal
  const [showGenerate, setShowGenerate] = useState(false);
  const [genDocId, setGenDocId] = useState(initialDocumentId);
  const [genSubject, setGenSubject] = useState("");
  const [genCount, setGenCount] = useState(8);
  const [genDifficulty, setGenDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [generating, setGenerating] = useState(false);

  // Create / Edit Modal
  const [editingCard, setEditingCard] = useState<FlashcardItem | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);
  const [formQuestion, setFormQuestion] = useState("");
  const [formAnswer, setFormAnswer] = useState("");
  const [formExplanation, setFormExplanation] = useState("");
  const [formSubject, setFormSubject] = useState("");
  const [formTopic, setFormTopic] = useState("");
  const [formDifficulty, setFormDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [savingForm, setSavingForm] = useState(false);

  // Study Session State
  const [studyQueue, setStudyQueue] = useState<FlashcardItem[] | null>(null);
  const [studyIndex, setStudyIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [sessionStats, setSessionStats] = useState({
    again: 0,
    hard: 0,
    good: 0,
    easy: 0,
    nextReviews: [] as string[],
  });
  const [sessionComplete, setSessionComplete] = useState(false);
  const [sessionId, setSessionId] = useState("");
  const [sessionStartMs, setSessionStartMs] = useState(0);

  const fetchFlashcards = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("bucket", bucket);
      if (search.trim()) params.set("search", search.trim());
      if (subjectFilter) params.set("subject", subjectFilter);
      if (documentFilter) params.set("documentId", documentFilter);
      if (difficultyFilter) params.set("difficulty", difficultyFilter);

      const res = await fetch(`/api/flashcards?${params.toString()}`);
      const data = await res.json();
      if (res.ok) {
        setCards(data.flashcards || []);
        if (data.counts) setCounts(data.counts);
      } else {
        toast.error(data.error || "Failed to load flashcards");
      }
    } catch {
      toast.error("Failed to load flashcards");
    } finally {
      setLoading(false);
    }
  }, [bucket, search, subjectFilter, documentFilter, difficultyFilter]);

  const fetchDocuments = useCallback(async () => {
    try {
      const res = await fetch("/api/documents");
      const data = await res.json();
      if (data.documents) {
        setDocuments(
          data.documents.filter((d: DocumentItem) => d.processingStatus === "completed")
        );
      }
    } catch {
      // Non-blocking
    }
  }, []);

  useEffect(() => {
    fetchFlashcards();
  }, [fetchFlashcards]);

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  const handleGenerateFlashcards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!genDocId) {
      toast.error("Please select a document");
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch("/api/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "generate",
          documentId: genDocId,
          count: genCount,
          difficulty: genDifficulty,
          subject: genSubject.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to generate flashcards");
        return;
      }
      toast.success(`Generated ${data.flashcards?.length ?? 0} flashcards`);
      setShowGenerate(false);
      setGenSubject("");
      fetchFlashcards();
    } catch {
      toast.error("Failed to generate flashcards");
    } finally {
      setGenerating(false);
    }
  };

  const openEditModal = (card: FlashcardItem) => {
    setEditingCard(card);
    setFormQuestion(card.question);
    setFormAnswer(card.answer);
    setFormExplanation(card.explanation || "");
    setFormSubject(card.subject || "");
    setFormTopic(card.topic || "");
    setFormDifficulty(card.difficulty);
    setShowManualModal(true);
  };

  const openCreateModal = () => {
    setEditingCard(null);
    setFormQuestion("");
    setFormAnswer("");
    setFormExplanation("");
    setFormSubject("");
    setFormTopic("");
    setFormDifficulty("medium");
    setShowManualModal(true);
  };

  const handleSaveCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formQuestion.trim() || !formAnswer.trim()) {
      toast.error("Question and answer are required");
      return;
    }

    setSavingForm(true);
    try {
      const url = editingCard ? `/api/flashcards/${editingCard.id}` : "/api/flashcards";
      const method = editingCard ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: formQuestion.trim(),
          answer: formAnswer.trim(),
          explanation: formExplanation.trim() || null,
          subject: formSubject.trim() || null,
          topic: formTopic.trim() || null,
          difficulty: formDifficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save flashcard");
        return;
      }
      toast.success(editingCard ? "Flashcard updated" : "Flashcard created");
      setShowManualModal(false);
      fetchFlashcards();
    } catch {
      toast.error("Failed to save flashcard");
    } finally {
      setSavingForm(false);
    }
  };

  const handleDeleteCard = async (id: string) => {
    if (!confirm("Delete this flashcard?")) return;
    try {
      const res = await fetch(`/api/flashcards/${id}`, { method: "DELETE" });
      if (!res.ok) {
        toast.error("Failed to delete flashcard");
        return;
      }
      toast.success("Flashcard deleted");
      fetchFlashcards();
    } catch {
      toast.error("Delete failed");
    }
  };

  const startStudySession = (deck: FlashcardItem[]) => {
    if (deck.length === 0) {
      toast.error("No flashcards available to study in this view");
      return;
    }
    setStudyQueue(deck);
    setStudyIndex(0);
    setFlipped(false);
    setSessionStats({ again: 0, hard: 0, good: 0, easy: 0, nextReviews: [] });
    setSessionComplete(false);
    setSessionId(crypto.randomUUID());
    setSessionStartMs(Date.now());
  };

  const handleRateCard = useCallback(
    async (rating: ReviewRating) => {
      if (!studyQueue || submittingReview || !flipped) return;
      const currentCard = studyQueue[studyIndex];
      if (!currentCard) return;

      setSubmittingReview(true);
      const idempotencyKey = `${sessionId.slice(0, 18)}-${studyIndex}-${currentCard.id.slice(0, 18)}`;

      try {
        const res = await fetch(`/api/flashcards/${currentCard.id}/review`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating, idempotencyKey }),
        });
        const data = await res.json();
        if (!res.ok) {
          toast.error(data.error || "Failed to save review");
          return;
        }

        const updatedIntervalLabel = formatIntervalLabel(
          data.flashcard.intervalDays,
          data.flashcard.intervalDays === 0
        );

        const nextStats = {
          ...sessionStats,
          [rating]: sessionStats[rating] + 1,
          nextReviews: [
            ...sessionStats.nextReviews,
            `${currentCard.question.slice(0, 42)}… → in ${updatedIntervalLabel}`,
          ],
        };
        setSessionStats(nextStats);

        if (studyIndex + 1 >= studyQueue.length) {
          const durationSeconds = Math.max(
            1,
            Math.round((Date.now() - sessionStartMs) / 1000)
          );
          await fetch("/api/flashcards/session", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              sourceEventId: sessionId,
              itemsCount: studyQueue.length,
              durationSeconds,
              subject: currentCard.subject || undefined,
              documentId: currentCard.documentId || undefined,
            }),
          }).catch(() => undefined);
          setSessionComplete(true);
          fetchFlashcards();
        } else {
          setStudyIndex((prev) => prev + 1);
          setFlipped(false);
        }
      } catch {
        toast.error("Failed to submit review");
      } finally {
        setSubmittingReview(false);
      }
    },
    [
      studyQueue,
      submittingReview,
      flipped,
      studyIndex,
      sessionId,
      sessionStats,
      sessionStartMs,
      fetchFlashcards,
    ]
  );

  // Keyboard navigation in Study Mode
  useEffect(() => {
    if (!studyQueue || sessionComplete) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if ((e.code === "Space" || e.code === "Enter") && !flipped) {
        e.preventDefault();
        setFlipped(true);
      } else if (flipped && !submittingReview) {
        if (e.key === "1") handleRateCard("again");
        if (e.key === "2") handleRateCard("hard");
        if (e.key === "3") handleRateCard("good");
        if (e.key === "4") handleRateCard("easy");
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [studyQueue, sessionComplete, flipped, submittingReview, handleRateCard]);

  const subjects = [...new Set(cards.map((c) => c.subject).filter(Boolean))] as string[];

  // Distraction-Free Study Mode View
  if (studyQueue) {
    if (sessionComplete) {
      const totalReviewed =
        sessionStats.again + sessionStats.hard + sessionStats.good + sessionStats.easy;
      return (
        <div className="max-w-2xl mx-auto space-y-6 py-4">
          <div className="sf-card p-6 sm:p-8 text-center">
            <div className="w-16 h-16 rounded-2xl sf-gradient-brand flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-[#F8FAFF]" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
              Study Session Complete
            </h1>
            <p className="text-sm text-[#AAB5D1] mt-1">
              You reviewed {totalReviewed} flashcard{totalReviewed === 1 ? "" : "s"}.
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-6">
              <div className="p-3.5 rounded-xl bg-[#0B1233] border border-red-500/25">
                <p className="text-2xl font-bold text-red-300">{sessionStats.again}</p>
                <p className="text-xs text-[#AAB5D1] mt-0.5">Again</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0B1233] border border-amber-500/25">
                <p className="text-2xl font-bold text-amber-300">{sessionStats.hard}</p>
                <p className="text-xs text-[#AAB5D1] mt-0.5">Hard</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0B1233] border border-[#247BFF]/35">
                <p className="text-2xl font-bold text-[#168BFF]">{sessionStats.good}</p>
                <p className="text-xs text-[#AAB5D1] mt-0.5">Good</p>
              </div>
              <div className="p-3.5 rounded-xl bg-[#0B1233] border border-emerald-500/25">
                <p className="text-2xl font-bold text-emerald-300">{sessionStats.easy}</p>
                <p className="text-xs text-[#AAB5D1] mt-0.5">Easy</p>
              </div>
            </div>

            {sessionStats.nextReviews.length > 0 && (
              <div className="text-left p-4 rounded-xl bg-[#0B1233] border border-[rgba(148,163,184,0.16)] mb-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#7785A8] mb-2">
                  Next Scheduled Reviews
                </p>
                <ul className="space-y-1 text-xs text-[#AAB5D1] max-h-36 overflow-y-auto">
                  {sessionStats.nextReviews.map((item, idx) => (
                    <li key={idx} className="truncate">
                      • {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="text-xs text-[#7785A8] mb-6">
              Note: Review ratings reflect your self-assessed recall and update spaced
              repetition intervals accordingly, rather than objectively verified correctness.
            </p>

            <button
              type="button"
              onClick={() => setStudyQueue(null)}
              className="px-6 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Back to Flashcard Library
            </button>
          </div>
        </div>
      );
    }

    const currentCard = studyQueue[studyIndex];
    const progress = ((studyIndex + 1) / studyQueue.length) * 100;
    const previewState = {
      reviewCount: currentCard.reviewCount,
      easeFactor: currentCard.easeFactor,
      intervalDays: currentCard.intervalDays,
    };

    const ratingButtons: {
      rating: ReviewRating;
      label: string;
      shortcut: string;
      style: string;
    }[] = [
      {
        rating: "again",
        label: "Again",
        shortcut: "1",
        style:
          "bg-red-500/15 border-red-500/35 text-red-200 hover:bg-red-500/25",
      },
      {
        rating: "hard",
        label: "Hard",
        shortcut: "2",
        style:
          "bg-amber-500/15 border-amber-500/35 text-amber-200 hover:bg-amber-500/25",
      },
      {
        rating: "good",
        label: "Good",
        shortcut: "3",
        style:
          "bg-[#247BFF]/20 border-[#247BFF]/45 text-[#F8FAFF] hover:bg-[#247BFF]/35",
      },
      {
        rating: "easy",
        label: "Easy",
        shortcut: "4",
        style:
          "bg-emerald-500/15 border-emerald-500/35 text-emerald-200 hover:bg-emerald-500/25",
      },
    ];

    return (
      <div className="max-w-3xl mx-auto space-y-6 py-2">
        {/* Top Study Bar */}
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setStudyQueue(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Exit Study
          </button>
          <span className="text-xs font-medium text-[#AAB5D1]">
            Card {studyIndex + 1} of {studyQueue.length}
          </span>
        </div>

        {/* Progress Bar */}
        <div className="h-2 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-full overflow-hidden">
          <div
            className="h-full sf-gradient-brand rounded-full transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        {/* Metadata Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            {currentCard.subject && (
              <span className="px-2.5 py-1 rounded-lg bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25 font-medium">
                {currentCard.subject}
              </span>
            )}
            {currentCard.documentTitle && (
              <span className="px-2.5 py-1 rounded-lg bg-[#101A3D] border border-[rgba(148,163,184,0.16)] text-[#AAB5D1] inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#7785A8]" />
                {currentCard.documentTitle}
                {currentCard.pageNumber ? ` (p.${currentCard.pageNumber})` : ""}
              </span>
            )}
          </div>
          <span className="text-[#7785A8]">
            {flipped ? "Back • Answer" : "Front • Question"}
          </span>
        </div>

        {/* Flip Card */}
        <div
          onClick={() => !flipped && setFlipped(true)}
          className={`relative min-h-[290px] sm:min-h-[340px] rounded-2xl border p-6 sm:p-10 flex flex-col items-center justify-center text-center transition-all duration-300 ${
            flipped
              ? "bg-[#17234A] border-[#744BFF]/45 shadow-xl shadow-[#744BFF]/10"
              : "bg-[#101A3D] border-[rgba(148,163,184,0.2)] hover:border-[#247BFF]/50 cursor-pointer"
          }`}
        >
          {!flipped ? (
            <div className="space-y-4 max-w-xl">
              <span className="inline-block text-[11px] uppercase tracking-widest text-[#168BFF] font-semibold">
                Question
              </span>
              <h2 className="text-xl sm:text-2xl font-semibold text-[#F8FAFF] leading-relaxed">
                {currentCard.question}
              </h2>
              <p className="text-xs text-[#7785A8] pt-2">
                Press Space or click Reveal Answer
              </p>
            </div>
          ) : (
            <div className="space-y-4 max-w-xl">
              <span className="inline-block text-[11px] uppercase tracking-widest text-[#744BFF] font-semibold">
                Answer
              </span>
              <p className="text-lg sm:text-xl font-medium text-[#F8FAFF] leading-relaxed whitespace-pre-wrap">
                {currentCard.answer}
              </p>
              {currentCard.explanation && (
                <div className="mt-4 p-3.5 rounded-xl bg-[#0B1233] border border-[rgba(148,163,184,0.16)] text-xs sm:text-sm text-[#AAB5D1] text-left">
                  <strong className="text-[#168BFF]">Context: </strong>
                  {currentCard.explanation}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Controls */}
        {!flipped ? (
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => setFlipped(true)}
              className="px-8 py-3 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover inline-flex items-center gap-2"
            >
              <RotateCw className="w-4 h-4" />
              Reveal Answer
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {ratingButtons.map((btn) => {
                const preview = calculateNextReview(previewState, btn.rating);
                return (
                  <button
                    key={btn.rating}
                    type="button"
                    disabled={submittingReview}
                    onClick={() => handleRateCard(btn.rating)}
                    className={`p-3.5 rounded-xl border text-center transition-all disabled:opacity-50 ${btn.style}`}
                  >
                    <div className="flex items-center justify-center gap-1.5 font-semibold text-sm">
                      <span>{btn.label}</span>
                      <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-[#050A24]/60 border border-[rgba(148,163,184,0.2)]">
                        {btn.shortcut}
                      </kbd>
                    </div>
                    <p className="text-[11px] opacity-80 mt-1">
                      {formatIntervalLabel(preview.intervalDays, preview.isShortRetry)}
                    </p>
                  </button>
                );
              })}
            </div>
            <p className="text-center text-[11px] text-[#7785A8]">
              Self-assessed recall rating • Keyboard shortcuts: 1 (Again), 2 (Hard), 3 (Good), 4 (Easy)
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
            Flashcards &amp; Spaced Repetition
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
            Generate active-recall decks from your documents and review on an SM-2 schedule
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium bg-[#101A3D] border border-[rgba(148,163,184,0.2)] text-[#F8FAFF] hover:bg-[#17234A] transition-colors"
          >
            <Plus className="w-4 h-4 text-[#168BFF]" />
            New Card
          </button>
          <button
            type="button"
            onClick={() => setShowGenerate(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover"
          >
            <Sparkles className="w-4 h-4" />
            Generate Flashcards
          </button>
        </div>
      </div>

      {/* Library Tabs & Study CTA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-[#0B1233] border border-[rgba(148,163,184,0.16)]">
          {BUCKET_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setBucket(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all inline-flex items-center gap-1.5 ${
                bucket === tab.key
                  ? "sf-gradient-brand text-[#F8FAFF]"
                  : "text-[#AAB5D1] hover:text-[#F8FAFF]"
              }`}
            >
              <span>{tab.label}</span>
              <span className="px-1.5 py-0.5 rounded-md bg-[#050A24]/40 text-[11px]">
                {counts[tab.key]}
              </span>
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => startStudySession(cards)}
          disabled={cards.length === 0}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Play className="w-4 h-4" />
          Study Current View ({cards.length})
        </button>
      </div>

      {/* Search & Filters */}
      <div className="sf-card overflow-hidden">
        <div className="p-4 border-b border-[rgba(148,163,184,0.16)] grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7785A8]" />
            <input
              type="text"
              placeholder="Search cards..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
            />
          </div>

          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            aria-label="Filter by subject"
            className="px-3.5 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
          >
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={documentFilter}
            onChange={(e) => setDocumentFilter(e.target.value)}
            aria-label="Filter by document"
            className="px-3.5 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
          >
            <option value="">All Documents</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title}
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
            className="px-3.5 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
          >
            <option value="">All Difficulties</option>
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
          </select>
        </div>

        {/* Cards List */}
        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#247BFF] animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#AAB5D1]">Loading flashcards...</p>
          </div>
        ) : cards.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-4">
              <Layers className="w-8 h-8 text-[#7785A8]" />
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFF] mb-1.5">
              No flashcards in this view
            </h3>
            <p className="text-sm text-[#AAB5D1] mb-6">
              Generate AI flashcards from an uploaded PDF or create a card manually.
            </p>
            <button
              type="button"
              onClick={() => setShowGenerate(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
            >
              <Sparkles className="w-4 h-4" />
              Generate Flashcards
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {cards.map((card) => (
              <div
                key={card.id}
                className="p-4 sm:p-5 hover:bg-[#17234A]/60 transition-colors flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25 font-medium capitalize">
                      {card.difficulty}
                    </span>
                    {card.subject && (
                      <span className="px-2 py-0.5 rounded-md bg-[#17234A] text-[#AAB5D1] border border-[rgba(148,163,184,0.16)]">
                        {card.subject}
                      </span>
                    )}
                    {card.documentTitle && (
                      <span className="text-[#7785A8] inline-flex items-center gap-1">
                        <BookOpen className="w-3 h-3" />
                        {card.documentTitle}
                        {card.pageNumber ? ` (p.${card.pageNumber})` : ""}
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-[#F8FAFF]">{card.question}</p>
                  <p className="text-sm text-[#AAB5D1] line-clamp-2">{card.answer}</p>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#7785A8]">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      Next review{" "}
                      {formatDistanceToNow(new Date(card.nextReviewAt), { addSuffix: true })}
                    </span>
                    <span>•</span>
                    <span>Reviews: {card.reviewCount}</span>
                    <span>•</span>
                    <span>Interval: {card.intervalDays}d</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start">
                  <button
                    type="button"
                    onClick={() => openEditModal(card)}
                    aria-label="Edit flashcard"
                    className="p-2 text-[#AAB5D1] hover:text-[#168BFF] hover:bg-[#247BFF]/15 rounded-lg transition-colors"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCard(card.id)}
                    aria-label="Delete flashcard"
                    className="p-2 text-[#AAB5D1] hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Generate Flashcards Modal */}
      {showGenerate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="gen-cards-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl shadow-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="gen-cards-title" className="text-xl font-bold text-[#F8FAFF]">
                Generate AI Flashcards
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowGenerate(false)}
                className="p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGenerateFlashcards} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Source Document
                </label>
                <select
                  value={genDocId}
                  onChange={(e) => setGenDocId(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                >
                  <option value="">Choose a document...</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Subject (optional override)
                </label>
                <input
                  type="text"
                  value={genSubject}
                  onChange={(e) => setGenSubject(e.target.value)}
                  placeholder="e.g., Operating Systems"
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                    Number of Cards
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    value={genCount}
                    onChange={(e) =>
                      setGenCount(
                        Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1))
                      )
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                    Difficulty
                  </label>
                  <select
                    value={genDifficulty}
                    onChange={(e) =>
                      setGenDifficulty(e.target.value as "easy" | "medium" | "hard")
                    }
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerate(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-sm text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={generating || !genDocId}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Create / Edit Modal */}
      {showManualModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="card-form-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl shadow-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 id="card-form-title" className="text-xl font-bold text-[#F8FAFF]">
                {editingCard ? "Edit Flashcard" : "Create Flashcard"}
              </h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowManualModal(false)}
                className="p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCard} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Question
                </label>
                <textarea
                  rows={3}
                  value={formQuestion}
                  onChange={(e) => setFormQuestion(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Answer
                </label>
                <textarea
                  rows={3}
                  value={formAnswer}
                  onChange={(e) => setFormAnswer(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Explanation (optional)
                </label>
                <textarea
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#AAB5D1] mb-1">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={formSubject}
                    onChange={(e) => setFormSubject(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#AAB5D1] mb-1">
                    Topic
                  </label>
                  <input
                    type="text"
                    value={formTopic}
                    onChange={(e) => setFormTopic(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#AAB5D1] mb-1">
                    Difficulty
                  </label>
                  <select
                    value={formDifficulty}
                    onChange={(e) =>
                      setFormDifficulty(e.target.value as "easy" | "medium" | "hard")
                    }
                    className="w-full px-3 py-2 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-sm text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50"
                >
                  {savingForm ? "Saving..." : "Save Card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
