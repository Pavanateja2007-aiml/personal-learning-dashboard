import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();

app.use(express.json({ limit: '1mb' }));

type MentorAction =
  | 'summarize'
  | 'quiz'
  | 'revision_questions'
  | 'explain'
  | 'knowledge_gaps'
  | 'next_topics'
  | 'weekly_summary'
  | 'personalized_plan';

const ALLOWED_ACTIONS = new Set<MentorAction>([
  'summarize',
  'quiz',
  'revision_questions',
  'explain',
  'knowledge_gaps',
  'next_topics',
  'weekly_summary',
  'personalized_plan',
]);

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && key.length > 10);
}

app.get('/api/ai/status', (_req, res) => {
  res.json({
    configured: isGeminiConfigured(),
    model: 'gemini-4-hydrogen',
  });
});

app.post('/api/ai/mentor', async (req, res) => {
  if (!isGeminiConfigured()) {
    return res.status(503).json({
      configured: false,
      error:
        'AI Mentor is not connected yet. Configure GEMINI_API_KEY in Settings -> Secrets to enable live AI analysis.',
    });
  }

  const { action, prompt, context } = req.body ?? {};
  if (typeof action !== 'string' || !ALLOWED_ACTIONS.has(action as MentorAction)) {
    return res.status(400).json({ error: 'Invalid AI Mentor action requested.' });
  }

  const sanitizedPrompt = typeof prompt === 'string' ? prompt.slice(0, 3000).trim() : '';
  const sanitizedContext =
    typeof context === 'string'
      ? context.slice(0, 12000)
      : context && typeof context === 'object'
        ? JSON.stringify(context).slice(0, 12000)
        : '';

  const instructionMap: Record<MentorAction, string> = {
    summarize:
      'Produce a concise, structured technical summary of the provided AI/ML study record with key takeaways, core mathematical intuition, and practical implementation points.',
    quiz:
      'Generate 5 targeted technical multiple-choice or short-answer quiz questions based on the provided AI/ML learning record, with a hidden/clearly separated Answer Key at the bottom.',
    revision_questions:
      'Generate 6 active-recall spaced-repetition revision questions targeting weak spots, derivations, edge cases, and implementation gotchas from the provided learning record.',
    explain:
      'Explain the requested AI/ML concept clearly from first principles: intuition, mathematical formulation, concrete PyTorch/Python mental model, and common misconceptions.',
    knowledge_gaps:
      'Analyze the user’s recorded AI/ML study history, understanding levels, and roadmap status to pinpoint specific conceptual gaps, missing prerequisites, and topics needing deeper practice.',
    next_topics:
      'Based on the user’s study history and roadmap progress, recommend the next 4 highest-leverage AI/ML topics to study in logical dependency order, with a brief rationale for each.',
    weekly_summary:
      'Synthesize a crisp weekly engineering study brief covering total study cadence, strongest domains, topics needing revision, and concrete goals for next week based only on the supplied records.',
    personalized_plan:
      'Create a focused 7-day LEARN -> PRACTICE -> BUILD study plan tailored strictly to the user’s recorded topics, weak understanding scores, and active projects.',
  };

  try {
    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const userContent = [
      `Requested Mode: ${action}`,
      sanitizedPrompt ? `User Focus / Question:\n${sanitizedPrompt}` : '',
      sanitizedContext ? `User Learning Data Context:\n${sanitizedContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: userContent || 'Provide a concise AI/ML study framework.',
      config: {
        systemInstruction:
          'You are a rigorous senior AI/ML engineering mentor inside the AI/ML Mastery Journey command center. ' +
          'Base your analysis strictly on the provided user records without fabricating past sessions. ' +
          'Use clean Markdown headings, crisp technical terminology, and clear bullet points. ' +
          instructionMap[action as MentorAction],
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const output = response.text?.trim();
    if (!output) {
      return res.status(502).json({ error: 'The AI model returned an empty response. Please try again.' });
    }

    return res.json({
      configured: true,
      action,
      output,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected AI service error';
    console.error('AI Mentor server error:', message);
    return res.status(502).json({
      configured: true,
      error: 'Unable to reach Gemini right now. Please verify your API key in Settings -> Secrets and try again.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AI/ML Mastery Journey server running on http://0.0.0.0:${PORT}`);
  });
}

// On Vercel the app is run by api/index.ts, so do not open a port there.
if (!process.env.VERCEL) {
  startServer();
}

export default app;
