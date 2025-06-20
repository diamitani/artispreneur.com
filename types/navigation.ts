import type React from "react"
export interface NavSubItem {
  label: string
  href: string
  description?: string // Optional: for richer dropdowns
  icon?: React.ElementType // Optional: for icons in dropdowns
  external?: boolean
}

export interface NavItem {
  label: string
  href?: string // Optional if it's just a dropdown trigger
  icon?: React.ElementType // Optional: for icons in main nav
  external?: boolean
  isDropdown?: boolean
  items?: NavSubItem[]
  requiresAuth?: boolean // To show/hide based on auth state
  hideWhenAuth?: boolean // To hide when user is authenticated (e.g. Sign In button)
}
