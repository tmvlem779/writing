import assert from "node:assert/strict";
import test from "node:test";
import { getCourseLessons } from "../src/lib/curriculum/five-lesson-course.ts";
import { buildPracticeCoreQuestions } from "../src/lib/curriculum/practice-question-plan.ts";

test("P1·P3: 챕터 2의 모든 활동은 서로 다른 핵심 질문 세 개로 끝난다", () => {
  const activities = getCourseLessons("grammar").flatMap((lesson) => lesson.practiceActivities);
  assert.ok(activities.length > 0);

  for (const activity of activities) {
    const questions = buildPracticeCoreQuestions(activity);
    assert.equal(questions.length, 3, activity.id);
    assert.equal(new Set(questions).size, 3, activity.id);
    assert.ok(questions.every((question) => question.length >= 8), activity.id);
  }
});

