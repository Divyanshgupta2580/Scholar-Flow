import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAnalyticsRawData } from "@/lib/db/queries";
import { calculateStudyAnalytics, type DateRangeKey } from "@/lib/analytics";

const ALLOWED_RANGES = new Set<DateRangeKey>(["7d", "30d", "90d"]);

export async function GET(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const rawRange = (searchParams.get("range") || "30d") as DateRangeKey;
    const range: DateRangeKey = ALLOWED_RANGES.has(rawRange) ? rawRange : "30d";

    const raw = await getAnalyticsRawData(session.userId);
    const report = calculateStudyAnalytics({
      range,
      flashcards: raw.cards,
      reviews: raw.reviews,
      quizAttempts: raw.attempts,
      activities: raw.activities,
      summaries: raw.summaries,
    });

    return NextResponse.json({ analytics: report });
  } catch (error) {
    console.error("Get analytics error:", error);
    return NextResponse.json({ error: "Failed to compute analytics" }, { status: 500 });
  }
}
