import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { grammarDiagnosticQuestions, scoreDiagnosticAnswers } from "../src/lib/diagnosis/grammar-diagnostic.ts";
import { sentenceBuildingQuestions, situationScenes } from "../src/lib/curriculum/situation-writing.ts";
import { errorCorrectionItems, sentenceRevisionItems } from "../src/lib/curriculum/error-correction.ts";
import { getCourseLesson, getCourseLessons } from "../src/lib/curriculum/five-lesson-course.ts";

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
const dashboard = read("src/app/learn/page.tsx");
const nav = read("src/components/student-learning-nav.tsx");
const diagnosisPage = read("src/app/learn/diagnosis/page.tsx");
const challengePage = read("src/app/learn/challenge/page.tsx");
const selfStudyPage = read("src/app/learn/self-study/page.tsx");
const selfStudyWorkspace = read("src/components/self-study-workspace.tsx");
const todayPracticePage = read("src/app/learn/self-study/today/page.tsx");
const dailyPracticeToday = read("src/components/daily-practice-today.tsx");
const conceptLearningActivity = read("src/components/concept-learning-activity.tsx");
const errorCorrectionActivity = read("src/components/error-correction-activity.tsx");
const situationWritingActivity = read("src/components/situation-writing-activity.tsx");
const realLifeChapter = read("src/components/real-life-chapter.tsx");
const wrongNotesPage = read("src/app/learn/wrong-notes/page.tsx");
const wrongNoteReviewList = read("src/components/wrong-note-review-list.tsx");
const wrongAnswerApi = read("src/app/api/wrong-answers/route.ts");
const dailyPracticeStateApi = read("src/app/api/daily-practice/state/route.ts");
const diagnosisApi = read("src/app/api/diagnosis/route.ts");
const agentTurnApi = read("src/app/api/agent/turn/route.ts");
const migration = read("supabase/migrations/202609280003_add_wrong_answers.sql");
const layout = read("src/app/layout.tsx");
const styles = read("src/app/globals.css");
const learnLayout = read("src/app/learn/layout.tsx");
const learningBookShell = read("src/components/learning-book-shell.tsx");
const writingStudio = read("src/components/writing-studio.tsx");
const conceptChapter = read("src/components/concept-chapter.tsx");
const practiceChapter = read("src/components/practice-chapter.tsx");

test("ver.2 학생 학습 홈과 공통 탭에서는 AI 진단평가를 제외한다", () => {
  for (const [label, href] of [
    ["오늘의 챌린지", "/learn/challenge"],
    ["스스로 유형 학습", "/learn/self-study"],
    ["오답노트", "/learn/wrong-notes"]
  ]) {
    assert.match(dashboard, new RegExp(label));
    assert.match(nav, new RegExp(href));
  }
  assert.doesNotMatch(dashboard, /title: "AI 진단평가"/);
  assert.doesNotMatch(nav, /label: "AI 진단평가"/);
  assert.doesNotMatch(dashboard, /href: "\/learn\/diagnosis"/);
});

test("P1·P3: 진단평가는 문장 기초부터 맥락과 의미까지 8문항으로 파악한다", () => {
  assert.equal(grammarDiagnosticQuestions.length, 8);
  assert.deepEqual([...new Set(grammarDiagnosticQuestions.map((item) => item.domain))], ["문장 기초", "문장 확대", "문법 요소", "맥락과 의미"]);
  assert.ok(grammarDiagnosticQuestions.every((item) => item.options.length === 4));
  assert.equal(scoreDiagnosticAnswers(Object.fromEntries(grammarDiagnosticQuestions.map((item) => [item.id, item.answer]))), 8);
  assert.match(diagnosisPage, /GrammarDiagnostic/);
  assert.match(diagnosisApi, /event_type: "diagnostic_completed"/);
  assert.match(diagnosisApi, /status: "completed"/);
});

test("P1·P3: 진단 오답은 정답을 즉시 공개하지 않고 관찰 단서를 제공한다", () => {
  for (const question of grammarDiagnosticQuestions) {
    const answerLabel = question.options.find((option) => option.id === question.answer)?.label ?? "";
    assert.ok(question.retryHint.length > 10);
    assert.notEqual(question.retryHint, question.explanation);
    assert.equal(question.retryHint.includes(answerLabel), false);
  }
});

test("오늘의 챌린지는 6차시 수업을, 스스로 유형 학습은 매일 다른 유형의 30일 로드맵으로 제공한다", () => {
  assert.match(challengePage, /WritingStudio/);
  assert.match(selfStudyPage, /SelfStudyWorkspace/);
  assert.match(selfStudyWorkspace, /30일 문법 루틴/);
  assert.match(selfStudyWorkspace, /\{index \+ 1\} \/ 30/);
  assert.doesNotMatch(selfStudyWorkspace, /\{day\.dayLabel\} · \{day\.dateLabel\}/);
  assert.match(selfStudyWorkspace, /buildDailyRoadmap/);
  assert.match(selfStudyWorkspace, /getDailyPracticePlan/);
  assert.match(selfStudyWorkspace, /isToday \? "\/learn\/self-study\/today"/);
  assert.doesNotMatch(selfStudyWorkspace, /target="_blank"/);
  assert.doesNotMatch(selfStudyWorkspace, /새 탭에서/);
  assert.doesNotMatch(selfStudyWorkspace, /문학 작품, 실생활 자료, 문장 만들기, 개념학습을 매일 복불복으로 만납니다/);
  assert.doesNotMatch(selfStudyPage, /문학 작품, 실생활 자료|복불복으로 만나/);
  assert.doesNotMatch(selfStudyWorkspace, /SituationWritingActivity/);
  assert.match(todayPracticePage, /DailyPracticeToday/);
  assert.match(dailyPracticeToday, /SituationWritingActivity/);
  assert.match(dailyPracticeToday, /ConceptLearningActivity/);
  assert.match(dailyPracticeToday, /practicePlan\.type === "concept-learning"/);
  assert.match(dailyPracticeToday, /practicePlan\.type === "sentence-making"/);
  assert.match(dailyPracticeToday, /practicePlan\.type === "error-correction"/);
  assert.match(dailyPracticeToday, /practicePlan\.type === "sentence-revision"/);
  assert.match(dailyPracticeToday, /activityKind=\{practicePlan\.type\}/);
  assert.match(dailyPracticeToday, /onDailyComplete=\{completePractice\}/);
  assert.match(dailyPracticeToday, /body: JSON\.stringify\(\{ sessionId, practiceDate, completionMode \}\)/);
  assert.match(dailyPracticeToday, /보충 학습 완료/);
  assert.match(dailyPracticeToday, /showOverview=\{false\}/);
  assert.match(dailyPracticeToday, /일 연속 학습/);
  assert.match(selfStudyWorkspace, /매일 한 걸음, 30일 문법 루틴/);
  assert.match(selfStudyWorkspace, /하루 한 걸음, 문법 감각을 이어 가요/);
  assert.match(selfStudyWorkspace, /self-study-heading-stats/);
  assert.doesNotMatch(selfStudyWorkspace, /daily-roadmap-summary/);
  assert.match(selfStudyWorkspace, /completed-late/);
});

test("P3: 스스로 확인하기 질문은 선택지와 같은 카드 안에 표시된다", () => {
  assert.match(conceptChapter, /className="concept-check-legend"/);
  assert.match(conceptChapter, /className="concept-check-question"/);
  assert.match(conceptChapter, /<strong>\{currentCheck\.prompt\}<\/strong>/);
  assert.match(styles, /\.concept-check-legend \{[^}]*position: absolute;[^}]*clip: rect\(0 0 0 0\)/s);
  assert.match(styles, /\.concept-check-question \{[^}]*display: grid;/s);
});

test("P1·P5: 확인 문제는 세 문항의 최초 정오답을 요약하고 오답을 다시 풀게 한다", () => {
  assert.match(conceptChapter, /firstAttemptResults/);
  assert.match(conceptChapter, /1차 결과/);
  assert.match(conceptChapter, /오답 다시 풀기/);
  assert.match(conceptChapter, /다음 오답 풀기/);
  assert.match(conceptChapter, /먼저 세 문항에 모두 답한 뒤 정오답을 확인해요/);
});

test("P1: 챕터 2는 도움 없이 제출과 AI 힌트를 분리하고 제출 뒤 입력을 비운다", () => {
  assert.match(practiceChapter, /sendTurn\("submit"\)/);
  assert.match(practiceChapter, /sendTurn\("hint"\)/);
  assert.match(practiceChapter, /"AI 힌트"/);
  assert.match(practiceChapter, /: "제출"/);
  assert.match(practiceChapter, /if \(supportMode === "submit"\) setDraft\(""\)/);
  assert.doesNotMatch(practiceChapter, /질문과 힌트 받기/);
});

test("P1·P3: 챕터 2는 불필요한 수치를 숨기고 숙달되면 질문을 끝낸다", () => {
  assert.doesNotMatch(practiceChapter, /시도 횟수|대화 기록|현재 도움 단계/);
  assert.doesNotMatch(practiceChapter, /className="evidence-panel"/);
  assert.match(practiceChapter, /response\.activityComplete/);
  assert.match(practiceChapter, /활동 완료/);
  assert.match(practiceChapter, /다음 활동으로/);
  assert.match(practiceChapter, /\[활동 완료 기준\]/);
});

test("P1: 챕터 2는 같은 질문의 답변·힌트 횟수만 세고 정답 공개 뒤 다음 질문을 계속한다", () => {
  assert.match(practiceChapter, /questionAttemptCount/);
  assert.match(practiceChapter, /questionHintCount/);
  assert.match(practiceChapter, /currentQuestion: response\?\.question \|\| currentCoreQuestion/);
  assert.match(practiceChapter, /rawNext\.questionResolution === "reveal_and_advance"/);
  assert.match(practiceChapter, /setQuestionAttemptCount\(0\)/);
  assert.match(practiceChapter, /setQuestionHintCount\(0\)/);
  assert.match(practiceChapter, /rawNext\.questionResolution === "reveal_and_advance"/);
  assert.match(practiceChapter, /이 질문의 정답 확인/);
  assert.match(practiceChapter, /coreQuestionPlan\[nextLearningQuestionCount\]/);
  assert.doesNotMatch(practiceChapter, /setRevealedAnswer|3회 생각 후 정답 확인/);
  assert.match(practiceChapter, /next\.activityComplete/);
});

test("P1·DATA: 오늘의 챌린지 진행을 계정별로 복원하고 완료 활동도 다시 풀 수 있다", () => {
  assert.match(writingStudio, /fetch\("\/api\/challenge-progress"/);
  assert.match(writingStudio, /progressHydrated/);
  assert.match(writingStudio, /initialCompletedActivityIds/);
  assert.match(writingStudio, /initialActivityId/);
  assert.match(writingStudio, /onProgressChange=\{updatePracticeProgress\}/);
  assert.match(practiceChapter, /initialCompletedActivityIds/);
  assert.match(practiceChapter, /onProgressChange\?\./);
  assert.match(conceptChapter, /1장 다시 풀기/);
  assert.match(conceptChapter, /restartChapter/);
  assert.match(conceptChapter, /const chapterUnlocked = completed \|\| chapterComplete/);
});

test("P3: 완료된 AI 활동에서는 다음 과제를 요구하는 윗문장을 숨긴다", () => {
  assert.match(practiceChapter, /response\.activityComplete \? \(/);
  assert.match(practiceChapter, /<p>\{response\.studentMessage\}<\/p>/);
});

test("P2·P3: 챕터 2는 참고 중인 학생 문장을 밝히고 생성 뒤 같은 분석을 반복하지 않는다", () => {
  const firstLesson = getCourseLesson(1, "grammar");
  const creation = firstLesson.practiceActivities.find((activity) => activity.id === "grammar-simple-create");
  const explanation = firstLesson.practiceActivities.find((activity) => activity.id === "grammar-simple-explain");
  assert.match(creation?.completionCriterion ?? "", /문장 성분 분석은 다음 활동/);
  assert.equal(explanation?.usesAnswerFrom, "grammar-simple-create");
  assert.match(practiceChapter, /sourceActivity && sourceAnswer/);
  assert.match(practiceChapter, /AI가 참고한 앞 활동의 내 답/);
  assert.doesNotMatch(practiceChapter, /lastSubmittedAnswer/);
  assert.match(practiceChapter, /rememberPrimaryActivityAnswer/);
  assert.match(practiceChapter, /primaryActivityAnswers/);
  assert.match(practiceChapter, /앞 활동에서 만든 문장/);
  assert.match(practiceChapter, /sourceAnswer/);
  assert.match(practiceChapter, /Chapter 02 · \{lessonNumber\}\/\{lessonCount\}/);
  assert.match(practiceChapter, /\{lessonNumber\}\/\{lessonCount\} · \{selected\.label\}/);
  const dependentActivities = getCourseLessons("grammar")
    .flatMap((lesson) => lesson.practiceActivities)
    .filter((activity) => /앞의 ‘/.test(activity.prompt));
  assert.ok(dependentActivities.length >= 6);
  assert.ok(dependentActivities.every((activity) => activity.usesAnswerFrom));
});

test("MOBILE: 핵심 학습 화면과 답 제출 영역은 좁은 화면에서 한 열로 재배치된다", () => {
  assert.match(styles, /\.concept-header, \.material-header, \.workspace-header \{ display: grid;/);
  assert.match(styles, /\.editor-actions \{ width: 100%; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/);
  assert.match(styles, /\.check-result-summary ol \{ grid-template-columns: 1fr;/);
});

test("스스로 유형 학습 로드맵은 모든 방향에서 노드와 안내 글의 간격을 일정하게 둔다", () => {
  assert.match(styles, /\.daily-path-copy \{[^}]*left: calc\(var\(--node-x\) \+ 76px\);/s);
  assert.match(styles, /\.daily-path-step\.offset-2 \.daily-path-copy \{[^}]*right: calc\(100% - var\(--node-x\) \+ 76px\);/s);
  assert.match(styles, /\.daily-path-step \.daily-path-copy, \.daily-path-step\.offset-2 \.daily-path-copy \{[^}]*right: auto;[^}]*left: 100px;[^}]*text-align: left;/s);
});

test("P1·P2·P3: 틀린 문장 고치기는 오류 표시, 수정, 이유 설명을 차례로 요구한다", () => {
  assert.equal(errorCorrectionItems.length, 6);
  assert.ok(errorCorrectionItems.every((item) => item.incorrectTokenIndexes.length > 0));
  assert.ok(errorCorrectionItems.every((item) => item.acceptedCorrections.length > 0 && item.reasonKeywords.length > 0));
  assert.match(errorCorrectionActivity, /"다듬을 부분 찾기" : "틀린 부분 찾기"/);
  assert.match(errorCorrectionActivity, /문법적으로 잘못된 부분을 골라 밑줄/);
  assert.match(errorCorrectionActivity, /"더 정확하고 읽기 쉽게 다듬기" : "바르게 고치고 이유 쓰기"/);
  assert.match(errorCorrectionActivity, /바르게 고친 문장/);
  assert.match(errorCorrectionActivity, /고친 이유/);
  assert.match(errorCorrectionActivity, /activity: "error"/);
  assert.match(errorCorrectionActivity, /onDailyComplete\?\.\(id, nextMode\)/);
  assert.match(errorCorrectionActivity, /checkErrorCorrectionRevision\(item, correction, reason\)/);
  assert.match(errorCorrectionActivity, /nextAttempts >= 3/);
  assert.match(errorCorrectionActivity, /persistProgress/);
});

test("P3·P4·P5: 문학 활동 대신 호응·접속·문장 길이 조절 문제를 순환한다", () => {
  assert.equal(sentenceRevisionItems.length, 6);
  assert.deepEqual(
    [...new Set(sentenceRevisionItems.map((item) => item.focus))].sort(),
    ["문장 길이 조절", "문장 접속", "주어·서술어 호응"].sort()
  );
  assert.ok(sentenceRevisionItems.every((item) => item.incorrectTokenIndexes.length > 0));
  assert.ok(sentenceRevisionItems.every((item) => item.acceptedCorrections.length > 0 && item.reasonKeywords.length > 0));
  assert.match(errorCorrectionActivity, /문장을 더 정확하고 읽기 쉽게 다듬어요/);
  assert.match(errorCorrectionActivity, /스스로 유형 학습 · \$\{isSentenceRevision \? "문장 다듬기"/);
});

test("P4·P5: 지난 날짜의 보충 학습은 완료로 기록하되 연속 학습에서는 제외한다", () => {
  assert.match(selfStudyWorkspace, /isAvailable = day\.status !== "locked"/);
  assert.match(selfStudyWorkspace, /`\/learn\/self-study\/today\?date=\$\{day\.date\}`/);
  assert.match(selfStudyWorkspace, /연속 학습 기록에는 포함되지 않아요/);
  assert.match(todayPracticePage, /searchParams: Promise/);
  assert.match(dailyPracticeToday, /getSelectablePracticeDate/);
  assert.match(dailyPracticeToday, /if \(practiceCompleted \|\| completingRef\.current\)/);
  assert.match(dailyPracticeToday, /JSON\.stringify\(\{ sessionId, practiceDate, completionMode \}\)/);
  assert.match(selfStudyWorkspace, /status\.startsWith\("completed"\)/);
  assert.match(selfStudyWorkspace, /보충 학습했어요/);
  assert.match(dailyPracticeToday, /연속 학습 기록 제외/);
});

test("학생 학습 탭은 별도 책장 애니메이션 없이 즉시 이동한다", () => {
  assert.match(learnLayout, /LearningBookShell/);
  assert.match(learningBookShell, /className="learning-book-shell"/);
  assert.doesNotMatch(nav, /useBookTurn|turnTo\(/);
  assert.doesNotMatch(learningBookShell, /book-turn-transition|rotateY|setTimeout/);
});

test("P1·P3·P5: 개념학습은 정답 선택 뒤 근거까지 확인하고 도움 완료를 구분한다", () => {
  assert.match(conceptLearningActivity, /getDiagnosticQuestion/);
  assert.match(conceptLearningActivity, /question\.retryHint/);
  assert.match(conceptLearningActivity, /if \(!correct\)/);
  assert.match(conceptLearningActivity, /먼저 내 힘으로 판단해 보세요\. 틀린 뒤에만 단서가 열립니다/);
  assert.match(conceptLearningActivity, /sourceLabel: "스스로 유형 학습 · 개념학습"/);
  assert.match(conceptLearningActivity, /getDiagnosticEvidenceCheck/);
  assert.match(conceptLearningActivity, /근거 확인/);
  assert.match(conceptLearningActivity, /onDailyComplete\?\.\(sessionId, assisted \? "assisted" : "independent"\)/);
  assert.doesNotMatch(conceptLearningActivity, /AI 진단평가/);
});

test("P2·P3·P4: 그림 없이 글로 제시한 상황에서 학생이 먼저 문장을 만들고 질문을 이어 간다", () => {
  assert.equal(situationScenes.length, 6);
  assert.ok(situationScenes.every((scene) => scene.setting.length <= 35));
  assert.ok(situationScenes.every((scene) => !/정리하고|화면을 만들고|위치를 안내|우산을 기울여/.test(scene.setting)));
  assert.ok(situationScenes.every((scene) => !("wordHints" in scene)));
  assert.ok(situationScenes.every((scene) => scene.firstCondition.length > 20));
  assert.ok(situationScenes.every((scene) => !scene.firstCondition.includes("그림")));
  assert.doesNotMatch(situationWritingActivity, /<svg|SituationIllustration|role="img"|situation-figure|그림 관찰/);
  assert.match(situationWritingActivity, /className="situation-prompt"/);
  assert.match(situationWritingActivity, /\[스스로 유형 학습 · 상황으로 문장 만들기\]/);
  assert.match(situationWritingActivity, /내가 만든 문장/);
  assert.match(situationWritingActivity, /sendTurn\("hint"\)/);
  assert.match(situationWritingActivity, /sendTurn\("submit"\)/);
  assert.match(situationWritingActivity, /"AI 힌트"/);
  assert.match(situationWritingActivity, /: "제출"/);
  assert.match(situationWritingActivity, /activity: "create"/);
  assert.match(situationWritingActivity, /\[학생이 만든 문장\]/);
  assert.match(situationWritingActivity, /AI 학습 도우미/);
  assert.match(situationWritingActivity, /\[활동 완료 기준\]/);
  assert.match(situationWritingActivity, /next\.activityComplete\) await onDailyComplete/);
  assert.match(situationWritingActivity, /persistProgress/);
  assert.doesNotMatch(situationWritingActivity, /활용할 수 있는 말|scene\.wordHints/);
  assert.doesNotMatch(situationWritingActivity, /모범 답안|정답 문장:/);
  assert.ok(situationWritingActivity.indexOf('className="coach-card situation-coach"') < situationWritingActivity.indexOf('htmlFor="situation-sentence"'));
  assert.match(styles, /\.situation-writing-shell/);
  assert.match(styles, /\.situation-prompt/);
  assert.doesNotMatch(styles, /\.situation-illustration|\.situation-figure/);
});

test("P1·P2·P3: 모든 문장 만들기는 네 단계로 확장하고 보조 질문은 단계 수에 포함하지 않는다", () => {
  assert.equal(sentenceBuildingQuestions.length, 4);
  assert.match(sentenceBuildingQuestions[0], /주어와 서술어/);
  assert.match(sentenceBuildingQuestions[1], /부속 성분/);
  assert.match(sentenceBuildingQuestions[2], /절.*연결 표현/);
  assert.match(sentenceBuildingQuestions[3], /호응.*최종 문장/);
  assert.match(situationWritingActivity, /\[학습 질문 진행\] \$\{learningQuestionCount\}\/\$\{sentenceBuildingQuestions\.length\}/);
  assert.match(situationWritingActivity, /보조 질문은 네 가지 핵심 질문에 포함하지 않는다/);
  assert.match(situationWritingActivity, /rawNext\.questionResolution === "continue"/);
  assert.match(situationWritingActivity, /rawNext\.questionResolution === "reveal_and_advance"/);
  assert.match(situationWritingActivity, /setLearningQuestionCount\(nextLearningQuestionCount\)/);
});

test("P2·P3: 다음 문장 확장 단계에는 직전 단계에서 제출한 문장을 보여 주고 AI에도 전달한다", () => {
  assert.match(situationWritingActivity, /previousStageSentence/);
  assert.match(situationWritingActivity, /제출한 학생 문장/);
  assert.match(situationWritingActivity, /이전 단계에서 제출한 내 문장/);
  assert.match(situationWritingActivity, /setPreviousStageSentence/);
  assert.match(situationWritingActivity, /위 문장에 현재 단계의 조건을 더해 다시 써 보세요/);
  assert.match(situationWritingActivity, /이전 단계에서 확인한 예시 문장/);
  assert.match(styles, /\.situation-previous-sentence/);
});

test("DATA: 그림 없는 상황 문장 생성 규칙은 프롬프트 v17로 추적한다", () => {
  const migration = read("supabase/migrations/202610070001_add_text_situation_prompt.sql");
  assert.match(migration, /writing-tutor-v17/);
  assert.match(migration, /text-only-situation-sentence-generation/);
});

test("P3·P4: 시는 문법 요소를 고르고 소설은 모든 문장에 직접 표시하고 답한다", () => {
  assert.match(realLifeChapter, /시에서 표현 효과를 만드는 문법 요소가 드러난 구절을 고르시오/);
  assert.match(realLifeChapter, /작품의 모든 문장을 차례로 살펴보고, 문장 구조의 단서에 밑줄을 그으시오/);
  assert.match(realLifeChapter, /isPoem/);
  assert.match(realLifeChapter, /문법 요소 탐구 구절/);
  assert.match(realLifeChapter, /novelSentenceIndex/);
  assert.match(realLifeChapter, /completedNovelSentenceIndexes/);
  assert.match(realLifeChapter, /markedNovelTokenIndexes/);
  assert.match(realLifeChapter, /novelStructureOptions/);
  assert.match(realLifeChapter, /novel-sentence-progress-list/);
  assert.match(realLifeChapter, /novel-token marked/);
  assert.match(realLifeChapter, /잘 모르겠어요/);
  assert.match(realLifeChapter, /한 가지 내용/);
  assert.match(realLifeChapter, /둘 이상의 내용/);
  assert.match(realLifeChapter, /selectedSentences/);
  assert.match(realLifeChapter, /submitLiteratureSelection/);
  assert.match(realLifeChapter, /prepareNovelQuestion/);
  assert.match(realLifeChapter, /advanceNovelSentence/);
  assert.match(realLifeChapter, /selectNovelSentence/);
  assert.match(realLifeChapter, /novelSentenceWork/);
  assert.match(realLifeChapter, /표시 완료하고 질문 보기/);
  assert.match(realLifeChapter, /submit\("hint"\)/);
  assert.match(realLifeChapter, /submit\("submit"\)/);
  assert.match(realLifeChapter, /다음 문장으로/);
  assert.match(realLifeChapter, /모든 문장 활동을 마쳤어요/);
  assert.match(realLifeChapter, /모든 문장은 처음부터 열려 있습니다/);
  assert.match(realLifeChapter, /열어 보기/);
  assert.match(realLifeChapter, /summary-marked-token/);
  assert.match(realLifeChapter, /literatureSelectionSubmitted/);
  assert.match(styles, /\.novel-token\.marked/);
  assert.match(styles, /\.novel-sentence-progress-list/);
  assert.doesNotMatch(realLifeChapter, /literature-inline-draft/);
  assert.doesNotMatch(realLifeChapter, /표시할 문장을 먼저 고르세요/);
  assert.doesNotMatch(realLifeChapter, /차례를 기다려요/);
  assert.doesNotMatch(realLifeChapter, /작품에서 고른 문장과 구조 판단/);
  assert.doesNotMatch(styles, /literature-poem \.literature-sentence-list \{ grid-template-columns: repeat\(2/);
  assert.match(styles, /literature-poem \.literature-sentence-list \{ width: min\(100%, 720px\)/);
  assert.match(agentTurnApi, /grammarRealLifeMaterials/);
  assert.match(agentTurnApi, /removeTrustedCurriculumPassages/);
});

test("P1·P3: 스스로 유형학습 AI 활동은 과제 아래에서 힌트와 제출을 나누고 전체 완료 기준을 확인한다", () => {
  const situationCoach = situationWritingActivity.indexOf('className="coach-card situation-coach"');
  const situationTask = situationWritingActivity.indexOf('className="situation-condition"');
  const situationDraft = situationWritingActivity.indexOf('htmlFor="situation-sentence"');
  assert.ok(situationTask < situationCoach && situationCoach < situationDraft);
  assert.match(situationWritingActivity, /next\.question !== currentQuestion \|\| next\.activityComplete/);
  assert.match(situationWritingActivity, /if \(next\.activityComplete\) await onDailyComplete/);

  const realLifeTask = realLifeChapter.indexOf('className="real-life-task"');
  const realLifeCoach = realLifeChapter.indexOf('<AiCoach response={response} />', realLifeTask);
  const realLifeDraft = realLifeChapter.indexOf('htmlFor="real-life-draft"', realLifeTask);
  assert.ok(realLifeTask < realLifeCoach && realLifeCoach < realLifeDraft);
  assert.match(realLifeChapter, /next\.question !== currentQuestion \|\| next\.activityComplete/);
  assert.match(realLifeChapter, /dailySequenceComplete/);
  assert.match(realLifeChapter, /questionAttemptCount/);
  assert.match(realLifeChapter, /questionHintCount/);
  assert.doesNotMatch(realLifeChapter, /if \(!selectionTurn\) await onDailyComplete/);
});

test("P1·P3·DATA: 실생활 자료는 세 단계를 순서대로 열고 핵심 질문 세 개와 진행 상태를 복원한다", () => {
  assert.match(realLifeChapter, /realLifeModeOrder/);
  assert.match(realLifeChapter, /isModeUnlocked/);
  assert.match(realLifeChapter, /앞 활동을 마치면 열려요/);
  assert.match(realLifeChapter, /\[학습 질문 진행\] \$\{learningQuestionCount\}\/3/);
  assert.match(realLifeChapter, /\[일일 활동 마지막 단계\] \$\{mode === "rewrite" \? "예" : "아니요"\}/);
  assert.match(agentTurnApi, /if \(result\.response\.activityComplete\)/);
  assert.match(realLifeChapter, /setSessionId\(null\)/);
  assert.match(realLifeChapter, /보조 질문은 횟수에 포함하지 않아요/);
  assert.match(realLifeChapter, /dailySequenceComplete/);
  assert.match(realLifeChapter, /\/api\/daily-practice\/state/);
  assert.match(dailyPracticeToday, /practiceDate=\{practiceDate\}/);
  assert.match(dailyPracticeStateApi, /\.eq\("user_id", auth\.user\.id\)/);
  assert.match(dailyPracticeStateApi, /revision_reason/);
  assert.match(dailyPracticeStateApi, /stateSchema/);
  assert.match(realLifeChapter, /assistedModes/);
  assert.match(dailyPracticeStateApi, /assistedModes/);
  assert.match(realLifeChapter, /sequentialDailyPractice && completedModes\.includes\(mode\)/);
  assert.match(realLifeChapter, /도움을 받아 마쳤어요/);
  assert.match(styles, /\.practice-mode\.assisted/);
  assert.doesNotMatch(realLifeChapter, /objectiveQuestionKey:[\s\S]{0,100}: ""/);
});

test("P3·P4·P5: 이전 원문 유지형 고쳐 쓰기 진행은 새 오류 문장 활동으로 초기화한다", () => {
  assert.match(realLifeChapter, /obsoleteRewriteQuestions/);
  assert.match(realLifeChapter, /const restartRewrite = saved\.mode === "rewrite"/);
  assert.match(realLifeChapter, /setLearningQuestionCount\(restartRewrite \? 0 : saved\.learningQuestionCount\)/);
  assert.match(realLifeChapter, /\[고쳐 쓸 문장\] \$\{material\.rewriteTarget\}/);
});

test("학생 홈은 산세리프 글꼴과 실제 데이터 기반 학습 현황을 제공한다", () => {
  assert.doesNotMatch(layout, /Noto_Serif_KR/);
  assert.match(layout, /Noto_Sans_KR/);
  assert.match(dashboard, /스스로 해결한 유형/);
  assert.match(dashboard, /도움이 필요한 영역/);
  assert.match(dashboard, /현재 비계 수준/);
  assert.match(dashboard, /추천 다음 활동/);
  assert.match(dashboard, /scaffoldLabel/);
  assert.match(styles, /learning-status-list/);
  assert.match(styles, /hunminjeongeum-glyphs\.png/);
});

test("학생 학습 정보 구조는 비대칭 홈과 번호형 상단 탭, 편집형 차시 목차를 사용한다", () => {
  assert.match(dashboard, /dashboard-card-\$\{index \+ 1\}/);
  assert.match(dashboard, /dashboard-card-index/);
  assert.match(nav, /student-learning-tabs/);
  assert.match(nav, /student-learning-index/);
  assert.match(nav, /note: "배우기"/);
  assert.match(writingStudio, /course-map-feature/);
  assert.match(writingStudio, /course-feature-art/);
  assert.match(writingStudio, /오늘의 <br \/>챌린지/);
  assert.match(writingStudio, /\{lessonNumber\} \/ \{courseLessons\.length\}/);
  assert.doesNotMatch(writingStudio, /lessonKeywords/);
  assert.doesNotMatch(writingStudio, /<strong>\{lessonKeywords/);
  assert.doesNotMatch(writingStudio, /기본|연결|확장|표현|변형|활용/);
  assert.match(writingStudio, /<strong>핵심 질문<\/strong>/);
  assert.match(writingStudio, /<div className="course-feature-art">[\s\S]*?<p className="course-key-question">/);
  assert.doesNotMatch(writingStudio, /aria-hidden="true">語/);
  assert.doesNotMatch(writingStudio, /<strong>\{lessonNumber\}차시 핵심 질문<\/strong>/);
  assert.match(writingStudio, /course-map-index/);
  assert.match(styles, /--blue: #405965/);
  assert.match(styles, /--plum: #6f5664/);
  assert.match(styles, /\.student-dashboard-cards \{[^}]*grid-template-columns: minmax\(0, 1\.4fr\) minmax\(320px, \.75fr\)/s);
  assert.match(styles, /\.course-map-feature \{[^}]*grid-template-columns: minmax\(330px, \.78fr\) minmax\(540px, 1\.22fr\)/s);
  assert.match(styles, /\.course-map-feature \{[^}]*min-height: 260px;/s);
  assert.match(styles, /\.course-feature-art \{[^}]*min-height: 260px;/s);
  assert.match(styles, /문득문득 ver\.5\.3: 압축형 챌린지 표지와 한 화면 모바일 탭/);
  assert.match(styles, /\.course-map-feature \{\s*min-height: 150px;[\s\S]*?grid-template-columns: minmax\(300px, \.72fr\) minmax\(440px, 1\.28fr\);/);
  assert.match(styles, /\.course-feature-art \{ min-height: 150px; \}/);
});

test("오늘의 챌린지 활동 화면은 중복 핵심 질문 카드를 표시하지 않는다", () => {
  assert.doesNotMatch(conceptChapter, /lesson-question-card/);
  assert.doesNotMatch(practiceChapter, /lesson-question-card/);
  assert.doesNotMatch(realLifeChapter, /lesson-question-card/);
  assert.match(writingStudio, /course-key-question/);
});

test("RESPONSIVE: 한국어는 어절 단위로 줄바꿈하고 모바일·태블릿을 별도 조판한다", () => {
  assert.match(styles, /word-break: keep-all;/);
  assert.match(styles, /overflow-wrap: break-word;/);
  assert.doesNotMatch(styles, /overflow-wrap: anywhere;/);
  assert.match(styles, /@media \(min-width: 641px\) and \(max-width: 1024px\)/);
  assert.match(styles, /@media \(min-width: 1025px\)/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*text-wrap: pretty;/);
  assert.match(styles, /\.daily-path-step\.offset-0 \{ --node-x: 12% !important; \}/);
  assert.match(styles, /\.daily-path-step\.offset-2 \{ --node-x: 88% !important; \}/);
  assert.match(styles, /문득문득 ver\.5\.3[\s\S]*@media \(max-width: 640px\)[\s\S]*\.student-learning-nav \.student-learning-tabs \{[^}]*display: grid;[^}]*grid-template-columns: repeat\(3, minmax\(0, 1fr\)\);[^}]*overflow: visible;/);
  assert.match(styles, /@media \(max-width: 640px\)[\s\S]*\.course-map-feature \{[\s\S]*grid-template-columns: 1fr;[\s\S]*overflow: hidden;/);
  assert.match(styles, /\.story-step-0 \.v3-story-panel\.panel-1 \{ color: var\(--ink\); \}/);
});

test("SCROLL: 챕터 전환 메뉴는 학습 내용을 가리는 고정 여백을 만들지 않는다", () => {
  assert.match(styles, /\.chapter-switcher,\s*\.chapter-switcher\.two-chapters \{[^}]*position: relative;[^}]*top: auto;/s);
  assert.match(styles, /\.chapter-switcher,\s*\.chapter-switcher\.two-chapters \{[^}]*backdrop-filter: none;/s);
});

test("PRIVACY: 오답은 학생별 RLS로 격리되고 오답노트는 로그인한 학생 행만 조회한다", () => {
  assert.match(migration, /alter table public\.wrong_answers enable row level security/);
  assert.match(migration, /user_id = auth\.uid\(\)/);
  assert.match(migration, /private\.is_teacher_of\(user_id\)/);
  assert.match(wrongNotesPage, /\.eq\("user_id", user\.id\)/);
});

test("P1·P3·PRIVACY: 오답은 그 자리에서 기존 문항과 유사 문항 두 개를 모두 해결해야 완료된다", () => {
  assert.match(wrongNoteReviewList, /오답 다시 풀기/);
  assert.match(wrongNoteReviewList, /비슷한 유형 두 문제를 모두 해결/);
  assert.match(wrongNoteReviewList, /action: "check-review"/);
  assert.match(wrongAnswerApi, /parsed\.data\.answers\.length === practice\.questions\.length/);
  assert.match(wrongAnswerApi, /\.eq\("user_id", auth\.user\.id\)/);
  assert.match(wrongAnswerApi, /resolved_at: new Date\(\)\.toISOString\(\)/);
  assert.doesNotMatch(wrongNoteReviewList, /correctOptionIds/);
});
