import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle } from "@phosphor-icons/react/dist/ssr";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { LoginForm } from "../login/LoginForm";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Create your free workspace",
  description: `Set up your Artispreneur Workspace: 48+ music business playbooks, contracts, EPKs, and ${DIRECTORY_TOTAL_LABEL} industry contacts.`,
  path: "/signup",
});

export default function SignupPage() {
  return (
    <div className="bg-white py-14 sm:py-20">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:items-center">
        <div>
          <span className="inline-flex items-center rounded-full border border-[#f1dc8a] bg-gold-soft px-3 py-1 text-xs font-bold text-gold-ink">
            Free Artist ID · No Card Needed
          </span>
          <h1 className="mt-4 font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
            Save your roadmap and run your first playbook free.
          </h1>
          <p className="mt-3 text-base leading-relaxed text-ink-soft">
            Everything you build saves privately to your Artist Vault so you never type your bio, splits, or release details twice.
          </p>
          <ul className="mt-6 space-y-3 text-sm text-ink">
            {[
              "48+ music business playbooks ready in your workspace",
              "Pre-filled split sheets, beat leases & contracts",
              "Business formation wizard (EIN, LLC, PRO)",
              `Searchable ${DIRECTORY_TOTAL_LABEL}-contact industry directory`,
            ].map((item) => (
              <li key={item} className="flex items-center gap-2.5">
                <CheckCircle className="h-4 w-4 shrink-0 text-success" weight="fill" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-[24px] border border-line bg-white p-6 shadow-ap-xl sm:p-8">
          <Suspense fallback={<p className="text-ink-soft">Loading...</p>}>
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
      </div>
    </div>
  );
}
