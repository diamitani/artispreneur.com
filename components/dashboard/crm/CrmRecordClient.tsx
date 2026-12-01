"use client";

/**
 * CRM record view — one booking contact, venue, label, manager, or sync
 * buyer, with everything known about them and the next step.
 *
 * Wired: GET /api/directory/[id] via the CRM adapter (same shape and
 * tier rules as the public directory detail). Contact details appear
 * only on the authed tier, enforced server-side.
 *
 * Placeholders (TODO, never faked): activity/timeline, notes, pipeline
 * stage, and outreach sending. The outreach pattern is Review → Approve
 * → Send with sending disabled until a real send path exists.
 */

import Link from "next/link";
import { normalizeUrl } from "@/lib/artist-listing-shared";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle } from "@phosphor-icons/react";
import {
  CrmContactNotFoundError,
  directoryMemberships,
  fetchCrmContact,
  type CrmContact,
} from "@/lib/dashboard/crm-adapter";
import { canonicalCategory } from "@/lib/directory";
import {
  DashboardEmptyState,
  DashboardErrorState,
  DashboardSectionLabel,
  StatusPill,
  dashboardButtonSecondaryClass,
  dashboardInputClass,
} from "@/components/dashboard/DashboardBits";
import {
  ApprovalGate,
  ShowYourWorkNote,
} from "@/components/dashboard/TrustPatterns";
import { cn } from "@/lib/utils";

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-faint">
        {label}
      </dt>
      <dd className="mt-0.5 text-sm text-ink">{value}</dd>
    </div>
  );
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString();
}

export default function CrmRecordClient({ id }: { id: string }) {
  const [record, setRecord] = useState<{
    tier: "public" | "authed";
    listing: CrmContact;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotFound(false);
    try {
      setRecord(await fetchCrmContact(id));
    } catch (err) {
      // A 404 is not a transient failure: retrying cannot help, so it
      // gets the distinct not-found state (no Retry) below.
      if (err instanceof CrmContactNotFoundError) {
        setNotFound(true);
      } else {
        setError(
          err instanceof Error ? err.message : "Couldn't load this contact.",
        );
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const backLink = (
    <Link
      href="/app/crm"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-soft transition hover:text-brand"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Back to Contacts
    </Link>
  );

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {backLink}
        <div className="mt-6 space-y-4" aria-label="Loading">
          <div className="h-9 w-72 animate-pulse rounded-ap bg-muted" />
          <div className="h-5 w-96 max-w-full animate-pulse rounded-full bg-muted" />
          <div className="h-56 animate-pulse rounded-ap border border-line bg-elevated" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {backLink}
        <div className="mt-6">
          <DashboardEmptyState
            title="Contact not found"
            body="This contact is not in the directory, or the link is out of date."
            action={
              <Link
                href="/app/crm"
                className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
              >
                Back to Contacts
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  if (error || !record) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {backLink}
        <div className="mt-6">
          <DashboardErrorState
            title="Contact did not load"
            body={error || "This contact could not be found."}
            onRetry={load}
          />
        </div>
      </div>
    );
  }

  const { tier, listing } = record;
  const location = [listing.city, listing.state].filter(Boolean).join(", ");
  const seed = `Help me write a short, plain pitch to ${listing.name} (${canonicalCategory(listing.category)}${location ? `, ${location}` : ""}). Ask me what I am pitching first, and keep it conversational — no hype.`;
  const contractHref = `/app/contracts/new?counterparty=${encodeURIComponent(listing.name)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      {backLink}

      {/* Header */}
      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              {listing.name}
            </h1>
            {listing.verified && (
              <StatusPill tone="green">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle
                    className="h-3.5 w-3.5"
                    weight="fill"
                    aria-hidden
                  />
                  Verified
                </span>
              </StatusPill>
            )}
          </div>
          <p className="mt-1 text-sm text-ink-soft">
            {canonicalCategory(listing.category)}
            {location ? ` · ${location}` : ""}
          </p>
          {listing.description ? (
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
              {listing.description}
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/app?seed=${encodeURIComponent(seed)}`}
            className="rounded-ap bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-deep"
          >
            Draft a pitch in chat
          </Link>
          <Link href={contractHref} className={dashboardButtonSecondaryClass}>
            Draft a contract
          </Link>
        </div>
      </header>

      <div className="mt-8 grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {/* Fields */}
          <section className="rounded-ap border border-line bg-elevated p-5">
            <DashboardSectionLabel>What we know</DashboardSectionLabel>
            <dl className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Field label="Role" value={canonicalCategory(listing.category)} />
              <Field label="Location" value={location || "—"} />
              <Field
                label="Sounds"
                value={(listing.genre ?? []).join(", ") || "—"}
              />
              <Field
                label="Website"
                value={listing.url ?? "—"}
              />
              <Field
                label="Verification"
                value={listing.verification_status}
              />
              <Field
                label="Last verified"
                value={formatDate(listing.last_verified_at)}
              />
              <Field label="Source" value={listing.source ?? "—"} />
              <Field label="Added" value={formatDate(listing.created_at)} />
            </dl>
            {normalizeUrl(listing.url) ? (
              <a
                href={normalizeUrl(listing.url)}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-medium text-brand hover:underline"
              >
                Open website
              </a>
            ) : null}
          </section>

          {/* Directories — multi-directory membership, Phase 2.
              Derived from this listing's own fields (role + each sound
              + region); each chip opens the CRM list filtered to that
              directory. TODO: saved directories (your own lists) need
              the CRM backend — no such membership is shown here. */}
          <section className="rounded-ap border border-line bg-elevated p-5">
            <DashboardSectionLabel>Directories</DashboardSectionLabel>
            <p className="mt-3 text-sm text-ink-soft">
              This contact sits in {directoryMemberships(listing).length}{" "}
              {directoryMemberships(listing).length === 1 ? "directory" : "directories"}:
              one role directory, one sound directory per sound listed,
              and a region directory.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {directoryMemberships(listing).map((m) => (
                <Link
                  key={`${m.kind}:${m.label}`}
                  href={m.href}
                  title={`${m.kind === "role" ? "Role" : m.kind === "sound" ? "Sound" : "Region"} directory: ${m.label}`}
                  className="rounded-full bg-muted px-3 py-1.5 text-sm font-medium text-ink transition hover:bg-brand/10 hover:text-brand"
                >
                  {m.label}
                </Link>
              ))}
            </div>
            <p className="mt-3 text-sm text-ink-soft">
              TODO: saved directories (your own lists, e.g. a pitch list)
              need the CRM backend — no table exists yet, so only the
              directories above, which the listing itself proves, are
              shown.
            </p>
          </section>

          {/* Contact details (tier-aware) */}
          <section className="rounded-ap border border-line bg-elevated p-5">
            <DashboardSectionLabel>Contact</DashboardSectionLabel>
            {tier === "authed" ? (
              <>
              <dl className="mt-3 space-y-3">
                <Field label="Email" value={listing.contact_email ?? "Not on file"} />
                <Field label="Phone" value={listing.contact_phone ?? "Not on file"} />
              </dl>
              {listing.contact_email ? (
                <Link
                  href={`/app/outreach?to=${encodeURIComponent(listing.contact_email)}`}
                  className="mt-4 inline-block rounded-ap border border-brand px-4 py-2 text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-white"
                >
                  Email this contact from your own address
                </Link>
              ) : null}
              </>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">
                Contact details are hidden on the public tier. Sign in to
                see them.
              </p>
            )}
          </section>

          {/* Activity / timeline placeholder — TODO, no backend */}
          <section className="rounded-ap border border-dashed border-line bg-bg p-5">
            <DashboardSectionLabel>Activity</DashboardSectionLabel>
            {/* TODO: activity/timeline needs a CRM backend (outreach + notes
                tables). Do not render fake entries. */}
            <p className="mt-3 text-sm text-ink-soft">
              No outreach history yet. Pitches, replies, and follow-ups will
              land here once the CRM backend exists — nothing is tracked
              until then.
            </p>
          </section>

          {/* Notes placeholder — TODO, no backend */}
          <section className="rounded-ap border border-line bg-elevated p-5">
            <DashboardSectionLabel>Notes</DashboardSectionLabel>
            <label className="mt-3 block">
              <span className="sr-only">Notes about this contact</span>
              <textarea
                disabled
                rows={3}
                placeholder="Notes need the CRM backend — this field is a placeholder until then."
                className={cn(dashboardInputClass, "w-full resize-none opacity-60")}
              />
            </label>
            <p className="mt-2 text-sm text-ink-soft">
              TODO: notes save to the contact once the CRM backend ships.
              For now, keep working notes in chat.
            </p>
          </section>

          {/* Pipeline stage / owner placeholder — TODO, no backend.
              Same honest labeling as the list page: stage and owner are
              named as not-wired, never guessed from listing fields. */}
          <section className="rounded-ap border border-dashed border-line bg-bg p-5">
            <DashboardSectionLabel>
              Pipeline stage and owner
            </DashboardSectionLabel>
            {/* TODO: pipeline stage + owner need a CRM backend (contacts
                table). Do not invent stage values from directory fields
                (verified/category are NOT pipeline stages). */}
            <p className="mt-3 text-sm text-ink-soft">
              TODO: pipeline stage and owner need the CRM backend — no
              table exists yet, so they are not shown. Nothing here is
              guessed from the listing.
            </p>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <ShowYourWorkNote
            lines={[
              "This record comes from GET /api/directory/[id] — the live directory listing, nothing added.",
              tier === "authed"
                ? "Signed-in tier: email and phone are shown because you are signed in."
                : "Public tier: email and phone are withheld by the server.",
              "Verification status and last-verified date come from the listing itself.",
            ]}
            todo="Pipeline stage, owner, last follow-up, and notes need a CRM backend — no table exists yet, so they are not shown. Follow-up suggestions and relationship history need CRM activity data — none is invented here."
          />

          <ApprovalGate
            title="Outreach to this contact"
            reviewLines={[
              `To: ${listing.name}${listing.contact_email ? ` (${listing.contact_email})` : " — no email on file"}`,
              "Draft is written in chat first, so you can edit it before anything is approved.",
              "Approval here only records your intent. No message is sent from this page.",
            ]}
            todo="Sending is not wired yet — outreach stays a chat draft until a send path exists with your approval at every step."
          />

          {/* Daily-loop cross-links */}
          <section className="rounded-ap border border-line bg-elevated p-5">
            <DashboardSectionLabel>Keep going</DashboardSectionLabel>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link
                  href={contractHref}
                  className="font-medium text-brand hover:underline"
                >
                  Draft a contract with {listing.name}
                </Link>
                <span className="block text-ink-soft">
                  Split sheet, booking agreement, or sync license — saved as
                  a draft in this browser.
                </span>
              </li>
              <li>
                <Link
                  href="/app/files"
                  className="font-medium text-brand hover:underline"
                >
                  Find related files
                </Link>
                <span className="block text-ink-soft">
                  TODO: file-to-contact links are not wired yet — Files opens
                  separately for now.
                </span>
              </li>
              <li>
                <Link
                  href="/app/threads"
                  className="font-medium text-brand hover:underline"
                >
                  Review past chats
                </Link>
                <span className="block text-ink-soft">
                  Chats about this contact live in your threads, saved in
                  this browser.
                </span>
              </li>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
