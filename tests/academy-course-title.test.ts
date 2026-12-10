import assert from "node:assert/strict";
import test from "node:test";
import { academyCourseTitle } from "@/lib/academy-course-title";
import { ACADEMY_CURRICULUM } from "@/lib/academy";
import { getCourse } from "@/lib/content";

test("every guided Academy course has a readable display title", () => {
  for (const { slug } of ACADEMY_CURRICULUM) {
    const title = academyCourseTitle(slug);
    assert.ok(title && title.includes(" "), `Missing title for ${slug}`);
    assert.notEqual(title, slug);
  }
});

test("keeps catalog titles and guided-course acronyms", () => {
  const brand = "how-to-brand-yourself-as-an-artist";
  assert.equal(academyCourseTitle(brand), getCourse(brand)?.title);
  assert.equal(academyCourseTitle("how-to-make-an-epk"), "How to Make an EPK");
  assert.equal(academyCourseTitle("unknown-course"), undefined);
});
