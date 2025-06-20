import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, ChevronLeft, FileText } from "lucide-react"
import CourseHeader from "@/components/course-header"
import { notFound } from "next/navigation"
import { courses } from "@/lib/courses"

export default function CoursePage({ params }: { params: { courseId: string } }) {
  const course = courses.find((c) => c.id === params.courseId)

  if (!course) {
    notFound()
  }

  return (
    <div className="flex min-h-screen flex-col">
      <CourseHeader />
      <main className="flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl">
          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            <div className="hidden lg:block lg:w-1/4 xl:w-1/5">
              <div className="sticky top-20">
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-base">Course Progress</CardTitle>
                    <CardDescription>Track your learning journey</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span>Progress</span>
                          <span className="font-medium">0%</span>
                        </div>
                        <Progress value={0} />
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-medium">Chapters</h3>
                        <ul className="space-y-1">
                          {course.chapters.map((chapter, index) => (
                            <li key={index}>
                              <Link
                                href={`/courses/${course.id}/chapters/${index + 1}`}
                                className="flex items-center gap-2 text-sm py-1 px-2 rounded-md hover:bg-slate-100 break-words"
                              >
                                <span className="text-gray-500 flex-shrink-0">{index + 1}.</span>
                                <span className="line-clamp-2">{chapter.title}</span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
            <div className="lg:w-3/4 xl:w-4/5">
              <div className="space-y-6">
                <div>
                  <Link
                    href="/courses"
                    className="inline-flex items-center text-sm font-medium text-blue-600 hover:underline mb-2"
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Back to Courses
                  </Link>
                  <h1 className="text-3xl font-bold">{course.title}</h1>
                  <p className="text-gray-500 mt-2">{course.description}</p>
                </div>

                <Card>
                  <CardHeader>
                    <CardTitle>Course Overview</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-medium mb-2">About this Course</h3>
                        <p className="text-gray-500">{course.overview}</p>
                      </div>
                      <div>
                        <h3 className="font-medium mb-2">What You'll Learn</h3>
                        <ul className="space-y-2">
                          {course.learningOutcomes.map((outcome, index) => (
                            <li key={index} className="flex items-start gap-2">
                              <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                              <span>{outcome}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Link href={`/courses/${course.id}/chapters/1`} className="w-full">
                      <Button className="w-full">Start Course</Button>
                    </Link>
                  </CardFooter>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Course Content</CardTitle>
                    <CardDescription>
                      {course.chapters.length} chapters • Approximately {course.chapters.length * 15} minutes
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {course.chapters.map((chapter, index) => (
                        <div key={index} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="flex items-center justify-center w-8 h-8 rounded-full bg-slate-100 text-slate-900 font-medium">
                                {index + 1}
                              </div>
                              <h3 className="font-medium">{chapter.title}</h3>
                            </div>
                            <Link href={`/courses/${course.id}/chapters/${index + 1}`}>
                              <Button variant="ghost" size="sm">
                                <FileText className="h-4 w-4 mr-2" />
                                View
                              </Button>
                            </Link>
                          </div>
                          {chapter.modules && (
                            <div className="mt-2 pl-11">
                              <p className="text-sm text-gray-500">{chapter.modules.length} modules</p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </main>
      <footer className="w-full border-t py-6 sm:py-8 mt-12">
        <div className="container mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-6 lg:px-8 max-w-7xl">
          <p className="text-xs sm:text-sm text-gray-500 text-center sm:text-left">
            © 2025 The Artispreneur Academy. All rights reserved.
          </p>
          <div className="flex gap-4 sm:gap-6">
            <Link href="/terms" className="text-xs sm:text-sm text-gray-500 hover:underline">
              Terms
            </Link>
            <Link href="/privacy" className="text-xs sm:text-sm text-gray-500 hover:underline">
              Privacy
            </Link>
            <Link href="/contact" className="text-xs sm:text-sm text-gray-500 hover:underline">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  )
}
