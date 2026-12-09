export type UserRole = 'student' | 'teacher' | 'admin';

export type NavTab =
  | 'curriculum'
  | 'books'
  | 'live'
  | 'homework'
  | 'quizzes'
  | 'questions'
  | 'admin';

export type GradeBand = 'all' | 'primary' | 'middle' | 'senior';

export type SubjectName =
  | 'Mathematics'
  | 'Science'
  | 'Physics'
  | 'Chemistry'
  | 'Biology'
  | 'English'
  | 'Hindi'
  | 'Social Science'
  | 'Computer Science'
  | 'Commerce & Economics';

export type SubjectFilter = 'all' | SubjectName;

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  grade: number;
  section: string;
  status?: 'active' | 'suspended';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppSettings {
  id: string;
  schoolBanner: string;
  bannerEnabled: boolean;
  allowLiveClasses: boolean;
  allowHomeworkUploads: boolean;
  allowQuizzes: boolean;
  allowStudentDoubts: boolean;
  allowTeacherSelfSignup: boolean;
  allowAiTutor?: boolean;
  maintenanceMode?: boolean;
  contactPhone?: string;
  contactEmail?: string;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface ContactMessage {
  id: string;
  senderUid: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  senderRole: 'student' | 'teacher' | 'parent' | 'visitor';
  grade: number;
  subject: string;
  message: string;
  status: 'new' | 'read' | 'replied';
  adminReply: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  source?: 'firestore' | 'server';
}

export interface LiveClassSession {
  id: string;
  title: string;
  topic: string;
  subject?: SubjectName;
  activeChapterNumber?: number;
  grade: number;
  teacherId: string;
  teacherName: string;
  status: 'scheduled' | 'live' | 'ended';
  scheduledAt: string;
  durationMinutes: number;
  whiteboardContent: string;
  whiteboardLanguage: string;
  meetNotes: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherInvite {
  code: string;
  label: string;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
}

export interface TeacherRequest {
  uid: string;
  displayName: string;
  subjectSpecialty: string;
  inviteCode: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LiveClassMessage {
  id: string;
  classId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  type: 'chat' | 'hand_raise' | 'announcement';
  text: string;
  resolved: boolean;
  createdAt?: unknown;
}

export interface HomeworkItem {
  id: string;
  title: string;
  description: string;
  grade: number;
  subjectTopic: string;
  subject?: SubjectName;
  dueDate: string;
  maxMarks: number;
  teacherId: string;
  teacherName: string;
  status: 'active' | 'archived';
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HomeworkSubmission {
  id: string;
  homeworkId: string;
  homeworkTitle: string;
  grade: number;
  studentId: string;
  studentName: string;
  answerText: string;
  codeSnippet: string;
  attachmentLink: string;
  status: 'submitted' | 'graded';
  marks: number;
  teacherFeedback: string;
  submittedAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface QuizDefinition {
  id: string;
  title: string;
  grade: number;
  topic: string;
  subject?: SubjectName;
  durationMinutes: number;
  createdBy: string;
  creatorName: string;
  questions: QuizQuestion[];
  status: 'published' | 'archived';
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface QuizAttempt {
  id: string;
  quizId: string;
  quizTitle: string;
  grade: number;
  studentId: string;
  studentName: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  answersSummary: string;
  completedAt?: unknown;
}

export interface DoubtQuestion {
  id: string;
  title: string;
  questionText: string;
  codeSnippet: string;
  grade: number;
  topic: string;
  subject?: SubjectName;
  authorId: string;
  authorName: string;
  status: 'open' | 'solved';
  solutionsCount: number;
  acceptedSolutionId: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface DoubtSolution {
  id: string;
  doubtId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  explanation: string;
  codeExample: string;
  isVerified: boolean;
  createdAt?: unknown;
}

export interface SubjectUnitPlan {
  subject: SubjectName;
  chapters: string[];
}

export interface GradeSyllabus {
  grade: number;
  band: Exclude<GradeBand, 'all'>;
  levelTitle: string;
  focusSummary: string;
  subjects: SubjectName[];
  subjectUnits: SubjectUnitPlan[];
}

export interface PracticeProblem {
  id: string;
  grade: number;
  band: Exclude<GradeBand, 'all'>;
  subject: SubjectName;
  topic: string;
  title: string;
  question: string;
  codeBlock?: string;
  hints: string[];
  expectedAnswer: string;
  acceptedVariants?: string[];
  stepByStepSolution: string[];
}

export interface BookExerciseQA {
  id: string;
  questionNumber: string;
  question: string;
  hint: string;
  stepByStepAnswer: string[];
  finalAnswer: string;
}

export interface BookChapter {
  id: string;
  chapterNumber: number;
  title: string;
  summary: string;
  keyConcepts: string[];
  formulasOrRules: string[];
  exercises: BookExerciseQA[];
}

export type IndianBoardId = 'ncert_cbse' | 'state_scert' | 'icse_isc' | 'nios';

export interface SubjectBook {
  id: string;
  grade: number;
  subject: SubjectName;
  bookTitle: string;
  subtitle: string;
  nationalBookSeries?: string;
  boardsAligned?: string;
  chapters: BookChapter[];
}

export type AiHelpMode = 'explain' | 'solve' | 'practice' | 'summarize';

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  languageLabel?: string;
}

