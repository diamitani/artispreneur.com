import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BookOpen, Search } from "lucide-react"
import CourseHeader from "@/components/course-header"

export default function CoursesPage() {
  const courses = [
    {
      id: "business-setup",
      title: "How to Set Up a Business LLC or C-Corp",
      description: "Learn the legal foundations for your creative business",
      chapters: 7,
      category: "business",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "music-catalogue",
      title: "How to Create a Music Catalogue",
      description: "Organize your music for licensing opportunities",
      chapters: 8,
      category: "music",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "pro-account",
      title: "How to Add Songs to Your P.R.O. Account/Claim Tracks",
      description: "Ensure you collect royalties for your music",
      chapters: 7,
      category: "music",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "copyright-music",
      title: "How To Copyright Your Music",
      description: "Protect your creative works",
      chapters: 7,
      category: "legal",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "register-ein",
      title: "How to Register an E.I.N.",
      description: "Essential for transforming your artistic passion into a business",
      chapters: 7,
      category: "business",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "register-pro",
      title: "How to Register with a Performing Rights Organization",
      description: "Maximize your royalties through P.R.O.s",
      chapters: 7,
      category: "music",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "trademark-brand",
      title: "How To: Trademark Your Brand",
      description: "Protect your intellectual property and secure your identity",
      chapters: 7,
      category: "legal",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "music-licensing",
      title: "Music Licensing – Monetizing Your Music",
      description: "Learn how to license your music for TV, film, and more",
      chapters: 7,
      category: "music",
      image: "/placeholder.svg?height=100&width=200",
    },
    {
      id: "setup-crm",
      title: "How to Set Up and Integrate a CRM for Your Business",
      description: "Efficiently track sales and generate leads",
      chapters: 8,
      category: "business",
      image: "/placeholder.svg?height=100&width=200",
    },
  ]

  return (
    <div className="flex min-h-screen flex-col bg-black text-white">
      <CourseHeader />
      <main className="flex-1">
        <section className="w-full py-12 sm:py-16 md:py-20 lg:py-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 max-w-7xl">
            <div className="flex flex-col items-center justify-center space-y-6 sm:space-y-8 text-center">
              <div className="space-y-3 sm:space-y-4 max-w-4xl mx-auto">
                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold tracking-tighter text-white">
                  Our Courses
                </h1>
                <p className="mx-auto max-w-2xl text-gray-300 text-sm sm:text-base md:text-lg lg:text-xl px-4">
                  Practical courses designed to help artists build sustainable careers
                </p>
              </div>
              <div className="w-full max-w-md mx-auto">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="search"
                    placeholder="Search courses..."
                    className="w-full bg-gray-800 border-gray-600 text-white placeholder-gray-400 pl-10 pr-4 py-3 shadow-none"
                  />
                </div>
              </div>
            </div>

            <div className="mt-8 sm:mt-12">
              <Tabs defaultValue="all" className="w-full">
                <div className="flex justify-center mb-6 sm:mb-8">
                  <div className="overflow-x-auto pb-2 w-full max-w-2xl">
                    <TabsList className="inline-flex w-full sm:w-auto bg-gray-800 border-gray-700 grid grid-cols-4 sm:flex">
                      <TabsTrigger
                        value="all"
                        className="data-[state=active]:bg-red-600 data-[state=active]:text-white text-gray-300 text-xs sm:text-sm px-2 sm:px-4"
                      >
                        All
                      </TabsTrigger>
                      <TabsTrigger
                        value="business"
                        className="data-[state=active]:bg-red-600 data-[state=active]:text-white text-gray-300 text-xs sm:text-sm px-2 sm:px-4"
                      >
                        Business
                      </TabsTrigger>
                      <TabsTrigger
                        value="music"
                        className="data-[state=active]:bg-red-600 data-[state=active]:text-white text-gray-300 text-xs sm:text-sm px-2 sm:px-4"
                      >
                        Music
                      </TabsTrigger>
                      <TabsTrigger
                        value="legal"
                        className="data-[state=active]:bg-red-600 data-[state=active]:text-white text-gray-300 text-xs sm:text-sm px-2 sm:px-4"
                      >
                        Legal
                      </TabsTrigger>
                    </TabsList>
                  </div>
                </div>

                <TabsContent value="all">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                    {courses.map((course) => (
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
                </TabsContent>
                <TabsContent value="business">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                    {courses
                      .filter((course) => course.category === "business")
                      .map((course) => (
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
                </TabsContent>
                <TabsContent value="music">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                    {courses
                      .filter((course) => course.category === "music")
                      .map((course) => (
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
                </TabsContent>
                <TabsContent value="legal">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
                    {courses
                      .filter((course) => course.category === "legal")
                      .map((course) => (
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
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </section>
      </main>
      <footer className="w-full border-t border-gray-800 py-6 sm:py-8 bg-black">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-7xl">
          <p className="text-xs sm:text-sm text-gray-400 text-center sm:text-left">
            © 2025 The Artispreneur Academy. All rights reserved.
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
