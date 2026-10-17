import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { buildClassLearningAnalysis, buildStudentLearningMonitor } from "../src/lib/teacher/learning-monitor.ts";
import { getDailyPracticePlan } from "../src/lib/learning/daily-practice.ts";

const read = (path: string) => fs.readFileSync(path, "utf8");

test("TEACHER: 학생별 현황은 세 학습 영역을 분리해 제공한다", () => {
  const completedPlan = getDailyPracticePlan("2026-10-05");
  const monitor = buildStudentLearningMonitor({
    userId: "student-1",
    name: "김문득",
    loginId: "student01",
    now: new Date("2026-10-06T12:00:00+09:00"),
    sessions: [
      { id: "challenge-session", activityType: "create", status: "active", updatedAt: "2026-10-06T11:58:00+09:00" },
      { id: "self-session", activityType: "authentic", status: "completed", updatedAt: "2026-10-05T10:00:00+09:00" }
    ],
    concepts: [{ conceptCode: "create", scaffoldLevel: 2, evidenceCount: 3, independentSuccessCount: 2 }],
    events: [
      { sessionId: "challenge-session", eventType: "area_started", conceptCode: "challenge", metadata: { learningArea: "challenge" }, createdAt: "2026-10-06T11:58:00+09:00" },
      { sessionId: "challenge-session", eventType: "scaffolded_success", conceptCode: "create", metadata: { scaffold_level: 2 }, createdAt: "2026-10-06T11:59:00+09:00" },
      { sessionId: "self-session", eventType: "area_started", conceptCode: "self-study", metadata: { learningArea: "self-study" }, createdAt: "2026-10-05T10:00:00+09:00" },
      { sessionId: "self-session", eventType: "daily_practice_completed", conceptCode: "daily_practice", metadata: { practiceDate: "2026-10-05", practiceType: completedPlan.type, title: completedPlan.title }, createdAt: "2026-10-05T10:10:00+09:00" }
    ],
    wrongAnswers: [],
    challengeProgress: [
      { lessonNumber: 1, conceptCompleted: true, completedActivityIds: ["grammar-components", "grammar-component-cards", "grammar-simple-create", "grammar-simple-explain"], updatedAt: "2026-10-06T11:59:00+09:00" }
    ]
  });

  assert.deepEqual(monitor.areas.map((area) => area.label), ["오늘의 챌린지", "스스로 유형학습", "오답노트"]);
  assert.equal(monitor.areas[0].state, "studying");
  assert.equal(monitor.areas[0].metrics[0].value, "1/6");
  assert.equal(monitor.areas[0].progress, 17);
  assert.equal(monitor.areas[1].metrics[0].value, "1일");
  assert.equal(monitor.aiSupport[0].supportLabel, "선택·대조");
  assert.equal(monitor.aiSupport[0].areaLabel, "오늘의 챌린지");
  assert.equal(monitor.challengeActivities.length, 6);
  assert.equal(monitor.challengeActivities[0].state, "completed");
  assert.equal(monitor.selfStudyActivities.length, 30);
  assert.equal(monitor.selfStudyActivities.find((activity) => activity.state === "completed")?.typeLabel, completedPlan.typeLabel);
  assert.equal(monitor.analysis.hintCount, 1);
});

test("P1·P5: 반복 오답과 높은 비계 사용을 정체 근거로 진단한다", () => {
  const monitor = buildStudentLearningMonitor({
    userId: "student-2",
    name: "이문득",
    loginId: "student02",
    sessions: [{ id: "session", activityType: "expand", status: "active", updatedAt: "2026-10-06T09:00:00+09:00" }],
    concepts: [{ conceptCode: "expand", scaffoldLevel: 3, evidenceCount: 4, independentSuccessCount: 1 }],
    events: [],
    wrongAnswers: [{
      source: "challenge",
      sourceLabel: "오늘의 챌린지",
      problemTitle: "안은문장",
      question: "안긴절을 찾아보세요.",
      submittedAnswer: "이어진문장",
      feedbackHint: "문장 안에서 성분 역할을 하는 절을 살펴보세요.",
      attemptCount: 3,
      resolvedAt: null,
      updatedAt: "2026-10-06T09:10:00+09:00"
    }],
    challengeProgress: []
  });

  assert.match(monitor.diagnosis[0].title, /반복해 막히고/);
  assert.match(monitor.diagnosis[0].evidence, /3회/);
  assert.ok(monitor.diagnosis.some((item) => item.evidence.includes("부분 구조")));
  assert.equal(monitor.areas[0].state, "needs-review");
  assert.equal(monitor.wrongAnswers[0].submittedAnswer, "이어진문장");
  assert.deepEqual(monitor.analysis.wrongByType[0], { label: "안은문장", count: 1, attempts: 3 });
  assert.match(monitor.analysis.recommendations[0].evidence, /3회 시도/);
});

test("P1·P5: 학급 분석은 공통 오답과 힌트 근거로 보충 활동을 제안한다", () => {
  const student = buildStudentLearningMonitor({
    userId: "student-class-analysis",
    name: "김분석",
    loginId: "analysis01",
    sessions: [{ id: "session", activityType: "expand", status: "active", updatedAt: "2026-10-06T09:00:00+09:00" }],
    concepts: [{ conceptCode: "expand", scaffoldLevel: 3, evidenceCount: 4, independentSuccessCount: 1 }],
    events: [{ sessionId: "session", eventType: "scaffolded_success", conceptCode: "expand", metadata: { scaffold_level: 3 }, createdAt: "2026-10-06T09:05:00+09:00" }],
    wrongAnswers: [{
      source: "challenge", sourceLabel: "오늘의 챌린지", problemTitle: "안은문장", question: "안긴절을 찾아보세요.",
      submittedAnswer: "이어진문장", feedbackHint: "성분 역할을 살펴보세요.", attemptCount: 3, resolvedAt: null, updatedAt: "2026-10-06T09:10:00+09:00"
    }],
    challengeProgress: []
  });
  const analysis = buildClassLearningAnalysis([student]);

  assert.equal(analysis.activeStudentCount, 1);
  assert.equal(analysis.hintCount, 1);
  assert.equal(analysis.unresolvedWrongCount, 1);
  assert.match(analysis.priorities[0].title, /안은문장/);
  assert.match(analysis.priorities[0].evidence, /1명의 학생/);
  assert.match(analysis.priorities[0].supplement, /고쳐 쓰기/);
  assert.ok(analysis.priorities.some((item) => /문장 확대/.test(item.title)));
});

test("TEACHER·PRIVACY: 교사 모니터는 담당 학생 데이터와 자동 갱신을 사용한다", () => {
  const page = read("src/app/teacher/page.tsx");
  const component = read("src/components/student-learning-monitor.tsx");
  const classDashboard = read("src/components/teacher-class-dashboard.tsx");
  const classRoute = read("src/app/api/teacher/classes/route.ts");
  const sessionRoute = read("src/app/api/sessions/route.ts");
  const practice = read("src/components/practice-chapter.tsx");
  const dailyConcept = read("src/components/concept-learning-activity.tsx");

  assert.match(page, /StudentLearningMonitor/);
  assert.match(page, /profile\?\.role !== "teacher" && profile\?\.role !== "admin"/);
  assert.match(page, /redirect\("\/learn"\)/);
  assert.match(page, /\.in\("user_id", studentIds\)/);
  assert.match(page, /getUserById\(userId\)/);
  assert.match(page, /challenge_progress/);
  assert.match(page, /question,submitted_answer,feedback_hint/);
  assert.doesNotMatch(page, /오늘 활동/);
  assert.doesNotMatch(page, /도움 필요/);
  assert.doesNotMatch(page, /독립 해결, 도움 사용, 수정 근거와 전이 활동을 함께 확인합니다/);
  assert.match(page, /a\.name === "문법학급"/);
  assert.match(classDashboard, /role="tablist"/);
  assert.match(classDashboard, /학급별 학생 진도 현황/);
  assert.match(classDashboard, /setSelectedClassId/);
  assert.match(classDashboard, /ClassCreateForm/);
  assert.ok(classDashboard.indexOf("<InviteForm") < classDashboard.indexOf('className="student-account-section"'));
  assert.match(classRoute, /auth\.getUser\(\)/);
  assert.match(classRoute, /profile\?\.role !== "teacher"/);
  assert.match(classRoute, /teacher_id: auth\.user\.id/);
  assert.match(classRoute, /role: "teacher"/);
  assert.match(component, /학습 현황/);
  assert.match(component, /학습 분석/);
  assert.match(component, /item\.challengeActivities/);
  assert.match(component, /item\.selfStudyActivities/);
  assert.match(component, /setDetail/);
  assert.match(component, /student\.analysis\.hintCount/);
  assert.match(component, /student\.analysis\.wrongByType/);
  assert.match(component, /student\.analysis\.recommendations/);
  assert.match(component, /buildClassLearningAnalysis/);
  assert.match(component, /우리 학급이 보충할 부분/);
  assert.match(component, /보충 제안/);
  assert.match(component, /detailStudent\.wrongAnswers/);
  assert.match(component, /student\.aiSupport/);
  assert.match(component, /15_000/);
  assert.match(component, /router\.refresh\(\)/);
  assert.match(sessionRoute, /event_type: "area_started"/);
  assert.match(sessionRoute, /learningArea: z\.enum\(\["challenge", "self-study"\]\)/);
  assert.match(practice, /learningArea: "challenge"/);
  assert.match(dailyConcept, /learningArea: "self-study"/);
});

test("RESPONSIVE: 교사 학습 현황은 태블릿과 모바일에서 열 수를 줄인다", () => {
  const styles = read("src/app/globals.css");

  assert.match(styles, /@media \(min-width: 641px\) and \(max-width: 1024px\)[\s\S]*\.metric-grid \{ grid-template-columns: repeat\(2, minmax\(0, 1fr\)\)/);
  assert.match(styles, /@media \(min-width: 641px\) and \(max-width: 1024px\)[\s\S]*\.teacher-monitor-layout \{ grid-template-columns: 180px minmax\(0, 1fr\); \}/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*\.teacher-monitor-layout \{ display: block; min-height: 0; \}/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*\.teacher-class-heading \{ align-items: stretch; display: grid/);
  assert.match(styles, /\.teacher-class-tabs[\s\S]*overflow-x: auto/);
  assert.match(styles, /\.teacher-activity-table-wrap \{[^}]*overflow-x: auto;/s);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*\.teacher-analysis-summary-grid,[\s\S]*grid-template-columns: 1fr;/);
  assert.match(styles, /\.student-account-list \{[\s\S]*grid-template-columns: repeat\(5, minmax\(0, 1fr\)\);[\s\S]*grid-auto-rows: var\(--account-row-height\);/);
  assert.match(styles, /max-height: calc\(var\(--account-row-height\) \* 5/);
  assert.match(styles, /\.teacher-learning-dashboard-header h4 \{ font-size: 23px !important; \}/);
});

test("TEACHER: 지난 날짜의 보충 유형학습은 제때 완료와 다른 상태로 표시한다", () => {
  const latePlan = getDailyPracticePlan("2026-10-04");
  const monitor = buildStudentLearningMonitor({
    userId: "student-late",
    name: "박보충",
    loginId: "late01",
    now: new Date("2026-10-06T12:00:00+09:00"),
    sessions: [],
    concepts: [],
    events: [{
      sessionId: "late-session",
      eventType: "daily_practice_completed",
      conceptCode: "daily_practice",
      metadata: { practiceDate: "2026-10-04", practiceType: latePlan.type, title: latePlan.title },
      createdAt: "2026-10-06T10:00:00+09:00"
    }],
    wrongAnswers: [],
    challengeProgress: []
  });
  const component = read("src/components/student-learning-monitor.tsx");
  const styles = read("src/app/globals.css");

  assert.equal(monitor.selfStudyActivities.find((activity) => activity.title === latePlan.title)?.state, "completed-late");
  assert.match(component, /보충 학습 완료/);
  assert.match(component, /className="completed-late"/);
  assert.match(styles, /\.teacher-self-study-cells button\.completed-late/);
});
