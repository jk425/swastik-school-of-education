import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  Lightbulb,
  MessageSquarePlus,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  ALL_SUBJECTS,
  DEMO_SOLUTIONS_BY_DOUBT,
  getGradeBand,
  matchesSubjectFilter,
  PRACTICE_PROBLEMS,
} from '../data/curriculumData';
import type {
  DoubtQuestion,
  DoubtSolution,
  GradeBand,
  SubjectFilter,
  SubjectName,
  UserProfile,
} from '../types/school';

import {
  LANGUAGE_OPTIONS,
  type AppLanguage,
  type TranslationBundle,
} from '../i18n/translations';
import { AiTutorWidget, type AiContextSeed } from './AiTutorWidget';

interface QuestionLabViewProps {
  user: User | null;
  profile: UserProfile | null;
  isTeacher: boolean;
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  doubts: DoubtQuestion[];
  onRequireAuth: () => void;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  allowAiTutor?: boolean;
  t: TranslationBundle;
}

export function QuestionLabView({
  user,
  profile,
  isTeacher,
  selectedBand,
  selectedGrade,
  selectedSubject,
  doubts,
  onRequireAuth,
  language,
  onSelectLanguage,
  allowAiTutor = true,
  t,
}: QuestionLabViewProps) {
  const [labMode, setLabMode] = useState<'ai' | 'practice' | 'doubts'>('ai');
  const [aiSeed, setAiSeed] = useState<AiContextSeed | null>(null);

  // Interactive Practice Problem Solver state
  const [answersByProblem, setAnswersByProblem] = useState<
    Record<string, string>
  >({});
  const [checkedByProblem, setCheckedByProblem] = useState<
    Record<string, 'correct' | 'try_again' | null>
  >({});
  const [revealedHints, setRevealedHints] = useState<Record<string, number>>({});
  const [showSolution, setShowSolution] = useState<Record<string, boolean>>({});

  // Doubt Desk state
  const [showAskForm, setShowAskForm] = useState(false);
  const [doubtTitle, setDoubtTitle] = useState('');
  const [doubtSubject, setDoubtSubject] = useState<SubjectName>(
    selectedSubject === 'all' ? 'Mathematics' : selectedSubject
  );
  const [doubtTopic, setDoubtTopic] = useState('');
  const [doubtGrade, setDoubtGrade] = useState<number>(selectedGrade ?? 8);
  const [doubtText, setDoubtText] = useState('');
  const [doubtCode, setDoubtCode] = useState('');
  const [postingDoubt, setPostingDoubt] = useState(false);

  const [selectedDoubtId, setSelectedDoubtId] = useState<string | null>(null);
  const [solutions, setSolutions] = useState<DoubtSolution[]>([]);
  const [demoSolutions, setDemoSolutions] = useState<
    Record<string, DoubtSolution[]>
  >({});
  const [solText, setSolText] = useState('');
  const [solCode, setSolCode] = useState('');
  const [postingSol, setPostingSol] = useState(false);

  const filteredPractice = PRACTICE_PROBLEMS.filter((p) => {
    if (selectedGrade !== null && p.grade !== selectedGrade) return false;
    if (selectedBand !== 'all' && p.band !== selectedBand) return false;
    if (!matchesSubjectFilter(selectedSubject, p.subject, p.topic)) return false;
    return true;
  });

  const filteredDoubts = doubts.filter((d) => {
    if (selectedGrade !== null && d.grade !== selectedGrade) return false;
    if (selectedBand !== 'all' && getGradeBand(d.grade) !== selectedBand) {
      return false;
    }
    if (!matchesSubjectFilter(selectedSubject, d.subject, d.topic)) {
      return false;
    }
    return true;
  });

  const activeDoubt =
    doubts.find((d) => d.id === selectedDoubtId) ?? filteredDoubts[0] ?? null;

  useEffect(() => {
    if (!activeDoubt || activeDoubt.isDemo || !user) {
      setSolutions([]);
      return;
    }
    const path = `doubts/${activeDoubt.id}/solutions`;
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'asc'),
      limit(50)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        setSolutions(snap.docs.map((d) => d.data() as DoubtSolution));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [activeDoubt?.id, activeDoubt?.isDemo, user]);

  const checkPracticeAnswer = (problemId: string, expected: string, variants?: string[]) => {
    const raw = (answersByProblem[problemId] || '').trim();
    if (!raw) return;
    const normalized = raw.toLowerCase();
    const accepted = [expected.toLowerCase(), ...(variants || []).map((v) => v.toLowerCase())];
    setCheckedByProblem((prev) => ({
      ...prev,
      [problemId]: accepted.includes(normalized) ? 'correct' : 'try_again',
    }));
  };

  const handleAskDoubt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!doubtTitle.trim() || !doubtText.trim()) return;
    setPostingDoubt(true);
    const doubtId = `doubt_${Date.now()}`;
    const path = `doubts/${doubtId}`;
    try {
      await setDoc(doc(db, 'doubts', doubtId), {
        id: doubtId,
        title: doubtTitle.trim().slice(0, 200),
        questionText: doubtText.trim().slice(0, 3000),
        codeSnippet: doubtCode.trim().slice(0, 3000),
        grade: doubtGrade,
        topic: `${doubtSubject} · ${doubtTopic.trim() || 'General'}`.slice(0, 100),
        authorId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'Student').slice(
          0,
          100
        ),
        status: 'open',
        solutionsCount: 0,
        acceptedSolutionId: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setDoubtTitle('');
      setDoubtText('');
      setDoubtCode('');
      setDoubtTopic('');
      setShowAskForm(false);
      setSelectedDoubtId(doubtId);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setPostingDoubt(false);
    }
  };

  const handlePostSolution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDoubt || !solText.trim()) return;

    if (activeDoubt.isDemo) {
      const localSol: DoubtSolution = {
        id: `demo-sol-${Date.now()}`,
        doubtId: activeDoubt.id,
        authorId: user?.uid ?? 'guest',
        authorName: profile?.displayName || user?.displayName || 'Student Helper',
        authorRole: profile?.role ?? 'student',
        explanation: solText.trim().slice(0, 4000),
        codeExample: solCode.trim().slice(0, 3000),
        isVerified: isTeacher,
      };
      setDemoSolutions((prev) => ({
        ...prev,
        [activeDoubt.id]: [...(prev[activeDoubt.id] || []), localSol],
      }));
      setSolText('');
      setSolCode('');
      return;
    }

    if (!user) {
      onRequireAuth();
      return;
    }

    setPostingSol(true);
    const solId = `sol_${Date.now()}`;
    const path = `doubts/${activeDoubt.id}/solutions/${solId}`;
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'doubts', activeDoubt.id, 'solutions', solId), {
        id: solId,
        doubtId: activeDoubt.id,
        authorId: user.uid,
        authorName: (profile?.displayName || user.displayName || 'Student').slice(
          0,
          100
        ),
        authorRole: profile?.role ?? 'student',
        explanation: solText.trim().slice(0, 4000),
        codeExample: solCode.trim().slice(0, 3000),
        isVerified: isTeacher,
        createdAt: serverTimestamp(),
      });
      batch.update(doc(db, 'doubts', activeDoubt.id), {
        solutionsCount: increment(1),
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      setSolText('');
      setSolCode('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setPostingSol(false);
    }
  };

  const handleAcceptSolution = async (sol: DoubtSolution) => {
    if (!activeDoubt || activeDoubt.isDemo || !user) return;
    const path = `doubts/${activeDoubt.id}`;
    try {
      await updateDoc(doc(db, 'doubts', activeDoubt.id), {
        status: 'solved',
        acceptedSolutionId: sol.id,
        updatedAt: serverTimestamp(),
      });
      if (isTeacher && !sol.isVerified) {
        await updateDoc(doc(db, 'doubts', activeDoubt.id, 'solutions', sol.id), {
          isVerified: true,
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const activeDoubtSolutions: DoubtSolution[] = activeDoubt
    ? activeDoubt.isDemo
      ? [
          ...(DEMO_SOLUTIONS_BY_DOUBT[activeDoubt.id] || []).map((s) => ({
            ...s,
            doubtId: activeDoubt.id,
            authorId: 'faculty',
          })),
          ...(demoSolutions[activeDoubt.id] || []),
        ]
      : solutions
    : [];

  const activeLanguageObj =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    LANGUAGE_OPTIONS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            {t.aiTutorKicker} · Classes 1–12
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.practiceHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {t.practiceSubheading}
          </p>
        </div>

        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setLabMode('ai')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              labMode === 'ai'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{t.askAiChapterBtn} ({activeLanguageObj.nativeLabel})</span>
          </button>
          <button
            type="button"
            onClick={() => setLabMode('practice')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              labMode === 'practice'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Practice Solver
          </button>
          <button
            type="button"
            onClick={() => setLabMode('doubts')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              labMode === 'doubts'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ask &amp; Solve Doubts
          </button>
        </div>
      </div>

      {labMode === 'ai' ? (
        allowAiTutor ? (
          <AiTutorWidget
            selectedGrade={selectedGrade}
            selectedSubject={selectedSubject}
            language={language}
            onSelectLanguage={onSelectLanguage}
            initialContext={aiSeed}
            t={t}
          />
        ) : (
          <div className="bg-white border border-amber-200 rounded-xl p-8 text-center text-sm text-amber-900">
            AI Study Help is currently paused by School Admin. Use Practice
            Questions or Ask &amp; Solve Doubts.
          </div>
        )
      ) : labMode === 'practice' ? (
        <div className="space-y-5">
          {filteredPractice.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <p className="text-sm font-medium text-slate-900">
                No practice questions match this exact class filter.
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Select All Classes or switch to Ask &amp; Solve Doubts to post
                your own question.
              </p>
            </div>
          ) : (
            filteredPractice.map((prob) => {
              const hintsShown = revealedHints[prob.id] ?? 0;
              const checkState = checkedByProblem[prob.id];
              const solOpen = Boolean(showSolution[prob.id]);

              return (
                <div
                  key={prob.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                >
                  <div>
                    <p className="text-xs text-slate-500 mb-1 tabular-nums">
                      {t.classWord} {prob.grade} · {t.subjectNames[prob.subject]} ·{' '}
                      {prob.topic}
                    </p>
                    <h2 className="text-lg font-bold text-slate-900">
                      {prob.title}
                    </h2>
                    <p className="text-sm text-slate-700 mt-2 leading-relaxed">
                      {prob.question}
                    </p>
                  </div>

                  {prob.codeBlock && (
                    <pre className="font-mono text-xs bg-slate-900 text-slate-100 rounded-lg p-4 overflow-x-auto leading-relaxed">
                      {prob.codeBlock}
                    </pre>
                  )}

                  {hintsShown > 0 && (
                    <div className="space-y-2">
                      {prob.hints.slice(0, hintsShown).map((hint, i) => (
                        <div
                          key={hint}
                          className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950"
                        >
                          <span className="font-semibold">Hint {i + 1}: </span>
                          {hint}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <input
                      type="text"
                      value={answersByProblem[prob.id] ?? ''}
                      onChange={(e) => {
                        setAnswersByProblem((prev) => ({
                          ...prev,
                          [prob.id]: e.target.value,
                        }));
                        setCheckedByProblem((prev) => ({
                          ...prev,
                          [prob.id]: null,
                        }));
                      }}
                      placeholder="Type your answer here..."
                      className="flex-1 px-3.5 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          checkPracticeAnswer(
                            prob.id,
                            prob.expectedAnswer,
                            prob.acceptedVariants
                          )
                        }
                        className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                      >
                        Check Answer
                      </button>

                      {hintsShown < prob.hints.length && (
                        <button
                          type="button"
                          onClick={() =>
                            setRevealedHints((prev) => ({
                              ...prev,
                              [prob.id]: (prev[prob.id] ?? 0) + 1,
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200 transition-colors"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>Hint ({hintsShown}/{prob.hints.length})</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setShowSolution((prev) => ({
                            ...prev,
                            [prob.id]: !prev[prob.id],
                          }))
                        }
                        className="px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors"
                      >
                        {solOpen ? 'Hide Solution' : 'View Solution'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setAiSeed({
                            id: `prob-${prob.id}-${Date.now()}`,
                            title: `Class ${prob.grade} ${prob.subject}: ${prob.title}`,
                            grade: prob.grade,
                            subject: prob.subject,
                            mode: 'solve',
                            contextText: `Question: ${prob.question}${
                              prob.codeBlock ? `\nCode:\n${prob.codeBlock}` : ''
                            }`,
                            suggestedQuestion: `Explain step by step how to solve: "${prob.title}" — ${prob.question}`,
                          });
                          setLabMode('ai');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                        <span>{t.askAiQuestionBtn}</span>
                      </button>
                    </div>
                  </div>

                  {checkState === 'correct' && (
                    <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Correct! Well solved.</span>
                    </p>
                  )}

                  {checkState === 'try_again' && (
                    <p className="text-xs font-semibold text-red-700">
                      Not quite right yet. Reveal a hint or check the worked
                      steps below.
                    </p>
                  )}

                  {solOpen && (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                      <p className="text-xs font-bold text-slate-900 mb-1">
                        Step-by-Step Worked Solution (Answer: {prob.expectedAnswer})
                      </p>
                      {prob.stepByStepSolution.map((line) => (
                        <p key={line} className="text-xs font-mono text-slate-700">
                          {line}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-600">
              Post any school question across all subjects and view verified
              teacher &amp; student solutions.
            </p>
            <button
              type="button"
              onClick={() => setShowAskForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="w-4 h-4" />
              <span>{showAskForm ? 'Close Form' : t.askQuestionBtn}</span>
            </button>
          </div>

          {showAskForm && (
            <form
              onSubmit={handleAskDoubt}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                {t.postQuestionTitle}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.questionTitleLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={4}
                    maxLength={200}
                    value={doubtTitle}
                    onChange={(e) => setDoubtTitle(e.target.value)}
                    placeholder="e.g., How to factorize x² - 5x + 6?"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.subjectLabel}
                  </label>
                  <select
                    value={doubtSubject}
                    onChange={(e) =>
                      setDoubtSubject(e.target.value as SubjectName)
                    }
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
                    {t.questionTopicLabel}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={70}
                    value={doubtTopic}
                    onChange={(e) => setDoubtTopic(e.target.value)}
                    placeholder="e.g., Polynomials"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.classWord} (1–12)
                  </label>
                  <select
                    value={doubtGrade}
                    onChange={(e) => setDoubtGrade(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map(
                      (g) => (
                        <option key={g} value={g}>
                          {t.classWord} {g}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Describe Your Question
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={3000}
                  value={doubtText}
                  onChange={(e) => setDoubtText(e.target.value)}
                  placeholder="Write clearly where you got stuck..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Code Snippet (Optional)
                </label>
                <textarea
                  rows={3}
                  maxLength={3000}
                  value={doubtCode}
                  onChange={(e) => setDoubtCode(e.target.value)}
                  placeholder="Paste code if applicable..."
                  className="w-full font-mono text-xs px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={postingDoubt}
                  className="px-5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
                >
                  {postingDoubt ? 'Posting...' : 'Post Question'}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Questions List */}
            <div className="lg:col-span-5 space-y-3">
              {filteredDoubts.map((d) => {
                const selected = activeDoubt?.id === d.id;
                return (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setSelectedDoubtId(d.id)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-white border-blue-700 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs text-slate-500 mb-1 tabular-nums">
                      Class {d.grade} · {d.topic} ·{' '}
                      <span
                        className={
                          d.status === 'solved'
                            ? 'text-emerald-700 font-semibold'
                            : 'text-amber-700 font-semibold'
                        }
                      >
                        {d.status === 'solved' ? 'Solved' : 'Open'}
                      </span>
                    </p>
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {d.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                      Asked by {d.authorName} · {d.solutionsCount} solutions
                    </p>
                  </button>
                );
              })}
            </div>

            {/* Active Doubt Detail & Solutions */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              {activeDoubt ? (
                <>
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs text-slate-500 mb-1 tabular-nums">
                      Class {activeDoubt.grade} · {activeDoubt.topic} · Asked by{' '}
                      {activeDoubt.authorName}
                    </p>
                    <h2 className="text-xl font-bold text-slate-900 mb-2">
                      {activeDoubt.title}
                    </h2>
                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                      {activeDoubt.questionText}
                    </p>
                    {activeDoubt.codeSnippet && (
                      <pre className="font-mono text-xs bg-slate-900 text-slate-100 rounded-lg p-4 mt-3 overflow-x-auto">
                        {activeDoubt.codeSnippet}
                      </pre>
                    )}
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Solutions ({activeDoubtSolutions.length})
                    </h3>
                    {activeDoubtSolutions.length === 0 ? (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-blue-700 shrink-0" />
                        <span>
                          No solutions posted yet. Write the first step-by-step
                          solution below.
                        </span>
                      </div>
                    ) : (
                      activeDoubtSolutions.map((sol) => {
                        const isAccepted =
                          activeDoubt.acceptedSolutionId === sol.id;
                        const canAccept =
                          !activeDoubt.isDemo &&
                          user &&
                          (user.uid === activeDoubt.authorId || isTeacher) &&
                          !isAccepted;
                        return (
                          <div
                            key={sol.id}
                            className={`p-4 rounded-xl border space-y-2 ${
                              isAccepted || sol.isVerified
                                ? 'bg-emerald-50/50 border-emerald-200'
                                : 'bg-slate-50 border-slate-200'
                            }`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                                <span>
                                  {sol.authorName} · {sol.authorRole}
                                </span>
                                {(isAccepted || sol.isVerified) && (
                                  <span className="inline-flex items-center gap-1 text-emerald-700">
                                    <ShieldCheck className="w-3.5 h-3.5" />
                                    <span>Verified Solution</span>
                                  </span>
                                )}
                              </span>

                              {canAccept && (
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptSolution(sol)}
                                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                                >
                                  Mark as Accepted
                                </button>
                              )}
                            </div>
                            <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
                              {sol.explanation}
                            </p>
                            {sol.codeExample && (
                              <pre className="font-mono text-xs bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto">
                                {sol.codeExample}
                              </pre>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  <form
                    onSubmit={handlePostSolution}
                    className="pt-4 border-t border-slate-200 space-y-3"
                  >
                    <h4 className="text-xs font-bold text-slate-900">
                      Write a Step-by-Step Solution
                    </h4>
                    <textarea
                      rows={3}
                      required
                      minLength={5}
                      maxLength={4000}
                      value={solText}
                      onChange={(e) => setSolText(e.target.value)}
                      placeholder="Explain the solution clearly for your classmate..."
                      className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    <textarea
                      rows={2}
                      maxLength={3000}
                      value={solCode}
                      onChange={(e) => setSolCode(e.target.value)}
                      placeholder="Optional corrected code example..."
                      className="w-full font-mono text-xs px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={postingSol}
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>
                          {postingSol ? 'Posting...' : 'Submit Solution'}
                        </span>
                      </button>
                    </div>
                  </form>
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  Select a question on the left to inspect or solve it.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
