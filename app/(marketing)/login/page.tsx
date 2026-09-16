import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { SectionHeading } from "@/components/marketing/SectionHeading";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to Artispreneur — unlock contact details, saved lists, and your workspace.",
};

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      <SectionHeading
        eyebrow="Workspace"
        title="Sign in."
        sub="Email and password. Free forever — signing in reveals contact details across the directory."
        className="mb-8"
      />
      <Suspense fallback={<p className="text-ink-soft">Loading…</p>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
