"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import type { NavItem } from "@/types/navigation"

interface MobileNavProps {
  navLinks: NavItem[]
  user: any | null
  onSignOut: () => Promise<void>
  isLoading: boolean
  authConfigured: boolean
}

export default function MobileNav({ navLinks }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="text-gray-300 hover:text-red-500">
          <Menu className="h-6 w-6" />
          <span className="sr-only">Open menu</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-full max-w-xs bg-gray-900 border-gray-800 text-gray-100 p-0">
        <SheetHeader className="p-6 border-b border-gray-800">
          <SheetTitle className="text-xl font-bold text-white text-left">Menu</SheetTitle>
        </SheetHeader>
        <div className="p-4">
          <nav className="flex flex-col space-y-1">
            {navLinks.map((link) => {
              return link.isDropdown && link.items ? (
                <Accordion key={link.label} type="single" collapsible className="w-full">
                  <AccordionItem value={link.label} className="border-b-0">
                    <AccordionTrigger className="py-3 px-3 text-base font-medium text-gray-200 hover:bg-gray-800 hover:text-red-400 rounded-md flex justify-between items-center no-underline hover:no-underline group [&[data-state=open]>svg]:rotate-180">
                      <div className="flex items-center">
                        {link.icon && <link.icon className="mr-2 h-5 w-5 opacity-80" />}
                        <span>{link.label}</span>
                      </div>
                      <ChevronDown className="h-4 w-4 shrink-0 text-gray-400 transition-transform duration-200" />
                    </AccordionTrigger>
                    <AccordionContent className="pb-1 pl-3">
                      <div className="flex flex-col space-y-1 mt-1">
                        {link.items.map((item) => (
                          <Link
                            key={item.label}
                            href={item.href}
                            target={item.external ? "_blank" : undefined}
                            rel={item.external ? "noopener noreferrer" : undefined}
                            className="block py-2 px-3 text-sm text-gray-300 hover:bg-gray-700 hover:text-red-400 rounded-md"
                            onClick={() => setIsOpen(false)}
                          >
                            <div className="flex items-center">
                              {item.icon && <item.icon className="mr-2 h-4 w-4 opacity-70" />}
                              {item.label}
                            </div>
                          </Link>
                        ))}
                      </div>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              ) : (
                <Link
                  key={link.label}
                  href={link.href!}
                  target={link.external ? "_blank" : undefined}
                  rel={link.external ? "noopener noreferrer" : undefined}
                  className="flex items-center py-3 px-3 text-base font-medium text-gray-200 hover:bg-gray-800 hover:text-red-400 rounded-md"
                  onClick={() => setIsOpen(false)}
                >
                  {link.icon && <link.icon className="mr-2 h-5 w-5 opacity-80" />}
                  {link.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  )
}
