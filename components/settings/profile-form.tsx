"use client";

import { useActionState, useEffect } from "react";
import { toast } from "sonner";

import { updateProfile, type ProfileFormState } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

function Field({
  id,
  label,
  defaultValue,
  autoComplete,
  required,
  error,
}: {
  id: string;
  label: string;
  defaultValue: string;
  autoComplete: string;
  required?: boolean;
  error?: string;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={id}
        defaultValue={defaultValue}
        autoComplete={autoComplete}
        maxLength={50}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className="h-10 rounded-lg border-border bg-background"
      />
      {error && (
        <p id={`${id}-error`} className="text-sm text-loss">
          {error}
        </p>
      )}
    </div>
  );
}

export function ProfileForm({
  firstName,
  lastName,
}: {
  firstName: string;
  lastName: string;
}) {
  const [state, save, saving] = useActionState<ProfileFormState, FormData>(
    updateProfile,
    { status: "idle" },
  );

  useEffect(() => {
    if (state.status === "saved") toast.success("Profile saved");
  }, [state]);

  return (
    <form action={save} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field
          key={`first-${firstName}`}
          id="firstName"
          label="First name"
          defaultValue={firstName}
          autoComplete="given-name"
          required
          error={state.errors?.firstName?.[0]}
        />
        <Field
          key={`last-${lastName}`}
          id="lastName"
          label="Last name"
          defaultValue={lastName}
          autoComplete="family-name"
          error={state.errors?.lastName?.[0]}
        />
      </div>
      {state.message && (
        <p role="alert" className="text-sm text-loss">
          {state.message}
        </p>
      )}
      <Button type="submit" size="lg" className="rounded-lg" disabled={saving}>
        {saving ? "Saving…" : "Save changes"}
      </Button>
    </form>
  );
}
