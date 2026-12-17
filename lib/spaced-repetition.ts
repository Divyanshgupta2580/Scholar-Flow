export type ReviewRating = "again" | "hard" | "good" | "easy";

export interface SpacedRepetitionState {
  reviewCount: number;
  easeFactor: number;
  intervalDays: number;
}

export interface SpacedRepetitionResult {
  reviewCount: number;
  easeFactor: number;
  intervalDays: number;
  nextReviewAt: Date;
  isShortRetry: boolean;
}

export const MIN_EASE_FACTOR = 1.3;
export const DEFAULT_EASE_FACTOR = 2.5;
export const MAX_EASE_FACTOR = 3.0;
export const MIN_INTERVAL_DAYS = 1;
export const MAX_INTERVAL_DAYS = 365;
export const AGAIN_RETRY_MINUTES = 10;

const MS_PER_MINUTE = 60 * 1000;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function roundEase(value: number): number {
  return Math.round(value * 100) / 100;
}

function clampEase(value: number): number {
  return roundEase(Math.min(MAX_EASE_FACTOR, Math.max(MIN_EASE_FACTOR, value)));
}

function clampInterval(days: number): number {
  return Math.min(MAX_INTERVAL_DAYS, Math.max(MIN_INTERVAL_DAYS, Math.round(days)));
}

/**
 * Deterministic SM-2-inspired spaced repetition calculation.
 * - again: resets streak, schedules a short 10-minute retry (intervalDays = 0), lowers ease factor.
 * - hard: modest interval growth, lowers ease factor slightly.
 * - good: standard SM-2 progression (1d -> 6d -> interval * ease).
 * - easy: accelerated progression (4d -> 10d -> interval * ease * 1.3), increases ease factor.
 */
export function calculateNextReview(
  state: SpacedRepetitionState,
  rating: ReviewRating,
  now: Date = new Date()
): SpacedRepetitionResult {
  const currentReviewCount = Math.max(0, Math.floor(state.reviewCount));
  const currentEase = clampEase(
    Number.isFinite(state.easeFactor) && state.easeFactor > 0
      ? state.easeFactor
      : DEFAULT_EASE_FACTOR
  );
  const currentInterval = Math.max(0, Math.floor(state.intervalDays));

  if (rating === "again") {
    return {
      reviewCount: 0,
      easeFactor: clampEase(currentEase - 0.2),
      intervalDays: 0,
      nextReviewAt: new Date(now.getTime() + AGAIN_RETRY_MINUTES * MS_PER_MINUTE),
      isShortRetry: true,
    };
  }

  let nextIntervalDays: number;
  let nextEase: number;

  if (rating === "hard") {
    nextEase = clampEase(currentEase - 0.15);
    if (currentReviewCount === 0 || currentInterval === 0) {
      nextIntervalDays = 1;
    } else {
      nextIntervalDays = clampInterval(
        Math.max(currentInterval + 1, Math.round(currentInterval * 1.2))
      );
    }
  } else if (rating === "good") {
    nextEase = currentEase;
    if (currentReviewCount === 0 || currentInterval === 0) {
      nextIntervalDays = 1;
    } else if (currentReviewCount === 1) {
      nextIntervalDays = 6;
    } else {
      nextIntervalDays = clampInterval(currentInterval * currentEase);
    }
  } else {
    // easy
    nextEase = clampEase(currentEase + 0.15);
    if (currentReviewCount === 0 || currentInterval === 0) {
      nextIntervalDays = 4;
    } else if (currentReviewCount === 1) {
      nextIntervalDays = 10;
    } else {
      nextIntervalDays = clampInterval(currentInterval * currentEase * 1.3);
    }
  }

  return {
    reviewCount: currentReviewCount + 1,
    easeFactor: nextEase,
    intervalDays: nextIntervalDays,
    nextReviewAt: new Date(now.getTime() + nextIntervalDays * MS_PER_DAY),
    isShortRetry: false,
  };
}

export function getEndOfDay(date: Date = new Date()): Date {
  const end = new Date(date);
  end.setHours(23, 59, 59, 999);
  return end;
}

export function isCardDueToday(nextReviewAt: Date | string, now: Date = new Date()): boolean {
  const dueDate = nextReviewAt instanceof Date ? nextReviewAt : new Date(nextReviewAt);
  return dueDate.getTime() <= getEndOfDay(now).getTime();
}

export function isCardDueNow(nextReviewAt: Date | string, now: Date = new Date()): boolean {
  const dueDate = nextReviewAt instanceof Date ? nextReviewAt : new Date(nextReviewAt);
  return dueDate.getTime() <= now.getTime();
}

export function formatIntervalLabel(intervalDays: number, isShortRetry?: boolean): string {
  if (isShortRetry || intervalDays === 0) {
    return `${AGAIN_RETRY_MINUTES} minutes`;
  }
  if (intervalDays === 1) return "1 day";
  if (intervalDays < 30) return `${intervalDays} days`;
  const months = Math.round(intervalDays / 30);
  return months === 1 ? "1 month" : `${months} months`;
}
