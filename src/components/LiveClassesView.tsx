import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Camera,
  CameraOff,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eraser,
  GraduationCap,
  Hand,
  Languages,
  Lightbulb,
  Loader2,
  MessageSquare,
  Mic,
  MicOff,
  MonitorUp,
  Pencil,
  Plus,
  Presentation,
  Send,
  Terminal,
  Video,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type {
  GradeBand,
  LiveClassMessage,
  LiveClassSession,
  SubjectFilter,
  SubjectName,
  UserProfile,
} from '../types/school';
import {
  ALL_SUBJECTS,
  getGradeBand,
  getSubjectsForGrade,
  matchesSubjectFilter,
} from '../data/curriculumData';
import { getBookForGradeAndSubject } from '../data/booksData';
import {
  LANGUAGE_OPTIONS,
  type AppLanguage,
  type TranslationBundle,
} from '../i18n/translations';
import {
  getCachedBookTranslation,
  translateBookChapter,
  type TranslatedChapterPayload,
} from '../utils/bookTranslation';
import type { LoginIntent } from './LoginRoleModal';

interface LiveClassesViewProps {
  user: User | null;
  profile: UserProfile | null;
  isTeacher: boolean;
  canTeach: boolean;
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  liveClasses: LiveClassSession[];
  language?: AppLanguage;
  onOpenLoginModal: (intent: LoginIntent) => void;
  onSelectWorkspaceRole: (mode: 'teacher' | 'student') => void;
  t: TranslationBundle;
}

function inferSubjectForClass(cls: LiveClassSession): SubjectName {
  if (cls.subject) return cls.subject;
  const available = getSubjectsForGrade(cls.grade);
  const lower = `${cls.topic} ${cls.title}`.toLowerCase();
  const matched = available.find((s) => lower.includes(s.toLowerCase()));
  if (matched) return matched;
  if (lower.includes('python') || lower.includes('html') || lower.includes('sql')) {
    return available.includes('Computer Science')
      ? 'Computer Science'
      : available[0] ?? 'Mathematics';
  }
  return available[0] ?? 'Mathematics';
}

export function LiveClassesView({
  user,
  profile,
  isTeacher,
  canTeach,
  selectedBand,
  selectedGrade,
  selectedSubject,
  liveClasses,
  language = 'en',
  onOpenLoginModal,
  onSelectWorkspaceRole,
  t,
}: LiveClassesViewProps) {
  const [activeClassId, setActiveClassId] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create Live Class form state
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState<SubjectName>(
    selectedSubject === 'all' ? 'Mathematics' : selectedSubject
  );
  const [newChapterNum, setNewChapterNum] = useState<number>(1);
  const [newTopic, setNewTopic] = useState('');
  const [newGrade, setNewGrade] = useState<number>(selectedGrade ?? 8);
  const [newDuration, setNewDuration] = useState<number>(45);
  const [newSchedule, setNewSchedule] = useState('Live Now');
  const [newStatus, setNewStatus] = useState<'live' | 'scheduled'>('live');
  const [newBoard, setNewBoard] = useState(
    'Welcome to Swastik School of Education Live Class!\nFollow the textbook chapter and worked solutions on the right panel.'
  );
  const [creating, setCreating] = useState(false);

  // Classroom Studio & Live Book+Solutions Panel state
  const [boardTab, setBoardTab] = useState<'code' | 'sketch'>('code');
  const [boardDraft, setBoardDraft] = useState('');
  const [savingBoard, setSavingBoard] = useState(false);
  const [showBookPanel, setShowBookPanel] = useState(true);
  const [bookGrade, setBookGrade] = useState<number>(8);
  const [bookSubject, setBookSubject] = useState<SubjectName>('Mathematics');
  const [bookChapterNum, setBookChapterNum] = useState<number>(1);
  const [bookHintsOpen, setBookHintsOpen] = useState<Record<string, boolean>>({});
  const [bookSolutionsOpen, setBookSolutionsOpen] = useState<
    Record<string, boolean>
  >({});
  const [liveBookOriginalEn, setLiveBookOriginalEn] = useState(false);
  const [liveBookTx, setLiveBookTx] = useState<TranslatedChapterPayload | null>(
    null
  );
  const [liveBookTranslating, setLiveBookTranslating] = useState(false);

  const [messages, setMessages] = useState<LiveClassMessage[]>([]);
  const [demoMessages, setDemoMessages] = useState<LiveClassMessage[]>([
    {
      id: 'demo-msg-1',
      classId: 'demo',
      senderId: 'faculty-rohit',
      senderName: 'Faculty Desk',
      senderRole: 'teacher',
      type: 'announcement',
      text: 'Welcome to Swastik School of Education! Open the Book & Solutions panel beside the board to read the chapter and step-by-step solutions together.',
      resolved: false,
    },
  ]);
  const [chatText, setChatText] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);

  // Media Controls (Webcam / Mic / Screen Share)
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [screenOn, setScreenOn] = useState(false);
  const [mediaNotice, setMediaNotice] = useState<string | null>(null);

  // Interactive Sketch Canvas
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const [penColor, setPenColor] = useState('#1d4ed8');

  const filteredClasses = liveClasses.filter((cls) => {
    if (selectedGrade !== null && cls.grade !== selectedGrade) return false;
    if (selectedBand !== 'all' && getGradeBand(cls.grade) !== selectedBand) {
      return false;
    }
    if (!matchesSubjectFilter(selectedSubject, cls.subject, cls.topic)) {
      return false;
    }
    return true;
  });

  const activeClass =
    liveClasses.find((c) => c.id === activeClassId) ?? null;

  useEffect(() => {
    if (!activeClass) return;
    setBoardDraft(activeClass.whiteboardContent);
    setBookGrade(activeClass.grade);
    setBookSubject(inferSubjectForClass(activeClass));
    setBookChapterNum(activeClass.activeChapterNumber ?? 1);
  }, [
    activeClass?.id,
    activeClass?.whiteboardContent,
    activeClass?.grade,
    activeClass?.subject,
    activeClass?.activeChapterNumber,
  ]);

  // Real-time messages listener for Firestore-backed live classes
  useEffect(() => {
    if (!activeClass || activeClass.isDemo || !user) {
      setMessages([]);
      return;
    }
    const path = `liveClasses/${activeClass.id}/messages`;
    const q = query(
      collection(db, path),
      orderBy('createdAt', 'asc'),
      limit(80)
    );
    const unsubscribe = onSnapshot(
      q,
      (snap) => {
        const list: LiveClassMessage[] = snap.docs.map(
          (d) => d.data() as LiveClassMessage
        );
        setMessages(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, path);
      }
    );
    return unsubscribe;
  }, [activeClass?.id, activeClass?.isDemo, user]);

  // Clean up media tracks when exiting classroom
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
        streamRef.current = null;
      }
    };
  }, [activeClassId]);

  const stopMediaStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setMicOn(false);
    setScreenOn(false);
  };

  const toggleCameraAndMic = async (wantVideo: boolean, wantAudio: boolean) => {
    setMediaNotice(null);
    if (!wantVideo && !wantAudio) {
      stopMediaStream();
      return;
    }
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: wantVideo,
        audio: wantAudio,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraOn(wantVideo);
      setMicOn(wantAudio);
      setScreenOn(false);
    } catch {
      setMediaNotice(
        'Camera or microphone access is unavailable or blocked in this browser preview. You can still use the live board, Book & Solutions, and chat.'
      );
    }
  };

  const toggleScreenShare = async () => {
    setMediaNotice(null);
    if (screenOn) {
      stopMediaStream();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
      });
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setScreenOn(true);
      setCameraOn(false);
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setScreenOn(false);
      });
    } catch {
      setMediaNotice(
        'Screen sharing was cancelled or is not supported in this preview frame.'
      );
    }
  };

  const handleCreateLiveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenLoginModal('teacher');
      return;
    }
    if (!newTitle.trim() || !newTopic.trim()) return;
    setCreating(true);
    const id = `class_${Date.now()}`;
    const path = `liveClasses/${id}`;
    try {
      await setDoc(doc(db, 'liveClasses', id), {
        id,
        title: newTitle.trim().slice(0, 150),
        topic: `${newSubject} · ${newTopic.trim()}`.slice(0, 120),
        subject: newSubject,
        activeChapterNumber: newChapterNum,
        grade: newGrade,
        teacherId: user.uid,
        teacherName: (profile?.displayName || user.displayName || 'Faculty').slice(
          0,
          100
        ),
        status: newStatus,
        scheduledAt: newSchedule.trim().slice(0, 64),
        durationMinutes: Math.max(5, Math.min(180, newDuration)),
        whiteboardContent: newBoard.slice(0, 5000),
        whiteboardLanguage: newGrade >= 8 ? 'python' : 'notes',
        meetNotes: 'Live interactive session with Book & Solutions at Swastik School of Education.',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setShowCreateForm(false);
      setNewTitle('');
      setNewTopic('');
      setActiveClassId(id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setCreating(false);
    }
  };

  const handleHostFromTemplate = async (cls: LiveClassSession) => {
    if (!user) {
      onOpenLoginModal('teacher');
      return;
    }
    if (!isTeacher) return;
    setCreating(true);
    const id = `class_${Date.now()}`;
    const path = `liveClasses/${id}`;
    const subj = inferSubjectForClass(cls);
    try {
      await setDoc(doc(db, 'liveClasses', id), {
        id,
        title: cls.title.slice(0, 150),
        topic: cls.topic.slice(0, 120),
        subject: subj,
        activeChapterNumber: cls.activeChapterNumber ?? 1,
        grade: cls.grade,
        teacherId: user.uid,
        teacherName: (profile?.displayName || user.displayName || 'Faculty').slice(
          0,
          100
        ),
        status: 'live',
        scheduledAt: 'Live Now',
        durationMinutes: cls.durationMinutes,
        whiteboardContent: cls.whiteboardContent.slice(0, 5000),
        whiteboardLanguage: cls.whiteboardLanguage || 'notes',
        meetNotes: cls.meetNotes.slice(0, 2000),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setActiveClassId(id);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setCreating(false);
    }
  };

  const canControlActiveClass = Boolean(
    activeClass &&
      !activeClass.isDemo &&
      isTeacher &&
      user &&
      (activeClass.teacherId === user.uid ||
        profile?.role === 'admin' ||
        user.email === 'jkkaushik86@gmail.com')
  );

  const handleUpdateBoard = async (
    nextStatus?: 'scheduled' | 'live' | 'ended',
    syncBook?: { subject: SubjectName; chapterNum: number },
    overrideBoardContent?: string
  ) => {
    if (!activeClass || activeClass.isDemo || !user) return;
    setSavingBoard(true);
    const path = `liveClasses/${activeClass.id}`;
    try {
      await updateDoc(doc(db, 'liveClasses', activeClass.id), {
        whiteboardContent: (overrideBoardContent ?? boardDraft).slice(0, 5000),
        status: nextStatus ?? activeClass.status,
        subject: syncBook?.subject ?? bookSubject,
        activeChapterNumber: syncBook?.chapterNum ?? bookChapterNum,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    } finally {
      setSavingBoard(false);
    }
  };

  const handleSendMessage = async (type: 'chat' | 'hand_raise') => {
    const trimmed = chatText.trim();
    if (!trimmed || !activeClass) return;

    if (activeClass.isDemo) {
      setDemoMessages((prev) => [
        ...prev,
        {
          id: `demo-msg-${Date.now()}`,
          classId: activeClass.id,
          senderId: user?.uid ?? 'guest',
          senderName:
            profile?.displayName ||
            user?.displayName ||
            (isTeacher ? 'Teacher' : 'Student'),
          senderRole: isTeacher ? 'teacher' : profile?.role ?? 'student',
          type,
          text: trimmed.slice(0, 1000),
          resolved: false,
        },
      ]);
      setChatText('');
      return;
    }

    if (!user) {
      onOpenLoginModal('student');
      return;
    }

    setSendingMsg(true);
    const msgId = `msg_${Date.now()}`;
    const path = `liveClasses/${activeClass.id}/messages/${msgId}`;
    try {
      await setDoc(doc(db, 'liveClasses', activeClass.id, 'messages', msgId), {
        id: msgId,
        classId: activeClass.id,
        senderId: user.uid,
        senderName: (profile?.displayName || user.displayName || 'Student').slice(
          0,
          100
        ),
        senderRole: isTeacher ? 'teacher' : profile?.role ?? 'student',
        type,
        text: trimmed.slice(0, 1000),
        resolved: false,
        createdAt: serverTimestamp(),
      });
      setChatText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setSendingMsg(false);
    }
  };

  const handleResolveMessage = async (msg: LiveClassMessage) => {
    if (!activeClass) return;
    if (activeClass.isDemo) {
      setDemoMessages((prev) =>
        prev.map((m) => (m.id === msg.id ? { ...m, resolved: !m.resolved } : m))
      );
      return;
    }
    if (!user) return;
    const path = `liveClasses/${activeClass.id}/messages/${msg.id}`;
    try {
      await updateDoc(doc(db, 'liveClasses', activeClass.id, 'messages', msg.id), {
        resolved: !msg.resolved,
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  // Canvas drawing helpers
  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    isDrawingRef.current = true;
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    isDrawingRef.current = false;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const activeMessages = activeClass?.isDemo ? demoMessages : messages;
  const classroomBookSubjects = getSubjectsForGrade(bookGrade);
  const effectiveBookSubject = classroomBookSubjects.includes(bookSubject)
    ? bookSubject
    : classroomBookSubjects[0] ?? 'Mathematics';
  const liveBook = getBookForGradeAndSubject(bookGrade, effectiveBookSubject);
  const liveChapter =
    liveBook?.chapters.find((c) => c.chapterNumber === bookChapterNum) ??
    liveBook?.chapters[0];

  const liveLangObj =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    LANGUAGE_OPTIONS[0];

  useEffect(() => {
    if (
      !activeClass ||
      !showBookPanel ||
      !liveBook ||
      !liveChapter ||
      language === 'en' ||
      liveBookOriginalEn
    ) {
      setLiveBookTx(null);
      setLiveBookTranslating(false);
      return;
    }

    const cached = getCachedBookTranslation(liveChapter.id, language);
    if (cached) {
      setLiveBookTx(cached);
      setLiveBookTranslating(false);
      return;
    }

    let cancelled = false;
    setLiveBookTx(null);
    setLiveBookTranslating(true);
    void translateBookChapter({
      languageCode: language,
      boardLabel: 'NCERT / CBSE',
      grade: bookGrade,
      subject: effectiveBookSubject,
      bookTitle: liveBook.bookTitle,
      subtitle: liveBook.subtitle,
      chapter: liveChapter,
    })
      .then((tx) => {
        if (!cancelled) setLiveBookTx(tx);
      })
      .catch(() => {
        if (!cancelled) setLiveBookTx(null);
      })
      .finally(() => {
        if (!cancelled) setLiveBookTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeClass?.id,
    showBookPanel,
    liveChapter?.id,
    language,
    liveBookOriginalEn,
    bookGrade,
    effectiveBookSubject,
    liveBook?.bookTitle,
    liveBook?.subtitle,
  ]);

  const usingLiveTx = Boolean(
    liveBookTx && language !== 'en' && !liveBookOriginalEn
  );
  const displayLiveBookTitle = usingLiveTx
    ? liveBookTx!.bookTitle
    : liveBook?.bookTitle ?? '';
  const displayLiveChTitle = usingLiveTx
    ? liveBookTx!.title
    : liveChapter?.title ?? '';
  const displayLiveSummary = usingLiveTx
    ? liveBookTx!.summary
    : liveChapter?.summary ?? '';
  const displayLiveFormulas = usingLiveTx
    ? liveBookTx!.formulasOrRules
    : liveChapter?.formulasOrRules ?? [];
  const displayLiveExercises = usingLiveTx
    ? liveBookTx!.exercises
    : liveChapter?.exercises ?? [];

  const allLiveSolutionsVisible = Boolean(
    displayLiveExercises.length > 0 &&
      displayLiveExercises.every((ex) => bookSolutionsOpen[ex.id])
  );

  const toggleAllLiveSolutions = () => {
    if (!liveChapter) return;
    const next = !allLiveSolutionsVisible;
    setBookSolutionsOpen((prev) => {
      const copy = { ...prev };
      liveChapter.exercises.forEach((ex) => {
        copy[ex.id] = next;
      });
      return copy;
    });
  };

  const copyTextToWhiteboard = (textToCopy: string) => {
    const nextBoard = `${boardDraft ? `${boardDraft}\n\n` : ''}${textToCopy}`;
    setBoardDraft(nextBoard);
    setBoardTab('code');
    if (canControlActiveClass) {
      void handleUpdateBoard(undefined, undefined, nextBoard);
    }
  };

  if (activeClass) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-5">
        {/* Top Classroom Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white border border-slate-200 rounded-xl p-5">
          <div>
            <p className="text-xs font-medium text-slate-500 mb-1">
              {t.classWord} {activeClass.grade} · {activeClass.topic} ·{' '}
              <span
                className={
                  activeClass.status === 'live'
                    ? 'text-emerald-700 font-semibold'
                    : 'text-amber-700 font-semibold'
                }
              >
                {activeClass.status === 'live'
                  ? 'Live Session Active'
                  : activeClass.status === 'scheduled'
                  ? 'Scheduled Preview'
                  : 'Session Ended'}
              </span>
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              {activeClass.title}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBookPanel((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                showBookPanel
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>
                {showBookPanel
                  ? `Hide ${t.liveBookSolutionsBtn}`
                  : `Show ${t.liveBookSolutionsBtn}`}
              </span>
            </button>

            {isTeacher && activeClass.isDemo && (
              <button
                type="button"
                disabled={creating}
                onClick={() => void handleHostFromTemplate(activeClass)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>
                  {creating ? 'Starting...' : 'Host Live Session as Teacher'}
                </span>
              </button>
            )}

            {canControlActiveClass && (
              <>
                {activeClass.status !== 'live' && (
                  <button
                    type="button"
                    onClick={() => void handleUpdateBoard('live')}
                    className="px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
                  >
                    Go Live Now
                  </button>
                )}
                {activeClass.status === 'live' && (
                  <button
                    type="button"
                    onClick={() => void handleUpdateBoard('ended')}
                    className="px-3.5 py-2 text-xs font-semibold bg-slate-800 text-white rounded-lg hover:bg-slate-900 transition-colors whitespace-nowrap"
                  >
                    End Class
                  </button>
                )}
              </>
            )}

            <button
              type="button"
              onClick={() => {
                stopMediaStream();
                setActiveClassId(null);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
            >
              <X className="w-4 h-4" />
              <span>Leave Classroom</span>
            </button>
          </div>
        </div>

        {/* Live Classroom Stage + Book & Solutions Split View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Stage: Video, Whiteboard, and Live Chat */}
          <div
            className={`${
              showBookPanel ? 'lg:col-span-7' : 'lg:col-span-8'
            } space-y-4`}
          >
            {/* Media Control & Video Feed Bar */}
            <div className="bg-slate-900 text-white rounded-xl overflow-hidden border border-slate-800">
              <div className="aspect-video max-h-[280px] w-full bg-slate-950 relative flex items-center justify-center">
                {cameraOn || screenOn ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="text-center p-6">
                    <Video className="w-9 h-9 text-blue-400 mx-auto mb-2" />
                    <p className="text-sm font-semibold text-white">
                      Instructor: {activeClass.teacherName}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">
                      {activeClass.meetNotes}
                    </p>
                  </div>
                )}
              </div>

              <div className="px-4 py-3 bg-slate-900 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleCameraAndMic(!cameraOn, micOn)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      cameraOn
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {cameraOn ? (
                      <Camera className="w-3.5 h-3.5" />
                    ) : (
                      <CameraOff className="w-3.5 h-3.5" />
                    )}
                    <span>{cameraOn ? 'Camera On' : 'Turn On Camera'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleCameraAndMic(cameraOn, !micOn)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      micOn
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {micOn ? (
                      <Mic className="w-3.5 h-3.5" />
                    ) : (
                      <MicOff className="w-3.5 h-3.5" />
                    )}
                    <span>{micOn ? 'Mic On' : 'Turn On Mic'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void toggleScreenShare()}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                      screenOn
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    <MonitorUp className="w-3.5 h-3.5" />
                    <span>{screenOn ? 'Stop Share' : 'Share Screen'}</span>
                  </button>
                </div>

                <span className="text-xs text-slate-400 tabular-nums">
                  {activeClass.durationMinutes} min session
                </span>
              </div>
              {mediaNotice && (
                <div className="px-4 py-2 bg-amber-950/60 border-t border-amber-900 text-xs text-amber-200">
                  {mediaNotice}
                </div>
              )}
            </div>

            {/* Interactive Whiteboard & Sketch Pad */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setBoardTab('code')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      boardTab === 'code'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Terminal className="w-3.5 h-3.5" />
                    <span>Lesson &amp; Code Board</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setBoardTab('sketch')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      boardTab === 'sketch'
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Drawing Whiteboard</span>
                  </button>
                </div>

                {boardTab === 'code' && canControlActiveClass && (
                  <button
                    type="button"
                    disabled={savingBoard}
                    onClick={() => void handleUpdateBoard()}
                    className="px-3.5 py-1.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
                  >
                    {savingBoard ? 'Syncing...' : 'Broadcast Board'}
                  </button>
                )}

                {boardTab === 'sketch' && (
                  <div className="flex items-center gap-2">
                    {['#1d4ed8', '#0f172a', '#059669', '#dc2626'].map((col) => (
                      <button
                        key={col}
                        type="button"
                        aria-label={`Select color ${col}`}
                        onClick={() => setPenColor(col)}
                        className={`w-6 h-6 rounded-full border-2 ${
                          penColor === col
                            ? 'border-slate-900 scale-110'
                            : 'border-white'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      <span>Clear</span>
                    </button>
                  </div>
                )}
              </div>

              {boardTab === 'code' ? (
                <div className="p-5">
                  {canControlActiveClass ? (
                    <textarea
                      rows={8}
                      value={boardDraft}
                      onChange={(e) => setBoardDraft(e.target.value)}
                      className="w-full font-mono text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg p-4 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  ) : (
                    <pre className="font-mono text-sm text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-4 overflow-x-auto leading-relaxed whitespace-pre-wrap">
                      {activeClass.whiteboardContent}
                    </pre>
                  )}
                </div>
              ) : (
                <div className="p-4 bg-slate-50">
                  <canvas
                    ref={canvasRef}
                    width={760}
                    height={320}
                    onPointerDown={startDraw}
                    onPointerMove={moveDraw}
                    onPointerUp={endDraw}
                    onPointerLeave={endDraw}
                    className="w-full h-[260px] bg-white border border-slate-200 rounded-lg cursor-crosshair touch-none"
                  />
                </div>
              )}
            </div>

            {/* Classroom Live Chat & Raise Hand */}
            <div className="bg-white border border-slate-200 rounded-xl flex flex-col max-h-[360px]">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-blue-700" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Classroom Chat &amp; Doubts
                  </h3>
                </div>
                <span className="text-xs text-slate-500 tabular-nums">
                  {activeMessages.length} notes
                </span>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-2.5 min-h-[140px]">
                {activeMessages.length === 0 ? (
                  <p className="text-xs text-slate-500 text-center py-4">
                    No messages yet. Say hello or raise your hand to ask a
                    question.
                  </p>
                ) : (
                  activeMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`p-3 rounded-lg border text-sm ${
                        msg.type === 'hand_raise'
                          ? 'bg-amber-50 border-amber-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="text-xs font-semibold text-slate-900">
                          {msg.senderName} ·{' '}
                          <span className="font-normal text-slate-500">
                            {msg.type === 'hand_raise'
                              ? msg.resolved
                                ? 'Hand Raised (Resolved)'
                                : 'Hand Raised'
                              : msg.senderRole}
                          </span>
                        </span>
                        {msg.type === 'hand_raise' && isTeacher && (
                          <button
                            type="button"
                            onClick={() => void handleResolveMessage(msg)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>{msg.resolved ? 'Reopen' : 'Resolve'}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 leading-relaxed">
                        {msg.text}
                      </p>
                    </div>
                  ))
                )}
              </div>

              <div className="p-3.5 border-t border-slate-200 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  maxLength={1000}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Ask a live question or reply in chat..."
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={sendingMsg || !chatText.trim()}
                    onClick={() => void handleSendMessage('hand_raise')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <Hand className="w-3.5 h-3.5" />
                    <span>Raise Hand</span>
                  </button>
                  <button
                    type="button"
                    disabled={sendingMsg || !chatText.trim()}
                    onClick={() => void handleSendMessage('chat')}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right Split Panel: Book & Worked Solutions Alongside Live Class */}
          {showBookPanel && liveBook && liveChapter && (
            <aside className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col lg:max-h-[960px]">
              <div className="p-4 border-b border-slate-200 bg-slate-50/70 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-700">
                    <BookOpen className="w-4 h-4" />
                    <span>{t.liveBookSolutionsBtn}</span>
                  </div>
                  {canControlActiveClass && (
                    <button
                      type="button"
                      disabled={savingBoard}
                      onClick={() =>
                        void handleUpdateBoard(undefined, {
                          subject: effectiveBookSubject,
                          chapterNum: liveChapter.chapterNumber,
                        })
                      }
                      className="px-2.5 py-1 text-[11px] font-semibold bg-emerald-700 text-white rounded-md hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap"
                    >
                      Sync Chapter to Students
                    </button>
                  )}
                </div>

                {/* Book Grade / Subject / Chapter Pickers */}
                <div className="grid grid-cols-3 gap-2">
                  <select
                    value={bookGrade}
                    onChange={(e) => {
                      const nextG = Number(e.target.value);
                      setBookGrade(nextG);
                      setBookChapterNum(1);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg tabular-nums"
                  >
                    {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                      <option key={g} value={g}>
                        {t.classWord} {g}
                      </option>
                    ))}
                  </select>

                  <select
                    value={effectiveBookSubject}
                    onChange={(e) => {
                      setBookSubject(e.target.value as SubjectName);
                      setBookChapterNum(1);
                    }}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                  >
                    {classroomBookSubjects.map((s) => (
                      <option key={s} value={s}>
                        {t.subjectNames[s]}
                      </option>
                    ))}
                  </select>

                  <select
                    value={liveChapter.chapterNumber}
                    onChange={(e) => setBookChapterNum(Number(e.target.value))}
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-300 rounded-lg"
                  >
                    {liveBook.chapters.map((ch) => (
                      <option key={ch.id} value={ch.chapterNumber}>
                        Ch {ch.chapterNumber}: {ch.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-4 overflow-y-auto space-y-4">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold text-blue-700">
                      {displayLiveBookTitle} · Chapter {liveChapter.chapterNumber}
                    </p>
                    {language !== 'en' && (
                      <button
                        type="button"
                        onClick={() => setLiveBookOriginalEn((v) => !v)}
                        className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 hover:text-blue-700 underline"
                      >
                        <Languages className="w-3 h-3" />
                        <span>
                          {liveBookOriginalEn
                            ? liveLangObj.nativeLabel
                            : 'English'}
                        </span>
                      </button>
                    )}
                  </div>
                  {liveBook.nationalBookSeries && (
                    <p className="text-[10px] font-medium text-emerald-800 mt-0.5">
                      {liveBook.nationalBookSeries}
                    </p>
                  )}
                  {liveBookTranslating && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-blue-700 mt-1">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      <span>
                        {t.translatingBookLabel} ({liveLangObj.nativeLabel})
                      </span>
                    </p>
                  )}
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">
                    {displayLiveChTitle}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">
                    {displayLiveSummary}
                  </p>
                </div>

                {/* Key Formulas & Quick Teacher Whiteboard Copy */}
                <div className="p-3.5 rounded-xl bg-slate-900 text-slate-100 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-blue-300">
                      {t.formulasLabel}
                    </span>
                    {canControlActiveClass && (
                      <button
                        type="button"
                        onClick={() =>
                          copyTextToWhiteboard(
                            `Chapter ${liveChapter.chapterNumber}: ${displayLiveChTitle}\n` +
                              displayLiveFormulas.join('\n')
                          )
                        }
                        className="text-[11px] font-semibold text-white bg-blue-700 hover:bg-blue-600 px-2 py-1 rounded"
                      >
                        Send to Whiteboard
                      </button>
                    )}
                  </div>
                  <ul className="space-y-1">
                    {displayLiveFormulas.map((rule, rIdx) => (
                      <li
                        key={`${rIdx}-${rule.slice(0, 20)}`}
                        className="text-xs font-mono text-slate-100"
                      >
                        {rule}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Exercises + Worked Solutions right alongside Live Class */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-xs font-bold text-slate-900">
                      {t.exercisesLabel} ({displayLiveExercises.length})
                    </h4>
                    <button
                      type="button"
                      onClick={toggleAllLiveSolutions}
                      className="px-2.5 py-1 text-[11px] font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-md"
                    >
                      {allLiveSolutionsVisible
                        ? t.hideAllSolutionsBtn
                        : t.showAllSolutionsBtn}
                    </button>
                  </div>

                  {displayLiveExercises.map((ex) => {
                    const hintShown = Boolean(bookHintsOpen[ex.id]);
                    const solShown = Boolean(bookSolutionsOpen[ex.id]);

                    return (
                      <div
                        key={ex.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2.5"
                      >
                        <p className="text-[11px] font-mono font-semibold text-blue-700">
                          {ex.questionNumber}
                        </p>
                        <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                          {ex.question}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setBookHintsOpen((prev) => ({
                                ...prev,
                                [ex.id]: !prev[ex.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-amber-100 text-amber-900 rounded-md hover:bg-amber-200"
                          >
                            <Lightbulb className="w-3 h-3" />
                            <span>{t.showHintLabel}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setBookSolutionsOpen((prev) => ({
                                ...prev,
                                [ex.id]: !prev[ex.id],
                              }))
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold bg-blue-700 text-white rounded-md hover:bg-blue-800"
                          >
                            {solShown ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                            <span>
                              {solShown
                                ? t.hideSolutionLabel
                                : t.viewSolutionLabel}
                            </span>
                          </button>

                          {canControlActiveClass && (
                            <button
                              type="button"
                              onClick={() =>
                                copyTextToWhiteboard(
                                  `${ex.questionNumber}: ${ex.question}\n${ex.stepByStepAnswer.join(
                                    '\n'
                                  )}\nAnswer: ${ex.finalAnswer}`
                                )
                              }
                              className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-slate-300 text-slate-700 rounded-md hover:border-blue-600"
                            >
                              Board
                            </button>
                          )}
                        </div>

                        {hintShown && (
                          <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-950">
                            <span className="font-semibold">
                              {t.showHintLabel}:{' '}
                            </span>
                            {ex.hint}
                          </div>
                        )}

                        {solShown && (
                          <div className="p-3 rounded-lg bg-white border border-slate-200 space-y-1.5">
                            {ex.stepByStepAnswer.map((step, sIdx) => (
                              <p
                                key={`${ex.id}-live-step-${sIdx}`}
                                className="text-[11px] text-slate-700 leading-relaxed"
                              >
                                {step}
                              </p>
                            ))}
                            <p className="pt-1.5 border-t border-slate-100 text-[11px] font-bold text-emerald-700 flex items-center gap-1">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{ex.finalAnswer}</span>
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </aside>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            Interactive Classroom with Book &amp; Solutions · Classes 1–12
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.liveHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-1">{t.liveSubheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {!user ? (
            <>
              <button
                type="button"
                onClick={() => onOpenLoginModal('student')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4" />
                <span>{t.studentLogin}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLoginModal('teacher')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap"
              >
                <Presentation className="w-4 h-4" />
                <span>{t.teacherLogin}</span>
              </button>
            </>
          ) : (
            <>
              {canTeach && (
                <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
                  <button
                    type="button"
                    onClick={() => onSelectWorkspaceRole('teacher')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      isTeacher
                        ? 'bg-white text-emerald-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.teacherModeLabel}
                  </button>
                  <button
                    type="button"
                    onClick={() => onSelectWorkspaceRole('student')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      !isTeacher
                        ? 'bg-white text-blue-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {t.studentModeLabel}
                  </button>
                </div>
              )}

              {!canTeach && (
                <button
                  type="button"
                  onClick={() => onOpenLoginModal('teacher')}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  <Presentation className="w-3.5 h-3.5 text-emerald-700" />
                  <span>{t.teacherLogin}</span>
                </button>
              )}

              {isTeacher && (
                <button
                  type="button"
                  onClick={() => setShowCreateForm((v) => !v)}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {showCreateForm ? 'Close Form' : 'Take / Start Live Class'}
                  </span>
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {showCreateForm && isTeacher && (
        <form
          onSubmit={handleCreateLiveClass}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">
            Create &amp; Start Live Classroom Session
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Class Title
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={150}
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Quadratic Equations Live Session"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.subjectLabel}
              </label>
              <select
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value as SubjectName)}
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
                maxLength={85}
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="e.g., Factorization & Word Problems"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.classWord}
                </label>
                <select
                  value={newGrade}
                  onChange={(e) => setNewGrade(Number(e.target.value))}
                  className="w-full px-2 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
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
                  Book Ch
                </label>
                <select
                  value={newChapterNum}
                  onChange={(e) => setNewChapterNum(Number(e.target.value))}
                  className="w-full px-2 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                >
                  {[1, 2, 3].map((ch) => (
                    <option key={ch} value={ch}>
                      Ch {ch}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Mode
                </label>
                <select
                  value={newStatus}
                  onChange={(e) =>
                    setNewStatus(e.target.value as 'live' | 'scheduled')
                  }
                  className="w-full px-2 py-2 text-sm border border-slate-300 rounded-lg"
                >
                  <option value="live">Live</option>
                  <option value="scheduled">Sched.</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Schedule Time Label
              </label>
              <input
                type="text"
                maxLength={64}
                value={newSchedule}
                onChange={(e) => setNewSchedule(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duration (Minutes)
              </label>
              <input
                type="number"
                min={5}
                max={180}
                value={newDuration}
                onChange={(e) => setNewDuration(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Initial Lesson / Code Whiteboard
            </label>
            <textarea
              rows={3}
              maxLength={5000}
              value={newBoard}
              onChange={(e) => setNewBoard(e.target.value)}
              className="w-full font-mono text-xs px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
            >
              {creating ? 'Launching...' : 'Launch Live Class'}
            </button>
          </div>
        </form>
      )}

      {filteredClasses.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-sm font-medium text-slate-900">
            No live classes match the selected class or subject filter.
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Switch to All Classes or All Subjects above to view every active
            classroom.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredClasses.map((cls) => (
            <div
              key={cls.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <p className="text-xs text-slate-500 mb-2 tabular-nums">
                  {t.classWord} {cls.grade} · {cls.topic} ·{' '}
                  <span
                    className={
                      cls.status === 'live'
                        ? 'text-emerald-700 font-semibold'
                        : cls.status === 'scheduled'
                        ? 'text-amber-700 font-semibold'
                        : 'text-slate-600'
                    }
                  >
                    {cls.status === 'live'
                      ? 'Live Now'
                      : cls.status === 'scheduled'
                      ? 'Scheduled'
                      : 'Completed'}
                  </span>
                </p>
                <h2 className="text-lg font-bold text-slate-900 mb-2">
                  {cls.title}
                </h2>
                <p className="text-xs text-slate-600">
                  Instructor: {cls.teacherName} · {cls.scheduledAt} ·{' '}
                  {cls.durationMinutes} mins
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-blue-700" />
                  <span>Whiteboard + {t.liveBookSolutionsBtn}</span>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {isTeacher && cls.isDemo && (
                    <button
                      type="button"
                      disabled={creating}
                      onClick={() => void handleHostFromTemplate(cls)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
                    >
                      <Presentation className="w-3.5 h-3.5" />
                      <span>Take Live Class</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveClassId(cls.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                  >
                    <Video className="w-3.5 h-3.5" />
                    <span>
                      {isTeacher && !cls.isDemo
                        ? 'Teach / Manage Class'
                        : cls.status === 'live'
                        ? 'Join Live Class'
                        : 'Join Classroom'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
