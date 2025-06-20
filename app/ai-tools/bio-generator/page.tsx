"use client"

import type React from "react"

import { useState, useRef } from "react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, User, Copy, Loader2, Upload, LinkIcon, FileText, Info, X } from "lucide-react"
import CourseHeader from "@/components/course-header"
import { generateStreamContent, isGeminiConfigured, extractTextFromFile } from "@/lib/gemini"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface UploadedContent {
  id: string
  type: "file" | "link" | "text"
  name: string
  content: string
}

export default function BioGeneratorPage() {
  const [artistName, setArtistName] = useState("")
  const [genre, setGenre] = useState("")
  const [bioLength, setBioLength] = useState("")
  const [careerHighlights, setCareerHighlights] = useState("")
  const [musicalStyle, setMusicalStyle] = useState("")
  const [achievements, setAchievements] = useState("")
  const [personalStory, setPersonalStory] = useState("")
  const [tone, setTone] = useState("")
  const [generatedBio, setGeneratedBio] = useState("")
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState("")
  const [uploadedContent, setUploadedContent] = useState<UploadedContent[]>([])
  const [linkInput, setLinkInput] = useState("")
  const [textInput, setTextInput] = useState("")
  const [isProcessingUpload, setIsProcessingUpload] = useState(false)

  const fileInputRef = useRef<HTMLInputElement>(null)

  const bioLengths = [
    { value: "short", label: "Short (50-100 words)" },
    { value: "medium", label: "Medium (150-300 words)" },
    { value: "long", label: "Long (400+ words)" },
    { value: "press-kit", label: "Press Kit Description" },
  ]

  const genres = [
    { value: "pop", label: "Pop" },
    { value: "rock", label: "Rock" },
    { value: "hip-hop", label: "Hip-Hop" },
    { value: "r&b", label: "R&B" },
    { value: "country", label: "Country" },
    { value: "electronic", label: "Electronic" },
    { value: "jazz", label: "Jazz" },
    { value: "folk", label: "Folk" },
    { value: "indie", label: "Indie" },
    { value: "classical", label: "Classical" },
    { value: "alternative", label: "Alternative" },
    { value: "other", label: "Other" },
  ]

  const tones = [
    { value: "professional", label: "Professional" },
    { value: "creative", label: "Creative" },
    { value: "personal", label: "Personal" },
    { value: "edgy", label: "Edgy" },
    { value: "inspirational", label: "Inspirational" },
    { value: "storytelling", label: "Storytelling" },
  ]

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (!files || files.length === 0) return

    setIsProcessingUpload(true)
    setError("")

    try {
      for (const file of Array.from(files)) {
        const content = await extractTextFromFile(file)
        const newContent: UploadedContent = {
          id: Date.now().toString() + Math.random().toString(),
          type: "file",
          name: file.name,
          content: content,
        }
        setUploadedContent((prev) => [...prev, newContent])
      }
    } catch (err) {
      setError("Failed to process uploaded file. Please make sure it's a text file.")
    } finally {
      setIsProcessingUpload(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ""
      }
    }
  }

  const handleAddLink = () => {
    if (!linkInput.trim()) return

    const newContent: UploadedContent = {
      id: Date.now().toString(),
      type: "link",
      name: `Link: ${linkInput}`,
      content: `Reference link: ${linkInput}`,
    }
    setUploadedContent((prev) => [...prev, newContent])
    setLinkInput("")
  }

  const handleAddText = () => {
    if (!textInput.trim()) return

    const newContent: UploadedContent = {
      id: Date.now().toString(),
      type: "text",
      name: `Text content (${textInput.substring(0, 30)}...)`,
      content: textInput,
    }
    setUploadedContent((prev) => [...prev, newContent])
    setTextInput("")
  }

  const removeContent = (id: string) => {
    setUploadedContent((prev) => prev.filter((content) => content.id !== id))
  }

  const generateBio = async () => {
    if (!isGeminiConfigured()) {
      setError("AI service is not configured. Please check your connection and try again.")
      return
    }

    if (!artistName || !genre || !bioLength) {
      setError("Please fill in all required fields (Artist Name, Genre, and Bio Length).")
      return
    }

    setIsGenerating(true)
    setError("")
    setGeneratedBio("") // Clear previous bio before starting

    try {
      const systemContext = `You are a professional music industry bio writer who writes in a natural, conversational style. You create engaging artist biographies that sound authentic and compelling without using any formatting like bold text, bullet points, or headers.

  Write in flowing, natural language that tells the artist's story in an engaging way. Keep paragraphs readable and avoid chunky blocks of text. Use a warm, professional tone that captures the artist's personality and makes readers want to learn more about their music.

  Never use formatting like ** or ## or bullet points. Just write naturally like you're telling someone about this amazing artist you discovered.`

      const wordCountGuidance = {
        short: "50-100 words, concise and impactful",
        medium: "150-300 words, balanced detail and readability",
        long: "400+ words, comprehensive and detailed",
        "press-kit": "200-400 words, professional press kit format",
      }

      const additionalContext =
        uploadedContent.length > 0
          ? `\n\nAdditional reference materials provided:\n${uploadedContent
              .map((content) => `${content.name}:\n${content.content}`)
              .join("\n\n")}`
          : ""

      const prompt = `Write a ${bioLength} artist biography for:

  Artist Name: ${artistName}
  Genre: ${genre}
  Tone: ${tone || "professional"}
  Musical Style: ${musicalStyle}

  Career Highlights: ${careerHighlights}
  Achievements: ${achievements}
  Personal Story/Background: ${personalStory}${additionalContext}

  Create a bio that is ${wordCountGuidance[bioLength as keyof typeof wordCountGuidance]} with a ${tone || "professional"} tone. Write in third person and make it suitable for ${bioLength === "press-kit" ? "press kits and media outlets" : "general promotional use"}.

  Tell their story in a natural, flowing way that captures what makes this artist unique and compelling. If reference materials were provided, weave that information naturally into the narrative. Make it engaging and memorable without using any formatting or bullet points.`

      let fullBioResponse = ""
      for await (const chunk of generateStreamContent(prompt, systemContext)) {
        fullBioResponse += chunk
        setGeneratedBio(fullBioResponse) // Update state incrementally
      }
    } catch (err) {
      setError("Failed to generate bio. Please try again.")
      console.error(err)
    } finally {
      setIsGenerating(false)
    }
  }

  const copyToClipboard = () => {
    navigator.clipboard.writeText(generatedBio)
  }

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CourseHeader />
      <main className="flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl">
          <div className="mb-6">
            <Link
              href="/ai-tools"
              className="inline-flex items-center text-sm font-medium text-blue-400 hover:text-blue-300 hover:underline"
            >
              <ChevronLeft className="h-4 w-4 mr-1" />
              Back to AI Tools
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div>
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 bg-red-600 rounded-lg">
                    <User className="h-6 w-6 text-white" />
                  </div>
                  <div>
                    <h1 className="text-3xl font-bold text-white">Artist Bio Generator</h1>
                    <p className="text-gray-400">
                      Craft professional artist biographies that capture your unique story
                    </p>
                  </div>
                </div>
              </div>

              {/* Instructions Card */}
              <Card className="bg-blue-900/20 border-blue-700">
                <CardHeader>
                  <CardTitle className="text-blue-300 text-sm flex items-center gap-2">
                    <Info className="h-4 w-4" />
                    How to Use This Tool
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-blue-200 space-y-2">
                  <p>
                    <strong>1. Fill in basic info:</strong> Artist name, genre, and desired bio length
                  </p>
                  <p>
                    <strong>2. Add reference materials:</strong> Upload press releases, paste existing bios, or add
                    links to your music/social media
                  </p>
                  <p>
                    <strong>3. Provide context:</strong> Share your story, achievements, and musical style
                  </p>
                  <p>
                    <strong>4. Generate:</strong> Let AI create a professional bio using all your information
                  </p>
                  <p className="text-xs text-blue-300 mt-3">
                    💡 <strong>Tip:</strong> The more information you provide, the more personalized and accurate your
                    bio will be!
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Artist Information</CardTitle>
                  <CardDescription className="text-gray-300">
                    Tell us about yourself to create a compelling biography
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {error && (
                    <Alert className="bg-red-900 border-red-700">
                      <AlertDescription className="text-red-200">{error}</AlertDescription>
                    </Alert>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="artistName" className="text-white">
                      Artist/Band Name *
                    </Label>
                    <Input
                      id="artistName"
                      value={artistName}
                      onChange={(e) => setArtistName(e.target.value)}
                      placeholder="Enter your artist or band name"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="genre" className="text-white">
                        Primary Genre *
                      </Label>
                      <Select value={genre} onValueChange={setGenre}>
                        <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                          <SelectValue placeholder="Select genre" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-600">
                          {genres.map((genreOption) => (
                            <SelectItem key={genreOption.value} value={genreOption.value} className="text-white">
                              {genreOption.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bioLength" className="text-white">
                        Bio Length *
                      </Label>
                      <Select value={bioLength} onValueChange={setBioLength}>
                        <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                          <SelectValue placeholder="Select length" />
                        </SelectTrigger>
                        <SelectContent className="bg-gray-800 border-gray-600">
                          {bioLengths.map((length) => (
                            <SelectItem key={length.value} value={length.value} className="text-white">
                              {length.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="tone" className="text-white">
                      Tone/Style
                    </Label>
                    <Select value={tone} onValueChange={setTone}>
                      <SelectTrigger className="bg-gray-800 border-gray-600 text-white">
                        <SelectValue placeholder="Select tone (default: professional)" />
                      </SelectTrigger>
                      <SelectContent className="bg-gray-800 border-gray-600">
                        {tones.map((toneOption) => (
                          <SelectItem key={toneOption.value} value={toneOption.value} className="text-white">
                            {toneOption.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>

              {/* Reference Materials Card */}
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Reference Materials (Optional)</CardTitle>
                  <CardDescription className="text-gray-300">
                    Upload files, add links, or paste content to enhance your bio
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* File Upload */}
                  <div className="space-y-2">
                    <Label className="text-white">Upload Files</Label>
                    <div className="flex gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept=".txt,.md,text/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <Button
                        onClick={() => fileInputRef.current?.click()}
                        variant="outline"
                        className="border-gray-600 text-gray-300 hover:text-white"
                        disabled={isProcessingUpload}
                      >
                        {isProcessingUpload ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-2" />
                        )}
                        Upload Text Files
                      </Button>
                    </div>
                    <p className="text-xs text-gray-400">
                      Supported: .txt, .md files (press releases, existing bios, etc.)
                    </p>
                  </div>

                  {/* Link Input */}
                  <div className="space-y-2">
                    <Label className="text-white">Add Links</Label>
                    <div className="flex gap-2">
                      <Input
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        placeholder="Paste Spotify, social media, or website links"
                        className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                      />
                      <Button
                        onClick={handleAddLink}
                        variant="outline"
                        className="border-gray-600 text-gray-300 hover:text-white"
                        disabled={!linkInput.trim()}
                      >
                        <LinkIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  {/* Text Input */}
                  <div className="space-y-2">
                    <Label className="text-white">Paste Content</Label>
                    <div className="space-y-2">
                      <Textarea
                        value={textInput}
                        onChange={(e) => setTextInput(e.target.value)}
                        placeholder="Paste existing bio, press release, or any relevant text content..."
                        className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 min-h-[80px]"
                      />
                      <Button
                        onClick={handleAddText}
                        variant="outline"
                        size="sm"
                        className="border-gray-600 text-gray-300 hover:text-white"
                        disabled={!textInput.trim()}
                      >
                        <FileText className="h-4 w-4 mr-2" />
                        Add Text Content
                      </Button>
                    </div>
                  </div>

                  {/* Uploaded Content List */}
                  {uploadedContent.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-white">Added Materials ({uploadedContent.length})</Label>
                      <div className="space-y-2 max-h-32 overflow-y-auto">
                        {uploadedContent.map((content) => (
                          <div key={content.id} className="flex items-center justify-between bg-gray-800 rounded p-2">
                            <div className="flex items-center gap-2 flex-1 min-w-0">
                              {content.type === "file" && <FileText className="h-4 w-4 text-blue-400 flex-shrink-0" />}
                              {content.type === "link" && <LinkIcon className="h-4 w-4 text-green-400 flex-shrink-0" />}
                              {content.type === "text" && (
                                <FileText className="h-4 w-4 text-yellow-400 flex-shrink-0" />
                              )}
                              <span className="text-sm text-gray-300 truncate">{content.name}</span>
                            </div>
                            <Button
                              onClick={() => removeContent(content.id)}
                              variant="ghost"
                              size="sm"
                              className="text-gray-400 hover:text-red-400 p-1"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Additional Info Card */}
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white">Additional Information</CardTitle>
                  <CardDescription className="text-gray-300">
                    Provide more details about your music and career
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="musicalStyle" className="text-white">
                      Musical Style/Sound
                    </Label>
                    <Input
                      id="musicalStyle"
                      value={musicalStyle}
                      onChange={(e) => setMusicalStyle(e.target.value)}
                      placeholder="Describe your musical style, influences, or sound"
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="careerHighlights" className="text-white">
                      Career Highlights
                    </Label>
                    <Textarea
                      id="careerHighlights"
                      value={careerHighlights}
                      onChange={(e) => setCareerHighlights(e.target.value)}
                      placeholder="Notable performances, releases, collaborations, tours, etc."
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 min-h-[80px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="achievements" className="text-white">
                      Awards & Achievements
                    </Label>
                    <Textarea
                      id="achievements"
                      value={achievements}
                      onChange={(e) => setAchievements(e.target.value)}
                      placeholder="Awards, chart positions, streaming milestones, press coverage, etc."
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 min-h-[80px]"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="personalStory" className="text-white">
                      Personal Story/Background
                    </Label>
                    <Textarea
                      id="personalStory"
                      value={personalStory}
                      onChange={(e) => setPersonalStory(e.target.value)}
                      placeholder="Your musical journey, inspiration, background, what drives your music..."
                      className="bg-gray-800 border-gray-600 text-white placeholder-gray-400 min-h-[100px]"
                    />
                  </div>

                  <Button
                    onClick={generateBio}
                    disabled={isGenerating || !artistName || !genre || !bioLength}
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Generating Bio...
                      </>
                    ) : (
                      <>
                        <User className="h-4 w-4 mr-2" />
                        Generate Bio
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-white">Generated Biography</CardTitle>
                      <CardDescription className="text-gray-300">
                        Your AI-generated artist bio will appear here
                      </CardDescription>
                    </div>
                    {generatedBio && (
                      <Button
                        onClick={copyToClipboard}
                        variant="outline"
                        size="sm"
                        className="border-gray-600 text-gray-300 hover:text-white"
                      >
                        <Copy className="h-4 w-4 mr-2" />
                        Copy
                      </Button>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  {generatedBio ? (
                    <div className="bg-gray-800 rounded-lg p-4 max-h-[600px] overflow-y-auto">
                      <div className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed">{generatedBio}</div>
                    </div>
                  ) : (
                    <div className="bg-gray-800 rounded-lg p-8 text-center">
                      <User className="h-12 w-12 text-gray-600 mx-auto mb-4" />
                      <p className="text-gray-400">
                        Fill in your artist information and click "Generate Bio" to create your professional biography.
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>

              <Card className="bg-gray-900 border-gray-700">
                <CardHeader>
                  <CardTitle className="text-white text-sm">Bio Writing Tips</CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="text-xs text-gray-400 space-y-1">
                    <li>• Upload existing press materials for better accuracy</li>
                    <li>• Include links to your music and social media</li>
                    <li>• Focus on what makes you unique as an artist</li>
                    <li>• Include specific achievements and milestones</li>
                    <li>• Tell your story in an engaging way</li>
                    <li>• Keep it current and update regularly</li>
                    <li>• Use third person for professional contexts</li>
                  </ul>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
