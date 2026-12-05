import { NextResponse } from 'next/server';
import { ai } from '@/ai/genkit';
import { detectMessageLanguage } from '@/lib/translation-engine';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const text = String(body.text || '').trim();
    const sourceLang = String(body.sourceLang || 'auto').trim();
    const targetLang = String(body.targetLang || 'en').trim();
    const register = String(body.register || 'casual').trim();
    const glossary = body.glossary && typeof body.glossary === 'object' ? body.glossary : undefined;

    if (!text) {
      return NextResponse.json({ error: 'Translation text is required' }, { status: 400 });
    }

    const detectedSourceLang =
      sourceLang === 'auto' ? detectMessageLanguage(text) : sourceLang;

    if (detectedSourceLang === targetLang) {
      return NextResponse.json({
        translatedText: text,
        detectedSourceLang,
        targetLang,
        confidence: 1,
      });
    }

    const glossaryInstruction = glossary
      ? `\nPreserve/map these glossary terms exactly: ${JSON.stringify(glossary)}`
      : '';

    const prompt = [
      `You are an expert native-level bilingual translator and localization specialist.`,
      `Translate the following message from "${detectedSourceLang}" to "${targetLang}".`,
      `Register/Tone: ${register}.`,
      `Rules:`,
      `- Preserve exact meaning, idioms, numbers, proper nouns, and emotional nuance (never translate word-for-word awkwardly).`,
      `- For Vietnamese/Chinese/Russian/German/Italian/Spanish, use natural native punctuation and appropriate politeness markers for the ${register} register.`,
      glossaryInstruction,
      `Respond ONLY as valid JSON with keys: "translatedText" (string), "literalNotes" (short optional string explaining any idiom/register choice), "confidence" (number 0..1).`,
      `Message: """${text}"""`,
    ].join('\n');

    const response = await ai.generate({
      prompt,
      config: { temperature: 0.1 },
    });

    const raw = response?.text?.trim() || '';
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return NextResponse.json({
        translatedText: String(parsed.translatedText || text),
        detectedSourceLang,
        targetLang,
        literalNotes: parsed.literalNotes ? String(parsed.literalNotes) : undefined,
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.95,
      });
    }

    return NextResponse.json({
      translatedText: raw || text,
      detectedSourceLang,
      targetLang,
      confidence: 0.9,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || 'Translation failed' },
      { status: 500 }
    );
  }
}
