"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { safeNext } from "@/lib/auth/safe-next";

/**
 * "Sign in" / "Create an account" switch that carries a safe ?next= across,
 * so an artist headed to e.g. /app/epk still lands there after switching
 * between /login and /signup. Unsafe or missing values are dropped.
 * Client-side so /login and /signup stay statically rendered.
 */
export function AuthSwitchLink({
  to,
  className,
  children,
}: {
  to: "/login" | "/signup";
  className?: string;
  children: React.ReactNode;
}) {
  const searchParams = useSearchParams();
  const raw = searchParams.get("next");
  const next = raw ? safeNext(raw, "") : "";
  const href = next ? `${to}?next=${encodeURIComponent(next)}` : to;
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
