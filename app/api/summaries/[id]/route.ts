import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSummaryById, deleteSummary } from "@/lib/db/queries";

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const summary = await getSummaryById(id);

    if (!summary) {
      return NextResponse.json({ error: "Summary not found" }, { status: 404 });
    }

    if (summary.userId !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const success = await deleteSummary(id, session.userId);
    if (!success) {
      return NextResponse.json({ error: "Failed to delete summary" }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete summary error:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}