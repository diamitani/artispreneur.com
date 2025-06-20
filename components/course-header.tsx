"use client"

import { useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { BookOpen, Sparkles, MapPin, Briefcase, Music } from "lucide-react"
import MobileNav from "@/components/mobile-nav"
import type { NavItem } from "@/types/navigation"

export default function CourseHeader() {
  const [isLoading] = useState(false)

  const navLinks: NavItem[] = [
    {
      label: "AI Tools",
      href: "/ai-tools",
      icon: Sparkles,
    },
    {
      label: "Publishing Studio",
      href: "/publishing-admin-studio",
      icon: Music,
    },
    {
      label: "Courses",
      href: "/courses",
      icon: BookOpen,
    },
    {
      label: "Venue Directory",
      href: "/directories/venues",
      icon: MapPin,
    },
    {
      label: "Agency Services",
      href: "/agency-services",
      icon: Briefcase,
    },
  ]

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-800 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center space-x-2">
          <Image
            src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/artispreneur%20logo-kmQC9gWJCCLbCwclwRQC3SqDtOLZes.png"
            alt="Artispreneur Logo"
            width={40}
            height={40}
            className="h-8 w-8 sm:h-10 sm:w-10"
          />
          <span className="text-lg sm:text-xl font-bold text-white">Artispreneur</span>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden md:flex items-center space-x-8">
          {navLinks.map((link) => (
            <Link
              key={link.label}
              href={link.href!}
              className="flex items-center text-sm font-medium text-gray-300 hover:text-red-500 transition-colors"
            >
              {link.icon && <link.icon className="mr-2 h-4 w-4" />}
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Desktop CTA */}
        <div className="hidden md:flex items-center space-x-4">
          <Link href="/ai-tools">
            <Button className="bg-red-600 hover:bg-red-700 text-white">
              <Sparkles className="mr-2 h-4 w-4" />
              Try AI Tools
            </Button>
          </Link>
        </div>

        {/* Mobile Navigation */}
        <div className="md:hidden">
          <MobileNav
            navLinks={navLinks}
            user={null}
            onSignOut={async () => {}}
            isLoading={isLoading}
            authConfigured={false}
          />
        </div>
      </div>
    </header>
  )
}
