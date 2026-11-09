import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { LoginForm } from "../login/LoginForm";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    `Create your Artispreneur Workspace — teams, agents, Intake, and access to ${DIRECTORY_TOTAL_LABEL} industry listings.`,
};

export default function SignupPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Create account"
        title="Set up your Workspace."
        sub="Your free roadmap is ready to save. Create an account to keep it, return to the same plan, and turn your first priority into a deliverable."
        className="mb-8"
      />
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <LoginForm defaultMode="signup" />
      </Suspense>
      <p className="mt-6 text-center text-sm text-ink-soft">
        Already have an account?{" "}
        <Suspense
          fallback={
            <Link href="/login" className="font-semibold text-brand hover:underline">
              Sign in
            </Link>
          }
        >
          <AuthSwitchLink to="/login" className="font-semibold text-brand hover:underline">
            Sign in
          </AuthSwitchLink>
        </Suspense>
      </p>
    </div>
  );
}
