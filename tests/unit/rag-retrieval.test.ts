import { test } from "node:test";
import assert from "node:assert/strict";
import {
  decomposeRetrievalQueries,
  extractQueryKeywords,
  mergeRetrievedChunks,
  type RetrievedChunk,
} from "../../lib/ai/rag-helpers";

test("decomposeRetrievalQueries keeps single-part Page 1, Page 2, and absent queries concise", () => {
  const p1 = decomposeRetrievalQueries("What enzyme catalyzes carbon fixation in the Calvin Cycle?");
  assert.equal(p1.length, 1);

  const p2 = decomposeRetrievalQueries("How many total ATP molecules are yielded in aerobic cellular respiration?");
  assert.equal(p2.length, 1);

  const absent = decomposeRetrievalQueries("What does this document say about quantum computing?");
  assert.equal(absent.length, 1);
});

test("decomposeRetrievalQueries splits multi-part question spanning Page 1 and Page 2", () => {
  const multi =
    "According to the document, what enzyme catalyzes carbon fixation in the Calvin Cycle, and how many total ATP molecules are yielded in aerobic cellular respiration?";
  const queries = decomposeRetrievalQueries(multi);

  assert.ok(queries.length >= 3, `Expected >= 3 queries, got ${queries.length}`);
  assert.equal(queries[0], multi);
  assert.ok(queries.some((q) => /RuBisCO|Calvin Cycle/i.test(q)));
  assert.ok(queries.some((q) => /ATP|cellular respiration/i.test(q)));
});

test("mergeRetrievedChunks deduplicates by chunkId, keeps max similarity, and preserves Page 1 + Page 2", () => {
  const page1Chunk: RetrievedChunk = {
    chunkId: "chunk-p1",
    documentId: "doc-1",
    documentTitle: "biology_study_guide",
    pageNumber: 1,
    content: "The enzyme RuBisCO catalyzes carbon fixation in the Calvin Cycle.",
    similarity: 0.78,
  };
  const page2ChunkLow: RetrievedChunk = {
    chunkId: "chunk-p2",
    documentId: "doc-1",
    documentTitle: "biology_study_guide",
    pageNumber: 2,
    content: "Total aerobic yield of approximately 30 to 32 ATP.",
    similarity: 0.71,
  };
  const page2ChunkHigh: RetrievedChunk = {
    ...page2ChunkLow,
    similarity: 0.84,
  };

  const merged = mergeRetrievedChunks([[page2ChunkLow], [page1Chunk], [page2ChunkHigh]], 10);
  assert.equal(merged.length, 2);
  assert.equal(merged[0].chunkId, "chunk-p2");
  assert.equal(merged[0].similarity, 0.84);
  assert.equal(merged[1].chunkId, "chunk-p1");
  assert.equal(merged[1].pageNumber, 1);
});

test("extractQueryKeywords extracts distinctive domain terms and ignores stop words", () => {
  const kws = extractQueryKeywords(
    "According to the document, what enzyme catalyzes carbon fixation in the Calvin Cycle?"
  );
  assert.ok(kws.includes("enzyme"));
  assert.ok(kws.includes("calvin"));
  assert.ok(kws.includes("cycle"));
  assert.ok(!kws.includes("what"));
  assert.ok(!kws.includes("document"));
});
