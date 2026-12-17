"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  FileStack,
  Plus,
  Search,
  BookOpen,
  Brain,
  Key,
  RotateCcw,
  Loader2,
  ChevronLeft,
  Trash2,
  Download,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { MarkdownContent } from "@/components/ui/markdown-content";

interface Document {
  id: string;
  title: string;
  processingStatus: string;
}

interface Summary {
  id: string;
  title: string;
  type: string;
  documentId: string;
  documentTitle: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

type SummaryType = "complete" | "chapter" | "concepts" | "definitions" | "revision";

const SUMMARY_TYPES: {
  value: SummaryType;
  label: string;
  icon: React.ReactNode;
  description: string;
}[] = [
  {
    value: "complete",
    label: "Complete Summary",
    icon: <FileStack className="w-4 h-4 text-[#168BFF]" />,
    description: "Comprehensive overview of the entire document",
  },
  {
    value: "chapter",
    label: "Chapter Summary",
    icon: <BookOpen className="w-4 h-4 text-[#247BFF]" />,
    description: "Detailed summary of a specific chapter or section",
  },
  {
    value: "concepts",
    label: "Key Concepts",
    icon: <Brain className="w-4 h-4 text-[#744BFF]" />,
    description: "Important concepts with definitions and relationships",
  },
  {
    value: "definitions",
    label: "Definitions",
    icon: <Key className="w-4 h-4 text-[#168BFF]" />,
    description: "Key terms and their precise definitions",
  },
  {
    value: "revision",
    label: "Revision Notes",
    icon: <RotateCcw className="w-4 h-4 text-[#744BFF]" />,
    description: "Concise notes optimized for exam revision",
  },
];

export default function SummariesPage() {
  const searchParams = useSearchParams();
  const [summaries, setSummaries] = useState<Summary[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState<string | null>(null);
  const [showGenerate, setShowGenerate] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>("");
  const [selectedType, setSelectedType] = useState<SummaryType>("complete");
  const [chapterTitle, setChapterTitle] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewingSummary, setViewingSummary] = useState<Summary | null>(null);

  const documentIdFromUrl = searchParams.get("documentId");

  useEffect(() => {
    if (documentIdFromUrl) {
      setSelectedDocumentId(documentIdFromUrl);
      setShowGenerate(true);
    }
    fetchSummaries();
    fetchDocuments();
  }, [documentIdFromUrl]);

  const fetchSummaries = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/summaries");
      const data = await response.json();
      if (data.summaries) {
        setSummaries(data.summaries);
      }
    } catch {
      toast.error("Failed to load summaries");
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
      const response = await fetch("/api/summaries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          documentId: selectedDocumentId,
          type: selectedType,
          chapterTitle: selectedType === "chapter" ? chapterTitle : undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to generate summary");
        return;
      }

      toast.success("Summary generated successfully");
      setShowGenerate(false);
      setSelectedDocumentId("");
      setChapterTitle("");
      fetchSummaries();
    } catch {
      toast.error("Failed to generate summary");
    } finally {
      setGenerating(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this summary?")) return;

    try {
      const response = await fetch(`/api/summaries/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Failed to delete summary");
        return;
      }

      toast.success("Summary deleted");
      fetchSummaries();
    } catch {
      toast.error("Delete failed");
    }
  };

  const handleDownload = (summary: Summary) => {
    const blob = new Blob([summary.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${summary.title}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredSummaries = summaries
    .filter((summary) => {
      if (searchQuery && !summary.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const getTypeInfo = (type: string) => {
    return SUMMARY_TYPES.find((t) => t.value === type) || SUMMARY_TYPES[0];
  };

  if (viewingSummary) {
    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setViewingSummary(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-[#AAB5D1] hover:text-[#F8FAFF] transition-colors"
          >
            <ChevronLeft className="w-4 h-4" />
            Back to summaries
          </button>
          <button
            type="button"
            onClick={() => handleDownload(viewingSummary)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-[#101A3D] border border-[rgba(148,163,184,0.2)] text-[#F8FAFF] hover:bg-[#17234A] hover:border-[#247BFF]/45 transition-colors"
          >
            <Download className="w-4 h-4 text-[#168BFF]" />
            Download Markdown
          </button>
        </div>

        <article className="sf-card p-6 sm:p-8 max-w-none">
          <header className="mb-6 pb-5 border-b border-[rgba(148,163,184,0.16)]">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB5D1] mb-2.5">
              <span className="px-2.5 py-0.5 bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25 rounded-md font-medium">
                {getTypeInfo(viewingSummary.type).label}
              </span>
              <span className="text-[#7785A8]">•</span>
              <span>{viewingSummary.documentTitle}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF]">
              {viewingSummary.title}
            </h1>
            <p className="text-xs text-[#7785A8] mt-2">
              Generated {formatDistanceToNow(new Date(viewingSummary.createdAt), { addSuffix: true })}
            </p>
          </header>
          <MarkdownContent
            content={viewingSummary.content}
            className="text-sm sm:text-base text-[#AAB5D1] leading-relaxed"
          />
        </article>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
            Study Notes & Summaries
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
            AI-generated summaries, key concepts, and exam revision notes
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowGenerate(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168BFF]"
        >
          <Plus className="w-4 h-4" />
          Generate Summary
        </button>
      </div>

      {showGenerate && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="generate-summary-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl shadow-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-2xl p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 id="generate-summary-title" className="text-xl font-bold text-[#F8FAFF]">
                Generate Summary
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

            <form onSubmit={handleGenerate} className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-2">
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
                <label className="block text-sm font-medium text-[#AAB5D1] mb-2">
                  Summary Format
                </label>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {SUMMARY_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setSelectedType(type.value)}
                      className={`p-3.5 rounded-xl border text-left transition-all ${
                        selectedType === type.value
                          ? "border-[#247BFF] bg-[#17234A] ring-1 ring-[#247BFF]/50"
                          : "border-[rgba(148,163,184,0.16)] bg-[#0B1233] hover:border-[#247BFF]/40 hover:bg-[#17234A]/60"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        {type.icon}
                        <span className="text-sm font-semibold text-[#F8FAFF]">
                          {type.label}
                        </span>
                      </div>
                      <p className="text-xs text-[#AAB5D1] leading-snug">
                        {type.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {selectedType === "chapter" && (
                <div>
                  <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                    Chapter / Section Title
                  </label>
                  <input
                    type="text"
                    value={chapterTitle}
                    onChange={(e) => setChapterTitle(e.target.value)}
                    placeholder="e.g., Chapter 3: Neural Networks"
                    className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                    required
                  />
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGenerate(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-sm text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:text-[#F8FAFF] transition-colors"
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
                      Generating...
                    </>
                  ) : (
                    "Generate Summary"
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
              placeholder="Search study notes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#247BFF] animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#AAB5D1]">Loading summaries...</p>
          </div>
        ) : filteredSummaries.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-4">
              <FileStack className="w-8 h-8 text-[#7785A8]" />
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFF] mb-1.5">
              {searchQuery ? "No summaries found" : "No summaries yet"}
            </h3>
            <p className="text-sm text-[#AAB5D1] mb-6">
              {searchQuery
                ? "Try adjusting your search query"
                : "Generate structured notes from your uploaded documents"}
            </p>
            {!searchQuery && (
              <button
                type="button"
                onClick={() => setShowGenerate(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
              >
                <Plus className="w-4 h-4" />
                Generate Summary
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {filteredSummaries.map((summary) => {
              const typeInfo = getTypeInfo(summary.type);
              return (
                <div
                  key={summary.id}
                  className="p-4 hover:bg-[#17234A]/65 transition-colors"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div
                      className="flex-1 min-w-0 cursor-pointer group"
                      onClick={() => setViewingSummary(summary)}
                    >
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/25 text-xs font-medium rounded-md">
                          {typeInfo.label}
                        </span>
                        <span className="text-xs text-[#AAB5D1]">
                          {summary.documentTitle}
                        </span>
                      </div>
                      <h3 className="font-medium text-[#F8FAFF] truncate group-hover:text-[#168BFF] transition-colors">
                        {summary.title}
                      </h3>
                      <p className="text-xs text-[#7785A8] mt-1">
                        {formatDistanceToNow(new Date(summary.createdAt), { addSuffix: true })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleDownload(summary)}
                        className="p-2 text-[#AAB5D1] hover:text-[#168BFF] hover:bg-[#247BFF]/15 rounded-lg transition-colors"
                        title="Download Markdown"
                        aria-label={`Download ${summary.title}`}
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(summary.id)}
                        className="p-2 text-[#AAB5D1] hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors"
                        title="Delete summary"
                        aria-label={`Delete ${summary.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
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
