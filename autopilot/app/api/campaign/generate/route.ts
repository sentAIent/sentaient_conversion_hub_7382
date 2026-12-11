import { NextResponse } from 'next/server';
import {
  CLIP_SCRIPT_LIBRARY,
  generateAbHookVariants,
  getTalentRoleById,
  hydrateScriptTemplate,
} from '@/lib/clip-studio-library';

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const {
      inputValue,
      campaignType,
      brand,
      inputType,
      media,
      videoEngine = 'mpt',
      avatarRole = 'spokesperson',
      channelId = 'social_short',
      scriptTemplateId,
    } = payload;

    if (videoEngine === 'maya_avatar_studio') {
      const role = getTalentRoleById(avatarRole);
      const tpl = scriptTemplateId ? CLIP_SCRIPT_LIBRARY.find((t) => t.id === scriptTemplateId) : null;
      const baseScript = tpl
        ? hydrateScriptTemplate(tpl.script, { brand: brand || 'sentAIent', product: inputValue || 'AI Avatar Studio' })
        : `[wave, happy] ${String(inputValue || '').trim() || `Quick update from ${brand || 'sentAIent'} — spin up talking AI avatars in seconds!`}`;
      const abVariants = generateAbHookVariants(baseScript, role.id, { brand: brand || 'sentAIent' });
      return NextResponse.json({
        success: true,
        campaign_id: `ap_avatar_${Date.now().toString(36)}`,
        status: 'architected',
        confidence: 0.99,
        viral_angle: `${role.label} • AI Avatar Studio`,
        visual_direction: `${role.tagline}. ${tpl?.directorPrompt || 'Wave warmly at 0s, nod on key benefit, smile at CTA.'}`,
        script: baseScript,
        generated_scripts: abVariants.map((v) => ({
          variant_name: v.angle,
          text: v.script,
        })),
        caption: `${baseScript.replace(/\[[^\]]+\]/g, '').trim()} #AIAvatar #${brand || 'sentAIent'}`,
        visual_style: 'raw_video',
        audio_beats: 'none',
        audio_atmos: 'none',
        audio_music: 'none',
        avatar_role: role.id,
        channel_id: channelId,
        video_engine: 'maya_avatar_studio',
        brand,
        type: campaignType,
      });
    }

    // Simulate connecting to the n8n webhook and architecting strategy
    // In production, this would be an actual fetch call to n8n or campaign-api.js
    
    // LIVE PRODUCTION: Route the request to the campaign-api orchestrator
    const backendUrl = process.env.ORCHESTRATOR_URL || 'http://127.0.0.1:8080';
    
    let id = `mock_camp_${Date.now()}`;
    try {
      // 1. Persist the campaign brief to Redis via orchestrator
      const persistResponse = await fetch(`${backendUrl}/campaign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputValue,
          campaignType,
          brand,
          inputType,
          mediaUrl: media?.url || null,
          videoEngine
        })
      });

      if (!persistResponse.ok) {
        console.warn(`Failed to persist campaign on orchestrator: ${persistResponse.status}`);
      } else {
        const data = await persistResponse.json();
        id = data.id;
      }
    } catch (err) {
      console.warn(`Orchestrator not reachable at ${backendUrl}, using mock campaign ID. Error:`, err);
    }

    // 2. Generate the actual campaign strategy using the orchestrator's Gemini proxy
    let prompt = `You are an expert AI Marketing Strategist for ${brand}. 
Create a high-converting ${campaignType} script based on this input: "${inputValue}".
Provide the response in clear sections:
[VISUAL_DIRECTION]: Describe the camera angles and visual style.
[SCRIPT]: The actual spoken script.
[CAPTION]: A social media caption with hashtags.
[VISUAL_STYLE]: Choose EXACTLY ONE from: ai_image, mindwave_kanagawa, mindwave_cymatics, mindwave_particle_swarm, raw_video
[AUDIO_BEATS]: Choose EXACTLY ONE from: none, 432hz, 528hz, theta
[AUDIO_ATMOS]: Choose EXACTLY ONE from: none, rain, forest, space, ocean
[AUDIO_MUSIC]: Choose EXACTLY ONE from: none, ambient_journey, lofi_chill, cinematic_swell`;

    if (media) {
      prompt += `\n\n[CRITICAL]: The user has provided an attached reference file (type: ${media.mimeType}). Please thoroughly analyze it and incorporate its style, theme, or content into your strategy.`;
    }

    let generatedText = "";
    try {
      const geminiPayload: any = { prompt };
      
      if (media && media.base64) {
        geminiPayload.mediaFiles = [{
          mimeType: media.mimeType,
          base64: media.base64
        }];
      }

      const generateResponse = await fetch(`${backendUrl}/proxy/gemini`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(geminiPayload)
      });

      if (!generateResponse.ok) {
        throw new Error(`Orchestrator generation failed: ${generateResponse.status}`);
      }
      const { text } = await generateResponse.json();
      generatedText = text;
    } catch (err) {
      console.warn(`Orchestrator generation unreachable. Falling back to free direct AI... Error:`, err);
      // Free LLM generation fallback
      const aiResponse = await fetch(`https://text.pollinations.ai/prompt/${encodeURIComponent(prompt)}`);
      if (aiResponse.ok) {
        generatedText = await aiResponse.text();
      } else {
        generatedText = `[VISUAL_DIRECTION] High quality visual representing ${inputValue}.\n[SCRIPT] Here is the ultimate way to level up your strategy for ${inputValue}...\n[CAPTION] Watch this! #marketing`;
      }
    }

    // 3. Parse the generated text into our frontend schema
    // (In a full OpenMontage setup, we'd also trigger the video render here)
    const visualDirMatch = generatedText.match(/\[VISUAL_DIRECTION\]([\s\S]*?)\[SCRIPT\]/i);
    const scriptMatch = generatedText.match(/\[SCRIPT\]([\s\S]*?)\[CAPTION\]/i);
    const captionMatch = generatedText.match(/\[CAPTION\]([\s\S]*?)(?:\[|$)/i);
    const visualStyleMatch = generatedText.match(/\[VISUAL_STYLE\]\s*(.*?)\s*(?:\[|$)/i);
    const audioBeatsMatch = generatedText.match(/\[AUDIO_BEATS\]\s*(.*?)\s*(?:\[|$)/i);
    const audioAtmosMatch = generatedText.match(/\[AUDIO_ATMOS\]\s*(.*?)\s*(?:\[|$)/i);
    const audioMusicMatch = generatedText.match(/\[AUDIO_MUSIC\]\s*(.*?)\s*(?:\[|$)/i);

    const liveData = {
      success: true,
      campaign_id: id,
      status: "architected",
      confidence: 0.98,
      viral_angle: "Live Generated Strategy",
      visual_direction: visualDirMatch ? visualDirMatch[1].trim() : "Standard dynamic framing.",
      script: scriptMatch ? scriptMatch[1].trim() : generatedText,
      caption: captionMatch ? captionMatch[1].trim() : "#marketing",
      visual_style: visualStyleMatch ? visualStyleMatch[1].trim().toLowerCase() : "mindwave_cymatics",
      audio_beats: audioBeatsMatch ? audioBeatsMatch[1].trim().toLowerCase() : "528hz",
      audio_atmos: audioAtmosMatch ? audioAtmosMatch[1].trim().toLowerCase() : "forest",
      audio_music: audioMusicMatch ? audioMusicMatch[1].trim().toLowerCase() : "ambient_journey",
      // In production, this would poll the OpenMontage or MPT service. For the studio preview, we provide a mock render.
      video_url: "/mock.mp4", 
      video_engine: videoEngine,
      brand,
      type: campaignType
    };

    return NextResponse.json(liveData);

  } catch (error: any) {
    console.error("Error generating campaign:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
