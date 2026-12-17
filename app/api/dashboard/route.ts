import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardStats } from "@/lib/db/queries";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const stats = await getDashboardStats(session.userId);

    return NextResponse.json({ stats });
  } catch (error) {
    console.error("Get dashboard error:", error);
    return NextResponse.json({ error: "Failed to fetch dashboard" }, { status: 500 });
  }
}