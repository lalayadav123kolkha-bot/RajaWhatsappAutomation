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
 * Generates a short WhatsApp reply using the user's own Gemini API key (gemini-2.5-flash)
 * and custom knowledge base. Never logs or exposes the API key.
 */
export async function generateAiAutoReply(input: {
  apiKey: string;
  knowledgeBase: string;
  tone: AiReplyTone;
  incomingMessage: string;
}): Promise<string> {
  const apiKey = input.apiKey.trim();
  const knowledgeBase = input.knowledgeBase.trim().slice(0, VALIDATION_LIMITS.KNOWLEDGE_BASE_MAX);
  const incoming = input.incomingMessage.trim().slice(0, 800);

  if (!apiKey || !knowledgeBase || !incoming) {
    return '';
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const systemInstruction = [
    'You are replying directly on WhatsApp on behalf of the account owner.',
    toneGuidance(input.tone),
    'Keep every reply short, natural, and helpful—maximum 2 to 3 concise sentences.',
    'Do not use markdown formatting, bullet lists, or sign-off placeholders.',
    'Only state facts that are present in the owner information below. If the sender asks something not covered, politely say the owner will respond soon.',
    '',
    'Owner Information / Knowledge Base:',
    knowledgeBase,
  ].join('\n');

  const interaction = await ai.interactions.create({
    model: 'gemini-2.5-flash',
    input: incoming,
    system_instruction: systemInstruction,
    store: false,
  });

  const rawText = (interaction.output_text || '').trim();
  return rawText.slice(0, VALIDATION_LIMITS.MESSAGE_MAX);
}
