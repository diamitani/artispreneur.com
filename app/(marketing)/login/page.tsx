import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { AuthSwitchLink } from "@/components/auth/AuthSwitchLink";
import { LoginForm } from "./LoginForm";
import { pageMetadata } from "@/lib/seo/site";

export const metadata: Metadata = pageMetadata({
  title: "Sign in",
  description:
    "Sign in to your Artispreneur Workspace: teams, music business playbooks, Artist Vault, and the industry directory.",
  path: "/login",
});

export default function LoginPage() {
  return (
    <div className="bg-white py-14 sm:py-20">
      <div className="mx-auto max-w-lg px-4 sm:px-6">
        <div className="text-center">
          <p className="ap-eyebrow">Workspace</p>
          <h1 className="mt-2 font-display text-3xl font-bold text-ink sm:text-4xl">
            Sign in to your Workspace.
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Pick up your saved roadmap, open your Artist Vault, and run your activated music business playbooks.
          </p>
        </div>

        <div className="mt-8 rounded-[24px] border border-line bg-white p-6 shadow-ap-xl sm:p-8">
          <Suspense fallback={<p className="text-ink-soft">Loading...</p>}>
            <LoginForm defaultMode="signin" />
          </Suspense>
          <p className="mt-6 text-center text-sm text-ink-soft">
            New here?{" "}
            <Suspense
              fallback={
                <Link href="/signup" className="font-semibold text-brand hover:underline">
                  Create a free account
                </Link>
              }
            >
              <AuthSwitchLink to="/signup" className="font-semibold text-brand hover:underline">
                Create a free account
              </AuthSwitchLink>
            </Suspense>
          </p>
        </div>
      </div>
    </div>
  );
}
