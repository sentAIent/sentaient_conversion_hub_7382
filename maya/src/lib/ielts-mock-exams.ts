/**
 * Full Multi-Section Timed IELTS Practice Suite:
 *  - Listening Sections 1-4 (Multiple accents, gap-fill & MCQ)
 *  - Academic Reading Passages 1-3 (TFNG, Paraphrase MCQ, Matching Headings)
 *  - Writing Task 1 Quantitative Charts & Prompts
 */

export interface IeltsListeningQuestion {
  id: string;
  prompt: string;
  type: 'gap' | 'mcq';
  options?: string[];
  correctAnswer: string;
  explanation: string;
}

export interface IeltsListeningTest {
  id: string;
  section: 1 | 2 | 3 | 4;
  title: string;
  accent: string;
  audioScript: string;
  dialogueLines?: Array<{ speaker: string; text: string }>;
  questions: IeltsListeningQuestion[];
}

export const IELTS_LISTENING_TESTS: IeltsListeningTest[] = [
  {
    id: 'ielts-list-1',
    section: 1,
    title: 'Section 1: University AI Language Lab Registration',
    accent: 'British / International',
    audioScript:
      'Receptionist: Welcome to the Language Innovation Centre. Student: Hi, when are the weekly speaking workshops? Receptionist: Weekly speaking workshops run every Thursday at 4:30 PM in Room 204. Students targeting Band 7.0 must complete 15 vocabulary cards daily and submit their Task 1 summary before Friday.',
    dialogueLines: [
      { speaker: 'Receptionist', text: 'Welcome to the Language Innovation Centre.' },
      { speaker: 'Student', text: 'Hi, when are the weekly speaking workshops?' },
      { speaker: 'Receptionist', text: 'Weekly speaking workshops run every Thursday at 4:30 PM in Room 204. Students targeting Band 7.0 must complete 15 vocabulary cards daily and submit their Task 1 summary before Friday.' },
    ],
    questions: [
      {
        id: 'lq-1',
        prompt: 'Workshops take place every ________ at 4:30 PM.',
        type: 'gap',
        correctAnswer: 'Thursday',
        explanation: 'Audio states: "every Thursday at 4:30 PM".',
      },
      {
        id: 'lq-2',
        prompt: 'Which room hosts the speaking workshops?',
        type: 'mcq',
        options: ['Room 104', 'Room 204', 'Room 304'],
        correctAnswer: 'Room 204',
        explanation: 'Audio specifies "in Room 204".',
      },
      {
        id: 'lq-3',
        prompt: 'How many vocabulary cards are required daily?',
        type: 'gap',
        correctAnswer: '15',
        explanation: 'Audio states: "complete 15 vocabulary cards daily".',
      },
    ],
  },
  {
    id: 'ielts-list-2b',
    section: 2,
    title: 'Section 2: Campus Library & Quiet Study Wing Orientation',
    accent: 'British (Monologue)',
    audioScript:
      'Good morning everyone. Before you explore the West Wing, please note the updated floor plan. Directly opposite the main reception desk is the Multimedia Lab, while the Silent Reading Room sits on the third floor above the Café. Group booking pods open at 8:00 AM and allow up to 90 minutes per session; remember to tap your student card at the kiosk within 10 minutes of your slot.',
    questions: [
      {
        id: 'lq-sec2-1',
        prompt: 'Which facility is directly opposite the main reception desk?',
        type: 'mcq',
        options: ['Silent Reading Room', 'Multimedia Lab', 'Group Booking Pods'],
        correctAnswer: 'Multimedia Lab',
        explanation: 'Speaker states: "Directly opposite the main reception desk is the Multimedia Lab".',
      },
      {
        id: 'lq-sec2-2',
        prompt: 'What is the maximum duration for a group booking pod session (in minutes)?',
        type: 'gap',
        correctAnswer: '90',
        explanation: 'Speaker states: "allow up to 90 minutes per session".',
      },
      {
        id: 'lq-sec2-3',
        prompt: 'Within how many minutes must students tap their card at the kiosk?',
        type: 'gap',
        correctAnswer: '10',
        explanation: 'Speaker instructs to tap within "10 minutes of your slot".',
      },
    ],
  },
  {
    id: 'ielts-list-2',
    section: 3,
    title: 'Section 3: Academic Research Tutorial on Bilingual Memory',
    accent: 'Australian / North American',
    audioScript:
      'Dr. Patel: For our longitudinal study, we tracked 240 adult learners across 12 months. Student: Did active shadowing make a measurable difference? Dr. Patel: Yes — participants who practiced spoken shadowing three times a week outperformed passive readers by 34 percent on retention tests. Keep the final bibliography under 12 pages and submit via the portal by Wednesday.',
    dialogueLines: [
      { speaker: 'Dr. Patel', text: 'For our longitudinal study, we tracked 240 adult learners across 12 months.' },
      { speaker: 'Student', text: 'Did active shadowing make a measurable difference?' },
      { speaker: 'Dr. Patel', text: 'Yes — participants who practiced spoken shadowing three times a week outperformed passive readers by 34 percent on retention tests. Keep the final bibliography under 12 pages and submit via the portal by Wednesday.' },
    ],
    questions: [
      {
        id: 'lq-2-1',
        prompt: 'How many adult learners were tracked in the study?',
        type: 'gap',
        correctAnswer: '240',
        explanation: 'Audio states: "we tracked 240 adult learners".',
      },
      {
        id: 'lq-2-2',
        prompt: 'By what percentage did shadowing learners outperform passive readers?',
        type: 'mcq',
        options: ['12 percent', '24 percent', '34 percent'],
        correctAnswer: '34 percent',
        explanation: 'Audio notes they "outperformed passive readers by 34 percent".',
      },
      {
        id: 'lq-2-3',
        prompt: 'What is the submission deadline day?',
        type: 'gap',
        correctAnswer: 'Wednesday',
        explanation: 'Audio ends with "submit via the portal by Wednesday".',
      },
    ],
  },
  {
    id: 'ielts-list-3',
    section: 4,
    title: 'Section 4: Lecture on Urban Microclimates & Green Infrastructure',
    accent: 'Academic Lecture (UK)',
    audioScript:
      'Today we examine how urban tree canopies reduce summer street temperatures. Asphalt surfaces absorb solar radiation and re-emit heat at night, creating heat islands up to 5 degrees Celsius warmer than surrounding rural areas. However, planting deciduous trees along transit corridors provides shade in July while allowing winter sunlight through once leaves drop.',
    questions: [
      {
        id: 'lq-3-1',
        prompt: 'Urban heat islands can be up to ________ degrees Celsius warmer than rural areas.',
        type: 'gap',
        correctAnswer: '5',
        explanation: 'Audio states: "up to 5 degrees Celsius warmer".',
      },
      {
        id: 'lq-3-2',
        prompt: 'Why are deciduous trees recommended along transit corridors?',
        type: 'mcq',
        options: [
          'They require zero water year-round.',
          'They shade streets in summer and let winter light pass.',
          'They absorb noise better than brick walls.',
        ],
        correctAnswer: 'They shade streets in summer and let winter light pass.',
        explanation: 'Lecture explains shade in July plus winter sunlight after leaves drop.',
      },
    ],
  },
];

export interface IeltsReadingQuestion {
  id: string;
  type?: 'tfng' | 'mcq' | 'gap' | 'heading';
  statement: string;
  options?: string[];
  answer: string;
  explanation: string;
}

export interface IeltsReadingTest {
  id: string;
  passageNumber: 1 | 2 | 3 | 4;
  category?: 'academic' | 'general';
  title: string;
  passage: string;
  questions: IeltsReadingQuestion[];
}

export const IELTS_READING_TESTS: IeltsReadingTest[] = [
  {
    id: 'ielts-read-1',
    passageNumber: 1,
    title: 'Passage 1: Contrastive Phonetics & Spaced Repetition',
    passage:
      '[Paragraph A] Research in applied linguistics demonstrates that adult learners retain second-language vocabulary significantly longer when spaced repetition is paired with explicit contrastive feedback. Rather than reviewing identical flashcards at fixed intervals, adaptive schedulers surface high-confusion items right before memory decay occurs. [Paragraph B] Specifically, learners whose native language lacks final consonant clusters—such as Vietnamese or Mandarin—often omit English plural -s and past -ed markers in spontaneous speech unless trained with acoustic minimal pairs. Contrary to popular belief, passive immersion alone rarely eliminates these fossilized pronunciation habits within twelve months. [Paragraph C] Controlled classroom trials across 180 university students further revealed that pairing 15 minutes of daily spoken shadowing with immediate visual articulatory cues raised spontaneous grammatical accuracy from 61% to 88% over two academic terms.',
    questions: [
      {
        id: 'rq-1',
        statement: 'Combining spaced repetition with contrastive feedback improves long-term vocabulary retention.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'TRUE',
        explanation: 'The first sentence confirms learners retain vocabulary significantly longer with this pairing.',
      },
      {
        id: 'rq-2',
        statement: 'Passive immersion alone reliably removes fossilized pronunciation habits within one year.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'FALSE',
        explanation: 'The passage states passive immersion alone rarely eliminates these habits within twelve months.',
      },
      {
        id: 'rq-3',
        statement: 'Adult learners prefer studying in evening classrooms rather than morning sessions.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'NOT GIVEN',
        explanation: 'Time-of-day classroom preferences are never mentioned in the passage.',
      },
    ],
  },
  {
    id: 'ielts-read-2',
    passageNumber: 2,
    title: 'Passage 2: Vertical Forests & Urban Cooling',
    passage:
      '[Paragraph A] In densely populated cities, architects have begun integrating terraced trees directly onto high-rise facades—a concept known as vertical foresting. Beyond filtering fine particulate matter, exterior foliage shields concrete walls from direct afternoon glare, lowering indoor cooling demand by roughly 18% during peak summer months. [Paragraph B] Critics nonetheless caution that structural reinforcement and automated drip irrigation raise upfront construction costs, making public subsidies essential for mid-income housing. Moreover, wind-shear engineering above the twentieth story restricts tree selection to hardy, shallow-rooted native species. [Paragraph C] Long-term municipal audits indicate that buildings combining shaded balconies with rainwater cisterns recover their added maintenance outlay within eleven years through lower peak-grid tariffs.',
    questions: [
      {
        id: 'rq-2-1',
        statement: 'Exterior building foliage can decrease summer indoor cooling energy use by around 18%.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'TRUE',
        explanation: 'Passage explicitly notes "lowering indoor cooling demand by roughly 18%".',
      },
      {
        id: 'rq-2-2',
        statement: 'Vertical forests reduce initial building construction costs compared with standard concrete towers.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'FALSE',
        explanation: 'Passage states structural reinforcement and irrigation "raise upfront construction costs".',
      },
      {
        id: 'rq-2-3',
        statement: 'Milan built the highest number of vertical forest towers in 2024.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'NOT GIVEN',
        explanation: 'No city rankings or 2024 counts appear in the passage.',
      },
    ],
  },
  {
    id: 'ielts-read-3',
    passageNumber: 3,
    title: 'Passage 3: Attention Economics & Deep Reading',
    passage:
      'Cognitive neuroscientists observe that constant notification switching fragments working memory, leaving fewer cognitive resources for syntactic parsing of dense academic prose. When readers skim rapidly across hyperlinked screens, comprehension of subtle logical qualifiers—such as "nevertheless" or "predominantly"—drops measurably. Conversely, uninterrupted 25-minute paper or distraction-free reading blocks restore analytical depth within weeks.',
    questions: [
      {
        id: 'rq-3-1',
        statement: 'Frequent context switching weakens a reader’s ability to process complex logical qualifiers.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'TRUE',
        explanation: 'Passage links fragmented working memory and rapid skimming to lower comprehension of logical qualifiers.',
      },
      {
        id: 'rq-3-2',
        statement: 'Distraction-free 25-minute reading blocks help recover deep analytical comprehension.',
        options: ['TRUE', 'FALSE', 'NOT GIVEN'],
        answer: 'TRUE',
        explanation: 'Final sentence confirms uninterrupted 25-minute reading blocks restore analytical depth.',
      },
      {
        id: 'rq-3-3',
        type: 'gap',
        statement: 'Summary Completion: Constant notification switching fragments ________ memory during dense reading.',
        answer: 'working',
        explanation: 'First sentence explicitly states: "fragments working memory".',
      },
    ],
  },
  {
    id: 'ielts-read-4-gt',
    passageNumber: 4,
    category: 'general',
    title: 'General Training: Workplace Hybrid Policy & Ergonomic Stipend',
    passage:
      '[Paragraph A] Effective March 1, full-time staff may work remotely up to three days per week, provided core collaboration hours (10:00 AM–3:00 PM) are observed. [Paragraph B] Employees seeking the £400 ergonomic desk stipend must submit itemized receipts through the HR portal within 30 days of purchase; verbal approvals are not accepted.',
    questions: [
      {
        id: 'rq-gt-1',
        type: 'heading',
        statement: 'Best heading for Paragraph B:',
        options: ['Core Collaboration Hours', 'Equipment Reimbursement Rules', 'Annual Leave Carryover'],
        answer: 'Equipment Reimbursement Rules',
        explanation: 'Paragraph B outlines the £400 ergonomic stipend, itemized receipts, and 30-day deadline.',
      },
      {
        id: 'rq-gt-2',
        type: 'gap',
        statement: 'Receipts must be uploaded within ________ days of purchase.',
        answer: '30',
        explanation: 'Paragraph B specifies "within 30 days of purchase".',
      },
    ],
  },
];

export interface IeltsTask1ChartSpec {
  id: string;
  title: string;
  unitLabel: string;
  prompt: string;
  series: Array<{ label: string; baseline: number; month12: number }>;
}

export const IELTS_TASK1_CHART: IeltsTask1ChartSpec = {
  id: 'ielts-t1-chart',
  title: 'Average IELTS Band Progress Over 12 Months (Guided Cohort)',
  unitLabel: 'IELTS Band',
  prompt:
    'The chart below compares average IELTS Band scores across four skills at Month 1 vs Month 12 for a guided cohort. Summarize the main trends and make comparisons where relevant (150+ words).',
  series: [
    { label: 'Listening', baseline: 4.5, month12: 7.5 },
    { label: 'Reading', baseline: 4.5, month12: 7.0 },
    { label: 'Writing', baseline: 4.0, month12: 7.0 },
    { label: 'Speaking', baseline: 4.0, month12: 7.0 },
  ],
};

export const IELTS_TASK1_PROMPTS: IeltsTask1ChartSpec[] = [
  IELTS_TASK1_CHART,
  {
    id: 'ielts-t1-energy',
    title: 'City Grid Electricity Share: 2015 vs 2025 (%)',
    unitLabel: '% Share',
    prompt:
      'The chart compares the percentage share of city electricity generated by four sources in 2015 and 2025. Summarize the key shifts and compare the major categories (150+ words).',
    series: [
      { label: 'Solar', baseline: 8, month12: 34 },
      { label: 'Wind', baseline: 14, month12: 29 },
      { label: 'Gas', baseline: 46, month12: 27 },
      { label: 'Coal', baseline: 32, month12: 10 },
    ],
  },
  {
    id: 'ielts-t1-commute',
    title: 'University Campus Commute Modes: 2018 vs 2026 (%)',
    unitLabel: '% Commuters',
    prompt:
      'The chart illustrates how university students commuted to campus in 2018 compared with 2026. Write an overview and report the main comparisons (150+ words).',
    series: [
      { label: 'Rail', baseline: 22, month12: 38 },
      { label: 'Bike', baseline: 12, month12: 26 },
      { label: 'Bus', baseline: 31, month12: 21 },
      { label: 'Car', baseline: 35, month12: 15 },
    ],
  },
];

export interface IeltsTask2Prompt {
  id: string;
  topic: string;
  prompt: string;
}

export const IELTS_TASK2_PROMPTS: IeltsTask2Prompt[] = [
  {
    id: 'ielts-t2-ai',
    topic: 'AI Tutors vs Human Teachers',
    prompt:
      'Some educators argue that AI language companions will replace classroom drills, while others believe human teachers remain irreplaceable. Discuss both views and give your own opinion (250+ words).',
  },
  {
    id: 'ielts-t2-cities',
    topic: 'Urban Green Space vs Housing',
    prompt:
      'Rapidly growing cities often face a choice between building dense apartment towers and preserving public parks. To what extent do the benefits of urban green spaces outweigh housing pressures? (250+ words).',
  },
  {
    id: 'ielts-t2-remote',
    topic: 'Remote Work & City Economies',
    prompt:
      'Remote work has reduced daily commuting for millions of professionals, yet downtown small businesses have suffered. Do the advantages of widespread remote work outweigh its drawbacks? (250+ words).',
  },
];

/**
 * Computes the official 4-skill IELTS composite Band (0.0-9.0 in 0.5 increments).
 * Average ending in .25 rounds up to .5; .75 rounds up to next whole band.
 */
export function computeCompositeIeltsBand(scores: {
  listening?: number;
  reading?: number;
  writing?: number;
  speaking?: number;
}): { overallBand: number; completedSkills: number } {
  const vals = [scores.listening, scores.reading, scores.writing, scores.speaking].filter(
    (v): v is number => typeof v === 'number' && Number.isFinite(v)
  );
  if (vals.length === 0) return { overallBand: 0, completedSkills: 0 };
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const overallBand = Math.round(avg * 2) / 2;
  return { overallBand, completedSkills: vals.length };
}

function convertRatioToIeltsBand(correct: number, total: number): number {
  if (total <= 0) return 4.0;
  const pct = correct / total;
  const raw = 4.0 + pct * 4.5;
  return Math.round(raw * 2) / 2;
}

export function scoreIeltsListening(
  testId: string,
  userAnswers: Record<string, string>
): { correct: number; total: number; estimatedBand: number; details: Array<{ id: string; ok: boolean; explanation: string }> } {
  const test = IELTS_LISTENING_TESTS.find((t) => t.id === testId) || IELTS_LISTENING_TESTS[0];
  let correct = 0;
  const details = test.questions.map((q) => {
    const ans = (userAnswers[q.id] || '').trim().toLowerCase();
    const ok = ans === q.correctAnswer.trim().toLowerCase();
    if (ok) correct += 1;
    return { id: q.id, ok, explanation: q.explanation };
  });
  return {
    correct,
    total: test.questions.length,
    estimatedBand: convertRatioToIeltsBand(correct, test.questions.length),
    details,
  };
}

export function scoreIeltsReading(
  testId: string,
  userAnswers: Record<string, string>
): { correct: number; total: number; estimatedBand: number; details: Array<{ id: string; ok: boolean; explanation: string }> } {
  const test = IELTS_READING_TESTS.find((t) => t.id === testId) || IELTS_READING_TESTS[0];
  let correct = 0;
  const details = test.questions.map((q) => {
    const ok = (userAnswers[q.id] || '').trim().toLowerCase() === q.answer.trim().toLowerCase();
    if (ok) correct += 1;
    return { id: q.id, ok, explanation: q.explanation };
  });
  return {
    correct,
    total: test.questions.length,
    estimatedBand: convertRatioToIeltsBand(correct, test.questions.length),
    details,
  };
}
