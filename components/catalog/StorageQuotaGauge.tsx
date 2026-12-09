"use client";

import React from "react";
import Link from "next/link";
import { HardDrives, WarningCircle } from "@phosphor-icons/react";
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
    <div className={`rounded-ap border border-line bg-white px-4 py-3 transition ${className}`}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <HardDrives className="h-4 w-4 shrink-0 text-ink-faint" />
          <span className="font-medium text-ink">Storage</span>
          <span className="text-ink-soft">
            {quota.formattedUsed} of {quota.formattedLimit} used
          </span>
        </div>
        <div className="h-1.5 min-w-[120px] flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
            style={{ width: `${Math.max(2, Math.min(100, quota.percentUsed))}%` }}
          />
        </div>
        {(isFree || isNearLimit) && (
          <Link
            href="/app/files#storage"
            className="text-xs font-medium text-brand hover:underline"
          >
            {isFree ? "Get more storage" : "Add storage"}
          </Link>
        )}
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
