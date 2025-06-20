import Link from "next/link"
import Image from "next/image"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { GraduationCap, BookOpen, Briefcase } from "lucide-react"
// Remove MobileNav import if CourseHeader handles it, or if it's not used directly here anymore
// import MobileNav from "@/components/mobile-nav"
import CourseHeader from "@/components/course-header" // Import the standardized header

export default function AcademyPage() {
  // navLinks are now handled by CourseHeader, so this local definition can be removed.
  // const navLinks = [
  //   { href: "/academy", label: "Academy" },
  //   { href: "/ai-tools", label: "AI Tools" },
  //   { href: "https://artispreneur.com", label: "Artispreneur.com", external: true },
  //   { href: "https://venues.artispreneur.com", label: "Venue Directory", external: true },
  // ]

  const allCourses = [
    {
      id: "business-setup",
      title: "How to Set Up a Business LLC or C-Corp",
      description: "Learn the legal foundations for your creative business",
      chapters: 7,
    },
    {
      id: "music-catalogue",
      title: "How to Create a Music Catalogue",
      description: "Organize your music for licensing opportunities",
      chapters: 8,
    },
    {
      id: "pro-account",
      title: "How to Add Songs to Your P.R.O. Account/Claim Tracks",
      description: "Ensure you collect royalties for your music",
      chapters: 7,
    },
    {
      id: "copyright-music",
      title: "How To Copyright Your Music",
      description: "Protect your creative works",
      chapters: 7,
    },
    {
      id: "register-ein",
      title: "How to Register an E.I.N.",
      description: "Essential for transforming your artistic passion into a business",
      chapters: 7,
    },
    {
      id: "register-pro",
      title: "How to Register with a Performing Rights Organization",
      description: "Maximize your royalties through P.R.O.s",
      chapters: 7,
    },
    {
      id: "trademark-brand",
      title: "How To: Trademark Your Brand",
      description: "Protect your intellectual property and secure your identity",
      chapters: 7,
    },
    {
      id: "music-licensing",
      title: "Music Licensing – Monetizing Your Music",
      description: "Learn how to license your music for TV, film, and more",
      chapters: 7,
    },
    {
      id: "setup-crm",
      title: "How to Set Up and Integrate a CRM for Your Business",
      description: "Efficiently track sales and generate leads",
      chapters: 8,
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CourseHeader /> {/* Use the standardized header here */}
      {/* The original header definition is removed:
      <header className="sticky top-0 z-50 w-full border-b border-gray-800 bg-black/95 backdrop-blur supports-[backdrop-filter]:bg-black/60">
        ...
      </header> 
      */}
      <main className="flex-1">
        <section className="w-full py-12 sm:py-16 md:py-20 lg:py-24 xl:py-32 bg-gradient-to-b from-gray-900 to-black">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center space-y-6 sm:space-y-8 text-center">
              <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl xl:text-7xl font-bold tracking-tighter text-white leading-tight">
                  Every Artist is <br className="hidden sm:block" />
                  an Entrepreneur.
                </h1>
                <p className="mx-auto max-w-2xl text-gray-300 text-base sm:text-lg md:text-xl lg:text-2xl leading-relaxed px-4">
                  Learn the business of music. Powered by Artispreneur.
                </p>
              </div>
              <div className="pt-2 sm:pt-4">
                <Link href="/courses">
                  <Button
                    size="lg"
                    className="bg-red-600 hover:bg-red-700 text-white px-6 sm:px-8 py-3 sm:py-4 text-base sm:text-lg"
                  >
                    Browse All Courses
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="w-full py-12 sm:py-16 md:py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center justify-center space-y-6 sm:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tighter text-white">
                  Featured Courses
                </h2>
                <p className="mx-auto max-w-2xl text-gray-300 text-sm sm:text-base md:text-lg lg:text-xl px-4">
                  Practical courses designed for artists who want to build sustainable careers
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 mt-8 sm:mt-12">
              {allCourses.slice(0, 3).map((course) => (
                <Card key={course.id} className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">{course.title}</CardTitle>
                    <CardDescription className="text-gray-300">{course.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
                      <BookOpen className="h-4 w-4" />
                      <span>{course.chapters} Chapters</span>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Link href={`/courses/${course.id}`} className="w-full">
                      <Button className="w-full bg-red-600 hover:bg-red-700 text-white">Start Learning</Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full py-12 sm:py-16 md:py-20">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center justify-center space-y-6 sm:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
                <h2 className="text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold tracking-tighter text-white">
                  All Courses
                </h2>
                <p className="mx-auto max-w-2xl text-gray-300 text-sm sm:text-base md:text-lg lg:text-xl px-4">
                  Complete your music business education with our comprehensive course library
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8 mt-8 sm:mt-12">
              {allCourses.map((course) => (
                <Card key={course.id} className="bg-gray-900 border-gray-700">
                  <CardHeader>
                    <CardTitle className="text-white">{course.title}</CardTitle>
                    <CardDescription className="text-gray-300">{course.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
                      <BookOpen className="h-4 w-4" />
                      <span>{course.chapters} Chapters</span>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Link href={`/courses/${course.id}`} className="w-full">
                      <Button className="w-full bg-red-600 hover:bg-red-700 text-white">Start Learning</Button>
                    </Link>
                  </CardFooter>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="w-full py-8 md:py-12 bg-gray-900">
          <div className="container px-4 md:px-6 max-w-7xl mx-auto">
            <div className="flex flex-col items-center justify-center space-y-4 text-center">
              <div className="space-y-2">
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tighter sm:text-4xl text-white">
                  Why Choose The Artispreneur Academy
                </h2>
                <p className="mx-auto max-w-[700px] text-gray-300 text-sm sm:text-base md:text-xl">
                  We focus on the business side of being an artist so you can focus on creating
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-6">
              <div className="flex flex-col items-center space-y-2 border border-gray-700 rounded-lg p-6 bg-black">
                <div className="p-2 bg-red-100 rounded-full">
                  <GraduationCap className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-white">Expert-Led Courses</h3>
                <p className="text-center text-gray-300">
                  Learn from industry professionals with real-world experience in the business of art
                </p>
              </div>
              <div className="flex flex-col items-center space-y-2 border border-gray-700 rounded-lg p-6 bg-black">
                <div className="p-2 bg-red-100 rounded-full">
                  <BookOpen className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-white">Practical Knowledge</h3>
                <p className="text-center text-gray-300">
                  Step-by-step guides and actionable advice you can implement immediately
                </p>
              </div>
              <div className="flex flex-col items-center space-y-2 border border-gray-700 rounded-lg p-6 bg-black">
                <div className="p-2 bg-red-100 rounded-full">
                  <Briefcase className="h-6 w-6 text-red-600" />
                </div>
                <h3 className="text-xl font-bold text-white">Business Focus</h3>
                <p className="text-center text-gray-300">
                  Specialized content on the business aspects of creative careers
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="w-full border-t border-gray-800 py-6 sm:py-8 bg-black">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-7xl">
          <div className="flex items-center gap-2 sm:gap-3">
            <Image
              src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/artispreneur%20logo-kmQC9gWJCCLbCwclwRQC3SqDtOLZes.png"
              alt="Artispreneur Academy Logo"
              width={30}
              height={30}
              className="w-6 h-6 sm:w-8 sm:h-8 flex-shrink-0"
            />
            <p className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
              © {new Date().getFullYear()} The Artispreneur Academy. All rights reserved.
            </p>
          </div>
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
