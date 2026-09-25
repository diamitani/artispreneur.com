import {
  Bank,
  Buildings,
  Calculator,
  CalendarBlank,
  Certificate,
  ChartLineUp,
  Coins,
  FilmSlate,
  FilmStrip,
  Handshake,
  IdentificationCard,
  Megaphone,
  MicrophoneStage,
  Newspaper,
  Palette,
  PenNib,
  Playlist,
  PresentationChart,
  PuzzlePiece,
  Radio,
  Receipt,
  Robot,
  RocketLaunch,
  Shapes,
  Tag,
  TextAa,
  TrendUp,
  Truck,
  TShirt,
  UploadSimple,
  Vault,
  VinylRecord,
  YoutubeLogo,
} from "@phosphor-icons/react/dist/ssr";
import type { Icon } from "@phosphor-icons/react";
import type { SkillIcon as IconKey } from "@/lib/skills/catalog";
import { cn } from "@/lib/utils";

const ICONS: Record<IconKey, Icon> = {
  id: IdentificationCard,
  building: Buildings,
  bank: Bank,
  vault: Vault,
  receipt: Receipt,
  calculator: Calculator,
  chart: ChartLineUp,
  presentation: PresentationChart,
  microphone: MicrophoneStage,
  vinyl: VinylRecord,
  coins: Coins,
  radio: Radio,
  rocket: RocketLaunch,
  tag: Tag,
  text: TextAa,
  upload: UploadSimple,
  calendar: CalendarBlank,
  megaphone: Megaphone,
  film: FilmStrip,
  clapper: FilmSlate,
  youtube: YoutubeLogo,
  trend: TrendUp,
  tshirt: TShirt,
  truck: Truck,
  playlist: Playlist,
  robot: Robot,
  puzzle: PuzzlePiece,
  newspaper: Newspaper,
  pen: PenNib,
  palette: Palette,
  shapes: Shapes,
  handshake: Handshake,
  license: Certificate,
};

/** One accent per shop category. */
export const CATEGORY_ACCENTS: Record<string, string> = {
  Studio: "#c0272d",
  Contracts: "#0f766e",
  "Legal entity": "#1d4ed8",
  Finance: "#15803d",
  "Publishing & PRO": "#7c3aed",
  "Release & DSP": "#db2777",
  Catalogue: "#0891b2",
  "Content & marketing": "#2563eb",
  Merch: "#d97706",
  Outreach: "#ea580c",
  Meta: "#0d0d12",
};

export function categoryAccent(category: string): string {
  return CATEGORY_ACCENTS[category] ?? "#0d0d12";
}

export function SkillIconTile({
  icon,
  category,
  size = "md",
}: {
  icon: IconKey;
  category: string;
  size?: "md" | "lg";
}) {
  const I = ICONS[icon] ?? PuzzlePiece;
  const accent = categoryAccent(category);
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center",
        size === "lg" ? "h-14 w-14 rounded-2xl" : "h-11 w-11 rounded-xl",
      )}
      style={{ background: `${accent}12`, color: accent, boxShadow: `inset 0 0 0 1px ${accent}24` }}
    >
      <I className={size === "lg" ? "h-7 w-7" : "h-5 w-5"} weight="duotone" aria-hidden />
    </span>
  );
}
