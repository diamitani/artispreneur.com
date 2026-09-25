import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "../login/LoginForm";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    `Create your Artispreneur Workspace — desks, agents, Intake, and access to ${DIRECTORY_TOTAL_LABEL} industry listings.`,
};

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Create account"
        title="Set up your Workspace."
        sub="Free to start. After signup: Intake → First Session (EIN guide, EPK, or Release plan) → Library artifact on the right desk. Workspace = desks + Library/Canvas."
        className="mb-8"
      />
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <LoginForm defaultMode="signup" />
      </Suspense>
      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}
