"use server";

import { currentUser } from "@clerk/nextjs/server";
import { io } from "next/cache";
import { db } from "@/src/prisma/db";

export async function onBoardUser() {
  const clerkUser = await currentUser();
  if (!clerkUser) return null; // signed-out visitor, nothing to save

  const email = clerkUser.primaryEmailAddress?.emailAddress;
  if (!email) throw new Error("Clerk user has no email address");

  const details = {
    email,
    username: clerkUser.username,
    name: clerkUser.fullName,
    imageUrl: clerkUser.imageUrl,
  };

  await io(); // see getUser in lib/auth.ts
  return db.orm.public.User.upsert({
    create: { id: clerkUser.id, ...details },
    update: details,
    conflictOn: { id: clerkUser.id },
  });
}
