import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "../login/LoginForm";
import { SectionHeading } from "@/components/marketing/SectionHeading";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create your Artispreneur Workspace — desks, agents, Intake, and access to 41,810 industry listings.",
};

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Create account"
        title="Set up your Workspace."
        sub="Free to start. After signup, take Intake so your desk agents match your genre, career stage, and goals — then open Main, Business, Press, Release, Booking, or Content."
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
