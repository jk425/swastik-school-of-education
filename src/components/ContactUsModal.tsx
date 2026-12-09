import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Mail,
  MessageCircle,
  Phone,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db } from '../firebase';
import type { UserProfile } from '../types/school';
import type { TranslationBundle } from '../i18n/translations';

interface ContactUsModalProps {
  open: boolean;
  onClose: () => void;
  user: User | null;
  profile: UserProfile | null;
  adminEmail: string;
  adminMobile: string;
  t: TranslationBundle;
}

interface DeliveryReceipt {
  id: string;
  adminEmail: string;
  adminMobile: string;
  emailSent: boolean;
  smsSent: boolean;
  formattedSummary: string;
  subject: string;
}

export function ContactUsModal({
  open,
  onClose,
  user,
  profile,
  adminEmail,
  adminMobile,
  t,
}: ContactUsModalProps) {
  const [senderName, setSenderName] = useState(
    profile?.displayName || user?.displayName || ''
  );
  const [senderPhone, setSenderPhone] = useState('');
  const [senderEmail, setSenderEmail] = useState(user?.email || '');
  const [senderRole, setSenderRole] = useState<
    'student' | 'teacher' | 'parent' | 'visitor'
  >(
    profile?.role === 'teacher'
      ? 'teacher'
      : user
      ? 'student'
      : 'visitor'
  );
  const [grade, setGrade] = useState<number>(profile?.grade ?? 0);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<DeliveryReceipt | null>(null);

  useEffect(() => {
    if (open) {
      setSenderName((prev) => prev || profile?.displayName || user?.displayName || '');
      setSenderEmail((prev) => prev || user?.email || '');
      setErrorMsg(null);
    }
  }, [open, profile?.displayName, user?.displayName, user?.email]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      senderName.trim().length < 2 ||
      senderPhone.trim().length < 7 ||
      subject.trim().length < 2 ||
      message.trim().length < 5
    ) {
      setErrorMsg('Please fill your name, mobile number, subject, and message.');
      return;
    }

    setSending(true);
    setErrorMsg(null);

    const msgId = `cmsg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const cleanName = senderName.trim().slice(0, 100);
    const cleanPhone = senderPhone.trim().slice(0, 30);
    const cleanEmail = senderEmail.trim().slice(0, 200);
    const cleanSubject = subject.trim().slice(0, 120);
    const cleanMessage = message.trim().slice(0, 3000);

    try {
      // Save to Firestore when authenticated so Admin sees live sync across devices
      if (user?.emailVerified) {
        try {
          await setDoc(doc(db, 'contactMessages', msgId), {
            id: msgId,
            senderUid: user.uid,
            senderName: cleanName,
            senderEmail: cleanEmail,
            senderPhone: cleanPhone,
            senderRole,
            grade,
            subject: cleanSubject,
            message: cleanMessage,
            status: 'new',
            adminReply: '',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch {
          // Continue with server API delivery even if client offline
        }
      }

      const resp = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SwastikSchool',
        },
        body: JSON.stringify({
          id: msgId,
          senderUid: user?.uid || 'visitor',
          senderName: cleanName,
          senderEmail: cleanEmail,
          senderPhone: cleanPhone,
          senderRole,
          grade,
          subject: cleanSubject,
          message: cleanMessage,
          adminEmail,
          adminMobile,
        }),
      });

      const data = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        adminEmail?: string;
        adminMobile?: string;
        deliveredVia?: { emailSent?: boolean; smsSent?: boolean };
      };

      if (!resp.ok) {
        throw new Error(data.error || 'Could not deliver message.');
      }

      const summaryText = [
        `Swastik School of Education — Contact Message`,
        `Name: ${cleanName} (${senderRole}${grade > 0 ? `, Class ${grade}` : ''})`,
        `Mobile: ${cleanPhone}`,
        cleanEmail ? `Email: ${cleanEmail}` : '',
        `Subject: ${cleanSubject}`,
        `Message: ${cleanMessage}`,
      ]
        .filter(Boolean)
        .join('\n');

      setReceipt({
        id: msgId,
        adminEmail: data.adminEmail || adminEmail,
        adminMobile: data.adminMobile || adminMobile,
        emailSent: Boolean(data.deliveredVia?.emailSent),
        smsSent: Boolean(data.deliveredVia?.smsSent),
        formattedSummary: summaryText,
        subject: `[Swastik School] ${cleanSubject} — ${cleanName}`,
      });
      setSubject('');
      setMessage('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to send your message.'
      );
    } finally {
      setSending(false);
    }
  };

  const cleanAdminDigits = (receipt?.adminMobile || adminMobile).replace(/\D/g, '');
  const intlMobile =
    cleanAdminDigits.length === 10 ? `91${cleanAdminDigits}` : cleanAdminDigits;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="text-xs font-medium text-blue-700 mb-1">
              {t.brandName} · Support Desk
            </p>
            <h2 className="text-xl font-bold text-slate-900">
              {t.contactHeading}
            </h2>
            <p className="text-xs text-slate-600 mt-1">{t.contactSubheading}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close contact form"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Direct School Contact Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Phone className="w-4 h-4" />
            </div>
            <div>
              <p className="text-slate-500">Admin Mobile / WhatsApp</p>
              <a
                href={`tel:${adminMobile}`}
                className="font-bold text-slate-900 hover:text-blue-700 tabular-nums"
              >
                J. K. Kaushik · {adminMobile}
              </a>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <Mail className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-slate-500">Official School Email</p>
              <a
                href={`mailto:${adminEmail}`}
                className="font-bold text-slate-900 hover:text-blue-700 truncate block"
              >
                {adminEmail}
              </a>
            </div>
          </div>
        </div>

        {receipt ? (
          <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-bold text-emerald-950">
                  {t.contactSuccessTitle}
                </h3>
                <p className="text-xs text-emerald-900 mt-1 leading-relaxed">
                  Your message has been delivered to the School Admin Inbox (
                  {receipt.adminEmail} / {receipt.adminMobile})
                  {receipt.emailSent ? ' and sent via automated email' : ''}
                  {receipt.smsSent ? ' and SMS alert' : ''}. You can also notify
                  J. K. Kaushik directly on WhatsApp, SMS, or Email right now:
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={`https://wa.me/${intlMobile}?text=${encodeURIComponent(
                  receipt.formattedSummary
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Send on WhatsApp ({receipt.adminMobile})</span>
              </a>
              <a
                href={`sms:+${intlMobile}?body=${encodeURIComponent(
                  receipt.formattedSummary
                )}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Send SMS ({receipt.adminMobile})</span>
              </a>
              <a
                href={`mailto:${receipt.adminEmail}?subject=${encodeURIComponent(
                  receipt.subject
                )}&body=${encodeURIComponent(receipt.formattedSummary)}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email ({receipt.adminEmail})</span>
              </a>
            </div>

            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="text-xs font-semibold text-emerald-900 underline"
            >
              Send another message
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.contactNameLabel} *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.contactMobileLabel} *
                </label>
                <input
                  type="tel"
                  required
                  minLength={7}
                  maxLength={30}
                  value={senderPhone}
                  onChange={(e) => setSenderPhone(e.target.value)}
                  placeholder="e.g., 98XXXXXXXX"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.contactEmailLabel}
                </label>
                <input
                  type="email"
                  maxLength={200}
                  value={senderEmail}
                  onChange={(e) => setSenderEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  I am a
                </label>
                <select
                  value={senderRole}
                  onChange={(e) =>
                    setSenderRole(
                      e.target.value as 'student' | 'teacher' | 'parent' | 'visitor'
                    )
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="parent">Parent / Guardian</option>
                  <option value="visitor">Visitor</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {t.specificClass}
                </label>
                <select
                  value={grade}
                  onChange={(e) => setGrade(Number(e.target.value))}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value={0}>General Inquiry</option>
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                    <option key={g} value={g}>
                      {t.classWord} {g}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.contactSubjectLabel} *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Admission, Teacher Joining, Live Class Help, Syllabus Question"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                {t.contactMessageLabel} *
              </label>
              <textarea
                rows={4}
                required
                minLength={5}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question, feedback, or request for J. K. Kaushik..."
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {errorMsg}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-slate-500">
                Delivers to Admin Inbox ({adminEmail} · Mobile {adminMobile})
              </p>
              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{sending ? 'Sending...' : t.contactSendBtn}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
