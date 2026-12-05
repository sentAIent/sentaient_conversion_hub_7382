/**
 * 12-Month IELTS Band 7.0 Accelerator & Official 4-Criteria Rubric Grader
 * Evaluates Speaking (Parts 1-3) and Academic Writing (Task 1 & Task 2)
 * on the 0.0 - 9.0 (0.5 step) IELTS Band scale with L1-aware coaching.
 */

import type { CEFRLevel } from './language-immersion';
import { classifyVietnameseLearnerError } from './vi-to-en-tutor';
import { getAiResponse } from '@/app/actions';

export interface IeltsMonthMilestone {
  month: number;
  cefrTarget: CEFRLevel;
  bandTarget: number;
  weeklyHours: number;
  cumulativeWordFamilies: number;
  focusTitle: string;
  deliverables: string[];
}

export const IELTS_12_MONTH_ROADMAP: IeltsMonthMilestone[] = [
  { month: 1, cefrTarget: 'A1', bandTarget: 4.5, weeklyHours: 5, cumulativeWordFamilies: 800, focusTitle: 'Pronunciation Reset & Final Consonants', deliverables: ['Master /s, z, t, d, θ, ʃ/ endings', 'Eliminate dropped articles & copula'] },
  { month: 2, cefrTarget: 'A2', bandTarget: 5.0, weeklyHours: 5, cumulativeWordFamilies: 1400, focusTitle: 'Core Tenses & Daily Fluency', deliverables: ['Past Simple vs Present Perfect', 'Speaking Part 1 20-topic drills'] },
  { month: 3, cefrTarget: 'A2', bandTarget: 5.0, weeklyHours: 6, cumulativeWordFamilies: 2000, focusTitle: 'Listening Detail & Dictation', deliverables: ['90% word accuracy on A2 stories', 'Connected speech & weak forms'] },
  { month: 4, cefrTarget: 'B1', bandTarget: 5.5, weeklyHours: 6, cumulativeWordFamilies: 2800, focusTitle: 'Speaking Part 2 Cue Cards', deliverables: ['2-minute structured monologues', 'Cohesive storytelling linkers'] },
  { month: 5, cefrTarget: 'B1', bandTarget: 5.5, weeklyHours: 6, cumulativeWordFamilies: 3500, focusTitle: 'Paragraph Architecture & Task 1', deliverables: ['150+ word data descriptions', 'Comparison & trend verbs'] },
  { month: 6, cefrTarget: 'B1', bandTarget: 6.0, weeklyHours: 7, cumulativeWordFamilies: 4300, focusTitle: 'Academic Word List (AWL) & Task 2', deliverables: ['250+ word opinion essays', 'Zero critical L1 grammar errors'] },
  { month: 7, cefrTarget: 'B2', bandTarget: 6.0, weeklyHours: 7, cumulativeWordFamilies: 5200, focusTitle: 'Complex Clauses & Subordination', deliverables: ['Relative clauses, conditionals & passive', 'Reading skimming/scanning'] },
  { month: 8, cefrTarget: 'B2', bandTarget: 6.5, weeklyHours: 7, cumulativeWordFamilies: 6000, focusTitle: 'Speaking Part 3 Abstract Debate', deliverables: ['Hedging & nuanced disagreement', 'Multi-turn 5-minute debates'] },
  { month: 9, cefrTarget: 'B2', bandTarget: 6.5, weeklyHours: 8, cumulativeWordFamilies: 6800, focusTitle: 'Collocations & Idiomatic Precision', deliverables: ['High-register academic collocations', 'Error-free complex sentences'] },
  { month: 10, cefrTarget: 'C1', bandTarget: 7.0, weeklyHours: 8, cumulativeWordFamilies: 7600, focusTitle: 'Timed Mock Speaking & Writing', deliverables: ['Full 14-min Speaking simulations', '60-min Task 1 + Task 2 sprints'] },
  { month: 11, cefrTarget: 'C1', bandTarget: 7.0, weeklyHours: 8, cumulativeWordFamilies: 8300, focusTitle: 'Weakness Remediation & Prosody', deliverables: ['Target weakest rubric criterion', 'Intonation & sentence stress'] },
  { month: 12, cefrTarget: 'C1', bandTarget: 7.5, weeklyHours: 8, cumulativeWordFamilies: 9000, focusTitle: 'Exam Readiness & Band 7.0+ Lock', deliverables: ['3 consecutive Band 7.0+ mocks', 'Stress-tested fluency under timer'] },
];

export interface IeltsSpeakingPrompt {
  id: string;
  part: 1 | 2 | 3;
  topic: string;
  prompt: string;
  targetMinWords: number;
}

export const IELTS_SPEAKING_PROMPTS: IeltsSpeakingPrompt[] = [
  {
    id: 'ielts-sp-p1',
    part: 1,
    topic: 'Work & Technology',
    prompt: 'What kind of technology do you use most in your daily work or studies, and why?',
    targetMinWords: 35,
  },
  {
    id: 'ielts-sp-p2',
    part: 2,
    topic: 'Long Turn Cue Card',
    prompt: 'Describe a difficult skill you learned recently. Explain how you practiced it and why it was valuable.',
    targetMinWords: 90,
  },
  {
    id: 'ielts-sp-p3',
    part: 3,
    topic: 'Abstract Discussion',
    prompt: 'How do you think AI tutors will change traditional language education over the next decade?',
    targetMinWords: 75,
  },
];

export interface IeltsBandBreakdown {
  fluencyCoherence: number;
  lexicalResource: number;
  grammaticalRangeAccuracy: number;
  pronunciation: number;
  overallBand: number;
  targetGapTo7: number;
  upgrades: string[];
  diagnosticIssuesCount: number;
}

function roundToHalfBand(score: number): number {
  const clamped = Math.max(3.0, Math.min(9.0, score));
  return Math.round(clamped * 2) / 2;
}

const ACADEMIC_CONNECTORS =
  /\b(however|furthermore|consequently|moreover|whereas|although|nevertheless|specifically|for instance|on the other hand|in contrast|therefore)\b/gi;
const COMPLEX_STRUCTURES =
  /\b(which|although|unless|despite|having|would have|could have|provided that|not only)\b/gi;

/**
 * Grades an IELTS Speaking response using official 4-criteria rubric dimensions.
 */
export function gradeIeltsSpeakingTurn(params: {
  part: 1 | 2 | 3;
  transcript: string;
  durationSeconds?: number;
  finalConsonantDetected?: boolean;
}): IeltsBandBreakdown {
  const text = (params.transcript || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const uniqueRatio = wordCount > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wordCount : 0;
  const connectorHits = (text.match(ACADEMIC_CONNECTORS) || []).length;
  const complexHits = (text.match(COMPLEX_STRUCTURES) || []).length;
  const diag = classifyVietnameseLearnerError(text);

  const minExpected = params.part === 2 ? 85 : params.part === 3 ? 65 : 30;
  const lengthScore = Math.min(1, wordCount / minExpected);

  let fc = 4.5 + lengthScore * 1.8 + Math.min(connectorHits, 3) * 0.35;
  let lr = 4.5 + uniqueRatio * 2.1 + Math.min(connectorHits, 2) * 0.25;
  let gra = 5.0 + Math.min(complexHits, 3) * 0.5 - diag.issues.length * 0.45;
  let p = params.finalConsonantDetected === false ? 5.0 : 6.0 + lengthScore * 1.0;

  if (wordCount < 12) {
    fc = Math.min(fc, 4.5);
    lr = Math.min(lr, 4.5);
  }

  const fluencyCoherence = roundToHalfBand(fc);
  const lexicalResource = roundToHalfBand(lr);
  const grammaticalRangeAccuracy = roundToHalfBand(gra);
  const pronunciation = roundToHalfBand(p);
  const overallBand = roundToHalfBand(
    (fluencyCoherence + lexicalResource + grammaticalRangeAccuracy + pronunciation) / 4
  );

  const upgrades: string[] = [];
  if (wordCount < minExpected) {
    upgrades.push(`Extend your answer to at least ${minExpected} words with a specific example.`);
  }
  if (connectorHits === 0) {
    upgrades.push('Add Band 7.0 discourse markers such as "Furthermore", "Whereas", or "For instance".');
  }
  if (complexHits === 0) {
    upgrades.push('Include at least one complex clause ("Although...", "which allows...", or conditionals).');
  }
  if (!diag.isClean) {
    upgrades.push(`Fix grammar transfer: "${diag.correctedSentence}"`);
  }
  if (params.finalConsonantDetected === false) {
    upgrades.push('Articulate final consonants (/s, t, d, θ/) clearly to avoid Band 5.5 pronunciation caps.');
  }

  return {
    fluencyCoherence,
    lexicalResource,
    grammaticalRangeAccuracy,
    pronunciation,
    overallBand,
    targetGapTo7: Math.max(0, Number((7.0 - overallBand).toFixed(1))),
    upgrades,
    diagnosticIssuesCount: diag.issues.length,
  };
}

export interface IeltsWritingFeedback {
  taskAchievement: number;
  coherenceCohesion: number;
  lexicalResource: number;
  grammaticalRangeAccuracy: number;
  overallBand: number;
  wordCount: number;
  upgrades: string[];
}

/**
 * Grades IELTS Academic Writing (Task 1 >= 150 words, Task 2 >= 250 words).
 */
export function gradeIeltsWritingTask(params: {
  taskType: 'task1' | 'task2';
  essay: string;
}): IeltsWritingFeedback {
  const text = (params.essay || '').trim();
  const words = text.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const minWords = params.taskType === 'task1' ? 150 : 250;
  const paragraphs = text.split(/\n\s*\n/).filter(Boolean).length;
  const connectorHits = (text.match(ACADEMIC_CONNECTORS) || []).length;
  const complexHits = (text.match(COMPLEX_STRUCTURES) || []).length;
  const diag = classifyVietnameseLearnerError(text);
  const uniqueRatio = wordCount > 0 ? new Set(words.map((w) => w.toLowerCase())).size / wordCount : 0;

  const lengthFactor = Math.min(1, wordCount / minWords);
  const ta = roundToHalfBand(4.0 + lengthFactor * 2.8 + (paragraphs >= 3 ? 0.5 : 0));
  const cc = roundToHalfBand(4.5 + Math.min(connectorHits, 4) * 0.45 + (paragraphs >= 3 ? 0.5 : 0));
  const lr = roundToHalfBand(4.5 + uniqueRatio * 2.5 + lengthFactor * 0.5);
  const gra = roundToHalfBand(4.8 + Math.min(complexHits, 4) * 0.45 - diag.issues.length * 0.4);
  const overallBand = roundToHalfBand((ta + cc + lr + gra) / 4);

  const upgrades: string[] = [];
  if (wordCount < minWords) {
    upgrades.push(`Under length (${wordCount}/${minWords} words) — Band 7.0 requires full ${minWords}+ word development.`);
  }
  if (paragraphs < 3) {
    upgrades.push('Organize into 4 clear paragraphs (Intro, Body 1, Body 2, Conclusion/Overview).');
  }
  if (connectorHits < 2) {
    upgrades.push('Use varied cohesive devices ("Consequently", "Whereas", "Nevertheless").');
  }
  if (!diag.isClean) {
    upgrades.push(`Grammar polish: "${diag.correctedSentence}"`);
  }

  return {
    taskAchievement: ta,
    coherenceCohesion: cc,
    lexicalResource: lr,
    grammaticalRangeAccuracy: gra,
    overallBand,
    wordCount,
    upgrades,
  };
}

export interface IeltsLineCorrection {
  original: string;
  improved: string;
  reason: string;
}

export interface IeltsAiSemanticFeedback {
  mode: 'ai' | 'heuristic-fallback';
  heuristic: IeltsWritingFeedback;
  semanticRelevance: string;
  lineCorrections: IeltsLineCorrection[];
  band8Rewrite: string;
}

/**
 * Semantic AI Writing Grader + Line-by-Line Band 8.0 Rewriter.
 * Calls LLM when available and falls back cleanly to local rubric + L1 diagnostics.
 */
export async function gradeIeltsWritingWithAI(params: {
  taskType: 'task1' | 'task2';
  prompt: string;
  essay: string;
}): Promise<IeltsAiSemanticFeedback> {
  const heuristic = gradeIeltsWritingTask({ taskType: params.taskType, essay: params.essay });
  const fallbackCorrections: IeltsLineCorrection[] = [];
  const diag = classifyVietnameseLearnerError(params.essay);
  if (!diag.isClean && diag.correctedSentence) {
    fallbackCorrections.push({
      original: params.essay.split(/[.!?]/)[0]?.trim() || params.essay.slice(0, 80),
      improved: diag.correctedSentence,
      reason: 'L1 grammar/article/tense transfer repair',
    });
  }

  try {
    const aiPrompt = [
      `You are an official IELTS Writing examiner. Grade this ${params.taskType.toUpperCase()} response for the prompt:`,
      `"${params.prompt}"`,
      `Essay: """${params.essay}"""`,
      `Respond ONLY with valid JSON: {"semanticRelevance":"1 sentence on prompt coverage","lineCorrections":[{"original":"...","improved":"...","reason":"..."}],"band8Rewrite":"concise Band 8.0+ upgraded paragraph"}`,
    ].join('\n');

    const raw = await getAiResponse([], aiPrompt, 'gemini-2.5-flash');
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return {
        mode: 'ai',
        heuristic,
        semanticRelevance: String(parsed.semanticRelevance || 'Addresses the core prompt.'),
        lineCorrections: Array.isArray(parsed.lineCorrections) ? parsed.lineCorrections.slice(0, 4) : fallbackCorrections,
        band8Rewrite: String(parsed.band8Rewrite || ''),
      };
    }
  } catch {
    // Graceful offline / static-export fallback
  }

  const firstSentence = params.essay.split(/[.!?]+/).find((s) => s.trim().length > 0)?.trim() || '';
  return {
    mode: 'heuristic-fallback',
    heuristic,
    semanticRelevance:
      heuristic.wordCount >= (params.taskType === 'task1' ? 150 : 250)
        ? 'Meets target word count; verify every part of the prompt/overview is explicitly addressed.'
        : `Short of ${params.taskType === 'task1' ? 150 : 250}-word target (${heuristic.wordCount} words); expand supporting details.`,
    lineCorrections: fallbackCorrections,
    band8Rewrite:
      firstSentence.length > 0
        ? `Whereas ${firstSentence.charAt(0).toLowerCase() + firstSentence.slice(1)}, a balanced policy framework nevertheless requires measurable long-term evidence.`
        : 'Overall, clear topic sentences paired with concession clauses ("Admittedly..., nevertheless...") lift essays to Band 7.5–8.0.',
  };
}
