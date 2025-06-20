import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ChevronLeft, ChevronRight, Menu } from "lucide-react"
import CourseHeader from "@/components/course-header"
import { notFound } from "next/navigation"
import { courses } from "@/lib/courses"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"

export default function ChapterPage({
  params,
}: {
  params: { courseId: string; chapterId: string }
}) {
  const course = courses.find((c) => c.id === params.courseId)

  if (!course) {
    notFound()
  }

  const chapterIndex = Number.parseInt(params.chapterId) - 1
  const chapter = course.chapters[chapterIndex]

  if (!chapter) {
    notFound()
  }

  const nextChapter = course.chapters[chapterIndex + 1]
  const prevChapter = course.chapters[chapterIndex - 1]

  return (
    <div className="flex min-h-screen flex-col">
      <CourseHeader />
      <main className="flex-1">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-6 max-w-7xl">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Link
                href={`/courses/${course.id}`}
                className="inline-flex items-center text-sm font-medium text-blue-600 hover:underline"
              >
                <ChevronLeft className="h-4 w-4 mr-1" />
                Back to Course
              </Link>
            </div>
            <div className="lg:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon">
                    <Menu className="h-4 w-4" />
                    <span className="sr-only">Toggle navigation</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[300px] sm:w-[400px]">
                  <div className="space-y-4 py-4">
                    <h3 className="text-lg font-medium">Chapters</h3>
                    <ul className="space-y-2">
                      {course.chapters.map((ch, index) => (
                        <li key={index}>
                          <Link
                            href={`/courses/${course.id}/chapters/${index + 1}`}
                            className={`flex items-center gap-2 text-sm py-2 px-3 rounded-md hover:bg-slate-100 ${
                              index === chapterIndex ? "bg-slate-100 font-medium" : ""
                            }`}
                          >
                            <span className="text-gray-500 flex-shrink-0">{index + 1}.</span>
                            <span className="break-words">{ch.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
            <div className="hidden lg:block lg:w-1/4 xl:w-1/5">
              <div className="sticky top-20">
                <Card>
                  <CardHeader className="py-3">
                    <CardTitle className="text-base">Course Content</CardTitle>
                  </CardHeader>
                  <CardContent className="py-0">
                    <ul className="space-y-1">
                      {course.chapters.map((ch, index) => (
                        <li key={index}>
                          <Link
                            href={`/courses/${course.id}/chapters/${index + 1}`}
                            className={`flex items-center gap-2 text-sm py-2 px-2 rounded-md hover:bg-slate-100 break-words ${
                              index === chapterIndex ? "bg-slate-100 font-medium" : ""
                            }`}
                          >
                            <span className="text-gray-500 flex-shrink-0">{index + 1}.</span>
                            <span className="line-clamp-2">{ch.title}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            </div>
            <div className="lg:w-3/4 xl:w-4/5">
              <Card className="mb-6">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-gray-500">
                        Chapter {chapterIndex + 1} of {course.chapters.length}
                      </p>
                      <CardTitle className="text-2xl mt-1">{chapter.title}</CardTitle>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="prose max-w-none">
                    {chapter.modules &&
                      chapter.modules.map((module, index) => (
                        <div key={index} className="mb-8">
                          <h3 className="text-xl font-semibold mb-3">
                            Module {chapterIndex + 1}.{index + 1}: {module.title}
                          </h3>
                          {module.content.map((paragraph, pIndex) => (
                            <p key={pIndex} className="mb-4">
                              {paragraph}
                            </p>
                          ))}
                          {module.keyPoints && (
                            <div className="mt-4">
                              <h4 className="font-medium mb-2">Key Points:</h4>
                              <ul className="list-disc pl-5 space-y-1">
                                {module.keyPoints.map((point, pointIndex) => (
                                  <li key={pointIndex}>{point}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </CardContent>
                <CardFooter className="flex justify-between border-t pt-6">
                  {prevChapter ? (
                    <Link href={`/courses/${course.id}/chapters/${chapterIndex}`}>
                      <Button variant="outline">
                        <ChevronLeft className="h-4 w-4 mr-2" />
                        Previous Chapter
                      </Button>
                    </Link>
                  ) : (
                    <div></div>
                  )}
                  {nextChapter ? (
                    <Link href={`/courses/${course.id}/chapters/${chapterIndex + 2}`}>
                      <Button>
                        Next Chapter
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  ) : (
                    <Link href={`/courses/${course.id}`}>
                      <Button>
                        Complete Course
                        <ChevronRight className="h-4 w-4 ml-2" />
                      </Button>
                    </Link>
                  )}
                </CardFooter>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Your Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span>Chapter Progress</span>
                        <span className="font-medium">
                          {Math.round(((chapterIndex + 1) / course.chapters.length) * 100)}%
                        </span>
                      </div>
                      <Progress value={((chapterIndex + 1) / course.chapters.length) * 100} />
                    </div>
                    <p className="text-sm text-gray-500">
                      You're on Chapter {chapterIndex + 1} of {course.chapters.length}
                    </p>
                  </div>
                </CardContent>
              </Card>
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
