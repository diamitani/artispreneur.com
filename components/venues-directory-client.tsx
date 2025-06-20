"use client"

import { useState, useMemo, useEffect } from "react"
import VenueCard, { type Venue } from "@/components/venue-card"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Search, Filter, MapPinIcon } from "lucide-react"

interface VenuesDirectoryClientProps {
  initialVenues: Venue[]
}

const VENUES_PER_PAGE = 12

export default function VenuesDirectoryClient({ initialVenues }: VenuesDirectoryClientProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedState, setSelectedState] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true) // Ensure client-side specific logic runs after mount
  }, [])

  const availableStates = useMemo(() => {
    if (!initialVenues) return []
    const states = new Set(initialVenues.map((venue) => venue.State).filter(Boolean) as string[])
    return ["all", ...Array.from(states).sort()]
  }, [initialVenues])

  const filteredVenues = useMemo(() => {
    if (!initialVenues) return []
    let venues = initialVenues

    if (selectedState !== "all") {
      venues = venues.filter((venue) => venue.State === selectedState)
    }

    if (searchTerm) {
      const lowerSearchTerm = searchTerm.toLowerCase()
      venues = venues.filter(
        (venue) =>
          venue.Venue?.toLowerCase().includes(lowerSearchTerm) ||
          venue["About/Description"]?.toLowerCase().includes(lowerSearchTerm) ||
          venue.Address?.toLowerCase().includes(lowerSearchTerm),
      )
    }
    return venues
  }, [initialVenues, searchTerm, selectedState])

  const totalPages = Math.ceil(filteredVenues.length / VENUES_PER_PAGE)

  const paginatedVenues = useMemo(() => {
    const startIndex = (currentPage - 1) * VENUES_PER_PAGE
    return filteredVenues.slice(startIndex, startIndex + VENUES_PER_PAGE)
  }, [filteredVenues, currentPage])

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, selectedState])

  // Ensure currentPage is valid after filtering
  useEffect(() => {
    if (currentPage > totalPages && totalPages > 0) {
      setCurrentPage(totalPages)
    } else if (currentPage === 0 && totalPages > 0) {
      setCurrentPage(1)
    } else if (totalPages === 0) {
      setCurrentPage(1) // Or 0 if you prefer to show no page
    }
  }, [totalPages, currentPage])

  if (!mounted) {
    // Optional: Render a loading state or null until mounted to avoid hydration mismatches
    // For this example, we'll render the structure but inputs might not be fully interactive yet.
    // A better approach might be a skeleton loader.
    return (
      <div className="space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 animate-pulse">
          <div className="h-10 bg-gray-700 rounded"></div>
          <div className="h-10 bg-gray-700 rounded"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
          {[...Array(VENUES_PER_PAGE)].map((_, i) => (
            <div key={i} className="h-64 bg-gray-800 rounded-lg"></div>
          ))}
        </div>
        <div className="flex items-center justify-between pt-8 animate-pulse">
          <div className="h-10 w-24 bg-gray-700 rounded"></div>
          <div className="h-6 w-20 bg-gray-700 rounded"></div>
          <div className="h-10 w-24 bg-gray-700 rounded"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {/* Filter Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 p-4 sm:p-6 bg-gray-800/50 rounded-lg border border-gray-700 shadow-lg">
        <div className="relative">
          <Input
            type="text"
            placeholder="Search by name, description, address..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 h-11 bg-gray-700 border-gray-600 text-white placeholder-gray-400 focus:ring-red-500 focus:border-red-500"
            aria-label="Search venues"
          />
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
        </div>
        <div>
          <Select value={selectedState} onValueChange={setSelectedState}>
            <SelectTrigger
              className="w-full h-11 bg-gray-700 border-gray-600 text-white data-[placeholder]:text-gray-400 focus:ring-red-500 focus:border-red-500"
              aria-label="Filter by state"
            >
              <div className="flex items-center">
                <MapPinIcon className="h-5 w-5 mr-2 text-gray-400" />
                <SelectValue placeholder="Filter by State" />
              </div>
            </SelectTrigger>
            <SelectContent className="bg-gray-800 border-gray-700 text-white">
              {availableStates.map((state) => (
                <SelectItem key={state} value={state} className="hover:bg-gray-700 focus:bg-red-600/30">
                  {state === "all" ? "All States" : state}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Venues Grid */}
      {filteredVenues.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 sm:gap-8">
          {paginatedVenues.map((venue, index) => (
            <VenueCard key={`${venue.Venue}-${index}`} venue={venue} />
          ))}
        </div>
      ) : (
        <div className="text-center py-10 col-span-full">
          <Filter className="mx-auto h-12 w-12 text-gray-500" />
          <p className="mt-4 text-xl text-gray-300">No venues match your current filters.</p>
          <p className="text-gray-400">Try adjusting your search or state selection.</p>
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 sm:pt-8 border-t border-gray-700/50 mt-8">
          <Button
            onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
            disabled={currentPage === 1}
            variant="outline"
            className="bg-gray-700 hover:bg-gray-600 border-gray-600 text-white disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Previous
          </Button>
          <span className="text-sm text-gray-400">
            Page {currentPage} of {totalPages}
          </span>
          <Button
            onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
            disabled={currentPage === totalPages}
            variant="outline"
            className="bg-gray-700 hover:bg-gray-600 border-gray-600 text-white disabled:opacity-50"
          >
            Next
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      )}
      {filteredVenues.length > 0 && totalPages <= 1 && (
        <div className="text-center pt-4 text-sm text-gray-500">
          Showing all {filteredVenues.length} matching venues.
        </div>
      )}
    </div>
  )
}
