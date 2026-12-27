import "server-only";

import { auth } from "@clerk/nextjs/server";
import { io } from "next/cache";
import { cache } from "react";

import { onBoardUser } from "@/actions/auth";
import { db } from "@/src/prisma/db";

/**
 * The signed in user's own database row, creating it on their first visit.
 * Null for signed out visitors.
 */
export const getUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) return null;

  // Prisma makes a random id for every query, which Next.js only allows once a
  // page is past prerendering. Pages get their user first, so this covers them.
  await io();
  return (
    (await db.orm.public.User.first({ id: userId })) ?? (await onBoardUser())
  );
});

/** Like `getUser`, but sends signed out visitors to sign in and back again. */
export async function requireUser() {
  const user = await getUser();
  if (user) return user;
  const { redirectToSignIn } = await auth();
  return redirectToSignIn();
}
