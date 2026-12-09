import type { GradeBand, SubjectFilter } from '../types/school';
import { ALL_SUBJECTS, getBandLabel } from '../data/curriculumData';
import {
  LANGUAGE_OPTIONS,
  type AppLanguage,
  type TranslationBundle,
} from '../i18n/translations';

interface GradeFilterBarProps {
  selectedBand: GradeBand;
  selectedGrade: number | null;
  selectedSubject: SubjectFilter;
  onSelectBand: (band: GradeBand) => void;
  onSelectGrade: (grade: number | null) => void;
  onSelectSubject: (subject: SubjectFilter) => void;
  language: AppLanguage;
  onSelectLanguage: (lang: AppLanguage) => void;
  t: TranslationBundle;
}

export function GradeFilterBar({
  selectedBand,
  selectedGrade,
  selectedSubject,
  onSelectBand,
  onSelectGrade,
  onSelectSubject,
  language,
  onSelectLanguage,
  t,
}: GradeFilterBarProps) {
  const bands: { id: GradeBand; label: string }[] = [
    { id: 'all', label: t.allClasses },
    { id: 'primary', label: t.classes1to4 },
    { id: 'middle', label: t.classes5to8 },
    { id: 'senior', label: t.classes9to12 },
  ];

  return (
    <div className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1 whitespace-nowrap">
            {t.filterByLevel}
          </span>
          <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {bands.map((band) => {
              const active = selectedBand === band.id && selectedGrade === null;
              return (
                <button
                  key={band.id}
                  type="button"
                  onClick={() => {
                    onSelectBand(band.id);
                    onSelectGrade(null);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {band.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <label
              htmlFor="exact-class-select"
              className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0"
            >
              {t.specificClass}
            </label>
            <select
              id="exact-class-select"
              value={selectedGrade ?? ''}
              onChange={(e) => {
                const val = e.target.value;
                onSelectGrade(val ? Number(val) : null);
              }}
              className="text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700 tabular-nums"
            >
              <option value="">{getBandLabel(selectedBand)}</option>
              {Array.from({ length: 12 }, (_, idx) => idx + 1).map((g) => (
                <option key={g} value={g}>
                  {t.classWord} {g}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="app-subject-select"
              className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0"
            >
              {t.subjectLabel}
            </label>
            <select
              id="app-subject-select"
              value={selectedSubject}
              onChange={(e) => onSelectSubject(e.target.value as SubjectFilter)}
              className="text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="all">{t.allSubjects}</option>
              {ALL_SUBJECTS.map((subj) => (
                <option key={subj} value={subj}>
                  {t.subjectNames[subj]}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="app-language-select"
              className="text-xs font-medium text-slate-500 whitespace-nowrap shrink-0"
            >
              {t.languageLabel}
            </label>
            <select
              id="app-language-select"
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as AppLanguage)}
              className="text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.englishLabel})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}

