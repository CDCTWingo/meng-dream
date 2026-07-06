import { NextRequest, NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { getUserById, getRecordsByUser, getRecordById } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload) {
      return NextResponse.json({ error: '登录已过期，请重新登录' }, { status: 401 });
    }

    const dbUser = getUserById(payload.userId);
    if (!dbUser) {
      return NextResponse.json({ error: '用户不存在' }, { status: 401 });
    }

    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page') || '1');
    const limit = parseInt(url.searchParams.get('limit') || '20');
    const offset = (page - 1) * limit;

    const records = getRecordsByUser(dbUser.id, limit, offset);

    return NextResponse.json({
      records: records.map(r => ({
        id: r.id,
        dream_text: r.dream_text,
        full_report: r.unlocked ? r.full_report : extractFirstPart(r.full_report),
        unlocked: r.unlocked === 1,
        created_at: r.created_at,
        unlocked_at: r.unlocked_at,
      })),
    });
  } catch (error) {
    console.error('Records error:', error);
    return NextResponse.json({ error: '获取记录失败' }, { status: 500 });
  }
}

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

  return result.join('\n');
}
