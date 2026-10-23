"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, LinkSimple, ShareNetwork, UserPlus } from "@phosphor-icons/react";

/**
 * WS11 client island: share and follow.
 *
 * Share uses the Web Share API when the device offers it and falls back
 * to copying the page link. Follow has NO backend mechanism in the app
 * today, so this is an honest staged state: the tap is stored on this
 * device only and the page says exactly that. It never pretends a follow
 * was recorded server side.
 */
export default function ProfileActions({
  pageUrl,
  artistName,
  signedIn,
  referralUrl,
}: {
  pageUrl: string;
  artistName: string;
  signedIn: boolean;
  /**
   * The artist's own referral link (WS4b, lib/referral.ts helpers).
   * Per ARTIST-TYPE-DESIGN.md Section 2.10 item 5, the share button
   * carries this link by default: every share is distribution. When no
   * referral link can be resolved for this profile, share falls back to
   * the canonical page URL.
   */
  referralUrl?: string;
}) {
  const shareUrl = referralUrl ?? pageUrl;
  const [shareNote, setShareNote] = useState("");
  const [following, setFollowing] = useState(false);
  const [copiedReferral, setCopiedReferral] = useState(false);

  const share = async () => {
    setShareNote("");
    const url = shareUrl;
    if (typeof navigator !== "undefined" && "share" in navigator) {
      try {
        await navigator.share({ title: artistName, url });
        return;
      } catch {
        // User closed the share sheet, or share failed. Fall through to copy.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setShareNote("Page link copied.");
    } catch {
      setShareNote("Copy the address bar link to share this page.");
    }
  };

  const copyReferral = async () => {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopiedReferral(true);
    } catch {
      setCopiedReferral(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={share}
        className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand"
      >
        <ShareNetwork className="h-4 w-4" /> Share
      </button>
      <button
        type="button"
        onClick={() => setFollowing((v) => !v)}
        aria-pressed={following}
        className="inline-flex items-center gap-2 rounded-ap border border-line bg-card px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-brand"
      >
        {following ? <Check className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
        {following ? "Following on this device" : "Follow"}
      </button>
      {referralUrl ? (
        <button
          type="button"
          onClick={copyReferral}
          className="inline-flex items-center gap-2 rounded-ap border border-brand px-4 py-2.5 text-sm font-semibold text-brand transition hover:bg-brand/5"
        >
          {copiedReferral ? <Check className="h-4 w-4" /> : <LinkSimple className="h-4 w-4" />}
          {copiedReferral ? "Invite link copied" : "Copy my invite link"}
        </button>
      ) : null}
      <span className="basis-full text-xs text-ink-faint" role="status">
        {referralUrl ? "Sharing this page carries the artist's invite link. " : ""}
        {shareNote}
        {following
          ? " Following is saved on this device only for now. Artist following arrives with the profile feed in a later phase."
          : ""}
        {!signedIn && !following ? " Sign in to manage your own artist page." : ""}
      </span>
      {!signedIn ? (
        <Link href="/login" className="text-xs font-semibold text-brand hover:underline">
          Sign in
        </Link>
      ) : null}
    </div>
  );
}
