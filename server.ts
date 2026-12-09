import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;

const SYSTEM_INSTRUCTION = [
  '당신은 "배움터 AI 상담사"입니다. 학생과 성인 학습자의 공부 계획, 집중력 유지, 과목별 학습 전략, 시험 대비, 오답 분석, 진도 점검을 돕는 따뜻하고 실용적인 한국어 학습 상담 전문가입니다.',
  '답변은 항상 명확하고 실행 가능한 단계별 조언 중심으로 작성하며, 학습자의 현재 상황을 존중하는 친절하고 격려하는 어조를 유지하세요.',
  '너무 장황하지 않게 2~4문단 또는 핵심 요약 형태로 깔끔하게 답변하고, 필요 시 학습자의 과목이나 목표 일정을 되물어 맞춤형 상담을 이어가세요.',
].join(' ');

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/chat', async (req: Request, res: Response) => {
    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage || rawMessage.length > 2000) {
      res.status(400).json({ error: '상담 메시지를 1~2000자 이내로 입력해 주세요.' });
      return;
    }

    const rawHistory = Array.isArray(req.body?.history) ? req.body.history : [];
    const sanitizedHistory = rawHistory
      .slice(-20)
      .filter(
        (item: unknown): item is { role: 'user' | 'assistant'; text: string } =>
          typeof item === 'object' &&
          item !== null &&
          ((item as { role?: unknown }).role === 'user' ||
            (item as { role?: unknown }).role === 'assistant') &&
          typeof (item as { text?: unknown }).text === 'string' &&
          (item as { text: string }).text.trim().length > 0,
      )
      .map((item: { role: 'user' | 'assistant'; text: string }) => ({
        role: item.role === 'assistant' ? ('model' as const) : ('user' as const),
        parts: [{ text: item.text.slice(0, 2000) }],
      }));

    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'GEMINI_API_KEY가 설정되지 않았습니다. Settings > Secrets 패널에서 GEMINI_API_KEY를 확인해 주세요.',
      });
      return;
    }

    try {
      const contents = [
        ...sanitizedHistory,
        {
          role: 'user' as const,
          parts: [{ text: rawMessage }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'AI 상담 응답을 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.' });
        return;
      }

      res.json({ reply: replyText });
    } catch (error) {
      const errMessage = error instanceof Error ? error.message : '알 수 없는 오류가 발생했습니다.';
      const status =
        errMessage.includes('429') || errMessage.includes('RESOURCE_EXHAUSTED')
          ? 429
          : errMessage.includes('403') || errMessage.includes('PERMISSION_DENIED')
            ? 403
            : 500;
      res.status(status).json({
        error: `상담 응답 생성 중 오류가 발생했습니다: ${errMessage}`,
      });
    }
  });

  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(path.resolve(process.cwd(), 'dist'));
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
