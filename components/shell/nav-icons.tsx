"use client";

import {
  AddressBook,
  GearSix,
  House,
  Robot,
  Storefront,
  Vault,
  type Icon,
} from "@phosphor-icons/react";
import type { SectionId } from "@/lib/ia";

/** One icon family (Phosphor) across the shell. */
export const SECTION_ICONS: Record<SectionId, Icon> = {
  home: House,
  vault: Vault,
  directory: AddressBook,
  shop: Storefront,
  agents: Robot,
};

export const SettingsIcon = GearSix;
