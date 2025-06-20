"use client"

import { useState } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { createClient } from "@/lib/supabase/client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Loader2, Save, Trash2, ExternalLink } from "lucide-react"
import { Badge } from "@/components/ui/badge"

const profileSchema = z.object({
  artist_name: z.string().min(1, "Artist name is required"),
  genre: z.string().optional(),
  location: z.string().optional(),
  tagline: z.string().max(100, "Tagline must be 100 characters or less").optional(),
  biography: z.string().max(2000, "Biography must be 2000 characters or less").optional(),
  contact_email: z.string().email("Invalid email address").optional().or(z.literal("")),
  website_url: z.string().url("Invalid URL").optional().or(z.literal("")),
  social_links: z.record(z.string()).optional(),
})

type ProfileFormData = z.infer<typeof profileSchema>

const genres = [
  "Pop",
  "Rock",
  "Hip Hop",
  "R&B",
  "Country",
  "Electronic",
  "Jazz",
  "Classical",
  "Folk",
  "Reggae",
  "Blues",
  "Punk",
  "Metal",
  "Alternative",
  "Indie",
  "Soul",
  "Funk",
  "Gospel",
  "Latin",
  "World",
  "Experimental",
  "Other",
]

const socialPlatforms = [
  { key: "instagram", label: "Instagram", placeholder: "https://instagram.com/yourusername" },
  { key: "twitter", label: "Twitter", placeholder: "https://twitter.com/yourusername" },
  { key: "facebook", label: "Facebook", placeholder: "https://facebook.com/yourpage" },
  { key: "youtube", label: "YouTube", placeholder: "https://youtube.com/yourchannel" },
  { key: "tiktok", label: "TikTok", placeholder: "https://tiktok.com/@yourusername" },
  { key: "spotify", label: "Spotify", placeholder: "https://open.spotify.com/artist/..." },
  { key: "apple_music", label: "Apple Music", placeholder: "https://music.apple.com/artist/..." },
  { key: "soundcloud", label: "SoundCloud", placeholder: "https://soundcloud.com/yourusername" },
  { key: "bandcamp", label: "Bandcamp", placeholder: "https://yourusername.bandcamp.com" },
  { key: "linkedin", label: "LinkedIn", placeholder: "https://linkedin.com/in/yourusername" },
]

export default function ProfileForm({ user, profile }: { user: any; profile: any }) {
  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [socialLinks, setSocialLinks] = useState<Record<string, string>>(profile?.social_links || {})

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ProfileFormData>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      artist_name: profile?.artist_name || "",
      genre: profile?.genre || "",
      location: profile?.location || "",
      tagline: profile?.tagline || "",
      biography: profile?.biography || "",
      contact_email: profile?.contact_email || user?.email || "",
      website_url: profile?.website_url || "",
      social_links: profile?.social_links || {},
    },
  })

  const biography = watch("biography")
  const tagline = watch("tagline")

  const onSubmit = async (data: ProfileFormData) => {
    setIsLoading(true)
    setMessage(null)

    try {
      const supabase = createClient()

      const updateData = {
        ...data,
        social_links: socialLinks,
        updated_at: new Date().toISOString(),
      }

      const { error } = await supabase.from("profiles").upsert({
        id: user.id,
        ...updateData,
      })

      if (error) throw error

      setMessage({ type: "success", text: "Profile updated successfully!" })
    } catch (error) {
      console.error("Error updating profile:", error)
      setMessage({ type: "error", text: "Failed to update profile. Please try again." })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSocialLinkChange = (platform: string, value: string) => {
    setSocialLinks((prev) => ({
      ...prev,
      [platform]: value,
    }))
  }

  const removeSocialLink = (platform: string) => {
    setSocialLinks((prev) => {
      const updated = { ...prev }
      delete updated[platform]
      return updated
    })
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
      {message && (
        <Alert className={message.type === "success" ? "border-green-500" : "border-red-500"}>
          <AlertDescription className={message.type === "success" ? "text-green-400" : "text-red-400"}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">Basic Information</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="artist_name" className="text-gray-300">
              Artist Name *
            </Label>
            <Input
              id="artist_name"
              {...register("artist_name")}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="Your stage name or band name"
            />
            {errors.artist_name && <p className="text-red-400 text-sm mt-1">{errors.artist_name.message}</p>}
          </div>

          <div>
            <Label htmlFor="genre" className="text-gray-300">
              Primary Genre
            </Label>
            <Select onValueChange={(value) => setValue("genre", value)} defaultValue={profile?.genre}>
              <SelectTrigger className="bg-gray-800 border-gray-700 text-white">
                <SelectValue placeholder="Select your primary genre" />
              </SelectTrigger>
              <SelectContent className="bg-gray-800 border-gray-700">
                {genres.map((genre) => (
                  <SelectItem key={genre} value={genre.toLowerCase()} className="text-white">
                    {genre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="location" className="text-gray-300">
              Location
            </Label>
            <Input
              id="location"
              {...register("location")}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="City, State/Country"
            />
          </div>

          <div>
            <Label htmlFor="contact_email" className="text-gray-300">
              Contact Email
            </Label>
            <Input
              id="contact_email"
              type="email"
              {...register("contact_email")}
              className="bg-gray-800 border-gray-700 text-white"
              placeholder="your@email.com"
            />
            {errors.contact_email && <p className="text-red-400 text-sm mt-1">{errors.contact_email.message}</p>}
          </div>
        </div>

        <div>
          <Label htmlFor="website_url" className="text-gray-300">
            Website URL
          </Label>
          <Input
            id="website_url"
            {...register("website_url")}
            className="bg-gray-800 border-gray-700 text-white"
            placeholder="https://yourwebsite.com"
          />
          {errors.website_url && <p className="text-red-400 text-sm mt-1">{errors.website_url.message}</p>}
        </div>
      </div>

      <Separator className="bg-gray-700" />

      {/* Artist Description */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-white">Artist Description</h3>

        <div>
          <Label htmlFor="tagline" className="text-gray-300">
            Tagline
          </Label>
          <Input
            id="tagline"
            {...register("tagline")}
            className="bg-gray-800 border-gray-700 text-white"
            placeholder="A short, catchy description of your music"
            maxLength={100}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.tagline && <p className="text-red-400 text-sm">{errors.tagline.message}</p>}
            <p className="text-gray-500 text-sm ml-auto">{tagline?.length || 0}/100 characters</p>
          </div>
        </div>

        <div>
          <Label htmlFor="biography" className="text-gray-300">
            Biography
          </Label>
          <Textarea
            id="biography"
            {...register("biography")}
            className="bg-gray-800 border-gray-700 text-white min-h-[120px]"
            placeholder="Tell your story... Include your musical journey, influences, achievements, and what makes you unique."
            maxLength={2000}
          />
          <div className="flex justify-between items-center mt-1">
            {errors.biography && <p className="text-red-400 text-sm">{errors.biography.message}</p>}
            <p className="text-gray-500 text-sm ml-auto">{biography?.length || 0}/2000 characters</p>
          </div>
        </div>
      </div>

      <Separator className="bg-gray-700" />

      {/* Social Media Links */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Social Media & Streaming</h3>
          <Badge variant="outline" className="text-gray-400 border-gray-600">
            {Object.keys(socialLinks).length} connected
          </Badge>
        </div>

        <div className="space-y-3">
          {socialPlatforms.map((platform) => (
            <div key={platform.key} className="flex items-center gap-3">
              <div className="w-24 flex-shrink-0">
                <Label className="text-gray-300 text-sm">{platform.label}</Label>
              </div>
              <div className="flex-1">
                <Input
                  value={socialLinks[platform.key] || ""}
                  onChange={(e) => handleSocialLinkChange(platform.key, e.target.value)}
                  className="bg-gray-800 border-gray-700 text-white"
                  placeholder={platform.placeholder}
                />
              </div>
              <div className="flex items-center gap-2">
                {socialLinks[platform.key] && (
                  <>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => window.open(socialLinks[platform.key], "_blank")}
                      className="text-gray-400 hover:text-white p-2"
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSocialLink(platform.key)}
                      className="text-red-400 hover:text-red-300 p-2"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <Separator className="bg-gray-700" />

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button type="submit" disabled={isLoading} className="bg-red-600 hover:bg-red-700 text-white">
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="mr-2 h-4 w-4" />
              Save Profile
            </>
          )}
        </Button>
      </div>
    </form>
  )
}
