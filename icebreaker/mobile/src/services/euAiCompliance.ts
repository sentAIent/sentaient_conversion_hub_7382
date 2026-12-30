// EU AI Act Article 50 Transparency & GDPR Article 15 Data Portability for Icebreaker

export const EU_AI_ACT_ART50_NOTICE =
  'AI-generated venue icebreaker prompts and moderation tags are labeled as AI-assisted in compliance with EU AI Act Article 50.';

export function markAiGeneratedPrompt(text: string) {
  return {
    content: text,
    aiGenerated: true,
    disclosure: EU_AI_ACT_ART50_NOTICE,
  };
}

export function exportUserData(profile: Record<string, unknown>, activity: unknown[] = []) {
  return JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      app: 'Icebreaker',
      gdprArticle: 'Article 15 Data Portability',
      profile,
      activity,
    },
    null,
    2
  );
}
