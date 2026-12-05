// Supabase Edge Function: Auto-translate newly inserted dm_messages into recipient languages
// Deploy via: supabase functions deploy translate-dm

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface WebhookPayload {
  record?: {
    id: string;
    room_id: string;
    sender_lang: string;
    original_text: string;
    register?: string;
  };
  targetLangs?: string[];
}

Deno.serve(async (req: Request) => {
  try {
    const payload = (await req.json()) as WebhookPayload;
    const record = payload.record;
    if (!record?.id || !record.original_text) {
      return new Response(JSON.stringify({ error: 'Missing dm_messages record' }), { status: 400 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const geminiKey = Deno.env.get('GOOGLE_GENAI_API_KEY') || Deno.env.get('GEMINI_API_KEY');
    const supabase = createClient(supabaseUrl, serviceKey);

    const targets = payload.targetLangs?.length ? payload.targetLangs : ['en', 'vi'];
    const register = record.register || 'casual';
    const results: Array<{ targetLang: string; status: string }> = [];

    for (const targetLang of targets) {
      if (targetLang === record.sender_lang) continue;

      let translatedText = `[${targetLang.toUpperCase()}] ${record.original_text}`;
      if (geminiKey) {
        const aiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  parts: [
                    {
                      text: `Translate naturally to "${targetLang}" (${register} register). Preserve exact meaning, names, and numbers. Return only the translated text.\n\n${record.original_text}`,
                    },
                  ],
                },
              ],
            }),
          }
        );
        if (aiRes.ok) {
          const json = await aiRes.json();
          translatedText =
            json?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || translatedText;
        }
      }

      const { error } = await supabase.from('message_translations').upsert({
        message_id: record.id,
        target_lang: targetLang,
        translated_text: translatedText,
        register,
      });

      results.push({ targetLang, status: error ? 'error' : 'ok' });
    }

    return new Response(JSON.stringify({ messageId: record.id, results }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500 });
  }
});
