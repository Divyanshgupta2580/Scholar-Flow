"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import {
  Send,
  FileText,
  Plus,
  MessageSquare,
  Loader2,
  ChevronLeft,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  BookOpen,
  User,
  Square,
  Sparkles,
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { ScholarFlowMark } from "@/components/brand/scholarflow-logo";
import { MarkdownContent } from "@/components/ui/markdown-content";

interface Conversation {
  id: string;
  title: string;
  documentId?: string | null;
  updatedAt: string;
}

interface SourceCitation {
  id?: string;
  chunkId?: string;
  documentId?: string;
  title?: string;
  documentTitle?: string;
  pageNumber?: number;
  similarity?: number;
}

interface DocumentItem {
  id: string;
  title: string;
  processingStatus: string;
}

function getMessageText(message: UIMessage): string {
  if (!Array.isArray(message.parts)) return "";
  return message.parts
    .filter((part): part is { type: "text"; text: string } => part.type === "text")
    .map((part) => part.text)
    .join("");
}

function getMessageSources(message: UIMessage): SourceCitation[] {
  if (!Array.isArray(message.parts)) return [];
  const sources: SourceCitation[] = [];
  for (const part of message.parts) {
    if (part.type === "data-sources" && "data" in part && Array.isArray(part.data)) {
      sources.push(...(part.data as SourceCitation[]));
    }
  }
  return sources;
}

export default function ChatPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatTitle, setNewChatTitle] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [desktopSidebarOpen, setDesktopSidebarOpen] = useState(true);
  const [input, setInput] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedConversationRef = useRef<string | null>(null);
  const selectedDocumentRef = useRef<string | null>(null);

  selectedConversationRef.current = selectedConversationId;
  selectedDocumentRef.current = selectedDocumentId;

  const documentIdFromUrl = searchParams.get("documentId");
  const conversationIdFromUrl = searchParams.get("conversationId");

  useEffect(() => {
    if (documentIdFromUrl) {
      setSelectedDocumentId(documentIdFromUrl);
    }
    if (conversationIdFromUrl) {
      setSelectedConversationId(conversationIdFromUrl);
    }
    fetchConversations();
    fetchDocuments();
  }, [documentIdFromUrl, conversationIdFromUrl]);

  const fetchConversations = async () => {
    try {
      const response = await fetch("/api/conversations");
      const data = await response.json();
      if (data.conversations) {
        setConversations(data.conversations);
      }
    } catch {
      toast.error("Failed to load conversations");
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await fetch("/api/documents");
      const data = await response.json();
      if (data.documents) {
        setDocuments(
          data.documents.filter((d: DocumentItem) => d.processingStatus === "completed")
        );
      }
    } catch {
      toast.error("Failed to load documents");
    }
  };

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        prepareSendMessagesRequest: ({ messages }) => {
          const lastMessage = messages[messages.length - 1];
          const text = lastMessage ? getMessageText(lastMessage) : "";
          return {
            body: {
              message: text,
              conversationId: selectedConversationRef.current ?? undefined,
              documentId: selectedDocumentRef.current ?? undefined,
            },
          };
        },
      }),
    []
  );

  const { messages, setMessages, sendMessage, status, stop } = useChat({
    transport,
    onData: (dataPart) => {
      if (
        dataPart &&
        typeof dataPart === "object" &&
        "type" in dataPart &&
        dataPart.type === "data-conversation-id" &&
        "data" in dataPart &&
        typeof dataPart.data === "string"
      ) {
        setSelectedConversationId(dataPart.data);
      }
    },
    onFinish: () => {
      fetchConversations();
    },
    onError: (error) => {
      toast.error("Failed to send message");
      console.error(error);
    },
  });

  const isLoading = status === "streaming" || status === "submitted";

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleChatSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    setInput("");
    await sendMessage({ text: trimmed });
  };

  const handleNewChat = async () => {
    if (!newChatTitle.trim()) return;

    try {
      const response = await fetch("/api/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newChatTitle,
          documentId: selectedDocumentId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        toast.error(data.error || "Failed to create conversation");
        return;
      }

      setShowNewChat(false);
      setNewChatTitle("");
      setSelectedConversationId(data.conversation.id);
      setMessages([]);
      fetchConversations();
      router.replace(`/chat?conversationId=${data.conversation.id}`);
    } catch {
      toast.error("Failed to create conversation");
    }
  };

  const handleSelectConversation = async (conversationId: string) => {
    setSelectedConversationId(conversationId);
    setSidebarOpen(false);
    router.replace(`/chat?conversationId=${conversationId}`);
    try {
      const response = await fetch(`/api/conversations/${conversationId}`);
      if (response.ok) {
        const data = await response.json();
        if (Array.isArray(data.messages)) {
          const loaded: UIMessage[] = data.messages.map(
            (m: { id: string; role: "user" | "assistant"; content: string; sources?: SourceCitation[] }) => ({
              id: m.id,
              role: m.role,
              parts: [
                { type: "text" as const, text: m.content },
                ...(m.sources && m.sources.length > 0
                  ? [{ type: "data-sources" as const, data: m.sources }]
                  : []),
              ],
            })
          );
          setMessages(loaded);
        }
      }
    } catch {
      toast.error("Failed to load conversation messages");
    }
  };

  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!confirm("Delete this conversation?")) return;

    try {
      const response = await fetch(`/api/conversations/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        toast.error("Failed to delete conversation");
        return;
      }

      toast.success("Conversation deleted");
      fetchConversations();
      if (selectedConversationId === id) {
        setSelectedConversationId(null);
        setMessages([]);
        router.replace("/chat");
      }
    } catch {
      toast.error("Delete failed");
    }
  };

  const activeConversationTitle = selectedConversationId
    ? conversations.find((c) => c.id === selectedConversationId)?.title || "Conversation"
    : "ScholarFlow AI Assistant";

  const activeDocumentTitle = selectedDocumentId
    ? documents.find((d) => d.id === selectedDocumentId)?.title
    : null;

  return (
    <div className="h-[calc(100vh-9.5rem)] lg:h-[calc(100vh-7.5rem)] sf-card overflow-hidden flex flex-col">
      <div className="flex flex-1 overflow-hidden relative">
        {/* Chat history & document scope sidebar */}
        <aside
          className={`fixed lg:static inset-y-0 left-0 z-40 bg-[#0B1233] border-[rgba(148,163,184,0.16)] flex flex-col transition-all duration-200 ${
            sidebarOpen ? "translate-x-0 w-80 border-r" : "-translate-x-full w-80 border-r lg:translate-x-0"
          } ${desktopSidebarOpen ? "lg:w-80 lg:border-r" : "lg:w-0 lg:overflow-hidden lg:border-r-0"}`}
        >
          <div className="p-4 border-b border-[rgba(148,163,184,0.16)] flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#F8FAFF] uppercase tracking-wider">
              Conversations
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowNewChat(true)}
                title="New conversation"
                className="p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDesktopSidebarOpen(false)}
                className="hidden lg:inline-flex p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
                aria-label="Close conversations sidebar"
                title="Close conversations sidebar"
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="lg:hidden p-1.5 rounded-lg text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A]"
                aria-label="Close chat sidebar"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
            {conversations.length === 0 ? (
              <div className="text-center py-8 px-3 text-[#7785A8]">
                <MessageSquare className="w-9 h-9 mx-auto mb-2 opacity-60" />
                <p className="text-xs">No conversations yet</p>
              </div>
            ) : (
              conversations.map((conv) => (
                <div
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleSelectConversation(conv.id);
                    }
                  }}
                  className={`group w-full text-left p-3 rounded-xl transition-all flex items-center justify-between gap-2 cursor-pointer ${
                    selectedConversationId === conv.id
                      ? "bg-[#17234A] border border-[#247BFF]/40 text-[#F8FAFF]"
                      : "text-[#AAB5D1] hover:bg-[#101A3D] hover:text-[#F8FAFF] border border-transparent"
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{conv.title}</p>
                    <p className="text-xs text-[#7785A8] mt-0.5">
                      {formatDistanceToNow(new Date(conv.updatedAt), { addSuffix: true })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteConversation(conv.id, e)}
                    aria-label={`Delete ${conv.title}`}
                    className="p-1 text-[#7785A8] hover:text-red-400 hover:bg-red-500/15 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          <div className="p-3.5 border-t border-[rgba(148,163,184,0.16)] max-h-56 overflow-y-auto">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#7785A8] mb-2.5">
              Document Scope
            </h3>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => setSelectedDocumentId(null)}
                className={`w-full text-left p-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 ${
                  !selectedDocumentId
                    ? "bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/30"
                    : "text-[#AAB5D1] hover:bg-[#17234A] hover:text-[#F8FAFF]"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5 shrink-0" />
                <span>All Documents (Global RAG)</span>
              </button>
              {documents.map((doc) => (
                <button
                  type="button"
                  key={doc.id}
                  onClick={() => setSelectedDocumentId(doc.id)}
                  className={`w-full text-left p-2 rounded-lg text-xs font-medium transition-colors flex items-center gap-2 truncate ${
                    selectedDocumentId === doc.id
                      ? "bg-[#247BFF]/15 text-[#168BFF] border border-[#247BFF]/30"
                      : "text-[#AAB5D1] hover:bg-[#17234A] hover:text-[#F8FAFF]"
                  }`}
                >
                  <FileText className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{doc.title}</span>
                </button>
              ))}
            </div>
          </div>
        </aside>

        {sidebarOpen && (
          <div
            aria-hidden="true"
            className="fixed inset-0 z-30 bg-[#050A24]/75 backdrop-blur-xs lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[#050A24]/60">
          <div className="px-4 sm:px-6 py-3.5 border-b border-[rgba(148,163,184,0.16)] bg-[#0B1233]/70 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-semibold text-[#F8FAFF] truncate">
                  {activeConversationTitle}
                </h1>
              </div>
              <p className="text-xs text-[#AAB5D1] truncate mt-0.5">
                {activeDocumentTitle ? (
                  <>
                    Focused on{" "}
                    <span className="text-[#168BFF] font-medium">{activeDocumentTitle}</span>
                  </>
                ) : (
                  "Grounded answers across your uploaded academic library"
                )}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {!desktopSidebarOpen && (
                <button
                  type="button"
                  onClick={() => setDesktopSidebarOpen(true)}
                  aria-label="Open conversations sidebar"
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#101A3D] text-[#AAB5D1] border border-[rgba(148,163,184,0.16)] hover:text-[#F8FAFF] hover:bg-[#17234A] transition-colors"
                >
                  <PanelLeftOpen className="w-3.5 h-3.5 text-[#168BFF]" />
                  History
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedConversationId(null);
                  setMessages([]);
                  const nextUrl = selectedDocumentId
                    ? `/chat?documentId=${selectedDocumentId}`
                    : "/chat";
                  router.replace(nextUrl, { scroll: false });
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium bg-[#17234A] text-[#F8FAFF] border border-[rgba(148,163,184,0.16)] hover:border-[#247BFF]/45 transition-colors"
              >
                <Plus className="w-3.5 h-3.5 text-[#168BFF]" />
                <span className="hidden sm:inline">New Chat</span>
              </button>
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Open conversations sidebar"
                className="lg:hidden p-2 text-[#AAB5D1] hover:text-[#F8FAFF] hover:bg-[#17234A] rounded-lg border border-[rgba(148,163,184,0.16)]"
              >
                <MessageSquare className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center px-4">
                <div className="w-16 h-16 rounded-2xl bg-[#101A3D] border border-[rgba(148,163,184,0.2)] flex items-center justify-center mb-4 shadow-lg shadow-[#247BFF]/10">
                  <ScholarFlowMark className="w-10 h-10" />
                </div>
                <h3 className="text-lg font-semibold text-[#F8FAFF] mb-1.5">
                  Ask ScholarFlow anything
                </h3>
                <p className="text-sm text-[#AAB5D1] max-w-md leading-relaxed">
                  {activeDocumentTitle
                    ? `Ask questions about "${activeDocumentTitle}" and get citation-backed explanations.`
                    : "Select a specific document in the sidebar or search across your entire academic library."}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                  {[
                    "Summarize the main arguments",
                    "Explain key definitions",
                    "Compare concepts with page citations",
                  ].map((promptSuggestion) => (
                    <button
                      type="button"
                      key={promptSuggestion}
                      onClick={() => setInput(promptSuggestion)}
                      className="px-3 py-1.5 rounded-lg text-xs text-[#AAB5D1] bg-[#101A3D] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A] hover:text-[#F8FAFF] hover:border-[#247BFF]/40 transition-colors inline-flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3 text-[#168BFF]" />
                      {promptSuggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message) => {
                const isUser = message.role === "user";
                const text = getMessageText(message);
                const sources = getMessageSources(message);

                return (
                  <div
                    key={message.id}
                    className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                        isUser
                          ? "sf-gradient-brand text-[#F8FAFF]"
                          : "bg-[#101A3D] border border-[rgba(148,163,184,0.2)]"
                      }`}
                    >
                      {isUser ? (
                        <User className="w-4 h-4" />
                      ) : (
                        <ScholarFlowMark className="w-5 h-5" />
                      )}
                    </div>

                    <div className={`max-w-[82%] sm:max-w-[74%] min-w-0 ${isUser ? "text-right" : ""}`}>
                      <div
                        className={`inline-block max-w-full text-left px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          isUser
                            ? "sf-gradient-brand text-[#F8FAFF] rounded-tr-xs"
                            : "bg-[#101A3D] border border-[rgba(148,163,184,0.16)] text-[#F8FAFF] rounded-tl-xs"
                        }`}
                      >
                        {isUser ? (
                          <div className="whitespace-pre-wrap break-words">{text}</div>
                        ) : (
                          <MarkdownContent content={text} />
                        )}

                        {sources.length > 0 && (
                          <div className="mt-3 pt-3 border-t border-[rgba(148,163,184,0.16)]">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#AAB5D1] mb-2">
                              Referenced Sources
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {sources.map((source, i) => (
                                <div
                                  key={source.chunkId || source.id || i}
                                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#17234A] border border-[rgba(148,163,184,0.16)] text-xs text-[#AAB5D1]"
                                >
                                  <span className="text-[#168BFF] font-semibold">[{i + 1}]</span>
                                  <span className="truncate max-w-[180px] text-[#F8FAFF]">
                                    {source.documentTitle || source.title || "Document"}
                                  </span>
                                  {source.pageNumber && (
                                    <span className="text-[#744BFF] font-medium">
                                      p.{source.pageNumber}
                                    </span>
                                  )}
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {isLoading && (
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#101A3D] border border-[rgba(148,163,184,0.2)] flex items-center justify-center shrink-0">
                  <Loader2 className="w-4 h-4 text-[#168BFF] animate-spin" />
                </div>
                <div className="px-4 py-3 bg-[#101A3D] border border-[rgba(148,163,184,0.16)] rounded-2xl rounded-tl-xs">
                  <div className="flex items-center gap-2 text-xs text-[#AAB5D1]">
                    <span className="h-2 w-2 rounded-full bg-[#168BFF] animate-pulse" />
                    <span>Searching your knowledge base...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="p-4 border-t border-[rgba(148,163,184,0.16)] bg-[#0B1233]/70">
            <form onSubmit={handleChatSubmit} className="flex gap-2.5">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  selectedConversationId
                    ? "Ask a follow-up question..."
                    : "Ask a question to start a new conversation..."
                }
                disabled={isLoading}
                className="flex-1 px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#050A24] text-[#F8FAFF] placeholder:text-[#7785A8] text-sm focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60 focus:border-[#247BFF] disabled:opacity-50"
              />
              {isLoading ? (
                <button
                  type="button"
                  onClick={stop}
                  aria-label="Stop generating"
                  className="px-4 py-2.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 hover:bg-red-500/25 font-medium text-sm inline-flex items-center gap-1.5 transition-colors"
                >
                  <Square className="w-3.5 h-3.5 fill-current" />
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim()}
                  aria-label="Send message"
                  className="px-4 py-2.5 rounded-xl font-semibold text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center justify-center"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </div>
        </div>
      </div>

      {/* New Chat Modal */}
      {showNewChat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="new-chat-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#050A24]/80 backdrop-blur-xs p-4"
        >
          <div className="bg-[#101A3D] rounded-2xl border border-[rgba(148,163,184,0.2)] w-full max-w-md p-6 shadow-2xl">
            <h2 id="new-chat-title" className="text-lg font-bold text-[#F8FAFF] mb-4">
              New Conversation
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-[#AAB5D1] mb-1.5">
                  Conversation Title
                </label>
                <input
                  type="text"
                  value={newChatTitle}
                  onChange={(e) => setNewChatTitle(e.target.value)}
                  placeholder="e.g., Quantum Mechanics Midterm Prep"
                  className="w-full px-4 py-2.5 rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#0B1233] text-[#F8FAFF] placeholder:text-[#7785A8] focus:outline-none focus:ring-2 focus:ring-[#247BFF]/60"
                />
              </div>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowNewChat(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-[#AAB5D1] bg-[#0B1233] border border-[rgba(148,163,184,0.16)] hover:bg-[#17234A]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleNewChat}
                  disabled={!newChatTitle.trim()}
                  className="flex-1 px-4 py-2.5 rounded-xl text-sm font-semibold text-[#F8FAFF] sf-gradient-brand-hover disabled:opacity-50"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
