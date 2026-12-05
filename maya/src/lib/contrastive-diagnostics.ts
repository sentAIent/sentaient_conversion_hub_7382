import {
  classifyVietnameseLearnerError,
  type ViEnDiagnosticIssue,
  type ViEnDiagnosticResult,
} from './vi-to-en-tutor';

export interface ContrastiveIssue {
  category: string;
  matchedText: string;
  suggestion: string;
  explanation: string;
}

export interface ContrastiveDiagnosticResult {
  trackId: string;
  isClean: boolean;
  issues: ContrastiveIssue[];
  correctedSentence: string;
  summary: string;
}

function fromViEn(res: ViEnDiagnosticResult): ContrastiveDiagnosticResult {
  return {
    trackId: 'vi->en',
    isClean: res.isClean,
    issues: res.issues.map((i: ViEnDiagnosticIssue) => ({
      category: i.category,
      matchedText: i.matchedText,
      suggestion: i.suggestion,
      explanation: i.explanationVi,
    })),
    correctedSentence: res.correctedSentence,
    summary: res.encouragementVi,
  };
}

/**
 * Diagnoses L1->L2 contrastive interference errors across all supported bidirectional tracks.
 */
export function diagnoseContrastiveError(
  trackId: string,
  sentence: string
): ContrastiveDiagnosticResult {
  const input = (sentence || '').trim();
  if (trackId === 'vi->en') {
    return fromViEn(classifyVietnameseLearnerError(input));
  }

  const issues: ContrastiveIssue[] = [];
  let corrected = input;

  if (trackId === 'en->vi') {
    const missingClassifier = corrected.match(/\b(hai|ba|bốn|năm|một)\s+(sách|mèo|chó|xe)\b/i);
    if (missingClassifier) {
      const clsMap: Record<string, string> = {
        sách: 'cuốn sách',
        mèo: 'con mèo',
        chó: 'con chó',
        xe: 'chiếc xe',
      };
      const fixed = `${missingClassifier[1]} ${clsMap[missingClassifier[2].toLowerCase()] || missingClassifier[2]}`;
      issues.push({
        category: 'missing_classifier',
        matchedText: missingClassifier[0],
        suggestion: fixed,
        explanation: `Vietnamese requires a classifier (cuốn/con/chiếc) between a number and noun "${missingClassifier[2]}".`,
      });
      corrected = corrected.replace(missingClassifier[0], fixed);
    }
    if (/\b(bạn khỏe không)\b/i.test(corrected) && !/\b(anh|chị|em)\b/i.test(corrected)) {
      issues.push({
        category: 'kinship_pronoun',
        matchedText: 'bạn',
        suggestion: 'anh / chị / em',
        explanation: 'Use age/relationship pronouns (anh, chị, em) instead of generic "bạn" for natural politeness.',
      });
    }
  } else if (trackId === 'zh->en') {
    if (/\bvery like\b/i.test(corrected)) {
      issues.push({
        category: 'adverb_verb_collocation',
        matchedText: 'very like',
        suggestion: 'really like',
        explanation: '中文“非常喜欢”在英文中应说 "really like" 或 "like ... very much"，不能用 "very" 直接修饰动词 "like"。',
      });
      corrected = corrected.replace(/\bvery like\b/gi, 'really like');
    }
    const placeTime = corrected.match(/\btomorrow\s+at\s+the\s+office\s+I\s+will\s+see\s+you\b/i);
    if (placeTime) {
      issues.push({
        category: 'word_order',
        matchedText: placeTime[0],
        suggestion: 'I will see you at the office tomorrow',
        explanation: '英语主句中通常先主语和动词，再放地点（at the office），最后放时间（tomorrow）。',
      });
      corrected = 'I will see you at the office tomorrow.';
    }
    const missingArt = corrected.match(/\b(have|need|buy)\s+(book|meeting|question|laptop)\b/i);
    if (missingArt) {
      const fixed = `${missingArt[1]} a ${missingArt[2]}`;
      issues.push({
        category: 'missing_article',
        matchedText: missingArt[0],
        suggestion: fixed,
        explanation: `可数名词单数 "${missingArt[2]}" 前需要加不定冠词 "a/an"。`,
      });
      corrected = corrected.replace(missingArt[0], fixed);
    }
  } else if (trackId === 'es->en') {
    if (/^\s*is raining\b/i.test(corrected)) {
      issues.push({
        category: 'dropped_subject',
        matchedText: 'Is raining',
        suggestion: 'It is raining',
        explanation: 'En inglés nunca se omite el sujeto: usa siempre el pronombre "It" en expresiones de clima.',
      });
      corrected = corrected.replace(/^\s*is raining\b/i, 'It is raining');
    }
    const ageMatch = corrected.match(/\bI have (\d+) years\b/i);
    if (ageMatch) {
      const fixed = `I am ${ageMatch[1]} years old`;
      issues.push({
        category: 'tener_vs_be',
        matchedText: ageMatch[0],
        suggestion: fixed,
        explanation: 'En inglés la edad se expresa con "to be" ("I am ... years old"), no con "have".',
      });
      corrected = corrected.replace(ageMatch[0], fixed);
    }
    if (/\bmake a question\b/i.test(corrected)) {
      issues.push({
        category: 'make_vs_ask',
        matchedText: 'make a question',
        suggestion: 'ask a question',
        explanation: 'En inglés se dice "ask a question", no "make a question" (hacer una pregunta).',
      });
      corrected = corrected.replace(/\bmake a question\b/gi, 'ask a question');
    }
  } else if (trackId === 'it->en') {
    if (/\bI am agree\b/i.test(corrected)) {
      issues.push({
        category: 'copula_with_verb',
        matchedText: 'I am agree',
        suggestion: 'I agree',
        explanation: '"Agree" è già un verbo: non aggiungere "am" davanti (si dice "I agree", non "I am agree").',
      });
      corrected = corrected.replace(/\bI am agree\b/gi, 'I agree');
    }
    if (/\bmake a photo\b/i.test(corrected)) {
      issues.push({
        category: 'collocation',
        matchedText: 'make a photo',
        suggestion: 'take a photo',
        explanation: 'In inglese si dice "take a photo", non "make a photo" (fare una foto).',
      });
      corrected = corrected.replace(/\bmake a photo\b/gi, 'take a photo');
    }
  } else if (trackId === 'de->en') {
    if (/\b(today|tomorrow)\s+(work|go|buy)\s+I\b/i.test(corrected)) {
      const m = corrected.match(/\b(today|tomorrow)\s+(work|go|buy)\s+I\b/i)!;
      const fixed = `${m[1]} I ${m[2]}`;
      issues.push({
        category: 'v2_inversion_transfer',
        matchedText: m[0],
        suggestion: fixed,
        explanation: 'Im Englischen bleibt nach einem Zeitadverb die Reihenfolge Subjekt + Verb ("Today I work"), keine V2-Inversion.',
      });
      corrected = corrected.replace(m[0], fixed);
    }
    if (/\bI become a coffee\b/i.test(corrected)) {
      issues.push({
        category: 'false_friend',
        matchedText: 'I become a coffee',
        suggestion: 'I will get a coffee',
        explanation: '"Become" bedeutet "werden", nicht "bekommen"! Für bestellen/erhalten nutzt man "get" oder "have".',
      });
      corrected = corrected.replace(/\bI become a coffee\b/gi, 'I will get a coffee');
    }
  } else if (trackId === 'ru->en') {
    if (/^\s*I\s+(in|at)\s+(office|home)\b/i.test(corrected)) {
      const m = corrected.match(/^\s*I\s+(in|at)\s+(office|home)\b/i)!;
      const fixed = m[2].toLowerCase() === 'office' ? 'I am at the office' : 'I am at home';
      issues.push({
        category: 'missing_copula_and_article',
        matchedText: m[0],
        suggestion: fixed,
        explanation: 'В английском обязателен глагол-связка "am" и артикль "the" перед "office".',
      });
      corrected = corrected.replace(m[0], fixed);
    }
  } else if (trackId === 'en->es') {
    if (/\bsoy en\b/i.test(corrected)) {
      issues.push({
        category: 'ser_vs_estar',
        matchedText: 'soy en',
        suggestion: 'estoy en',
        explanation: 'Use "estar" (estoy) for physical location, not "ser" (soy).',
      });
      corrected = corrected.replace(/\bsoy en\b/gi, 'estoy en');
    }
  } else if (trackId === 'en->de') {
    if (/\bmorgen ich kaufe\b/i.test(corrected)) {
      issues.push({
        category: 'v2_word_order',
        matchedText: 'Morgen ich kaufe',
        suggestion: 'Morgen kaufe ich',
        explanation: 'In German main clauses, the conjugated verb must stay in position 2 ("Morgen kaufe ich...").',
      });
      corrected = corrected.replace(/\bmorgen ich kaufe\b/gi, 'Morgen kaufe ich');
    }
  } else if (trackId === 'fr->en') {
    if (/\bI am agree\b/i.test(corrected)) {
      issues.push({
        category: 'copula_with_verb',
        matchedText: 'I am agree',
        suggestion: 'I agree',
        explanation: 'En anglais, "agree" est un verbe : ne dites pas "I am agree".',
      });
      corrected = corrected.replace(/\bI am agree\b/gi, 'I agree');
    }
    const frAge = corrected.match(/\bI have (\d+) years\b/i);
    if (frAge) {
      const fixed = `I am ${frAge[1]} years old`;
      issues.push({
        category: 'avoir_vs_be',
        matchedText: frAge[0],
        suggestion: fixed,
        explanation: 'En anglais, l’âge se dit avec "to be" ("I am ... years old"), jamais avec "have".',
      });
      corrected = corrected.replace(frAge[0], fixed);
    }
  } else if (trackId === 'en->fr') {
    const enAge = corrected.match(/\bje suis (\d+) ans\b/i);
    if (enAge) {
      const fixed = `j’ai ${enAge[1]} ans`;
      issues.push({
        category: 'be_vs_avoir',
        matchedText: enAge[0],
        suggestion: fixed,
        explanation: 'French uses "avoir" ("j’ai ... ans") for age, never "être" ("je suis").',
      });
      corrected = corrected.replace(enAge[0], fixed);
    }
  } else if (trackId === 'ja->en') {
    const jaArt = corrected.match(/\b(have|need|buy)\s+(laptop|book|meeting|question)\b/i);
    if (jaArt) {
      const fixed = `${jaArt[1]} a ${jaArt[2]}`;
      issues.push({
        category: 'missing_article',
        matchedText: jaArt[0],
        suggestion: fixed,
        explanation: `数えられる単数名詞 "${jaArt[2]}" の前には冠詞 "a/an" が必要です。`,
      });
      corrected = corrected.replace(jaArt[0], fixed);
    }
  } else if (trackId === 'en->ja') {
    if (/明日\s*東京\s*行きます/.test(corrected)) {
      issues.push({
        category: 'missing_particle',
        matchedText: '東京 行きます',
        suggestion: '東京に行きます',
        explanation: 'Use the destination particle に (ni) after 東京 before the motion verb 行きます.',
      });
      corrected = corrected.replace(/東京\s*行きます/g, '東京に行きます');
    }
  } else if (trackId === 'ko->en') {
    if (/^\s*is raining\b/i.test(corrected)) {
      issues.push({
        category: 'dropped_subject',
        matchedText: 'is raining',
        suggestion: 'It is raining',
        explanation: '영어에서는 날씨를 말할 때도 반드시 가주어 "It"을 써야 합니다.',
      });
      corrected = corrected.replace(/^\s*is raining\b/i, 'It is raining');
    }
    const koNum = corrected.match(/\b(two|three|four|five)\s+(book|meeting|laptop|friend)\b/i);
    if (koNum) {
      const fixed = `${koNum[1]} ${koNum[2]}s`;
      issues.push({
        category: 'missing_plural',
        matchedText: koNum[0],
        suggestion: fixed,
        explanation: `영어에서는 숫자(${koNum[1]}) 뒤의 가산명사에 복수형 "-s"를 붙여야 합니다.`,
      });
      corrected = corrected.replace(koNum[0], fixed);
    }
  } else if (trackId === 'en->ko') {
    if (/한국어\s+공부하고/.test(corrected)) {
      issues.push({
        category: 'missing_object_particle',
        matchedText: '한국어 공부하고',
        suggestion: '한국어를 공부하고',
        explanation: 'Attach object marker -를 to vowel-ending nouns ("한국어를") before transitive verbs.',
      });
      corrected = corrected.replace(/한국어\s+공부하고/g, '한국어를 공부하고');
    }
  } else if (trackId === 'pt->en') {
    if (/\bhave a meeting\b/i.test(corrected) && /^\s*have a meeting\b/i.test(corrected)) {
      issues.push({
        category: 'existential_have_vs_there_is',
        matchedText: 'Have a meeting',
        suggestion: 'There is a meeting',
        explanation: 'Em inglês, para dizer que algo existe/acontece, use "There is", não "Have".',
      });
      corrected = corrected.replace(/^\s*have a meeting\b/i, 'There is a meeting');
    }
  } else if (trackId === 'en->pt') {
    if (/\bestou em o\b/i.test(corrected)) {
      issues.push({
        category: 'missing_contraction',
        matchedText: 'em o',
        suggestion: 'no',
        explanation: 'Always contract "em + o" into "no" in Portuguese.',
      });
      corrected = corrected.replace(/\bem o\b/gi, 'no');
    }
  } else if (trackId === 'ar->en') {
    if (/^\s*I\s+(in|at)\s+(office|home)\b/i.test(corrected)) {
      const m = corrected.match(/^\s*I\s+(in|at)\s+(office|home)\b/i)!;
      const fixed = m[2].toLowerCase() === 'office' ? 'I am at the office' : 'I am at home';
      issues.push({
        category: 'missing_copula_and_article',
        matchedText: m[0],
        suggestion: fixed,
        explanation: 'في الإنجليزية يجب استخدام فعل الكينونة "am" وأداة التعريف "the" قبل "office".',
      });
      corrected = corrected.replace(m[0], fixed);
    }
  } else if (trackId === 'hi->en') {
    if (/\bI am understanding\b/i.test(corrected)) {
      issues.push({
        category: 'stative_progressive',
        matchedText: 'I am understanding',
        suggestion: 'I understand',
        explanation: '"Understand" एक stative verb है — इसे "I understand" कहें, "I am understanding" नहीं।',
      });
      corrected = corrected.replace(/\bI am understanding\b/gi, 'I understand');
    }
  }

  return {
    trackId,
    isClean: issues.length === 0,
    issues,
    correctedSentence: corrected,
    summary:
      issues.length === 0
        ? 'Clean contrastive check — natural phrasing!'
        : `Found ${issues.length} L1→L2 transfer issue(s) with targeted corrections.`,
  };
}
