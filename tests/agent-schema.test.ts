import assert from "node:assert/strict";
import test from "node:test";
import { turnRequestSchema } from "../src/lib/agent/schema.ts";

const baseRequest = {
  sessionId: "session-1",
  activity: "authentic",
  message: "[학생 답]\n수탉이 쫓기었다.",
  supportMode: "submit",
  scaffoldLevel: 0,
  attemptCount: 0,
  currentQuestion: "중심 행동은 무엇인가요?",
  questionAttemptCount: 0,
  questionHintCount: 0,
  history: []
};

test("문학 활동은 객관식 질문 키 없이도 입력 검증을 통과한다", () => {
  assert.equal(turnRequestSchema.safeParse(baseRequest).success, true);
});

test("빈 객관식 질문 키는 조용히 통과시키지 않는다", () => {
  assert.equal(turnRequestSchema.safeParse({ ...baseRequest, objectiveQuestionKey: "" }).success, false);
});

test("일일 실생활 활동의 유효한 객관식 질문 키는 입력 검증을 통과한다", () => {
  assert.equal(
    turnRequestSchema.safeParse({ ...baseRequest, objectiveQuestionKey: "notice:structure:2" }).success,
    true
  );
});
