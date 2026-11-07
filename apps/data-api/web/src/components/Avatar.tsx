const PALETTE = ["#c0272d", "#7a5c00", "#15803d", "#1d4ed8", "#7c3aed", "#b45309", "#0f766e", "#9a1f24"];

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function initials(name: string): string {
  const words = name.replace(/[^A-Za-z0-9& ]/g, " ").split(/\s+/).filter((w) => w && w !== "&");
  return (words[0]?.[0] ?? "?").toUpperCase() + (words[1]?.[0] ?? "").toUpperCase();
}

export function Avatar({ name, slug, size = 40 }: { name: string; slug: string; size?: number }) {
  const color = PALETTE[hash(slug) % PALETTE.length];
  return (
    <span className="avatar" style={{ width: size, height: size, background: color, fontSize: size * 0.38 }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
