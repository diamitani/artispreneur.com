"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { trackFunnel } from "@/lib/analytics/funnel";

/** Record the chosen task without collecting artist details or blocking navigation. */
export function FirstMoveLink({ href, job, source, className, children }: {
  href: string;
  job: string;
  source: "home" | "first_session";
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link href={href} className={className} onClick={() => trackFunnel("first_move_selected", { job, source })}>
      {children}
    </Link>
  );
}
