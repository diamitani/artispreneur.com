"use client";

import {
  Books,
  GearSix,
  House,
  IdentificationCard,
  Robot,
  Storefront,
  type Icon,
} from "@phosphor-icons/react";
import type { SectionId } from "@/lib/ia";

/** One icon family (Phosphor) across the shell. */
export const SECTION_ICONS: Record<SectionId, Icon> = {
  home: House,
  record: IdentificationCard,
  library: Books,
  marketplace: Storefront,
  agents: Robot,
};

export const SettingsIcon = GearSix;
