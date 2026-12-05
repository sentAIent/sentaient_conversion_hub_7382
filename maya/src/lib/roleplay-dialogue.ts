import { diagnoseContrastiveError, type ContrastiveDiagnosticResult } from './contrastive-diagnostics';
import { getAiResponse } from '@/app/actions';
import { IMMERSION_LANGUAGES, type CEFRLevel } from './language-immersion';
import { translateDirectMessage, type TranslationRegister } from './translation-engine';

export interface RoleplayTurn {
  id: string;
  speaker: 'tutor' | 'learner';
  text: string;
  diagnostic?: ContrastiveDiagnosticResult;
  createdAt: string;
}

export interface RoleplaySessionState {
  sessionId: string;
  trackId: string;
  nativeLang: string;
  targetLang: string;
  cefrLevel: CEFRLevel;
  scenarioTitle: string;
  turns: RoleplayTurn[];
}

export function startRoleplaySession(params: {
  trackId: string;
  nativeLang: string;
  targetLang: string;
  cefrLevel: CEFRLevel;
  scenarioTitle: string;
}): RoleplaySessionState {
  const openings: Record<string, string> = {
    en: 'Good morning! Welcome to our team sync. How is your project progressing today?',
    vi: 'Chào bạn! Hôm nay công việc của bạn thế nào rồi?',
    zh: '你好！欢迎来到我们的团队会议，今天项目进展如何？',
    es: '¡Buenos días! ¿Cómo avanza tu proyecto hoy?',
    fr: 'Bonjour ! Comment avance votre projet aujourd’hui ?',
    ja: 'おはようございます！今日のプロジェクトの進捗はいかがですか？',
    ko: '안녕하세요! 오늘 프로젝트 진행 상황은 어떤가요?',
    it: 'Buongiorno! Come procede il tuo progetto oggi?',
    de: 'Guten Morgen! Wie läuft Ihr Projekt heute?',
    pt: 'Bom dia! Como está o andamento do seu projeto hoje?',
    ar: 'صباح الخير! كيف يسير مشروعك اليوم؟',
    hi: 'नमस्ते! आज आपका प्रोजेक्ट कैसा चल रहा है?',
    ru: 'Доброе утро! Как продвигается ваш проект сегодня?',
  };

  return {
    sessionId: `rp_${Date.now()}`,
    trackId: params.trackId,
    nativeLang: params.nativeLang,
    targetLang: params.targetLang,
    cefrLevel: params.cefrLevel,
    scenarioTitle: params.scenarioTitle,
    turns: [
      {
        id: `turn_${Date.now()}`,
        speaker: 'tutor',
        text: openings[params.targetLang] || openings.en,
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

/**
 * Processes a learner's turn in multi-turn spoken roleplay:
 * runs instant L1->L2 contrastive diagnostics and generates the tutor's next turn.
 */
export async function submitRoleplayTurn(
  session: RoleplaySessionState,
  learnerText: string
): Promise<RoleplaySessionState> {
  const diagnostic = diagnoseContrastiveError(session.trackId, learnerText);
  const learnerTurn: RoleplayTurn = {
    id: `turn_${Date.now()}_u`,
    speaker: 'learner',
    text: learnerText.trim(),
    diagnostic,
    createdAt: new Date().toISOString(),
  };

  const history = session.turns.map((t) => ({
    role: t.speaker === 'tutor' ? ('assistant' as const) : ('user' as const),
    content: t.text,
    timestamp: t.createdAt,
  }));

  let tutorReply = '';
  try {
    tutorReply = await getAiResponse(
      history,
      learnerText,
      'gemini',
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      session.targetLang,
      'pro',
      'language_tutor',
      'warm'
    );
  } catch {
    tutorReply = diagnostic.isClean
      ? 'Great natural phrasing! Tell me what your next step is.'
      : `Good effort! Tip: "${diagnostic.correctedSentence}". Let's continue — what happens next?`;
  }

  const tutorTurn: RoleplayTurn = {
    id: `turn_${Date.now()}_t`,
    speaker: 'tutor',
    text: tutorReply,
    createdAt: new Date().toISOString(),
  };

  return {
    ...session,
    turns: [...session.turns, learnerTurn, tutorTurn],
  };
}

/**
 * Translates an incoming DM and speaks it in the recipient's target language voice
 * for live Voice-to-Voice Bilingual Avatar Dubbing.
 */
export async function dubLocalizedMessage(params: {
  messageId: string;
  senderId: string;
  senderLang?: string;
  recipientLang: string;
  text: string;
  register?: TranslationRegister;
  onSpeakPhrase?: (text: string, voiceName?: string) => Promise<void>;
}) {
  const translation = await translateDirectMessage({
    messageId: params.messageId,
    senderId: params.senderId,
    senderLang: params.senderLang,
    recipientLang: params.recipientLang,
    text: params.text,
    register: params.register,
  });

  const targetMeta = IMMERSION_LANGUAGES.find((l) => l.code === translation.targetLang);
  if (params.onSpeakPhrase) {
    await params.onSpeakPhrase(
      translation.translatedText,
      targetMeta?.recommendedVoice || 'Algenib'
    );
  }
  return translation;
}
