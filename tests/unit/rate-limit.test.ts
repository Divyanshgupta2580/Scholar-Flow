import test from "node:test";
import assert from "node:assert/strict";
import { checkRateLimit, resetRateLimitStore } from "../../lib/rate-limit";

test("Rate limiter allows up to limit, blocks excess with retryAfter, and resets after window", () => {
  resetRateLimitStore();
  const base = 1_000_000;

  const r1 = checkRateLimit("login:1.2.3.4:a@b.com", { limit: 2, windowMs: 60_000, now: base });
  assert.equal(r1.allowed, true);
  assert.equal(r1.remaining, 1);

  const r2 = checkRateLimit("login:1.2.3.4:a@b.com", { limit: 2, windowMs: 60_000, now: base + 1000 });
  assert.equal(r2.allowed, true);
  assert.equal(r2.remaining, 0);

  const r3 = checkRateLimit("login:1.2.3.4:a@b.com", { limit: 2, windowMs: 60_000, now: base + 2000 });
  assert.equal(r3.allowed, false);
  assert.equal(r3.retryAfterSeconds, 58);

  const r4 = checkRateLimit("login:1.2.3.4:a@b.com", { limit: 2, windowMs: 60_000, now: base + 61_000 });
  assert.equal(r4.allowed, true);
  assert.equal(r4.remaining, 1);
});
