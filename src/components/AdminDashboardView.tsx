import { useEffect, useState } from 'react';
import {
  Ban,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardList,
  Copy,
  KeyRound,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  Users,
  Video,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  AppSettings,
  ContactMessage,
  DoubtQuestion,
  HomeworkItem,
  LiveClassSession,
  QuizDefinition,
  TeacherInvite,
  TeacherRequest,
  UserProfile,
  UserRole,
} from '../types/school';
import type { TranslationBundle } from '../i18n/translations';

interface AdminDashboardViewProps {
  user: User;
  appSettings: AppSettings;
  allProfiles: UserProfile[];
  teacherInvites: TeacherInvite[];
  teacherRequests: TeacherRequest[];
  contactMessages: ContactMessage[];
  liveClasses: LiveClassSession[];
  homeworks: HomeworkItem[];
  quizzes: QuizDefinition[];
  doubts: DoubtQuestion[];
  seeding: boolean;
  onRefreshAdminData: () => Promise<void>;
  onSaveAppSettings: (next: Omit<AppSettings, 'updatedBy' | 'updatedAt'>) => Promise<void>;
  onChangeUserRole: (uid: string, role: UserRole) => Promise<void>;
  onToggleUserStatus: (uid: string, status: 'active' | 'suspended') => Promise<void>;
  onUpdateUserClass: (uid: string, grade: number, section: string) => Promise<void>;
  onCreateTeacherInvite: (code: string, label: string) => Promise<void>;
  onToggleTeacherInvite: (code: string, active: boolean) => Promise<void>;
  onReviewTeacherRequest: (uid: string, approve: boolean) => Promise<void>;
  onReplyContactMessage: (
    msg: ContactMessage,
    status: 'new' | 'read' | 'replied',
    adminReply: string
  ) => Promise<void>;
  onDeleteContactMessage: (msg: ContactMessage) => Promise<void>;
  onDeleteContentItem: (
    kind: 'liveClasses' | 'homeworks' | 'quizzes' | 'doubts',
    id: string
  ) => Promise<void>;
  onSeedCurriculum: () => Promise<void>;
  t: TranslationBundle;
}

type AdminSubTab = 'app' | 'users' | 'inbox' | 'content';

export function AdminDashboardView({
  user,
  appSettings,
  allProfiles,
  teacherInvites,
  teacherRequests,
  contactMessages,
  liveClasses,
  homeworks,
  quizzes,
  doubts,
  seeding,
  onRefreshAdminData,
  onSaveAppSettings,
  onChangeUserRole,
  onToggleUserStatus,
  onUpdateUserClass,
  onCreateTeacherInvite,
  onToggleTeacherInvite,
  onReviewTeacherRequest,
  onReplyContactMessage,
  onDeleteContactMessage,
  onDeleteContentItem,
  onSeedCurriculum,
  t,
}: AdminDashboardViewProps) {
  const [subTab, setSubTab] = useState<AdminSubTab>('users');

  // App Settings Form State
  const [schoolBanner, setSchoolBanner] = useState(appSettings.schoolBanner);
  const [bannerEnabled, setBannerEnabled] = useState(appSettings.bannerEnabled);
  const [allowLiveClasses, setAllowLiveClasses] = useState(appSettings.allowLiveClasses);
  const [allowHomeworkUploads, setAllowHomeworkUploads] = useState(
    appSettings.allowHomeworkUploads
  );
  const [allowQuizzes, setAllowQuizzes] = useState(appSettings.allowQuizzes);
  const [allowStudentDoubts, setAllowStudentDoubts] = useState(
    appSettings.allowStudentDoubts
  );
  const [allowAiTutor, setAllowAiTutor] = useState(
    appSettings.allowAiTutor ?? true
  );
  const [allowTeacherSelfSignup, setAllowTeacherSelfSignup] = useState(
    appSettings.allowTeacherSelfSignup
  );
  const [maintenanceMode, setMaintenanceMode] = useState(
    appSettings.maintenanceMode ?? false
  );
  const [contactPhone, setContactPhone] = useState(
    appSettings.contactPhone || '8818002211'
  );
  const [contactEmail, setContactEmail] = useState(
    appSettings.contactEmail || 'jkkaushik86@gmail.com'
  );
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSavedMsg, setSettingsSavedMsg] = useState<string | null>(null);

  // User Controls State
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [newInviteCode, setNewInviteCode] = useState('SWASTIK-TEACH');
  const [newInviteLabel, setNewInviteLabel] = useState('Faculty Verification Code');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Contact Inbox Reply Drafts
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setSchoolBanner(appSettings.schoolBanner);
    setBannerEnabled(appSettings.bannerEnabled);
    setAllowLiveClasses(appSettings.allowLiveClasses);
    setAllowHomeworkUploads(appSettings.allowHomeworkUploads);
    setAllowQuizzes(appSettings.allowQuizzes);
    setAllowStudentDoubts(appSettings.allowStudentDoubts);
    setAllowAiTutor(appSettings.allowAiTutor ?? true);
    setAllowTeacherSelfSignup(appSettings.allowTeacherSelfSignup);
    setMaintenanceMode(appSettings.maintenanceMode ?? false);
    setContactPhone(appSettings.contactPhone || '8818002211');
    setContactEmail(appSettings.contactEmail || 'jkkaushik86@gmail.com');
  }, [appSettings]);

  const handleSaveSettingsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsSavedMsg(null);
    try {
      await onSaveAppSettings({
        id: 'main',
        schoolBanner: schoolBanner.trim().slice(0, 500),
        bannerEnabled,
        allowLiveClasses,
        allowHomeworkUploads,
        allowQuizzes,
        allowStudentDoubts,
        allowTeacherSelfSignup,
        allowAiTutor,
        maintenanceMode,
        contactPhone: contactPhone.trim().slice(0, 30) || '8818002211',
        contactEmail: contactEmail.trim().slice(0, 200) || 'jkkaushik86@gmail.com',
      });
      setSettingsSavedMsg('Global school controls saved across the entire app.');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAddInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newInviteCode
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, '');
    if (cleaned.length < 4) return;
    setCreatingInvite(true);
    try {
      await onCreateTeacherInvite(
        cleaned,
        newInviteLabel.trim() || 'Faculty Code'
      );
      setNewInviteCode('');
    } finally {
      setCreatingInvite(false);
    }
  };

  const pendingRequests = teacherRequests.filter((r) => r.status === 'pending');
  const unreadMessages = contactMessages.filter((m) => m.status === 'new');
  const studentCount = allProfiles.filter((p) => p.role === 'student').length;
  const teacherCount = allProfiles.filter((p) => p.role === 'teacher').length;
  const suspendedCount = allProfiles.filter(
    (p) => p.status === 'suspended'
  ).length;

  const filteredProfiles = allProfiles.filter((p) => {
    if (roleFilter !== 'all' && p.role !== roleFilter) return false;
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.displayName.toLowerCase().includes(q) ||
      p.uid.toLowerCase().includes(q) ||
      `class ${p.grade}`.includes(q)
    );
  });

  const dbLive = liveClasses.filter((c) => !c.isDemo);
  const dbHw = homeworks.filter((h) => !h.isDemo);
  const dbQz = quizzes.filter((q) => !q.isDemo);
  const dbDoubts = doubts.filter((d) => !d.isDemo);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <ShieldCheck className="w-4 h-4" />
            <span>Master Admin Control Center · {user.email}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
            {t.adminHeading}
          </h1>
          <p className="text-sm text-slate-300 max-w-2xl">{t.adminSubheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={refreshing}
            onClick={() => {
              setRefreshing(true);
              void onRefreshAdminData().finally(() => setRefreshing(false));
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold bg-white/10 hover:bg-white/20 text-white rounded-lg border border-white/20 transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Syncing...' : 'Refresh All Data'}</span>
          </button>
          <button
            type="button"
            disabled={seeding}
            onClick={() => void onSeedCurriculum()}
            className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-60"
          >
            {seeding ? 'Publishing...' : 'Publish Starter Curriculum'}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Total Accounts</p>
          <p className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {allProfiles.length}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Students</p>
          <p className="text-2xl font-bold text-blue-700 tabular-nums mt-1">
            {studentCount}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Teachers</p>
          <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {teacherCount}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200">
          <p className="text-xs text-slate-500">Suspended</p>
          <p className="text-2xl font-bold text-red-700 tabular-nums mt-1">
            {suspendedCount}
          </p>
        </div>
        <div className="p-4 rounded-xl bg-white border border-slate-200 col-span-2 sm:col-span-1">
          <p className="text-xs text-slate-500">Contact Messages</p>
          <p className="text-2xl font-bold text-amber-700 tabular-nums mt-1">
            {contactMessages.length}{' '}
            {unreadMessages.length > 0 && (
              <span className="text-xs font-semibold text-amber-600">
                ({unreadMessages.length} new)
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setSubTab('users')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'users'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>
            Students &amp; Teachers ({allProfiles.length})
            {pendingRequests.length > 0 ? ` · ${pendingRequests.length} pending` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('app')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'app'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Settings className="w-4 h-4" />
          <span>Full App Controls &amp; Notice</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('inbox')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'inbox'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>
            Contact Us Inbox ({contactMessages.length})
            {unreadMessages.length > 0 ? ` · ${unreadMessages.length} new` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('content')}
          className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
            subTab === 'content'
              ? 'bg-slate-900 text-white'
              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>
            Live, Homework, Quiz &amp; Doubt Control
          </span>
        </button>
      </div>

      {/* SUB-TAB 1: STUDENTS & TEACHERS CONTROL */}
      {subTab === 'users' && (
        <div className="space-y-6">
          {/* Pending Teacher Verification Requests */}
          {pendingRequests.length > 0 && (
            <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <h2 className="text-sm font-bold text-amber-950">
                Pending Teacher Login Requests ({pendingRequests.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {pendingRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="p-3.5 rounded-lg bg-white border border-amber-200 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {req.displayName}
                      </p>
                      <p className="text-xs text-slate-600">
                        Subjects: {req.subjectSpecialty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => void onReviewTeacherRequest(req.uid, true)}
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        onClick={() => void onReviewTeacherRequest(req.uid, false)}
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Teacher Invite Codes */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-4">
            <div className="flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-blue-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Teacher Join Codes
              </h2>
            </div>

            <form
              onSubmit={handleAddInvite}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                required
                minLength={4}
                maxLength={40}
                value={newInviteCode}
                onChange={(e) => setNewInviteCode(e.target.value)}
                placeholder="Code (e.g., SWASTIK2026)"
                className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg sm:w-48"
              />
              <input
                type="text"
                maxLength={100}
                value={newInviteLabel}
                onChange={(e) => setNewInviteLabel(e.target.value)}
                placeholder="Department / Label"
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={creatingInvite}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Create Teacher Code</span>
              </button>
            </form>

            {teacherInvites.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {teacherInvites.map((inv) => (
                  <div
                    key={inv.code}
                    className="flex items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200"
                  >
                    <div>
                      <p className="text-xs font-mono font-bold text-slate-900">
                        {inv.code}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {inv.label} · {inv.active ? 'Active' : 'Disabled'}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(inv.code);
                          setCopiedCode(inv.code);
                          setTimeout(() => setCopiedCode(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs bg-white border border-slate-300 rounded-md hover:bg-slate-100"
                      >
                        {copiedCode === inv.code ? (
                          <Check className="w-3 h-3 text-emerald-700" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedCode === inv.code ? 'Copied' : 'Copy'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onToggleTeacherInvite(inv.code, !inv.active)
                        }
                        className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                          inv.active
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-emerald-100 text-emerald-900'
                        }`}
                      >
                        {inv.active ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* All Students & Teachers Directory & Controls */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  All Students &amp; Teachers Control
                </h2>
                <p className="text-xs text-slate-600">
                  Promote or demote roles, adjust class/section, or suspend
                  accounts immediately.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search name or class..."
                    className="pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg w-48"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) =>
                    setRoleFilter(e.target.value as 'all' | UserRole)
                  }
                  className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="all">All Roles</option>
                  <option value="student">Students</option>
                  <option value="teacher">Teachers</option>
                  <option value="admin">Admins</option>
                </select>
              </div>
            </div>

            {filteredProfiles.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">
                No matching user accounts found.
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredProfiles.map((p) => {
                  const isSuspended = p.status === 'suspended';
                  const isSelf = p.uid === user.uid;
                  return (
                    <div
                      key={p.uid}
                      className={`p-3.5 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                        isSuspended
                          ? 'bg-red-50/50 border-red-200'
                          : 'bg-slate-50 border-slate-200'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-slate-900">
                            {p.displayName}
                          </p>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              p.role === 'admin'
                                ? 'bg-slate-900 text-white'
                                : p.role === 'teacher'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-blue-100 text-blue-800'
                            }`}
                          >
                            {p.role.toUpperCase()}
                          </span>
                          {isSuspended && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-red-100 text-red-800">
                              SUSPENDED
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-[11px] text-slate-500">
                              (You)
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          Class {p.grade}-{p.section} · ID: {p.uid.slice(0, 12)}...
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Class Selector */}
                        <select
                          aria-label={`Class for ${p.displayName}`}
                          value={p.grade}
                          onChange={(e) =>
                            void onUpdateUserClass(
                              p.uid,
                              Number(e.target.value),
                              p.section
                            )
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums"
                        >
                          {Array.from({ length: 12 }, (_, idx) => idx + 1).map(
                            (g) => (
                              <option key={g} value={g}>
                                Class {g}
                              </option>
                            )
                          )}
                        </select>

                        {/* Section Selector */}
                        <select
                          aria-label={`Section for ${p.displayName}`}
                          value={p.section}
                          onChange={(e) =>
                            void onUpdateUserClass(
                              p.uid,
                              p.grade,
                              e.target.value
                            )
                          }
                          className="px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
                        >
                          {['A', 'B', 'C', 'D'].map((sec) => (
                            <option key={sec} value={sec}>
                              Sec {sec}
                            </option>
                          ))}
                        </select>

                        {/* Role Selector */}
                        <select
                          aria-label={`Role for ${p.displayName}`}
                          value={p.role}
                          disabled={isSelf}
                          onChange={(e) =>
                            void onChangeUserRole(
                              p.uid,
                              e.target.value as UserRole
                            )
                          }
                          className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg disabled:opacity-60"
                        >
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                          <option value="admin">Admin</option>
                        </select>

                        {/* Suspend / Activate Toggle */}
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() =>
                              void onToggleUserStatus(
                                p.uid,
                                isSuspended ? 'active' : 'suspended'
                              )
                            }
                            className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                              isSuspended
                                ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                                : 'bg-red-100 text-red-800 hover:bg-red-200'
                            }`}
                          >
                            {isSuspended ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Activate</span>
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                <span>Suspend</span>
                              </>
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: FULL APP CONTROLS & NOTICE */}
      {subTab === 'app' && (
        <form
          onSubmit={handleSaveSettingsSubmit}
          className="p-6 rounded-xl bg-white border border-slate-200 space-y-6"
        >
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Full School App Controls
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Turn any module on or off across the entire app, broadcast a school
              announcement banner, or switch on maintenance lock anytime.
            </p>
          </div>

          {/* Announcement Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  School Announcement Notice Banner
                </p>
                <p className="text-[11px] text-slate-500">
                  Displayed at the top of every page for all students and teachers.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={bannerEnabled}
                  onChange={(e) => setBannerEnabled(e.target.checked)}
                  className="w-4 h-4 accent-blue-700"
                />
                <span>Show Banner</span>
              </label>
            </div>
            <input
              type="text"
              maxLength={500}
              value={schoolBanner}
              onChange={(e) => setSchoolBanner(e.target.value)}
              placeholder="e.g., Half-Yearly Exams start Monday. Join Live Revision Classes at 10 AM."
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>

          {/* Feature Module Switches */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              {
                label: 'Live Classes (Video & Whiteboard)',
                desc: 'Allow teachers to host and students to join live classes.',
                checked: allowLiveClasses,
                setChecked: setAllowLiveClasses,
              },
              {
                label: 'Homework & File Uploads',
                desc: 'Allow homework creation and student file submissions.',
                checked: allowHomeworkUploads,
                setChecked: setAllowHomeworkUploads,
              },
              {
                label: 'School Quizzes',
                desc: 'Allow students to attempt timed subject quizzes.',
                checked: allowQuizzes,
                setChecked: setAllowQuizzes,
              },
              {
                label: 'Doubt Clearing & Question Lab',
                desc: 'Allow posting questions and verified peer/teacher solutions.',
                checked: allowStudentDoubts,
                setChecked: setAllowStudentDoubts,
              },
              {
                label: 'AI Study Help (All 10 Languages)',
                desc: 'Enable multilingual AI tutor widget across books and lab.',
                checked: allowAiTutor,
                setChecked: setAllowAiTutor,
              },
              {
                label: 'Teacher Join Code Self-Activation',
                desc: 'Let verified Google users redeem Admin invite codes.',
                checked: allowTeacherSelfSignup,
                setChecked: setAllowTeacherSelfSignup,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex items-start justify-between gap-3 cursor-pointer hover:border-blue-400"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    {item.label}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {item.desc}
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.setChecked(e.target.checked)}
                  className="w-4 h-4 accent-blue-700 mt-0.5 shrink-0"
                />
              </label>
            ))}
          </div>

          {/* Maintenance Mode */}
          <label className="p-4 rounded-xl border border-amber-300 bg-amber-50 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-xs font-bold text-amber-950">
                School Maintenance Lock
              </p>
              <p className="text-[11px] text-amber-900">
                When enabled, non-admin users see a maintenance pause screen while
                Admin retains full access.
              </p>
            </div>
            <input
              type="checkbox"
              checked={maintenanceMode}
              onChange={(e) => setMaintenanceMode(e.target.checked)}
              className="w-4 h-4 accent-amber-700 shrink-0"
            />
          </label>

          {/* School Contact Settings */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Admin Contact Mobile No.
              </label>
              <input
                type="text"
                maxLength={30}
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Admin Contact Email
              </label>
              <input
                type="email"
                maxLength={200}
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {settingsSavedMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900">
              {settingsSavedMsg}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingSettings}
              className="px-5 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
            >
              {savingSettings ? 'Saving Controls...' : 'Save Full App Controls'}
            </button>
          </div>
        </form>
      )}

      {/* SUB-TAB 3: CONTACT US INBOX */}
      {subTab === 'inbox' && (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-blue-50 border border-blue-200 flex flex-wrap items-center justify-between gap-3 text-xs text-blue-950">
            <div>
              <p className="font-bold">
                All Contact Us Messages for {contactEmail} · Mobile {contactPhone}
              </p>
              <p className="text-blue-800 mt-0.5">
                Every student, teacher, parent, or visitor inquiry appears here
                and can be replied to via WhatsApp, Email, or saved directly.
              </p>
            </div>
          </div>

          {contactMessages.length === 0 ? (
            <div className="p-8 rounded-xl bg-white border border-slate-200 text-center text-xs text-slate-500">
              No Contact Us messages received yet.
            </div>
          ) : (
            <div className="space-y-3">
              {contactMessages.map((msg) => {
                const draft = replyDrafts[msg.id] ?? msg.adminReply ?? '';
                const cleanDigits = msg.senderPhone.replace(/\D/g, '');
                const waNumber =
                  cleanDigits.length === 10 ? `91${cleanDigits}` : cleanDigits;
                return (
                  <div
                    key={msg.id}
                    className={`p-5 rounded-xl bg-white border space-y-3 ${
                      msg.status === 'new'
                        ? 'border-blue-400 ring-1 ring-blue-100'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {msg.subject}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              msg.status === 'new'
                                ? 'bg-blue-100 text-blue-800'
                                : msg.status === 'replied'
                                ? 'bg-emerald-100 text-emerald-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {msg.status.toUpperCase()}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {msg.senderRole}
                            {msg.grade > 0 ? ` · Class ${msg.grade}` : ''}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-semibold text-slate-800">
                            {msg.senderName}
                          </span>
                          <a
                            href={`tel:${msg.senderPhone}`}
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline tabular-nums"
                          >
                            <Phone className="w-3 h-3" />
                            <span>{msg.senderPhone}</span>
                          </a>
                          {msg.senderEmail && (
                            <a
                              href={`mailto:${msg.senderEmail}`}
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline"
                            >
                              <Mail className="w-3 h-3" />
                              <span>{msg.senderEmail}</span>
                            </a>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {msg.status === 'new' && (
                          <button
                            type="button"
                            onClick={() =>
                              void onReplyContactMessage(msg, 'read', draft)
                            }
                            className="px-2.5 py-1 text-xs font-semibold bg-slate-100 text-slate-800 rounded-md hover:bg-slate-200"
                          >
                            Mark Read
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void onDeleteContactMessage(msg)}
                          aria-label="Delete message"
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-md"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-800 whitespace-pre-wrap bg-slate-50 p-3 rounded-lg border border-slate-100">
                      {msg.message}
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        maxLength={2000}
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [msg.id]: e.target.value,
                          }))
                        }
                        placeholder="Write admin note / reply..."
                        className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void onReplyContactMessage(msg, 'replied', draft)
                          }
                          className="px-3 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
                        >
                          Save Reply
                        </button>
                        {waNumber && (
                          <a
                            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(
                              `Namaste ${msg.senderName}, Swastik School of Education reply regarding "${msg.subject}": ${
                                draft || 'Thank you for contacting us.'
                              }`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>WhatsApp Reply</span>
                          </a>
                        )}
                        {msg.senderEmail && (
                          <a
                            href={`mailto:${msg.senderEmail}?subject=${encodeURIComponent(
                              `Re: ${msg.subject} — Swastik School of Education`
                            )}&body=${encodeURIComponent(
                              draft || 'Thank you for contacting Swastik School of Education.'
                            )}`}
                            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email Reply</span>
                          </a>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: CONTENT MODERATION */}
      {subTab === 'content' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Live Classes */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <Video className="w-4 h-4 text-blue-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Database Live Classes ({dbLive.length})
              </h3>
            </div>
            {dbLive.length === 0 ? (
              <p className="text-xs text-slate-500">No published live classes in database.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dbLive.map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Class {c.grade} · {c.teacherName} · {c.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteContentItem('liveClasses', c.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 rounded-md shrink-0"
                      aria-label={`Delete ${c.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Homeworks */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Database Homeworks ({dbHw.length})
              </h3>
            </div>
            {dbHw.length === 0 ? (
              <p className="text-xs text-slate-500">No homework items in database.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dbHw.map((h) => (
                  <div
                    key={h.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {h.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Class {h.grade} · {h.teacherName}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteContentItem('homeworks', h.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 rounded-md shrink-0"
                      aria-label={`Delete ${h.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Quizzes */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList className="w-4 h-4 text-purple-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Database Quizzes ({dbQz.length})
              </h3>
            </div>
            {dbQz.length === 0 ? (
              <p className="text-xs text-slate-500">No published quizzes in database.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dbQz.map((q) => (
                  <div
                    key={q.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {q.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Class {q.grade} · {q.questions.length} Qs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteContentItem('quizzes', q.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 rounded-md shrink-0"
                      aria-label={`Delete ${q.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Doubts */}
          <div className="p-5 rounded-xl bg-white border border-slate-200 space-y-3">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-amber-700" />
              <h3 className="text-sm font-bold text-slate-900">
                Database Student Doubts ({dbDoubts.length})
              </h3>
            </div>
            {dbDoubts.length === 0 ? (
              <p className="text-xs text-slate-500">No student doubts in database.</p>
            ) : (
              <div className="space-y-2 max-h-72 overflow-y-auto">
                {dbDoubts.map((d) => (
                  <div
                    key={d.id}
                    className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {d.title}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Class {d.grade} · {d.authorName} · {d.status}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void onDeleteContentItem('doubts', d.id)}
                      className="p-1.5 text-red-600 hover:bg-red-100 rounded-md shrink-0"
                      aria-label={`Delete ${d.title}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
