import Link from "next/link";
import { notFound } from "next/navigation";
import { getTalentProfile, TalentIndexUnavailable } from "@/lib/talent-index/server";

type PageProps = { params: { publicId: string } };

export default async function TalentProfilePage({ params }: PageProps) {
  let profile = null;
  try {
    profile = await getTalentProfile(params.publicId);
  } catch (error) {
    if (error instanceof TalentIndexUnavailable) {
      return (
        <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
          <h1 className="font-display text-4xl font-bold text-ink">Index not connected yet</h1>
          <p className="mt-3 leading-relaxed text-ink-soft">{error.message}</p>
          <Link href="/talent-index" className="mt-6 inline-block font-semibold text-brand">
            Back to search
          </Link>
        </main>
      );
    }
    throw error;
  }
  if (!profile) notFound();

  return (
    <main className="mx-auto max-w-4xl px-4 py-14 sm:px-6">
      <Link href="/talent-index" className="font-semibold text-brand">
        Back to search
      </Link>
      <p className="mt-8 text-sm font-semibold uppercase tracking-[0.18em] text-brand">
        {profile.entityType.replace(/_/g, " ")} · {profile.publicId}
      </p>
      <h1 className="mt-2 font-display text-5xl font-bold text-ink">{profile.canonicalName}</h1>
      <p className="mt-3 text-lg text-ink-soft">
        {[profile.city, profile.region, profile.countryCode].filter(Boolean).join(", ") || "Location not listed"}
      </p>
      {profile.summary && (
        <p className="mt-6 max-w-3xl leading-relaxed text-ink">{profile.summary}</p>
      )}
      <dl className="mt-8 grid gap-4 sm:grid-cols-2">
        {[
          ["Roles", profile.roles.map((r) => r.replace(/_/g, " ")).join(", ")],
          ["Genres", profile.genres.join(", ")],
          ["Skills", profile.skills.join(", ")],
          ["Instruments", profile.instruments.join(", ")],
          ["Languages", profile.languages.join(", ")],
          ["Organization", profile.organizationName ?? ""],
          ["Availability", profile.availability ?? ""],
          ["Status", profile.verificationStatus.replace(/_/g, " ")],
        ]
          .filter(([, value]) => value)
          .map(([label, value]) => (
            <div key={label} className="rounded-ap border border-line bg-elevated p-4">
              <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-faint">{label}</dt>
              <dd className="mt-1 text-ink">{value}</dd>
            </div>
          ))}
      </dl>
      <section className="mt-8 rounded-ap border border-line bg-parchment p-6">
        <h2 className="font-display text-2xl font-bold text-ink">
          {profile.contactRouteExists ? "Contact route available" : "No contact route listed"}
        </h2>
        <p className="mt-2 leading-relaxed text-ink-soft">
          Private contact details are never published. Signed-in members can
          request contact through Artispreneur, and every request is reviewed
          before anything is sent. Is this you? Claim the profile to correct
          roles, location, and contact preferences.
        </p>
      </section>
    </main>
  );
}
