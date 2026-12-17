import "server-only";

import { cookies } from "next/headers";
import { getUserByEmail, createUser, verifyPassword } from "@/lib/db/queries";
import { createSession, verifySession, type SessionPayload } from "@/lib/session";

export { createSession, verifySession, type SessionPayload };

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get("session")?.value;

  if (!token) {
    return null;
  }

  return verifySession(token);
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set("session", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7, // 7 days
    path: "/",
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete("session");
}

export async function registerUser(email: string, password: string, name: string) {
  const existingUser = await getUserByEmail(email);
  if (existingUser) {
    return { success: false, error: "Email already registered" };
  }

  const user = await createUser(email, password, name);
  const token = await createSession(user.id, user.email, user.name ?? undefined);
  await setSessionCookie(token);

  return { success: true, user };
}

export async function loginUser(email: string, password: string) {
  const user = await verifyPassword(email, password);
  if (!user) {
    return { success: false, error: "Invalid email or password" };
  }

  const token = await createSession(user.id, user.email, user.name ?? undefined);
  await setSessionCookie(token);

  return { success: true, user };
}

export async function logoutUser() {
  await clearSessionCookie();
  return { success: true };
}

export async function requireAuth(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    throw new Error("Unauthorized");
  }
  return session;
}

export async function getCurrentUser(): Promise<SessionPayload | null> {
  return getSession();
}