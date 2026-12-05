import type { CEFRLevel } from './language-immersion';

export interface PlacementQuestion {
  id: string;
  level: CEFRLevel;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface PlacementResult {
  trackId: string;
  score: number;
  total: number;
  estimatedCefr: CEFRLevel;
  recommendedUnitNumber: number;
}

const DEFAULT_EN_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'pl-a1',
    level: 'A1',
    prompt: 'Choose the correct natural sentence:',
    options: ['I have two book.', 'I have two books and a laptop.', 'I am have two books.'],
    correctIndex: 1,
    explanation: 'Countable plural nouns take "-s" and singular countable nouns require "a/an".',
  },
  {
    id: 'pl-a2',
    level: 'A2',
    prompt: 'Choose the correct past-tense sentence:',
    options: ['Yesterday I work at office.', 'Yesterday I worked at the office.', 'Yesterday I working at the office.'],
    correctIndex: 1,
    explanation: 'Past time markers ("yesterday") require past-tense verb inflection ("worked").',
  },
  {
    id: 'pl-b1',
    level: 'B1',
    prompt: 'Choose the most polite workplace request:',
    options: ['Send me update before Friday.', 'Could you share the update before Friday?', 'You must give me update Friday.'],
    correctIndex: 1,
    explanation: '"Could you..." is the standard polite modal frame for workplace requests.',
  },
  {
    id: 'pl-b2',
    level: 'B2',
    prompt: 'Choose the correct conditional / preposition usage:',
    options: [
      'If we finalize the plan today, we can launch on Monday.',
      'If we will finalize the plan today, we launch in Monday.',
      'If we finalize plan today, we discuss about launch.',
    ],
    correctIndex: 0,
    explanation: 'No "will" inside the if-clause; days of the week take "on Monday".',
  },
];

const VI_TARGET_QUESTIONS: PlacementQuestion[] = [
  {
    id: 'vi-a1',
    level: 'A1',
    prompt: 'Which sentence politely asks an older colleague how they are?',
    options: ['Bạn khỏe không?', 'Chào anh, anh có khỏe không?', 'Tôi khỏe bạn.'],
    correctIndex: 1,
    explanation: 'Use kinship pronoun "anh/chị" for respectful address.',
  },
  {
    id: 'vi-b1',
    level: 'B1',
    prompt: 'How do you say "I already sent the report yesterday"?',
    options: [
      'Tôi sẽ gửi báo cáo hôm qua.',
      'Tôi đã gửi báo cáo hôm qua.',
      'Tôi đang gửi báo cáo ngày mai.',
    ],
    correctIndex: 1,
    explanation: '"đã" marks completed past action before the verb.',
  },
];

const TARGET_PLACEMENT_BANK: Record<string, PlacementQuestion[]> = {
  'en->vi': VI_TARGET_QUESTIONS,
  'en->es': [
    {
      id: 'es-a1',
      level: 'A1',
      prompt: 'How do you say "I am at the office" in Spanish?',
      options: ['Soy en la oficina.', 'Estoy en la oficina.', 'Tengo en la oficina.'],
      correctIndex: 1,
      explanation: 'Physical location always uses "estar" (estoy), not "ser" (soy).',
    },
    {
      id: 'es-b1',
      level: 'B1',
      prompt: 'Choose the natural conditional sentence:',
      options: [
        'Si cerramos el acuerdo hoy, garantizamos la entrega.',
        'Si cerraremos el acuerdo hoy, garantizamos la entrega.',
        'Si cerrar el acuerdo hoy, garantizamos la entrega.',
      ],
      correctIndex: 0,
      explanation: 'Use present indicative ("cerramos") after "si" for likely conditions.',
    },
  ],
  'en->fr': [
    {
      id: 'fr-a1',
      level: 'A1',
      prompt: 'How do you say "I am 25 years old" in French?',
      options: ['Je suis 25 ans.', 'J’ai 25 ans.', 'Je fais 25 ans.'],
      correctIndex: 1,
      explanation: 'French expresses age with "avoir" ("J’ai 25 ans").',
    },
    {
      id: 'fr-b1',
      level: 'B1',
      prompt: 'Choose the polite café request:',
      options: ['Je veux un café.', 'Je voudrais un café, s’il vous plaît.', 'Donnez-moi un café.'],
      correctIndex: 1,
      explanation: 'Use conditional "Je voudrais" + "s’il vous plaît" for polite requests.',
    },
  ],
  'en->ja': [
    {
      id: 'ja-a1',
      level: 'A1',
      prompt: 'Choose the natural Japanese sentence for "I will go to Tokyo tomorrow":',
      options: ['明日、東京に行きます。', '行きます東京に明日。', '私は行きます明日東京。'],
      correctIndex: 0,
      explanation: 'Japanese uses SOV order with destination particle に before the final verb.',
    },
  ],
  'en->ko': [
    {
      id: 'ko-a1',
      level: 'A1',
      prompt: 'How do you politely say "I am studying Korean"?',
      options: ['한국어를 공부하고 있어요.', '공부해요 한국어.', '한국어 나는 공부.'],
      correctIndex: 0,
      explanation: 'Attach object marker -를 and place the polite -요 verb at the end.',
    },
  ],
  'en->zh': [
    {
      id: 'zh-a1',
      level: 'A1',
      prompt: 'Choose the natural Mandarin word order for "I will see you at the office tomorrow":',
      options: ['我明天在办公室见你。', '我见你在办公室明天。', '明天在办公室我见你。'],
      correctIndex: 0,
      explanation: 'Mandarin places Subject + Time + Location + Verb + Object.',
    },
  ],
  'en->de': [
    {
      id: 'de-a1',
      level: 'A1',
      prompt: 'Choose the correct German V2 word order for "Tomorrow I am buying a coffee":',
      options: ['Morgen ich kaufe einen Kaffee.', 'Morgen kaufe ich einen Kaffee.', 'Ich morgen kaufe einen Kaffee.'],
      correctIndex: 1,
      explanation: 'In German main clauses, the conjugated verb stays in position 2.',
    },
  ],
  'en->it': [
    {
      id: 'it-a1',
      level: 'A1',
      prompt: 'How do you say "Good morning, I would like a cappuccino"?',
      options: ['Buongiorno, vorrei un cappuccino.', 'Buongiorno, voglio cappuccino.', 'Buongiorno, sono un cappuccino.'],
      correctIndex: 0,
      explanation: 'Use polite conditional "vorrei" + indefinite article "un".',
    },
  ],
  'en->pt': [
    {
      id: 'pt-a1',
      level: 'A1',
      prompt: 'How do you say "I am at the office" in Portuguese?',
      options: ['Estou em o escritório.', 'Estou no escritório.', 'Sou no escritório.'],
      correctIndex: 1,
      explanation: 'Contract "em + o" into "no" and use "estar" (estou) for location.',
    },
  ],
  'en->ar': [
    {
      id: 'ar-a1',
      level: 'A1',
      prompt: 'How do you say "I am at the office today" in Arabic?',
      options: ['أنا في المكتب اليوم.', 'أنا أكون في المكتب اليوم.', 'في المكتب أنا يكون.'],
      correctIndex: 0,
      explanation: 'Present-tense nominal sentences in Arabic omit "am/is/are".',
    },
  ],
  'en->hi': [
    {
      id: 'hi-a1',
      level: 'A1',
      prompt: 'Choose the correct Hindi SOV word order for "I am at the office":',
      options: ['मैं दफ़्तर में हूँ।', 'मैं हूँ में दफ़्तर।', 'दफ़्तर मैं हूँ में।'],
      correctIndex: 0,
      explanation: 'Postposition "में" follows the noun and the copula "हूँ" goes at the end.',
    },
  ],
  'en->ru': [
    {
      id: 'ru-a1',
      level: 'A1',
      prompt: 'Choose the natural Russian sentence for "I am at the office now":',
      options: ['Я сейчас в офисе.', 'Я есть в офис сейчас.', 'В офисе есть я.'],
      correctIndex: 0,
      explanation: 'Russian omits present-tense "быть" and uses prepositional case ("в офисе").',
    },
  ],
};

export function getPlacementQuestions(trackId: string): PlacementQuestion[] {
  if (TARGET_PLACEMENT_BANK[trackId]) return TARGET_PLACEMENT_BANK[trackId];
  return DEFAULT_EN_QUESTIONS;
}

export function scorePlacementTest(
  trackId: string,
  selectedIndices: number[]
): PlacementResult {
  const questions = getPlacementQuestions(trackId);
  let score = 0;
  let highestPassed: CEFRLevel = 'A1';

  for (let idx = 0; idx < questions.length; idx++) {
    const q = questions[idx];
    if (selectedIndices[idx] === q.correctIndex) {
      score += 1;
      highestPassed = q.level;
    }
  }

  const ratio = questions.length > 0 ? score / questions.length : 0;
  let estimatedCefr: CEFRLevel = 'A1';
  let recommendedUnitNumber = 1;

  if (ratio >= 0.9) {
    estimatedCefr = highestPassed === 'B2' ? 'B2' : 'B1';
    recommendedUnitNumber = 3;
  } else if (ratio >= 0.65) {
    estimatedCefr = 'B1';
    recommendedUnitNumber = 2;
  } else if (ratio >= 0.4) {
    estimatedCefr = 'A2';
    recommendedUnitNumber = 1;
  }

  return {
    trackId,
    score,
    total: questions.length,
    estimatedCefr,
    recommendedUnitNumber,
  };
}
