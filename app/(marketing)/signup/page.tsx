import { Suspense } from "react";
import type { Metadata } from "next";
import { DarkSignupOnboarding } from "@/components/auth/DarkSignupOnboarding";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Create your free workspace",
  description: `Set up your Artispreneur Workspace: 48+ music business playbooks, contracts, EPKs, and ${DIRECTORY_TOTAL_LABEL} industry contacts.`,
  path: "/signup",
});

/**
 * Dark three-step onboarding: account → artist profile → goals.
 * See components/auth/DarkSignupOnboarding.tsx.
 */
export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[calc(100vh-64px)] items-center justify-center bg-[#050505] text-sm text-white/40">
          Loading…
        </div>
      }
    >
      <DarkSignupOnboarding />
    </Suspense>
  );
}
