import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ArrowRight,
  Users,
  Mic2,
  FileText,
  Briefcase,
  Sparkles,
  Mail,
  BookOpen,
  Star,
  CheckCircle,
  TrendingUp,
  Shield,
  Zap,
  Target,
  User,
  Music,
} from "lucide-react"
import CourseHeader from "@/components/course-header"
import AgencyContactForm from "@/components/agency-contact-form"

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+/, "")
    .replace(/-+$/, "")

// Platform statistics for social proof
const platformStats = [
  { number: "2,000+", label: "Industry Contacts", icon: Users },
  { number: "50+", label: "AI-Generated Tools", icon: Sparkles },
  { number: "100+", label: "Course Modules", icon: BookOpen },
  { number: "95%", label: "User Satisfaction", icon: Star },
]

// Key platform benefits
const platformBenefits = [
  {
    icon: Sparkles,
    title: "AI-Powered Automation",
    description: "Leverage cutting-edge AI to streamline workflows and create professional content in minutes.",
    features: ["Contract Generation", "Email Writing", "Bio Creation", "Content Optimization"],
  },
  {
    icon: Music,
    title: "Publishing Studio",
    description: "Navigate the complex world of music publishing with step-by-step guidance and checklists.",
    features: ["PRO Registration", "Copyright Protection", "Royalty Collection", "Publishing Admin"],
  },
  {
    icon: BookOpen,
    title: "Expert Education",
    description: "Master the music business with courses designed by industry professionals and successful artists.",
    features: ["Business Fundamentals", "Legal Guidance", "Marketing Strategies", "Industry Insights"],
  },
  {
    icon: Briefcase,
    title: "Professional Services",
    description: "Access our agency team for hands-on support when you need expert assistance.",
    features: ["Custom EPK Design", "Campaign Management", "Publishing Admin", "Booking Services"],
  },
]

// Featured AI tools with enhanced descriptions
const featuredAiTools = [
  {
    icon: FileText,
    title: "Smart Contract Generator",
    description: "Create legally sound music industry contracts in minutes, not hours.",
    benefits: ["Save $500+ in legal fees", "Industry-standard templates", "Instant customization"],
    href: "/ai-tools/contract-generator",
    popular: true,
  },
  {
    icon: Mail,
    title: "AI Email Assistant",
    description: "Craft compelling outreach emails that get responses from industry professionals.",
    benefits: ["Higher response rates", "Professional tone", "Personalized messaging"],
    href: "/ai-tools/email-generator",
    popular: false,
  },
  {
    icon: Users,
    title: "Bio & EPK Writer",
    description: "Generate captivating artist bios and press materials that tell your unique story.",
    benefits: ["Professional presentation", "SEO optimized", "Multiple formats"],
    href: "/ai-tools/bio-generator",
    popular: false,
  },
]

// Process steps
const processSteps = [
  {
    step: "01",
    title: "Explore Our Tools",
    description: "Browse our comprehensive suite of AI-powered tools and resources.",
    icon: Target,
  },
  {
    step: "02",
    title: "Create Content",
    description: "Use our AI tools to create professional contracts, bios, and marketing materials.",
    icon: User,
  },
  {
    step: "03",
    title: "Learn & Grow",
    description: "Access courses, connect with industry contacts, and expand your knowledge.",
    icon: TrendingUp,
  },
  {
    step: "04",
    title: "Scale Your Career",
    description: "Leverage our agency services and advanced tools as you grow.",
    icon: Zap,
  },
]

export default function ArtispreneurHomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-black text-gray-100">
      <CourseHeader />

      <main className="flex-1">
        {/* Enhanced Hero Section */}
        <section className="relative w-full py-20 sm:py-24 md:py-32 lg:py-40 overflow-hidden">
          {/* Background Elements */}
          <div className="absolute inset-0 bg-gradient-to-br from-black via-gray-900 to-black"></div>
          <div className="absolute inset-0 bg-[url('/placeholder.svg?height=800&width=1200&text=Music+Notes+Pattern')] opacity-5"></div>

          <div className="container relative z-10 mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Hero Content */}
              <div className="text-center lg:text-left">
                <Badge variant="secondary" className="bg-red-600/20 text-red-400 border-red-500/30 mb-6">
                  <Sparkles className="h-4 w-4 mr-2" />
                  The Complete Artist Platform
                </Badge>

                <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold tracking-tight text-white leading-tight mb-6">
                  Turn Your
                  <span className="block text-red-500">Music Into</span>
                  <span className="block">A Business</span>
                </h1>

                <p className="text-xl sm:text-2xl text-gray-300 leading-relaxed mb-8 max-w-2xl mx-auto lg:mx-0">
                  The all-in-one platform that gives you the tools, knowledge, and support to build a thriving music
                  career.
                </p>

                {/* CTA Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 mb-12 justify-center lg:justify-start">
                  <Link href="/ai-tools">
                    <Button
                      size="lg"
                      className="bg-red-600 hover:bg-red-700 text-white px-8 py-4 text-lg w-full sm:w-auto group"
                    >
                      <Sparkles className="mr-2 h-5 w-5" />
                      Try AI Tools
                      <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                    </Button>
                  </Link>
                  <Link href="/courses">
                    <Button
                      size="lg"
                      variant="outline"
                      className="border-gray-600 text-gray-300 hover:bg-gray-800 px-8 py-4 text-lg w-full sm:w-auto group"
                    >
                      <BookOpen className="mr-2 h-5 w-5" />
                      Browse Courses
                    </Button>
                  </Link>
                </div>

                {/* Trust Indicators */}
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-6 text-sm text-gray-400">
                  <div className="flex items-center">
                    <CheckCircle className="h-4 w-4 text-green-500 mr-2" />
                    Free to explore
                  </div>
                  <div className="flex items-center">
                    <Shield className="h-4 w-4 text-blue-500 mr-2" />
                    Secure & private
                  </div>
                  <div className="flex items-center">
                    <Star className="h-4 w-4 text-yellow-500 mr-2" />
                    4.9/5 user rating
                  </div>
                </div>
              </div>

              {/* Hero Visual - YouTube Embed */}
              <div className="relative aspect-video w-full max-w-2xl mx-auto lg:mx-0 rounded-2xl overflow-hidden shadow-2xl border border-gray-700">
                <iframe
                  className="absolute top-0 left-0 w-full h-full"
                  src="https://www.youtube.com/embed/fPre7sY1m2o"
                  title="Artispreneur | Art Means Business"
                  frameBorder="0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                ></iframe>
              </div>
            </div>
          </div>
        </section>

        {/* Platform Benefits Section */}
        <section className="py-20 bg-gray-900/50">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
                Everything You Need to Navigate the Music Industry
              </h2>
              <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                Stop juggling multiple tools and services. Artispreneur brings together everything you need to succeed
                as an artist entrepreneur.
              </p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
              {platformBenefits.map((benefit, index) => (
                <Card
                  key={index}
                  className="bg-gray-800 border-gray-700 hover:border-red-500/50 transition-all duration-300"
                >
                  <CardHeader>
                    <div className="flex items-center mb-4">
                      <div className="bg-red-500/20 p-3 rounded-lg mr-4">
                        <benefit.icon className="h-6 w-6 text-red-400" />
                      </div>
                      <CardTitle className="text-white text-lg">{benefit.title}</CardTitle>
                    </div>
                    <CardDescription className="text-gray-300 text-sm">{benefit.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {benefit.features.map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-center text-xs text-gray-400">
                          <CheckCircle className="h-3 w-3 text-green-500 mr-2 flex-shrink-0" />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* AI Tools Showcase */}
        <section className="py-20 bg-black">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="text-center mb-16">
              <Badge variant="secondary" className="bg-red-600/20 text-red-400 border-red-500/30 mb-4">
                <Sparkles className="h-4 w-4 mr-2" />
                AI-Powered Tools
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Work Smarter, Not Harder</h2>
              <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                Our AI tools handle the tedious tasks so you can focus on what matters most – creating amazing music.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-8">
              {featuredAiTools.map((tool, index) => (
                <Card
                  key={index}
                  className={`bg-gray-900 border-gray-700 hover:border-red-500/50 transition-all duration-300 relative ${tool.popular ? "ring-2 ring-red-500/50" : ""}`}
                >
                  {tool.popular && (
                    <Badge className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-red-600 text-white">
                      Most Popular
                    </Badge>
                  )}
                  <CardHeader>
                    <div className="flex items-center mb-4">
                      <div className="bg-red-500/20 p-3 rounded-lg mr-4">
                        <tool.icon className="h-6 w-6 text-red-400" />
                      </div>
                      <CardTitle className="text-white">{tool.title}</CardTitle>
                    </div>
                    <CardDescription className="text-gray-300 text-base">{tool.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2 mb-6">
                      {tool.benefits.map((benefit, benefitIndex) => (
                        <li key={benefitIndex} className="flex items-center text-sm text-gray-400">
                          <CheckCircle className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                    <Link href={tool.href}>
                      <Button className="w-full bg-red-600 hover:bg-red-700 text-white">
                        Try It Now
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="text-center mt-12">
              <Link href="/ai-tools">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-red-500 text-red-500 hover:bg-red-500 hover:text-white"
                >
                  Explore All AI Tools
                  <Sparkles className="ml-2 h-5 w-5" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* How It Works Section */}
        <section className="py-20 bg-gray-900/30">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="text-center mb-16">
              <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Your Path to Success</h2>
              <p className="text-xl text-gray-400 max-w-3xl mx-auto">
                Follow our proven process to transform your music passion into a sustainable business.
              </p>
            </div>

            <div className="grid md:grid-cols-4 gap-8">
              {processSteps.map((step, index) => (
                <div key={index} className="text-center relative">
                  {index < processSteps.length - 1 && (
                    <div className="hidden md:block absolute top-12 left-full w-full h-0.5 bg-gradient-to-r from-red-500 to-transparent transform translate-x-4"></div>
                  )}
                  <div className="bg-red-500/20 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6 relative">
                    <step.icon className="h-8 w-8 text-red-400" />
                    <div className="absolute -top-2 -right-2 bg-red-600 text-white text-sm font-bold w-8 h-8 rounded-full flex items-center justify-center">
                      {step.step}
                    </div>
                  </div>
                  <h3 className="text-xl font-semibold text-white mb-3">{step.title}</h3>
                  <p className="text-gray-400">{step.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-20 bg-gradient-to-r from-red-600 to-red-700">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-4xl text-center">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-6">Ready to Transform Your Music Career?</h2>
            <p className="text-xl text-red-100 mb-8 max-w-2xl mx-auto">
              Start using our powerful AI tools and resources to build a sustainable, successful music career.
            </p>
            <div className="flex justify-center">
              <Link href="/ai-tools">
                <Button
                  size="lg"
                  className="bg-white text-red-600 hover:bg-gray-100 px-8 py-4 text-lg w-full sm:w-auto group"
                >
                  <Sparkles className="mr-2 h-5 w-5" />
                  Start Using AI Tools
                  <ArrowRight className="ml-2 h-5 w-5 group-hover:translate-x-1 transition-transform" />
                </Button>
              </Link>
            </div>
            <p className="text-sm text-red-200 mt-4">
              Free to explore • No registration required • Professional support available
            </p>
          </div>
        </section>

        {/* Contact Form Section */}
        <section className="py-20 bg-gray-900/50">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-3xl text-center">
            <Mic2 className="h-12 w-12 text-red-500 mx-auto mb-6" />
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Have Questions? Let's Talk</h2>
            <p className="text-lg text-gray-400 mb-10">
              Whether you're interested in our platform features or need personalized guidance, we're here to help you
              succeed.
            </p>
            <div className="max-w-xl mx-auto">
              <AgencyContactForm />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-gray-800 py-12 bg-black">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
          <div className="grid md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-3 mb-4">
                <Image
                  src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/artispreneur%20logo-kmQC9gWJCCLbCwclwRQC3SqDtOLZes.png"
                  alt="Artispreneur Logo"
                  width={40}
                  height={40}
                  className="h-10 w-10"
                />
                <span className="text-xl font-bold text-white">Artispreneur</span>
              </div>
              <p className="text-gray-400 mb-4 max-w-md">
                The all-in-one platform that empowers artists to build sustainable, successful music careers through AI
                tools, education, and professional services.
              </p>
              <div className="flex gap-4">
                {platformStats.slice(0, 2).map((stat, index) => (
                  <div key={index} className="text-center">
                    <div className="text-2xl font-bold text-red-500">{stat.number}</div>
                    <div className="text-xs text-gray-500">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-4">Platform</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <Link href="/ai-tools" className="hover:text-red-500 transition-colors">
                    AI Tools
                  </Link>
                </li>
                <li>
                  <Link href="/courses" className="hover:text-red-500 transition-colors">
                    Courses
                  </Link>
                </li>
                <li>
                  <Link href="/directories/venues" className="hover:text-red-500 transition-colors">
                    Venues
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-4">Support</h3>
              <ul className="space-y-2 text-sm text-gray-400">
                <li>
                  <Link href="/agency-services" className="hover:text-red-500 transition-colors">
                    Agency Services
                  </Link>
                </li>
                <li>
                  <Link href="/terms" className="hover:text-red-500 transition-colors">
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link href="/privacy" className="hover:text-red-500 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-red-500 transition-colors">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-800 pt-8 flex flex-col md:flex-row items-center justify-between">
            <p className="text-sm text-gray-400 mb-4 md:mb-0">
              © {new Date().getFullYear()} Artispreneur. All rights reserved. Empowering artists worldwide.
            </p>
            <div className="flex items-center gap-4 text-sm text-gray-400">
              <span className="flex items-center">
                <Shield className="h-4 w-4 mr-1" />
                Secure Platform
              </span>
              <span className="flex items-center">
                <Star className="h-4 w-4 mr-1 text-yellow-500" />
                4.9/5 Rating
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
