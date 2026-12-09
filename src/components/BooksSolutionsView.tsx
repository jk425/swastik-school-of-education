import { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Globe,
  Languages,
  Lightbulb,
  Loader2,
  Sparkles,
  Video,
} from 'lucide-react';
import {
  ALL_INDIA_BOARDS,
  getBookForGradeAndSubject,
} from '../data/booksData';
import { getSubjectsForGrade } from '../data/curriculumData';
import {
  LANGUAGE_OPTIONS,
  type AppLanguage,
  type TranslationBundle,
} from '../i18n/translations';
import type { IndianBoardId, SubjectFilter, SubjectName } from '../types/school';
import {
  getCachedBookTranslation,
  translateBookChapter,
  type TranslatedChapterPayload,
} from '../utils/bookTranslation';
import { AiTutorWidget, type AiContextSeed } from './AiTutorWidget';

interface BooksSolutionsViewProps {
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  onSelectGrade: (grade: number | null) => void;
  onSelectSubject: (subject: SubjectFilter) => void;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  onOpenLiveClass?: () => void;
  allowAiTutor?: boolean;
  t: TranslationBundle;
}

const OFFICIAL_PORTALS = [
  {
    label: 'NCERT e-Books',
    href: 'https://ncert.textbooks.nic.in/',
  },
  {
    label: 'DIKSHA Portal',
    href: 'https://diksha.gov.in/',
  },
  {
    label: 'ePathshala',
    href: 'https://epathshala.nic.in/',
  },
  {
    label: 'NIOS Books',
    href: 'https://www.nios.ac.in/online-course-material.aspx',
  },
];

export function BooksSolutionsView({
  selectedGrade,
  selectedSubject,
  onSelectGrade,
  onSelectSubject,
  language,
  onSelectLanguage,
  onOpenLiveClass,
  allowAiTutor = true,
  t,
}: BooksSolutionsViewProps) {
  const activeClass = selectedGrade ?? 8;
  const availableSubjects = getSubjectsForGrade(activeClass);

  const activeSubject: SubjectName =
    selectedSubject !== 'all' && availableSubjects.includes(selectedSubject)
      ? selectedSubject
      : availableSubjects[0] ?? 'Mathematics';

  const book = getBookForGradeAndSubject(activeClass, activeSubject);

  const [selectedBoard, setSelectedBoard] =
    useState<IndianBoardId>('ncert_cbse');
  const [selectedChapterIdx, setSelectedChapterIdx] = useState(0);
  const [hintsOpen, setHintsOpen] = useState<Record<string, boolean>>({});
  const [solutionsOpen, setSolutionsOpen] = useState<Record<string, boolean>>(
    {}
  );
  const [aiDrawerOpen, setAiDrawerOpen] = useState(false);
  const [aiSeed, setAiSeed] = useState<AiContextSeed | null>(null);

  // Full-chapter translation state across all 10 Indian languages
  const [showOriginalEnglish, setShowOriginalEnglish] = useState(false);
  const [translatedChapter, setTranslatedChapter] =
    useState<TranslatedChapterPayload | null>(null);
  const [translating, setTranslating] = useState(false);
  const [translationError, setTranslationError] = useState<string | null>(null);
  const [retryToken, setRetryToken] = useState(0);

  useEffect(() => {
    setSelectedChapterIdx(0);
  }, [activeClass, activeSubject]);

  useEffect(() => {
    if (language === 'en') {
      setShowOriginalEnglish(false);
    }
  }, [language]);

  const activeChapter = book?.chapters[selectedChapterIdx] ?? book?.chapters[0];
  const activeLanguageObj =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ??
    LANGUAGE_OPTIONS[0];
  const activeBoardObj =
    ALL_INDIA_BOARDS.find((b) => b.id === selectedBoard) ??
    ALL_INDIA_BOARDS[0];

  useEffect(() => {
    if (!book || !activeChapter || language === 'en' || showOriginalEnglish) {
      setTranslatedChapter(null);
      setTranslating(false);
      setTranslationError(null);
      return;
    }

    const cached = getCachedBookTranslation(activeChapter.id, language);
    if (cached) {
      setTranslatedChapter(cached);
      setTranslating(false);
      setTranslationError(null);
      return;
    }

    let cancelled = false;
    setTranslatedChapter(null);
    setTranslating(true);
    setTranslationError(null);

    void translateBookChapter({
      languageCode: language,
      boardLabel: activeBoardObj.shortLabel,
      grade: activeClass,
      subject: activeSubject,
      bookTitle: book.bookTitle,
      subtitle: book.subtitle,
      chapter: activeChapter,
    })
      .then((tx) => {
        if (!cancelled) {
          setTranslatedChapter(tx);
          setTranslationError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setTranslationError(
            err instanceof Error
              ? err.message
              : 'Showing original textbook while translation is unavailable.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) {
          setTranslating(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    activeChapter?.id,
    language,
    showOriginalEnglish,
    activeBoardObj.shortLabel,
    activeClass,
    activeSubject,
    book?.bookTitle,
    book?.subtitle,
    retryToken,
  ]);

  const usingTranslated = Boolean(
    translatedChapter && language !== 'en' && !showOriginalEnglish
  );

  const displayBookTitle = usingTranslated
    ? translatedChapter!.bookTitle
    : book?.bookTitle ?? '';
  const displaySubtitle = usingTranslated
    ? translatedChapter!.subtitle
    : book?.subtitle ?? '';
  const displayChapterTitle = usingTranslated
    ? translatedChapter!.title
    : activeChapter?.title ?? '';
  const displaySummary = usingTranslated
    ? translatedChapter!.summary
    : activeChapter?.summary ?? '';
  const displayKeyConcepts = usingTranslated
    ? translatedChapter!.keyConcepts
    : activeChapter?.keyConcepts ?? [];
  const displayFormulas = usingTranslated
    ? translatedChapter!.formulasOrRules
    : activeChapter?.formulasOrRules ?? [];
  const displayExercises = usingTranslated
    ? translatedChapter!.exercises
    : activeChapter?.exercises ?? [];

  const allChapterSolutionsExpanded = Boolean(
    displayExercises.length > 0 &&
      displayExercises.every((ex) => solutionsOpen[ex.id])
  );

  const toggleAllChapterSolutions = () => {
    if (displayExercises.length === 0) return;
    const nextState = !allChapterSolutionsExpanded;
    setSolutionsOpen((prev) => {
      const updated = { ...prev };
      displayExercises.forEach((ex) => {
        updated[ex.id] = nextState;
      });
      return updated;
    });
  };

  const openAiForChapter = () => {
    if (!book || !activeChapter) return;
    setAiSeed({
      id: `chapter-${activeChapter.id}-${Date.now()}`,
      title: `${t.classWord} ${activeClass} · ${t.subjectNames[activeSubject]} · Ch ${activeChapter.chapterNumber}: ${displayChapterTitle}`,
      grade: activeClass,
      subject: activeSubject,
      mode: 'explain',
      contextText: `${activeBoardObj.shortLabel} (${
        book.nationalBookSeries || 'All-India NCERT/SCERT'
      }). ${activeChapter.summary} Key concepts: ${activeChapter.keyConcepts.join(
        '; '
      )}. Rules/Formulas: ${activeChapter.formulasOrRules.join('; ')}`,
      suggestedQuestion: `Explain Chapter "${activeChapter.title}" for Class ${activeClass} ${activeSubject} (${activeBoardObj.shortLabel}) simply with examples.`,
    });
    setAiDrawerOpen(true);
  };

  const openAiForExercise = (
    questionNumber: string,
    questionText: string,
    stepByStepAnswer: string[]
  ) => {
    if (!activeChapter) return;
    setAiSeed({
      id: `ex-${activeChapter.id}-${questionNumber}-${Date.now()}`,
      title: `${t.classWord} ${activeClass} ${t.subjectNames[activeSubject]} · ${questionNumber}`,
      grade: activeClass,
      subject: activeSubject,
      mode: 'solve',
      contextText: `Board: ${activeBoardObj.shortLabel}. Chapter: ${activeChapter.title}. Question (${questionNumber}): ${questionText}. Reference Solution Steps: ${stepByStepAnswer.join(
        ' | '
      )}`,
      suggestedQuestion: `Explain step by step how to solve this question: "${questionText}"`,
    });
    setAiDrawerOpen(true);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-blue-700 mb-1">
            {t.booksKicker}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.booksHeading}
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            {t.booksSubheading}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          {onOpenLiveClass && (
            <button
              type="button"
              onClick={onOpenLiveClass}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Video className="w-4 h-4" />
              <span>{t.joinLiveClassCta}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (!aiDrawerOpen && !aiSeed) {
                openAiForChapter();
              } else {
                setAiDrawerOpen((v) => !v);
              }
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {aiDrawerOpen
                ? 'Hide AI Tutor'
                : `${t.askAiChapterBtn} (${activeLanguageObj.nativeLabel})`}
            </span>
          </button>
        </div>
      </div>

      {/* All-India Board, Language, Class 1-12 & Subject Shelf Selectors */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        {/* All-India Board Alignment + Reading Language Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 pb-4 border-b border-slate-100">
          <div className="lg:col-span-7 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Globe className="w-3.5 h-3.5 text-blue-700" />
              <span>{t.allIndiaBoardLabel}</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ALL_INDIA_BOARDS.map((b) => {
                const active = selectedBoard === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => setSelectedBoard(b.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-emerald-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {b.shortLabel}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-slate-600">
              <span className="font-semibold text-slate-800">
                {activeBoardObj.fullName}:
              </span>{' '}
              {activeBoardObj.coverageNote}
            </p>
          </div>

          <div className="lg:col-span-5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Languages className="w-3.5 h-3.5 text-blue-700" />
                <span>{t.bookReadingLanguageLabel}</span>
              </div>
              {language !== 'en' && (
                <button
                  type="button"
                  onClick={() => setShowOriginalEnglish((v) => !v)}
                  className="text-[11px] font-semibold text-blue-700 hover:text-blue-900 underline"
                >
                  {showOriginalEnglish
                    ? t.viewTranslatedBtn
                    : t.bilingualOriginalBtn}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = language === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => {
                      setShowOriginalEnglish(false);
                      onSelectLanguage(opt.code);
                    }}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-700 text-white font-semibold'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {opt.nativeLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Class 1-12 Selector */}
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500">
            {t.specificClass} (1–12)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => {
              const active = activeClass === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => onSelectGrade(g)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors tabular-nums whitespace-nowrap ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.classWord} {g}
                </button>
              );
            })}
          </div>
        </div>

        {/* Subject Selector */}
        <div className="space-y-2 pt-3 border-t border-slate-100">
          <p className="text-xs font-semibold text-slate-500">
            {t.subjectLabel} ({t.classWord} {activeClass})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {availableSubjects.map((subj) => {
              const active = activeSubject === subj;
              return (
                <button
                  key={subj}
                  type="button"
                  onClick={() => onSelectSubject(subj)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t.subjectNames[subj]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Official All-India e-Book Portal Links */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-600">
          <span className="font-semibold text-slate-700">
            {t.officialPortalsLabel}
          </span>
          {OFFICIAL_PORTALS.map((portal) => (
            <a
              key={portal.label}
              href={portal.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-900 hover:underline"
            >
              <span>{portal.label}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          ))}
        </div>
      </div>

      {/* Optional Contextual AI Tutor Panel */}
      {aiDrawerOpen &&
        (allowAiTutor ? (
          <AiTutorWidget
            selectedGrade={activeClass}
            selectedSubject={activeSubject}
            language={language}
            onSelectLanguage={onSelectLanguage}
            initialContext={aiSeed}
            t={t}
            compact
          />
        ) : (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 font-medium">
            AI Study Help is currently paused by School Admin.
          </div>
        ))}

      {/* Translation Status Strip */}
      {language !== 'en' && !showOriginalEnglish && translating && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 flex items-center gap-2.5 text-xs font-medium text-blue-900">
          <Loader2 className="w-4 h-4 animate-spin text-blue-700 shrink-0" />
          <span>
            {t.translatingBookLabel} ({activeLanguageObj.nativeLabel} ·{' '}
            {activeBoardObj.shortLabel})
          </span>
        </div>
      )}

      {language !== 'en' && !showOriginalEnglish && translationError && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
          <span>{translationError}</span>
          <button
            type="button"
            onClick={() => setRetryToken((n) => n + 1)}
            className="px-3 py-1 font-semibold bg-amber-200 hover:bg-amber-300 text-amber-950 rounded-md"
          >
            Retry ({activeLanguageObj.nativeLabel})
          </button>
        </div>
      )}

      {book && activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Chapters Sidebar */}
          <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="pb-4 border-b border-slate-200 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-blue-700">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4" />
                  <span>
                    {t.classWord} {book.grade} · {t.subjectNames[book.subject]}
                  </span>
                </span>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 rounded">
                  {activeBoardObj.shortLabel}
                </span>
              </div>
              <h2 className="text-base font-bold text-slate-900 leading-snug">
                {displayBookTitle}
              </h2>
              <p className="text-xs text-slate-600">{displaySubtitle}</p>
              {book.nationalBookSeries && (
                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-700">
                  <p className="font-semibold text-slate-900">
                    {t.nationalSeriesLabel}:
                  </p>
                  <p className="mt-0.5">{book.nationalBookSeries}</p>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-500">
                {t.chaptersLabel} ({book.chapters.length})
              </p>
              {book.chapters.map((ch, idx) => {
                const selected = idx === selectedChapterIdx;
                const cachedCh =
                  language !== 'en' && !showOriginalEnglish
                    ? getCachedBookTranslation(ch.id, language)
                    : null;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSelectedChapterIdx(idx)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                      selected
                        ? 'bg-blue-50/70 border-blue-700'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-xs font-mono text-slate-500 tabular-nums">
                      0{ch.chapterNumber}
                    </p>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {selected
                        ? displayChapterTitle
                        : cachedCh?.title ?? ch.title}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 tabular-nums">
                      {ch.exercises.length} worked Q&amp;As
                    </p>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Chapter Textbook Content + Worked Exercise Solutions */}
          <div className="lg:col-span-8 space-y-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs font-semibold text-blue-700 tabular-nums">
                      {t.classWord} {book.grade} · {t.subjectNames[book.subject]}{' '}
                      · Chapter {activeChapter.chapterNumber}
                    </p>
                    <span className="px-2 py-0.5 text-[10px] font-semibold bg-blue-50 text-blue-800 border border-blue-200 rounded">
                      {usingTranslated
                        ? `${activeLanguageObj.nativeLabel} · ${activeBoardObj.shortLabel}`
                        : `English · ${activeBoardObj.shortLabel}`}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-slate-900 mt-1.5">
                    {displayChapterTitle}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2 self-start shrink-0">
                  {language !== 'en' && (
                    <button
                      type="button"
                      onClick={() => setShowOriginalEnglish((v) => !v)}
                      className="px-3 py-2 text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {showOriginalEnglish
                        ? `${t.viewTranslatedBtn} (${activeLanguageObj.nativeLabel})`
                        : t.bilingualOriginalBtn}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={openAiForChapter}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>
                      {t.askAiChapterBtn} ({activeLanguageObj.nativeLabel})
                    </span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
                  {t.chapterSummaryLabel}
                </h4>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {displaySummary}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <h4 className="text-xs font-bold text-slate-900">
                    {t.keyConceptsLabel}
                  </h4>
                  <ul className="space-y-1.5">
                    {displayKeyConcepts.map((concept, idx) => (
                      <li
                        key={`${idx}-${concept.slice(0, 20)}`}
                        className="text-xs text-slate-700 leading-relaxed flex items-start gap-2"
                      >
                        <span className="text-blue-700 font-bold">•</span>
                        <span>{concept}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-xl bg-slate-900 text-slate-100 space-y-2">
                  <h4 className="text-xs font-bold text-blue-300">
                    {t.formulasLabel}
                  </h4>
                  <ul className="space-y-1.5">
                    {displayFormulas.map((formula, idx) => (
                      <li
                        key={`${idx}-${formula.slice(0, 20)}`}
                        className="text-xs font-mono text-slate-100 leading-relaxed"
                      >
                        {formula}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>

            {/* Chapter Exercises & Complete Step-by-Step Solutions */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {t.exercisesLabel} ({displayExercises.length})
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {activeBoardObj.shortLabel} · {t.translatedEditionBadge} (
                    {usingTranslated
                      ? activeLanguageObj.nativeLabel
                      : 'English'}
                    )
                  </p>
                </div>

                <button
                  type="button"
                  onClick={toggleAllChapterSolutions}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  {allChapterSolutionsExpanded
                    ? t.hideAllSolutionsBtn
                    : t.showAllSolutionsBtn}
                </button>
              </div>

              <div className="space-y-4">
                {displayExercises.map((ex) => {
                  const isHintVisible = Boolean(hintsOpen[ex.id]);
                  const isSolVisible = Boolean(solutionsOpen[ex.id]);

                  return (
                    <div
                      key={ex.id}
                      className="p-5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3"
                    >
                      <div className="space-y-1">
                        <p className="text-xs font-mono font-semibold text-blue-700 tabular-nums">
                          {ex.questionNumber}
                        </p>
                        <p className="text-sm font-semibold text-slate-900 leading-relaxed">
                          {ex.question}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setHintsOpen((prev) => ({
                              ...prev,
                              [ex.id]: !prev[ex.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-100 text-amber-900 rounded-lg hover:bg-amber-200 transition-colors"
                        >
                          <Lightbulb className="w-3.5 h-3.5" />
                          <span>{t.showHintLabel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setSolutionsOpen((prev) => ({
                              ...prev,
                              [ex.id]: !prev[ex.id],
                            }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors"
                        >
                          {isSolVisible ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isSolVisible
                              ? t.hideSolutionLabel
                              : t.viewSolutionLabel}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openAiForExercise(
                              ex.questionNumber,
                              ex.question,
                              ex.stepByStepAnswer
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-white border border-slate-300 text-slate-800 rounded-lg hover:border-blue-600 hover:text-blue-700 transition-colors"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-blue-700" />
                          <span>
                            {t.askAiQuestionBtn} ({activeLanguageObj.nativeLabel}
                            )
                          </span>
                        </button>
                      </div>

                      {isHintVisible && (
                        <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950">
                          <span className="font-semibold">
                            {t.showHintLabel}:{' '}
                          </span>
                          {ex.hint}
                        </div>
                      )}

                      {isSolVisible && (
                        <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-2">
                          <div className="space-y-1.5">
                            {ex.stepByStepAnswer.map((step, sIdx) => (
                              <p
                                key={`${ex.id}-step-${sIdx}`}
                                className="text-xs text-slate-700 leading-relaxed"
                              >
                                {step}
                              </p>
                            ))}
                          </div>
                          <div className="pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                            <span>{ex.finalAnswer}</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
