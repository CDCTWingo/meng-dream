import crypto from 'crypto';

const XIAKE_BASE_URL = process.env.XIAKE_BASE_URL || 'https://www.sharkai.club/api';
const XIAKE_APP_KEY = process.env.XIAKE_APP_KEY || '';
const XIAKE_APP_SECRET = process.env.XIAKE_APP_SECRET || '';

// 计算 body 的 SHA256
function sha256Hex(data: string): string {
  return crypto.createHash('sha256').update(data).digest('hex');
}

// 计算签名
function sign(method: string, path: string, body: string): { timestamp: string; nonce: string; signature: string } {
  const timestamp = String(Date.now());
  const nonce = crypto.randomUUID().replace(/-/g, '');
  const bodySHA256 = sha256Hex(body);

  // 规范化字符串：method\npath\ntimestamp\nnonce\nbodySHA256
  const canonical = [method, path, timestamp, nonce, bodySHA256].join('\n');
  const signature = crypto.createHmac('sha256', XIAKE_APP_SECRET).update(canonical).digest('hex');

  return { timestamp, nonce, signature };
}

// 构建带签名的请求头
function buildHeaders(method: string, path: string, body: string, accessToken?: string): Record<string, string> {
  const { timestamp, nonce, signature } = sign(method, path, body);
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'X-App-Key': XIAKE_APP_KEY,
    'X-Timestamp': timestamp,
    'X-Nonce': nonce,
    'X-Signature': signature,
  };
  if (accessToken) {
    headers['X-Access-Token'] = accessToken;
  }
  return headers;
}

// 执行请求
async function doRequest(method: string, path: string, body: string, accessToken?: string) {
  const url = XIAKE_BASE_URL + path;
  const headers = buildHeaders(method, path, body, accessToken);

  const res = await fetch(url, {
    method,
    headers,
    body: method !== 'GET' ? body : undefined,
  });

  const data = await res.json();
  if (data.code !== 200) {
    throw new Error(data.message || `API 错误 (code=${data.code})`);
  }
  return data.data;
}

// ===== 接口方法 =====

// 用 session_key 换 accessToken
export async function exchangeToken(sessionKey: string) {
  const body = JSON.stringify({ sessionKey });
  return doRequest('POST', '/openapi/auth/token', body) as Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    refreshExpiresIn: number;
  }>;
}

// 用 refreshToken 刷新令牌
export async function refreshTokenApi(refreshToken: string) {
  const body = JSON.stringify({ refreshToken });
  return doRequest('POST', '/openapi/auth/refresh', body) as Promise<{
    accessToken: string;
    refreshToken: string;
    expiresIn: number;
    refreshExpiresIn: number;
  }>;
}

// 获取用户信息（含余额）
export async function getUserInfo(accessToken: string) {
  return doRequest('GET', '/openapi/user/info', '', accessToken) as Promise<{
    userId: number;
    nickname: string;
    avatar: string;
    balance: number;
  }>;
}

// 消费扣款
export async function deductBalance(accessToken: string, amount: number, appOrderNo: string, remark: string) {
  const body = JSON.stringify({ amount, appOrderNo, remark });
  return doRequest('POST', '/openapi/consumption/deduct', body, accessToken) as Promise<{
    orderNo: string;
    appOrderNo: string;
    balanceBefore: number;
    amount: number;
    balanceAfter: number;
  }>;
}
