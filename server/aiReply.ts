import { GoogleGenAI } from '@google/genai';
import { VALIDATION_LIMITS, type AiReplyTone } from '../src/shared/validation.ts';

function toneGuidance(tone: AiReplyTone): string {
  switch (tone) {
    case 'hinglish':
      return 'Reply naturally in friendly Hinglish (Hindi written in Roman/English letters, e.g. "Namaste! Hamari shop subah 9 se shaam 8 baje tak khuli rehti hai.").';
    case 'hindi':
      return 'Reply naturally in polite, simple Hindi (Devanagari script).';
    case 'professional':
      return 'Reply in a polite, concise, professional English tone suitable for business customers.';
    case 'english':
    default:
      return 'Reply naturally in warm, casual, clear English.';
  }
}

/**
 * Generates a short WhatsApp reply using the user's own Gemini API key (gemini-2.5-flash),
 * optional per-rule custom instructions, and optional shared knowledge base.
 * Never logs or exposes the API key.
 */
export async function generateAiAutoReply(input: {
  apiKey: string;
  knowledgeBase?: string;
  customPrompt?: string;
  tone: AiReplyTone;
  incomingMessage: string;
}): Promise<string> {
  const apiKey = input.apiKey.trim();
  const knowledgeBase = (input.knowledgeBase || '').trim().slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX);
  const customPrompt = (input.customPrompt || '').trim().slice(0, VALIDATION_LIMITS.AI_PROMPT_MAX);
  const incoming = input.incomingMessage.trim().slice(0, 800);

  if (!apiKey) {
    throw new Error('AI_KEY_MISSING: Your Gemini API key is invalid or quota exceeded. Please check your key in settings.');
  }
  if (!incoming) {
    return '';
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const sections = [
    'You are replying directly on WhatsApp on behalf of the account owner.',
    toneGuidance(input.tone),
    'Keep every reply short, natural, and helpful—maximum 2 to 3 concise sentences.',
    'Do not use markdown formatting, bullet lists, or sign-off placeholders.',
  ];

  if (customPrompt) {
    sections.push('', 'Specific Instructions for This Rule:', customPrompt);
  }

  if (knowledgeBase) {
    sections.push('', 'Owner Information / Knowledge Base:', knowledgeBase);
  }

  if (!customPrompt && !knowledgeBase) {
    sections.push('', 'Reply politely and let the sender know the owner will get back to them soon.');
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-2.5-flash',
      input: incoming,
      system_instruction: sections.join('\n'),
      store: false,
    });

    const rawText = (interaction.output_text || '').trim();
    return rawText.slice(0, VALIDATION_LIMITS.MESSAGE_MAX);
  } catch (err) {
    const raw = err instanceof Error ? err.message : String(err);
    const lower = raw.toLowerCase();
    if (
      lower.includes('api_key_invalid') ||
      lower.includes('api key not valid') ||
      lower.includes('invalid api key') ||
      lower.includes('permission_denied') ||
      lower.includes('resource_exhausted') ||
      lower.includes('quota') ||
      /\b400\b/.test(lower) ||
      /\b401\b/.test(lower) ||
      /\b403\b/.test(lower) ||
      /\b429\b/.test(lower)
    ) {
      throw new Error('Your Gemini API key is invalid or quota exceeded. Please check your key in settings.');
    }
    throw err;
  }
}
