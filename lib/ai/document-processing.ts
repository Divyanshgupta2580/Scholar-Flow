import { extractText, getDocumentProxy } from "unpdf";
import { EMBEDDING_PROVIDER_OPTIONS, getEmbeddingModel } from "./providers";
import { embedMany } from "ai";
import {
  CHUNK_OVERLAP,
  CHUNK_SIZE,
  EMBEDDING_DIMENSIONS,
  MAX_FILE_SIZE,
  ALLOWED_MIME_TYPES,
} from "@/lib/constants";
import type { DocumentChunk } from "@/lib/db/schema";

export class InvalidPdfError extends Error {
  constructor(
    message = "Invalid or corrupted PDF file. Please upload a valid, uncorrupted PDF."
  ) {
    super(message);
    this.name = "InvalidPdfError";
  }
}

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ProcessedDocument {
  pages: ExtractedPage[];
  totalPages: number;
  fileName: string;
  fileSize: number;
}

export async function validateFile(file: File): Promise<{ valid: boolean; error?: string }> {
  if (!ALLOWED_MIME_TYPES.includes(file.type)) {
    return { valid: false, error: "Only PDF files are allowed" };
  }

  if (file.size === 0) {
    return { valid: false, error: "Uploaded file is empty" };
  }

  if (file.size > MAX_FILE_SIZE) {
    return { valid: false, error: "File size must be less than 10MB" };
  }

  const headerBytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  const header = String.fromCharCode(...headerBytes);
  if (header !== "%PDF-") {
    return { valid: false, error: "Invalid PDF file signature" };
  }

  return { valid: true };
}

export async function extractTextFromPDF(file: File): Promise<ProcessedDocument> {
  try {
    const arrayBuffer = await file.arrayBuffer();
    const pdf = await getDocumentProxy(new Uint8Array(arrayBuffer));

    const pages: ExtractedPage[] = [];
    const totalPages = pdf.numPages;

    for (let i = 1; i <= totalPages; i++) {
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const text = textContent.items
        .map((item: unknown) => (item as { str?: string }).str ?? "")
        .join(" ");

      pages.push({
        pageNumber: i,
        text: text.trim(),
      });
    }

    const safeFileName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");

    return {
      pages,
      totalPages,
      fileName: safeFileName,
      fileSize: file.size,
    };
  } catch (error) {
    if (error instanceof InvalidPdfError) {
      throw error;
    }
    throw new InvalidPdfError(
      "Malformed or unreadable PDF file. Please upload a valid, uncorrupted PDF."
    );
  }
}

export function chunkText(
  text: string,
  pageNumber: number,
  chunkSize: number = CHUNK_SIZE,
  overlap: number = CHUNK_OVERLAP
): Array<{
  content: string;
  pageNumber: number;
  startChar: number;
  endChar: number;
}> {
  const chunks: Array<{
    content: string;
    pageNumber: number;
    startChar: number;
    endChar: number;
  }> = [];

  const safeOverlap = Math.min(overlap, Math.max(0, chunkSize - 1));
  let start = 0;
  const textLength = text.length;

  while (start < textLength) {
    const end = Math.min(start + chunkSize, textLength);
    const content = text.slice(start, end).trim();

    if (content.length > 50) {
      chunks.push({
        content,
        pageNumber,
        startChar: start,
        endChar: end,
      });
    }

    if (end >= textLength) break;
    start = end - safeOverlap;
  }

  return chunks;
}

export async function generateEmbeddings(
  texts: string[]
): Promise<number[][]> {
  const embeddingModel = getEmbeddingModel();
  const { embeddings } = await embedMany({
    model: embeddingModel,
    values: texts,
    providerOptions: EMBEDDING_PROVIDER_OPTIONS,
  });
  return embeddings;
}

export async function processDocumentForRAG(
  file: File
): Promise<{
  document: {
    title: string;
    fileName: string;
    fileSize: number;
    pageCount: number;
  };
  chunks: Array<Omit<DocumentChunk, "id" | "createdAt" | "embedding"> & { embedding: number[] }>;
}> {
  const extracted = await extractTextFromPDF(file);

  const allChunks: Array<{
    content: string;
    pageNumber: number;
    startChar: number;
    endChar: number;
  }> = [];

  for (const page of extracted.pages) {
    if (page.text.length > 0) {
      const pageChunks = chunkText(page.text, page.pageNumber);
      allChunks.push(...pageChunks);
    }
  }

  if (allChunks.length === 0) {
    return {
      document: {
        title: file.name.replace(/\.pdf$/i, ""),
        fileName: extracted.fileName,
        fileSize: file.size,
        pageCount: extracted.totalPages,
      },
      chunks: [],
    };
  }

  const chunkTexts = allChunks.map((c) => c.content);
  const embeddings = await generateEmbeddings(chunkTexts);

  const chunksWithEmbeddings = allChunks.map((chunk, index) => ({
    content: chunk.content,
    documentId: "", // Will be set after document creation
    embedding: embeddings[index],
    metadata: {
      pageNumber: chunk.pageNumber,
      startChar: chunk.startChar,
      endChar: chunk.endChar,
    },
    pageNumber: chunk.pageNumber,
  }));

  return {
    document: {
      title: file.name.replace(/\.pdf$/i, ""),
      fileName: extracted.fileName,
      fileSize: file.size,
      pageCount: extracted.totalPages,
    },
    chunks: chunksWithEmbeddings,
  };
}