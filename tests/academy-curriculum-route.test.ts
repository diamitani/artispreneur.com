import assert from "node:assert/strict";
import test from "node:test";
import { GET } from "../app/api/academy/curriculum/[slug]/route";
import { ACADEMY_CURRICULUM } from "@/lib/academy";
import { getCourse } from "@/lib/content";

const curriculum = (slug: string) => GET(new Request("https://example.com"), { params: { slug } });

test("guided courses without catalog videos have readable first lessons and no invented media", async () => {
  const written = ACADEMY_CURRICULUM.filter(({ slug }) => !getCourse(slug));
  assert.ok(written.length > 0);
  for (const { slug } of written) {
    const res = await curriculum(slug);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.equal(data.youtubeId, null);
    assert.equal(data.sections.length, 3);
    assert.equal(data.sections[0].title, "Read the Lesson");
    assert.equal(data.sections[0].kind, "lesson");
    assert.match(data.sections[0].body, /Read the lesson, then try the knowledge check/);
    assert.ok(data.sections[0].body.length > 100);
    for (const section of data.sections) {
      assert.ok(section.quiz.length > 0);
      assert.ok(section.quiz.every((q: object) => !("answer" in q || "explanation" in q)));
    }
  }
});

test("keeps existing course video metadata and unknown-course 404", async () => {
  const slug = "how-to-brand-yourself-as-an-artist";
  const data = await (await curriculum(slug)).json();
  assert.ok(getCourse(slug)?.youtube_id);
  assert.equal(data.youtubeId, getCourse(slug)?.youtube_id);
  assert.equal(data.sections[0].kind, "video");
  assert.equal((await curriculum("not-an-academy-course")).status, 404);
});
