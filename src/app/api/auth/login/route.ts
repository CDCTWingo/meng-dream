import { NextRequest, NextResponse } from 'next/server';
import { exchangeToken, getUserInfo } from '@/lib/sharkai';
import { upsertUser } from '@/lib/db';
import { signJwt } from '@/lib/jwt';

export async function POST(request: NextRequest) {
  try {
    const { session_key } = await request.json();

    if (!session_key) {
      return NextResponse.json({ error: '缺少 session_key' }, { status: 400 });
    }

    // 1. 用 session_key 换虾壳 token
    const tokenData = await exchangeToken(session_key);

    // 2. 获取虾壳用户信息
    const xiakeUser = await getUserInfo(tokenData.accessToken);

    // 3. 本地 upsert
    const dbUser = upsertUser(xiakeUser.userId, {
      nickname: xiakeUser.nickname,
      avatar: xiakeUser.avatar,
      access_token: tokenData.accessToken,
      refresh_token: tokenData.refreshToken,
      token_expires_at: Math.floor(Date.now() / 1000) + (tokenData.expiresIn || 7200),
    });

    // 4. 签 JWT
    const jwt = await signJwt({ userId: dbUser.id, xiakeUserId: dbUser.xiake_user_id });

    return NextResponse.json({
      token: jwt,
      user: {
        id: dbUser.id,
        nickname: dbUser.nickname,
        avatar: dbUser.avatar,
        xiakeUserId: dbUser.xiake_user_id,
        balance: xiakeUser.balance,
      },
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : '登录失败';
    console.error('[auth/login] error:', msg);
    const status = msg.includes('API 错误') ? 401 : 500;
    return NextResponse.json({ error: msg }, { status });
  }
}
