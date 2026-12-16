export interface ParsedDailyCheckIn {
  period: 'morning' | 'evening';
  moodLabel: string;
  moodScore: number;
  prompt: string;
  reflection: string;
}

const CHECKIN_NEW_RE =
  /^Daily\s+(morning|evening)\s+check-in\s*[—–-]\s*Feeling\s+([A-Za-z]+)\s*\((\d)\s*\/\s*5\)\.\s*For\s+"([^"]+)":\s*([\s\S]+)$/i;

const CHECKIN_LEGACY_RE =
  /^\[Daily\s+(morning|evening)\s+check-in\s*[—–-]\s*Mood:\s*([A-Za-z]+)\s*\((\d)\s*\/\s*5\)\]\s*Prompt:\s*"([^"]+)"\s*Reflection:\s*([\s\S]+)$/i;

export function parseDailyCheckInMessage(text: string): ParsedDailyCheckIn | null {
  const trimmed = String(text || '').trim();
  const match = trimmed.match(CHECKIN_NEW_RE) || trimmed.match(CHECKIN_LEGACY_RE);
  if (!match) return null;

  return {
    period: match[1].toLowerCase() === 'evening' ? 'evening' : 'morning',
    moodLabel: match[2].trim(),
    moodScore: Number(match[3]) || 4,
    prompt: match[4].trim(),
    reflection: match[5].trim(),
  };
}

function formatNaturalActionEcho(rawReflection: string): string {
  const cleaned = rawReflection
    .trim()
    .replace(/[.!?]+$/, '')
    .replace(/\s+/g, ' ');
  if (!cleaned) return '';

  return cleaned
    .replace(/^(?:i\s+want\s+to|i'm\s+going\s+to|going\s+to|gonna|need\s+to|want\s+to|plan\s+to|aiming\s+to|hope\s+to|trying\s+to)\s+/i, '')
    .replace(/\bmy\b/gi, 'your')
    .replace(/\bi'm\b/gi, "you're")
    .replace(/\bi\b/g, 'you');
}

function analyzeCheckInResponse(parsed: ParsedDailyCheckIn): string {
  const lowerMood = parsed.moodLabel.toLowerCase();
  const lower = parsed.reflection.toLowerCase();
  const echoedGoal = formatNaturalActionEcho(parsed.reflection);

  const hasFitness = /\b(run|jog|workout|gym|lift|exercise|walk|hike|bike|yoga|stretch|swim|cardio|training|miles?)\b/i.test(lower);
  const hasConnection = /\b(mom|mother|dad|father|parents?|family|friend|sister|brother|partner|wife|husband|kid|son|daughter|call|text|check in on|coffee with|dinner with)\b/i.test(lower);
  const hasWorkShip = /\b(ship|launch|build|code|coding|bug|fix|deploy|project|deck|presentation|report|proposal|design|write|writing|draft|meeting|client|deliver|finish|submit|work)\b/i.test(lower);
  const hasLearning = /\b(study|read|reading|learn|practice|course|chapter|research)\b/i.test(lower);
  const hasRest = /\b(rest|sleep|unwind|relax|meditate|breathe|recover|slow down|off|quiet)\b/i.test(lower);
  const hasErrands = /\b(clean|organize|grocer|errand|laundry|cook|meal prep|budget|bills|taxes|inbox)\b/i.test(lower);

  let opener = '';
  if (lowerMood === 'phenomenal' || parsed.moodScore >= 5) {
    opener = `Love that you're feeling **Phenomenal** this ${parsed.period} — what a great headspace to lock in something meaningful.`;
  } else if (lowerMood === 'good' || parsed.moodScore === 4) {
    opener = `Feeling **Good** going into your ${parsed.period} is a solid foundation to build real momentum on.`;
  } else if (lowerMood === 'steady' || parsed.moodScore === 3) {
    opener = `Steady energy is honestly underrated — calm consistency gets more done than frantic sprints.`;
  } else if (lowerMood === 'low' || parsed.moodScore === 2) {
    opener = `Thanks for being honest about feeling **Low** today. You don't have to force giant energy to still make this feel worthwhile.`;
  } else {
    opener = `It takes real self-awareness to pause when you're feeling **Overwhelmed**. Let's keep the bar gentle and realistic.`;
  }

  const intentParts: string[] = [];
  if (hasFitness && hasConnection) {
    intentParts.push(
      `Pairing movement with real human connection (${echoedGoal}) hits both physical momentum and what actually grounds a day.`
    );
    intentParts.push(
      `Once you get moving, your energy naturally carries right into that conversation — or calling right after your cooldown feels effortless.`
    );
  } else if (hasFitness) {
    intentParts.push(
      `Focusing on ${echoedGoal} is one of the cleanest ways to turn good energy into lasting momentum for the rest of your day.`
    );
  } else if (hasConnection) {
    intentParts.push(
      `Making time for ${echoedGoal} is the kind of priority that always feels deeply worth it afterward, even on a busy schedule.`
    );
  } else if (hasWorkShip) {
    intentParts.push(
      `Targeting ${echoedGoal} gives you a clear, tangible finish line — once that centerpiece is done, everything else feels lighter.`
    );
  } else if (hasLearning) {
    intentParts.push(
      `Carving out focused space for ${echoedGoal} compounds fast when you give it an uninterrupted window.`
    );
  } else if (hasRest) {
    intentParts.push(
      `Protecting space to ${echoedGoal} shows real intentionality — recovery isn't passive, it's how you keep your edge sharp.`
    );
  } else if (hasErrands) {
    intentParts.push(
      `Knock out ${echoedGoal} cleanly and you buy back mental bandwidth for everything else.`
    );
  } else {
    intentParts.push(
      `${echoedGoal.charAt(0).toUpperCase() + echoedGoal.slice(1)} is clear, grounded, and completely doable today.`
    );
  }

  let closing = '';
  if (parsed.moodScore <= 2) {
    closing = `Go at your own pace — finishing even one piece of that today counts as a real win. I'm rooting for you; want to chat through anything else on your mind?`;
  } else if (parsed.period === 'evening') {
    closing = `Notice that progress when you wind down tonight — what else is on your radar right now?`;
  } else {
    closing = `Zero overthinking needed: just ride this energy straight into making it happen. Anything else you want to bounce around today?`;
  }

  return [opener, intentParts.join(' '), closing].join('\n\n');
}

function buildNaturalConversationReply(query: string): string {
  const trimmed = query.trim();
  const lower = trimmed.toLowerCase();

  // Notice explicit user frustration or pivot cues ("robotic", "separate", "by the way", etc.)
  if (/\b(robotic|boilerplate|repetitive|looping|different topic|separate|change the subject|never mind that)\b/i.test(lower)) {
    return "Fair catch — dropping the canned responses and switching gears cleanly with you. What would you actually like to talk about or work through right now?";
  }

  // Food / coffee / tasting / sensory experiences
  if (/\b(espresso|coffee|latte|matcha|tea|roast|bean|brew|caffeine|food|dinner|lunch|breakfast|cooking|recipe|wine|music|album|song|book|movie|show)\b/i.test(lower)) {
    const itemMatch = trimmed.match(/\b(espresso roast|espresso|coffee|latte|matcha|tea|roast|album|song|book|movie|show|recipe|dinner|lunch)\b/i);
    const subject = itemMatch ? itemMatch[1].toLowerCase() : 'that';
    return `Ooh, nice — enjoying a new ${subject} is one of those small rituals that genuinely elevates an afternoon. Are you leaning toward something bright and citrusy, or richer with chocolatey notes?`;
  }

  // Gratitude / appreciation / positive short remarks
  if (/^(thanks|thank you|awesome|great|nice|cool|love it|sounds good|got it|sweet|perfect|helpful)[!. ]*$/i.test(lower)) {
    return "Anytime — glad that hits the mark. What else is on your mind?";
  }

  // Questions
  if (
    trimmed.endsWith('?') ||
    /^(?:what|how|why|when|where|who|which|can|could|would|should|is|are|do|did|have|will)\b/i.test(lower)
  ) {
    const cleanSubject = trimmed.replace(/\?+$/, '').trim();
    return `Good question on "${cleanSubject}". Right now I'm running in offline mode without cloud LLM access, so I want to be upfront rather than guess at specifics — if you want a structured breakdown or draft options tailored to a message or decision, tell me the angle and I'll jump right in.`;
  }

  // General updates, thoughts, or separate casual sharing — echo naturally without demanding clarification
  const naturalMirror = formatNaturalActionEcho(trimmed);
  if (trimmed.length <= 100 && naturalMirror) {
    return `Gotcha — ${naturalMirror.charAt(0).toLowerCase() + naturalMirror.slice(1)}. Sounds like a nice shift of pace; feel free to share more or switch wherever you want to take things next.`;
  }

  return `I hear you — switching gears right alongside you on this. Let me know how you'd like to explore it or if you want to bounce ideas around.`;
}

/**
 * High-EQ, intent-first companion fallback used when cloud/local LLMs are offline.
 */
export function generateNaturalCompanionFallback(
  query: string,
  history: any[] = [],
  responseStyle: 'professional' | 'warm' | 'concise' | 'all' = 'all'
): string {
  void history;
  const trimmed = String(query || '').trim();
  const lower = trimmed.toLowerCase();

  // 1. Daily Check-In Rituals (analyze mood + concrete reflection intent immediately)
  const checkIn = parseDailyCheckInMessage(trimmed);
  if (checkIn) {
    return analyzeCheckInResponse(checkIn);
  }

  // 2. Responding to someone / Communication advice / Message drafting
  const isResponseRequest =
    lower.includes('respond') ||
    lower.includes('reply') ||
    lower.includes('what should i say') ||
    lower.includes('what do i say') ||
    lower.includes('how to say') ||
    lower.includes('how do i tell') ||
    lower.includes('how should i tell') ||
    lower.includes('what to tell') ||
    lower.includes('said to me') ||
    lower.includes('they said') ||
    lower.includes('he said') ||
    lower.includes('she said') ||
    lower.includes('message back') ||
    lower.includes('draft an email') ||
    lower.includes('draft a message') ||
    lower.includes('how to answer');

  if (isResponseRequest) {
    const quoteMatch =
      trimmed.match(/["'“]([^"'”]+)["'”]/) ||
      trimmed.match(/(?:said|wrote|messaged|told me)[:\s]+([^.?!]+)/i);
    const contextualSubject = quoteMatch
      ? `regarding "${quoteMatch[1].trim()}"`
      : 'to address their message directly';

    if (responseStyle === 'professional') {
      return [
        `Here is a **Professional & Direct** response draft ${contextualSubject}:`,
        '',
        '> "Thank you for following up and sharing this perspective. To make sure we\'re completely aligned, I\'ve reviewed your note and want to be clear about where things stand. Let\'s focus on the concrete next steps so we can resolve this effectively."',
        '',
        '💡 **Tactical Execution:** Send this when clarity and boundary preservation are critical. It acknowledges their input without making unwarranted concessions or overcommitting.',
      ].join('\n');
    }

    if (responseStyle === 'warm') {
      return [
        `Here is a **Warm & Collaborative** response draft ${contextualSubject}:`,
        '',
        '> "I appreciate you reaching out and being open with me. I hear where you\'re coming from, and I want to make sure we find a solution that works for both of us. Let\'s take a quick moment to connect and address the core points together."',
        '',
        '💡 **Tactical Execution:** Best for de-escalating friction or defensiveness. It validates their feelings first, opening up space for shared problem-solving.',
      ].join('\n');
    }

    if (responseStyle === 'concise') {
      return [
        `Here is a **Concise & Minimal** response draft ${contextualSubject}:`,
        '',
        '> "Thanks for letting me know. I\'ve noted this and will review and follow up with you shortly."',
        '',
        '💡 **Tactical Execution:** Fast, polite, and low-friction. Moves the conversation forward in one sentence without inviting debate.',
      ].join('\n');
    }

    return [
      `Here are three tailored, high-impact ways you can respond ${contextualSubject}:`,
      '',
      '💼 **Option 1: Professional & Direct** *(Best for clarity, keeping boundaries, and moving forward)*',
      '> "Thank you for following up and sharing this perspective. To make sure we\'re completely aligned, I\'ve reviewed your note and want to be clear about where things stand. Let\'s focus on the concrete next steps so we can resolve this effectively."',
      '',
      '🤝 **Option 2: Warm & Collaborative** *(Best for de-escalation, empathy, and relationship building)*',
      '> "I appreciate you reaching out and being open with me. I hear where you\'re coming from, and I want to make sure we find a solution that works for both of us. Let\'s take a quick moment to connect and address the core points together."',
      '',
      '⚡ **Option 3: Concise & Minimal** *(Best for low friction, high efficiency, and setting polite boundaries)*',
      '> "Thanks for letting me know. I\'ve noted this, and I\'ll review it and get back to you with the finalized details shortly."',
      '',
      '💡 **Tactical Tip:** If tension is high, pick Option 2 to disarm defensiveness. If they\'re crossing boundaries or asking for immediate commitments, Option 1 or 3 prevents overpromising while maintaining full composure.',
    ].join('\n');
  }

  // 3. Explicit Action Planning Requests (avoid bare "goal" trigger so personal reflections stay conversational)
  if (
    lower.includes('plan') ||
    lower.includes('steps') ||
    lower.includes('how to start') ||
    lower.includes('execute')
  ) {
    return [
      'Here is a focused, 3-step execution framework to tackle this effectively:',
      '',
      '1. **Define the Immediate Milestone**: Break the overarching objective down into a single high-leverage task that takes less than 30 minutes to finish.',
      '2. **Eliminate Friction & Decision Fatigue**: Prepare your tools, clear all unrelated browser tabs, and set a dedicated 25-minute focus sprint.',
      '3. **Review & Iterate**: Calibrate your progress against the outcome rather than hours spent, then lock in your next step.',
      '',
      'Which specific part of this would you like to knock out first?',
    ].join('\n');
  }

  // 4. Greetings & Warm Connection
  if (/^(hi|hello|hey|good morning|good afternoon|good evening|how are you|what's up)\b/i.test(lower)) {
    return "Hey! Great to connect with you today. What's on your mind right now?";
  }

  // 5. Natural Conversation & Topic-Switching Handler
  return buildNaturalConversationReply(trimmed);
}
