import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { Bell, Mail, Menu, ShieldAlert, X } from 'lucide-react';
import {
  auth,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGoogle,
  signOutUser,
} from './firebase';
import {
  SCHOOL_IMAGES,
  STARTER_DOUBTS,
  STARTER_HOMEWORKS,
  STARTER_LIVE_CLASSES,
  STARTER_QUIZZES,
} from './data/curriculumData';
import { TRANSLATIONS, type AppLanguage } from './i18n/translations';
import type {
  AppSettings,
  ContactMessage,
  DoubtQuestion,
  GradeBand,
  HomeworkItem,
  HomeworkSubmission,
  LiveClassSession,
  NavTab,
  QuizAttempt,
  QuizDefinition,
  SubjectFilter,
  TeacherInvite,
  TeacherRequest,
  UserProfile,
  UserRole,
} from './types/school';
import { GradeFilterBar } from './components/GradeFilterBar';
import { CurriculumView } from './components/CurriculumView';
import { BooksSolutionsView } from './components/BooksSolutionsView';
import { LiveClassesView } from './components/LiveClassesView';
import { HomeworkDoubtHub } from './components/HomeworkDoubtHub';
import { QuizzesView } from './components/QuizzesView';
import { QuestionLabView } from './components/QuestionLabView';
import { ProfileModal } from './components/ProfileModal';
import { LoginRoleModal, type LoginIntent } from './components/LoginRoleModal';
import { ContactUsModal } from './components/ContactUsModal';
import { AdminDashboardView } from './components/AdminDashboardView';

const BOOTSTRAP_ADMIN_EMAIL = 'jkkaushik86@gmail.com';
const LANG_STORAGE_KEY = 'swastik_school_lang';

const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 'main',
  schoolBanner: '',
  bannerEnabled: false,
  allowLiveClasses: true,
  allowHomeworkUploads: true,
  allowQuizzes: true,
  allowStudentDoubts: true,
  allowTeacherSelfSignup: true,
  allowAiTutor: true,
  maintenanceMode: false,
  contactPhone: '8818002211',
  contactEmail: 'jkkaushik86@gmail.com',
  updatedBy: 'system',
};

export default function App() {
  const [activeTab, setActiveTab] = useState<NavTab>('curriculum');
  const [selectedBand, setSelectedBand] = useState<GradeBand>('all');
  const [selectedGrade, setSelectedGrade] = useState<number | null>(null);
  const [selectedSubject, setSelectedSubject] = useState<SubjectFilter>('all');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [language, setLanguage] = useState<AppLanguage>(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved && saved in TRANSLATIONS) {
        return saved as AppLanguage;
      }
    } catch {
      // Ignore storage failures
    }
    return 'en';
  });

  const handleSelectLanguage = (nextLang: AppLanguage) => {
    setLanguage(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage failures
    }
  };

  const t = TRANSLATIONS[language];

  const navItems: { id: NavTab; label: string }[] = [
    { id: 'curriculum', label: t.navCurriculum },
    { id: 'books', label: t.navBooks },
    { id: 'live', label: t.navLive },
    { id: 'homework', label: t.navHomeworkDoubts },
    { id: 'quizzes', label: t.navQuizzes },
    { id: 'questions', label: t.navPractice },
  ];

  // Auth & Profile State
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [loginIntent, setLoginIntent] = useState<LoginIntent>('student');
  const [workspaceRole, setWorkspaceRole] = useState<'teacher' | 'student'>(
    'teacher'
  );
  const [authBanner, setAuthBanner] = useState<string | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings>(DEFAULT_APP_SETTINGS);
  const [allProfiles, setAllProfiles] = useState<UserProfile[]>([]);
  const [teacherInvites, setTeacherInvites] = useState<TeacherInvite[]>([]);
  const [teacherRequests, setTeacherRequests] = useState<TeacherRequest[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactMessage[]>([]);
  const [myTeacherRequest, setMyTeacherRequest] =
    useState<TeacherRequest | null>(null);

  // Firestore Collections State
  const [dbLiveClasses, setDbLiveClasses] = useState<LiveClassSession[]>([]);
  const [dbHomeworks, setDbHomeworks] = useState<HomeworkItem[]>([]);
  const [dbSubmissions, setDbSubmissions] = useState<HomeworkSubmission[]>([]);
  const [dbQuizzes, setDbQuizzes] = useState<QuizDefinition[]>([]);
  const [dbAttempts, setDbAttempts] = useState<QuizAttempt[]>([]);
  const [dbDoubts, setDbDoubts] = useState<DoubtQuestion[]>([]);
  const [seeding, setSeeding] = useState(false);

  const isAdmin =
    Boolean(user?.emailVerified && user?.email === BOOTSTRAP_ADMIN_EMAIL) ||
    profile?.role === 'admin';
  const canTeach =
    isAdmin || profile?.role === 'teacher' || profile?.role === 'admin';
  const isTeacher = canTeach && workspaceRole === 'teacher';
  const isSuspended = !isAdmin && profile?.status === 'suspended';

  const openLoginModal = (intent: LoginIntent) => {
    setLoginIntent(intent);
    setLoginModalOpen(true);
  };

  // Auth listener & profile initialization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setAllProfiles([]);
        setAuthReady(true);
        return;
      }

      try {
        const userRef = doc(db, 'users', nextUser.uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid: nextUser.uid,
            email: (nextUser.email || 'student@swastik.edu').slice(0, 200),
            displayName: (nextUser.displayName || 'Swastik Student').slice(0, 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }

        const profRef = doc(db, 'profiles', nextUser.uid);
        const profSnap = await getDoc(profRef);
        const defaultRole: UserRole =
          nextUser.emailVerified && nextUser.email === BOOTSTRAP_ADMIN_EMAIL
            ? 'admin'
            : 'student';

        if (!profSnap.exists()) {
          await setDoc(profRef, {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || 'Swastik Student').slice(0, 100),
            role: defaultRole,
            grade: 8,
            section: 'A',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          setProfile({
            uid: nextUser.uid,
            displayName: (nextUser.displayName || 'Swastik Student').slice(0, 100),
            role: defaultRole,
            grade: 8,
            section: 'A',
          });
        } else {
          setProfile(profSnap.data() as UserProfile);
        }
      } catch (error) {
        console.error('Profile sync error:', error);
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // Load Firestore data only after authReady & authenticated
  useEffect(() => {
    if (!authReady || !user) {
      setDbLiveClasses([]);
      setDbHomeworks([]);
      setDbSubmissions([]);
      setDbQuizzes([]);
      setDbAttempts([]);
      setDbDoubts([]);
      return;
    }

    const unsubLive = onSnapshot(
      query(collection(db, 'liveClasses'), orderBy('createdAt', 'desc'), limit(40)),
      (snap) => {
        setDbLiveClasses(snap.docs.map((d) => d.data() as LiveClassSession));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'liveClasses')
    );

    const unsubHw = onSnapshot(
      query(
        collection(db, 'homeworks'),
        where('status', '==', 'active'),
        limit(40)
      ),
      (snap) => {
        setDbHomeworks(snap.docs.map((d) => d.data() as HomeworkItem));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'homeworks')
    );

    const submissionsQuery = isTeacher
      ? query(collection(db, 'submissions'), orderBy('submittedAt', 'desc'), limit(50))
      : query(
          collection(db, 'submissions'),
          where('studentId', '==', user.uid),
          limit(50)
        );
    const unsubSub = onSnapshot(
      submissionsQuery,
      (snap) => {
        setDbSubmissions(snap.docs.map((d) => d.data() as HomeworkSubmission));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'submissions')
    );

    const unsubQuizzes = onSnapshot(
      query(
        collection(db, 'quizzes'),
        where('status', '==', 'published'),
        limit(40)
      ),
      (snap) => {
        setDbQuizzes(snap.docs.map((d) => d.data() as QuizDefinition));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'quizzes')
    );

    const unsubAttempts = onSnapshot(
      query(
        collection(db, 'quizAttempts'),
        where('studentId', '==', user.uid),
        limit(30)
      ),
      (snap) => {
        setDbAttempts(snap.docs.map((d) => d.data() as QuizAttempt));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'quizAttempts')
    );

    const unsubDoubts = onSnapshot(
      query(collection(db, 'doubts'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        setDbDoubts(snap.docs.map((d) => d.data() as DoubtQuestion));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'doubts')
    );

    return () => {
      unsubLive();
      unsubHw();
      unsubSub();
      unsubQuizzes();
      unsubAttempts();
      unsubDoubts();
    };
  }, [authReady, user?.uid, isTeacher]);

  useEffect(() => {
    if (!authReady || !user) {
      setMyTeacherRequest(null);
      return;
    }
    void (async () => {
      try {
        const snap = await getDoc(doc(db, 'teacherRequests', user.uid));
        setMyTeacherRequest(
          snap.exists() ? (snap.data() as TeacherRequest) : null
        );
      } catch {
        setMyTeacherRequest(null);
      }
    })();
  }, [authReady, user?.uid]);

  // Global App Settings real-time listener (controlled by Admin)
  useEffect(() => {
    const unsubSettings = onSnapshot(
      doc(db, 'appSettings', 'main'),
      (snap) => {
        if (snap.exists()) {
          setAppSettings({
            ...DEFAULT_APP_SETTINGS,
            ...(snap.data() as Partial<AppSettings>),
          });
        } else {
          setAppSettings(DEFAULT_APP_SETTINGS);
        }
      },
      () => {
        setAppSettings(DEFAULT_APP_SETTINGS);
      }
    );
    return unsubSettings;
  }, []);

  const loadAdminWorkspaceData = async () => {
    if (!isAdmin || !user) return;
    try {
      const [profSnap, invSnap, reqSnap, fsMsgSnap] = await Promise.all([
        getDocs(query(collection(db, 'profiles'), limit(100))),
        getDocs(query(collection(db, 'teacherInvites'), limit(30))),
        getDocs(query(collection(db, 'teacherRequests'), limit(50))),
        getDocs(
          query(
            collection(db, 'contactMessages'),
            orderBy('createdAt', 'desc'),
            limit(60)
          )
        ),
      ]);
      setAllProfiles(profSnap.docs.map((d) => d.data() as UserProfile));
      setTeacherInvites(invSnap.docs.map((d) => d.data() as TeacherInvite));
      setTeacherRequests(reqSnap.docs.map((d) => d.data() as TeacherRequest));

      const firestoreMsgs: ContactMessage[] = fsMsgSnap.docs.map((d) => ({
        ...(d.data() as ContactMessage),
        source: 'firestore',
      }));

      let serverMsgs: ContactMessage[] = [];
      try {
        const token = await user.getIdToken();
        const resp = await fetch('/api/admin/contact-messages', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (resp.ok) {
          const json = (await resp.json()) as { messages?: ContactMessage[] };
          serverMsgs = (json.messages ?? []).map((m) => ({
            ...m,
            source: 'server' as const,
          }));
        }
      } catch {
        serverMsgs = [];
      }

      const byId = new Map<string, ContactMessage>();
      serverMsgs.forEach((m) => byId.set(m.id, m));
      firestoreMsgs.forEach((m) => byId.set(m.id, m));
      setContactMessages(Array.from(byId.values()));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'profiles');
    }
  };

  useEffect(() => {
    if (!isAdmin || !user) {
      setContactMessages([]);
      return;
    }
    if (profileModalOpen || activeTab === 'admin') {
      void loadAdminWorkspaceData();
    }
  }, [profileModalOpen, activeTab, isAdmin, user?.uid]);

  const handleSignIn = async (intent: LoginIntent = 'student') => {
    setAuthBanner(null);
    try {
      const signedInUser = await signInWithGoogle();
      const isOwnerAdmin =
        signedInUser.emailVerified &&
        signedInUser.email === BOOTSTRAP_ADMIN_EMAIL;
      const profSnap = await getDoc(doc(db, 'profiles', signedInUser.uid));
      const role = profSnap.exists()
        ? (profSnap.data() as UserProfile).role
        : 'student';

      if (intent === 'admin') {
        if (isOwnerAdmin || role === 'admin') {
          setWorkspaceRole('teacher');
          setActiveTab('admin');
          setLoginModalOpen(false);
        } else {
          setLoginIntent('admin');
          setLoginModalOpen(true);
        }
        return;
      }

      setWorkspaceRole(intent === 'teacher' ? 'teacher' : 'student');
      if (intent === 'teacher' && !isOwnerAdmin && role !== 'teacher' && role !== 'admin') {
        setLoginIntent('teacher');
        setLoginModalOpen(true);
      }
    } catch (error) {
      const msg =
        error instanceof Error
          ? error.message
          : 'Google sign-in was cancelled or blocked.';
      setAuthBanner(msg);
      throw error;
    }
  };

  const handleRedeemTeacherCode = async (
    rawCode: string,
    subjectSpecialty: string
  ) => {
    if (!user) return;
    if (!appSettings.allowTeacherSelfSignup) {
      throw new Error(
        'Self-activation via Teacher Code is currently paused by School Admin.'
      );
    }
    const code = rawCode.trim().toUpperCase();
    const inviteSnap = await getDoc(doc(db, 'teacherInvites', code));
    if (
      !inviteSnap.exists() ||
      !(inviteSnap.data() as TeacherInvite).active
    ) {
      throw new Error(
        'That Teacher Join Code was not found or is currently disabled. Ask Admin (J. K. Kaushik) for an active code.'
      );
    }

    const reqRef = doc(db, 'teacherRequests', user.uid);
    const existingReq = await getDoc(reqRef);
    const batch = writeBatch(db);
    if (!existingReq.exists()) {
      batch.set(reqRef, {
        uid: user.uid,
        displayName: (
          profile?.displayName ||
          user.displayName ||
          'Teacher'
        ).slice(0, 100),
        subjectSpecialty: subjectSpecialty.slice(0, 100),
        inviteCode: code,
        status: 'approved',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(reqRef, {
        displayName: (
          profile?.displayName ||
          user.displayName ||
          'Teacher'
        ).slice(0, 100),
        subjectSpecialty: subjectSpecialty.slice(0, 100),
        inviteCode: code,
        status: 'approved',
        updatedAt: serverTimestamp(),
      });
    }
    batch.update(doc(db, 'profiles', user.uid), {
      role: 'teacher',
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    setProfile((prev) => (prev ? { ...prev, role: 'teacher' } : prev));
    setMyTeacherRequest({
      uid: user.uid,
      displayName: profile?.displayName || user.displayName || 'Teacher',
      subjectSpecialty,
      inviteCode: code,
      status: 'approved',
    });
    setWorkspaceRole('teacher');
  };

  const handleRequestTeacherAccess = async (subjectSpecialty: string) => {
    if (!user) return;
    const reqRef = doc(db, 'teacherRequests', user.uid);
    const payload = {
      uid: user.uid,
      displayName: (
        profile?.displayName ||
        user.displayName ||
        'Teacher Applicant'
      ).slice(0, 100),
      subjectSpecialty: subjectSpecialty.slice(0, 100),
      inviteCode: '',
      status: 'pending' as const,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(reqRef, payload);
    setMyTeacherRequest({
      uid: user.uid,
      displayName: payload.displayName,
      subjectSpecialty: payload.subjectSpecialty,
      inviteCode: '',
      status: 'pending',
    });
  };

  const handleCreateTeacherInvite = async (code: string, label: string) => {
    if (!user || !isAdmin) return;
    const cleanCode = code.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    await setDoc(doc(db, 'teacherInvites', cleanCode), {
      code: cleanCode,
      label: label.slice(0, 100),
      active: true,
      createdBy: user.uid,
      createdAt: serverTimestamp(),
    });
    setTeacherInvites((prev) => [
      { code: cleanCode, label, active: true, createdBy: user.uid },
      ...prev.filter((i) => i.code !== cleanCode),
    ]);
  };

  const handleToggleTeacherInvite = async (code: string, active: boolean) => {
    if (!isAdmin) return;
    await updateDoc(doc(db, 'teacherInvites', code), { active });
    setTeacherInvites((prev) =>
      prev.map((i) => (i.code === code ? { ...i, active } : i))
    );
  };

  const handleReviewTeacherRequest = async (
    targetUid: string,
    approve: boolean
  ) => {
    if (!isAdmin) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'teacherRequests', targetUid), {
      status: approve ? 'approved' : 'rejected',
      updatedAt: serverTimestamp(),
    });
    if (approve) {
      batch.update(doc(db, 'profiles', targetUid), {
        role: 'teacher',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    setTeacherRequests((prev) =>
      prev.map((r) =>
        r.uid === targetUid
          ? { ...r, status: approve ? 'approved' : 'rejected' }
          : r
      )
    );
    if (approve) {
      setAllProfiles((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, role: 'teacher' } : p))
      );
    }
  };

  const handleSaveProfile = async (
    displayName: string,
    grade: number,
    section: string
  ) => {
    if (!user) return;
    const path = `profiles/${user.uid}`;
    try {
      await updateDoc(doc(db, 'profiles', user.uid), {
        displayName: displayName.slice(0, 100),
        grade,
        section: section.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
      setProfile((prev) =>
        prev ? { ...prev, displayName, grade, section } : prev
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleChangeUserRole = async (targetUid: string, role: UserRole) => {
    if (!isAdmin) return;
    const path = `profiles/${targetUid}`;
    try {
      await updateDoc(doc(db, 'profiles', targetUid), {
        role,
        updatedAt: serverTimestamp(),
      });
      setAllProfiles((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, role } : p))
      );
      if (targetUid === user?.uid) {
        setProfile((prev) => (prev ? { ...prev, role } : prev));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleToggleUserStatus = async (
    targetUid: string,
    status: 'active' | 'suspended'
  ) => {
    if (!isAdmin || targetUid === user?.uid) return;
    const path = `profiles/${targetUid}`;
    try {
      await updateDoc(doc(db, 'profiles', targetUid), {
        status,
        updatedAt: serverTimestamp(),
      });
      setAllProfiles((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, status } : p))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleUpdateUserClass = async (
    targetUid: string,
    grade: number,
    section: string
  ) => {
    if (!isAdmin) return;
    const path = `profiles/${targetUid}`;
    try {
      await updateDoc(doc(db, 'profiles', targetUid), {
        grade,
        section: section.slice(0, 20),
        updatedAt: serverTimestamp(),
      });
      setAllProfiles((prev) =>
        prev.map((p) => (p.uid === targetUid ? { ...p, grade, section } : p))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleSaveAppSettings = async (
    next: Omit<AppSettings, 'updatedBy' | 'updatedAt'>
  ) => {
    if (!isAdmin || !user) return;
    await setDoc(doc(db, 'appSettings', 'main'), {
      ...next,
      id: 'main',
      updatedBy: user.uid,
      updatedAt: serverTimestamp(),
    });
    setAppSettings({
      ...next,
      id: 'main',
      updatedBy: user.uid,
    });
  };

  const handleReplyContactMessage = async (
    msg: ContactMessage,
    status: 'new' | 'read' | 'replied',
    adminReply: string
  ) => {
    if (!isAdmin || !user) return;
    if (msg.source !== 'server') {
      try {
        await updateDoc(doc(db, 'contactMessages', msg.id), {
          status,
          adminReply: adminReply.slice(0, 2000),
          updatedAt: serverTimestamp(),
        });
      } catch {
        // Ignore if server-only entry
      }
    }
    try {
      const token = await user.getIdToken();
      await fetch(`/api/admin/contact-messages/${encodeURIComponent(msg.id)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SwastikSchool',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status, adminReply }),
      });
    } catch {
      // Best-effort sync
    }
    setContactMessages((prev) =>
      prev.map((m) => (m.id === msg.id ? { ...m, status, adminReply } : m))
    );
  };

  const handleDeleteContactMessage = async (msg: ContactMessage) => {
    if (!isAdmin || !user) return;
    if (msg.source !== 'server') {
      try {
        await deleteDoc(doc(db, 'contactMessages', msg.id));
      } catch {
        // Ignore if server-only entry
      }
    }
    try {
      const token = await user.getIdToken();
      await fetch(`/api/admin/contact-messages/${encodeURIComponent(msg.id)}`, {
        method: 'DELETE',
        headers: {
          'X-Requested-With': 'SwastikSchool',
          Authorization: `Bearer ${token}`,
        },
      });
    } catch {
      // Best-effort sync
    }
    setContactMessages((prev) => prev.filter((m) => m.id !== msg.id));
  };

  const handleDeleteContentItem = async (
    kind: 'liveClasses' | 'homeworks' | 'quizzes' | 'doubts',
    id: string
  ) => {
    if (!isAdmin) return;
    await deleteDoc(doc(db, kind, id));
  };

  const handleSeedSchoolCurriculum = async () => {
    if (!user || !isTeacher || seeding) return;
    setSeeding(true);
    try {
      const batch = writeBatch(db);
      const teacherName = (
        profile?.displayName ||
        user.displayName ||
        'Swastik Faculty'
      ).slice(0, 100);

      STARTER_LIVE_CLASSES.slice(0, 2).forEach((cls) => {
        const id = `seed_${cls.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        batch.set(doc(db, 'liveClasses', id), {
          id,
          title: cls.title,
          topic: cls.topic,
          grade: cls.grade,
          teacherId: user.uid,
          teacherName,
          status: cls.status,
          scheduledAt: cls.scheduledAt,
          durationMinutes: cls.durationMinutes,
          whiteboardContent: cls.whiteboardContent,
          whiteboardLanguage: cls.whiteboardLanguage,
          meetNotes: cls.meetNotes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      STARTER_HOMEWORKS.slice(0, 3).forEach((hw) => {
        const id = `seed_${hw.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        batch.set(doc(db, 'homeworks', id), {
          id,
          title: hw.title,
          description: hw.description,
          grade: hw.grade,
          subjectTopic: hw.subjectTopic,
          dueDate: hw.dueDate,
          maxMarks: hw.maxMarks,
          teacherId: user.uid,
          teacherName,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      STARTER_QUIZZES.slice(0, 2).forEach((qz) => {
        const id = `seed_${qz.id}`.replace(/[^a-zA-Z0-9_-]/g, '_');
        batch.set(doc(db, 'quizzes', id), {
          id,
          title: qz.title,
          grade: qz.grade,
          topic: qz.topic,
          durationMinutes: qz.durationMinutes,
          createdBy: user.uid,
          creatorName: teacherName,
          questions: qz.questions,
          status: 'published',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      });

      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'curriculum_seed');
    } finally {
      setSeeding(false);
    }
  };

  const liveClasses =
    dbLiveClasses.length > 0
      ? [...dbLiveClasses, ...STARTER_LIVE_CLASSES]
      : STARTER_LIVE_CLASSES;
  const homeworks =
    dbHomeworks.length > 0
      ? [...dbHomeworks, ...STARTER_HOMEWORKS]
      : STARTER_HOMEWORKS;
  const quizzes =
    dbQuizzes.length > 0 ? [...dbQuizzes, ...STARTER_QUIZZES] : STARTER_QUIZZES;
  const doubts =
    dbDoubts.length > 0 ? [...dbDoubts, ...STARTER_DOUBTS] : STARTER_DOUBTS;

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      {/* Strict Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('curriculum')}
            className="inline-flex items-center gap-2 text-sm sm:text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display"
          >
            <img
              src={SCHOOL_IMAGES.logo}
              alt="Swastik School of Education Logo"
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
            />
            <span>{t.brandName}</span>
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden xl:flex items-center gap-4 text-xs font-medium text-slate-600"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'text-blue-700 border-blue-700 font-semibold'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  activeTab === 'admin'
                    ? 'text-slate-950 border-slate-900 font-bold'
                    : 'border-transparent text-slate-800 hover:text-slate-950'
                }`}
              >
                {t.navAdmin}
              </button>
            )}
          </nav>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.contactUsBtn}</span>
            </button>

            {user ? (
              <>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('admin')}
                    className="xl:hidden px-2.5 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 whitespace-nowrap"
                  >
                    {t.adminModeLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(true)}
                  className={`px-3 py-1.5 text-xs font-semibold text-white rounded-lg transition-colors whitespace-nowrap shrink-0 max-w-[200px] truncate ${
                    isAdmin
                      ? 'bg-slate-900 hover:bg-slate-800'
                      : isTeacher
                      ? 'bg-emerald-700 hover:bg-emerald-800'
                      : 'bg-blue-700 hover:bg-blue-800'
                  }`}
                >
                  {profile
                    ? `${
                        isAdmin
                          ? t.adminModeLabel
                          : isTeacher
                          ? t.teacherModeLabel
                          : t.studentModeLabel
                      } · ${profile.displayName.split(' ')[0]}${
                        !isTeacher && !isAdmin
                          ? ` · ${t.classWord} ${profile.grade}`
                          : ''
                      }`
                    : t.myProfile}
                </button>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => openLoginModal('student')}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.studentLogin}
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('teacher')}
                  className="hidden sm:inline-flex px-2.5 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.teacherLogin}
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('admin')}
                  className="hidden md:inline-flex px-2.5 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
                >
                  {t.adminLogin}
                </button>
              </div>
            )}

            <button
              type="button"
              aria-label="Toggle menu"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="xl:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <div className="xl:hidden border-t border-slate-200 bg-white px-4 py-3 flex flex-wrap gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  activeTab === item.id
                    ? 'bg-blue-700 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {item.label}
              </button>
            ))}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setActiveTab('admin');
                  setMobileMenuOpen(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-200 text-slate-900'
                }`}
              >
                {t.navAdmin}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setContactModalOpen(true);
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap bg-blue-50 text-blue-800 border border-blue-200"
            >
              {t.contactUsBtn}
            </button>
            {!user && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginModal('teacher');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap bg-emerald-700 text-white"
                >
                  {t.teacherLogin}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLoginModal('admin');
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap bg-slate-900 text-white"
                >
                  {t.adminLogin}
                </button>
              </>
            )}
          </div>
        )}
      </header>

      {/* Workspace Grade, Subject & Language Toolbar */}
      <GradeFilterBar
        selectedBand={selectedBand}
        selectedGrade={selectedGrade}
        selectedSubject={selectedSubject}
        onSelectBand={setSelectedBand}
        onSelectGrade={setSelectedGrade}
        onSelectSubject={setSelectedSubject}
        language={language}
        onSelectLanguage={handleSelectLanguage}
        t={t}
      />

      {appSettings.bannerEnabled && appSettings.schoolBanner && (
        <div className="bg-blue-900 text-white text-xs px-4 py-2.5">
          <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 text-center font-medium">
            <Bell className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>{appSettings.schoolBanner}</span>
          </div>
        </div>
      )}

      {authBanner && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between gap-3">
            <span>{authBanner}</span>
            <button
              type="button"
              onClick={() => setAuthBanner(null)}
              className="font-semibold underline"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {isTeacher && !isAdmin && dbHomeworks.length === 0 && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 w-full">
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-700">
              Faculty Desk ready: publish starter live classes, homework, and
              quizzes into your school database so students can upload homework
              and submit work immediately.
            </p>
            <button
              type="button"
              disabled={seeding}
              onClick={() => void handleSeedSchoolCurriculum()}
              className="px-3.5 py-1.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
            >
              {seeding ? 'Publishing...' : 'Publish Starter Curriculum'}
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {isSuspended ? (
          <div className="max-w-xl mx-auto px-4 py-16">
            <div className="bg-white border border-red-200 rounded-2xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-red-100 text-red-700 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                Account Paused by School Admin
              </h2>
              <p className="text-sm text-slate-600">
                Your Swastik School of Education account is currently paused by
                the administrator. Please contact J. K. Kaushik to restore
                access.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
                >
                  {t.contactUsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => void signOutUser()}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-700 rounded-lg hover:bg-slate-200"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        ) : appSettings.maintenanceMode && !isAdmin ? (
          <div className="max-w-xl mx-auto px-4 py-16">
            <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center space-y-4">
              <div className="w-12 h-12 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 className="text-xl font-bold text-slate-900">
                School Portal Temporarily Paused
              </h2>
              <p className="text-sm text-slate-600">
                Swastik School of Education is undergoing scheduled maintenance
                by the Admin. Contact us or sign in as Admin to continue.
              </p>
              <div className="flex flex-wrap justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setContactModalOpen(true)}
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
                >
                  {t.contactUsBtn}
                </button>
                <button
                  type="button"
                  onClick={() => openLoginModal('admin')}
                  className="px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                >
                  {t.adminLogin}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'admin' && isAdmin && user && (
              <AdminDashboardView
                user={user}
                appSettings={appSettings}
                allProfiles={allProfiles}
                teacherInvites={teacherInvites}
                teacherRequests={teacherRequests}
                contactMessages={contactMessages}
                liveClasses={liveClasses}
                homeworks={homeworks}
                quizzes={quizzes}
                doubts={doubts}
                seeding={seeding}
                onRefreshAdminData={loadAdminWorkspaceData}
                onSaveAppSettings={handleSaveAppSettings}
                onChangeUserRole={handleChangeUserRole}
                onToggleUserStatus={handleToggleUserStatus}
                onUpdateUserClass={handleUpdateUserClass}
                onCreateTeacherInvite={handleCreateTeacherInvite}
                onToggleTeacherInvite={handleToggleTeacherInvite}
                onReviewTeacherRequest={handleReviewTeacherRequest}
                onReplyContactMessage={handleReplyContactMessage}
                onDeleteContactMessage={handleDeleteContactMessage}
                onDeleteContentItem={handleDeleteContentItem}
                onSeedCurriculum={handleSeedSchoolCurriculum}
                t={t}
              />
            )}

            {activeTab === 'curriculum' && (
              <CurriculumView
                selectedBand={selectedBand}
                selectedGrade={selectedGrade}
                selectedSubject={selectedSubject}
                onNavigate={setActiveTab}
                onSelectBand={setSelectedBand}
                onSelectGrade={setSelectedGrade}
                onSelectSubject={setSelectedSubject}
                liveCount={liveClasses.length}
                homeworkCount={homeworks.length}
                quizCount={quizzes.length}
                doubtCount={doubts.length}
                t={t}
              />
            )}

            {activeTab === 'books' && (
              <BooksSolutionsView
                selectedGrade={selectedGrade}
                selectedSubject={selectedSubject}
                onSelectGrade={setSelectedGrade}
                onSelectSubject={setSelectedSubject}
                language={language}
                onSelectLanguage={handleSelectLanguage}
                onOpenLiveClass={() => setActiveTab('live')}
                allowAiTutor={isAdmin || (appSettings.allowAiTutor ?? true)}
                t={t}
              />
            )}

            {activeTab === 'live' &&
              (!appSettings.allowLiveClasses && !isAdmin ? (
                <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900">
                    Live Classes Module Paused by Admin
                  </p>
                  <p className="text-xs text-slate-600">
                    Contact School Admin (J. K. Kaushik ·{' '}
                    {appSettings.contactPhone || '8818002211'}) for schedule
                    updates.
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg"
                  >
                    {t.contactUsBtn}
                  </button>
                </div>
              ) : (
                <LiveClassesView
                  user={user}
                  profile={profile}
                  isTeacher={isTeacher}
                  canTeach={canTeach}
                  selectedBand={selectedBand}
                  selectedGrade={selectedGrade}
                  selectedSubject={selectedSubject}
                  liveClasses={liveClasses}
                  language={language}
                  onOpenLoginModal={openLoginModal}
                  onSelectWorkspaceRole={setWorkspaceRole}
                  t={t}
                />
              ))}

            {activeTab === 'homework' &&
              (!appSettings.allowHomeworkUploads && !isAdmin ? (
                <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900">
                    Homework &amp; Doubt Hub Paused by Admin
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg"
                  >
                    {t.contactUsBtn}
                  </button>
                </div>
              ) : (
                <HomeworkDoubtHub
                  user={user}
                  profile={profile}
                  isTeacher={isTeacher}
                  selectedBand={selectedBand}
                  selectedGrade={selectedGrade}
                  selectedSubject={selectedSubject}
                  homeworks={homeworks}
                  submissions={dbSubmissions}
                  doubts={doubts}
                  onRequireAuth={() => openLoginModal('student')}
                  t={t}
                />
              ))}

            {activeTab === 'quizzes' &&
              (!appSettings.allowQuizzes && !isAdmin ? (
                <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900">
                    Quizzes Paused by Admin
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg"
                  >
                    {t.contactUsBtn}
                  </button>
                </div>
              ) : (
                <QuizzesView
                  user={user}
                  profile={profile}
                  isTeacher={isTeacher}
                  selectedBand={selectedBand}
                  selectedGrade={selectedGrade}
                  selectedSubject={selectedSubject}
                  quizzes={quizzes}
                  attempts={dbAttempts}
                  onRequireAuth={() => openLoginModal('student')}
                  t={t}
                />
              ))}

            {activeTab === 'questions' &&
              (!appSettings.allowStudentDoubts && !isAdmin ? (
                <div className="max-w-xl mx-auto px-4 py-14 text-center space-y-3">
                  <p className="text-base font-bold text-slate-900">
                    AI Help &amp; Question Lab Paused by Admin
                  </p>
                  <button
                    type="button"
                    onClick={() => setContactModalOpen(true)}
                    className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg"
                  >
                    {t.contactUsBtn}
                  </button>
                </div>
              ) : (
                <QuestionLabView
                  user={user}
                  profile={profile}
                  isTeacher={isTeacher}
                  selectedBand={selectedBand}
                  selectedGrade={selectedGrade}
                  selectedSubject={selectedSubject}
                  doubts={doubts}
                  onRequireAuth={() => openLoginModal('student')}
                  language={language}
                  onSelectLanguage={handleSelectLanguage}
                  allowAiTutor={isAdmin || (appSettings.allowAiTutor ?? true)}
                  t={t}
                />
              ))}
          </>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-4 text-xs text-slate-500">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src={SCHOOL_IMAGES.logo}
                alt="Swastik School of Education Logo"
                referrerPolicy="no-referrer"
                className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-white shrink-0"
              />
              <p>{t.footerTagline}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="hover:text-slate-900 transition-colors"
                >
                  {item.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setContactModalOpen(true)}
                className="font-semibold text-blue-700 hover:text-blue-900 transition-colors"
              >
                {t.contactUsBtn}
              </button>
              <button
                type="button"
                onClick={() =>
                  isAdmin ? setActiveTab('admin') : openLoginModal('admin')
                }
                className="font-semibold text-slate-800 hover:text-slate-950 transition-colors"
              >
                {t.adminLogin}
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-slate-600">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="font-semibold text-slate-800">
                Developer Contact:
              </span>
              <span>J. K. Kaushik</span>
              <span aria-hidden="true">·</span>
              <a
                href={`tel:${appSettings.contactPhone || '8818002211'}`}
                className="hover:text-blue-700 transition-colors tabular-nums"
              >
                Mobile: {appSettings.contactPhone || '8818002211'}
              </a>
              <span aria-hidden="true">·</span>
              <a
                href={`mailto:${
                  appSettings.contactEmail || 'jkkaushik86@gmail.com'
                }`}
                className="hover:text-blue-700 transition-colors"
              >
                Email: {appSettings.contactEmail || 'jkkaushik86@gmail.com'}
              </a>
            </div>
            <button
              type="button"
              onClick={() => setContactModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 rounded-lg hover:bg-blue-100"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>{t.contactUsBtn}</span>
            </button>
          </div>
        </div>
      </footer>

      <LoginRoleModal
        open={loginModalOpen}
        initialIntent={loginIntent}
        user={user}
        profile={profile}
        isAdmin={isAdmin}
        canTeach={canTeach}
        teacherRequest={myTeacherRequest}
        onClose={() => setLoginModalOpen(false)}
        onGoogleSignIn={handleSignIn}
        onRedeemTeacherCode={handleRedeemTeacherCode}
        onRequestTeacherAccess={handleRequestTeacherAccess}
        onSelectWorkspaceView={setWorkspaceRole}
        onEnterAdminControl={() => setActiveTab('admin')}
      />

      <ContactUsModal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        user={user}
        profile={profile}
        adminEmail={appSettings.contactEmail || 'jkkaushik86@gmail.com'}
        adminMobile={appSettings.contactPhone || '8818002211'}
        t={t}
      />

      {user && (
        <ProfileModal
          open={profileModalOpen}
          onClose={() => setProfileModalOpen(false)}
          user={user}
          profile={profile}
          allProfiles={allProfiles}
          isAdmin={isAdmin}
          canTeach={canTeach}
          workspaceRole={workspaceRole}
          onSelectWorkspaceRole={setWorkspaceRole}
          onOpenTeacherVerification={() => openLoginModal('teacher')}
          onOpenAdminControl={() => setActiveTab('admin')}
          teacherInvites={teacherInvites}
          teacherRequests={teacherRequests}
          onCreateTeacherInvite={handleCreateTeacherInvite}
          onToggleTeacherInvite={handleToggleTeacherInvite}
          onReviewTeacherRequest={handleReviewTeacherRequest}
          onSaveProfile={handleSaveProfile}
          onChangeUserRole={handleChangeUserRole}
          onSignOut={signOutUser}
        />
      )}
    </div>
  );
}
