import { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Languages,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import { ALL_SUBJECTS, getSubjectsForGrade } from '../data/curriculumData';
import {
  LANGUAGE_OPTIONS,
  type AppLanguage,
  type TranslationBundle,
} from '../i18n/translations';
import type {
  AiChatMessage,
  AiHelpMode,
  SubjectFilter,
  SubjectName,
} from '../types/school';

export interface AiContextSeed {
  id: string;
  title: string;
  grade?: number;
  subject?: SubjectName;
  contextText: string;
  suggestedQuestion: string;
  mode?: AiHelpMode;
}

interface AiTutorWidgetProps {
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  initialContext?: AiContextSeed | null;
  t: TranslationBundle;
  compact?: boolean;
}

export function AiTutorWidget({
  selectedGrade,
  selectedSubject,
  language,
  onSelectLanguage,
  initialContext,
  t,
  compact = false,
}: AiTutorWidgetProps) {
  const [grade, setGrade] = useState<number>(
    initialContext?.grade ?? selectedGrade ?? 8
  );
  const [subject, setSubject] = useState<SubjectName>(() => {
    if (initialContext?.subject) return initialContext.subject;
    if (selectedSubject !== 'all') return selectedSubject;
    return 'Mathematics';
  });
  const [mode, setMode] = useState<AiHelpMode>(initialContext?.mode ?? 'explain');
  const [activeContext, setActiveContext] = useState<{
    title: string;
    contextText: string;
  } | null>(
    initialContext
      ? { title: initialContext.title, contextText: initialContext.contextText }
      : null
  );
  const [question, setQuestion] = useState<string>(
    initialContext?.suggestedQuestion ?? ''
  );
  const [messages, setMessages] = useState<AiChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (selectedGrade !== null && !initialContext?.grade) {
      setGrade(selectedGrade);
    }
  }, [selectedGrade, initialContext?.grade]);

  useEffect(() => {
    if (selectedSubject !== 'all' && !initialContext?.subject) {
      setSubject(selectedSubject);
    }
  }, [selectedSubject, initialContext?.subject]);

  useEffect(() => {
    if (!initialContext) return;
    if (initialContext.grade) setGrade(initialContext.grade);
    if (initialContext.subject) setSubject(initialContext.subject);
    if (initialContext.mode) setMode(initialContext.mode);
    setActiveContext({
      title: initialContext.title,
      contextText: initialContext.contextText,
    });
    setQuestion(initialContext.suggestedQuestion);
    setErrorMsg(null);
  }, [initialContext?.id]);

  const gradeSubjects = getSubjectsForGrade(grade);
  const activeLanguageOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    LANGUAGE_OPTIONS[0];
  const languageLabelForApi = `${activeLanguageOption.englishLabel} (${activeLanguageOption.nativeLabel})`;

  const sendPrompt = async (overridePrompt?: string, overrideMode?: AiHelpMode) => {
    const promptText = (overridePrompt ?? question).trim();
    if (promptText.length < 2 || loading) return;

    const effectiveMode = overrideMode ?? mode;
    if (overrideMode) setMode(overrideMode);

    const userMsg: AiChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: promptText,
      languageLabel: activeLanguageOption.nativeLabel,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setQuestion('');
    setLoading(true);
    setErrorMsg(null);

    try {
      const response = await fetch('/api/ai-help', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Requested-With': 'SwastikSchool',
        },
        body: JSON.stringify({
          question: promptText,
          grade,
          subject,
          languageName: languageLabelForApi,
          mode: effectiveMode,
          chapterContext: activeContext?.contextText ?? '',
          history: messages.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = (await response.json()) as {
        answer?: string;
        error?: string;
      };

      if (!response.ok || !data.answer) {
        throw new Error(
          data.error || 'Unable to get an answer from AI Study Help.'
        );
      }

      const assistantMsg: AiChatMessage = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: data.answer,
        languageLabel: activeLanguageOption.nativeLabel,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Network error contacting AI Study Help.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendPrompt();
  };

  const quickStarters: { label: string; prompt: string; mode: AiHelpMode }[] = [
    {
      label: t.aiModeExplain,
      prompt: `Explain the core concepts of Class ${grade} ${subject} simply with an everyday example.`,
      mode: 'explain',
    },
    {
      label: t.aiModeSolve,
      prompt: activeContext
        ? `Solve the textbook problem in ${activeContext.title} step-by-step and explain why each step works.`
        : `Give a worked step-by-step example problem from Class ${grade} ${subject} syllabus.`,
      mode: 'solve',
    },
    {
      label: t.aiModePractice,
      prompt: `Create 3 practice questions with answers for Class ${grade} ${subject}.`,
      mode: 'practice',
    },
    {
      label: t.aiModeSummarize,
      prompt: `Summarize key definitions, formulas, and exam tips for Class ${grade} ${subject}.`,
      mode: 'summarize',
    },
  ];

  const modes: { id: AiHelpMode; label: string }[] = [
    { id: 'explain', label: t.aiModeExplain },
    { id: 'solve', label: t.aiModeSolve },
    { id: 'practice', label: t.aiModePractice },
    { id: 'summarize', label: t.aiModeSummarize },
  ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
      {/* Header & Controls */}
      <div className="p-5 sm:p-6 border-b border-slate-200 space-y-4">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-blue-700 flex items-center gap-1.5 mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{t.aiTutorKicker}</span>
            </p>
            <h2
              className={`${
                compact ? 'text-lg' : 'text-xl sm:text-2xl'
              } font-bold text-slate-900`}
            >
              {t.aiTutorHeading}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1 max-w-2xl">
              {t.aiTutorSubheading}
            </p>
          </div>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorMsg(null);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors self-start whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.aiClearBtn}</span>
            </button>
          )}
        </div>

        {/* Selectors: Class, Subject, Language, Mode */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.classWord} (1–12)
            </label>
            <select
              value={grade}
              onChange={(e) => {
                const nextGrade = Number(e.target.value);
                setGrade(nextGrade);
                const allowed = getSubjectsForGrade(nextGrade);
                if (!allowed.includes(subject)) {
                  setSubject(allowed[0] ?? 'Mathematics');
                }
              }}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
            >
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                <option key={g} value={g}>
                  {t.classWord} {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.subjectLabel}
            </label>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value as SubjectName)}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {(gradeSubjects.length > 0 ? gradeSubjects : ALL_SUBJECTS).map(
                (subj) => (
                  <option key={subj} value={subj}>
                    {t.subjectNames[subj]}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              <span className="inline-flex items-center gap-1">
                <Languages className="w-3.5 h-3.5 text-blue-700" />
                <span>{t.aiResponseLanguageLabel}</span>
              </span>
            </label>
            <select
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishLabel})
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-600 mb-1">
              Study Mode
            </span>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
              {modes.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`px-2 py-1 text-[11px] font-semibold rounded transition-colors truncate ${
                    mode === m.id
                      ? 'bg-white text-blue-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {activeContext && (
          <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <BookOpen className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {activeContext.title}
                </p>
                <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                  {activeContext.contextText}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setActiveContext(null)}
              className="text-xs font-semibold text-blue-700 hover:text-blue-900 shrink-0"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      {/* Transcript / Starter Suggestions */}
      <div
        className={`p-5 sm:p-6 bg-slate-50/70 space-y-4 ${
          compact ? 'max-h-[380px]' : 'min-h-[260px] max-h-[520px]'
        } overflow-y-auto`}
      >
        {messages.length === 0 ? (
          <div className="space-y-4">
            <p className="text-xs text-slate-600">
              Asking in{' '}
              <span className="font-semibold text-slate-900">
                {activeLanguageOption.nativeLabel} (
                {activeLanguageOption.englishLabel})
              </span>{' '}
              for {t.classWord} {grade} · {t.subjectNames[subject]}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {quickStarters.map((starter) => (
                <button
                  key={starter.label}
                  type="button"
                  disabled={loading}
                  onClick={() => void sendPrompt(starter.prompt, starter.mode)}
                  className="text-left p-3.5 rounded-xl bg-white border border-slate-200 hover:border-blue-400 transition-colors space-y-1 disabled:opacity-60"
                >
                  <p className="text-xs font-semibold text-blue-700">
                    {starter.label}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {starter.prompt}
                  </p>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-xl border ${
                  msg.role === 'user'
                    ? 'bg-blue-700 text-white border-blue-700 ml-auto max-w-3xl'
                    : 'bg-white text-slate-800 border-slate-200 mr-auto max-w-4xl'
                }`}
              >
                <p
                  className={`text-[11px] font-semibold mb-1.5 ${
                    msg.role === 'user' ? 'text-blue-100' : 'text-blue-700'
                  }`}
                >
                  {msg.role === 'user'
                    ? `Student · ${msg.languageLabel || activeLanguageOption.nativeLabel}`
                    : `Swastik AI Tutor · ${msg.languageLabel || activeLanguageOption.nativeLabel}`}
                </p>
                <div className="text-xs sm:text-sm leading-relaxed whitespace-pre-wrap">
                  {msg.text}
                </div>
              </div>
            ))}

            {loading && (
              <div className="p-4 rounded-xl bg-white border border-slate-200 max-w-md text-xs text-slate-600 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-blue-700 animate-pulse shrink-0" />
                <span>
                  {t.aiThinking} ({activeLanguageOption.nativeLabel})
                </span>
              </div>
            )}
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Prompt Input Form */}
      <form
        onSubmit={handleSubmit}
        className="p-4 sm:p-5 bg-white border-t border-slate-200 flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={2000}
          placeholder={t.aiInputPlaceholder}
          className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length < 2}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
        >
          <Send className="w-4 h-4" />
          <span>{loading ? t.aiThinking : t.aiAskBtn}</span>
        </button>
      </form>
    </div>
  );
}
