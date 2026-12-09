import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Plus,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  GradeBand,
  QuizAttempt,
  QuizDefinition,
  QuizQuestion,
  SubjectFilter,
  SubjectName,
  UserProfile,
} from '../types/school';
import {
  ALL_SUBJECTS,
  getGradeBand,
  matchesSubjectFilter,
} from '../data/curriculumData';

import type { TranslationBundle } from '../i18n/translations';

interface QuizzesViewProps {
  user: User | null;
  profile: UserProfile | null;
  isTeacher: boolean;
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  quizzes: QuizDefinition[];
  attempts: QuizAttempt[];
  onRequireAuth: () => void;
  t: TranslationBundle;
}

export function QuizzesView({
  user,
  profile,
  isTeacher,
  selectedBand,
  selectedGrade,
  selectedSubject,
  quizzes,
  attempts,
  onRequireAuth,
  t,
}: QuizzesViewProps) {
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submittedResult, setSubmittedResult] = useState<{
    score: number;
    total: number;
    percentage: number;
  } | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [localAttempts, setLocalAttempts] = useState<QuizAttempt[]>([]);

  // Teacher quiz builder
  const [showCreateQuiz, setShowCreateQuiz] = useState(false);
  const [qTitle, setQTitle] = useState('');
  const [qSubject, setQSubject] = useState<SubjectName>(
    selectedSubject === 'all' ? 'Mathematics' : selectedSubject
  );
  const [qTopic, setQTopic] = useState('');
  const [qGrade, setQGrade] = useState<number>(selectedGrade ?? 8);
  const [qDuration, setQDuration] = useState<number>(10);
  const [qPrompt, setQPrompt] = useState('');
  const [optA, setOptA] = useState('');
  const [optB, setOptB] = useState('');
  const [optC, setOptC] = useState('');
  const [optD, setOptD] = useState('');
  const [correctIdx, setCorrectIdx] = useState<number>(0);
  const [qExplanation, setQExplanation] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<QuizQuestion[]>([]);
  const [creatingQuiz, setCreatingQuiz] = useState(false);

  const filteredQuizzes = quizzes.filter((quiz) => {
    if (selectedGrade !== null && quiz.grade !== selectedGrade) return false;
    if (selectedBand !== 'all' && getGradeBand(quiz.grade) !== selectedBand) {
      return false;
    }
    if (!matchesSubjectFilter(selectedSubject, quiz.subject, quiz.topic)) {
      return false;
    }
    return true;
  });

  const activeQuiz = quizzes.find((q) => q.id === activeQuizId) ?? null;

  useEffect(() => {
    if (!activeQuiz || submittedResult) return;
    if (secondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeQuiz?.id, submittedResult, secondsLeft]);

  const startQuiz = (quiz: QuizDefinition) => {
    setActiveQuizId(quiz.id);
    setAnswers({});
    setSubmittedResult(null);
    setSecondsLeft(quiz.durationMinutes * 60);
  };

  const handleSubmitQuiz = async () => {
    if (!activeQuiz) return;
    let score = 0;
    activeQuiz.questions.forEach((q) => {
      if (answers[q.id] === q.correctIndex) {
        score += 1;
      }
    });
    const total = activeQuiz.questions.length;
    const percentage = Math.round((score / Math.max(1, total)) * 100);
    setSubmittedResult({ score, total, percentage });

    const attemptId = `att_${Date.now()}`;
    const localAttempt: QuizAttempt = {
      id: attemptId,
      quizId: activeQuiz.id,
      quizTitle: activeQuiz.title,
      grade: activeQuiz.grade,
      studentId: user?.uid ?? 'guest',
      studentName: profile?.displayName || user?.displayName || 'Student',
      score,
      totalQuestions: total,
      percentage,
      answersSummary: `Scored ${score}/${total} (${percentage}%)`,
    };

    if (!user) {
      setLocalAttempts((prev) => [localAttempt, ...prev]);
      return;
    }

    const path = `quizAttempts/${attemptId}`;
    try {
      await setDoc(doc(db, 'quizAttempts', attemptId), {
        id: attemptId,
        quizId: activeQuiz.id,
        quizTitle: activeQuiz.title.slice(0, 160),
        grade: activeQuiz.grade,
        studentId: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(
          0,
          100
        ),
        score,
        totalQuestions: total,
        percentage,
        answersSummary: `Scored ${score}/${total} (${percentage}%)`.slice(
          0,
          2000
        ),
        completedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
  };

  const handleAddDraftQuestion = () => {
    if (
      !qPrompt.trim() ||
      !optA.trim() ||
      !optB.trim() ||
      !optC.trim() ||
      !optD.trim()
    ) {
      return;
    }
    setDraftQuestions((prev) => [
      ...prev,
      {
        id: `q_${Date.now()}_${prev.length + 1}`,
        prompt: qPrompt.trim(),
        options: [optA.trim(), optB.trim(), optC.trim(), optD.trim()],
        correctIndex: correctIdx,
        explanation:
          qExplanation.trim() || 'Review this concept in your class notes.',
      },
    ]);
    setQPrompt('');
    setOptA('');
    setOptB('');
    setOptC('');
    setOptD('');
    setQExplanation('');
  };

  const handlePublishQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!qTitle.trim() || draftQuestions.length === 0) return;
    setCreatingQuiz(true);
    const quizId = `quiz_${Date.now()}`;
    const path = `quizzes/${quizId}`;
    try {
      await setDoc(doc(db, 'quizzes', quizId), {
        id: quizId,
        title: qTitle.trim().slice(0, 160),
        grade: qGrade,
        topic: `${qSubject} · ${qTopic.trim() || 'Core Quiz'}`.slice(0, 100),
        durationMinutes: Math.max(2, Math.min(120, qDuration)),
        createdBy: user.uid,
        creatorName: (profile?.displayName || user.displayName || 'Teacher').slice(
          0,
          100
        ),
        questions: draftQuestions.slice(0, 20),
        status: 'published',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setShowCreateQuiz(false);
      setQTitle('');
      setQTopic('');
      setDraftQuestions([]);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setCreatingQuiz(false);
    }
  };

  const formatTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const combinedAttempts = user ? attempts : localAttempts;

  if (activeQuiz) {
    const answeredCount = Object.keys(answers).length;
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs text-slate-500 mb-1 tabular-nums">
              Class {activeQuiz.grade} · {activeQuiz.topic} ·{' '}
              {activeQuiz.questions.length} Questions
            </p>
            <h1 className="text-xl font-bold text-slate-900">
              {activeQuiz.title}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {!submittedResult && (
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-slate-700 bg-slate-100 px-3 py-1.5 rounded-lg tabular-nums">
                <Clock className="w-3.5 h-3.5 text-blue-700" />
                <span>{formatTimer(secondsLeft)}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => setActiveQuizId(null)}
              className="px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200"
            >
              Back to Quizzes
            </button>
          </div>
        </div>

        {submittedResult && (
          <div className="bg-white border border-emerald-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-emerald-700 mb-1">
                Quiz Completed
              </p>
              <h2 className="text-2xl font-bold text-slate-900 tabular-nums">
                Score: {submittedResult.score} / {submittedResult.total} (
                {submittedResult.percentage}%)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Review each question and explanation below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => startQuiz(activeQuiz)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retake Quiz</span>
            </button>
          </div>
        )}

        <div className="space-y-4">
          {activeQuiz.questions.map((q, idx) => {
            const chosen = answers[q.id];
            return (
              <div
                key={q.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <p className="text-sm font-semibold text-slate-900">
                  <span className="font-mono text-blue-700 mr-2 tabular-nums">
                    Q{idx + 1}.
                  </span>
                  {q.prompt}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {q.options.map((opt, optIdx) => {
                    const isSelected = chosen === optIdx;
                    const isCorrect = q.correctIndex === optIdx;

                    let style =
                      'border-slate-200 bg-white text-slate-800 hover:bg-slate-50';
                    if (submittedResult) {
                      if (isCorrect) {
                        style =
                          'border-emerald-500 bg-emerald-50 text-emerald-950 font-semibold';
                      } else if (isSelected && !isCorrect) {
                        style =
                          'border-red-400 bg-red-50 text-red-900 font-medium';
                      }
                    } else if (isSelected) {
                      style =
                        'border-blue-700 bg-blue-50 text-blue-950 font-semibold';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={Boolean(submittedResult)}
                        onClick={() =>
                          setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                        }
                        className={`text-left px-4 py-3 text-xs rounded-lg border transition-colors flex items-center justify-between gap-2 ${style}`}
                      >
                        <span>
                          <span className="font-mono mr-2">
                            {String.fromCharCode(65 + optIdx)}.
                          </span>
                          {opt}
                        </span>
                        {submittedResult && isCorrect && (
                          <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                        )}
                        {submittedResult && isSelected && !isCorrect && (
                          <XCircle className="w-4 h-4 text-red-600 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {submittedResult && (
                  <p className="text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 leading-relaxed">
                    <span className="font-semibold text-slate-900">
                      Explanation:{' '}
                    </span>
                    {q.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>

        {!submittedResult && (
          <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center justify-between gap-4">
            <span className="text-xs text-slate-600 tabular-nums">
              Answered {answeredCount} of {activeQuiz.questions.length} questions
            </span>
            <button
              type="button"
              onClick={() => void handleSubmitQuiz()}
              className="px-5 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
            >
              Submit Quiz &amp; View Score
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Interactive Assessments · Classes 1–12
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.quizzesHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t.quizzesSubheading}
          </p>
        </div>

        {isTeacher && (
          <button
            type="button"
            onClick={() => setShowCreateQuiz((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreateQuiz ? 'Close Builder' : 'Create Quiz'}</span>
          </button>
        )}
      </div>

      {showCreateQuiz && isTeacher && (
        <form
          onSubmit={handlePublishQuiz}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Create New Class Quiz
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Quiz Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={160}
                value={qTitle}
                onChange={(e) => setQTitle(e.target.value)}
                placeholder="e.g., Class 9 Laws of Motion Quiz"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.subjectLabel}
              </label>
              <select
                value={qSubject}
                onChange={(e) => setQSubject(e.target.value as SubjectName)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              >
                {ALL_SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    {t.subjectNames[subj]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Topic
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={70}
                value={qTopic}
                onChange={(e) => setQTopic(e.target.value)}
                placeholder="e.g., Force & Motion"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.classWord}
                </label>
                <select
                  value={qGrade}
                  onChange={(e) => setQGrade(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mins
                </label>
                <input
                  type="number"
                  min={2}
                  max={120}
                  value={qDuration}
                  onChange={(e) => setQDuration(Number(e.target.value))}
                  className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <p className="text-xs font-bold text-slate-900">
              Add Question ({draftQuestions.length} added)
            </p>
            <input
              type="text"
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder="Question prompt..."
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={optA}
                onChange={(e) => setOptA(e.target.value)}
                placeholder="Option A"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={optB}
                onChange={(e) => setOptB(e.target.value)}
                placeholder="Option B"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={optC}
                onChange={(e) => setOptC(e.target.value)}
                placeholder="Option C"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={optD}
                onChange={(e) => setOptD(e.target.value)}
                placeholder="Option D"
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={correctIdx}
                onChange={(e) => setCorrectIdx(Number(e.target.value))}
                className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                <option value={0}>Correct: Option A</option>
                <option value={1}>Correct: Option B</option>
                <option value={2}>Correct: Option C</option>
                <option value={3}>Correct: Option D</option>
              </select>
              <input
                type="text"
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder="Short explanation for students"
                className="sm:col-span-2 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <button
              type="button"
              onClick={handleAddDraftQuestion}
              className="px-3.5 py-1.5 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900"
            >
              Add Question to Quiz
            </button>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creatingQuiz || draftQuestions.length === 0}
              className="px-5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50"
            >
              {creatingQuiz ? 'Publishing...' : 'Publish Quiz'}
            </button>
          </div>
        </form>
      )}

      {filteredQuizzes.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No quizzes match the selected class or subject filter.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Switch to All Classes or All Subjects above to view every published
            quiz.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredQuizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-slate-500 mb-2 tabular-nums">
                  {t.classWord} {quiz.grade} · {quiz.topic} ·{' '}
                  {quiz.questions.length} Questions · {quiz.durationMinutes} mins
                </p>
                <h2 className="text-lg font-bold text-slate-900 mb-1">
                  {quiz.title}
                </h2>
                <p className="text-xs text-slate-600">
                  Prepared by {quiz.creatorName}
                </p>
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                  <ClipboardCheck className="w-3.5 h-3.5 text-blue-700" />
                  <span>Instant Score &amp; Solutions</span>
                </span>
                <button
                  type="button"
                  onClick={() => startQuiz(quiz)}
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                >
                  Start Quiz
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {combinedAttempts.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-slate-900">
            Recent Quiz Scores
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-4 font-medium">Quiz</th>
                  <th className="py-2 pr-4 font-medium">Class</th>
                  <th className="py-2 pr-4 font-medium">Score</th>
                  <th className="py-2 font-medium">Accuracy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular-nums">
                {combinedAttempts.map((att) => (
                  <tr key={att.id}>
                    <td className="py-2.5 pr-4 font-semibold text-slate-900">
                      {att.quizTitle}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-600">
                      Class {att.grade}
                    </td>
                    <td className="py-2.5 pr-4 text-slate-800 font-mono">
                      {att.score}/{att.totalQuestions}
                    </td>
                    <td className="py-2.5 font-semibold text-emerald-700">
                      {att.percentage}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
