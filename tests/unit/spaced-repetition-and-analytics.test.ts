import test from "node:test";
import assert from "node:assert/strict";
import {
  AGAIN_RETRY_MINUTES,
  DEFAULT_EASE_FACTOR,
  MAX_EASE_FACTOR,
  MAX_INTERVAL_DAYS,
  MIN_EASE_FACTOR,
  calculateNextReview,
  isCardDueNow,
  isCardDueToday,
} from "../../lib/spaced-repetition";
import { calculateStudyAnalytics } from "../../lib/analytics";
import { sanitizeAndDeduplicateFlashcards } from "../../lib/ai/flashcard-generation";

test("SM-2: again resets streak, schedules 10m retry, and clamps ease factor", () => {
  const now = new Date("2026-12-17T10:00:00.000Z");
  const res = calculateNextReview(
    { reviewCount: 4, easeFactor: 1.4, intervalDays: 20 },
    "again",
    now
  );

  assert.equal(res.reviewCount, 0);
  assert.equal(res.intervalDays, 0);
  assert.equal(res.isShortRetry, true);
  assert.equal(res.easeFactor, MIN_EASE_FACTOR);
  assert.equal(
    res.nextReviewAt.getTime(),
    now.getTime() + AGAIN_RETRY_MINUTES * 60 * 1000
  );
});

test("SM-2: good progression follows 1d -> 6d -> interval * ease and caps at 365d", () => {
  const now = new Date("2026-12-17T10:00:00.000Z");
  const r1 = calculateNextReview(
    { reviewCount: 0, easeFactor: DEFAULT_EASE_FACTOR, intervalDays: 0 },
    "good",
    now
  );
  assert.equal(r1.reviewCount, 1);
  assert.equal(r1.intervalDays, 1);

  const r2 = calculateNextReview(
    { reviewCount: r1.reviewCount, easeFactor: r1.easeFactor, intervalDays: r1.intervalDays },
    "good",
    now
  );
  assert.equal(r2.reviewCount, 2);
  assert.equal(r2.intervalDays, 6);

  const r3 = calculateNextReview(
    { reviewCount: r2.reviewCount, easeFactor: r2.easeFactor, intervalDays: r2.intervalDays },
    "good",
    now
  );
  assert.equal(r3.reviewCount, 3);
  assert.equal(r3.intervalDays, 15);

  const rMax = calculateNextReview(
    { reviewCount: 8, easeFactor: 2.8, intervalDays: 200 },
    "good",
    now
  );
  assert.equal(rMax.intervalDays, MAX_INTERVAL_DAYS);
});

test("SM-2: hard grows modestly and easy accelerates with max ease cap", () => {
  const now = new Date("2026-12-17T10:00:00.000Z");
  const hardFirst = calculateNextReview(
    { reviewCount: 0, easeFactor: 2.5, intervalDays: 0 },
    "hard",
    now
  );
  assert.equal(hardFirst.intervalDays, 1);
  assert.equal(hardFirst.easeFactor, 2.35);

  const easyFirst = calculateNextReview(
    { reviewCount: 0, easeFactor: 2.95, intervalDays: 0 },
    "easy",
    now
  );
  assert.equal(easyFirst.intervalDays, 4);
  assert.equal(easyFirst.easeFactor, MAX_EASE_FACTOR);
});

test("Due-date helpers distinguish due now vs due today vs upcoming", () => {
  const now = new Date(2026, 11, 17, 12, 0, 0);
  assert.equal(isCardDueNow(new Date(2026, 11, 17, 11, 59, 0), now), true);
  assert.equal(isCardDueNow(new Date(2026, 11, 17, 14, 0, 0), now), false);
  assert.equal(isCardDueToday(new Date(2026, 11, 17, 23, 0, 0), now), true);
  assert.equal(isCardDueToday(new Date(2026, 11, 20, 10, 0, 0), now), false);
});

test("Analytics: empty data returns zero counts and null quiz accuracy", () => {
  const report = calculateStudyAnalytics({
    range: "30d",
    now: new Date("2026-12-17T12:00:00.000Z"),
    flashcards: [],
    reviews: [],
    quizAttempts: [],
    activities: [],
    summaries: [],
  });

  assert.equal(report.overview.studySessions, 0);
  assert.equal(report.overview.topicsCompleted, 0);
  assert.equal(report.overview.quizAccuracy, null);
  assert.equal(report.overview.flashcardsDue, 0);
  assert.equal(report.weakTopics.length, 0);
  assert.equal(report.learningActivity.length, 30);
});

test("Analytics: deduplicates sessions, respects date range, and detects weak topics with evidence", () => {
  const now = new Date("2026-12-17T12:00:00.000Z");
  const recentDate = new Date("2026-12-16T10:00:00.000Z");
  const oldDate = new Date("2026-11-25T10:00:00.000Z"); // outside 7d, inside 30d

  const report7d = calculateStudyAnalytics({
    range: "7d",
    now,
    flashcards: [
      {
        id: "c1",
        documentId: "d1",
        subject: "Biology",
        topic: "Mitosis",
        intervalDays: 1,
        reviewCount: 2,
        nextReviewAt: now,
        createdAt: recentDate,
      },
    ],
    reviews: [
      { id: "r1", flashcardId: "c1", rating: "again", reviewedAt: recentDate },
      { id: "r2", flashcardId: "c1", rating: "again", reviewedAt: recentDate },
      { id: "r3", flashcardId: "c1", rating: "good", reviewedAt: oldDate },
    ],
    quizAttempts: [
      {
        id: "a1",
        quizId: "q1",
        quizTitle: "Cell Cycle Quiz",
        documentId: "d1",
        documentTitle: "Biology Ch 4",
        subject: "Biology",
        score: 2,
        totalQuestions: 5,
        completedAt: recentDate,
        createdAt: recentDate,
      },
      {
        id: "a2",
        quizId: "q2",
        quizTitle: "Old Quiz",
        documentId: "d2",
        documentTitle: "Chemistry Ch 1",
        subject: "Chemistry",
        score: 5,
        totalQuestions: 5,
        completedAt: oldDate,
        createdAt: oldDate,
      },
    ],
    activities: [
      {
        id: "act1",
        activityType: "flashcard_session",
        documentId: "d1",
        subject: "Biology",
        topic: "Mitosis",
        itemsCount: 2,
        sourceEventId: "sess-1",
        createdAt: recentDate,
      },
      {
        id: "act2",
        activityType: "flashcard_session",
        documentId: "d1",
        subject: "Biology",
        topic: "Mitosis",
        itemsCount: 2,
        sourceEventId: "sess-1", // duplicate sourceEventId must not double-count
        createdAt: recentDate,
      },
    ],
    summaries: [],
  });

  // 1 deduplicated flashcard_session + 1 recent quiz attempt = 2
  assert.equal(report7d.overview.studySessions, 2);
  assert.equal(report7d.overview.quizAccuracy, 40); // 2/5 in 7d (oldQuiz excluded)
  assert.equal(report7d.overview.flashcardsDue, 1);
  assert.equal(report7d.weakTopics.length, 1);
  assert.equal(report7d.weakTopics[0].topic, "Biology Ch 4");
});

test("Flashcard sanitizer strips fabricated page numbers and deduplicates questions", () => {
  const validPages = new Set([1, 3]);
  const cleaned = sanitizeAndDeduplicateFlashcards(
    [
      { question: "What is ATP?", answer: "Energy currency of the cell.", pageNumber: 3 },
      { question: "What  is   ATP?", answer: "Duplicate question", pageNumber: 1 },
      { question: "What is DNA?", answer: "Genetic material.", pageNumber: 99 },
      { question: "Hi", answer: "Too short" },
    ],
    validPages,
    "medium",
    10
  );

  assert.equal(cleaned.length, 2);
  assert.equal(cleaned[0].pageNumber, 3);
  assert.equal(cleaned[1].pageNumber, null); // fabricated page 99 stripped
});
