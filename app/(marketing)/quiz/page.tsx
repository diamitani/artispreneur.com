import { QuizFunnel } from "./QuizFunnel";
import { getCourses } from "@/lib/content";
import { DIRECTORY_TOTAL_LABEL } from "@/lib/directory-stats";
import { pageMetadata } from "@/lib/seo/site";

export const metadata = pageMetadata({
  title: "Find Your Block — 2-Minute Artist Business Diagnostic",
  description:
    "Answer 7 quick questions and get your Artist Business Profile: the exact pattern blocking your music business and the three moves that unlock it. Free, no card.",
  path: "/quiz",
});

export default function QuizPage() {
  const courseCount = getCourses().length;
  return <QuizFunnel directoryLabel={DIRECTORY_TOTAL_LABEL} courseCount={courseCount} />;
}
