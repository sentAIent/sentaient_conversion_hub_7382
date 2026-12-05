/**
 * Specialized Adaptive Tutor Engine for Vietnamese Speakers Learning English (vi -> en).
 * Targets L1->L2 contrastive interference, final consonant release (/s, t, d, k, θ, ʃ/),
 * pitch/stress contour analysis, and CEFR A1-C1 Vietnamese-explained lessons.
 */

import type { CurriculumUnit } from './language-curriculum';

export type ViEnErrorCategory =
  | 'missing_article'
  | 'missing_plural_or_ending'
  | 'missing_copula'
  | 'tense_marker_literal'
  | 'uncountable_plural'
  | 'preposition_transfer';

export interface ViEnDiagnosticIssue {
  category: ViEnErrorCategory;
  matchedText: string;
  suggestion: string;
  explanationVi: string;
}

export interface ViEnDiagnosticResult {
  isClean: boolean;
  issues: ViEnDiagnosticIssue[];
  correctedSentence: string;
  encouragementVi: string;
}

export interface MinimalPairDrill {
  id: string;
  focusSound: string;
  ipaPair: string;
  wordA: string;
  wordB: string;
  ipaA: string;
  ipaB: string;
  viHint: string;
  exampleSentence: string;
}

export const VI_EN_MINIMAL_PAIRS: MinimalPairDrill[] = [
  {
    id: 'final-s-vs-zero',
    focusSound: 'Âm cuối /s/ & /z/ (Final -s)',
    ipaPair: '/∅/ vs /s, z/',
    wordA: 'book',
    wordB: 'books',
    ipaA: '/bʊk/',
    ipaB: '/bʊks/',
    viHint: 'Tiếng Việt không có /s/ ở cuối từ. Hãy xì nhẹ hơi gió /s/ ở cuối "books" để phân biệt số nhiều.',
    exampleSentence: 'I read three books every month.',
  },
  {
    id: 'th-voiceless-vs-t',
    focusSound: 'Âm /θ/ (th) vs /t/',
    ipaPair: '/θ/ vs /t/',
    wordA: 'think',
    wordB: 'tink',
    ipaA: '/θɪŋk/',
    ipaB: '/tɪŋk/',
    viHint: 'Đặt nhẹ đầu lưỡi giữa hai hàm răng và thổi hơi cho âm /θ/ trong "think", không bật lưỡi như chữ "t" tiếng Việt.',
    exampleSentence: 'I think this method works well.',
  },
  {
    id: 'sh-vs-s',
    focusSound: 'Âm /ʃ/ (sh) vs /s/',
    ipaPair: '/ʃ/ vs /s/',
    wordA: 'she',
    wordB: 'sea',
    ipaA: '/ʃiː/',
    ipaB: '/siː/',
    viHint: 'Chu nhẹ môi và đẩy hơi rộng lưỡi cho /ʃ/ ("she"), khác với âm /s/ dẹt môi ("sea").',
    exampleSentence: 'She works near the sea.',
  },
  {
    id: 'short-i-vs-long-ee',
    focusSound: 'Nguyên âm ngắn /ɪ/ vs dài /iː/',
    ipaPair: '/ɪ/ vs /iː/',
    wordA: 'ship',
    wordB: 'sheep',
    ipaA: '/ʃɪp/',
    ipaB: '/ʃiːp/',
    viHint: 'Âm /ɪ/ trong "ship" phát âm ngắn và thả lỏng miệng; âm /iː/ trong "sheep" kéo dài và căng khóe miệng.',
    exampleSentence: 'The ship carries fifty sheep.',
  },
  {
    id: 'final-ed-t-d',
    focusSound: 'Âm cuối quá khứ -ed (/t/, /d/)',
    ipaPair: '/∅/ vs /t, d/',
    wordA: 'work',
    wordB: 'worked',
    ipaA: '/wɜːrk/',
    ipaB: '/wɜːrkt/',
    viHint: 'Bật rõ âm /t/ ở cuối "worked" — đừng nuốt âm cuối khiến người nghe hiểu nhầm sang thì hiện tại.',
    exampleSentence: 'We worked late yesterday.',
  },
];

export const VI_EN_EXTENDED_UNITS: CurriculumUnit[] = [
  {
    id: 'vi-en-u3',
    unitNumber: 3,
    cefrLevel: 'B2',
    title: 'Thuyết phục, Phản biện & Giao tiếp Chuyên nghiệp',
    grammarFocus: 'Hedging, câu điều kiện loại 2/3 & phrasal verbs công sở',
    lessons: [
      {
        id: 'vi-en-u3-l1',
        title: 'Đàm phán lịch sự & Đưa ra giải pháp',
        kind: 'roleplay',
        xpReward: 40,
        exercises: [
          {
            id: 'ex-vi-en-u3-1',
            promptL1: 'Nói lịch sự: "Nếu chúng ta chốt phương án hôm nay, đội ngũ có thể triển khai vào thứ Hai."',
            targetL2: 'If we finalize the plan today, the team can launch on Monday.',
            phoneticGuide: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, ðə tiːm kæn lɔːntʃ ɒn ˈmʌn.deɪ',
            contrastiveTip:
              'Không dịch "triển khai" kèm giới từ thừa; "launch" đi trực tiếp với mốc thời gian "on Monday" (không dùng "in Monday").',
          },
        ],
      },
    ],
  },
  {
    id: 'vi-en-u4',
    unitNumber: 4,
    cefrLevel: 'C1',
    title: 'Ngữ điệu Tự nhiên & Thuyết trình Lãnh đạo',
    grammarFocus: 'Nhấn trọng âm câu (sentence stress), đảo ngữ & thành ngữ điều hành',
    lessons: [
      {
        id: 'vi-en-u4-l1',
        title: 'Tóm tắt chiến lược súc tích cho ban giám đốc',
        kind: 'story',
        xpReward: 50,
        exercises: [
          {
            id: 'ex-vi-en-u4-1',
            promptL1: 'Nói: "Điều quan trọng nhất là tốc độ phản hồi của hệ thống vẫn ổn định khi lưu lượng tăng gấp đôi."',
            targetL2: 'What matters most is that system latency stays consistent even when traffic doubles.',
            phoneticGuide: 'wʌt ˈmæt.ərz moʊst ɪz ðæt ˈsɪs.təm ˈleɪ.tən.si steɪz kənˈsɪs.tənt',
            contrastiveTip:
              'Dùng mệnh đề chẻ "What matters most is that..." để nhấn mạnh trọng tâm thay vì dịch từng chữ "The most important thing is...".',
          },
        ],
      },
    ],
  },
];

/**
 * Classifies common L1->L2 Vietnamese interference errors in an English learner's sentence
 * and provides corrected phrasing + explanations in Vietnamese.
 */
export function classifyVietnameseLearnerError(sentence: string): ViEnDiagnosticResult {
  const input = (sentence || '').trim();
  const issues: ViEnDiagnosticIssue[] = [];
  let corrected = input;

  // 1. Uncountable nouns wrongly pluralized (informations, advices, equipments)
  const uncountableMatch = corrected.match(/\b(informations|advices|equipments|furnitures|homeworks)\b/i);
  if (uncountableMatch) {
    const singular = uncountableMatch[1].slice(0, -1);
    issues.push({
      category: 'uncountable_plural',
      matchedText: uncountableMatch[1],
      suggestion: singular,
      explanationVi: `Danh từ "${singular}" trong tiếng Anh là danh từ không đếm được, không thêm "-s".`,
    });
    corrected = corrected.replace(new RegExp(`\\b${uncountableMatch[1]}\\b`, 'gi'), singular);
  }

  // 2. Literal preposition transfer (discuss about, married with, go to home)
  if (/\bdiscuss about\b/i.test(corrected)) {
    issues.push({
      category: 'preposition_transfer',
      matchedText: 'discuss about',
      suggestion: 'discuss',
      explanationVi: '"Discuss" đi trực tiếp với tân ngữ (không dùng "discuss about" như "thảo luận về").',
    });
    corrected = corrected.replace(/\bdiscuss about\b/gi, 'discuss');
  }
  if (/\bgo to home\b/i.test(corrected)) {
    issues.push({
      category: 'preposition_transfer',
      matchedText: 'go to home',
      suggestion: 'go home',
      explanationVi: '"Home" là trạng từ chỉ hướng nên nói "go home", không thêm "to".',
    });
    corrected = corrected.replace(/\bgo to home\b/gi, 'go home');
  }

  // 3. Missing plural -s after number > 1
  const pluralNumMatch = corrected.match(/\b(two|three|four|five|many|several)\s+(book|friend|day|hour|project|student)\b/i);
  if (pluralNumMatch) {
    const fixed = `${pluralNumMatch[1]} ${pluralNumMatch[2]}s`;
    issues.push({
      category: 'missing_plural_or_ending',
      matchedText: pluralNumMatch[0],
      suggestion: fixed,
      explanationVi: `Sau số lượng lớn hơn 1 ("${pluralNumMatch[1]}"), danh từ đếm được phải thêm "-s" và bật âm cuối /s/ hoặc /z/.`,
    });
    corrected = corrected.replace(pluralNumMatch[0], fixed);
  }

  // 4. Missing copula "is/am/are" before common adjectives (She very smart, I very happy)
  const copulaMatch = corrected.match(/\b(I|he|she|it|we|they)\s+(very|really|so)\s+(happy|tired|busy|smart|good|ready)\b/i);
  if (copulaMatch) {
    const subj = copulaMatch[1].toLowerCase();
    const copula = subj === 'i' ? 'am' : subj === 'we' || subj === 'they' ? 'are' : 'is';
    const fixed = `${copulaMatch[1]} ${copula} ${copulaMatch[2]} ${copulaMatch[3]}`;
    issues.push({
      category: 'missing_copula',
      matchedText: copulaMatch[0],
      suggestion: fixed,
      explanationVi: `Tiếng Anh bắt buộc có động từ to-be ("${copula}") trước tính từ, không nối trực tiếp như tiếng Việt.`,
    });
    corrected = corrected.replace(copulaMatch[0], fixed);
  }

  // 5. Missing article a/an before singular noun after have/want/need/buy
  const articleMatch = corrected.match(/\b(have|want|need|buy)\s+(book|laptop|car|question|meeting|coffee)\b/i);
  if (articleMatch) {
    const fixed = `${articleMatch[1]} a ${articleMatch[2]}`;
    issues.push({
      category: 'missing_article',
      matchedText: articleMatch[0],
      suggestion: fixed,
      explanationVi: `Danh từ đếm được số ít ("${articleMatch[2]}") cần mạo từ "a/an/the" đứng trước.`,
    });
    corrected = corrected.replace(articleMatch[0], fixed);
  }

  // 6. Literal tense marker (yesterday I work / I already go)
  const pastTimeMatch = corrected.match(/\byesterday\s+I\s+(work|go|finish|send)\b/i);
  if (pastTimeMatch) {
    const pastMap: Record<string, string> = {
      work: 'worked',
      go: 'went',
      finish: 'finished',
      send: 'sent',
    };
    const pastVerb = pastMap[pastTimeMatch[1].toLowerCase()] || `${pastTimeMatch[1]}ed`;
    const fixed = `yesterday I ${pastVerb}`;
    issues.push({
      category: 'tense_marker_literal',
      matchedText: pastTimeMatch[0],
      suggestion: fixed,
      explanationVi: `Khi có mốc quá khứ ("yesterday"), động từ phải chia quá khứ ("${pastVerb}") thay vì giữ nguyên thể.`,
    });
    corrected = corrected.replace(pastTimeMatch[0], fixed);
  }

  return {
    isClean: issues.length === 0,
    issues,
    correctedSentence: corrected,
    encouragementVi:
      issues.length === 0
        ? 'Tuyệt vời! Câu tiếng Anh của bạn rất tự nhiên và đúng ngữ pháp.'
        : `Đã phát hiện ${issues.length} điểm giao thoa tiếng Việt -> tiếng Anh. Xem gợi ý sửa bên dưới để nói chuẩn như người bản xứ!`,
  };
}

export interface AcousticVoiceMetrics {
  rmsEnergy: number; // 0..1
  highFreqConsonantRatio: number; // 0..1 (proxy for released /s, t, ʃ, θ/ endings)
  pitchContourHz: number; // estimated fundamental frequency or 0 if unvoiced
  finalConsonantDetected: boolean;
}

/**
 * Analyzes WebAudio time-domain & FFT frequency frames to detect whether
 * a Vietnamese learner actually released final unvoiced fricatives/stops (/s, t, ʃ, θ/)
 * and estimates fundamental pitch F0 via zero-crossing / autocorrelation.
 */
export function analyzeVoicePhonetics(
  timeDomainSamples: Float32Array,
  frequencyBins?: Uint8Array,
  sampleRate = 48000
): AcousticVoiceMetrics {
  let sumSq = 0;
  let zeroCrossings = 0;
  for (let i = 0; i < timeDomainSamples.length; i++) {
    const s = timeDomainSamples[i];
    sumSq += s * s;
    if (i > 0 && ((timeDomainSamples[i - 1] >= 0 && s < 0) || (timeDomainSamples[i - 1] < 0 && s >= 0))) {
      zeroCrossings++;
    }
  }

  const rmsEnergy = timeDomainSamples.length > 0 ? Math.sqrt(sumSq / timeDomainSamples.length) : 0;
  const durationSec = timeDomainSamples.length / sampleRate;
  const estHz = durationSec > 0 ? Math.round(zeroCrossings / (2 * durationSec)) : 0;
  const pitchContourHz = estHz >= 75 && estHz <= 420 ? estHz : 0;

  let highFreqConsonantRatio = 0;
  if (frequencyBins && frequencyBins.length > 4) {
    const splitIdx = Math.floor(frequencyBins.length * 0.45);
    let lowSum = 0;
    let highSum = 0;
    for (let i = 0; i < frequencyBins.length; i++) {
      if (i < splitIdx) lowSum += frequencyBins[i];
      else highSum += frequencyBins[i];
    }
    const total = lowSum + highSum;
    highFreqConsonantRatio = total > 0 ? Number((highSum / total).toFixed(3)) : 0;
  }

  return {
    rmsEnergy: Number(rmsEnergy.toFixed(4)),
    highFreqConsonantRatio,
    pitchContourHz,
    finalConsonantDetected: highFreqConsonantRatio >= 0.28 || (rmsEnergy > 0.02 && zeroCrossings > timeDomainSamples.length * 0.12),
  };
}
