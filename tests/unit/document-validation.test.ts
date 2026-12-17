import { test } from "node:test";
import assert from "node:assert/strict";
import {
  InvalidPdfError,
  extractTextFromPDF,
  validateFile,
} from "../../lib/ai/document-processing";

function buildSyntheticTwoPagePdf(): Buffer {
  const objects: Buffer[] = [
    Buffer.from("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"),
    Buffer.from("2 0 obj\n<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>\nendobj\n"),
    Buffer.from(
      "3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 5 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n"
    ),
    Buffer.from(
      "4 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 6 0 R /Resources << /Font << /F1 7 0 R >> >> >>\nendobj\n"
    ),
  ];

  const page1 = Buffer.from(
    "BT\n/F1 12 Tf\n50 740 Td\n(Page 1: The enzyme RuBisCO catalyzes carbon fixation in the Calvin Cycle.) Tj\nET\n"
  );
  const page2 = Buffer.from(
    "BT\n/F1 12 Tf\n50 740 Td\n(Page 2: Aerobic cellular respiration yields approximately 30 to 32 ATP.) Tj\nET\n"
  );

  objects.push(
    Buffer.concat([
      Buffer.from(`5 0 obj\n<< /Length ${page1.length} >>\nstream\n`),
      page1,
      Buffer.from("\nendstream\nendobj\n"),
    ])
  );
  objects.push(
    Buffer.concat([
      Buffer.from(`6 0 obj\n<< /Length ${page2.length} >>\nstream\n`),
      page2,
      Buffer.from("\nendstream\nendobj\n"),
    ])
  );
  objects.push(
    Buffer.from("7 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n")
  );

  const chunks: Buffer[] = [Buffer.from("%PDF-1.4\n")];
  let offset = chunks[0].length;
  const offsets: number[] = [];

  for (const obj of objects) {
    offsets.push(offset);
    chunks.push(obj);
    offset += obj.length;
  }

  const xrefLines = [`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`];
  for (const off of offsets) {
    xrefLines.push(`${String(off).padStart(10, "0")} 00000 n \n`);
  }
  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${offset}\n%%EOF\n`;
  chunks.push(Buffer.from(xrefLines.join("") + trailer));

  return Buffer.concat(chunks);
}

test("validateFile accepts valid synthetic PDF", async () => {
  const pdfBytes = buildSyntheticTwoPagePdf();
  const file = new File([new Uint8Array(pdfBytes)], "study.pdf", {
    type: "application/pdf",
  });
  const res = await validateFile(file);
  assert.equal(res.valid, true);
});

test("validateFile rejects unsupported file type with clear error", async () => {
  const file = new File(["plain text"], "notes.txt", { type: "text/plain" });
  const res = await validateFile(file);
  assert.equal(res.valid, false);
  assert.equal(res.error, "Only PDF files are allowed");
});

test("validateFile rejects plain text file renamed with .pdf extension", async () => {
  const file = new File(["This is plain text, not a PDF."], "fake.pdf", {
    type: "application/pdf",
  });
  const res = await validateFile(file);
  assert.equal(res.valid, false);
  assert.equal(res.error, "Invalid PDF file signature");
});

test("extractTextFromPDF extracts both pages from valid synthetic 2-page PDF", async () => {
  const pdfBytes = buildSyntheticTwoPagePdf();
  const file = new File([new Uint8Array(pdfBytes)], "study.pdf", {
    type: "application/pdf",
  });
  const extracted = await extractTextFromPDF(file);
  assert.equal(extracted.totalPages, 2);
  assert.match(extracted.pages[0].text, /RuBisCO/);
  assert.match(extracted.pages[1].text, /30 to 32 ATP/);
});

test("extractTextFromPDF throws InvalidPdfError on malformed PDF", async () => {
  const file = new File(
    ["%PDF-1.4\nThis is corrupted garbage without valid xref or objects.\n"],
    "malformed.pdf",
    { type: "application/pdf" }
  );
  await assert.rejects(() => extractTextFromPDF(file), InvalidPdfError);
});
