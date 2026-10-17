"use client";

import { useState } from "react";
import { MondeukLoading } from "@/components/mondeuk-loading";
import { getDiagnosticEvidenceCheck, getDiagnosticQuestion, grammarDiagnosticQuestions } from "@/lib/diagnosis/grammar-diagnostic";
import type { DailyCompletionMode } from "@/lib/learning/daily-practice";
import { recordWrongAnswer } from "@/lib/learning/wrong-answer-client";

type ConceptLearningActivityProps = {
  questionId: string;
  onDailyComplete?: (sessionId: string, completionMode?: DailyCompletionMode) => void | Promise<void>;
};
type Feedback = { correct: boolean; message: string } | null;

export function ConceptLearningActivity({ questionId, onDailyComplete }: ConceptLearningActivityProps) {
  const question = getDiagnosticQuestion(questionId) ?? grammarDiagnosticQuestions[0];
  const evidence = getDiagnosticEvidenceCheck(question.id);
  const problemId = `daily-concept-${question.id}`;
  const [selected, setSelected] = useState("");
  const [selectionConfirmed, setSelectionConfirmed] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [attemptCount, setAttemptCount] = useState(0);
  const [evidenceSelected, setEvidenceSelected] = useState("");
  const [evidenceAttempts, setEvidenceAttempts] = useState(0);
  const [evidenceFeedback, setEvidenceFeedback] = useState<Feedback>(null);
  const [completed, setCompleted] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function createSession() {
    const response = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ activity: "diagnose", learningArea: "self-study" }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "개념학습을 시작할 수 없습니다.");
    return body.id as string;
  }

  function checkAnswer() {
    if (!selected || pending || selectionConfirmed) return;
    const correct = selected === question.answer;
    const nextAttempts = attemptCount + (correct ? 0 : 1);
    const option = question.options.find((item) => item.id === selected);
    setError("");
    if (!correct) {
      setAttemptCount(nextAttempts);
      void recordWrongAnswer({ source: "self-study", sourceLabel: "스스로 유형 학습 · 개념학습", problemId, problemTitle: question.domain, question: question.prompt, submittedAnswer: option?.label ?? selected, feedbackHint: question.retryHint });
      if (nextAttempts >= 3) {
        const answerLabel = question.options.find((item) => item.id === question.answer)?.label ?? "정답 선택지";
        setSelected(question.answer);
        setSelectionConfirmed(true);
        setFeedback({ correct: true, message: `세 번 살펴본 뒤 답을 확인했어요. 정답은 ‘${answerLabel}’입니다. 이제 정답의 근거를 한 번 확인해요.` });
      } else {
        setFeedback({ correct: false, message: nextAttempts === 2 ? `${question.retryHint} 정답이 아닌 선택지와 무엇이 다른지도 비교해 보세요.` : question.retryHint });
      }
      return;
    }
    setSelectionConfirmed(true);
    setFeedback({ correct: true, message: "정답을 찾았어요. 이제 고른 근거가 맞는지 짧게 확인해요." });
  }

  async function checkEvidence() {
    if (!evidenceSelected || pending || completed) return;
    const correct = evidenceSelected === evidence.answer;
    const nextAttempts = evidenceAttempts + (correct ? 0 : 1);
    if (!correct && nextAttempts < 2) {
      setEvidenceAttempts(nextAttempts);
      setEvidenceFeedback({ correct: false, message: "정답 문장의 표현을 다시 보고 두 단서 중 더 직접적인 것을 골라 보세요." });
      return;
    }
    setPending(true);
    setError("");
    try {
      const sessionId = await createSession();
      const assisted = attemptCount > 0 || evidenceAttempts > 0 || !correct;
      if (!correct) {
        const answerLabel = evidence.options.find((item) => item.id === evidence.answer)?.label ?? "정답 단서";
        setEvidenceSelected(evidence.answer);
        setEvidenceFeedback({ correct: true, message: `두 번 살펴본 뒤 근거를 확인했어요. ‘${answerLabel}’이 핵심 단서입니다.` });
      } else {
        setEvidenceFeedback({ correct: true, message: question.explanation });
      }
      setCompleted(true);
      await onDailyComplete?.(sessionId, assisted ? "assisted" : "independent");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "학습 완료 기록을 저장하지 못했습니다.");
    } finally { setPending(false); }
  }

  function chooseAnswer(optionId: string) {
    if (selectionConfirmed || pending) return;
    setSelected(optionId); setFeedback(null);
  }

  return (
    <section className="daily-concept-shell" aria-labelledby="daily-concept-title">
      <header><div><span>관찰 → 판단 → 단서 → 설명</span><h2 id="daily-concept-title">문장을 보고 개념을 찾아요</h2></div><strong>{question.domain} · {question.level}</strong></header>
      <article className="daily-concept-card">
        <span>오늘의 개념 질문</span><h3>{question.prompt}</h3>
        <div className="daily-concept-options">{question.options.map((option) => <button aria-pressed={selected === option.id} className={selected === option.id ? "selected" : ""} disabled={selectionConfirmed || pending} key={option.id} onClick={() => chooseAnswer(option.id)} type="button"><i>{option.id.toUpperCase()}</i><span>{option.label}</span></button>)}</div>
        {feedback && <div className={`daily-concept-feedback ${feedback.correct ? "correct" : "retry"}`} role="status"><strong>{feedback.correct ? "선택을 확인했어요!" : "한 번 더 살펴볼까요?"}</strong><p>{feedback.message}</p></div>}
        {!selectionConfirmed && <footer><span>{attemptCount === 0 ? "먼저 내 힘으로 판단해 보세요. 틀린 뒤에만 단서가 열립니다." : `${attemptCount}회 생각했어요.`}</span><button className="primary-button" disabled={!selected || pending} onClick={checkAnswer} type="button">{feedback ? "다시 확인하기" : "답 확인하기"}</button></footer>}

        {selectionConfirmed && !completed && <section className="concept-evidence-check" aria-labelledby="concept-evidence-title">
          <span>근거 확인</span><h3 id="concept-evidence-title">{evidence.prompt}</h3>
          <div className="daily-concept-options">{evidence.options.map((option) => <button aria-pressed={evidenceSelected === option.id} className={evidenceSelected === option.id ? "selected" : ""} key={option.id} onClick={() => { setEvidenceSelected(option.id); setEvidenceFeedback(null); }} type="button"><i>{option.id.toUpperCase()}</i><span>{option.label}</span></button>)}</div>
          {evidenceFeedback && <div className={`daily-concept-feedback ${evidenceFeedback.correct ? "correct" : "retry"}`} role="status"><p>{evidenceFeedback.message}</p></div>}
          <button aria-busy={pending} className="primary-button" disabled={!evidenceSelected || pending} onClick={checkEvidence} type="button">{pending ? <MondeukLoading compact /> : "근거 확인하기"}</button>
        </section>}
        {completed && <div className="daily-concept-feedback correct" role="status"><strong>개념과 근거를 함께 확인했어요.</strong><p>{evidenceFeedback?.message ?? question.explanation}</p></div>}
        {error && <div className="error-panel" role="alert">{error}</div>}
      </article>
    </section>
  );
}
