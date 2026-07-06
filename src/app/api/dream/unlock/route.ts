import { NextRequest, NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { getUserById, unlockDreamRecord, getRecordById } from '@/lib/db';
import { getUserInfo, deductBalance } from '@/lib/sharkai';

export async function POST(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ error: '未登录' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload) { return NextResponse.json({ error: "无效 token" }, { status: 401 }); }
    const dbUser = getUserById(payload.userId);
    if (!dbUser) {
      return NextResponse.json({ error: '用户不存在' }, { status: 401 });
    }

    const { recordId } = await request.json();
    if (!recordId) {
      return NextResponse.json({ error: '缺少 recordId' }, { status: 400 });
    }

    // 检查记录是否已解锁
    const record = getRecordById(recordId, dbUser.id);
    if (!record) {
      return NextResponse.json({ error: '记录不存在' }, { status: 404 });
    }
    if (record.unlocked) {
      return NextResponse.json({ error: '已解锁', record }, { status: 400 });
    }

    // 检查余额
    const xiakeUser = await getUserInfo(dbUser.access_token);
    if (xiakeUser.balance < 1) {
      return NextResponse.json({ error: '余额不足，请先充值', balance: xiakeUser.balance }, { status: 400 });
    }

    // 扣款（幂等订单号）
    const appOrderNo = `meng-${dbUser.xiake_user_id}-${recordId}-${Date.now()}`;
    const deductResult = await deductBalance(
      dbUser.access_token,
      1,
      appOrderNo,
      '周公解梦 - 解锁梦境报告'
    );

    // 更新本地记录
    unlockDreamRecord(recordId, dbUser.id, appOrderNo);

    return NextResponse.json({
      success: true,
      balance: deductResult.balanceAfter,
      record: getRecordById(recordId, dbUser.id),
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '解锁失败';
    console.error('[dream/unlock] error:', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
