import { NextResponse } from "next/server";
import { getCurrentUser, logoutUser } from "@/lib/auth";
import { deleteUserAccount } from "@/lib/db/queries";

export async function DELETE() {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const deleted = await deleteUserAccount(session.userId);
    if (!deleted) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 });
    }

    await logoutUser();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete account error:", error);
    return NextResponse.json({ error: "Failed to delete account" }, { status: 500 });
  }
}
