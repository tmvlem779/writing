"use client";

import { useEffect, useMemo, useState } from "react";
import { MondeukLoading } from "@/components/mondeuk-loading";
import { getErrorCorrectionItem } from "@/lib/curriculum/error-correction";
import type { DailyCompletionMode } from "@/lib/learning/daily-practice";
import { recordWrongAnswer } from "@/lib/learning/wrong-answer-client";

type ErrorCorrectionActivityProps = {
  itemId: string;
  activityKind?: "error-correction" | "sentence-revision";
  practiceDate?: string;
  onDailyComplete?: (sessionId: string, completionMode?: DailyCompletionMode) => void | Promise<void>;
};

type Feedback = { kind: "retry" | "success"; message: string } | null;
type SavedCorrectionProgress = {
  kind: "error-correction";
  selectedIndexes: number[];
  selectionConfirmed: boolean;
  selectionAttempts: number;
  correctionAttempts: number;
  correction: string;
  reason: string;
  selectionFeedback: Feedback;
  revisionFeedback: Feedback;
  completed: boolean;
  completionMode: DailyCompletionMode | null;
};

function normalizeSentence(value: string) {
  return value.normalize("NFKC").replace(/[“”‘’'".,!?]/g, "").replace(/\s+/g, "").toLowerCase();
}

function sameIndexes(selected: number[], expected: number[]) {
  return selected.length === expected.length
    && [...selected].sort((a, b) => a - b).every((value, index) => value === [...expected].sort((a, b) => a - b)[index]);
}

export function ErrorCorrectionActivity({ itemId, activityKind = "error-correction", practiceDate, onDailyComplete }: ErrorCorrectionActivityProps) {
  const item = getErrorCorrectionItem(itemId);
  const isSentenceRevision = activityKind === "sentence-revision";
  const problemId = `${isSentenceRevision ? "daily-revision" : "daily-error"}-${item.id}`;
  const [selectedIndexes, setSelectedIndexes] = useState<number[]>([]);
  const [selectionConfirmed, setSelectionConfirmed] = useState(false);
  const [selectionAttempts, setSelectionAttempts] = useState(0);
  const [correctionAttempts, setCorrectionAttempts] = useState(0);
  const [correction, setCorrection] = useState("");
  const [reason, setReason] = useState("");
  const [selectionFeedback, setSelectionFeedback] = useState<Feedback>(null);
  const [revisionFeedback, setRevisionFeedback] = useState<Feedback>(null);
  const [pending, setPending] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completionMode, setCompletionMode] = useState<DailyCompletionMode | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [progressHydrated, setProgressHydrated] = useState(!practiceDate);
  const [error, setError] = useState("");
  const acceptedCorrections = useMemo(() => item.acceptedCorrections.map(normalizeSentence), [item.acceptedCorrections]);

  useEffect(() => {
    if (!practiceDate) return;
    const selectedPracticeDate = practiceDate;
    let active = true;
    async function restoreProgress() {
      try {
        const query = new URLSearchParams({ practiceDate: selectedPracticeDate, materialId: itemId });
        const result = await fetch(`/api/daily-practice/state?${query}`, { cache: "no-store" });
        const body = await result.json() as { state?: SavedCorrectionProgress | null; sessionId?: string; error?: string };
        if (!result.ok) throw new Error(body.error ?? "문장 고치기 진행을 불러오지 못했습니다.");
        if (!active || body.state?.kind !== "error-correction") return;
        const saved = body.state;
        setSelectedIndexes(saved.selectedIndexes);
        setSelectionConfirmed(saved.selectionConfirmed);
        setSelectionAttempts(saved.selectionAttempts);
        setCorrectionAttempts(saved.correctionAttempts);
        setCorrection(saved.correction);
        setReason(saved.reason);
        setSelectionFeedback(saved.selectionFeedback);
        setRevisionFeedback(saved.revisionFeedback);
        setCompleted(saved.completed);
        setCompletionMode(saved.completionMode);
        setSessionId(body.sessionId ?? null);
      } catch (caught) {
        if (active) setError(caught instanceof Error ? caught.message : "문장 고치기 진행을 불러오지 못했습니다.");
      } finally {
        if (active) setProgressHydrated(true);
      }
    }
    void restoreProgress();
    return () => { active = false; };
  }, [itemId, practiceDate]);

  async function ensureSession() {
    if (sessionId) return sessionId;
    const response = await fetch("/api/sessions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ activity: "error", learningArea: "self-study" }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "오류 문장 학습을 시작할 수 없습니다.");
    setSessionId(body.id);
    return body.id as string;
  }

  async function persistProgress(id: string, overrides: Partial<SavedCorrectionProgress> = {}) {
    if (!practiceDate || id.startsWith("demo-")) return;
    const state: SavedCorrectionProgress = {
      kind: "error-correction", selectedIndexes, selectionConfirmed, selectionAttempts, correctionAttempts,
      correction, reason, selectionFeedback, revisionFeedback, completed, completionMode, ...overrides
    };
    const response = await fetch("/api/daily-practice/state", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sessionId: id, practiceDate, materialId: itemId, state }) });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error ?? "문장 고치기 진행을 저장하지 못했습니다.");
  }

  function toggleToken(index: number) {
    if (selectionConfirmed || pending || completed) return;
    setSelectedIndexes((current) => current.includes(index) ? current.filter((value) => value !== index) : [...current, index]);
    setSelectionFeedback(null);
  }

  async function checkSelection() {
    if (selectedIndexes.length === 0 || pending) return;
    setPending(true);
    setError("");
    try {
      const id = await ensureSession();
      if (!sameIndexes(selectedIndexes, item.incorrectTokenIndexes)) {
        const nextAttempts = selectionAttempts + 1;
        const reveal = nextAttempts >= 3;
        const nextFeedback: Feedback = reveal
          ? { kind: "success", message: `세 번 살펴본 뒤 답을 확인했어요. 다듬을 부분은 ‘${item.incorrectTokenIndexes.map((index) => item.tokens[index]).join(" / ")}’입니다. 이제 문장을 직접 고쳐 보세요.` }
          : { kind: "retry", message: nextAttempts === 2 ? `${item.selectionHint} 선택한 부분과 서술어가 서로 어울리는지도 비교해 보세요.` : item.selectionHint };
        setSelectionAttempts(nextAttempts);
        setSelectionFeedback(nextFeedback);
        void recordWrongAnswer({ source: "self-study", sourceLabel: `스스로 유형 학습 · ${isSentenceRevision ? "문장 다듬기" : "틀린 문장 고치기"}`, problemId, problemTitle: item.title, question: `${item.tokens.join(" ")} ${item.selectionPrompt ?? "문법적으로 잘못된 부분을 찾으세요."}`, submittedAnswer: selectedIndexes.map((index) => item.tokens[index]).join(" / "), feedbackHint: item.selectionHint });
        if (reveal) { setSelectedIndexes(item.incorrectTokenIndexes); setSelectionConfirmed(true); }
        await persistProgress(id, { selectedIndexes: reveal ? item.incorrectTokenIndexes : selectedIndexes, selectionConfirmed: reveal, selectionAttempts: nextAttempts, selectionFeedback: nextFeedback });
        return;
      }
      const nextFeedback: Feedback = { kind: "success", message: "틀린 부분을 찾았어요. 이제 문장을 직접 고치고 그 이유를 설명해 보세요." };
      setSelectionConfirmed(true);
      setSelectionFeedback(nextFeedback);
      await persistProgress(id, { selectionConfirmed: true, selectionFeedback: nextFeedback });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "문장 고치기 진행을 저장하지 못했습니다.");
    } finally { setPending(false); }
  }

  async function submitRevision() {
    if (!correction.trim() || !reason.trim() || pending || completed) return;
    setPending(true);
    setRevisionFeedback(null);
    setError("");
    try {
      const id = await ensureSession();
      const normalizedReason = reason.normalize("NFKC").replace(/\s+/g, "").toLowerCase();
      const correctionAccepted = acceptedCorrections.includes(normalizeSentence(correction));
      const reasonAccepted = item.reasonKeywords.some((keyword) => normalizedReason.includes(normalizeSentence(keyword)));
      if (!correctionAccepted || !reasonAccepted) {
        const nextAttempts = correctionAttempts + 1;
        const reveal = nextAttempts >= 3;
        setCorrectionAttempts(nextAttempts);
        if (reveal) {
          const modelCorrection = item.acceptedCorrections[0];
          const nextFeedback: Feedback = { kind: "success", message: `세 번 고쳐 본 뒤 예시 답을 확인했어요. ${item.explanation}` };
          setCorrection(modelCorrection); setReason(item.explanation); setRevisionFeedback(nextFeedback); setCompleted(true); setCompletionMode("assisted");
          await persistProgress(id, { correction: modelCorrection, reason: item.explanation, correctionAttempts: nextAttempts, revisionFeedback: nextFeedback, completed: true, completionMode: "assisted" });
          await onDailyComplete?.(id, "assisted");
          return;
        }
        const nextFeedback: Feedback = { kind: "retry", message: !correctionAccepted ? nextAttempts === 2 ? `${item.correctionHint} 나머지 부분은 유지하고 문제 부분만 바꾸어 보세요.` : item.correctionHint : nextAttempts === 2 ? `${item.reasonHint} ‘어떤 말과 어떤 말이 어울리지 않았는지’ 형식으로 써 보세요.` : item.reasonHint };
        setRevisionFeedback(nextFeedback);
        await persistProgress(id, { correctionAttempts: nextAttempts, revisionFeedback: nextFeedback });
        return;
      }
      const nextMode: DailyCompletionMode = selectionAttempts > 0 || correctionAttempts > 0 ? "assisted" : "independent";
      const nextFeedback: Feedback = { kind: "success", message: item.explanation };
      setCompleted(true); setCompletionMode(nextMode); setRevisionFeedback(nextFeedback);
      await persistProgress(id, { completed: true, completionMode: nextMode, revisionFeedback: nextFeedback });
      await onDailyComplete?.(id, nextMode);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "학습 완료를 기록하지 못했습니다.");
    } finally { setPending(false); }
  }

  async function saveDraft() {
    if (!practiceDate || !progressHydrated || completed) return;
    try { await persistProgress(await ensureSession()); }
    catch (caught) { setError(caught instanceof Error ? caught.message : "문장 고치기 진행을 저장하지 못했습니다."); }
  }

  return (
    <section className="error-correction-shell" aria-labelledby="error-correction-title">
      <header><div><span>찾기 → 고치기 → 이유 설명</span><h2 id="error-correction-title">{isSentenceRevision ? "문장을 더 정확하고 읽기 쉽게 다듬어요" : "틀린 문장을 내 힘으로 고쳐요"}</h2></div><strong>{item.focus}</strong></header>
      <article className="error-correction-card">
        <div className="error-correction-context"><span>상황</span><p>{item.context}</p></div>
        <section className="error-correction-stage" aria-labelledby="error-mark-title">
          <span>1. {isSentenceRevision ? "다듬을 부분 찾기" : "틀린 부분 찾기"}</span>
          <h3 id="error-mark-title">{item.selectionPrompt ?? "문법적으로 잘못된 부분을 골라 밑줄을 그어 보세요."}</h3>
          <div className="error-token-line" aria-label="오류가 있는 문장">{item.tokens.map((token, index) => <button aria-pressed={selectedIndexes.includes(index)} className={selectedIndexes.includes(index) ? "marked" : ""} disabled={selectionConfirmed || completed} key={`${token}-${index}`} onClick={() => toggleToken(index)} type="button">{token}</button>)}</div>
          {selectionFeedback && <div className={`error-correction-feedback ${selectionFeedback.kind}`} role="status"><strong>{selectionFeedback.kind === "success" ? "확인했어요!" : "한 번 더 살펴볼까요?"}</strong><p>{selectionFeedback.message}</p></div>}
          {!selectionConfirmed && <button aria-busy={pending} className="secondary-button" disabled={selectedIndexes.length === 0 || pending} onClick={() => { void checkSelection(); }} type="button">{pending ? <MondeukLoading compact /> : "밑줄 확인하기"}</button>}
        </section>
        {selectionConfirmed && <section className="error-correction-stage" aria-labelledby="error-revise-title">
          <span>2. {isSentenceRevision ? "더 정확하고 읽기 쉽게 다듬기" : "바르게 고치고 이유 쓰기"}</span>
          <h3 id="error-revise-title">문장 전체를 {isSentenceRevision ? "다듬은" : "바르게 고친"} 뒤, 왜 고쳤는지 설명해 보세요.</h3>
          <label htmlFor="corrected-sentence">바르게 고친 문장</label>
          <textarea disabled={completed} id="corrected-sentence" maxLength={300} onBlur={() => { void saveDraft(); }} onChange={(event) => setCorrection(event.target.value)} placeholder="문장 전체를 직접 고쳐 써 보세요." value={correction} />
          <label htmlFor="correction-reason">고친 이유</label>
          <textarea disabled={completed} id="correction-reason" maxLength={500} onBlur={() => { void saveDraft(); }} onChange={(event) => setReason(event.target.value)} placeholder="어떤 문법 요소가 왜 어울리지 않았는지 설명해 보세요." value={reason} />
          {revisionFeedback && <div className={`error-correction-feedback ${revisionFeedback.kind}`} role="status"><strong>{revisionFeedback.kind === "success" ? "문장과 이유를 확인했어요!" : "조금만 더 다듬어 볼까요?"}</strong><p>{revisionFeedback.message}</p></div>}
          {!completed && <button aria-busy={pending} className="primary-button" disabled={pending || !correction.trim() || !reason.trim()} onClick={submitRevision} type="button">{pending ? <MondeukLoading compact /> : "고친 문장과 이유 확인하기"}</button>}
        </section>}
        {completed && completionMode === "assisted" && <p className="assisted-completion-note">예시 답을 확인해 활동을 마쳤어요. 독립 숙달과 구분해 기록됩니다.</p>}
        {error && <div className="error-panel" role="alert">{error}</div>}
      </article>
    </section>
  );
}
