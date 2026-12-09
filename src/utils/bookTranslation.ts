import type { AppLanguage } from '../i18n/translations';
import type { BookChapter, BookExerciseQA } from '../types/school';

export interface TranslatedChapterPayload {
  bookTitle: string;
  subtitle: string;
  title: string;
  summary: string;
  keyConcepts: string[];
  formulasOrRules: string[];
  exercises: BookExerciseQA[];
}

const MEMORY_CACHE = new Map<string, TranslatedChapterPayload>();

function getStorageKey(chapterId: string, lang: AppLanguage): string {
  return `swastik_book_tx_v1_${chapterId}_${lang}`;
}

export function getCachedBookTranslation(
  chapterId: string,
  lang: AppLanguage
): TranslatedChapterPayload | null {
  const cacheKey = `${chapterId}:${lang}`;
  const inMem = MEMORY_CACHE.get(cacheKey);
  if (inMem) return inMem;

  try {
    const raw = window.localStorage.getItem(getStorageKey(chapterId, lang));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TranslatedChapterPayload;
    if (
      parsed &&
      typeof parsed.title === 'string' &&
      typeof parsed.summary === 'string' &&
      Array.isArray(parsed.exercises)
    ) {
      MEMORY_CACHE.set(cacheKey, parsed);
      return parsed;
    }
  } catch {
    // Ignore storage/parse errors
  }
  return null;
}

export async function translateBookChapter(params: {
  languageCode: AppLanguage;
  boardLabel: string;
  grade: number;
  subject: string;
  bookTitle: string;
  subtitle: string;
  chapter: BookChapter;
}): Promise<TranslatedChapterPayload> {
  const { languageCode, chapter } = params;
  const cached = getCachedBookTranslation(chapter.id, languageCode);
  if (cached) return cached;

  const response = await fetch('/api/translate-book', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'SwastikSchool',
    },
    body: JSON.stringify({
      languageCode,
      boardLabel: params.boardLabel,
      grade: params.grade,
      subject: params.subject,
      bookTitle: params.bookTitle,
      subtitle: params.subtitle,
      chapter: {
        title: chapter.title,
        summary: chapter.summary,
        keyConcepts: chapter.keyConcepts,
        formulasOrRules: chapter.formulasOrRules,
        exercises: chapter.exercises,
      },
    }),
  });

  const data = (await response.json()) as {
    translation?: TranslatedChapterPayload;
    error?: string;
  };

  if (!response.ok || !data.translation) {
    throw new Error(data.error || 'Could not translate this chapter right now.');
  }

  const normalized: TranslatedChapterPayload = {
    bookTitle: data.translation.bookTitle || params.bookTitle,
    subtitle: data.translation.subtitle || params.subtitle,
    title: data.translation.title || chapter.title,
    summary: data.translation.summary || chapter.summary,
    keyConcepts:
      Array.isArray(data.translation.keyConcepts) &&
      data.translation.keyConcepts.length > 0
        ? data.translation.keyConcepts
        : chapter.keyConcepts,
    formulasOrRules:
      Array.isArray(data.translation.formulasOrRules) &&
      data.translation.formulasOrRules.length > 0
        ? data.translation.formulasOrRules
        : chapter.formulasOrRules,
    exercises:
      Array.isArray(data.translation.exercises) &&
      data.translation.exercises.length > 0
        ? data.translation.exercises.map((ex, idx) => ({
            id: chapter.exercises[idx]?.id || ex.id,
            questionNumber:
              chapter.exercises[idx]?.questionNumber || ex.questionNumber,
            question: ex.question || chapter.exercises[idx]?.question || '',
            hint: ex.hint || chapter.exercises[idx]?.hint || '',
            stepByStepAnswer:
              Array.isArray(ex.stepByStepAnswer) && ex.stepByStepAnswer.length > 0
                ? ex.stepByStepAnswer
                : chapter.exercises[idx]?.stepByStepAnswer || [],
            finalAnswer:
              ex.finalAnswer || chapter.exercises[idx]?.finalAnswer || '',
          }))
        : chapter.exercises,
  };

  const cacheKey = `${chapter.id}:${languageCode}`;
  MEMORY_CACHE.set(cacheKey, normalized);
  try {
    window.localStorage.setItem(
      getStorageKey(chapter.id, languageCode),
      JSON.stringify(normalized)
    );
  } catch {
    // Ignore storage quota errors
  }

  return normalized;
}
