import { NextRequest, NextResponse } from 'next/server';
import { verifyJwt } from '@/lib/jwt';
import { getUserById, upsertUser, getUnlockedCount } from '@/lib/db';
import { getUserInfo, refreshTokenApi } from '@/lib/sharkai';

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return NextResponse.json({ user: null, error: '未登录' }, { status: 401 });
    }

    const payload = await verifyJwt(token);
    if (!payload) { return NextResponse.json({ user: null, error: "无效 token" }, { status: 401 }); }
    const dbUser = getUserById(payload.userId);
    if (!dbUser) {
      return NextResponse.json({ user: null, error: '用户不存在' }, { status: 401 });
    }

    // 尝试刷新 token
    let accessToken = dbUser.access_token;
    try {
      if (dbUser.refresh_token) {
        const refreshed = await refreshTokenApi(dbUser.refresh_token);
        accessToken = refreshed.accessToken;
        upsertUser(dbUser.xiake_user_id, {
          nickname: dbUser.nickname,
          avatar: dbUser.avatar,
          access_token: refreshed.accessToken,
          refresh_token: refreshed.refreshToken,
          token_expires_at: Math.floor(Date.now() / 1000) + (refreshed.expiresIn || 7200),
        });
      }
    } catch {
      // 刷新失败就用旧 token
    }

    // 获取最新用户信息（含余额）
    let balance = 0;
    try {
      const xiakeUser = await getUserInfo(accessToken);
      balance = xiakeUser.balance;
    } catch {
      // 获取失败就返回 0
    }

    // 检查未解锁数量
    const unlockedCount = getUnlockedCount(dbUser.id);

    return NextResponse.json({
      user: {
        id: dbUser.id,
        nickname: dbUser.nickname,
        avatar: dbUser.avatar,
        xiakeUserId: dbUser.xiake_user_id,
        balance,
        unlockedCount,
      },
    });
  } catch (error: unknown) {
    console.error('[auth/me] error:', error);
    return NextResponse.json({ user: null, error: '未登录' }, { status: 401 });
  }
}
