/**
 * Interactive 3D Socratic Tutor & Holographic Study Partner
 * Guides learners through complex scientific, technical, and analytical subjects
 * by asking diagnostic questions rather than giving passive answers.
 */

export interface StudyTopic {
  id: string;
  title: string;
  category: 'computer_science' | 'biology' | 'finance' | 'physics' | 'neuroscience';
  summary: string;
  coreConcepts: string[];
  holographic3DModelId?: string;
}

export interface SocraticTurnResponse {
  conceptTested: string;
  guidanceType: 'probing_question' | 'conceptual_analogy' | 'socratic_nudge' | 'mastery_validated';
  questionOrStatement: string;
  hintAvailable: string;
  holographicModelToDisplay?: string;
  masteryLevelPct: number;
}

export interface StudyFlashcard {
  id: string;
  concept: string;
  frontQuestion: string;
  backAnswer: string;
  mastered: boolean;
}

export const SAMPLE_STUDY_TOPICS: StudyTopic[] = [
  {
    id: 'deep_learning_attention',
    title: 'Transformer Architecture & Self-Attention',
    category: 'computer_science',
    summary: 'Understanding how Query, Key, and Value matrices compute soft dynamic weighting across token sequences.',
    coreConcepts: ['Scaled Dot-Product Attention', 'Multi-Head Projections', 'Positional Encodings', 'Residual LayerNorm'],
    holographic3DModelId: 'neural_matrix_tensor'
  },
  {
    id: 'cellular_dna_crispr',
    title: 'CRISPR-Cas9 & Genomic Editing',
    category: 'biology',
    summary: 'Mechanisms of guide RNA target hybridization and endonuclease double-strand break repair pathways.',
    coreConcepts: ['PAM Sequence Recognition', 'Single Guide RNA (sgRNA)', 'Non-Homologous End Joining', 'Homology-Directed Repair'],
    holographic3DModelId: 'dna_double_helix'
  },
  {
    id: 'discounted_cash_flow',
    title: 'Valuation & Discounted Cash Flows (DCF)',
    category: 'finance',
    summary: 'Forecasting unlevered free cash flows, computing WACC, and establishing terminal enterprise value.',
    coreConcepts: ['Free Cash Flow to Firm', 'Weighted Average Cost of Capital', 'Terminal Multiple Method', 'Perpetual Growth'],
    holographic3DModelId: 'financial_yield_curve'
  }
];

/**
 * Evaluates the student's explanation and formulates the next Socratic question or hint
 */
export function evaluateSocraticAnswer(
  topic: StudyTopic,
  studentAnswer: string,
  turnIndex: number
): SocraticTurnResponse {
  const text = studentAnswer.toLowerCase();
  const currentConcept = topic.coreConcepts[turnIndex % topic.coreConcepts.length];

  let mastery = 40 + turnIndex * 20;
  let guidance: 'probing_question' | 'conceptual_analogy' | 'socratic_nudge' | 'mastery_validated' = 'probing_question';
  let statement = '';
  let hint = '';

  const mentionsCore = topic.coreConcepts.some((c) => text.includes(c.toLowerCase().split(' ')[0]));

  if (mentionsCore || text.length > 50) {
    mastery = Math.min(100, mastery + 20);
    guidance = mastery >= 85 ? 'mastery_validated' : 'probing_question';

    if (guidance === 'mastery_validated') {
      statement = `Brilliant deduction! You grasped why ${currentConcept} is foundational. What happens if we alter that constraint?`;
      hint = 'Think about the edge case when sequence lengths or variables double.';
    } else {
      statement = `You hit on an essential mechanism. How does ${currentConcept} solve the bottleneck we observed in the previous step?`;
      hint = `Consider the mathematical relationship behind ${currentConcept}.`;
    }
  } else {
    guidance = 'socratic_nudge';
    statement = `Let's break that down together. If you were a messenger carrying information, why would you need ${currentConcept}?`;
    hint = `Review the core definition: ${topic.summary}`;
  }

  return {
    conceptTested: currentConcept,
    guidanceType: guidance,
    questionOrStatement: statement,
    hintAvailable: hint,
    holographicModelToDisplay: topic.holographic3DModelId,
    masteryLevelPct: mastery
  };
}

/**
 * Creates spaced repetition flashcards from a study topic
 */
export function generateTopicFlashcards(topic: StudyTopic): StudyFlashcard[] {
  return topic.coreConcepts.map((concept, idx) => ({
    id: `card_${topic.id}_${idx}`,
    concept,
    frontQuestion: `What is the core functional role of "${concept}" in ${topic.title}?`,
    backAnswer: `In ${topic.title}, ${concept} is responsible for ensuring system coherence and preventing computational or functional bottlenecks.`,
    mastered: false
  }));
}
