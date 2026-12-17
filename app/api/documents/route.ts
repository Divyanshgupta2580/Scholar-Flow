import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getDocumentsByUserId, getDocumentById, deleteDocument } from "@/lib/db/queries";

export async function GET() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const documents = await getDocumentsByUserId(session.userId);

    return NextResponse.json({ documents });
  } catch (error) {
    console.error("Get documents error:", error);
    return NextResponse.json({ error: "Failed to fetch documents" }, { status: 500 });
  }
}