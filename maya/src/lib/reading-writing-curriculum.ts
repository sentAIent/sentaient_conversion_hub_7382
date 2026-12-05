/**
 * Comprehensive Reading & Writing Teaching Curriculum (A1 -> C1 / IELTS Band 7.0+)
 * Covers explicit Reading comprehension strategies, Academic/Professional Writing craft,
 * and structural essay diagnostics (cohesion, PEEL paragraphs, concession, sentence variety).
 */

import type { CEFRLevel } from './language-immersion';

export interface ReadingStrategyLesson {
  id: string;
  level: CEFRLevel;
  strategyName: string;
  keyRule: string;
  miniPassage: string;
  question: string;
  options: string[];
  correctIndex: number;
  distractorExplanation: string;
}

export const READING_STRATEGY_LESSONS: ReadingStrategyLesson[] = [
  {
    id: 'rw-read-1',
    level: 'A2',
    strategyName: 'Scanning for Exact Numbers & Dates',
    keyRule: 'Do not read every word. Anchor on numbers, proper nouns, or units first, then verify the surrounding clause.',
    miniPassage:
      'Built in 1998, the North Bridge originally carried 12,000 vehicles daily. After a 2016 expansion added two lanes, capacity rose to 28,500 vehicles, though bus ridership fell by 8%.',
    question: 'What was the daily vehicle capacity after the 2016 expansion?',
    options: ['12,000', '20,160', '28,500'],
    correctIndex: 2,
    distractorExplanation: '12,000 was the 1998 baseline; 28,500 is the post-2016 capacity.',
  },
  {
    id: 'rw-read-2',
    level: 'B1',
    strategyName: 'Paraphrase & Synonym Mapping',
    keyRule: 'IELTS Reading questions almost always paraphrase key concepts in the passage rather than repeating identical words.',
    miniPassage:
      'Municipal planners increasingly favor permeable pavements because they absorb sudden downpours and prevent storm drains from overflowing.',
    question: 'Why are permeable pavements preferred by city planners?',
    options: [
      'They reduce construction expenses.',
      'They mitigate flood risk during heavy rainfall.',
      'They last twice as long as asphalt.',
    ],
    correctIndex: 1,
    distractorExplanation: '"Absorb sudden downpours and prevent storm drains from overflowing" paraphrases mitigating flood risk.',
  },
  {
    id: 'rw-read-3',
    level: 'B2',
    strategyName: 'True / False / Not Given Logic',
    keyRule: 'FALSE means the passage explicitly contradicts the statement. NOT GIVEN means no evidence confirms or denies it.',
    miniPassage:
      'While early solar panels converted under 6% of sunlight into electricity, modern commercial cells routinely exceed 22% efficiency.',
    question: 'Modern commercial solar cells are cheaper to manufacture than 1950s panels.',
    options: ['TRUE', 'FALSE', 'NOT GIVEN'],
    correctIndex: 2,
    distractorExplanation: 'The passage discusses conversion efficiency (6% vs 22%), not manufacturing cost.',
  },
  {
    id: 'rw-read-4',
    level: 'B2',
    strategyName: 'Skimming for Paragraph Heading (Topic Sentence)',
    keyRule: 'Read the first and last sentences of a paragraph first to identify its central controlling idea.',
    miniPassage:
      'Vertical farms eliminate seasonal weather risk by growing greens indoors under tuned LEDs. Yet high electricity bills for climate control still limit which crops are profitable. Until energy costs drop, staple grains will remain field-grown.',
    question: 'Best heading for this paragraph:',
    options: [
      'The history of outdoor grain harvesting',
      'Economic constraints on indoor agriculture',
      'Consumer taste tests of LED-grown lettuce',
    ],
    correctIndex: 1,
    distractorExplanation: 'The pivot ("Yet high electricity bills... limit which crops are profitable") centers on economic constraints.',
  },
  {
    id: 'rw-read-5',
    level: 'C1',
    strategyName: 'Writer Claims, Hedging & Inference',
    keyRule: 'Pay attention to modal/hedging verbs ("suggests", "may", "rarely") — absolute claims like "always" or "proves" are usually traps.',
    miniPassage:
      'Preliminary trials indicate that short afternoon naps may improve declarative memory recall, though long-term clinical consensus remains elusive.',
    question: 'What does the author conclude about afternoon naps?',
    options: [
      'They definitively cure memory decline.',
      'Early evidence is promising but not yet conclusive.',
      'They have no measurable effect on recall.',
    ],
    correctIndex: 1,
    distractorExplanation: '"Preliminary trials indicate... may improve... remains elusive" signals cautious, non-conclusive evidence.',
  },
];

export interface WritingCraftLesson {
  id: string;
  level: CEFRLevel;
  craftTopic: string;
  ruleExplanation: string;
  weakExample: string;
  band7Example: string;
  drillPrompt: string;
  requiredSignals: string[];
}

export const WRITING_CRAFT_LESSONS: WritingCraftLesson[] = [
  {
    id: 'rw-write-1',
    level: 'B1',
    craftTopic: 'Task 1 Overview Statement (No Raw Numbers)',
    ruleExplanation:
      'Band 7.0 Task 1 requires a clear Overview paragraph summarizing the biggest overall trends without listing every individual data point.',
    weakExample: 'Listening was 4.5 and became 7.5. Reading was 4.5 and became 7.0. Writing was 4.0 and became 7.0.',
    band7Example:
      'Overall, all four skills recorded substantial gains over the 12-month period, with Listening achieving the highest final band score while Speaking and Writing started from the lowest baseline.',
    drillPrompt: 'Rewrite a 1-sentence Task 1 overview summarizing an upward trend across all skills without citing raw numbers.',
    requiredSignals: ['overall', 'gain', 'increase', 'higher', 'all', 'trend', 'growth', 'highest', 'lowest'],
  },
  {
    id: 'rw-write-2',
    level: 'B2',
    craftTopic: 'PEEL Paragraph Architecture (Point–Explain–Example–Link)',
    ruleExplanation:
      'Every Task 2 body paragraph should make 1 clear Point, Explain the mechanism, give a concrete Example, and Link back to the thesis.',
    weakExample: 'AI is good for learning because students like it. Many people use apps every day.',
    band7Example:
      'Adaptive AI tutors accelerate vocabulary retention by scheduling reviews precisely before memory decay occurs. For instance, spaced-repetition prompts target the exact grammar patterns a learner misses in speech, which directly translates into higher exam accuracy.',
    drillPrompt: 'Write a 2-sentence PEEL mini-paragraph using "for instance" or "for example" and a causal linker ("because", "which", or "therefore").',
    requiredSignals: ['for instance', 'for example', 'because', 'which', 'therefore', 'consequently'],
  },
  {
    id: 'rw-write-3',
    level: 'B2',
    craftTopic: 'Concession & Counter-Argument Framing',
    ruleExplanation:
      'Demonstrating nuanced balance ("Admittedly... Nevertheless...") boosts both Coherence & Lexical Resource toward Band 7.0–8.0.',
    weakExample: 'Some people say teachers are better. I think AI is better.',
    band7Example:
      'Admittedly, human instructors provide irreplaceable emotional encouragement; nevertheless, AI companions offer round-the-clock speaking practice that crowded classrooms cannot match.',
    drillPrompt: 'Combine "AI is convenient" and "human feedback is valuable" into one balanced sentence using "Admittedly" / "Although" + "nevertheless" / "yet".',
    requiredSignals: ['admittedly', 'although', 'while', 'nevertheless', 'nonetheless', 'however', 'yet'],
  },
  {
    id: 'rw-write-4',
    level: 'C1',
    craftTopic: 'Complex Clauses & Nominalization',
    ruleExplanation:
      'Mix short punchy topic sentences with complex subordination ("Although...", "whereby...", participle clauses) and noun phrases.',
    weakExample: 'People use cars too much. This makes the air dirty. Governments should stop this.',
    band7Example:
      'Excessive reliance on private vehicles exacerbates urban air pollution, prompting municipalities to invest in electrified public transit.',
    drillPrompt: 'Upgrade "People use cars too much so air gets dirty" using a noun phrase ("reliance", "emissions", "pollution", "congestion") and a relative/participle clause.',
    requiredSignals: ['reliance', 'emissions', 'pollution', 'congestion', 'which', 'prompting', 'causing', 'leading'],
  },
];

export interface WritingCraftAnalysis {
  wordCount: number;
  paragraphCount: number;
  sentenceCount: number;
  avgWordsPerSentence: number;
  hasCohesiveDevices: boolean;
  hasComplexSubordination: boolean;
  hasConcessionFraming: boolean;
  strengths: string[];
  actionableFixes: string[];
}

export function analyzeWritingCraft(essay: string): WritingCraftAnalysis {
  const text = (essay || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0);

  const wordCount = words.length;
  const paragraphCount = paragraphs.length;
  const sentenceCount = sentences.length;
  const avgWordsPerSentence =
    sentenceCount > 0 ? Math.round(wordCount / sentenceCount) : 0;

  const hasCohesiveDevices =
    /\b(however|furthermore|moreover|consequently|therefore|meanwhile|for instance|in contrast|overall)\b/i.test(
      text
    );
  const hasComplexSubordination =
    /\b(although|whereas|while|which|whereby|unless|despite|because|since)\b/i.test(text);
  const hasConcessionFraming =
    /\b(admittedly|nevertheless|nonetheless|while it is true|despite this|on the other hand)\b/i.test(
      text
    );

  const strengths: string[] = [];
  const actionableFixes: string[] = [];

  if (paragraphCount >= 4) strengths.push('Well-organized 4-paragraph structure.');
  else actionableFixes.push('Break your response into 4 clear paragraphs (Intro, Body 1, Body 2, Conclusion/Overview).');

  if (hasCohesiveDevices) strengths.push('Uses academic discourse linkers effectively.');
  else actionableFixes.push('Add transition markers ("Furthermore", "Consequently", "For instance") to connect ideas.');

  if (hasComplexSubordination) strengths.push('Includes complex subordinate clauses.');
  else actionableFixes.push('Combine simple sentences using "Although...", "whereas...", or relative clauses ("which...").');

  if (hasConcessionFraming) strengths.push('Shows balanced concession/counter-argument nuance.');
  else actionableFixes.push('Include a concession frame ("Admittedly..., nevertheless...") for Band 7.0+ nuance.');

  if (avgWordsPerSentence > 0 && avgWordsPerSentence < 11) {
    actionableFixes.push(`Average sentence length is short (${avgWordsPerSentence} words); vary sentence length with complex clauses.`);
  }

  return {
    wordCount,
    paragraphCount,
    sentenceCount,
    avgWordsPerSentence,
    hasCohesiveDevices,
    hasComplexSubordination,
    hasConcessionFraming,
    strengths,
    actionableFixes,
  };
}

export function evaluateWritingCraftDrill(
  lessonId: string,
  attempt: string
): { passed: boolean; matchedSignals: string[]; feedback: string } {
  const lesson = WRITING_CRAFT_LESSONS.find((l) => l.id === lessonId);
  const text = (attempt || '').trim();
  const lower = text.toLowerCase();
  if (!lesson || text.split(/\s+/).filter(Boolean).length < 8) {
    return {
      passed: false,
      matchedSignals: [],
      feedback: 'Write at least 8 words demonstrating the target structure.',
    };
  }
  const matchedSignals = lesson.requiredSignals.filter((sig) => lower.includes(sig));
  const passed = matchedSignals.length >= 1;
  return {
    passed,
    matchedSignals,
    feedback: passed
      ? `Strong craft! Detected: ${matchedSignals.join(', ')}. Compare with Band 7.0+ model.`
      : `Try incorporating one of: ${lesson.requiredSignals.slice(0, 4).join(', ')}.`,
  };
}

export interface MultilangReadWriteModule {
  langCode: 'es' | 'fr' | 'ja' | 'ko' | 'zh' | 'vi';
  languageName: string;
  level: CEFRLevel;
  passage: string;
  question: string;
  options: string[];
  correctIndex: number;
  writingPrompt: string;
  sampleResponse: string;
}

export const MULTILANG_READ_WRITE_MODULES: MultilangReadWriteModule[] = [
  {
    langCode: 'es',
    languageName: 'Spanish',
    level: 'B1',
    passage: 'Aunque el teletrabajo ahorra tiempo de transporte, muchas empresas mantienen días presenciales para fortalecer la colaboración.',
    question: '¿Por qué conservan días presenciales muchas empresas?',
    options: ['Para gastar más en oficinas', 'Para fortalecer la colaboración', 'Para eliminar el internet'],
    correctIndex: 1,
    writingPrompt: 'Escribe 2 frases sobre una ventaja y una desventaja del teletrabajo usando "aunque".',
    sampleResponse: 'Aunque trabajar desde casa es cómodo, a veces extraño hablar en persona con mi equipo.',
  },
  {
    langCode: 'fr',
    languageName: 'French',
    level: 'B1',
    passage: 'Grâce aux pistes cyclables protégées, les déplacements à vélo ont augmenté de trente pour cent dans le centre-ville.',
    question: 'Qu’est-ce qui a favorisé la hausse du vélo ?',
    options: ['La baisse des prix du carburant', 'Les pistes cyclables protégées', 'La fermeture des écoles'],
    correctIndex: 1,
    writingPrompt: 'Rédigez 2 phrases décrivant un changement écologique dans votre ville avec "grâce à".',
    sampleResponse: 'Grâce aux nouveaux tramways électriques, la circulation est devenue plus calme.',
  },
  {
    langCode: 'ja',
    languageName: 'Japanese',
    level: 'B1',
    passage: '毎日十五分だけでも声に出して読むと、自然な発音とリズムが身につきやすくなります。',
    question: '音読（声に出して読むこと）の主な効果は何ですか？',
    options: ['自然な発音とリズムが身につく', '漢字を全く覚えないで済む', '睡眠時間が長くなる'],
    correctIndex: 0,
    writingPrompt: '「〜すると、〜やすくなります」を使って、日本語学習の習慣を1文書いてみましょう。',
    sampleResponse: '毎朝ニュースを聞くと、会話のスピードに慣れやすくなります。',
  },
  {
    langCode: 'ko',
    languageName: 'Korean',
    level: 'B1',
    passage: '짧은 문장을 반복해서 소리 내어 말하면 실제 대화에서 문법 실수가 크게 줄어듭니다.',
    question: '소리 내어 반복 연습하면 어떤 점이 좋아집니까?',
    options: ['문법 실수가 줄어든다', '단어 시험이 사라진다', '교재가 필요 없어진다'],
    correctIndex: 0,
    writingPrompt: '한국어 공부 방법을 주제로 "-(으)면"을 사용해 1~2문장을 작성해 보세요.',
    sampleResponse: '매일 짧은 일기를 쓰면 어휘력이 빠르게 향상됩니다.',
  },
  {
    langCode: 'zh',
    languageName: 'Mandarin',
    level: 'B1',
    passage: '虽然语法规则很重要，但是每天坚持跟读母语者的音频更能提高流利度。',
    question: '作者认为什么更能提高口语流利度？',
    options: ['只背单词表', '每天跟读母语者音频', '完全不学语法'],
    correctIndex: 1,
    writingPrompt: '请用“虽然……但是……”写一到两句关于语言学习的看法。',
    sampleResponse: '虽然声调一开始很难，但是多听多练就会越来越自然。',
  },
  {
    langCode: 'vi',
    languageName: 'Vietnamese',
    level: 'B1',
    passage: 'Dù việc học qua ứng dụng rất linh hoạt, người học vẫn cần luyện nói phản xạ hàng ngày để tránh quên từ vựng.',
    question: 'Theo đoạn văn, vì sao vẫn cần luyện nói hàng ngày?',
    options: ['Để tránh quên từ vựng', 'Để không cần đọc sách', 'Để giảm thời gian ngủ'],
    correctIndex: 0,
    writingPrompt: 'Hãy viết 1–2 câu dùng cấu trúc "Dù ... vẫn ..." về thói quen học tiếng Anh.',
    sampleResponse: 'Dù bận rộn mỗi tối, tôi vẫn dành mười lăm phút luyện đọc và viết.',
  },
];
