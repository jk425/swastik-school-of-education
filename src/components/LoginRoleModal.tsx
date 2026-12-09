import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  GraduationCap,
  KeyRound,
  Presentation,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import type { TeacherRequest, UserProfile } from '../types/school';

export type LoginIntent = 'student' | 'teacher' | 'admin';

interface LoginRoleModalProps {
  open: boolean;
  initialIntent: LoginIntent;
  user: User | null;
  profile: UserProfile | null;
  isAdmin: boolean;
  canTeach: boolean;
  teacherRequest: TeacherRequest | null;
  onClose: () => void;
  onGoogleSignIn: (intent: LoginIntent) => Promise<void>;
  onRedeemTeacherCode: (
    code: string,
    subjectSpecialty: string
  ) => Promise<void>;
  onRequestTeacherAccess: (subjectSpecialty: string) => Promise<void>;
  onSelectWorkspaceView: (mode: 'teacher' | 'student') => void;
  onEnterAdminControl: () => void;
}

export function LoginRoleModal({
  open,
  initialIntent,
  user,
  profile,
  isAdmin,
  canTeach,
  teacherRequest,
  onClose,
  onGoogleSignIn,
  onRedeemTeacherCode,
  onRequestTeacherAccess,
  onSelectWorkspaceView,
  onEnterAdminControl,
}: LoginRoleModalProps) {
  const [intent, setIntent] = useState<LoginIntent>(initialIntent);
  const [inviteCode, setInviteCode] = useState('');
  const [subjectSpecialty, setSubjectSpecialty] = useState(
    'Mathematics & Science'
  );
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setIntent(initialIntent);
      setStatusMsg(null);
      setErrorMsg(null);
    }
  }, [open, initialIntent]);

  if (!open) return null;

  const handleSignInClick = async (chosen: LoginIntent) => {
    setIntent(chosen);
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onGoogleSignIn(chosen);
      if (chosen === 'student') {
        onSelectWorkspaceView('student');
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to complete sign-in.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRedeemCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onRedeemTeacherCode(
        inviteCode.trim(),
        subjectSpecialty.trim() || 'All Subjects'
      );
      setStatusMsg(
        'Teacher account verified! You can now take live classes, assign homework, and grade work.'
      );
      onSelectWorkspaceView('teacher');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Invalid or inactive teacher invite code.'
      );
    } finally {
      setBusy(false);
    }
  };

  const handleRequestAccess = async () => {
    setBusy(true);
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      await onRequestTeacherAccess(subjectSpecialty.trim() || 'All Subjects');
      setStatusMsg(
        'Teacher access request sent to School Admin (J. K. Kaushik). Once approved, you can host live classes.'
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to submit request.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-3xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700 mb-1">
              Swastik School of Education · Role Portal
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              Student, Teacher &amp; Admin Login
            </h2>
            <p className="text-xs text-slate-600 mt-1">
              Choose your portal: Student Login to join classes &amp; read book
              solutions, Teacher Login to take live classes, or Admin Login for
              complete school control.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close login modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Choice Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Student Login Card */}
          <div
            className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
              intent === 'student'
                ? 'border-blue-700 bg-blue-50/40'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <GraduationCap className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Student Login
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Join live classes, view Class 1–12 books &amp; solutions, upload
                homework files, take quizzes, and ask doubts.
              </p>
            </div>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  onSelectWorkspaceView('student');
                  onClose();
                }}
                className="w-full py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                Enter as Student ({profile?.displayName.split(' ')[0] || 'Student'})
              </button>
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignInClick('student')}
                className="w-full py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
              >
                {busy && intent === 'student'
                  ? 'Signing in...'
                  : 'Student Sign In (Google)'}
              </button>
            )}
          </div>

          {/* Teacher Login Card */}
          <div
            className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
              intent === 'teacher'
                ? 'border-emerald-700 bg-emerald-50/40'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Presentation className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Teacher Login
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Take live classes with camera, mic &amp; whiteboard, sync book
                chapters live, assign homework, and grade work.
              </p>
            </div>
            {user ? (
              canTeach ? (
                <button
                  type="button"
                  onClick={() => {
                    onSelectWorkspaceView('teacher');
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  Enter Teacher Desk
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIntent('teacher')}
                  className="w-full py-2.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 transition-colors"
                >
                  Verify Teacher Below
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignInClick('teacher')}
                className="w-full py-2.5 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 disabled:opacity-60 transition-colors"
              >
                {busy && intent === 'teacher'
                  ? 'Signing in...'
                  : 'Teacher Sign In (Google)'}
              </button>
            )}
          </div>

          {/* Admin Login Card */}
          <div
            className={`p-5 rounded-xl border transition-colors flex flex-col justify-between gap-4 ${
              intent === 'admin'
                ? 'border-slate-900 bg-slate-100/70'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Admin Login
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Full control of Swastik School of Education: manage all students,
                teachers, app modules, content, and contact inbox.
              </p>
            </div>
            {user ? (
              isAdmin ? (
                <button
                  type="button"
                  onClick={() => {
                    onEnterAdminControl();
                    onClose();
                  }}
                  className="w-full py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
                >
                  Open Admin Control Center
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIntent('admin')}
                  className="w-full py-2.5 text-xs font-semibold bg-slate-200 text-slate-700 rounded-lg hover:bg-slate-300 transition-colors"
                >
                  Admin Check ({user.email?.split('@')[0]})
                </button>
              )
            ) : (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSignInClick('admin')}
                className="w-full py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors"
              >
                {busy && intent === 'admin'
                  ? 'Signing in...'
                  : 'Admin Sign In (Google)'}
              </button>
            )}
          </div>
        </div>

        {/* Admin Authorization Notice (when signed in without admin role on Admin tab) */}
        {user && intent === 'admin' && !isAdmin && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-2">
            <p className="font-bold">
              Admin Portal is restricted to verified School Administrators
            </p>
            <p>
              Currently signed in as <span className="font-semibold">{user.email}</span>.
              Sign in with the School Admin Google account (
              <span className="font-mono font-semibold">jkkaushik86@gmail.com</span>
              ) or request an Admin role upgrade from J. K. Kaushik (8818002211).
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSignInClick('admin')}
              className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
            >
              Switch Google Account for Admin Login
            </button>
          </div>
        )}

        {/* Teacher Onboarding / Verification Section (when signed in without teacher role yet) */}
        {user && !canTeach && intent !== 'admin' && (
          <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-4">
            <div className="flex items-start gap-2.5">
              <KeyRound className="w-4 h-4 text-blue-700 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Activate Teacher Access for {user.email}
                </h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  Enter an Admin-issued Teacher Join Code for instant access, or
                  send a request to School Admin (J. K. Kaushik) for approval.
                </p>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Subjects You Teach
              </label>
              <input
                type="text"
                maxLength={100}
                value={subjectSpecialty}
                onChange={(e) => setSubjectSpecialty(e.target.value)}
                placeholder="e.g., Mathematics, Science, Computer Science"
                className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <form
              onSubmit={handleRedeemCode}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <input
                type="text"
                maxLength={64}
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value)}
                placeholder="Enter School Teacher Code (if provided)"
                className="flex-1 px-3 py-2 text-xs font-mono bg-white border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                disabled={busy || inviteCode.trim().length < 4}
                className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap"
              >
                Activate with Code
              </button>
            </form>

            <div className="pt-2 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
              {teacherRequest?.status === 'pending' ? (
                <p className="text-xs font-medium text-amber-800 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-amber-700" />
                  <span>
                    Teacher verification request is pending Admin approval.
                  </span>
                </p>
              ) : teacherRequest?.status === 'rejected' ? (
                <p className="text-xs font-medium text-red-700">
                  Previous request was declined. You can enter a Teacher Code or
                  contact J. K. Kaushik (8818002211).
                </p>
              ) : (
                <p className="text-xs text-slate-600">
                  Don&apos;t have a code? Request one-click approval from Admin.
                </p>
              )}

              {teacherRequest?.status !== 'pending' && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleRequestAccess()}
                  className="px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap"
                >
                  Request Teacher Access
                </button>
              )}
            </div>
          </div>
        )}

        {statusMsg && (
          <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
            {statusMsg}
          </div>
        )}

        {errorMsg && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 font-medium">
            {errorMsg}
          </div>
        )}
      </div>
    </div>
  );
}
