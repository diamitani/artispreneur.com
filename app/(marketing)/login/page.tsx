import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { LoginForm } from "./LoginForm";
import { SectionHeading } from "@/components/marketing/SectionHeading";

export const metadata: Metadata = {
  title: "Sign in",
  description:
    "Sign in to your Artispreneur Workspace — teams, agents, Intake, and the industry directory.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Workspace"
        title="Sign in to your Workspace."
        sub="Pick up your saved roadmap, work from your next priority, and keep your deliverables in one place. Directory contacts and CSV are free with a signed-in account."
        className="mb-8"
      />
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <LoginForm defaultMode="signin" />
      </Suspense>
      <p className="mt-6 text-center text-sm text-ink-soft">
        New here?{" "}
        <Suspense
          fallback={
            <Link href="/signup" className="font-semibold text-brand hover:underline">
              Create an account
            </Link>
          }
        >
          <AuthSwitchLink to="/signup" className="font-semibold text-brand hover:underline">
            Create an account
          </AuthSwitchLink>
        </Suspense>
      </p>
    </div>
  );
}
