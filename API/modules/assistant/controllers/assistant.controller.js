'use strict';

const { asyncHandler } = require('../../../core/middleware/async.middleware');
const { AppError, ValidationError } = require('../../../core/errors/types');

const MAX_MESSAGE_LENGTH = 1200;
const supportedLanguages = new Set(['ar', 'fr', 'en']);

const languageLabels = {
  ar: 'العربية',
  fr: 'français',
  en: 'English',
};

const messages = {
  ar: {
    missingKey: 'لم يتم إعداد مفتاح Gemini بعد. تواصل مع مسؤول النظام.',
    unavailable: 'المساعد غير متاح الآن. يرجى المحاولة لاحقًا.',
    emptyReply: 'لم أتمكن من إعداد إجابة الآن. أعد صياغة سؤالك من فضلك.',
  },
  fr: {
    missingKey: 'La clé Gemini n’est pas encore configurée. Contactez l’administrateur.',
    unavailable: 'L’assistant est indisponible pour le moment. Réessayez plus tard.',
    emptyReply: 'Je n’ai pas pu préparer de réponse. Veuillez reformuler votre question.',
  },
  en: {
    missingKey: 'The Gemini key has not been configured yet. Contact the administrator.',
    unavailable: 'The assistant is unavailable right now. Please try again later.',
    emptyReply: 'I could not prepare a response. Please rephrase your question.',
  },
};

function getLanguage(value) {
  return supportedLanguages.has(value) ? value : 'fr';
}

function getSystemInstruction(language, page) {
  return `You are the REMESS Manager in-app guidance assistant. Your sole purpose is to help authenticated users navigate and understand this financial management system.
Current page path: ${page || '/'}.
The available modules are: dashboard, projects, categories, Bailleurs, bank accounts, budget lines, operations, reports, users, and activity logs. Explain navigation and high-level workflows; do not claim to have live access to financial data, accounts, documents, or user records.
Do not request passwords, access tokens, banking details, account numbers, or any personal/sensitive information. Do not invent values, permissions, outcomes, or actions. If a question falls outside REMESS Manager usage, say that you can only help with this system.
Reply in ${languageLabels[language]} with short, clear steps. Keep the answer under 180 words.`;
}

async function generateReply({ message, language, page }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'put_your_gemini_api_key_here') {
    throw new AppError(messages[language].missingKey, 'ASSISTANT_NOT_CONFIGURED', 503);
  }

  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;

  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(20_000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: getSystemInstruction(language, page) }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 350 },
      }),
    });
  } catch (error) {
    console.error('[ASSISTANT] Gemini request failed:', error.message);
    throw new AppError(messages[language].unavailable, 'ASSISTANT_UNAVAILABLE', 503);
  }

  let result = {};
  try {
    result = await response.json();
  } catch {
    // Gemini response errors are handled by the generic unavailable message below.
  }

  if (!response.ok) {
    console.error('[ASSISTANT] Gemini error:', response.status, result?.error?.message || response.statusText);
    throw new AppError(messages[language].unavailable, 'ASSISTANT_UNAVAILABLE', 503);
  }

  const reply = result?.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
    .trim();

  return reply || messages[language].emptyReply;
}

const AssistantController = {
  chat: asyncHandler(async (req, res) => {
    const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    const language = getLanguage(req.body?.language);
    const page = typeof req.body?.page === 'string' ? req.body.page.slice(0, 200) : '/';

    if (!message || message.length > MAX_MESSAGE_LENGTH) {
      throw new ValidationError(`Message must be between 1 and ${MAX_MESSAGE_LENGTH} characters.`, 'message');
    }

    const reply = await generateReply({ message, language, page });
    return res.sendSuccess({ reply });
  }),
};

module.exports = AssistantController;
