import { generateText } from "ai";
import { getLanguageModel } from "./providers";

export type SummaryType = "complete" | "chapter" | "concepts" | "definitions" | "revision";

export interface SummaryOptions {
  documentId: string;
  documentTitle: string;
  documentContent: string;
  type: SummaryType;
  chapterTitle?: string;
}

const SUMMARY_PROMPTS: Record<SummaryType, string> = {
  complete: `Create a comprehensive summary of the following document. Include:
- Main topics and themes
- Key arguments and findings
- Important conclusions
- Structure the summary with clear headings

Document: {content}`,

  chapter: `Create a detailed summary of the following chapter/section. Include:
- Main ideas and key points
- Important details and examples
- How this section relates to the overall document
- Structure with clear subheadings

Chapter: {chapterTitle}
Content: {content}`,

  concepts: `Extract and explain the key concepts from the following document. For each concept:
- Provide a clear definition
- Explain its significance
- Note any relationships to other concepts
- Format as a structured list

Document: {content}`,

  definitions: `Extract important terms and their definitions from the following document. Format as:
**Term**: Definition
- Context/usage notes if relevant
- Related terms

Document: {content}`,

  revision: `Create concise revision notes from the following document. Include:
- Bullet-point summaries of each major section
- Key formulas, dates, names, or facts to memorize
- Common exam-style questions with brief answers
- Mnemonic devices or memory aids where helpful

Document: {content}`,
};

export async function generateSummary(options: SummaryOptions): Promise<string> {
  const model = getLanguageModel();
  const promptTemplate = SUMMARY_PROMPTS[options.type];

  let prompt = promptTemplate.replace("{content}", options.documentContent);
  if (options.chapterTitle) {
    prompt = prompt.replace("{chapterTitle}", options.chapterTitle);
  }

  const result = await generateText({
    model,
    prompt,
    system: `You are ScholarFlow, an academic assistant helping students create effective study materials.
Your summaries should be:
- Accurate and grounded in the provided content
- Well-structured with clear formatting
- Appropriately detailed for the summary type
- Written in clear, academic language
- Free from hallucination - only use information from the document`,
    temperature: 0.3,
    maxOutputTokens: 4000,
  });

  return result.text;
}

export async function generateSummaryFromChunks(
  chunks: Array<{ content: string; pageNumber?: number }>,
  options: Omit<SummaryOptions, "documentContent">
): Promise<string> {
  const content = chunks
    .map((chunk) => {
      const pageRef = chunk.pageNumber ? `[Page ${chunk.pageNumber}]` : "";
      return `${pageRef} ${chunk.content}`;
    })
    .join("\n\n");

  return generateSummary({ ...options, documentContent: content });
}