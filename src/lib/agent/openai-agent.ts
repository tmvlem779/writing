import OpenAI from "openai";
import type { TutorProvider } from "./provider.ts";
import { applyObjectiveAnswerEvidence } from "./objective-answer-evaluator.ts";
import { applyTutorResponsePolicy, hasReachedQuestionSupportLimit } from "./response-policy.ts";
import { agentResponseJsonSchema, agentResponseSchema, type AgentResponse, type TurnRequest } from "./schema.ts";
import { PROMPT_VERSION, SYSTEM_PROMPT } from "./system-prompt.ts";

export async function runOpenAiAgent(
  client: OpenAI,
  request: TurnRequest,
  safetyIdentifier: string,
  model: string,
  provider: TutorProvider
): Promise<{ response: AgentResponse; usage: { input: number; output: number }; model: string }> {
  const history = request.history.map((item) => `${item.role === "student" ? "학생" : "튜터"}: ${item.content}`).join("\n");
  const reachedSupportLimit = hasReachedQuestionSupportLimit(request);
  const coreQuestion = /^\[현재 핵심 질문\][ \t]+([^\r\n]+)/m.exec(request.message)?.[1]?.trim();
  const boundedQuestionFlow = /^\[학습 질문 진행\]/m.test(request.message);
  const input = `
활동: ${request.activity}
요청 유형: ${request.supportMode === "hint" ? "AI 힌트 요청" : "도움 없이 답 제출"}
현재 비계 단계: ${request.scaffoldLevel}
이번에 판단할 핵심 질문: ${coreQuestion || request.currentQuestion || "현재 과제"}
학생에게 마지막으로 보인 질문: ${request.currentQuestion || "현재 과제"}
현재 질문의 앞선 부적절·불완전 답변: ${request.questionAttemptCount}회
현재 질문의 앞선 힌트 사용: ${request.questionHintCount}회
최근 대화:\n${history || "없음"}
학생 입력:\n${request.message}

${request.supportMode === "hint" && reachedSupportLimit
    ? "이번 힌트로 같은 질문의 해결되지 않은 답변과 힌트가 합계 세 번 이상이다. 현재 질문의 답만 resolvedQuestionAnswer에 직접 알려 주고 questionResolution을 reveal_and_advance로 둔 뒤, 아직 확인하지 않은 다음 학습 질문 하나를 question에 제시하라. 숙달로 처리하지 마라."
    : request.supportMode === "hint"
    ? "정답이나 완성 문장을 주지 말고 현재 질문의 문구는 바꾸지 않은 채, studentMessage에 현재 단계에 맞는 단서 하나만 제공하라."
    : "이번 학생 답이 현재 핵심 질문에 응답하는지 확인하라."}
${boundedQuestionFlow
    ? `answerStatus는 전체 과제가 아닌 이번 핵심 질문의 충족 여부다. 근거 표현 하나만 요구했으면 그 표현만 써도 충분하다. 학생이 핵심 질문을 정확히 답했으면 보조 질문의 형식과 달라도 met이다. 과거 오답은 이번 정답의 판정에서 제외한다.
이번 답이 met이면 questionResolution은 advance다. 다음 핵심 질문은 앱에서 표시하므로 question은 비워도 된다. 이번 답이 partial, incorrect, not_answered이고 예시 확인 조건 전이라면 continue로 두고, 같은 목표를 더 쉽게 묻는 보조 질문 하나를 제시하라.`
    : `학생 답에 핵심 판단이나 관련 근거가 일부라도 알맞으면 answerStatus를 partial로 두고, 같은 내용을 표현만 바꾸어 다시 묻지 말고 questionResolution을 advance로 두어 아직 확인하지 않은 다음 학습 질문으로 이동하라.
현재 질문의 핵심 판단이 틀렸거나 질문에 답하지 않은 경우에만 incorrect 또는 not_answered로 두고 questionResolution을 continue로 둔다. 이때 question에는 현재 질문 문구를 그대로 유지하고, 더 작은 단서는 studentMessage에만 제시하라. 전체 완료는 앞 답과 현재 답을 함께 참고하라.`}
${request.supportMode === "submit" && reachedSupportLimit
    ? `이번 답이 ${boundedQuestionFlow ? "partial, incorrect, not_answered 중 하나" : "incorrect 또는 not_answered"}라면 예시를 보여 주는 차례다. resolvedQuestionAnswer에 이번 핵심 질문의 알맞은 예시 답을 한 줄로 반드시 채워라. questionResolution은 reveal_and_advance, activityComplete는 false, masteryEvidence는 빈 배열이다. 이번 답이 충분하면 답 공개 없이 진행하라.`
    : ""}
${!boundedQuestionFlow ? "활동 완료 기준 전체를 충족했을 때만 complete로 둔다." : ""}
내부 진단을 확정적 평가처럼 말하지 말라.
`;

  const result = await client.responses.create({
    model,
    instructions: `${SYSTEM_PROMPT}\n프롬프트 버전: ${PROMPT_VERSION}`,
    input,
    store: false,
    ...(provider === "openai" ? { safety_identifier: safetyIdentifier } : {}),
    prompt_cache_key: PROMPT_VERSION,
    max_output_tokens: 420,
    reasoning: { effort: "minimal" },
    text: {
      verbosity: "low",
      format: {
        type: "json_schema",
        name: "writing_tutor_response",
        strict: true,
        schema: agentResponseJsonSchema
      }
    }
  });

  const parsed = agentResponseSchema.parse(JSON.parse(result.output_text));
  const evidenceChecked = applyObjectiveAnswerEvidence(request, parsed);
  return {
    response: applyTutorResponsePolicy(request, evidenceChecked),
    usage: {
      input: result.usage?.input_tokens ?? 0,
      output: result.usage?.output_tokens ?? 0
    },
    model
  };
}
