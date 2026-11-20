"use client";

import React from "react";

interface ReadinessBadgeProps {
  score: number; // 0 to 100
  foundationWhole: boolean;
}

export function ReadinessBadge({ score, foundationWhole }: ReadinessBadgeProps) {
  const isSuccess = score >= 90;
  const isPartial = score >= 50 && score < 90;

  return (
    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-mono font-medium backdrop-blur-sm bg-background/80 border-border">
      <span
        className={`w-2 h-2 rounded-full ${
          isSuccess ? "bg-emerald-500 animate-pulse" : isPartial ? "bg-amber-500" : "bg-rose-500"
        }`}
      />
      <span>Readiness checklist: {score}/100</span>
      <span className="text-muted-foreground">|</span>
      <span className={foundationWhole ? "text-emerald-500" : "text-amber-500"}>
        {foundationWhole ? "Foundation complete" : "Foundation needs work"}
      </span>
    </div>
  );
}
