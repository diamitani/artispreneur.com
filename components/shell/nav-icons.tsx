"use client";

import {
  AddressBook,
  GearSix,
  GraduationCap,
  House,
  Robot,
  Storefront,
  User,
  Vault,
  VinylRecord,
  type Icon,
} from "@phosphor-icons/react";
import type { SectionId } from "@/lib/ia";

/** One icon family (Phosphor) across the shell. */
export const SECTION_ICONS: Record<SectionId, Icon> = {
  home: House,
  agents: Robot,
  profile: User,
  catalog: VinylRecord,
  vault: Vault,
  directory: AddressBook,
  shop: Storefront,
  academy: GraduationCap,
  settings: GearSix,
};
