"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  FileText,
  Plus,
  Search,
  Filter,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle,
  Clock,
  MessageSquare,
  FileStack,
  HelpCircle,
  Upload,
  X,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";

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

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("");
  const [showUpload, setShowUpload] = useState(false);
  const [uploadSubject, setUploadSubject] = useState("");

  useEffect(() => {
    fetchDocuments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/documents");
      const data = await response.json();
      if (data.documents) {
        setDocuments(data.documents);
      }
    } catch {
      toast.error("Failed to load documents");
    } finally {
      setLoading(false);
    }
  };

  const handleUpload = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const formData = new FormData(form);
    const file = formData.get("file") as File;

    if (!file) {
      toast.error("Please select a file");
      return;
    }

    setUploading(true);

    try {
      const uploadData = new FormData();
      uploadData.append("file", file);
      if (uploadSubject) {
        uploadData.append("subject", uploadSubject);
      }

      const response = await fetch("/api/documents/upload", {
        method: "POST",
        body: uploadData,
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Upload failed");
        return;
      }

      toast.success("Document uploaded successfully");
      setShowUpload(false);
      setUploadSubject("");
      form.reset();
      fetchDocuments();
    } catch {
      toast.error("Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this document?")) return;

    try {
      const response = await fetch(`/api/documents/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Failed to delete document");
        return;
      }

      toast.success("Document deleted");
      fetchDocuments();
    } catch {
      toast.error("Delete failed");
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />;
      case "processing":
        return <Loader2 className="w-3.5 h-3.5 text-amber-400 animate-spin" />;
      case "failed":
        return <AlertCircle className="w-3.5 h-3.5 text-red-400" />;
      default:
        return <Clock className="w-3.5 h-3.5 text-[#7785A8]" />;
    }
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

  const filteredDocuments = documents
    .filter((doc) => {
      if (searchQuery && !doc.title.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false;
      }
      if (subjectFilter && doc.subject !== subjectFilter) {
        return false;
      }
      return true;
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const subjects = [...new Set(documents.map((d) => d.subject).filter(Boolean))] as string[];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#F8FAFF] tracking-tight">
            Document Library
          </h1>
          <p className="text-sm sm:text-base text-[#AAB5D1] mt-1">
            Upload, organize, and study your academic PDFs with ScholarFlow
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload(true)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#168BFF]"
        >
          <Plus className="w-4 h-4" />
          Upload Document
        </button>
      </div>

      {showUpload && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upload-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl shadow-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#247BFF]/15 border border-[#247BFF]/30 flex items-center justify-center">
                  <Upload className="w-4 h-4 text-[#168BFF]" />
                </div>
                <h2 id="upload-modal-title" className="text-lg font-bold text-[#F8FAFF]">
                  Upload Document
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close upload modal"
                onClick={() => setShowUpload(false)}
                className="p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleUpload} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  PDF File
                </label>
                <input
                  type="file"
                  name="file"
                  accept=".pdf"
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#17234A] file:text-[#F8FAFF] hover:file:bg-[#247BFF]/30 focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
                <p className="text-xs text-[#7785A8] mt-1.5">Max 10MB, PDF format only</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Subject (optional)
                </label>
                <input
                  type="text"
                  value={uploadSubject}
                  onChange={(e) => setUploadSubject(e.target.value)}
                  placeholder="e.g., Computer Science, Molecular Biology"
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUpload(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-sm text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:text-[#F8FAFF] transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="flex-1 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50 inline-flex items-center justify-center gap-2"
                >
                  {uploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    "Upload"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="sf-card overflow-hidden">
        <div className="p-4 border-b border-[rgba(148,163,184,0.16)] flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7785A8]" />
            <input
              type="text"
              placeholder="Search documents..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF]"
            />
          </div>
          {subjects.length > 0 && (
            <div className="relative">
              <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#7785A8]" />
              <select
                value={subjectFilter}
                onChange={(e) => setSubjectFilter(e.target.value)}
                className="w-full sm:w-auto pl-10 pr-8 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 appearance-none"
              >
                <option value="">All Subjects</option>
                {subjects.map((subject) => (
                  <option key={subject} value={subject}>
                    {subject}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {loading ? (
          <div className="p-12 text-center">
            <Loader2 className="w-8 h-8 text-[#247BFF] animate-spin mx-auto mb-3" />
            <p className="text-sm text-[#AAB5D1]">Loading documents...</p>
          </div>
        ) : filteredDocuments.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#17234A] border border-[rgba(148,163,184,0.16)] flex items-center justify-center mx-auto mb-4">
              <FileText className="w-8 h-8 text-[#7785A8]" />
            </div>
            <h3 className="text-lg font-semibold text-[#F8FAFF] mb-1.5">
              {searchQuery || subjectFilter ? "No documents found" : "No documents yet"}
            </h3>
            <p className="text-sm text-[#AAB5D1] mb-6">
              {searchQuery || subjectFilter
                ? "Try adjusting your search query or subject filter"
                : "Upload your first academic PDF to analyze, summarize, and quiz yourself"}
            </p>
            {!searchQuery && !subjectFilter && (
              <button
                type="button"
                onClick={() => setShowUpload(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-sm text-[#F8FAFF] sf-gradient-brand-hover"
              >
                <Plus className="w-4 h-4" />
                Upload Document
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[rgba(148,163,184,0.12)]">
            {filteredDocuments.map((doc) => (
              <div
                key={doc.id}
                className="p-4 hover:bg-[#17234A]/65 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <Link
                  href={`/chat?documentId=${doc.id}`}
                  className="flex-1 min-w-0 flex items-center gap-4 group"
                >
                  <div className="w-12 h-12 bg-[#247BFF]/15 border border-[#247BFF]/25 rounded-xl flex items-center justify-center shrink-0 group-hover:bg-[#247BFF]/25 transition-colors">
                    <FileText className="w-6 h-6 text-[#168BFF]" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-medium text-[#F8FAFF] group-hover:text-[#168BFF] transition-colors truncate">
                      {doc.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#AAB5D1] mt-1">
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
                      <span className="text-[#7785A8]">•</span>
                      <span className="text-[#7785A8]">
                        {formatDistanceToNow(new Date(doc.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </Link>

                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                  <span
                    className={`px-2.5 py-1 text-xs font-medium rounded-full flex items-center gap-1.5 mr-1 ${getStatusColor(doc.processingStatus)}`}
                  >
                    {getStatusIcon(doc.processingStatus)}
                    {doc.processingStatus}
                  </span>
                  <Link
                    href={`/chat?documentId=${doc.id}`}
                    className="p-2 text-[#AAB5D1] hover:text-[#168BFF] hover:bg-[#247BFF]/15 rounded-lg transition-colors"
                    title="Chat with this document"
                    aria-label={`Chat with ${doc.title}`}
                  >
                    <MessageSquare className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/summaries?documentId=${doc.id}`}
                    className="p-2 text-[#AAB5D1] hover:text-[#247BFF] hover:bg-[#247BFF]/15 rounded-lg transition-colors"
                    title="Generate summary"
                    aria-label={`Generate summary for ${doc.title}`}
                  >
                    <FileStack className="w-4 h-4" />
                  </Link>
                  <Link
                    href={`/quizzes?documentId=${doc.id}`}
                    className="p-2 text-[#AAB5D1] hover:text-[#744BFF] hover:bg-[#744BFF]/15 rounded-lg transition-colors"
                    title="Create quiz"
                    aria-label={`Create quiz for ${doc.title}`}
                  >
                    <HelpCircle className="w-4 h-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 text-[#AAB5D1] hover:text-red-400 hover:bg-red-500/15 rounded-lg transition-colors"
                    title="Delete document"
                    aria-label={`Delete ${doc.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
