import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  HelpCircle,
  MessageSquarePlus,
  Plus,
  Send,
  ShieldCheck,
  Upload,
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
} from '../data/curriculumData';
import type { TranslationBundle } from '../i18n/translations';
import type {
  DoubtQuestion,
  DoubtSolution,
  GradeBand,
  HomeworkItem,
  HomeworkSubmission,
  SubjectFilter,
  SubjectName,
  UserProfile,
} from '../types/school';

interface HomeworkDoubtHubProps {
  user: User | null;
  profile: UserProfile | null;
  isTeacher: boolean;
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  homeworks: HomeworkItem[];
  submissions: HomeworkSubmission[];
  doubts: DoubtQuestion[];
  onRequireAuth: () => void;
  t: TranslationBundle;
}

const TEXT_EXTENSIONS = new Set([
  '.txt',
  '.py',
  '.html',
  '.css',
  '.js',
  '.sql',
  '.csv',
]);

export function HomeworkDoubtHub({
  user,
  profile,
  isTeacher,
  selectedBand,
  selectedGrade,
  selectedSubject,
  homeworks,
  submissions,
  doubts,
  onRequireAuth,
  t,
}: HomeworkDoubtHubProps) {
  const [hubTab, setHubTab] = useState<'homework' | 'doubts'>('homework');

  // Homework Submission State
  const [selectedHwId, setSelectedHwId] = useState<string | null>(null);
  const [answerText, setAnswerText] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [attachmentLink, setAttachmentLink] = useState('');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [localDemoSubmissions, setLocalDemoSubmissions] = useState<
    Record<string, HomeworkSubmission>
  >({});

  // Teacher Create Homework Form
  const [showCreateHw, setShowCreateHw] = useState(false);
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubject, setHwSubject] = useState<SubjectName>(
    selectedSubject === 'all' ? 'Mathematics' : selectedSubject
  );
  const [hwTopic, setHwTopic] = useState('');
  const [hwGrade, setHwGrade] = useState<number>(selectedGrade ?? 8);
  const [hwDueDate, setHwDueDate] = useState('2026-12-20');
  const [hwMaxMarks, setHwMaxMarks] = useState<number>(20);
  const [hwDesc, setHwDesc] = useState('');
  const [creatingHw, setCreatingHw] = useState(false);

  // Teacher Grading State
  const [gradingSubId, setGradingSubId] = useState<string | null>(null);
  const [gradeMarks, setGradeMarks] = useState<number>(18);
  const [gradeFeedback, setGradeFeedback] = useState('');
  const [savingGrade, setSavingGrade] = useState(false);

  // Doubt Clearing State
  const [doubtFilter, setDoubtFilter] = useState<'all' | 'open' | 'solved'>('all');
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

  const filteredHomeworks = homeworks.filter((hw) => {
    if (selectedGrade !== null && hw.grade !== selectedGrade) return false;
    if (selectedBand !== 'all' && getGradeBand(hw.grade) !== selectedBand) {
      return false;
    }
    if (!matchesSubjectFilter(selectedSubject, hw.subject, hw.subjectTopic)) {
      return false;
    }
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
    if (doubtFilter !== 'all' && d.status !== doubtFilter) return false;
    return true;
  });

  const activeHw = homeworks.find((h) => h.id === selectedHwId) ?? null;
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

  const getMySubmission = (hw: HomeworkItem): HomeworkSubmission | undefined => {
    if (hw.isDemo) return localDemoSubmissions[hw.id];
    if (!user) return undefined;
    return submissions.find(
      (s) => s.homeworkId === hw.id && s.studentId === user.uid
    );
  };

  const openSubmissionEditor = (hw: HomeworkItem) => {
    const existing = getMySubmission(hw);
    setSelectedHwId(hw.id);
    setAnswerText(existing?.answerText ?? '');
    setCodeSnippet(existing?.codeSnippet ?? '');
    setAttachmentLink(existing?.attachmentLink ?? '');
    setUploadedFileName(existing?.attachmentLink ? existing.attachmentLink.split('/').pop() || '' : '');
    setUploadError(null);
  };

  const handleFileChange = async (file: File | null) => {
    if (!file) return;
    setUploadError(null);

    if (file.size > 3 * 1024 * 1024) {
      setUploadError('Please choose a file smaller than 3 MB.');
      return;
    }

    const extMatch = file.name.match(/\.[^.]+$/);
    const ext = extMatch ? extMatch[0].toLowerCase() : '';

    // Auto-extract code/text into snippet box when applicable
    if (TEXT_EXTENSIONS.has(ext) && !codeSnippet.trim()) {
      try {
        const textContent = await file.text();
        setCodeSnippet(textContent.slice(0, 5000));
      } catch {
        // Ignore preview failure
      }
    }

    setUploadingFile(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file.'));
        reader.readAsDataURL(file);
      });

      const response = await fetch('/api/homework-upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SwastikSchool',
        },
        body: JSON.stringify({
          fileName: file.name,
          base64Data: dataUrl,
        }),
      });

      const payload = (await response.json()) as {
        fileUrl?: string;
        originalName?: string;
        error?: string;
      };

      if (!response.ok || !payload.fileUrl) {
        setUploadError(payload.error || 'Could not upload file.');
        return;
      }

      setAttachmentLink(payload.fileUrl);
      setUploadedFileName(payload.originalName || file.name);
      if (!answerText.trim()) {
        setAnswerText(`Attached homework file: ${payload.originalName || file.name}`);
      }
    } catch {
      setUploadError('Upload failed. You can also paste your answer or external file link below.');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHw || !answerText.trim()) return;

    if (activeHw.isDemo) {
      const demoSub: HomeworkSubmission = {
        id: `demo-sub-${activeHw.id}`,
        homeworkId: activeHw.id,
        homeworkTitle: activeHw.title,
        grade: activeHw.grade,
        studentId: user?.uid ?? 'guest',
        studentName: profile?.displayName || user?.displayName || 'Student',
        answerText: answerText.trim().slice(0, 5000),
        codeSnippet: codeSnippet.trim().slice(0, 5000),
        attachmentLink: attachmentLink.trim().slice(0, 500),
        status: 'submitted',
        marks: 0,
        teacherFeedback: '',
      };
      setLocalDemoSubmissions((prev) => ({ ...prev, [activeHw.id]: demoSub }));
      setSelectedHwId(null);
      return;
    }

    if (!user) {
      onRequireAuth();
      return;
    }

    const existing = getMySubmission(activeHw);
    setSubmitting(true);

    if (existing) {
      const path = `submissions/${existing.id}`;
      try {
        await updateDoc(doc(db, 'submissions', existing.id), {
          answerText: answerText.trim().slice(0, 5000),
          codeSnippet: codeSnippet.trim().slice(0, 5000),
          attachmentLink: attachmentLink.trim().slice(0, 500),
          updatedAt: serverTimestamp(),
        });
        setSelectedHwId(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const subId = `sub_${user.uid}_${activeHw.id}`.slice(0, 120);
    const path = `submissions/${subId}`;
    try {
      await setDoc(doc(db, 'submissions', subId), {
        id: subId,
        homeworkId: activeHw.id,
        homeworkTitle: activeHw.title.slice(0, 160),
        grade: activeHw.grade,
        studentId: user.uid,
        studentName: (profile?.displayName || user.displayName || 'Student').slice(
          0,
          100
        ),
        answerText: answerText.trim().slice(0, 5000),
        codeSnippet: codeSnippet.trim().slice(0, 5000),
        attachmentLink: attachmentLink.trim().slice(0, 500),
        status: 'submitted',
        marks: 0,
        teacherFeedback: '',
        submittedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setSelectedHwId(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreateHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth();
      return;
    }
    if (!hwTitle.trim() || !hwDesc.trim()) return;
    setCreatingHw(true);
    const id = `hw_${Date.now()}`;
    const path = `homeworks/${id}`;
    try {
      await setDoc(doc(db, 'homeworks', id), {
        id,
        title: hwTitle.trim().slice(0, 160),
        description: hwDesc.trim().slice(0, 3000),
        grade: hwGrade,
        subjectTopic: `${hwSubject} · ${hwTopic.trim() || 'Practice'}`.slice(0, 100),
        dueDate: hwDueDate.slice(0, 64),
        maxMarks: Math.max(1, Math.min(100, hwMaxMarks)),
        teacherId: user.uid,
        teacherName: (profile?.displayName || user.displayName || 'Teacher').slice(
          0,
          100
        ),
        status: 'active',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setHwTitle('');
      setHwDesc('');
      setHwTopic('');
      setShowCreateHw(false);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setCreatingHw(false);
    }
  };

  const handleSaveGrade = async (sub: HomeworkSubmission) => {
    if (!user) return;
    setSavingGrade(true);
    const path = `submissions/${sub.id}`;
    try {
      await updateDoc(doc(db, 'submissions', sub.id), {
        status: 'graded',
        marks: Math.max(0, Math.min(100, gradeMarks)),
        teacherFeedback: gradeFeedback.trim().slice(0, 1500),
        updatedAt: serverTimestamp(),
      });
      setGradingSubId(null);
      setGradeFeedback('');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingGrade(false);
    }
  };

  const handleAskDoubtFromHw = (hw: HomeworkItem) => {
    setHubTab('doubts');
    setShowAskForm(true);
    setDoubtTitle(`Help with ${hw.title}`);
    if (hw.subject) {
      setDoubtSubject(hw.subject);
    }
    setDoubtTopic(hw.subjectTopic);
    setDoubtGrade(hw.grade);
    setDoubtText(`I have a question regarding Class ${hw.grade} homework "${hw.title}":\n`);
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
        authorName: profile?.displayName || user?.displayName || 'Peer Helper',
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Unified Section Header & Mode Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">{t.hubKicker}</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.hubTitle}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-2xl">
            {t.hubSubtitle}
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setHubTab('homework')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              hubTab === 'homework'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabHomeworkUpload}
          </button>
          <button
            type="button"
            onClick={() => setHubTab('doubts')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              hubTab === 'doubts'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.tabDoubtClearing}
          </button>
        </div>
      </div>

      {hubTab === 'homework' ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-4">
            <p className="text-xs text-slate-500 tabular-nums">
              {filteredHomeworks.length} assignments available
            </p>
            {isTeacher && (
              <button
                type="button"
                onClick={() => setShowCreateHw((v) => !v)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {showCreateHw ? 'Close Form' : t.assignHomeworkBtn}
                </span>
              </button>
            )}
          </div>

          {showCreateHw && isTeacher && (
            <form
              onSubmit={handleCreateHomework}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="text-lg font-bold text-slate-900">
                Assign New Homework (All Subjects)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Assignment Title
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={160}
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder="e.g., Solve Chapter 4 Exercise Questions"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.subjectLabel}
                  </label>
                  <select
                    value={hwSubject}
                    onChange={(e) => setHwSubject(e.target.value as SubjectName)}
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
                    value={hwTopic}
                    onChange={(e) => setHwTopic(e.target.value)}
                    placeholder="e.g., Fractions / Photosynthesis"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      {t.classWord}
                    </label>
                    <select
                      value={hwGrade}
                      onChange={(e) => setHwGrade(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    >
                      {Array.from({ length: 12 }, (_, idx) => idx + 1).map(
                        (g) => (
                          <option key={g} value={g}>
                            {g}
                          </option>
                        )
                      )}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Max Marks
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={hwMaxMarks}
                      onChange={(e) => setHwMaxMarks(Number(e.target.value))}
                      className="w-full px-2.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="md:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Instructions for Students
                  </label>
                  <textarea
                    rows={3}
                    required
                    minLength={5}
                    maxLength={3000}
                    value={hwDesc}
                    onChange={(e) => setHwDesc(e.target.value)}
                    placeholder="Explain what students should upload or write..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={hwDueDate}
                    onChange={(e) => setHwDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={creatingHw}
                  className="px-5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
                >
                  {creatingHw ? 'Publishing...' : 'Publish Homework'}
                </button>
              </div>
            </form>
          )}

          {/* Homework Submission & File Upload Workspace */}
          {activeHw && (
            <form
              onSubmit={handleSubmitHomework}
              className="bg-white border border-blue-200 rounded-xl p-6 space-y-5"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                <div>
                  <p className="text-xs font-medium text-blue-700 mb-1 tabular-nums">
                    {t.classWord} {activeHw.grade} · {activeHw.subjectTopic} · Max{' '}
                    {activeHw.maxMarks} marks
                  </p>
                  <h2 className="text-lg font-bold text-slate-900">
                    {activeHw.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    {activeHw.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedHwId(null)}
                  className="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200"
                >
                  Cancel
                </button>
              </div>

              {/* File Upload Dropzone */}
              <div>
                <label className="block text-xs font-semibold text-slate-800 mb-2">
                  {t.uploadFileLabel}
                </label>
                <label className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-2 border-dashed border-slate-300 hover:border-blue-600 rounded-xl bg-slate-50 cursor-pointer transition-colors">
                  <div className="flex items-center gap-3">
                    <Upload className="w-5 h-5 text-blue-700 shrink-0" />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        {uploadingFile
                          ? t.uploadingFile
                          : uploadedFileName
                          ? `${t.uploadedFileReady} ${uploadedFileName}`
                          : t.uploadFileHint}
                      </p>
                      <p className="text-xs text-slate-500">
                        Supports .pdf, .doc, .docx, .png, .jpg, .py, .html, .js, .txt, .zip
                      </p>
                    </div>
                  </div>
                  <span className="px-3.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg whitespace-nowrap">
                    Browse File
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.doc,.docx,.txt,.py,.html,.css,.js,.sql,.csv,.png,.jpg,.jpeg,.zip"
                    onChange={(e) =>
                      void handleFileChange(e.target.files?.[0] ?? null)
                    }
                    className="sr-only"
                  />
                </label>
                {uploadError && (
                  <p className="text-xs font-medium text-red-700 mt-1.5">
                    {uploadError}
                  </p>
                )}
                {attachmentLink && (
                  <p className="text-xs text-emerald-700 font-medium mt-1.5 flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    <span>Attached: {attachmentLink}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.writtenAnswerLabel}
                </label>
                <textarea
                  rows={4}
                  required
                  maxLength={5000}
                  value={answerText}
                  onChange={(e) => setAnswerText(e.target.value)}
                  placeholder="Write your homework explanation or summary of uploaded file..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.codeSnippetLabel}
                  </label>
                  <textarea
                    rows={4}
                    maxLength={5000}
                    value={codeSnippet}
                    onChange={(e) => setCodeSnippet(e.target.value)}
                    placeholder="Paste formulas, worked steps, notes, or code..."
                    className="w-full font-mono text-xs px-3.5 py-2.5 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {t.attachmentLinkLabel}
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={attachmentLink}
                    onChange={(e) => setAttachmentLink(e.target.value)}
                    placeholder="/uploads/... or https://..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                  <p className="text-xs text-slate-500 mt-2">
                    Uploading a file above fills this link automatically.
                  </p>
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={submitting || uploadingFile}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>
                    {submitting ? 'Submitting...' : t.submitHomeworkBtn}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* Homework Assignments Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {filteredHomeworks.map((hw) => {
              const mySub = getMySubmission(hw);
              return (
                <div
                  key={hw.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <p className="text-xs text-slate-500 mb-2 tabular-nums">
                      {t.classWord} {hw.grade} · {hw.subjectTopic} · Due{' '}
                      {hw.dueDate} · {hw.maxMarks} Marks
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 mb-2">
                      {hw.title}
                    </h2>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      {hw.description}
                    </p>
                  </div>

                  {mySub && (
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span className="inline-flex items-center gap-1.5 text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {mySub.status === 'graded'
                              ? `Graded · ${mySub.marks}/${hw.maxMarks}`
                              : 'Submitted for Review'}
                          </span>
                        </span>
                        {mySub.attachmentLink && (
                          <a
                            href={mySub.attachmentLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>File</span>
                          </a>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 line-clamp-2">
                        {mySub.answerText}
                      </p>
                      {mySub.teacherFeedback && (
                        <p className="text-xs text-blue-800 font-medium pt-1">
                          Teacher Note: {mySub.teacherFeedback}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleAskDoubtFromHw(hw)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-700 transition-colors"
                    >
                      <HelpCircle className="w-3.5 h-3.5" />
                      <span>Ask Doubt</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {!mySub && (
                        <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-amber-600" />
                          <span>Pending</span>
                        </span>
                      )}
                      {mySub?.status !== 'graded' && (
                        <button
                          type="button"
                          onClick={() => openSubmissionEditor(hw)}
                          className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                        >
                          {mySub ? t.editSubmissionBtn : t.submitAnswerBtn}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Teacher Grading Queue */}
          {isTeacher && submissions.length > 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Teacher Evaluation Queue
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  Download uploaded homework files, review answers, and award
                  marks.
                </p>
              </div>
              <div className="space-y-3">
                {submissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {t.classWord} {sub.grade} · {sub.homeworkTitle} ·{' '}
                          <span
                            className={
                              sub.status === 'graded'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-amber-700 font-semibold'
                            }
                          >
                            {sub.status === 'graded'
                              ? `Graded (${sub.marks} marks)`
                              : 'Awaiting Grade'}
                          </span>
                        </p>
                        <p className="text-sm font-bold text-slate-900">
                          Student: {sub.studentName}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {sub.attachmentLink && (
                          <a
                            href={sub.attachmentLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:bg-slate-100"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download File</span>
                          </a>
                        )}
                        {sub.status !== 'graded' && (
                          <button
                            type="button"
                            onClick={() => {
                              setGradingSubId(sub.id);
                              setGradeMarks(18);
                              setGradeFeedback('Well structured homework!');
                            }}
                            className="px-3.5 py-1.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
                          >
                            Grade Submission
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 whitespace-pre-wrap">
                      {sub.answerText}
                    </p>
                    {sub.codeSnippet && (
                      <pre className="font-mono text-xs bg-white border border-slate-200 rounded-lg p-3 overflow-x-auto">
                        {sub.codeSnippet}
                      </pre>
                    )}

                    {gradingSubId === sub.id && (
                      <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Marks
                          </label>
                          <input
                            type="number"
                            min={0}
                            max={100}
                            value={gradeMarks}
                            onChange={(e) =>
                              setGradeMarks(Number(e.target.value))
                            }
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums bg-white"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-xs font-medium text-slate-700 mb-1">
                            Teacher Feedback
                          </label>
                          <input
                            type="text"
                            maxLength={1500}
                            value={gradeFeedback}
                            onChange={(e) => setGradeFeedback(e.target.value)}
                            className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg bg-white"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={savingGrade}
                          onClick={() => void handleSaveGrade(sub)}
                          className="px-4 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 disabled:opacity-60"
                        >
                          {savingGrade ? 'Saving...' : 'Confirm Grade'}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        /* Doubt Clearing Forum */
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'all', label: 'All Doubts' },
                  { id: 'open', label: 'Open' },
                  { id: 'solved', label: 'Solved' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setDoubtFilter(item.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                    doubtFilter === item.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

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
                    placeholder="e.g., How to balance this chemical equation?"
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
                    placeholder="e.g., Quadratic Equations"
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
                  {t.questionDescLabel}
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
                  {t.codeSnippetLabel}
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
                  {postingDoubt ? 'Posting...' : t.postQuestionSubmit}
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Questions List */}
            <div className="lg:col-span-5 space-y-3">
              {filteredDoubts.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-8 text-center">
                  <p className="text-xs text-slate-500">
                    No doubts found for this filter. Post a new question above!
                  </p>
                </div>
              ) : (
                filteredDoubts.map((d) => {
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
                        {t.classWord} {d.grade} · {d.topic} ·{' '}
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
                })
              )}
            </div>

            {/* Active Doubt Detail & Solutions */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
              {activeDoubt ? (
                <>
                  <div className="border-b border-slate-200 pb-4">
                    <p className="text-xs text-slate-500 mb-1 tabular-nums">
                      {t.classWord} {activeDoubt.grade} · {activeDoubt.topic} ·
                      Asked by {activeDoubt.authorName}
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
                      {t.solutionsHeading} ({activeDoubtSolutions.length})
                    </h3>
                    {activeDoubtSolutions.length === 0 ? (
                      <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 flex items-center gap-2">
                        <HelpCircle className="w-4 h-4 text-blue-700 shrink-0" />
                        <span>
                          No solutions posted yet. Teachers or peers can write
                          the first solution below.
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
                                    <span>{t.verifiedSolutionLabel}</span>
                                  </span>
                                )}
                              </span>

                              {canAccept && (
                                <button
                                  type="button"
                                  onClick={() => void handleAcceptSolution(sol)}
                                  className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                                >
                                  {t.markAcceptedBtn}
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
                      {t.writeSolutionHeading}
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
                          {postingSol ? 'Posting...' : t.submitSolutionBtn}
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
