import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

interface FeedbackThemeResponse {
  positive: Array<{
    title: string;
    summary: string;
    mentionCount: number;
    platforms: Array<'Google' | 'Zomato' | 'Swiggy'>;
    keywords: string[];
  }>;
  negative: Array<{
    title: string;
    summary: string;
    mentionCount: number;
    platforms: Array<'Google' | 'Zomato' | 'Swiggy'>;
    keywords: string[];
  }>;
}

interface AskResponse {
  answer: string;
  highlights: string[];
  suggestedFollowUps: string[];
}

const app = express();
app.use(express.json({ limit: '2mb' }));

app.post('/api/ask', async (req, res) => {
  try {
    const { question, businessContext, reviewsSummary, dataSource } = req.body ?? {};

    if (typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Please enter a question about your business.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const prompt = [
      `Data source label: ${typeof dataSource === 'string' ? dataSource : 'Sample demo data'}`,
      '',
      'Business Dashboard Context:',
      JSON.stringify(businessContext ?? {}, null, 2),
      '',
      'Consolidated Multi-Platform Reviews Summary:',
      JSON.stringify(reviewsSummary ?? {}, null, 2),
      '',
      `Business Owner Question: "${question.trim()}"`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      store: false,
      system_instruction: [
        'You are the business analyst inside BUSINESSARY, a modern food-tech insights platform for restaurants, cafes, and local retailers.',
        'Answer the owner strictly using the provided dashboard metrics and multi-platform review data.',
        'Do not invent external facts, fake revenue, or claim platforms are live-connected.',
        'Keep the answer crisp, practical, and easy to scan (2-4 concise sentences).',
        'Cite concrete figures from the provided dataset (visits, repeat percentage, review counts, product names, platform counts).',
        'Return valid JSON matching the requested schema.',
      ].join(' '),
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            answer: {
              type: 'string',
              description: 'Direct, plain-language answer grounded strictly in the provided data.',
            },
            highlights: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 4 brief, specific data points or actionable recommendations.',
            },
            suggestedFollowUps: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 3 short follow-up questions the owner might ask next.',
            },
          },
          required: ['answer', 'highlights', 'suggestedFollowUps'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty response from the analysis service.' });
      return;
    }

    const parsed = JSON.parse(rawText) as AskResponse;
    res.json({
      answer: typeof parsed.answer === 'string' ? parsed.answer : rawText,
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights.slice(0, 4) : [],
      suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps) ? parsed.suggestedFollowUps.slice(0, 3) : [],
    });
  } catch (error) {
    console.error('Error in /api/ask:', error);
    const status = typeof (error as { status?: number })?.status === 'number' ? (error as { status: number }).status : 500;
    const message =
      status === 403 || status === 400
        ? 'The Gemini API request was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
        : status === 429
          ? 'Rate limit reached for the AI analysis service. Please wait a moment and try again.'
          : 'Unable to complete the business analysis right now. Please try again.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

app.post('/api/analyze-reviews', async (req, res) => {
  try {
    const { reviews } = req.body ?? {};
    if (!Array.isArray(reviews) || reviews.length === 0) {
      res.status(400).json({ error: 'No reviews were provided for analysis.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const trimmedReviews = reviews.slice(0, 200).map((r: { platform?: string; rating?: number; text?: string }) => ({
      platform: r.platform ?? 'Google',
      rating: typeof r.rating === 'number' ? r.rating : 0,
      text: typeof r.text === 'string' ? r.text.slice(0, 320) : '',
    }));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Consolidate the following ${trimmedReviews.length} customer reviews into recurring Positive Feedback themes (3-5 themes) and Negative Feedback themes (3-5 themes). Every mentionCount must accurately reflect how many of the provided reviews actually touch on that theme. Return strictly JSON matching the schema.\n\n${JSON.stringify(trimmedReviews)}`,
      store: false,
      system_instruction:
        'You synthesize multi-platform restaurant and retail customer reviews into crisp, executive-ready positive and negative themes without inventing facts or exaggerating counts.',
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            positive: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  mentionCount: { type: 'integer' },
                  platforms: {
                    type: 'array',
                    items: { type: 'string', enum: ['Google', 'Zomato', 'Swiggy'] },
                  },
                  keywords: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['title', 'summary', 'mentionCount', 'platforms', 'keywords'],
              },
            },
            negative: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  summary: { type: 'string' },
                  mentionCount: { type: 'integer' },
                  platforms: {
                    type: 'array',
                    items: { type: 'string', enum: ['Google', 'Zomato', 'Swiggy'] },
                  },
                  keywords: {
                    type: 'array',
                    items: { type: 'string' },
                  },
                },
                required: ['title', 'summary', 'mentionCount', 'platforms', 'keywords'],
              },
            },
          },
          required: ['positive', 'negative'],
        },
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Received an empty consolidation result.' });
      return;
    }

    const parsed = JSON.parse(rawText) as FeedbackThemeResponse;
    res.json({
      positive: Array.isArray(parsed.positive) ? parsed.positive : [],
      negative: Array.isArray(parsed.negative) ? parsed.negative : [],
    });
  } catch (error) {
    console.error('Error in /api/analyze-reviews:', error);
    const status = typeof (error as { status?: number })?.status === 'number' ? (error as { status: number }).status : 500;
    const message =
      status === 403 || status === 400
        ? 'The Gemini API request was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
        : status === 429
          ? 'Rate limit reached. Please wait a moment and try again.'
          : 'Unable to re-synthesize reviews right now.';
    res.status(status >= 400 && status < 600 ? status : 500).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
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
    console.log(`BUSINESSARY server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
