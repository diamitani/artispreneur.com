"use client";

import {
  AddressBook,
  DotsThreeCircle,
  BookOpenText,
  FolderOpen,
  GearSix,
  GraduationCap,
  House,
  Robot,
  Signature,
  Storefront,
  User,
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
  contracts: Signature,
  files: FolderOpen,
  directory: AddressBook,
  shop: Storefront,
  academy: GraduationCap,
  docs: BookOpenText,
  more: DotsThreeCircle,
  settings: GearSix,
};
