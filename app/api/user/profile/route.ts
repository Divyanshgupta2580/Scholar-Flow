import { NextResponse } from "next/server";
import { getCurrentUser, createSession, setSessionCookie } from "@/lib/auth";
import { updateUserProfile } from "@/lib/db/queries";
import { z } from "zod";

const updateProfileSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
});

export async function PATCH(request: Request) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const validation = updateProfileSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0].message },
        { status: 400 }
      );
    }

    const updatedUser = await updateUserProfile(session.userId, {
      name: validation.data.name,
    });

    if (!updatedUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const token = await createSession(
      updatedUser.id,
      updatedUser.email,
      updatedUser.name ?? undefined
    );
    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: updatedUser.id,
        email: updatedUser.email,
        name: updatedUser.name,
      },
    });
  } catch (error) {
    console.error("Update profile error:", error);
    return NextResponse.json({ error: "Failed to update profile" }, { status: 500 });
  }
}
