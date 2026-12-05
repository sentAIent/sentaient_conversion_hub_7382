import {
  getCurriculumTrack,
  getNextRecommendedLesson,
  loadTrackProgress,
  type SupportedLangPairCode,
} from './language-curriculum';
import { getDueSrsCards, upsertSrsCard } from './language-immersion';

export interface AcademicLexiconItem {
  term: string;
  phonetic: string;
  meaningVi: string;
  collocationExample: string;
}

export const BAND_7_ACADEMIC_LEXICON: AcademicLexiconItem[] = [
  {
    term: 'mitigate',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
    meaningVi: 'giảm thiểu (rủi ro / tác động)',
    collocationExample: 'Targeted policy measures can mitigate economic volatility.',
  },
  {
    term: 'unprecedented',
    phonetic: '/ʌnˈpres.ɪ.den.tɪd/',
    meaningVi: 'chưa từng có tiền lệ',
    collocationExample: 'Remote collaboration has grown at an unprecedented rate.',
  },
  {
    term: 'exacerbate',
    phonetic: '/ɪɡˈzæs.ər.beɪt/',
    meaningVi: 'làm trầm trọng thêm',
    collocationExample: 'Ignoring infrastructure maintenance will exacerbate congestion.',
  },
  {
    term: 'indispensable',
    phonetic: '/ˌɪn.dɪˈspen.sə.bəl/',
    meaningVi: 'không thể thiếu',
    collocationExample: 'Consistent speaking practice is indispensable for Band 7.0 fluency.',
  },
  {
    term: 'predominantly',
    phonetic: '/prɪˈdɒm.ɪ.nənt.li/',
    meaningVi: 'chủ yếu, phần lớn',
    collocationExample: 'Urban growth was predominantly driven by technology exports.',
  },
  {
    term: 'corroborate',
    phonetic: '/kəˈrɒb.ə.reɪt/',
    meaningVi: 'củng cố, xác nhận bằng chứng',
    collocationExample: 'Longitudinal studies corroborate the benefits of spaced repetition.',
  },
];

export interface DailyStudyStep {
  stepNumber: 1 | 2 | 3;
  title: string;
  minutes: number;
  detail: string;
  actionTab: 'srs' | 'path' | 'ielts';
}

export function buildDailyStudyPlan(params: {
  nativeLang: SupportedLangPairCode;
  targetLang: SupportedLangPairCode;
}): { steps: DailyStudyStep[]; totalMinutes: number; dueCount: number } {
  const track = getCurriculumTrack(params.nativeLang, params.targetLang);
  const progress = track ? loadTrackProgress(track.id) : null;
  const nextLesson = track ? getNextRecommendedLesson(track.id) : null;
  const dueCount = getDueSrsCards(params.targetLang).length;

  const steps: DailyStudyStep[] = [
    {
      stepNumber: 1,
      title: `SRS Recall (${dueCount} due cards)`,
      minutes: 4,
      detail: dueCount > 0 ? 'Clear overdue vocabulary & missed-ending cards.' : 'Seed Band 7.0 Academic Word List cards.',
      actionTab: 'srs',
    },
    {
      stepNumber: 2,
      title: nextLesson ? `Path: ${nextLesson.title}` : 'Contrastive Path Drill',
      minutes: 6,
      detail: `Current XP: ${progress?.xp || 0} (CEFR ${progress?.estimatedCefr || 'A1'}). Focus on L1→L2 transfer traps.`,
      actionTab: 'path',
    },
    {
      stepNumber: 3,
      title: 'IELTS / Spoken Roleplay Sprint',
      minutes: 5,
      detail: 'Complete one timed Speaking/Listening or Story comprehension sprint.',
      actionTab: 'ielts',
    },
  ];

  return { steps, totalMinutes: 15, dueCount };
}

export function seedBand7LexiconIntoSrs(languageCode = 'en'): number {
  let count = 0;
  for (const item of BAND_7_ACADEMIC_LEXICON) {
    upsertSrsCard({
      languageCode,
      term: item.term,
      phonetic: item.phonetic,
      translation: item.meaningVi,
    });
    count += 1;
  }
  return count;
}
