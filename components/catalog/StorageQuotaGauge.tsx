"use client";

import React from "react";
import Link from "next/link";
import { HardDrives, WarningCircle, Sparkle } from "@phosphor-icons/react";
import { StorageQuota } from "./types";

interface StorageQuotaGaugeProps {
  quota: StorageQuota | null;
  className?: string;
}

export default function StorageQuotaGauge({ quota, className = "" }: StorageQuotaGaugeProps) {
  if (!quota) {
    return (
      <div className={`rounded-ap border border-line bg-card p-4 text-xs text-ink-soft ${className}`}>
        Loading storage quota...
      </div>
    );
  }

  const isFree = quota.tier === "free";
  const isNearLimit = quota.percentUsed >= 80;
  const isFull = quota.isOverLimit || quota.percentUsed >= 100;

  const barColor = isFull
    ? "bg-red-500"
    : isNearLimit
    ? "bg-amber-500"
    : "bg-brand";

  return (
    <div className={`rounded-ap border border-line bg-card p-4 sm:p-5 shadow-sm transition ${className}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
            <HardDrives className="h-5 w-5" weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-sm font-bold text-ink">
                Account storage
              </span>
              <span className="rounded-full bg-brand/10 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-brand uppercase">
                {quota.formattedLimit} Max
              </span>
            </div>
            <p className="text-xs text-ink-soft">
              {quota.formattedUsed} used of {quota.formattedLimit} ({quota.formattedRemaining} available)
            </p>
          </div>
        </div>

        {(isFree || isNearLimit) && (
          <Link
            href="/app/files#storage"
            className="inline-flex items-center gap-1.5 rounded-ap border border-brand/30 bg-brand/5 px-3 py-1.5 text-xs font-medium text-brand transition hover:bg-brand/10"
          >
            <Sparkle className="h-3.5 w-3.5" />
            <span>{isFree ? "Get more storage" : "Add storage"}</span>
          </Link>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-3.5">
        <div className="flex justify-between text-[11px] font-medium text-ink-faint">
          <span>{quota.percentUsed}% Capacity Used</span>
          <span>{quota.formattedRemaining} Remaining</span>
        </div>
        <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.max(2, Math.min(100, quota.percentUsed))}%` }}
          />
        </div>
      </div>

      {isNearLimit && !isFull && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
          <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
          <span>You have used {quota.percentUsed}% of your storage. Delete files you no longer need, or add storage on the Files page.</span>
        </div>
      )}

      {isFull && (
        <div className="mt-3 flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400">
          <WarningCircle className="h-4 w-4 shrink-0" weight="fill" />
          <span>Storage full ({quota.formattedLimit}). Free up space or add storage on the Files page to upload more.</span>
        </div>
      )}
    </div>
  );
}
