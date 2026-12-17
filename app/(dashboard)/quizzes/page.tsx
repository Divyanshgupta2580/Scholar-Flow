"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  HelpCircle,
  Plus,
  Search,
  Trash2,
  Play,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronLeft,
  Award,
  Brain,
  BookOpen,
  RotateCcw,
  X,
  type LucideIcon,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

interface Document {
  id: string;
  title: string;
  processingStatus: string;
}

interface QuizAttemptSummary {
  id: string;
  score: number | null;
  totalQuestions: number;
  percentage: number;
  completedAt: string | null;
}

interface Quiz {
  id: string;
  title: string;
  difficulty: "easy" | "medium" | "hard";
  questionCount: number;
  documentId: string;
  documentTitle: string;
  createdAt: string;
  attemptCount?: number;
  bestPercentage?: number | null;
  latestPercentage?: number | null;
  attempts?: QuizAttemptSummary[];
}

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  explanation: string;
  difficulty: string;
}

interface QuizAttempt {
  id: string;
  score: number | null;
  totalQuestions: number;
  percentage: number;
  completedAt: string | null;
  answers: number[];
}

type Difficulty = "easy" | "medium" | "hard";

const DIFFICULTIES: {
  value: Difficulty;
  label: string;
  Icon: LucideIcon;
  badgeClass: string;
  iconBoxClass: string;
  description: string;
}[] = [
  {
    value: "easy",
    label: "Easy",
    Icon: Brain,
    badgeClass: "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25",
    iconBoxClass: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/25",
    description: "Basic recall and foundational understanding",
  },
  {
    value: "medium",
    label: "Medium",
    Icon: BookOpen,
    badgeClass: "bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25",
    iconBoxClass: "bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25",
    description: "Comprehension and applied concepts",
  },
  {
    value: "hard",
    label: "Hard",
    Icon: RotateCcw,
    badgeClass: "bg-[#744BFF]/15 text-[#A98FFF] border border-[#744BFF]/30",
    iconBoxClass: "bg-[#744BFF]/15 text-[#A98FFF] border border-[#744BFF]/30",
    description: "Deep analysis and critical thinking",
  },
];

export default function QuizzesPage() {
  const searchParams = useSearchParams();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>("");
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>("medium");
  const [questionCount, setQuestionCount] = useState(5);
  const [searchQuery, setSearchQuery] = useState("");
  const [takingQuiz, setTakingQuiz] = useState<Quiz | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<number[]>([]);
  const [quizQuestions, setQuizQuestions] = useState<QuizQuestion[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [quizResult, setQuizResult] = useState<QuizAttempt | null>(null);

  const documentIdFromUrl = searchParams.get("documentId");

  useEffect(() => {
    if (documentIdFromUrl) {
      setSelectedDocumentId(documentIdFromUrl);
      setShowGenerate(true);
    }
    fetchQuizzes();
    fetchDocuments();
  }, [documentIdFromUrl]);

  const fetchQuizzes = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/quizzes");
      const data = await response.json();
      if (data.quizzes) {
        setQuizzes(data.quizzes);
      }
    } catch {
      toast.error("Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await fetch("/api/documents");
      const data = await response.json();
      if (data.documents) {
        setDocuments(
          data.documents.filter((d: Document) => d.processingStatus === "completed")
        );
      }
    } catch {
      toast.error("Failed to load documents");
    }
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDocumentId) {
      toast.error("Please select a document");
      return;
    }

    setGenerating(selectedDocumentId);

    try {
      const response = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDocumentId,
          questionCount,
          difficulty: selectedDifficulty,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to create quiz");
        return;
      }

      toast.success("Quiz created successfully");
      setShowGenerate(false);
      setSelectedDocumentId("");
      setQuestionCount(5);
      fetchQuizzes();
    } catch {
      toast.error("Failed to create quiz");
    } finally {
      setGenerating(null);
    }
  };

  const handleStartQuiz = async (quiz: Quiz) => {
    try {
      const response = await fetch(`/api/quizzes/${quiz.id}`);
      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to load quiz");
        return;
      }

      setQuizQuestions(data.questions);
      setTakingQuiz(quiz);
      setCurrentQuestionIndex(0);
      setUserAnswers(new Array(data.questions.length).fill(-1));
      setQuizResult(null);
    } catch {
      toast.error("Failed to load quiz");
    }
  };

  const handleAnswer = (questionIndex: number, answer: number) => {
    setUserAnswers((prev) => {
      const newAnswers = [...prev];
      newAnswers[questionIndex] = answer;
      return newAnswers;
    });
  };

  const handleSubmitQuiz = async () => {
    if (!takingQuiz) return;
    if (userAnswers.includes(-1)) {
      toast.error("Please answer all questions");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`/api/quizzes/${takingQuiz.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: userAnswers }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to submit quiz");
        return;
      }

      setQuizResult(data.attempt);
      toast.success(`Quiz completed! Score: ${data.attempt.percentage}%`);
    } catch {
      toast.error("Failed to submit quiz");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this quiz?")) return;

    try {
      const response = await fetch(`/api/quizzes/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Failed to delete quiz");
        return;
      }

      toast.success("Quiz deleted");
      fetchQuizzes();
    } catch {
      toast.error("Delete failed");
    }
  };

  const filteredQuizzes = quizzes
    .filter((quiz) => {
      if (searchQuery && !quiz.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getDifficultyInfo = (difficulty: string) => {
    return DIFFICULTIES.find((d) => d.value === difficulty) || DIFFICULTIES[1];
  };

  if (quizResult && takingQuiz) {
    const passed = quizResult.percentage >= 70;
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setTakingQuiz(null);
              setQuizResult(null);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to quizzes
          </button>
        </div>

        <div className="sf-card p-6 sm:p-8">
          <div className="text-center mb-8">
            <div
              className={`inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-4 border ${
                passed
                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400"
                  : "bg-[#247BFF]/15 border-[#247BFF]/30 text-[#168BFF]"
              }`}
            >
              <Award className="w-10 h-10" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] mb-2">
              {passed ? "Great Job!" : "Keep Practicing"}
            </h1>
            <p className="text-sm text-[#AAB5D1]">{takingQuiz.title}</p>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 mb-8">
            <div className="text-center p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl">
              <p className="text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
                {quizResult.score}/{quizResult.totalQuestions}
              </p>
              <p className="text-xs text-[#AAB5D1] mt-1">Correct</p>
            </div>
            <div className="text-center p-4 bg-[#0B1233] border border-[#247BFF]/30 rounded-xl">
              <p className="text-2xl sm:text-3xl font-bold sf-gradient-text">
                {quizResult.percentage}%
              </p>
              <p className="text-xs text-[#AAB5D1] mt-1">Score</p>
            </div>
            <div className="text-center p-4 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl">
              <p className="text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
                {quizResult.totalQuestions}
              </p>
              <p className="text-xs text-[#AAB5D1] mt-1">Questions</p>
            </div>
          </div>

          <div className="space-y-4">
            {quizQuestions.map((question, index) => {
              const userAnswer = userAnswers[index];
              const isCorrect = userAnswer === question.correctAnswer;
              return (
                <div
                  key={question.id}
                  className="p-4 sm:p-5 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-xl"
                >
                  <div className="flex items-start justify-between gap-4 mb-3">
                    <p className="font-medium text-[#F8FAFF]">
                      Q{index + 1}. {question.question}
                    </p>
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                        isCorrect
                          ? "bg-emerald-500/15 text-emerald-400"
                          : "bg-red-500/15 text-red-400"
                      }`}
                    >
                      {isCorrect ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <XCircle className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {question.options.map((option, optIndex) => (
                      <div
                        key={optIndex}
                        className={`flex items-center gap-3 p-2.5 rounded-lg text-sm ${
                          optIndex === question.correctAnswer
                            ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-100"
                            : optIndex === userAnswer
                            ? "bg-red-500/15 border border-red-500/30 text-red-200"
                            : "bg-[#101A3D] border border-[rgba(148,163,184,0.12)] text-[#AAB5D1]"
                        }`}
                      >
                        <span
                          className={`w-6 h-6 rounded-full border flex items-center justify-center text-xs font-semibold shrink-0 ${
                            optIndex === question.correctAnswer
                              ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                              : optIndex === userAnswer
                              ? "border-red-400 bg-red-500/20 text-red-300"
                              : "border-[rgba(148,163,184,0.25)] text-[#7785A8]"
                          }`}
                        >
                          {String.fromCharCode(65 + optIndex)}
                        </span>
                        <span>{option}</span>
                      </div>
                    ))}
                  </div>
                  {question.explanation && (
                    <div className="mt-3 p-3 bg-[#17234A] border border-[#247BFF]/25 rounded-lg">
                      <p className="text-xs sm:text-sm text-[#AAB5D1]">
                        <strong className="text-[#168BFF]">Explanation:</strong>{" "}
                        {question.explanation}
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex justify-center mt-8">
            <button
              type="button"
              onClick={() => {
                setTakingQuiz(null);
                setQuizResult(null);
              }}
              className="px-6 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
            >
              Back to Quizzes
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (takingQuiz) {
    const question = quizQuestions[currentQuestionIndex];
    const progress = ((currentQuestionIndex + 1) / quizQuestions.length) * 100;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setTakingQuiz(null);
              setQuizQuestions([]);
            }}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Quit Quiz
          </button>
          <span className="text-xs text-[#7785A8]">{takingQuiz.title}</span>
        </div>

        <div className="sf-card p-6 sm:p-8">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-[#F8FAFF]">
                Question {currentQuestionIndex + 1} of {quizQuestions.length}
              </span>
              <span className="text-xs font-medium text-[#168BFF]">
                {Math.round(progress)}% complete
              </span>
            </div>
            <div className="h-2 bg-[#0B1233] border border-[rgba(148,163,184,0.16)] rounded-full overflow-hidden">
              <div
                className="h-full sf-gradient-brand rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="space-y-6">
            <p className="text-lg font-semibold text-[#F8FAFF] leading-snug">
              {question.question}
            </p>
            <div className="space-y-3">
              {question.options.map((option, index) => {
                const selected = userAnswers[currentQuestionIndex] === index;
                return (
                  <button
                    type="button"
                    key={index}
                    onClick={() => handleAnswer(currentQuestionIndex, index)}
                    disabled={userAnswers[currentQuestionIndex] !== -1}
                    className={`w-full text-left p-4 rounded-xl border transition-all ${
                      selected
                        ? "border-[#247BFF] bg-[#17234A] ring-1 ring-[#247BFF]/50"
                        : "border-[rgba(148,163,184,0.16)] bg-[#0B1233] hover:border-[#247BFF]/45 hover:bg-[#17234A]/60"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-8 h-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${
                          selected
                            ? "border-transparent sf-gradient-brand text-[#F8FAFF]"
                            : "border-[rgba(148,163,184,0.25)] text-[#AAB5D1]"
                        }`}
                      >
                        {String.fromCharCode(65 + index)}
                      </span>
                      <span className="text-sm sm:text-base text-[#F8FAFF]">{option}</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-[rgba(148,163,184,0.16)]">
              <button
                type="button"
                onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-4 py-2 rounded-xl text-sm font-medium text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:text-[#F8FAFF] disabled:opacity-40"
              >
                Previous
              </button>

              <div className="flex flex-wrap gap-1.5">
                {quizQuestions.map((_, i) => (
                  <button
                    type="button"
                    key={i}
                    onClick={() => setCurrentQuestionIndex(i)}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold transition-all ${
                      i === currentQuestionIndex
                        ? "sf-gradient-brand text-[#F8FAFF]"
                        : userAnswers[i] !== -1
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "bg-[#0B1233] text-[#7785A8] border border-[rgba(148,163,184,0.16)] hover:text-[#F8FAFF]"
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>

              {currentQuestionIndex === quizQuestions.length - 1 ? (
                <button
                  type="button"
                  onClick={handleSubmitQuiz}
                  disabled={submitting || userAnswers.includes(-1)}
                  className="px-6 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50"
                >
                  {submitting ? "Submitting..." : "Submit Quiz"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() =>
                    setCurrentQuestionIndex((prev) =>
                      Math.min(quizQuestions.length - 1, prev + 1)
                    )
                  }
                  className="px-6 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
                >
                  Next
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
            Quiz Generator
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
            Generate and take adaptive multiple-choice quizzes from your documents
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGenerate(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168BFF]"
        >
          <Plus className="w-4 h-4" />
          Create Quiz
        </button>
      </div>

      {showGenerate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-quiz-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl shadow-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 id="create-quiz-title" className="text-xl font-bold text-[#F8FAFF]">
                Create Quiz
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

            <form onSubmit={handleGenerate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Select Document
                </label>
                <select
                  value={selectedDocumentId}
                  onChange={(e) => setSelectedDocumentId(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                  required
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
                  Difficulty
                </label>
                <div className="grid gap-2.5">
                  {DIFFICULTIES.map((diff) => {
                    const DiffIcon = diff.Icon;
                    const active = selectedDifficulty === diff.value;
                    return (
                      <button
                        key={diff.value}
                        type="button"
                        onClick={() => setSelectedDifficulty(diff.value)}
                        className={`p-3.5 rounded-xl border text-left transition-all flex items-center gap-3 ${
                          active
                            ? "border-[#247BFF] bg-[#17234A] ring-1 ring-[#247BFF]/50"
                            : "border-[rgba(148,163,184,0.16)] bg-[#0B1233] hover:border-[#247BFF]/40"
                        }`}
                      >
                        <div
                          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${diff.iconBoxClass}`}
                        >
                          <DiffIcon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#F8FAFF]">{diff.label}</p>
                          <p className="text-xs text-[#AAB5D1]">{diff.description}</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Number of Questions
                </label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={questionCount}
                  onChange={(e) =>
                    setQuestionCount(Math.min(20, Math.max(1, parseInt(e.target.value, 10) || 1)))
                  }
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerate(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-sm text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:text-[#F8FAFF]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={Boolean(generating) || !selectedDocumentId}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    "Create Quiz"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="sf-card overflow-hidden">
        <div className="p-4 border-b border-[rgba(148,163,184,0.16)]">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7785A8]" />
            <input
              type="text"
              placeholder="Search quizzes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#247BFF] animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#AAB5D1]">Loading quizzes...</p>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-4">
              <HelpCircle className="w-8 h-8 text-[#7785A8]" />
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFF] mb-1.5">
              {searchQuery ? "No quizzes found" : "No quizzes yet"}
            </h3>
            <p className="text-sm text-[#AAB5D1] mb-6">
              {searchQuery
                ? "Try adjusting your search query"
                : "Create your first practice quiz from an uploaded document"}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={() => setShowGenerate(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
              >
                <Plus className="w-4 h-4" />
                Create Quiz
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {filteredQuizzes.map((quiz) => {
              const diffInfo = getDifficultyInfo(quiz.difficulty);
              const attemptCount = quiz.attemptCount ?? 0;
              const recentAttempts = quiz.attempts ?? [];
              return (
                <div
                  key={quiz.id}
                  className="p-4 hover:bg-[#17234A]/65 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span
                        className={`px-2.5 py-0.5 text-xs font-medium rounded-full ${diffInfo.badgeClass}`}
                      >
                        {diffInfo.label}
                      </span>
                      <span className="text-xs text-[#AAB5D1]">
                        {quiz.questionCount} questions
                      </span>
                      <span className="text-xs text-[#7785A8]">• {quiz.documentTitle}</span>
                      {attemptCount > 0 && quiz.bestPercentage !== null && quiz.bestPercentage !== undefined && (
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full ${
                            quiz.bestPercentage >= 70
                              ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/25"
                              : "bg-amber-500/15 text-amber-300 border border-amber-500/25"
                          }`}
                        >
                          Best: {quiz.bestPercentage}% • {attemptCount}{" "}
                          {attemptCount === 1 ? "attempt" : "attempts"}
                        </span>
                      )}
                    </div>
                    <h3 className="font-medium text-[#F8FAFF] truncate">{quiz.title}</h3>
                    <p className="text-xs text-[#7785A8] mt-1">
                      {formatDistanceToNow(new Date(quiz.createdAt), { addSuffix: true })}
                    </p>
                    {recentAttempts.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-[#7785A8]">Recent attempts:</span>
                        {recentAttempts.slice(0, 3).map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0B1233] border border-[rgba(148,163,184,0.16)] text-[11px] text-[#CBD5E1]"
                          >
                            {att.score ?? 0}/{att.totalQuestions} ({att.percentage}%)
                            {att.completedAt && (
                              <span className="text-[#7785A8]">
                                •{" "}
                                {formatDistanceToNow(new Date(att.completedAt), {
                                  addSuffix: true,
                                })}
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => handleStartQuiz(quiz)}
                      className="px-4 py-2 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover inline-flex items-center gap-1.5"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Take Quiz
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(quiz.id)}
                      className="p-2 text-[#AAB5D1] hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors"
                      title="Delete quiz"
                      aria-label={`Delete ${quiz.title}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
