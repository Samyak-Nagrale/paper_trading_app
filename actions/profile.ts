"use server";

import { auth, clerkClient } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/src/prisma/db";

const name = (label: string) =>
  z
    .string()
    .trim()
    .max(50, `${label} can be up to 50 characters.`)
    .regex(
      /^[\p{L}\p{M}'’. -]*$/u,
      `${label} can only have letters, spaces, hyphens, dots and apostrophes.`,
    );

const profileInput = z.object({
  firstName: name("First name").min(1, "Enter your first name."),
  lastName: name("Last name"),
});

export type ProfileFormState = {
  status: "idle" | "saved" | "error";
  message?: string;
  errors?: { firstName?: string[]; lastName?: string[] };
};

/** Updates the signed in user's name in Clerk, then in our own database. */
export async function updateProfile(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const { userId } = await auth();
  if (!userId) {
    return { status: "error", message: "Sign in to update your profile." };
  }

  const parsed = profileInput.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
  });
  if (!parsed.success) {
    return {
      status: "error",
      errors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  try {
    const clerk = await clerkClient();
    const updated = await clerk.users.updateUser(userId, parsed.data);
    await db.orm.public.User.where({ id: userId }).update({
      name: updated.fullName,
    });
  } catch (error) {
    console.error("Profile update failed", error);
    return {
      status: "error",
      message: "We couldn’t save your changes. Try again.",
    };
  }

  revalidatePath("/settings");
  revalidatePath("/home");
  return { status: "saved" };
}
