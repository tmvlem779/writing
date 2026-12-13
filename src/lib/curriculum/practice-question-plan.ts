import type { CoursePracticeActivity } from "./five-lesson-course.ts";

const evidenceQuestions: Record<CoursePracticeActivity["activity"], string> = {
  diagnose: "방금 판단할 때 근거로 본 조사·어미·문장 성분 가운데 하나를 그대로 적어 보세요.",
  create: "만든 문장에서 과제의 조건이 드러나는 부분 하나를 그대로 적어 보세요.",
  expand: "원래 문장에 새로 덧붙인 표현이나 절 하나를 그대로 적어 보세요.",
  compare: "비교한 두 표현에서 달라진 말 하나를 각각 적어 보세요.",
  error: "고치기 전 표현과 고친 표현을 짧게 나란히 적어 보세요.",
  transfer: "새 상황에 적용한 문법 표현 하나를 그대로 적어 보세요.",
  reflect: "판단의 근거가 된 표현 하나를 답에서 골라 적어 보세요.",
  authentic: "자료에서 판단의 근거가 된 표현 하나를 그대로 적어 보세요."
};

const explanationQuestions: Record<CoursePracticeActivity["activity"], string> = {
  diagnose: "그 근거로 문장 구조나 문법 요소를 어떻게 판단했는지 한 문장으로 설명해 보세요.",
  create: "사용한 문장 구조가 과제의 뜻을 어떻게 분명하게 하는지 한 가지만 설명해 보세요.",
  expand: "새로 덧붙인 부분 때문에 어떤 정보가 더 분명해졌는지 한 가지만 설명해 보세요.",
  compare: "그 차이 때문에 뜻이나 강조점이 어떻게 달라졌는지 한 가지만 설명해 보세요.",
  error: "그 부분을 고치자 문법 관계나 뜻이 어떻게 바로잡혔는지 한 가지만 설명해 보세요.",
  transfer: "그 표현이 새 상황에 알맞은 이유를 한 가지만 설명해 보세요.",
  reflect: "이번 답에서 사용한 방법을 다음 문장에도 적용할 수 있게 한 문장으로 정리해 보세요.",
  authentic: "찾은 표현이 자료의 독자나 목적에 주는 효과를 한 가지만 설명해 보세요."
};

export function buildPracticeCoreQuestions(activity: CoursePracticeActivity): [string, string, string] {
  if (activity.id === "grammar-components") {
    return [
      activity.prompt,
      "‘학생들이’에 붙은 주격 조사 한 글자를 적어 보세요.",
      "‘학생들이’와 ‘찬다’가 어떻게 짝을 이루는지 설명해 보세요."
    ];
  }
  return [activity.prompt, evidenceQuestions[activity.activity], explanationQuestions[activity.activity]];
}

export function getPracticeModelAnswer(activity: CoursePracticeActivity, questionIndex: number) {
  if (activity.id === "grammar-components" && questionIndex === 1) {
    return "‘학생들이’의 주격 조사는 ‘이’입니다.";
  }
  return questionIndex === 0 && !activity.usesAnswerFrom ? activity.modelAnswer : undefined;
}
