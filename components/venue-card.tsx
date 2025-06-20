import type React from "react"
import { MapPin, Phone, Mail, Globe, Facebook } from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import Link from "next/link"

export interface Venue {
  Venue: string
  Address?: string
  Street?: string
  State?: string
  ZIP?: string
  Phone?: string
  Website?: string
  Email?: string
  "About/Description"?: string
  "FB/Website"?: string // Note: CSV header uses '/'
  "Image URL"?: string
  [key: string]: any // To handle any other potential columns
}

interface VenueCardProps {
  venue: Venue
}

const VenueCard: React.FC<VenueCardProps> = ({ venue }) => {
  const fullAddress = [venue.Street, venue.State, venue.ZIP].filter(Boolean).join(", ")

  const formatUrl = (url?: string): string | undefined => {
    if (!url) return undefined
    if (url.startsWith("http://") || url.startsWith("https://")) {
      return url
    }
    return `https://${url}`
  }

  const websiteUrl = formatUrl(venue.Website)
  const facebookUrl = formatUrl(venue["FB/Website"])

  return (
    <Card className="bg-gray-800/70 border-gray-700 hover:border-red-500/50 transition-all duration-300 flex flex-col h-full">
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <CardTitle className="text-xl font-semibold text-red-400 group-hover:text-red-500 transition-colors">
            {venue.Venue || "Unnamed Venue"}
          </CardTitle>
          {/* Placeholder for an image or icon if 'Image URL' was available and used */}
          {/* <Building className="h-8 w-8 text-gray-500" /> */}
        </div>
        {fullAddress && (
          <CardDescription className="text-sm text-gray-400 flex items-center pt-1">
            <MapPin className="h-4 w-4 mr-2 flex-shrink-0" />
            {fullAddress}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex-grow flex flex-col justify-between space-y-3">
        <div className="space-y-2 text-sm">
          {venue.Phone && (
            <div className="flex items-center text-gray-300">
              <Phone className="h-4 w-4 mr-2 flex-shrink-0 text-red-400/80" />
              <a href={`tel:${venue.Phone}`} className="hover:text-red-400 transition-colors">
                {venue.Phone}
              </a>
            </div>
          )}
          {venue.Email && (
            <div className="flex items-center text-gray-300">
              <Mail className="h-4 w-4 mr-2 flex-shrink-0 text-red-400/80" />
              <a href={`mailto:${venue.Email}`} className="hover:text-red-400 transition-colors break-all">
                {venue.Email}
              </a>
            </div>
          )}
          {websiteUrl && (
            <div className="flex items-center text-gray-300">
              <Globe className="h-4 w-4 mr-2 flex-shrink-0 text-red-400/80" />
              <Link
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-red-400 transition-colors break-all"
              >
                Visit Website
              </Link>
            </div>
          )}
          {facebookUrl &&
            websiteUrl !== facebookUrl && ( // Only show if different from main website
              <div className="flex items-center text-gray-300">
                <Facebook className="h-4 w-4 mr-2 flex-shrink-0 text-red-400/80" />
                <Link
                  href={facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-red-400 transition-colors break-all"
                >
                  Facebook Page
                </Link>
              </div>
            )}
          {venue["About/Description"] && (
            <p className="text-xs text-gray-400 pt-2 italic">{venue["About/Description"]}</p>
          )}
        </div>
        {/* Future: Could add badges for venue type, capacity, etc. if data becomes available */}
        {/* <div className="pt-2">
          <Badge variant="outline" className="border-red-500/50 text-red-400">Music Venue</Badge>
        </div> */}
      </CardContent>
    </Card>
  )
}

export default VenueCard
