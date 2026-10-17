"use client";

import { useEffect, useMemo, useState } from "react";
import { MondeukLoading } from "@/components/mondeuk-loading";
import { buildDailyRoadmap, getDailyPracticePlan, getKoreanDate } from "@/lib/learning/daily-practice";

type ProgressResponse = {
  today: string;
  completionDates: string[];
  lateCompletionDates: string[];
  assistedCompletionDates: string[];
  streak: number;
  error?: string;
};

const pathOffsets = [0, 1, 2, 1];

function RoadmapIcon({ icon }: { icon: "news" | "pencil" | "concept" | "error" | "revision" }) {
  if (icon === "news") {
    return <svg viewBox="0 0 48 48" aria-hidden="true"><rect x="8" y="7" width="32" height="34" rx="5" /><path d="M15 15h10M15 22h18M15 29h18M15 36h12" /></svg>;
  }
  if (icon === "concept") {
    return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M16 33h16M18 39h12" /><path d="M15 27c-3-3-5-7-5-11a14 14 0 1 1 28 0c0 4-2 8-5 11-2 2-3 4-3 6H18c0-2-1-4-3-6Z" /><path d="M20 16h8M24 12v8" /></svg>;
  }
  if (icon === "error") {
    return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M10 9h28v30H10z" /><path d="M16 17h16M16 24h8M16 31h16" /><path d="m28 23 3 3 6-7" /></svg>;
  }
  if (icon === "revision") {
    return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 13h22M9 22h30M9 31h18" /><path d="m29 35 8-8 4 4-8 8-6 2 2-6Z" /></svg>;
  }
  return <svg viewBox="0 0 48 48" aria-hidden="true"><path d="m10 37 4-11L33 7l8 8-19 19-12 3Z" /><path d="m29 11 8 8M14 26l8 8" /></svg>;
}

export function SelfStudyWorkspace() {
  const [today, setToday] = useState(getKoreanDate());
  const [completionDates, setCompletionDates] = useState<string[]>([]);
  const [lateCompletionDates, setLateCompletionDates] = useState<string[]>([]);
  const [assistedCompletionDates, setAssistedCompletionDates] = useState<string[]>([]);
  const [streak, setStreak] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progressError, setProgressError] = useState("");

  const todayPlan = useMemo(() => getDailyPracticePlan(today), [today]);
  const roadmap = useMemo(
    () => buildDailyRoadmap(today, completionDates, lateCompletionDates, assistedCompletionDates),
    [today, completionDates, lateCompletionDates, assistedCompletionDates]
  );
  const roadmapCompleted = roadmap.filter((day) => day.status.startsWith("completed")).length;

  useEffect(() => {
    let active = true;
    async function loadProgress() {
      try {
        const response = await fetch("/api/daily-practice", { cache: "no-store" });
        const body = await response.json() as ProgressResponse;
        if (!response.ok) throw new Error(body.error ?? "학습 기록을 불러오지 못했습니다.");
        if (!active) return;
        setToday(body.today);
        setCompletionDates(body.completionDates);
        setLateCompletionDates(body.lateCompletionDates ?? []);
        setAssistedCompletionDates(body.assistedCompletionDates ?? []);
        setStreak(body.streak);
      } catch (error) {
        if (active) setProgressError(error instanceof Error ? error.message : "학습 기록을 불러오지 못했습니다.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadProgress();
    return () => { active = false; };
  }, []);

  return (
    <>
      <header className="self-study-heading">
        <div className="self-study-heading-copy">
          <span>매일 한 걸음, 30일 문법 루틴</span>
          <h1 id="daily-roadmap-title">하루 한 걸음, 문법 감각을 이어 가요</h1>
        </div>
        <dl className="self-study-heading-stats" aria-label="30일 문법 루틴 현황">
          <div><dt>🔥 연속 학습</dt><dd>{loading ? "-" : `${streak}일`}</dd></div>
          <div><dt>✓ 이번 로드맵</dt><dd>{loading ? "-" : `${roadmapCompleted}/30`}</dd></div>
          <div><dt>오늘 유형</dt><dd>{loading ? "불러오는 중" : todayPlan.typeLabel}</dd></div>
        </dl>
      </header>

      <section className="daily-roadmap-shell" aria-labelledby="daily-roadmap-title" aria-busy={loading}>
        {loading ? <div className="daily-roadmap-loading"><MondeukLoading /></div> : (
          <>
            {progressError && <div className="error-panel daily-progress-error" role="alert">{progressError}</div>}

            <div className="daily-path" aria-label="30일 문법 학습 로드맵">
              {roadmap.map((day, index) => {
                const isToday = day.date === today;
                const isCompleted = day.status.startsWith("completed");
                const isAvailable = day.status !== "locked";
                const offset = pathOffsets[index % pathOffsets.length];
                const nextOffset = pathOffsets[(index + 1) % pathOffsets.length];
                const nodeLabel = `${index + 1}번 활동 ${day.title} ${isToday ? isCompleted ? "완료한 오늘 학습 다시 열기" : "오늘 학습 시작" : isAvailable ? "지난 학습 다시 열기" : "잠김"}`;
                return (
                  <div className={`daily-path-step offset-${offset} to-${nextOffset} status-${day.status} ${isToday ? "is-today" : ""} ${isAvailable ? "is-available" : ""}`} key={day.date}>
                    <div className="daily-path-copy">
                      <span>{index + 1} / 30</span>
                      <strong>{day.title}</strong>
                      <small>{day.status === "completed-assisted-late" ? "도움을 받아 보충 완료했어요 · 독립 숙달은 아니에요" : day.status === "completed-assisted" ? "도움을 받아 완료했어요 · 독립 숙달과 구분해 기록했어요" : day.status === "completed-late" ? "보충 학습했어요 · 연속 학습 기록에는 포함되지 않아요" : day.status === "completed" ? "제때 완료했어요 · 다시 학습할 수 있어요" : day.status === "today" ? `${day.description} 눌러서 시작해요.` : day.status === "missed" ? "지난 학습 · 연속 학습 기록에는 포함되지 않아요" : "차례가 되면 열려요"}</small>
                    </div>
                    {isAvailable ? (
                      <a
                        aria-label={nodeLabel}
                        className="daily-path-node"
                        href={isToday ? "/learn/self-study/today" : `/learn/self-study/today?date=${day.date}`}
                      >
                        <RoadmapIcon icon={day.icon} />
                        {isCompleted && <span className="daily-check">✓</span>}
                      </a>
                    ) : (
                      <button aria-label={nodeLabel} className="daily-path-node" disabled type="button">
                        <RoadmapIcon icon={day.icon} />
                        {day.status === "locked" && <span className="daily-lock">•</span>}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>
    </>
  );
}
