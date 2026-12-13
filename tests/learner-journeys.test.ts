import assert from "node:assert/strict";
import test from "node:test";
import { deriveLearningEvidence } from "../src/lib/agent/learning-evidence.ts";
import { applyObjectiveAnswerEvidence } from "../src/lib/agent/objective-answer-evaluator.ts";
import { applyTutorResponsePolicy } from "../src/lib/agent/response-policy.ts";
import { agentResponseSchema, turnRequestSchema, type Activity, type AgentResponse } from "../src/lib/agent/schema.ts";
import { advanceConceptCheck, canCompleteConceptChapter, getNextUnresolvedConceptCheck, isConceptCheckComplete } from "../src/lib/curriculum/concept-check-flow.ts";
import { checkErrorCorrectionRevision, getErrorCorrectionItem } from "../src/lib/curriculum/error-correction.ts";
import { grammarSixLessonCourse } from "../src/lib/curriculum/five-lesson-course.ts";
import { grammarElementLessons, evaluateGrammarConceptCheck } from "../src/lib/curriculum/grammar-elements.ts";
import { grammarSummarySections, isGrammarSummaryAnswerCorrect } from "../src/lib/curriculum/grammar-summary-notebook.ts";
import { buildPracticeCoreQuestions } from "../src/lib/curriculum/practice-question-plan.ts";
import { buildRealLifeCoreQuestions, grammarRealLifeMaterials, realLifePracticeModes } from "../src/lib/curriculum/real-life-materials.ts";
import { sentenceBuildingQuestions, situationScenes } from "../src/lib/curriculum/situation-writing.ts";
import { getDiagnosticEvidenceCheck, getDiagnosticQuestion, grammarDiagnosticQuestions, scoreDiagnosticAnswers } from "../src/lib/diagnosis/grammar-diagnostic.ts";
import { addCalendarDays, buildDailyRoadmap, getDailyPracticePlan, getSelectablePracticeDate } from "../src/lib/learning/daily-practice.ts";
import { rememberPrimaryActivityAnswer } from "../src/lib/learning/primary-activity-answer.ts";
import { buildWrongNotePractice, checkWrongNotePracticeAnswers, type WrongNoteRecord } from "../src/lib/learning/wrong-note-practice.ts";
import { challengeAnswers, realLifeAnswers } from "./fixtures/learner-answers.ts";

const learners = [
  { name: "기초", diagnosticMistakes: [1, 2, 3, 4, 5, 6], wrong: "잘 모르겠어요." },
  { name: "중간", diagnosticMistakes: [2, 7], wrong: "그냥 뜻이 더 자세해져요." },
  { name: "상급", diagnosticMistakes: [], wrong: "" }
] as const;
type Learner = typeof learners[number];

const buildingAnswers = {
  "rainy-gate": ["학생들이 만났다.", "학생들이 정문에서 만났다.", "비가 내려서 두 학생이 정문에서 만나 우산을 같이 썼다.", "아침에 비가 내려서 정문에서 만난 두 학생이 우산을 함께 썼다."],
  "library-help": ["학생이 물었다.", "학생이 도서관에서 자료 위치를 물었다.", "학생이 도서관에서 자료 위치를 묻자 사서 선생님이 서가를 알려 주셨다.", "학생이 도서관에서 자료 위치를 묻자 사서 선생님께서 참고 서가를 알려 주셨다."],
  "group-presentation": ["학생들이 준비한다.", "학생들이 교실에서 발표를 준비한다.", "학생들이 교실에서 발표를 준비하고 민지가 발표 순서를 정한다.", "두 학생이 교실에서 발표 자료를 준비하고 민지가 발표 순서를 정한다."],
  "science-experiment": ["학생들이 준비한다.", "학생들이 과학실에서 도구를 준비한다.", "학생들이 과학실에서 도구를 준비하고 관찰 기록을 시작한다.", "학생들이 과학실에서 실험 도구를 준비한 뒤 관찰 내용을 기록한다."],
  "lunch-campaign": ["학생들이 활동한다.", "학생들이 점심시간에 캠페인을 한다.", "학생들이 점심시간에 캠페인을 하고 먹을 만큼만 음식을 받는다.", "학생들은 점심시간에 음식물 쓰레기를 줄이는 캠페인에 참여하고 먹을 만큼만 음식을 받는다."],
  "school-broadcast": ["학생이 방송한다.", "학생이 방송실에서 안내를 읽는다.", "학생이 방송실에서 안내를 읽고 친구가 소리를 확인한다.", "학생이 방송실에서 아침 안내를 읽는 동안 친구는 소리 크기를 확인한다."]
};

function playTutor(
  learner: Learner,
  activity: Activity,
  questions: readonly string[],
  answers: readonly string[],
  context = "",
  materialMode?: string
) {
  let usedAssistance = false;
  let turns = 0;
  let revealed = 0;
  let primary: Readonly<Record<string, string>> = {};
  questions.forEach((question, index) => {
    let misses = 0;
    let hints = 0;
    const actions = learner.name === "기초" && index % 2 === 0
      ? ["miss", "hint", "miss"] as const
      : learner.name === "중간" && index === 1
        ? ["miss", "correct"] as const
        : ["correct"] as const;
    for (const action of actions) {
      turns += 1;
      const correct = action === "correct";
      const text = correct ? answers[index] : learner.wrong;
      const request = turnRequestSchema.parse({
        sessionId: `qa-${learner.name}`,
        activity,
        message: [
          context, `[학습 질문 진행] ${index}/${questions.length}`, "[활동 완료 기준] 모든 핵심 질문에 답했다.",
          questions === sentenceBuildingQuestions ? "[학생이 만든 문장]" : "[학생 답]", text
        ].join("\n"),
        supportMode: action === "hint" ? "hint" : "submit",
        currentQuestion: question,
        objectiveQuestionKey: materialMode ? `${materialMode}:${index}` : undefined,
        questionAttemptCount: misses,
        questionHintCount: hints
      });
      // The assessment is a fixture. The request validator, override rules and
      // progression/evidence policies are the production implementations.
      const assessment: AgentResponse = agentResponseSchema.parse({
        mode: "question",
        answerStatus: correct ? "met" : action === "hint" ? "not_answered" : learner.name === "중간" ? "partial" : "incorrect",
        questionResolution: correct ? "advance" : "continue",
        resolvedQuestionAnswer: misses + hints >= 2 && !correct ? answers[index].slice(0, 360) : "",
        scaffoldLevel: 0,
        studentMessage: correct ? "핵심 조건을 확인했어요." : "먼저 표현 하나만 찾아보세요.",
        question: correct ? questions[index + 1] ?? "" : "근거가 되는 말 하나를 골라 보세요.",
        focusConcepts: [],
        observations: [],
        nextAction: "explain",
        activityComplete: false,
        masteryEvidence: [],
        safety: { blocked: false, reason: null }
      });
      const result = applyTutorResponsePolicy(request, applyObjectiveAnswerEvidence(request, assessment));
      const accepted = result.answerStatus === "met" && result.questionResolution !== "continue";
      primary = rememberPrimaryActivityAnswer(primary, "activity", text, index, accepted);
      if (correct) {
        assert.equal(result.questionResolution, index === questions.length - 1 ? "complete" : "advance", question);
        if (result.activityComplete) {
          assert.equal(deriveLearningEvidence(activity, result, "submit", usedAssistance).independentSuccess, !usedAssistance);
        }
      } else {
        usedAssistance = true;
        assert.equal(result.activityComplete, false);
        if (misses + hints >= 2) {
          assert.equal(result.questionResolution, "reveal_and_advance", question);
          assert.ok(result.resolvedQuestionAnswer);
          revealed += 1;
        } else {
          assert.equal(result.questionResolution, "continue", question);
          assert.equal(result.resolvedQuestionAnswer, "");
          if (action === "hint") hints += 1;
          else misses += 1;
        }
      }
    }
  });
  assert.equal(primary.activity, learner.name === "기초" ? undefined : answers[0]);
  return { primary, turns, revealed, usedAssistance };
}

function tryWrongNote(note: WrongNoteRecord) {
  const review = buildWrongNotePractice(note);
  assert.ok(review, note.problemId);
  const answers: string[][] = [];
  for (const question of review.questions) {
    const incorrect = question.options.find((option) => !question.correctOptionIds.includes(option.id));
    assert.ok(incorrect);
    assert.equal(checkWrongNotePracticeAnswers(review, [...answers, [incorrect.id]]), false);
    answers.push(question.correctOptionIds);
    assert.equal(checkWrongNotePracticeAnswers(review, answers), true);
  }
  assert.equal(answers.length, 3);
}

function chooseOption(
  notes: WrongNoteRecord[],
  problem: { options: { id: string; label: string }[]; answer: string; prompt: string },
  metadata: Omit<WrongNoteRecord, "id" | "question" | "submittedAnswer">,
  miss: boolean
) {
  const incorrect = problem.options.find((option) => option.id !== problem.answer);
  assert.ok(incorrect);
  if (miss) notes.push({ ...metadata, id: metadata.problemId, question: problem.prompt, submittedAnswer: incorrect.label });
  return miss ? incorrect.id : problem.answer;
}

for (const learner of learners) {
  test(`가상 학습자 ${learner.name}: 진단 → 챌린지 6차시 → 일일 학습 30회 → 오답노트`, (t) => {
    const notes: WrongNoteRecord[] = [];
    const diagnosticAnswers = Object.fromEntries(grammarDiagnosticQuestions.map((item, index) => [
      item.id, chooseOption(notes, item, { source: "diagnosis", problemId: item.id, problemTitle: item.domain, feedbackHint: item.retryHint },
        (learner.diagnosticMistakes as readonly number[]).includes(index))
    ]));
    const score = scoreDiagnosticAnswers(diagnosticAnswers);
    assert.equal(score, grammarDiagnosticQuestions.length - learner.diagnosticMistakes.length);

    let checks = 0;
    let activities = 0;
    let tutorTurns = 0;
    let reveals = 0;
    let assistedDays = 0;
    const count = (result: ReturnType<typeof playTutor>) => {
      tutorTurns += result.turns;
      reveals += result.revealed;
      return result;
    };
    for (const lesson of grammarSixLessonCourse) {
      const concept = grammarElementLessons.find((item) => item.id === lesson.conceptLessonId);
      assert.ok(concept);
      const problems = [concept.check, ...(concept.extraChecks ?? [])];
      const passed: number[] = [];
      const submitted: number[] = [];
      problems.forEach((problem, index) => {
        const choice = chooseOption(notes, problem, { source: "challenge", problemId: `grammar-${lesson.number}-${concept.id}-check-${index + 1}`, problemTitle: lesson.title, feedbackHint: problem.retryHint ?? problem.reflection },
          learner.name === "기초" || (learner.name === "중간" && index === 1));
        if (evaluateGrammarConceptCheck(concept.id, choice)?.correct) passed.push(index);
        submitted.push(index);
        assert.equal(advanceConceptCheck(index, problems.length, submitted), Math.min(index + 1, problems.length - 1));
        checks += 1;
      });
      let retry = getNextUnresolvedConceptCheck(problems.length, passed);
      while (retry !== null) {
        assert.equal(evaluateGrammarConceptCheck(concept.id, problems[retry].answer)?.correct, true);
        passed.push(retry);
        retry = getNextUnresolvedConceptCheck(problems.length, passed);
      }
      if (lesson.number === 6) {
        assert.equal(canCompleteConceptChapter(true, true, false), false);
        for (const blank of grammarSummarySections.flatMap((section) => section.blanks)) {
          assert.equal(isGrammarSummaryAnswerCorrect(blank, blank.answers[0]), true);
        }
      }
      assert.ok(canCompleteConceptChapter(isConceptCheckComplete(problems.length, passed), lesson.number === 6, true));
      for (const activity of lesson.practiceActivities) {
        const answers = challengeAnswers[activity.id];
        assert.ok(answers, activity.id);
        count(playTutor(learner, activity.activity, buildPracticeCoreQuestions(activity), answers, activity.prompt));
        activities += 1;
      }
    }

    const start = "2026-10-01";
    const done: string[] = [];
    const helped: string[] = [];
    const types = new Map<string, number>();
    for (let day = 0; day < 30; day += 1) {
      const date = addCalendarDays(start, day);
      const plan = getDailyPracticePlan(date);
      // Advance the simulated calendar to test future dates under the normal rule.
      assert.equal(getSelectablePracticeDate(date, date), date);
      assert.notEqual(getSelectablePracticeDate(addCalendarDays(date, 1), date), addCalendarDays(date, 1));
      types.set(plan.type, (types.get(plan.type) ?? 0) + 1);
      const miss = learner.name === "기초" || (learner.name === "중간" && day % 2 === 0);
      let assisted = miss;
      if (plan.type === "sentence-making") {
        const scene = situationScenes.find((item) => item.id === plan.materialId);
        assert.ok(scene);
        assisted = count(playTutor(learner, "create", sentenceBuildingQuestions, buildingAnswers[scene.id], scene.setting)).usedAssistance;
      } else if (plan.type === "authentic") {
        const material = grammarRealLifeMaterials.find((item) => item.id === plan.materialId);
        assert.ok(material?.rewriteTarget);
        assert.equal(material.genre, undefined);
        assisted = false;
        for (const mode of realLifePracticeModes) {
          const questions = buildRealLifeCoreQuestions(material, mode.id);
          const key = `${material.id}:${mode.id}`;
          const answers = realLifeAnswers[key];
          assert.ok(answers, key);
          const result = count(playTutor(learner, "authentic", questions, answers, material.content, key));
          assisted ||= result.usedAssistance;
        }
      } else if (plan.type === "concept-learning") {
        const item = getDiagnosticQuestion(plan.materialId);
        assert.ok(item);
        chooseOption(notes, item, { source: "self-study", problemId: `daily-concept-${item.id}`, problemTitle: item.domain, feedbackHint: item.retryHint }, miss);
        const evidence = getDiagnosticEvidenceCheck(item.id);
        assert.ok(evidence.options.some((option) => option.id === evidence.answer));
      } else {
        const item = getErrorCorrectionItem(plan.materialId);
        assert.equal(item.id, plan.materialId);
        if (miss) {
          assert.equal(checkErrorCorrectionRevision(item, item.tokens.join(" "), "잘 모르겠어요.").correctionAccepted, false);
          assert.equal(checkErrorCorrectionRevision(item, item.acceptedCorrections[0], "이게 맞아요.").reasonAccepted, false);
        }
        assert.deepEqual(checkErrorCorrectionRevision(item, item.acceptedCorrections[0], item.explanation), {
          correctionAccepted: true, reasonAccepted: true
        }, item.id);
        if (miss) notes.push({
          id: date, source: "self-study", problemId: `daily-${plan.type}-${item.id}`, problemTitle: item.title,
          question: item.tokens.join(" "), submittedAnswer: "첫 부분", feedbackHint: item.selectionHint
        });
      }
      done.push(date);
      if (assisted) {
        helped.push(date);
        assistedDays += 1;
      }
    }
    assert.deepEqual([...types.values()], [6, 6, 6, 6, 6]);
    const roadmap = buildDailyRoadmap(addCalendarDays(start, 29), done, [start], helped, 29, 0);
    assert.equal(roadmap.length, 30);
    assert.equal(roadmap[0].status, learner.name === "상급" ? "completed-late" : "completed-assisted-late");
    notes.forEach(tryWrongNote);
    t.diagnostic(JSON.stringify({ score, checks, activities, daily: done.length, assistedDays, tutorTurns, reveals, wrongNotes: notes.length }));
  });
}
