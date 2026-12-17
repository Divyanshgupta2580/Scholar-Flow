import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: {
    default: "ScholarFlow — Learn • Ask • Achieve",
    template: "%s | ScholarFlow",
  },
  applicationName: "ScholarFlow",
  description:
    "ScholarFlow is an AI-powered academic knowledge assistant for document analysis, grounded RAG chat, study summaries, and adaptive quizzes.",
  keywords: [
    "ScholarFlow",
    "AI academic assistant",
    "PDF study assistant",
    "RAG chat",
    "study summaries",
    "quiz generator",
  ],
  openGraph: {
    title: "ScholarFlow — Learn • Ask • Achieve",
    description:
      "AI-powered academic knowledge assistant for document analysis, grounded Q&A, study notes, and MCQ quizzes.",
    siteName: "ScholarFlow",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#050A24",
  colorScheme: "dark",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body
        className={`${inter.variable} font-sans antialiased bg-[#050A24] text-[#F8FAFF] min-h-screen`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
