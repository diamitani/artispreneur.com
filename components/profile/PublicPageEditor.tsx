"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowSquareOut, CheckCircle } from "@phosphor-icons/react";
import { LINK_KEYS, LINK_LABELS, slugify, type ArtistLinks } from "@/lib/artist-listing-shared";

interface Form {
  name: string;
  slug: string;
  genre: string;
  city: string;
  bio: string;
  imageUrl: string;
  websiteUrl: string;
  bookingEmail: string;
  links: ArtistLinks;
  isPublished: boolean;
}

const EMPTY: Form = {
  name: "", slug: "", genre: "", city: "", bio: "", imageUrl: "", websiteUrl: "", bookingEmail: "", links: {}, isPublished: true,
};

const inputClass = "mt-2 w-full rounded-ap border border-line bg-bg px-3 py-2.5 text-sm text-ink placeholder:text-ink-faint";

/**
 * The artist's PUBLIC page (/artists/<slug>). Separate from the private agent
 * context below it: nothing here is secret, everything here is shown on the site.
 */
export default function PublicPageEditor() {
  const [form, setForm] = useState<Form>(EMPTY);
  const [exists, setExists] = useState(false);
  const [slugTouched, setSlugTouched] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch("/api/artist-listing");
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not load your artist page.");
        if (cancelled) return;
        if (data.listing) {
          const l = data.listing;
          setExists(true);
          setSlugTouched(true);
          setForm({ ...EMPTY, ...l, links: l.links ?? {} });
        } else if (data.suggested) {
          setForm((current) => ({ ...current, ...data.suggested, slug: slugify(data.suggested.name ?? "") }));
        }
      } catch (loadError) {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : "Could not load your artist page.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setSaved(false);
    setForm((current) => ({ ...current, [key]: value }));
  };

  const onName = (name: string) => {
    setSaved(false);
    setForm((current) => ({ ...current, name, slug: slugTouched ? current.slug : slugify(name) }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/artist-listing", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save your artist page.");
      setForm({ ...EMPTY, ...data.listing, links: data.listing.links ?? {} });
      setExists(true);
      setSlugTouched(true);
      setSaved(true);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your artist page.");
    } finally {
      setSaving(false);
    }
  };

  const pageUrl = `/artists/${form.slug}`;

  return (
    <section id="public-page" className="mt-8 scroll-mt-24 rounded-ap border border-brand/30 bg-card p-5 shadow-ap sm:p-7" aria-labelledby="public-page-title">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand">Public</p>
          <h2 id="public-page-title" className="mt-1 font-display text-2xl font-bold text-ink">Your public artist page</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-soft">This is what fans, venues and press see in the artist directory. Everything here is public.</p>
        </div>
        {exists ? (
          <Link href={pageUrl} className="inline-flex shrink-0 items-center gap-1.5 rounded-ap bg-brand px-4 py-2 text-xs font-semibold text-white">
            <span>View my page</span><ArrowSquareOut className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>

      {error ? <p className="mt-5 rounded-ap border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800" role="alert">{error}</p> : null}
      {saved ? (
        <p className="mt-5 flex flex-wrap items-center gap-x-2 rounded-ap border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900" role="status">
          <CheckCircle className="h-4 w-4" weight="fill" />
          {form.isPublished ? "Saved — your page is live." : "Saved — your page is hidden from the directory."}
          <Link href={pageUrl} className="font-semibold underline">See it →</Link>
        </p>
      ) : null}

      {loading ? <p className="mt-6 text-sm text-ink-soft">Loading your page…</p> : (
        <form className="mt-6 grid gap-4 sm:grid-cols-2" onSubmit={save}>
          <label>
            <span className="text-sm font-semibold text-ink">Artist name *</span>
            <input value={form.name} onChange={(e) => onName(e.target.value)} maxLength={120} required className={inputClass} />
          </label>
          <label>
            <span className="text-sm font-semibold text-ink">Page address</span>
            <span className="mt-0.5 block text-xs text-ink-faint">artispreneur.com/artists/<strong>{form.slug || "your-name"}</strong></span>
            <input
              value={form.slug}
              onChange={(e) => { setSlugTouched(true); set("slug", slugify(e.target.value)); }}
              maxLength={60}
              className={inputClass}
            />
          </label>
          <label>
            <span className="text-sm font-semibold text-ink">Genre / sound</span>
            <input value={form.genre} onChange={(e) => set("genre", e.target.value)} maxLength={80} placeholder="R&B / Soul" className={inputClass} />
          </label>
          <label>
            <span className="text-sm font-semibold text-ink">City</span>
            <input value={form.city} onChange={(e) => set("city", e.target.value)} maxLength={80} placeholder="Chicago, IL" className={inputClass} />
          </label>
          <label className="sm:col-span-2">
            <span className="text-sm font-semibold text-ink">Bio</span>
            <textarea value={form.bio} onChange={(e) => set("bio", e.target.value)} maxLength={1500} rows={5} placeholder="Who you are, what you sound like, what you're working on." className={`${inputClass} resize-y`} />
          </label>
          <label>
            <span className="text-sm font-semibold text-ink">Photo link</span>
            <span className="mt-0.5 block text-xs text-ink-faint">A link to a square photo (https://…).</span>
            <input value={form.imageUrl} onChange={(e) => set("imageUrl", e.target.value)} maxLength={500} inputMode="url" placeholder="https://" className={inputClass} />
          </label>
          <label>
            <span className="text-sm font-semibold text-ink">Website</span>
            <span className="mt-0.5 block text-xs text-ink-faint">&nbsp;</span>
            <input value={form.websiteUrl} onChange={(e) => set("websiteUrl", e.target.value)} maxLength={500} inputMode="url" placeholder="https://" className={inputClass} />
          </label>
          <label className="sm:col-span-2">
            <span className="text-sm font-semibold text-ink">Booking email</span>
            <span className="mt-0.5 block text-xs text-ink-faint">Shows a &ldquo;Book&rdquo; button on your page. Leave blank to hide it. Anyone can see this address.</span>
            <input type="email" value={form.bookingEmail} onChange={(e) => set("bookingEmail", e.target.value)} maxLength={200} className={inputClass} />
          </label>
          {LINK_KEYS.map((key) => (
            <label key={key}>
              <span className="text-sm font-semibold text-ink">{LINK_LABELS[key]}</span>
              <input
                value={form.links[key] ?? ""}
                onChange={(e) => set("links", { ...form.links, [key]: e.target.value })}
                maxLength={500}
                inputMode="url"
                placeholder="https://"
                className={inputClass}
              />
            </label>
          ))}
          <label className="flex items-start gap-3 sm:col-span-2">
            <input type="checkbox" checked={form.isPublished} onChange={(e) => set("isPublished", e.target.checked)} className="mt-1 h-4 w-4" />
            <span>
              <span className="text-sm font-semibold text-ink">Show my page in the directory</span>
              <span className="block text-xs text-ink-faint">Untick to keep it hidden while you work on it. Only you can see it then.</span>
            </span>
          </label>
          <div className="sm:col-span-2 flex flex-wrap items-center gap-4 pt-2">
            <button type="submit" disabled={saving} className="rounded-ap bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-deep disabled:opacity-60">
              {saving ? "Saving…" : exists ? "Save public page" : "Create my public page"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
