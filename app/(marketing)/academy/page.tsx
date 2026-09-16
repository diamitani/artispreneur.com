import { getCourses, getCourseCategories } from "@/lib/content";
import { SectionHeading } from "@/components/marketing/SectionHeading";
import { CourseBrowser } from "./CourseBrowser";

export const metadata = {
  title: "Academy",
  description:
    "17 courses that teach the game — video up top, checklist below. Business setup, publishing, marketing, finance, legal, booking, sync.",
};

export default function AcademyIndex() {
  const courses = getCourses();
  const categories = getCourseCategories();

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
      <SectionHeading
        eyebrow="Academy"
        title="Learn everything the industry never taught you."
        sub="Watch a course, mark what you've done, then hand the busywork to a service that does it with you. Progress saves as you go."
        className="mb-10"
      />
      <CourseBrowser courses={courses} categories={categories} />
    </div>
  );
}
