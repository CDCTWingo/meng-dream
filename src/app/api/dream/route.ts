import { NextRequest, NextResponse } from 'next/server';
import { SYSTEM_PROMPT, DISCLAIMER, filterContent } from '@/lib/prompt';
import { verifyJwt } from '@/lib/jwt';
import { getUserById, getUnlockedCount, createDreamRecord } from '@/lib/db';

const AI_BASE_URL = process.env.AI_BASE_URL || 'https://www.shenve10.com/v1/chat/completions';
const AI_API_KEY = process.env.AI_API_KEY || '';
const AI_MODEL = process.env.AI_MODEL || 'gpt-5.5';

async function callAI(dreamText: string): Promise<string> {
  const response = await fetch(AI_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${AI_API_KEY}`,
    },
    body: JSON.stringify({
      model: AI_MODEL,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: `请为我解梦：\n\n${dreamText}` },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI API error ${response.status}: ${errorText}`);
  }

  const data = await response.json();
  if (!data.choices || data.choices.length === 0) {
    throw new Error('AI returned empty response');
  }

  return data.choices[0].message.content;
}

export async function POST(request: NextRequest) {
  try {
    // 验证登录
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '请先登录' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload) {
      return NextResponse.json({ error: '登录已过期，请重新登录' }, { status: 401 });
    }

    const dbUser = getUserById(payload.userId);
    if (!dbUser) {
      return NextResponse.json({ error: '用户不存在' }, { status: 401 });
    }

    // 检查未解锁数量
    const unlockedCount = getUnlockedCount(dbUser.id);
    if (unlockedCount >= 3) {
      return NextResponse.json(
        { error: '您有 3 个未解锁的梦境报告，请先解锁后继续使用', code: 'TOO_MANY_LOCKED' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { dream } = body;

    if (!dream || typeof dream !== 'string') {
      return NextResponse.json({ error: '请输入梦境内容' }, { status: 400 });
    }

    const trimmed = dream.trim();
    if (trimmed.length < 5) {
      return NextResponse.json({ error: '梦境描述太短，请至少输入5个字' }, { status: 400 });
    }

    if (trimmed.length > 500) {
      return NextResponse.json({ error: '梦境描述不能超过500字' }, { status: 400 });
    }

    // 调用 AI
    let content = '';
    let lastError: Error | null = null;

    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        content = await callAI(trimmed);
        if (content.trim().length > 0) break;
      } catch (e) {
        lastError = e as Error;
        if (attempt < 2) {
          await new Promise(r => setTimeout(r, (attempt + 1) * 2000));
        }
      }
    }

    if (content.trim().length === 0) {
      throw lastError || new Error('AI 返回空内容');
    }

    content = filterContent(content);
    const result = content.trim() + '\n\n' + DISCLAIMER;

    // 存数据库（未解锁）
    const record = createDreamRecord(dbUser.id, trimmed, result);

    // 只返回第一部分（未解锁状态），同时返回完整报告用于前端预览
    const firstPart = extractFirstPart(result);

    return NextResponse.json({
      content: firstPart,
      fullReport: result,
      recordId: record.id,
      unlocked: false,
    });
  } catch (error) {
    console.error('Dream API error:', error);
    return NextResponse.json(
      { error: '解梦服务暂时不可用，请稍后再试' },
      { status: 500 }
    );
  }
}

// 提取第一部分（周公解梦释义）
function extractFirstPart(report: string): string {
  const lines = report.split('\n');
  const result: string[] = [];
  let inFirst = false;

  for (const line of lines) {
    if (/^一[、．.]\s*/.test(line)) {
      inFirst = true;
      result.push(line);
      continue;
    }
    if (inFirst && /^二[、．.]\s*/.test(line)) {
      break;
    }
    if (inFirst) {
      result.push(line);
    }
  }

  if (result.length === 0) {
    return '报告生成中...';
  }

  return result.join('\n') + '\n\n【⚠️ 完整报告需付费解锁，解锁后可查看全部五部分解读】';
}
