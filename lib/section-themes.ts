import type { SectionId } from "@/lib/ia";

/**
 * Per-section accent themes. One shared design system; each workspace
 * section gets its own restrained accent so a page feels designed, not
 * templated. Applied as a CSS variable on the shell content wrapper and
 * consumed by the console kit (PageHeader eyebrow + header accent rule).
 * Every accent holds roughly 4.5:1+ contrast on white and parchment.
 */
export const SECTION_THEMES: Record<SectionId, { accent: string; label: string }> = {
  home: { accent: "#7a5c00", label: "gold" },
  agents: { accent: "#c0392b", label: "brand red" },
  profile: { accent: "#8a5a2b", label: "bronze" },
  catalog: { accent: "#2f6b4f", label: "deep green" },
  contracts: { accent: "#55622a", label: "olive" },
  files: { accent: "#3e5a78", label: "slate blue" },
  directory: { accent: "#2e4057", label: "navy" },
  shop: { accent: "#7a3b6e", label: "plum" },
  academy: { accent: "#2f6f6b", label: "teal" },
  more: { accent: "#5b6570", label: "slate" },
  docs: { accent: "#4b5563", label: "slate" },
  settings: { accent: "#6b665c", label: "warm gray" },
};

export function sectionAccent(id: SectionId | null): string {
  return (id && SECTION_THEMES[id]?.accent) || "var(--ap-brand)";
}
