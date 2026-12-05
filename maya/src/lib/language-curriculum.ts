/**
 * Contrastive Bidirectional Language Curriculum Engine
 * Combines:
 *  - Duolingo's linear CEFR Learning Path (Sections -> Units -> Bite-sized Lessons & Stories)
 *  - Birdbrain-style adaptive difficulty & mastery tracking
 *  - FSI Contrastive Linguistics (drilling L1->L2 negative-transfer traps)
 *  - Pimsleur Graduated Interval Oral Anticipation
 */

import type { CEFRLevel } from './language-immersion';
import { VI_EN_EXTENDED_UNITS } from './vi-to-en-tutor';

export type SupportedLangPairCode =
  | 'en'
  | 'vi'
  | 'zh'
  | 'es'
  | 'it'
  | 'de'
  | 'ru'
  | 'fr'
  | 'ja'
  | 'ko'
  | 'pt'
  | 'ar'
  | 'hi';

export type LessonKind =
  | 'contrastive_drill'
  | 'pimsleur_recall'
  | 'story'
  | 'roleplay';

export interface CurriculumExercise {
  id: string;
  promptL1: string; // Prompt or instruction in the learner's native language
  targetL2: string; // Expected target-language sentence/phrase
  phoneticGuide: string;
  contrastiveTip: string; // Explains exact L1 vs L2 trap
  acceptedVariants?: string[];
}

export interface CurriculumLesson {
  id: string;
  title: string;
  kind: LessonKind;
  xpReward: number;
  exercises: CurriculumExercise[];
}

export interface CurriculumUnit {
  id: string;
  unitNumber: number;
  cefrLevel: CEFRLevel;
  title: string;
  grammarFocus: string;
  lessons: CurriculumLesson[];
}

export interface CurriculumTrack {
  id: string; // e.g. 'en->vi', 'vi->en'
  nativeLang: SupportedLangPairCode;
  targetLang: SupportedLangPairCode;
  title: string;
  contrastiveFocus: string[];
  units: CurriculumUnit[];
}

export interface TrackProgress {
  trackId: string;
  completedLessonIds: string[];
  lessonScores: Record<string, number>;
  xp: number;
  streakDays: number;
  estimatedCefr: CEFRLevel;
  lastPracticedAt?: string;
}

const TRACK_PROGRESS_PREFIX = 'maya_curriculum_progress_v1_';
const progressFallbackStore = new Map<string, TrackProgress>();

function makeTrack(
  nativeLang: SupportedLangPairCode,
  targetLang: SupportedLangPairCode,
  title: string,
  contrastiveFocus: string[],
  units: CurriculumUnit[]
): CurriculumTrack {
  return {
    id: `${nativeLang}->${targetLang}`,
    nativeLang,
    targetLang,
    title,
    contrastiveFocus,
    units,
  };
}

export const CURRICULUM_TRACKS: CurriculumTrack[] = [
  // 1. English -> Vietnamese
  makeTrack(
    'en',
    'vi',
    'Vietnamese for English Speakers',
    [
      '6 Tones (ngang, huyền, sắc, hỏi, ngã, nặng) — pitch changes word meaning completely',
      'Age & relationship pronouns (anh, chị, em, bạn) replacing generic "I/you"',
      'Classifiers (cái, con, chiếc, quyển) before nouns & SVO + aspect markers (đã, đang, sẽ)',
    ],
    [
      {
        id: 'en-vi-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Tones, Greetings & Kinship Pronouns',
        grammarFocus: 'Tone contours + anh/chị/em address system',
        lessons: [
          {
            id: 'en-vi-u1-l1',
            title: '6-Tone Minimal Pairs & Polite Greetings',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-vi-1',
                promptL1: 'Say "Hello, how are you?" politely to someone slightly older.',
                targetL2: 'Chào anh, anh có khỏe không?',
                phoneticGuide: 'chow anh, anh co khweh khong?',
                contrastiveTip:
                  'Vietnamese omits a universal "you"; use "anh/chị" for older peers and place "không" at the end for yes/no questions.',
              },
              {
                id: 'ex-en-vi-2',
                promptL1: 'Distinguish "ma" (ghost) vs "má" (mother/cheek) vs "mã" (horse/code).',
                targetL2: 'Mẹ tôi đang uống trà.',
                phoneticGuide: 'meh toy dang uong chah',
                contrastiveTip:
                  'Hold level pitch on "đang" (ngang), drop low on "trà" (huyền), and drop sharply with a glottal stop on "mẹ" (nặng).',
              },
            ],
          },
          {
            id: 'en-vi-u1-l2',
            title: 'Story: Morning Coffee in Saigon',
            kind: 'story',
            xpReward: 30,
            exercises: [
              {
                id: 'ex-en-vi-3',
                promptL1: 'Order one iced milk coffee, please.',
                targetL2: 'Cho em một ly cà phê sữa đá nhé.',
                phoneticGuide: 'chaw em moht lee kah feh sua dah nyeh',
                contrastiveTip:
                  'Use classifier "ly" (glass/cup) after the number "một" and soften requests with final particle "nhé/ạ".',
              },
            ],
          },
        ],
      },
      {
        id: 'en-vi-u2',
        unitNumber: 2,
        cefrLevel: 'B1',
        title: 'Tense Aspect Markers & Workplace Fluency',
        grammarFocus: 'đã (past), đang (progressive), sẽ (future) without verb conjugation',
        lessons: [
          {
            id: 'en-vi-u2-l1',
            title: 'Pimsleur Recall: Project Deadlines',
            kind: 'pimsleur_recall',
            xpReward: 35,
            exercises: [
              {
                id: 'ex-en-vi-4',
                promptL1: 'I already sent the report yesterday, and I will update it tomorrow.',
                targetL2: 'Tôi đã gửi báo cáo hôm qua và sẽ cập nhật vào ngày mai.',
                phoneticGuide: 'toy dah gui bao cao hom kwa vah seh kap nyat vao ngai mai',
                contrastiveTip:
                  'Verbs never conjugate in Vietnamese; place "đã" before "gửi" for completed action and "sẽ" for future.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 2. Vietnamese -> English
  makeTrack(
    'vi',
    'en',
    'Tiếng Anh cho người Việt (English for Vietnamese Speakers)',
    [
      'Âm cuối (final consonants -s, -z, -t, -d, -ed) và cụm phụ âm (consonant clusters)',
      'Mạo từ bắt buộc (a, an, the) và chia thì động từ (past/present/future)',
      'Phân biệt âm /θ/ (th), /ð/, /r/ và /l/, trọng âm từ (word stress)',
    ],
    [
      {
        id: 'vi-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Âm cuối & Mạo từ (Final Sounds & Articles)',
        grammarFocus: 'Bật rõ âm cuối -s/-t/-d và dùng a/an/the',
        lessons: [
          {
            id: 'vi-en-u1-l1',
            title: 'Luyện âm cuối và mạo từ chuẩn xác',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-vi-en-1',
                promptL1: 'Nói: "Tôi có hai cuốn sách và một chiếc máy tính xách tay."',
                targetL2: 'I have two books and a laptop.',
                phoneticGuide: 'ai hæv tuː bʊks ænd ə ˈlæp.tɒp',
                contrastiveTip:
                  'Tiếng Việt không phát âm /s/ ở cuối từ, nhưng tiếng Anh bắt buộc bật âm /s/ trong "books" và thêm "a" trước danh từ đếm được số ít.',
              },
              {
                id: 'ex-vi-en-2',
                promptL1: 'Nói: "Hôm qua tôi đã làm việc ở văn phòng."',
                targetL2: 'I worked at the office yesterday.',
                phoneticGuide: 'ai wɜːrkt æt ði ˈɒf.ɪs ˈjes.tər.deɪ',
                contrastiveTip:
                  'Động từ tiếng Anh phải chia quá khứ ("worked", âm cuối /t/) thay vì chỉ thêm từ chỉ thời gian như "đã".',
              },
            ],
          },
        ],
      },
      {
        id: 'vi-en-u2',
        unitNumber: 2,
        cefrLevel: 'B1',
        title: 'Giao tiếp công sở & Thuyết trình (Workplace English)',
        grammarFocus: 'Present Perfect vs Past Simple & câu điều kiện lịch sự',
        lessons: [
          {
            id: 'vi-en-u2-l1',
            title: 'Họp nhóm & Đề xuất lịch hẹn',
            kind: 'roleplay',
            xpReward: 35,
            exercises: [
              {
                id: 'ex-vi-en-3',
                promptL1: 'Hỏi lịch sự: "Bạn có thể gửi bản cập nhật trước thứ Sáu được không?"',
                targetL2: 'Could you share the update before Friday?',
                phoneticGuide: 'kʊd juː ʃer ði ˈʌp.deɪt bɪˈfɔːr ˈfraɪ.deɪ',
                contrastiveTip:
                  'Dùng "Could you..." thay cho mệnh lệnh trực tiếp để giữ giọng điệu chuyên nghiệp và lịch sự.',
              },
            ],
          },
        ],
      },
      ...VI_EN_EXTENDED_UNITS,
    ]
  ),

  // 3. English -> Mandarin Chinese
  makeTrack(
    'en',
    'zh',
    'Mandarin Chinese for English Speakers',
    [
      '4 lexical tones + neutral tone (mā/má/mǎ/mà)',
      'Measure words (个, 本, 位) required between numbers and nouns',
      'Topic-comment structure & aspect particles (了, 过, 在) instead of English verb tenses',
    ],
    [
      {
        id: 'en-zh-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Tones, Pinyin & Measure Words',
        grammarFocus: 'Tone sandhi + 个/杯 classifiers',
        lessons: [
          {
            id: 'en-zh-u1-l1',
            title: 'Tone Precision & Everyday Politeness',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-zh-1',
                promptL1: 'Say "Please give me two cups of hot tea."',
                targetL2: '请给我两杯热茶。',
                phoneticGuide: 'Qǐng gěi wǒ liǎng bēi rè chá.',
                contrastiveTip:
                  'Use "两 (liǎng)" before measure words like "杯 (bēi)" rather than "二 (èr)".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 4. Mandarin Chinese -> English
  makeTrack(
    'zh',
    'en',
    '面向中文母语者的英语课程 (English for Chinese Speakers)',
    [
      '冠词 (a/an/the) 与名词复数变化 (-s/-es)',
      '动词时态体系与第三人称单数 (he works / she went)',
      '英语语序中的时间与地点状语后置（先地点后时间）',
    ],
    [
      {
        id: 'zh-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: '语序、冠词与动词时态 (Word Order, Articles & Tense)',
        grammarFocus: '避免中式逐字语序，掌握时态与冠词',
        lessons: [
          {
            id: 'zh-en-u1-l1',
            title: '对比纠错：地点与时间顺序',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-zh-en-1',
                promptL1: '表达：“我明天在办公室见你。”',
                targetL2: 'I will see you at the office tomorrow.',
                phoneticGuide: 'aɪ wɪl siː juː æt ði ˈɒf.ɪs təˈmɒr.əʊ',
                contrastiveTip:
                  '中文常把时间放在动词前，而英文通常把地点（at the office）放在前、时间（tomorrow）放在句末，并加上定冠词 the。',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 5. English -> Spanish
  makeTrack(
    'en',
    'es',
    'Spanish for English Speakers',
    [
      'ser (essence/identity) vs estar (location/state)',
      'por vs para, subjunctive mood triggers, and rolled r/rr',
      'Dropped subject pronouns (hablo vs yo hablo) & grammatical gender agreement',
    ],
    [
      {
        id: 'en-es-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Ser vs. Estar & Natural Dropped Subjects',
        grammarFocus: 'Identity vs temporary state/location',
        lessons: [
          {
            id: 'en-es-u1-l1',
            title: 'Contrastive Drill: Ser vs Estar',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-es-1',
                promptL1: 'Say "I am from Madrid, and right now I am at the office."',
                targetL2: 'Soy de Madrid y ahora estoy en la oficina.',
                phoneticGuide: 'soy deh mah-DREED ee ah-OH-rah ehs-TOY en lah oh-fee-SEE-nah',
                contrastiveTip:
                  'Use "soy" (ser) for origin and "estoy" (estar) for physical location; drop "yo" because the verb ending already shows first person.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 6. Spanish -> English
  makeTrack(
    'es',
    'en',
    'Inglés para Hispanohablantes (English for Spanish Speakers)',
    [
      'Sujeto obligatorio (It is raining — nunca omitir "It")',
      'Verbos auxiliares do/does/did en preguntas y negaciones',
      'Falsos cognados (actually ≠ actualmente, library ≠ librería) y vocales cortas/largas',
    ],
    [
      {
        id: 'es-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Sujeto Obligatorio & Auxiliar Do/Does',
        grammarFocus: 'It/There dummies + Do-support questions',
        lessons: [
          {
            id: 'es-en-u1-l1',
            title: 'Preguntas con Do/Does sin traducir literal',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-es-en-1',
                promptL1: 'Pregunta: "¿Trabajas aquí todos los días?"',
                targetL2: 'Do you work here every day?',
                phoneticGuide: 'duː juː wɜːrk hɪər ˈev.ri deɪ',
                contrastiveTip:
                  'En inglés no basta con cambiar la entonación: debes iniciar la pregunta con el auxiliar "Do" y mantener el sujeto "you".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 7. English -> Italian
  makeTrack(
    'en',
    'it',
    'Italian for English Speakers',
    [
      'Double consonants (geminates: palla vs pala, nonno vs nono)',
      'Passato prossimo (essere vs avere auxiliaries) vs Imperfetto',
      'Formal Lei vs informal tu & clitic pronouns (glielo, ci, ne)',
    ],
    [
      {
        id: 'en-it-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Geminate Consonants & Polite Lei',
        grammarFocus: 'Crisp pure vowels + formal/informal register',
        lessons: [
          {
            id: 'en-it-u1-l1',
            title: 'Story: Ordering in Milan',
            kind: 'story',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-it-1',
                promptL1: 'Ask politely: "Excuse me, could I have the bill, please?"',
                targetL2: 'Mi scusi, posso avere il conto, per favore?',
                phoneticGuide: 'mee SKOO-zee, PAWS-soh ah-VEH-reh eel KOHN-toh, pehr fah-VOH-reh',
                contrastiveTip:
                  'Hold the double "s" in "posso" slightly longer; use "Mi scusi" (Lei form) with strangers or service staff.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 8. Italian -> English
  makeTrack(
    'it',
    'en',
    'Inglese per Italofoni (English for Italian Speakers)',
    [
      'Niente vocale finale aggiunta (stop ≠ stop-uh) e aspirazione di /p, t, k/',
      'Ordine rigido SVO + pronome soggetto sempre espresso',
      'Phrasal verbs (look up, turn down, figure out) e falsi amici (sensible ≠ sensibile)',
    ],
    [
      {
        id: 'it-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Consonanti Finali & Phrasal Verbs',
        grammarFocus: 'Stop consonant endings + everyday phrasal verbs',
        lessons: [
          {
            id: 'it-en-u1-l1',
            title: 'Evitare la schwa finale e usare i phrasal verbs',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-it-en-1',
                promptL1: 'Traduci: "Sto cercando l’informazione proprio adesso."',
                targetL2: 'I am looking up the information right now.',
                phoneticGuide: 'aɪ æm ˈlʊk.ɪŋ ʌp ði ˌɪn.fəˈmeɪ.ʃən raɪt naʊ',
                contrastiveTip:
                  'Ricorda che "information" è non numerabile (niente -s finale) e termina nettamente sulle consonanti finali senza aggiungere "-uh".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 9. English -> German
  makeTrack(
    'en',
    'de',
    'German for English Speakers',
    [
      'V2 (Verb-Second) main clause word order & verb-final subordinate clauses (weil/dass)',
      '4 Grammatical Cases (Nominativ, Akkusativ, Dativ, Genitiv) & 3 genders (der/die/das)',
      'Separable prefix verbs (anrufen -> Ich rufe dich an)',
    ],
    [
      {
        id: 'en-de-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'V2 Word Order & Accusative Articles',
        grammarFocus: 'Verb stays in position 2 even after time adverbs',
        lessons: [
          {
            id: 'en-de-u1-l1',
            title: 'Contrastive Drill: V2 Inversion',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-de-1',
                promptL1: 'Say "Tomorrow I am buying a coffee."',
                targetL2: 'Morgen kaufe ich einen Kaffee.',
                phoneticGuide: 'MOR-gen KOW-feh ikh EYE-nen KAF-ay',
                contrastiveTip:
                  'Unlike English ("Tomorrow I buy..."), German puts the conjugated verb "kaufe" in position 2 right after "Morgen", and masculine "Kaffee" takes accusative "einen".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 10. German -> English
  makeTrack(
    'de',
    'en',
    'Englisch für Deutschsprachige (English for German Speakers)',
    [
      'Continuous/Progressive aspect (I am working vs I work) — existiert so im Deutschen nicht',
      'Stimmhafte Auslautverhärtung vermeiden (bed ≠ bet, dog ≠ dock) und /θ/ vs /s/, /w/ vs /v/',
      'Wortstellung ohne V2-Inversion nach Zeitadverbien (Tomorrow I will... statt Tomorrow will I...)',
    ],
    [
      {
        id: 'de-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Progressive Aspect & Word Order',
        grammarFocus: 'No V2 inversion after fronted adverbs + be + -ing',
        lessons: [
          {
            id: 'de-en-u1-l1',
            title: 'Verlaufsform & Satzstellung ohne Inversion',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-de-en-1',
                promptL1: 'Übersetze: "Heute arbeite ich an dem neuen Projekt."',
                targetL2: 'Today I am working on the new project.',
                phoneticGuide: 'təˈdeɪ aɪ æm ˈwɜːr.kɪŋ ɒn ðə njuː ˈprɒdʒ.ekt',
                contrastiveTip:
                  'Im Englischen bleibt das Subjekt "I" nach "Today" vor dem Verb, und für eine laufende Handlung nutzt man "am working".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 11. English -> Russian
  makeTrack(
    'en',
    'ru',
    'Russian for English Speakers',
    [
      'Cyrillic script & vowel reduction (unstressed о sounds like а)',
      '6 Cases (Nominative, Genitive, Dative, Accusative, Instrumental, Prepositional) & zero articles',
      'Verb Aspect Pairs (imperfective делать vs perfective сделать) & palatalized soft consonants',
    ],
    [
      {
        id: 'en-ru-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Cyrillic Foundations, Cases & Aspect',
        grammarFocus: 'Zero "to be" in present tense + prepositional case',
        lessons: [
          {
            id: 'en-ru-u1-l1',
            title: 'Contrastive Drill: Present Copula & Prepositional Case',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-ru-1',
                promptL1: 'Say "I am in the office now."',
                targetL2: 'Я сейчас в офисе.',
                phoneticGuide: 'ya sey-CHAS v O-fi-se',
                contrastiveTip:
                  'Russian omits "am" in the present tense and articles "the/a"; "офис" changes ending to "-е" (офисе) in the prepositional case after "в".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 12. Russian -> English
  makeTrack(
    'ru',
    'en',
    'Английский для русскоязычных (English for Russian Speakers)',
    [
      'Обязательные артикли (a / an / the) и глагол-связка (is / are / am) в настоящем времени',
      'Фиксированный порядок слов (SVO) и вспомогательные глаголы do / does / did',
      'Английские звуки /θ, ð/ (th), /w/ (не /v/) и краткие/долгие гласные (ship vs sheep)',
    ],
    [
      {
        id: 'ru-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Артикли, глагол to be и порядок слов',
        grammarFocus: 'Articles a/the + mandatory copula am/is/are',
        lessons: [
          {
            id: 'ru-en-u1-l1',
            title: 'Контрастный тренажёр: связка to be и артикль',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-ru-en-1',
                promptL1: 'Скажите по-английски: «Я сейчас в офисе, это хороший день».',
                targetL2: 'I am in the office now; it is a good day.',
                phoneticGuide: 'aɪ æm ɪn ði ˈɒf.ɪs naʊ; ɪt ɪz ə ɡʊd deɪ',
                contrastiveTip:
                  'В отличие от русского, в английском нельзя опускать связки "am / is" и артикли "the / a".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 13. English -> French
  makeTrack(
    'en',
    'fr',
    'French for English Speakers',
    [
      'Nasal vowels (on/an/in), silent final consonants, & mandatory liaison',
      'Polite register (vous vs tu) & "avoir" for age/hunger instead of "être"',
      'Partitive articles (du, de la, des) & post-noun adjective placement',
    ],
    [
      {
        id: 'en-fr-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Polite Requests, Liaison & Nasal Vowels',
        grammarFocus: 'Je voudrais / s’il vous plaît + nasal vowels',
        lessons: [
          {
            id: 'en-fr-u1-l1',
            title: 'Café Ordering & Polite Register',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-fr-1',
                promptL1: 'Order a coffee with milk politely.',
                targetL2: 'Je voudrais un café crème, s’il vous plaît.',
                phoneticGuide: 'zhuh voo-DREH uhn kah-fay krehm, seel voo PLEH',
                contrastiveTip:
                  'Use conditional "Je voudrais" ("I would like") instead of blunt "Je veux"; keep final -s in "voudrais" silent.',
              },
              {
                id: 'ex-en-fr-2',
                promptL1: 'Say "I am 28 years old" (trap: avoid "être").',
                targetL2: 'J’ai vingt-huit ans.',
                phoneticGuide: 'zhay van-twee tahn',
                contrastiveTip:
                  'French expresses age with "avoir" ("J’ai... ans"), never "être" ("Je suis...").',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 14. French -> English
  makeTrack(
    'fr',
    'en',
    'Anglais pour Francophones (English for French Speakers)',
    [
      'Prononciation du "th" (/θ, ð/) et du "h" aspiré (sans le supprimer)',
      'Faux amis fréquents ("actually", "eventually", "library", "attend")',
      'Ordre des adjectifs avant le nom & temps continus (I am working)',
    ],
    [
      {
        id: 'fr-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Faux Amis, Âge & Présent Continu',
        grammarFocus: 'to be + age, ask a question, present continuous',
        lessons: [
          {
            id: 'fr-en-u1-l1',
            title: 'Éviter les calques du français',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-fr-en-1',
                promptL1: 'Dites « J’ai 25 ans » en anglais (attention au verbe).',
                targetL2: 'I am 25 years old.',
                phoneticGuide: 'aɪ æm ˈtwen.ti faɪv jɪərz oʊld',
                contrastiveTip:
                  'En anglais, on utilise toujours "to be" pour l’âge ("I am 25 years old"), jamais "I have".',
                acceptedVariants: ['I am twenty-five years old'],
              },
              {
                id: 'ex-fr-en-2',
                promptL1: 'Dites « Je suis d’accord avec vous » (sans "am").',
                targetL2: 'I agree with you.',
                phoneticGuide: 'aɪ əˈɡriː wɪð juː',
                contrastiveTip:
                  '"Agree" est déjà un verbe en anglais : ne dites jamais "I am agree".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 15. English -> Japanese
  makeTrack(
    'en',
    'ja',
    'Japanese for English Speakers',
    [
      'SOV verb-final word order & topic/object particles (は wa, が ga, を o, に ni)',
      'Pitch-accent timing (mora-based rhythm) & polite -masu / desu register',
      'Dropping obvious pronouns (watashi/anata) in natural conversation',
    ],
    [
      {
        id: 'en-ja-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'SOV Order, Particles & Polite Requests',
        grammarFocus: 'Topic は + Object を + 〜お願いします',
        lessons: [
          {
            id: 'en-ja-u1-l1',
            title: 'Particles & Café Requests',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-ja-1',
                promptL1: 'Say "Excuse me, one hot coffee, please."',
                targetL2: 'すみません、ホットコーヒーを一つお願いします。',
                phoneticGuide: 'Sumimasen, hotto kōhī o hitotsu onegaishimasu.',
                contrastiveTip:
                  'Japanese places the object before the verb and marks it with を (o), followed by the counter 一つ (hitotsu).',
              },
              {
                id: 'ex-en-ja-2',
                promptL1: 'Say "I will go to Tokyo tomorrow" (verb at the end).',
                targetL2: '明日、東京に行きます。',
                phoneticGuide: 'Ashita, Tōkyō ni ikimasu.',
                contrastiveTip:
                  'Place time (明日) first, destination + に (ni) next, and the verb (行きます) at the very end.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 16. Japanese -> English
  makeTrack(
    'ja',
    'en',
    '日本語話者のための英語 (English for Japanese Speakers)',
    [
      '/r/ と /l/ の舌の位置、および子音で終わる単語（カタカナ母音を追加しない）',
      '冠詞（a / an / the）と可算名詞の複数形（-s）の徹底',
      'SVO語順（主語＋動詞＋目的語）と前置詞（at, in, on）の使い分け',
    ],
    [
      {
        id: 'ja-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'SVO語順・冠詞・R/L発音の基礎',
        grammarFocus: 'Articles (a/the) + SVO + L/R contrast',
        lessons: [
          {
            id: 'ja-en-u1-l1',
            title: '自然な英語の語順と冠詞',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-ja-en-1',
                promptL1: '「私は明日、東京へ行く予定です」を自然なSVO語順の英語で。',
                targetL2: 'I will go to Tokyo tomorrow.',
                phoneticGuide: 'aɪ wɪl ɡoʊ tuː ˈtoʊ.kjoʊ təˈmɑːr.oʊ',
                contrastiveTip:
                  '英語では動詞（will go）が主語の直後に来ます。時間表現（tomorrow）は文末に置くのが自然です。',
              },
              {
                id: 'ex-ja-en-2',
                promptL1: '「新しいノートパソコンが必要です」を冠詞を忘れずに英語で。',
                targetL2: 'I need a new laptop.',
                phoneticGuide: 'aɪ niːd ə nuː ˈlæp.tɑːp',
                contrastiveTip:
                  '数えられる単数名詞（laptop）の前には必ず冠詞 "a" を付けます。',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 17. English -> Korean
  makeTrack(
    'en',
    'ko',
    'Korean for English Speakers',
    [
      'Hangul syllable blocks & tense vs aspirated consonants (ㄱ/ㅋ/ㄲ)',
      'SOV order with topic/subject particles (은/는, 이/가) & honorific -요/-습니다',
      'Native vs Sino-Korean number systems for time and counting',
    ],
    [
      {
        id: 'en-ko-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Hangul Greetings & Polite -요 Endings',
        grammarFocus: 'SOV + 주세요 / -아/어요 polite verb endings',
        lessons: [
          {
            id: 'en-ko-u1-l1',
            title: 'Polite Ordering & Daily Check-in',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-ko-1',
                promptL1: 'Say "Hello, one hot Americano, please."',
                targetL2: '안녕하세요, 따뜻한 아메리카노 한 잔 주세요.',
                phoneticGuide: 'An-nyeong-ha-se-yo, tta-tteut-han a-me-ri-ka-no han jan ju-se-yo.',
                contrastiveTip:
                  'Use native Korean counter "한 잔" (one cup) before "주세요" (please give me).',
              },
              {
                id: 'ex-en-ko-2',
                promptL1: 'Say "I am studying Korean today."',
                targetL2: '오늘 한국어를 공부하고 있어요.',
                phoneticGuide: 'O-neul han-gu-geo-reul gong-bu-ha-go i-sseo-yo.',
                contrastiveTip:
                  'Attach object marker -를 after vowel-ending nouns (한국어) and end with polite -요.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 18. Korean -> English
  makeTrack(
    'ko',
    'en',
    '한국어 화자를 위한 영어 (English for Korean Speakers)',
    [
      '관사(a/an/the)와 복수형(-s) 필수 사용 및 자음 뒤 모음 추가 방지',
      '/f/ vs /p/, /v/ vs /b/, /θ/ vs /s/ 발음 정확히 구분하기',
      '주어 생략 금지 및 SVO(주어-동사-목적어) 어순 정착',
    ],
    [
      {
        id: 'ko-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: '관사, 주어 유지 및 SVO 어순',
        grammarFocus: 'Mandatory Subject + Articles + F/P & V/B',
        lessons: [
          {
            id: 'ko-en-u1-l1',
            title: '콩글리시 교정 핵심 패턴',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-ko-en-1',
                promptL1: '"오늘 비가 와요"를 주어를 빠뜨리지 않고 영어로 말하세요.',
                targetL2: 'It is raining today.',
                phoneticGuide: 'ɪt ɪz ˈreɪ.nɪŋ təˈdeɪ',
                contrastiveTip:
                  '영어 날씨 표현에는 반드시 가주어 "It"이 필요하며, "Rain is coming" 대신 "It is raining"을 사용합니다.',
              },
              {
                id: 'ex-ko-en-2',
                promptL1: '"저는 두 권의 책이 있어요"를 복수형과 함께 영어로 말하세요.',
                targetL2: 'I have two books.',
                phoneticGuide: 'aɪ hæv tuː bʊks',
                contrastiveTip:
                  '영어에서는 숫자(two) 뒤에도 명사에 반드시 복수형 "-s"를 붙여야 합니다.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 19. English -> Portuguese
  makeTrack(
    'en',
    'pt',
    'Portuguese for English Speakers',
    [
      'Nasal diphthongs (ão, ões) & Brazilian palatalized "ti/di" (/tʃi, dʒi/)',
      'Ser vs Estar distinction & "ter" vs "haver" for existence',
      'Preposition contractions (no = em + o, do = de + o, para o)',
    ],
    [
      {
        id: 'en-pt-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Nasal Vowels, Ser/Estar & Café Requests',
        grammarFocus: 'Estar for location + contracted prepositions',
        lessons: [
          {
            id: 'en-pt-u1-l1',
            title: 'Polite Requests & Location',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-pt-1',
                promptL1: 'Say "Good morning, I am at the office today."',
                targetL2: 'Bom dia, estou no escritório hoje.',
                phoneticGuide: 'bohm JEE-ah, es-TOH noo es-kree-TAW-ryoo OH-zhee',
                contrastiveTip:
                  'Use "estar" (estou) for location and contract "em + o" into "no".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 20. Portuguese -> English
  makeTrack(
    'pt',
    'en',
    'Inglês para Falantes de Português (English for Portuguese Speakers)',
    [
      'Não omitir o sujeito ("It is", "There is" em vez de "Have")',
      'Diferença entre "make" e "do", e evitar "to" após verbos modais',
      'Pronúncia final de consoantes sem adicionar som de "-i"',
    ],
    [
      {
        id: 'pt-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Sujeito Obrigatório & Falsos Cognatos',
        grammarFocus: 'There is vs Have + Age with To Be',
        lessons: [
          {
            id: 'pt-en-u1-l1',
            title: 'Corrigindo transferências do português',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-pt-en-1',
                promptL1: 'Diga "Há uma reunião às dez horas" em inglês (não use "Have").',
                targetL2: 'There is a meeting at ten.',
                phoneticGuide: 'ðɛr ɪz ə ˈmiː.tɪŋ æt ten',
                contrastiveTip:
                  'Em inglês, existência se expressa com "There is / There are", nunca com "Have".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 21. English -> Arabic
  makeTrack(
    'en',
    'ar',
    'Arabic for English Speakers',
    [
      'Right-to-left script & emphatic/pharyngeal consonants (ع, ح, ق, خ)',
      'Nominal sentences omitting present-tense "is/are" & gender agreement',
      'Root-and-pattern (3-consonant trilateral root) vocabulary system',
    ],
    [
      {
        id: 'en-ar-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Greetings, Nominal Sentences & Polite Requests',
        grammarFocus: 'No present copula + gender-aware greetings',
        lessons: [
          {
            id: 'en-ar-u1-l1',
            title: 'Polite Greetings & Café Ordering',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-ar-1',
                promptL1: 'Say "Good morning, I am at the office today."',
                targetL2: 'صباح الخير، أنا في المكتب اليوم.',
                phoneticGuide: 'Sabah al-khayr, ana fi al-maktab al-yawm.',
                contrastiveTip:
                  'Arabic omits present-tense "am/is/are": "أنا في المكتب" literally means "I in the office".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 22. Arabic -> English
  makeTrack(
    'ar',
    'en',
    'الإنجليزية للناطقين بالعربية (English for Arabic Speakers)',
    [
      'استخدام فعل الكينونة (am / is / are) في المضارع وعدم حذفه',
      'التمييز بين /p/ و /b/ واستخدام أدوات النكرة (a / an) قبل المفرد',
      'عدم تكرار الضمير العائد في جمل الوصل (without "the book that I read it")',
    ],
    [
      {
        id: 'ar-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'فعل الكينونة وأدوات التعريف والنكرة',
        grammarFocus: 'Mandatory Copula (am/is/are) + Articles + P/B',
        lessons: [
          {
            id: 'ar-en-u1-l1',
            title: 'تصحيح الجمل الاسمية في الإنجليزية',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-ar-en-1',
                promptL1: 'قل بالإنجليزية: "أنا في المكتب اليوم" مع استخدام فعل الكينونة.',
                targetL2: 'I am at the office today.',
                phoneticGuide: 'aɪ æm æt ði ˈɔː.fɪs təˈdeɪ',
                contrastiveTip:
                  'في الإنجليزية لا يجوز حذف "am/is/are" في الجملة الاسمية، كما نضع "the" قبل "office".',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 23. English -> Hindi
  makeTrack(
    'en',
    'hi',
    'Hindi for English Speakers',
    [
      'Devanagari script & aspirated vs unaspirated stops (क vs ख, प vs फ)',
      'SOV word order with postpositions (में, पर, को, से) & honorific आप (aap)',
      'Gendered verb agreement & "हूँ / है / हैं" copula at sentence end',
    ],
    [
      {
        id: 'en-hi-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'SOV Postpositions & Polite आप Register',
        grammarFocus: 'Postpositions (में/से) + SOV verb endings',
        lessons: [
          {
            id: 'en-hi-u1-l1',
            title: 'Greetings & Daily Locations',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-en-hi-1',
                promptL1: 'Say "Hello, I am at the office today."',
                targetL2: 'नमस्ते, मैं आज दफ़्तर में हूँ।',
                phoneticGuide: 'Namaste, main aaj daftar mein hoon.',
                contrastiveTip:
                  'Hindi uses postpositions AFTER the noun ("daftar mein" = office in) and puts the verb "hoon" at the end.',
              },
            ],
          },
        ],
      },
    ]
  ),

  // 24. Hindi -> English
  makeTrack(
    'hi',
    'en',
    'हिंदी भाषियों के लिए अंग्रेज़ी (English for Hindi Speakers)',
    [
      '/v/ और /w/ के उच्चारण का अंतर तथा "school/station" से पहले अतिरिक्त स्वर न जोड़ना',
      'Progressive tense का सही उपयोग ("I understand", न कि "I am understanding")',
      'Prepositions (at, in, on) और Articles (a, an, the) का सटीक प्रयोग',
    ],
    [
      {
        id: 'hi-en-u1',
        unitNumber: 1,
        cefrLevel: 'A1',
        title: 'Stative Verbs, Articles & SVO Order',
        grammarFocus: 'Stative verbs (know/understand) + Articles',
        lessons: [
          {
            id: 'hi-en-u1-l1',
            title: 'स्वाभाविक अंग्रेज़ी वाक्य रचना',
            kind: 'contrastive_drill',
            xpReward: 25,
            exercises: [
              {
                id: 'ex-hi-en-1',
                promptL1: '"मैं इस योजना को समझता हूँ" को सही अंग्रेज़ी में कहें (stative verb)।',
                targetL2: 'I understand this plan.',
                phoneticGuide: 'aɪ ˌʌn.dərˈstænd ðɪs plæn',
                contrastiveTip:
                  '"Understand", "know", और "have" stative verbs हैं — इन्हें सामान्य वर्तमान काल में रखें, "I am understanding" न कहें।',
              },
            ],
          },
        ],
      },
    ]
  ),
];

const TRACK_B2_C1_BANK: Partial<
  Record<
    string,
    { b2Phrase: string; b2Phonetic: string; b2Prompt: string; b2Tip: string }
  >
> = {
  'en->vi': {
    b2Phrase: 'Nếu chúng ta thống nhất lộ trình hôm nay, đội ngũ sẽ bàn giao đúng hạn.',
    b2Phonetic: 'new choong tah thong nyat lo trinh hom nay, doy ngoo seh ban zao doong han',
    b2Prompt: 'Negotiate a milestone commitment in Vietnamese.',
    b2Tip: 'Use "Nếu... thì/sẽ" for conditional commitments and formal "chúng ta" for inclusive team alignment.',
  },
  'en->zh': {
    b2Phrase: '如果我们今天敲定方案，团队下周一就可以上线。',
    b2Phonetic: 'Rúguǒ wǒmen jīntiān qiāodìng fāngàn, tuánduì xià zhōuyī jiù kěyǐ shàngxiàn.',
    b2Prompt: 'Propose a launch timeline in Mandarin.',
    b2Tip: 'Pair "如果...就..." for conditional cause-and-effect in business Chinese.',
  },
  'zh->en': {
    b2Phrase: 'If we finalize the roadmap today, the team can ship on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə ˈroʊd.mæp təˈdeɪ, ðə tiːm kæn ʃɪp ɒn ˈmʌn.deɪ',
    b2Prompt: '用英文提出上线时间表承诺。',
    b2Tip: '英文条件句中 if 从句用一般现在时（finalize），不用 will；星期前用介词 on。',
  },
  'en->es': {
    b2Phrase: 'Si cerramos el acuerdo hoy, garantizamos la entrega el lunes.',
    b2Phonetic: 'see seh-RAH-mohs el ah-KWEHR-doh oy, gah-rahn-tee-SAH-mohs lah en-TREH-gah',
    b2Prompt: 'Close a conditional business commitment in Spanish.',
    b2Tip: 'Use present indicative after "si" for likely conditions and "el lunes" (no preposition) for days.',
  },
  'es->en': {
    b2Phrase: 'If we agree on the scope today, we can deliver on Monday.',
    b2Phonetic: 'ɪf wiː əˈɡriː ɒn ðə skoʊp təˈdeɪ, wiː kæn dɪˈlɪv.ər ɒn ˈmʌn.deɪ',
    b2Prompt: 'Propón un compromiso condicional profesional en inglés.',
    b2Tip: 'Usa "agree on" (no "agree in") y "on Monday" para días de la semana.',
  },
  'en->it': {
    b2Phrase: 'Se definiamo i dettagli oggi, possiamo avviare il progetto lunedì.',
    b2Phonetic: 'seh deh-fee-NYAH-moh ee det-TAH-lyee OHJ-jee',
    b2Prompt: 'Propose a conditional launch in Italian.',
    b2Tip: 'Italian days of the week ("lunedì") do not take a preposition when referring to the upcoming day.',
  },
  'it->en': {
    b2Phrase: 'If we align on the details today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː əˈlaɪn ɒn ðə ˈdiː.teɪlz təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'Proponi una scadenza condizionale in inglese.',
    b2Tip: 'Usa "on Monday" e "details" al plurale senza articolo se generico.',
  },
  'en->de': {
    b2Phrase: 'Wenn wir den Plan heute abschließen, können wir am Montag starten.',
    b2Phonetic: 'ven veer dayn plahn HOY-teh AP-shlee-sen, KUH-nen veer am MOHN-tahk SHTAR-ten',
    b2Prompt: 'Make a conditional timeline commitment in German.',
    b2Tip: 'Subordinate "wenn" sends "abschließen" to the end; the main clause starts with conjugated "können".',
  },
  'de->en': {
    b2Phrase: 'If we finalize the plan today, we can start on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, wiː kæn stɑːrt ɒn ˈmʌn.deɪ',
    b2Prompt: 'Formuliere eine geschäftliche Bedingung ohne V2-Inversion.',
    b2Tip: 'Im Hauptsatz steht nach dem If-Satz das Subjekt "we" vor "can start".',
  },
  'en->ru': {
    b2Phrase: 'Если мы согласуем план сегодня, команда сможет запуститься в понедельник.',
    b2Phonetic: 'YES-li my sa-gla-SU-yem plan se-VOD-nya, ka-MAN-da SMO-zhet za-pus-TIT-sya',
    b2Prompt: 'Agree on a conditional timeline in Russian.',
    b2Tip: 'Use perfective future "согласуем" after "если" for a single completed milestone.',
  },
  'ru->en': {
    b2Phrase: 'If we align on the plan today, the team can launch on Monday.',
    b2Phonetic: 'ɪf wiː əˈlaɪn ɒn ðə plæn təˈdeɪ, ðə tiːm kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'Сформулируйте условное деловое предложение с артиклями.',
    b2Tip: 'Не пропускайте артикль "the" перед "plan" и "team" и используйте "on Monday".',
  },
  'en->fr': {
    b2Phrase: 'Si nous finalisons le plan aujourd’hui, nous pourrons lancer lundi.',
    b2Phonetic: 'see noo fee-nah-lee-ZOHN luh plahn oh-zhoor-DWEE',
    b2Prompt: 'Propose a conditional timeline in French.',
    b2Tip: 'Never use future tense directly after "si" in conditional clauses; use present ("finalisons").',
  },
  'fr->en': {
    b2Phrase: 'If we finalize the schedule today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə ˈʃed.juːl təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'Proposez un calendrier conditionnel en anglais sans "will" après "if".',
    b2Tip: 'Après "if", utilisez le présent simple ("finalize") et dites "on Monday" (pas "the Monday").',
  },
  'en->ja': {
    b2Phrase: '本日中に計画を確定できれば、月曜日に公開できます。',
    b2Phonetic: 'Honjitsu-chū ni keikaku o kakutei dekireba, getsuyōbi ni kōkai dekimasu.',
    b2Prompt: 'Propose a conditional launch timeline in polite Japanese.',
    b2Tip: 'Use the conditional -ば form ("dekireba" = if we can) and に after days of the week ("月曜日に").',
  },
  'ja->en': {
    b2Phrase: 'If we finalize the plan today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: '条件文（If）と曜日（on Monday）を正確に使い、公開予定を提案してください。',
    b2Tip: '曜日には前置詞 "on" を使い、if節の中では未来形 "will" を使いません。',
  },
  'en->ko': {
    b2Phrase: '오늘 계획을 확정하면 월요일에 출시할 수 있습니다.',
    b2Phonetic: 'O-neul gye-hoe-geul hwak-jeong-ha-myeon wo-ryo-i-re chul-si-hal su it-seum-ni-da.',
    b2Prompt: 'Propose a conditional launch date in formal Korean.',
    b2Tip: 'Attach -(으)면 ("if") to the verb stem and mark the launch day with -에 ("월요일에").',
  },
  'ko->en': {
    b2Phrase: 'If we finalize the plan today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: '관사와 전치사 "on"을 정확히 사용하여 조건부 출시 일정을 제안하세요.',
    b2Tip: 'if 절에는 "will"을 쓰지 않고 현재시제("finalize")를 사용하며, 요일 앞에는 "on"을 붙입니다.',
  },
  'en->pt': {
    b2Phrase: 'Se fecharmos o plano hoje, poderemos lançar na segunda-feira.',
    b2Phonetic: 'see feh-SHAR-moos oo PLAH-noo OH-zhee',
    b2Prompt: 'Propose a conditional launch date in Portuguese.',
    b2Tip: 'Portuguese uses the future subjunctive ("fecharmos") after "se" for likely future conditions.',
  },
  'pt->en': {
    b2Phrase: 'If we finalize the plan today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'Proponha um prazo condicional em inglês usando "on Monday".',
    b2Tip: 'Em inglês, use o presente simples após "if" ("If we finalize") e "on" antes de dias da semana.',
  },
  'en->ar': {
    b2Phrase: 'إذا اعتمدنا الخطة اليوم، يمكننا الإطلاق يوم الاثنين.',
    b2Phonetic: 'Idha i’tamadna al-khitta al-yawm, yumkinuna al-itlaq yawm al-ithnayn.',
    b2Prompt: 'Propose a conditional launch timeline in Modern Standard Arabic.',
    b2Tip: 'Use "إذا" (idha) + past-tense verb for conditional clauses meaning "if we...".',
  },
  'ar->en': {
    b2Phrase: 'If we approve the plan today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː əˈpruːv ðə plæn təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'اقترح موعد إطلاق مشروطاً بالإنجليزية مع استخدام أداة التعريف "the".',
    b2Tip: 'لا تحذف أداة التعريف "the" قبل "plan"، واستخدم "on" قبل أيام الأسبوع.',
  },
  'en->hi': {
    b2Phrase: 'यदि हम आज योजना को अंतिम रूप दें, तो हम सोमवार को लॉन्च कर सकते हैं।',
    b2Phonetic: 'Yadi hum aaj yojana ko antim roop dein, to hum somvaar ko launch kar sakte hain.',
    b2Prompt: 'Propose a conditional launch timeline in Hindi.',
    b2Tip: 'Pair "यदि... तो..." (if... then...) and use postposition "को" after days of the week ("सोमवार को").',
  },
  'hi->en': {
    b2Phrase: 'If we finalize the plan today, we can launch on Monday.',
    b2Phonetic: 'ɪf wiː ˈfaɪ.nəl.aɪz ðə plæn təˈdeɪ, wiː kæn lɔːntʃ ɒn ˈmʌn.deɪ',
    b2Prompt: 'अंग्रेज़ी में "If" के साथ वर्तमान काल और "on Monday" का सही उपयोग करें।',
    b2Tip: '"If" वाले भाग में "will" का प्रयोग न करें और सप्ताह के दिन से पहले "on" लगाएँ।',
  },
};

export function getCurriculumTrack(
  nativeLang: SupportedLangPairCode,
  targetLang: SupportedLangPairCode
): CurriculumTrack | undefined {
  const base = CURRICULUM_TRACKS.find(
    (t) => t.nativeLang === nativeLang && t.targetLang === targetLang
  );
  if (!base) return undefined;

  const ext = TRACK_B2_C1_BANK[base.id];
  if (!ext || base.units.some((u) => u.cefrLevel === 'B2')) return base;

  return {
    ...base,
    units: [
      ...base.units,
      {
        id: `${base.id}-b2`,
        unitNumber: base.units.length + 1,
        cefrLevel: 'B2',
        title: 'Professional Negotiation & Conditional Milestones',
        grammarFocus: 'B2 Conditional Framing & Precision',
        lessons: [
          {
            id: `${base.id}-b2-l1`,
            title: 'Executive Timeline Alignment',
            kind: 'roleplay',
            xpReward: 40,
            exercises: [
              {
                id: `${base.id}-b2-ex1`,
                promptL1: ext.b2Prompt,
                targetL2: ext.b2Phrase,
                phoneticGuide: ext.b2Phonetic,
                contrastiveTip: ext.b2Tip,
              },
            ],
          },
        ],
      },
    ],
  };
}

export function loadTrackProgress(trackId: string): TrackProgress {
  const key = `${TRACK_PROGRESS_PREFIX}${trackId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw) return JSON.parse(raw);
    } catch {}
  }
  return (
    progressFallbackStore.get(key) || {
      trackId,
      completedLessonIds: [],
      lessonScores: {},
      xp: 0,
      streakDays: 1,
      estimatedCefr: 'A1',
    }
  );
}

function saveTrackProgress(progress: TrackProgress): void {
  const key = `${TRACK_PROGRESS_PREFIX}${progress.trackId}`;
  if (typeof window !== 'undefined' && window.localStorage) {
    try {
      window.localStorage.setItem(key, JSON.stringify(progress));
      return;
    } catch {}
  }
  progressFallbackStore.set(key, progress);
}

/**
 * Birdbrain-style adaptive outcome recorder: updates XP, mastery, and estimated CEFR level.
 */
export function recordLessonOutcome(
  trackId: string,
  lessonId: string,
  accuracy: number
): { progress: TrackProgress; shouldRepeatContrastiveDrill: boolean } {
  const track = CURRICULUM_TRACKS.find((t) => t.id === trackId);
  const current = loadTrackProgress(trackId);
  const lesson = track?.units.flatMap((u) => u.lessons).find((l) => l.id === lessonId);
  const earnedXp = accuracy >= 70 ? lesson?.xpReward ?? 25 : 10;

  const completed =
    accuracy >= 70
      ? Array.from(new Set([...current.completedLessonIds, lessonId]))
      : current.completedLessonIds;

  const nextXp = current.xp + earnedXp;
  const estimatedCefr: CEFRLevel =
    nextXp >= 300 ? 'B2' : nextXp >= 150 ? 'B1' : nextXp >= 60 ? 'A2' : 'A1';

  const updated: TrackProgress = {
    ...current,
    completedLessonIds: completed,
    lessonScores: {
      ...current.lessonScores,
      [lessonId]: Math.max(current.lessonScores[lessonId] || 0, accuracy),
    },
    xp: nextXp,
    estimatedCefr,
    lastPracticedAt: new Date().toISOString(),
  };

  saveTrackProgress(updated);
  return {
    progress: updated,
    shouldRepeatContrastiveDrill: accuracy < 75,
  };
}

export function getNextRecommendedLesson(trackId: string): CurriculumLesson | null {
  const track = CURRICULUM_TRACKS.find((t) => t.id === trackId);
  if (!track) return null;
  const progress = loadTrackProgress(trackId);
  const allLessons = track.units.flatMap((u) => u.lessons);
  return (
    allLessons.find((l) => !progress.completedLessonIds.includes(l.id)) ||
    allLessons[0] ||
    null
  );
}
