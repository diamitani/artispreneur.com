"use client";

import {
  Article,
  Database,
  FileMagnifyingGlass,
  GearSix,
  House,
  Robot,
  type Icon,
} from "@phosphor-icons/react";
import type { SectionId } from "@/lib/ia";

/** One icon family (Phosphor) across the shell. */
export const SECTION_ICONS: Record<SectionId, Icon> = {
  overview: House,
  database: Database,
  cms: Article,
  parse: FileMagnifyingGlass,
  agents: Robot,
  settings: GearSix,
};

export const SettingsIcon = GearSix;
