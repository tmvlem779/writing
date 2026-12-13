import assert from "node:assert/strict";
import test from "node:test";
import { rememberPrimaryActivityAnswer } from "../src/lib/learning/primary-activity-answer.ts";

test("P2·P3: 앞 활동에서 만든 기준 문장은 뒤의 꼬리 답변으로 바뀌지 않는다", () => {
  const created = rememberPrimaryActivityAnswer({}, "grammar-embedded-transform", "나는 친구가 발표하는 것을 지켜본다.", 0, true);
  const afterFollowUp = rememberPrimaryActivityAnswer(created, "grammar-embedded-transform", "‘발표하는’이 ‘것’을 꾸며 줍니다.", 1, true);

  assert.equal(afterFollowUp["grammar-embedded-transform"], "나는 친구가 발표하는 것을 지켜본다.");
  assert.equal(afterFollowUp, created);
});

test("P2: 오답이나 빈 답은 건너뛰고 다시 풀어 통과한 기준 문장을 남긴다", () => {
  const empty = rememberPrimaryActivityAnswer({}, "first", "   ", 0, true);
  const rejected = rememberPrimaryActivityAnswer(empty, "first", "책 공부", 0, false);
  const first = rememberPrimaryActivityAnswer(rejected, "first", "학생이 책을 읽는다.", 0, true);
  const second = rememberPrimaryActivityAnswer(first, "second", "나는 학교에 간다.", 0, true);
  const replayed = rememberPrimaryActivityAnswer(second, "first", "학생이 공을 찬다.", 0, true);

  assert.deepEqual(empty, {});
  assert.equal(rejected, empty);
  assert.equal(second.first, "학생이 책을 읽는다.");
  assert.equal(second.second, "나는 학교에 간다.");
  assert.equal(replayed.first, "학생이 공을 찬다.");
});
