import { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  GraduationCap,
  KeyRound,
  LogOut,
  Plus,
  Presentation,
  Shield,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type {
  TeacherInvite,
  TeacherRequest,
  UserProfile,
  UserRole,
} from '../types/school';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  user: User;
  profile: UserProfile | null;
  allProfiles: UserProfile[];
  isAdmin: boolean;
  canTeach: boolean;
  workspaceRole: 'teacher' | 'student';
  onSelectWorkspaceRole: (mode: 'teacher' | 'student') => void;
  onOpenTeacherVerification: () => void;
  onOpenAdminControl?: () => void;
  teacherInvites: TeacherInvite[];
  teacherRequests: TeacherRequest[];
  onCreateTeacherInvite: (code: string, label: string) => Promise<void>;
  onToggleTeacherInvite: (code: string, active: boolean) => Promise<void>;
  onReviewTeacherRequest: (
    targetUid: string,
    approve: boolean
  ) => Promise<void>;
  onSaveProfile: (
    displayName: string,
    grade: number,
    section: string
  ) => Promise<void>;
  onChangeUserRole: (targetUid: string, role: UserRole) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function ProfileModal({
  open,
  onClose,
  user,
  profile,
  allProfiles,
  isAdmin,
  canTeach,
  workspaceRole,
  onSelectWorkspaceRole,
  onOpenTeacherVerification,
  onOpenAdminControl,
  teacherInvites,
  teacherRequests,
  onCreateTeacherInvite,
  onToggleTeacherInvite,
  onReviewTeacherRequest,
  onSaveProfile,
  onChangeUserRole,
  onSignOut,
}: ProfileModalProps) {
  const [displayName, setDisplayName] = useState(
    profile?.displayName || user.displayName || 'Student'
  );
  const [grade, setGrade] = useState<number>(profile?.grade ?? 8);
  const [section, setSection] = useState<string>(profile?.section ?? 'A');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [newInviteCode, setNewInviteCode] = useState('SWASTIK-TEACH');
  const [newInviteLabel, setNewInviteLabel] = useState('School Faculty Join Code');
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  useEffect(() => {
    if (profile) {
      setDisplayName(profile.displayName);
      setGrade(profile.grade);
      setSection(profile.section);
    }
  }, [profile]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSaving(true);
    setFeedback(null);
    try {
      await onSaveProfile(displayName.trim().slice(0, 100), grade, section);
      setFeedback('Profile updated.');
    } catch (err) {
      setFeedback(
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setSaving(false);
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

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700 mb-1">
              Swastik School Account · Role: {profile?.role ?? 'student'}
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              Teacher &amp; Student Account Profile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close profile dialog"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Workspace Role Switcher for Teachers & Admins */}
        <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {canTeach ? (
            <>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Active Workspace View
                </p>
                <p className="text-xs text-slate-600">
                  Switch between Teacher Desk (host live classes) and Student
                  View (join classes &amp; test student tools).
                </p>
              </div>
              <div className="inline-flex items-center gap-1 p-1 bg-slate-200/80 rounded-lg shrink-0 self-start">
                <button
                  type="button"
                  onClick={() => onSelectWorkspaceRole('teacher')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    workspaceRole === 'teacher'
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Presentation className="w-3.5 h-3.5" />
                  <span>Teacher Desk</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectWorkspaceRole('student')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                    workspaceRole === 'student'
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Student View</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  Are you a School Teacher?
                </p>
                <p className="text-xs text-slate-600">
                  Activate Teacher Login using an Admin Teacher Code or request
                  approval to host live classes.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenTeacherVerification();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 whitespace-nowrap shrink-0 self-start"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Activate Teacher Account</span>
              </button>
            </>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 mt-5">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Class (1–12)
              </label>
              <select
                value={grade}
                onChange={(e) => setGrade(Number(e.target.value))}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                  <option key={g} value={g}>
                    Class {g}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Section
              </label>
              <select
                value={section}
                onChange={(e) => setSection(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                {['A', 'B', 'C', 'D'].map((sec) => (
                  <option key={sec} value={sec}>
                    Section {sec}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <p className="text-xs text-slate-500">Signed in as {user.email}</p>

          {feedback && (
            <p className="text-xs font-medium text-emerald-700">{feedback}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => void onSignOut().then(onClose)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              {saving ? 'Saving...' : 'Save Class Settings'}
            </button>
          </div>
        </form>

        {isAdmin && (
          <div className="mt-8 pt-6 border-t border-slate-200 space-y-6">
            {onOpenAdminControl && (
              <div className="p-4 rounded-xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold">
                    Full School Admin Control Center
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Control app modules, suspend/activate students &amp; teachers,
                    moderate content, and view Contact Us inbox.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdminControl();
                  }}
                  className="px-3.5 py-2 text-xs font-semibold bg-white text-slate-900 rounded-lg hover:bg-slate-100 whitespace-nowrap"
                >
                  Open Admin Control Center
                </button>
              </div>
            )}
            {/* Teacher Invite Codes */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-blue-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Teacher Join Codes (Self-Login for Teachers)
                </h3>
              </div>
              <p className="text-xs text-slate-600">
                Create an invite code and share it with teachers so they can
                activate Teacher Login immediately after Google Sign-In.
              </p>

              <form
                onSubmit={handleAddInvite}
                className="flex flex-col sm:flex-row gap-2"
              >
                <input
                  type="text"
                  required
                  minLength={4}
                  maxLength={40}
                  value={newInviteCode}
                  onChange={(e) => setNewInviteCode(e.target.value)}
                  placeholder="Code (e.g., SWASTIK2026)"
                  className="px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg sm:w-44"
                />
                <input
                  type="text"
                  maxLength={100}
                  value={newInviteLabel}
                  onChange={(e) => setNewInviteLabel(e.target.value)}
                  placeholder="Label (e.g., Science Faculty)"
                  className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  disabled={creatingInvite}
                  className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create Code</span>
                </button>
              </form>

              {teacherInvites.length > 0 && (
                <div className="space-y-2">
                  {teacherInvites.map((inv) => (
                    <div
                      key={inv.code}
                      className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <div>
                        <p className="text-xs font-mono font-bold text-slate-900">
                          {inv.code}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {inv.label} · {inv.active ? 'Active' : 'Disabled'}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            void navigator.clipboard?.writeText(inv.code);
                            setCopiedCode(inv.code);
                            setTimeout(() => setCopiedCode(null), 1500);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-white border border-slate-300 rounded-md hover:bg-slate-100"
                        >
                          {copiedCode === inv.code ? (
                            <Check className="w-3 h-3 text-emerald-700" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>
                            {copiedCode === inv.code ? 'Copied' : 'Copy'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void onToggleTeacherInvite(inv.code, !inv.active)
                          }
                          className={`px-2.5 py-1 text-xs font-semibold rounded-md ${
                            inv.active
                              ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                              : 'bg-emerald-100 text-emerald-900 hover:bg-emerald-200'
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

            {/* Pending Teacher Verification Requests */}
            {pendingRequests.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-bold text-slate-900">
                  Pending Teacher Login Requests ({pendingRequests.length})
                </h3>
                {pendingRequests.map((req) => (
                  <div
                    key={req.uid}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg border border-amber-200 bg-amber-50/70"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">
                        {req.displayName}
                      </p>
                      <p className="text-[11px] text-slate-600">
                        Subject: {req.subjectSpecialty}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          void onReviewTeacherRequest(req.uid, true)
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
                      >
                        Approve Teacher
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void onReviewTeacherRequest(req.uid, false)
                        }
                        className="px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-100"
                      >
                        Decline
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Existing Faculty & Student Role Management */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Shield className="w-4 h-4 text-blue-700" />
                <h3 className="text-sm font-bold text-slate-900">
                  Faculty &amp; Student Role Management
                </h3>
              </div>
              <p className="text-xs text-slate-600 mb-4">
                Promote verified accounts to Teacher so they can host live
                classes, assign homework, grade submissions, and verify
                solutions.
              </p>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {allProfiles.length === 0 ? (
                  <p className="text-xs text-slate-500">
                    No registered profiles found yet.
                  </p>
                ) : (
                  allProfiles.map((item) => (
                    <div
                      key={item.uid}
                      className="flex items-center justify-between gap-3 p-3 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 truncate">
                          {item.displayName}
                        </p>
                        <p className="text-xs text-slate-500 tabular-nums">
                          Class {item.grade}-{item.section} · Current:{' '}
                          {item.role}
                        </p>
                      </div>
                      <select
                        value={item.role}
                        onChange={(e) =>
                          void onChangeUserRole(
                            item.uid,
                            e.target.value as UserRole
                          )
                        }
                        className="text-xs font-medium border border-slate-300 bg-white rounded-lg px-2.5 py-1.5"
                      >
                        <option value="student">Student</option>
                        <option value="teacher">Teacher</option>
                        <option value="admin">Admin</option>
                      </select>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
