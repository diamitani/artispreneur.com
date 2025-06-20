import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Input } from "@/components/ui/input"
import {
  FileText,
  Mail,
  User,
  Sparkles,
  Search,
  ArrowRight,
  Star,
  Clock,
  TrendingUp,
  Zap,
  Mic,
  ImageIcon,
  MessageSquare,
  Calendar,
  BarChart2,
  Headphones,
  Music,
  Video,
} from "lucide-react"
import CourseHeader from "@/components/course-header"

// Define tool categories
const categories = [
  { id: "all", label: "All Tools" },
  { id: "content", label: "Content Creation" },
  { id: "legal", label: "Legal & Business" },
  { id: "marketing", label: "Marketing" },
  { id: "audio", label: "Audio & Music" },
  { id: "visual", label: "Visual Media" },
]

// Define all AI tools with enhanced metadata
const allTools = [
  {
    id: "contract-generator",
    title: "Contract Generator",
    description: "Generate professional music industry contracts with AI assistance",
    icon: FileText,
    href: "/ai-tools/contract-generator",
    features: ["Performance agreements", "Recording contracts", "Licensing agreements", "Management contracts"],
    category: "legal",
    popular: true,
    new: false,
    usageCount: 1243,
  },
  {
    id: "email-generator",
    title: "Email Generator",
    description: "Create compelling emails for bookings, collaborations, and networking",
    icon: Mail,
    href: "/ai-tools/email-generator",
    features: ["Booking inquiries", "Collaboration requests", "Press outreach", "Follow-up emails"],
    category: "marketing",
    popular: true,
    new: false,
    usageCount: 987,
  },
  {
    id: "bio-generator",
    title: "Artist Bio Generator",
    description: "Craft professional artist biographies that capture your unique story",
    icon: User,
    href: "/ai-tools/bio-generator",
    features: [
      "Short bios (50-100 words)",
      "Medium bios (150-300 words)",
      "Long bios (400+ words)",
      "Press kit descriptions",
    ],
    category: "content",
    popular: true,
    new: false,
    usageCount: 856,
  },
  {
    id: "social-media-generator",
    title: "Social Media Content Generator",
    description: "Create engaging social media posts to promote your music and events",
    icon: MessageSquare,
    href: "/ai-tools/social-media-generator",
    features: ["Instagram captions", "Twitter posts", "Facebook updates", "Content calendars"],
    category: "marketing",
    popular: false,
    new: true,
    usageCount: 432,
  },
  {
    id: "press-release-generator",
    title: "Press Release Generator",
    description: "Create professional press releases for your music releases and events",
    icon: FileText,
    href: "/ai-tools/press-release-generator",
    features: ["Album releases", "Tour announcements", "Award nominations", "Industry news"],
    category: "content",
    popular: false,
    new: false,
    usageCount: 321,
  },
  {
    id: "lyrics-assistant",
    title: "Lyrics Assistant",
    description: "Get creative help with songwriting and lyrics development",
    icon: Mic,
    href: "/ai-tools/lyrics-assistant",
    features: ["Rhyme suggestions", "Theme development", "Writer's block solutions", "Style adaptation"],
    category: "content",
    popular: false,
    new: true,
    usageCount: 654,
  },
  {
    id: "album-art-generator",
    title: "Album Art Generator",
    description: "Create stunning album covers and artwork with AI",
    icon: ImageIcon,
    href: "/ai-tools/album-art-generator",
    features: ["Custom artwork", "Style matching", "Typography assistance", "Format variations"],
    category: "visual",
    popular: false,
    new: true,
    usageCount: 543,
  },
  {
    id: "tour-planner",
    title: "Tour Planner",
    description: "Plan efficient tour routes and schedules with AI optimization",
    icon: Calendar,
    href: "/ai-tools/tour-planner",
    features: ["Route optimization", "Venue suggestions", "Budget planning", "Schedule management"],
    category: "legal",
    popular: false,
    new: false,
    usageCount: 287,
  },
  {
    id: "music-metadata-optimizer",
    title: "Music Metadata Optimizer",
    description: "Optimize your music metadata for better discoverability on streaming platforms",
    icon: BarChart2,
    href: "/ai-tools/metadata-optimizer",
    features: ["Keyword optimization", "Genre tagging", "Mood analysis", "Streaming platform compliance"],
    category: "marketing",
    popular: false,
    new: false,
    usageCount: 376,
  },
  {
    id: "audio-enhancer",
    title: "Audio Enhancer",
    description: "Enhance the quality of your audio recordings with AI processing",
    icon: Headphones,
    href: "/ai-tools/audio-enhancer",
    features: ["Noise reduction", "EQ balancing", "Clarity enhancement", "Volume normalization"],
    category: "audio",
    popular: false,
    new: true,
    usageCount: 421,
  },
  {
    id: "music-visualizer",
    title: "Music Visualizer",
    description: "Create captivating visual content that responds to your music",
    icon: Video,
    href: "/ai-tools/music-visualizer",
    features: ["Audio-reactive visuals", "Style customization", "Social media formats", "Live performance visuals"],
    category: "visual",
    popular: false,
    new: false,
    usageCount: 312,
  },
  {
    id: "stem-separator",
    title: "Stem Separator",
    description: "Separate your music into individual instrument and vocal stems",
    icon: Music,
    href: "/ai-tools/stem-separator",
    features: ["Vocal isolation", "Instrumental extraction", "Drum separation", "Bass isolation"],
    category: "audio",
    popular: false,
    new: false,
    usageCount: 398,
  },
]

// Featured tools for the hero section
const featuredTools = allTools.filter((tool) => tool.popular).slice(0, 3)

// New tools for the "New Tools" section
const newTools = allTools.filter((tool) => tool.new)

// Popular tools sorted by usage count
const popularTools = [...allTools].sort((a, b) => b.usageCount - a.usageCount).slice(0, 6)

export default function AIToolsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CourseHeader />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="w-full py-12 sm:py-16 md:py-20 lg:py-24 bg-gradient-to-b from-gray-900 to-black">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center justify-center space-y-6 sm:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
                <div className="flex items-center justify-center gap-2 mb-4">
                  <Sparkles className="h-8 w-8 text-red-500" />
                  <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter text-white">
                    AI Tools Suite
                  </h1>
                </div>
                <p className="mx-auto max-w-2xl text-gray-300 text-sm sm:text-base md:text-lg lg:text-xl px-4">
                  Powerful AI-driven tools to streamline your music business operations, create professional content,
                  and accelerate your career
                </p>

                {/* Search Bar */}
                <div className="w-full max-w-md mx-auto mt-8">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="search"
                      placeholder="Search AI tools..."
                      className="w-full bg-gray-800 border-gray-600 text-white placeholder-gray-400 pl-10 pr-4 py-3 shadow-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Featured Tools */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
              {featuredTools.map((tool) => {
                const IconComponent = tool.icon
                return (
                  <Card
                    key={tool.id}
                    className="bg-gray-800 border-gray-700 hover:border-red-500/50 transition-all duration-300 transform hover:-translate-y-1"
                  >
                    <CardHeader>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-600 rounded-lg">
                          <IconComponent className="h-6 w-6 text-white" />
                        </div>
                        <CardTitle className="text-white">{tool.title}</CardTitle>
                      </div>
                      <CardDescription className="text-gray-300">{tool.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <h4 className="text-sm font-medium text-gray-200">Features:</h4>
                        <ul className="space-y-1">
                          {tool.features.map((feature, index) => (
                            <li key={index} className="text-sm text-gray-400 flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-red-500 rounded-full flex-shrink-0" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                    <CardFooter>
                      <Link href={tool.href} className="w-full">
                        <Button className="w-full bg-red-600 hover:bg-red-700 text-white">Launch Tool</Button>
                      </Link>
                    </CardFooter>
                  </Card>
                )
              })}
            </div>
          </div>
        </section>

        {/* All Tools Section with Tabs */}
        <section className="w-full py-12 sm:py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center justify-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-2">Browse All AI Tools</h2>
              <p className="text-gray-400 text-center max-w-2xl">
                Explore our complete collection of AI-powered tools designed specifically for music industry
                professionals
              </p>
            </div>

            <Tabs defaultValue="all" className="w-full">
              <div className="flex justify-center mb-6">
                <div className="overflow-x-auto pb-2 w-full max-w-3xl">
                  <TabsList className="bg-gray-800 border-gray-700 grid grid-cols-3 sm:grid-cols-6">
                    {categories.map((category) => (
                      <TabsTrigger
                        key={category.id}
                        value={category.id}
                        className="data-[state=active]:bg-red-600 data-[state=active]:text-white text-gray-300 text-xs sm:text-sm px-2 sm:px-4"
                      >
                        {category.label}
                      </TabsTrigger>
                    ))}
                  </TabsList>
                </div>
              </div>

              {/* All Tools Tab */}
              <TabsContent value="all">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {allTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} />
                  ))}
                </div>
              </TabsContent>

              {/* Category Tabs */}
              {categories
                .filter((category) => category.id !== "all")
                .map((category) => (
                  <TabsContent key={category.id} value={category.id}>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                      {allTools
                        .filter((tool) => tool.category === category.id)
                        .map((tool) => (
                          <ToolCard key={tool.id} tool={tool} />
                        ))}
                    </div>
                  </TabsContent>
                ))}
            </Tabs>
          </div>
        </section>

        {/* New Tools Section */}
        {newTools.length > 0 && (
          <section className="w-full py-12 sm:py-16 bg-gray-900/50">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <Badge className="bg-green-600 text-white mb-2">New</Badge>
                  <h2 className="text-2xl sm:text-3xl font-bold text-white">Recently Added Tools</h2>
                </div>
                <Button variant="ghost" className="text-red-400 hover:text-red-500">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {newTools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Popular Tools Section */}
        <section className="w-full py-12 sm:py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex items-center justify-between mb-8">
              <div>
                <Badge className="bg-amber-600 text-white mb-2">Popular</Badge>
                <h2 className="text-2xl sm:text-3xl font-bold text-white">Most Used Tools</h2>
              </div>
              <Button variant="ghost" className="text-red-400 hover:text-red-500">
                View All <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {popularTools.map((tool) => (
                <ToolCard key={tool.id} tool={tool} showUsage={true} />
              ))}
            </div>
          </div>
        </section>

        {/* Benefits Section */}
        <section className="w-full py-12 sm:py-16 bg-gradient-to-b from-gray-900 to-black">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="text-center mb-12">
              <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">Why Use Our AI Tools?</h2>
              <p className="text-gray-400 max-w-2xl mx-auto">
                Our AI tools are specifically designed for music industry professionals, saving you time and money while
                delivering professional results.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <Card className="bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-600/20 text-red-500 mx-auto mb-4">
                    <Clock className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white text-center mb-2">Save Time</h3>
                  <p className="text-gray-400 text-center">
                    Automate time-consuming tasks and create professional content in minutes instead of hours.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-600/20 text-red-500 mx-auto mb-4">
                    <TrendingUp className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white text-center mb-2">Grow Faster</h3>
                  <p className="text-gray-400 text-center">
                    Accelerate your career growth with professional-quality materials and strategic planning.
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gray-800 border-gray-700">
                <CardContent className="p-6">
                  <div className="flex items-center justify-center h-12 w-12 rounded-full bg-red-600/20 text-red-500 mx-auto mb-4">
                    <Zap className="h-6 w-6" />
                  </div>
                  <h3 className="text-xl font-semibold text-white text-center mb-2">Stay Independent</h3>
                  <p className="text-gray-400 text-center">
                    Maintain creative control while accessing professional-level tools and resources.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="w-full py-12 sm:py-16 bg-red-600">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl text-center">
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">Ready to Supercharge Your Music Career?</h2>
            <p className="text-white/90 mb-8">
              Join thousands of artists who are already using our AI tools to create professional content, save time,
              and grow their careers.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/signup">
                <Button size="lg" className="bg-white text-red-600 hover:bg-gray-100 w-full sm:w-auto">
                  Start Free Trial
                </Button>
              </Link>
              <Link href="/dashboard">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-white text-white hover:bg-white/20 w-full sm:w-auto"
                >
                  Explore Dashboard
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="w-full border-t border-gray-800 py-6 sm:py-8 bg-black">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-7xl">
          <p className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
            © {new Date().getFullYear()} Artispreneur. All rights reserved.
          </p>
          <div className="flex gap-4 sm:gap-6">
            <Link href="/terms" className="text-xs sm:text-sm text-gray-400 hover:text-white hover:underline">
              Terms
            </Link>
            <Link href="/privacy" className="text-xs sm:text-sm text-gray-400 hover:text-white hover:underline">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}

function ToolCard({ tool, showUsage = false }: { tool: any; showUsage?: boolean }) {
  const IconComponent = tool.icon
  return (
    <Card className="bg-gray-900 border-gray-700 hover:border-red-500/50 transition-all duration-300 transform hover:-translate-y-1 flex flex-col">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gray-800 rounded-lg">
              <IconComponent className="h-5 w-5 text-red-500" />
            </div>
            <CardTitle className="text-white text-lg">{tool.title}</CardTitle>
          </div>
          <div className="flex items-center gap-2">
            {tool.new && <Badge className="bg-green-600 text-white text-xs">New</Badge>}
            {tool.popular && <Badge className="bg-amber-600 text-white text-xs">Popular</Badge>}
          </div>
        </div>
        <CardDescription className="text-gray-400 mt-2">{tool.description}</CardDescription>
      </CardHeader>
      <CardContent className="py-2 flex-grow">
        <div className="flex flex-wrap gap-2">
          {tool.features.slice(0, 2).map((feature: string, index: number) => (
            <Badge key={index} variant="outline" className="bg-gray-800 text-gray-300 border-gray-700">
              {feature}
            </Badge>
          ))}
          {tool.features.length > 2 && (
            <Badge variant="outline" className="bg-gray-800 text-gray-300 border-gray-700">
              +{tool.features.length - 2} more
            </Badge>
          )}
        </div>
        {showUsage && (
          <div className="flex items-center mt-3 text-xs text-gray-500">
            <Star className="h-3 w-3 mr-1 text-amber-500" />
            <span>{tool.usageCount.toLocaleString()} uses</span>
          </div>
        )}
      </CardContent>
      <CardFooter className="pt-2">
        <Link href={tool.href} className="w-full">
          <Button className="w-full bg-red-600 hover:bg-red-700 text-white">Launch Tool</Button>
        </Link>
      </CardFooter>
    </Card>
  )
}
