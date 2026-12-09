import { useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  HelpCircle,
  Video,
} from 'lucide-react';
import { K12_SYLLABUS, SCHOOL_IMAGES } from '../data/curriculumData';
import type { GradeBand, NavTab, SubjectFilter } from '../types/school';
import type { TranslationBundle } from '../i18n/translations';
import { SafeImage } from './SafeImage';

interface CurriculumViewProps {
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  onNavigate: (tab: NavTab) => void;
  onSelectBand: (band: GradeBand) => void;
  onSelectGrade: (grade: number | null) => void;
  onSelectSubject: (subject: SubjectFilter) => void;
  liveCount: number;
  homeworkCount: number;
  quizCount: number;
  doubtCount: number;
  t: TranslationBundle;
}

const TRACK_CARDS = [
  {
    band: 'primary' as const,
    title: 'Primary Foundation',
    grades: 'Classes 1 to 4',
    topics: 'Mathematics · English · Hindi · Science · Computer',
    description:
      'Strong foundational literacy, numeracy, environmental awareness, Hindi & English reading, and early digital skills for young learners.',
    image: SCHOOL_IMAGES.primary,
    alt: 'Primary school learning blocks and study desk at Swastik School of Education',
  },
  {
    band: 'middle' as const,
    title: 'Middle School Core',
    grades: 'Classes 5 to 8',
    topics: 'Math · Science · Social Science · Languages · Coding',
    description:
      'Concept-driven mastery connecting algebra, experimental science, history and geography, grammar, and structured Python & web coding.',
    image: SCHOOL_IMAGES.middle,
    alt: 'Middle school study desk with science and coding notebooks at Swastik School of Education',
  },
  {
    band: 'senior' as const,
    title: 'Secondary & Board Track',
    grades: 'Classes 9 to 12',
    topics: 'Physics · Chemistry · Biology · Math · Commerce · CS',
    description:
      'Rigorous board exam and competitive preparation across Science, Mathematics, Humanities, Commerce & Economics, Languages, and Computer Science.',
    image: SCHOOL_IMAGES.senior,
    alt: 'Senior secondary diagrams covering science, mathematics, and computer systems',
  },
];

export function CurriculumView({
  selectedBand,
  selectedGrade,
  selectedSubject,
  onNavigate,
  onSelectBand,
  onSelectGrade,
  onSelectSubject,
  liveCount,
  homeworkCount,
  quizCount,
  doubtCount,
  t,
}: CurriculumViewProps) {
  const [focusedClass, setFocusedClass] = useState<number>(selectedGrade ?? 8);
  const activeSyllabus =
    K12_SYLLABUS.find((item) => item.grade === (selectedGrade ?? focusedClass)) ??
    K12_SYLLABUS[0];

  const visibleSyllabi = K12_SYLLABUS.filter((item) => {
    if (selectedGrade !== null) return item.grade === selectedGrade;
    if (selectedBand === 'all') return true;
    return item.band === selectedBand;
  });

  const activeSubjectFilter =
    selectedSubject !== 'all' && activeSyllabus.subjects.includes(selectedSubject)
      ? selectedSubject
      : 'all';

  const visibleSubjectUnits =
    activeSubjectFilter === 'all'
      ? activeSyllabus.subjectUnits
      : activeSyllabus.subjectUnits.filter(
          (unit) => unit.subject === activeSubjectFilter
        );

  return (
    <div className="space-y-14 pb-16">
      {/* Editorial Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-8">
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-between gap-8">
            <div>
              <div className="flex items-center gap-3.5 mb-5">
                <img
                  src={SCHOOL_IMAGES.logo}
                  alt="Swastik School of Education — Smart Learning for Every Student"
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-xl object-contain bg-white border border-slate-200 p-0.5 shrink-0"
                />
                <p className="text-xs font-medium text-blue-700">
                  {t.heroKicker}
                </p>
              </div>
              <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight text-slate-900 leading-[1.12] text-balance mb-4">
                {t.heroTitle}
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('live')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
              >
                <Video className="w-4 h-4" />
                <span>{t.joinLiveClassCta}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <BookOpen className="w-4 h-4 text-blue-700" />
                <span>{t.booksCta}</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('homework')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <HelpCircle className="w-4 h-4 text-blue-700" />
                <span>{t.homeworkDoubtsCta}</span>
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[260px] lg:min-h-[420px] bg-slate-100">
            <SafeImage
              src={SCHOOL_IMAGES.hero}
              alt="Students learning across all subjects at Swastik School of Education"
              fallbackTitle="Swastik School of Education"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        {/* 4-Column KPI Strip below Hero */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <button
            type="button"
            onClick={() => onNavigate('live')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{t.liveClassesCard}</span>
              <Video className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {liveCount}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Interactive whiteboard &amp; Q&amp;A
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('homework')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{t.homeworkCard}</span>
              <BookOpen className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {homeworkCount}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Upload files &amp; get marks
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('quizzes')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{t.quizzesCard}</span>
              <ClipboardCheck className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {quizCount}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Timed practice &amp; explanations
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('homework')}
            className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 transition-colors"
          >
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-medium">{t.doubtsCard}</span>
              <HelpCircle className="w-4 h-4 text-blue-700" />
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {doubtCount}
            </p>
            <p className="text-xs text-slate-600 mt-1">
              Teacher &amp; peer solutions
            </p>
          </button>
        </div>
      </section>

      {/* Progressive K-12 Learning Tracks */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              {t.tracksHeading}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {t.tracksSubheading}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {TRACK_CARDS.map((track) => (
            <div
              key={track.band}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  <SafeImage
                    src={track.image}
                    alt={track.alt}
                    fallbackTitle={track.title}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6">
                  <p className="text-xs text-slate-500 mb-1.5">
                    {track.grades} · {track.topics}
                  </p>
                  <h3 className="text-lg font-semibold text-slate-900 mb-2">
                    {track.title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {track.description}
                  </p>
                </div>
              </div>
              <div className="px-6 pb-6">
                <button
                  type="button"
                  onClick={() => {
                    onSelectBand(track.band);
                    onSelectGrade(null);
                    setFocusedClass(
                      track.band === 'primary'
                        ? 1
                        : track.band === 'middle'
                        ? 5
                        : 9
                    );
                  }}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-800 transition-colors"
                >
                  <span>Explore {track.grades}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Interactive Class 1-12 Syllabus Matrix */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200">
            <div>
              <h2 className="text-2xl font-bold text-slate-900">
                {t.syllabusHeading}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {t.syllabusSubheading}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {visibleSyllabi.map((item) => {
                const isSelected = activeSyllabus.grade === item.grade;
                return (
                  <button
                    key={item.grade}
                    type="button"
                    onClick={() => {
                      setFocusedClass(item.grade);
                      if (selectedGrade !== null) onSelectGrade(item.grade);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors tabular-nums whitespace-nowrap ${
                      isSelected
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.classWord} {item.grade}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
            <div className="lg:col-span-5 space-y-4">
              <p className="text-xs font-medium text-blue-700">
                {t.classWord} {activeSyllabus.grade} ·{' '}
                {activeSyllabus.band.toUpperCase()} TRACK
              </p>
              <h3 className="text-2xl font-bold text-slate-900">
                {activeSyllabus.levelTitle}
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                {activeSyllabus.focusSummary}
              </p>
              <div className="pt-2">
                <p className="text-xs font-medium text-slate-500 mb-2">
                  {t.subjectLabel}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectSubject('all')}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                      activeSubjectFilter === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {t.allSubjects}
                  </button>
                  {activeSyllabus.subjects.map((subj) => {
                    const isSubjSelected = activeSubjectFilter === subj;
                    return (
                      <button
                        key={subj}
                        type="button"
                        onClick={() =>
                          onSelectSubject(isSubjSelected ? 'all' : subj)
                        }
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                          isSubjSelected
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                        }`}
                      >
                        {t.subjectNames[subj]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade(activeSyllabus.grade);
                    onNavigate('books');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-blue-700 text-white rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
                >
                  {t.classWord} {activeSyllabus.grade} {t.booksCta}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade(activeSyllabus.grade);
                    onNavigate('homework');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  {t.navHomeworkDoubts}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade(activeSyllabus.grade);
                    onNavigate('quizzes');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  {t.navQuizzes}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onSelectGrade(activeSyllabus.grade);
                    onNavigate('questions');
                  }}
                  className="px-4 py-2 text-xs font-semibold bg-slate-100 text-slate-800 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
                >
                  {t.navPractice}
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {visibleSubjectUnits.map((unit) => (
                <div
                  key={unit.subject}
                  className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 space-y-2 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-blue-700">
                        {t.subjectNames[unit.subject]}
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGrade(activeSyllabus.grade);
                          onSelectSubject(unit.subject);
                          onNavigate('books');
                        }}
                        className="text-[11px] font-semibold text-slate-600 hover:text-blue-700 transition-colors whitespace-nowrap"
                      >
                        {t.booksCta} →
                      </button>
                    </div>
                    <ul className="space-y-1.5">
                      {unit.chapters.map((chapter, idx) => (
                        <li
                          key={chapter}
                          className="text-xs text-slate-800 leading-snug"
                        >
                          <span className="font-mono text-slate-500 mr-1.5 tabular-nums">
                            0{idx + 1}.
                          </span>
                          <span className="font-medium">{chapter}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

