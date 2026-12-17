"use client";

import React, { Fragment } from "react";

interface MarkdownContentProps {
  content: string;
  className?: string;
}

const LATEX_SYMBOLS: Array<[RegExp, string]> = [
  [/\\text\{([^}]*)\}/g, "$1"],
  [/\\mathrm\{([^}]*)\}/g, "$1"],
  [/\\mathbf\{([^}]*)\}/g, "$1"],
  [/\\rightarrow|\\to\b/g, "→"],
  [/\\leftarrow\b/g, "←"],
  [/\\leftrightarrow\b/g, "↔"],
  [/\\Rightarrow\b/g, "⇒"],
  [/\\approx\b/g, "≈"],
  [/\\neq\b/g, "≠"],
  [/\\leq\b/g, "≤"],
  [/\\geq\b/g, "≥"],
  [/\\times\b/g, "×"],
  [/\\cdot\b/g, "·"],
  [/\\div\b/g, "÷"],
  [/\\pm\b/g, "±"],
  [/\\infty\b/g, "∞"],
  [/\\alpha\b/g, "α"],
  [/\\beta\b/g, "β"],
  [/\\gamma\b/g, "γ"],
  [/\\delta\b/g, "δ"],
  [/\\Delta\b/g, "Δ"],
  [/\\theta\b/g, "θ"],
  [/\\lambda\b/g, "λ"],
  [/\\mu\b/g, "μ"],
  [/\\pi\b/g, "π"],
  [/\\sigma\b/g, "σ"],
  [/\\Sigma\b/g, "Σ"],
  [/\\omega\b/g, "ω"],
];

function renderLatexExpr(expr: string, keyPrefix: string): React.ReactNode {
  let cleaned = expr.trim();
  for (const [pattern, replacement] of LATEX_SYMBOLS) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  cleaned = cleaned.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)");
  cleaned = cleaned.replace(/\\sqrt\{([^}]*)\}/g, "√($1)");
  cleaned = cleaned.replace(/[{}]/g, "");

  const nodes: React.ReactNode[] = [];
  const subSupRegex = /(_|\^)([A-Za-z0-9+\-]+)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = subSupRegex.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(cleaned.slice(lastIndex, match.index));
    }
    const op = match[1];
    const val = match[2];
    nodes.push(
      op === "_" ? (
        <sub key={`${keyPrefix}-sub-${idx++}`} className="text-[0.75em]">
          {val}
        </sub>
      ) : (
        <sup key={`${keyPrefix}-sup-${idx++}`} className="text-[0.75em]">
          {val}
        </sup>
      )
    );
    lastIndex = subSupRegex.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    nodes.push(cleaned.slice(lastIndex));
  }

  return nodes.length > 0 ? nodes : cleaned;
}

function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(`[^`\n]+`|\$\$[^$]+\$\$|\$[^$\n]+\$|\*\*[^*\n]+\*\*|__[^_\n]+__|\*[^*\n]+\*|_[^_\n]+_|\[Source\s+\d+:[^\]]+\])/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let idx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${idx++}`;

    if (token.startsWith("`") && token.endsWith("`")) {
      parts.push(
        <code
          key={key}
          className="px-1.5 py-0.5 rounded bg-[#050A24]/90 border border-[rgba(148,163,184,0.2)] font-mono text-[0.85em] text-[#7DD3FC]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("$$") && token.endsWith("$$")) {
      parts.push(
        <span
          key={key}
          className="inline-block px-2 py-0.5 rounded bg-[#050A24]/80 font-mono text-[0.9em] text-[#E2E8F0]"
        >
          {renderLatexExpr(token.slice(2, -2), key)}
        </span>
      );
    } else if (token.startsWith("$") && token.endsWith("$")) {
      parts.push(
        <span key={key} className="font-mono text-[0.92em] text-[#E2E8F0]">
          {renderLatexExpr(token.slice(1, -1), key)}
        </span>
      );
    } else if (
      (token.startsWith("**") && token.endsWith("**")) ||
      (token.startsWith("__") && token.endsWith("__"))
    ) {
      parts.push(
        <strong key={key} className="font-semibold text-[#F8FAFF]">
          {renderInline(token.slice(2, -2), key)}
        </strong>
      );
    } else if (
      (token.startsWith("*") && token.endsWith("*")) ||
      (token.startsWith("_") && token.endsWith("_"))
    ) {
      parts.push(
        <em key={key} className="italic text-[#CBD5E1]">
          {renderInline(token.slice(1, -1), key)}
        </em>
      );
    } else if (token.startsWith("[Source ")) {
      parts.push(
        <span
          key={key}
          className="inline-flex items-center px-1.5 py-0.5 mx-0.5 rounded bg-[#247BFF]/15 border border-[#247BFF]/30 text-[11px] font-medium text-[#7DD3FC]"
        >
          {token}
        </span>
      );
    } else {
      parts.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function MarkdownContent({ content, className = "" }: MarkdownContentProps) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let i = 0;
  let blockIdx = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <div
          key={`code-${blockIdx++}`}
          className="my-2.5 rounded-xl border border-[rgba(148,163,184,0.2)] bg-[#050A24]/90 overflow-hidden"
        >
          {lang && (
            <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#7785A8] border-b border-[rgba(148,163,184,0.12)]">
              {lang}
            </div>
          )}
          <pre className="p-3 overflow-x-auto text-xs font-mono text-[#E2E8F0] leading-relaxed">
            <code>{codeLines.join("\n")}</code>
          </pre>
        </div>
      );
      continue;
    }

    // Display LaTeX block $$ ... $$
    if (trimmed.startsWith("$$")) {
      const mathLines: string[] = [];
      if (trimmed.length > 4 && trimmed.endsWith("$$")) {
        mathLines.push(trimmed.slice(2, -2));
        i++;
      } else {
        const firstPart = trimmed.slice(2).trim();
        if (firstPart) mathLines.push(firstPart);
        i++;
        while (i < lines.length && !lines[i].trim().endsWith("$$")) {
          mathLines.push(lines[i]);
          i++;
        }
        if (i < lines.length) {
          const endPart = lines[i].trim().slice(0, -2).trim();
          if (endPart) mathLines.push(endPart);
          i++;
        }
      }
      const key = `math-${blockIdx++}`;
      blocks.push(
        <div
          key={key}
          className="my-2.5 px-4 py-2.5 rounded-xl bg-[#050A24]/80 border border-[rgba(148,163,184,0.18)] overflow-x-auto text-center font-mono text-sm text-[#F8FAFF]"
        >
          {renderLatexExpr(mathLines.join(" "), key)}
        </div>
      );
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(
        <hr
          key={`hr-${blockIdx++}`}
          className="my-3 border-[rgba(148,163,184,0.18)]"
        />
      );
      i++;
      continue;
    }

    // Headings
    const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const key = `h-${blockIdx++}`;
      const classes = [
        "text-lg sm:text-xl font-bold text-[#F8FAFF] mt-4 mb-2",
        "text-base sm:text-lg font-semibold text-[#F8FAFF] mt-3.5 mb-1.5",
        "text-sm sm:text-base font-semibold text-[#E2E8F0] mt-3 mb-1",
        "text-sm font-semibold text-[#CBD5E1] mt-2.5 mb-1",
      ][level - 1];
      const Tag = (`h${level}` as "h1" | "h2" | "h3" | "h4");
      blocks.push(
        <Tag key={key} className={classes}>
          {renderInline(text, key)}
        </Tag>
      );
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      const key = `bq-${blockIdx++}`;
      blocks.push(
        <blockquote
          key={key}
          className="my-2.5 pl-3.5 border-l-2 border-[#247BFF] text-[#CBD5E1] italic"
        >
          {renderInline(quoteLines.join(" "), key)}
        </blockquote>
      );
      continue;
    }

    // Unordered list
    if (/^[-*+]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^[-*+]\s+/, ""));
        i++;
      }
      const listKey = `ul-${blockIdx++}`;
      blocks.push(
        <ul key={listKey} className="my-2 space-y-1.5 pl-5 list-disc marker:text-[#168BFF]">
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`} className="leading-relaxed">
              {renderInline(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      const listKey = `ol-${blockIdx++}`;
      blocks.push(
        <ol key={listKey} className="my-2 space-y-1.5 pl-5 list-decimal marker:text-[#168BFF]">
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`} className="leading-relaxed">
              {renderInline(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Paragraph
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !lines[i].trim().startsWith("```") &&
      !lines[i].trim().startsWith("$$") &&
      !/^#{1,4}\s+/.test(lines[i].trim()) &&
      !/^[-*+]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^(-{3,}|\*{3,}|_{3,})$/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith(">")
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    const pKey = `p-${blockIdx++}`;
    blocks.push(
      <p key={pKey} className="my-2 first:mt-0 last:mb-0 leading-relaxed break-words">
        {paraLines.map((pl, idx) => (
          <Fragment key={`${pKey}-l-${idx}`}>
            {idx > 0 && " "}
            {renderInline(pl, `${pKey}-l-${idx}`)}
          </Fragment>
        ))}
      </p>
    );
  }

  return <div className={`min-w-0 break-words ${className}`}>{blocks}</div>;
}
