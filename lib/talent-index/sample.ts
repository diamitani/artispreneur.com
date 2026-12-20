/**
 * Deterministic SYNTHETIC sample generator for tests and local import proof.
 * These are invented records. They must never be shown in product UI or
 * counted as real coverage.
 */

const FIRST = ["Ava", "Miles", "Nia", "Jonas", "Priya", "Theo", "Lena", "Marco", "Ivy", "Sam"];
const LAST = ["Reyes", "Okafor", "Lindqvist", "Park", "Haddad", "Novak", "Silva", "Kim", "Dubois", "Mensah"];
const CITIES: [string, string, string][] = [
  ["Chicago", "IL", "US"],
  ["Nashville", "TN", "US"],
  ["London", "", "GB"],
  ["Toronto", "ON", "CA"],
  ["Berlin", "", "DE"],
  ["Lagos", "", "NG"],
  ["Seoul", "", "KR"],
  ["Sydney", "NSW", "AU"],
];
const ROLES = ["artist", "songwriter", "producer", "mix_engineer", "artist_manager", "booking_agent", "music_supervisor", "session_musician"];
const GENRES = ["indie", "hip-hop", "electronic", "jazz", "folk", "afrobeats", "rock", "rnb"];

function pick<T>(values: T[], seed: number): T {
  return values[seed % values.length];
}

export function syntheticSampleRows(count = 1000): Record<string, unknown>[] {
  const rows: Record<string, unknown>[] = [];
  for (let i = 0; i < count; i++) {
    const first = pick(FIRST, i * 7 + 3);
    const last = pick(LAST, i * 11 + 5);
    const [city, region, country] = pick(CITIES, i * 5 + 1);
    const role = pick(ROLES, i * 3 + 2);
    rows.push({
      source_record_id: `synthetic-${i + 1}`,
      entity_type: i % 17 === 0 ? "company" : "person",
      canonical_name: i % 17 === 0 ? `${last} Music Group ${Math.floor(i / 17) + 1}` : `${first} ${last} ${i + 1}`,
      city,
      region,
      country_code: country,
      primary_roles: role,
      genres: pick(GENRES, i * 13 + 4),
      skills: role === "producer" ? "beatmaking; arrangement" : "live performance",
      organization_name: i % 4 === 0 ? `${last} Music Group` : "",
      spotify_id: i % 3 === 0 ? `synthetic-spotify-${i + 1}` : "",
      instagram_url: i % 5 === 0 ? `https://instagram.com/synthetic.${i + 1}` : "",
      contact_email: i % 2 === 0 ? `synthetic${i + 1}@example.invalid` : "",
      summary: "Synthetic test record. Not a real person.",
    });
  }
  // Exact duplicate source record: rerun/idempotency and dedupe proof.
  rows.push({ ...rows[0] });
  // Same name, different person: must not merge on name alone.
  rows.push({
    source_record_id: "synthetic-same-name",
    entity_type: "person",
    canonical_name: rows[1].canonical_name,
    city: "Austin",
    region: "TX",
    country_code: "US",
    primary_roles: "artist",
    genres: "folk",
    summary: "Synthetic same-name test record. Not a real person.",
  });
  // Review-band candidate: similar name, same city and organization, no strong ID.
  rows.push({
    source_record_id: "synthetic-review-candidate",
    entity_type: "person",
    canonical_name: String(rows[4].canonical_name).replace(/.$/, "e"),
    city: rows[4].city,
    region: rows[4].region,
    country_code: rows[4].country_code,
    primary_roles: rows[4].primary_roles,
    organization_name: rows[4].organization_name || "Review Test Music Group",
    summary: "Synthetic review-band test record. Not a real person.",
  });
  return rows;
}
