'use client';

import DreamInput from '@/components/DreamInput';
import DreamResult from '@/components/DreamResult';
import DreamLocked from '@/components/DreamLocked';
import UserBar from '@/components/UserBar';
import { useAuth } from '@/lib/auth-context';
import { useState, useEffect } from 'react';

export default function Home() {
  const { user, token, loading, loginError } = useAuthWithUrl();
  const [result, setResult] = useState<string | null>(null);
  const [fullReport, setFullReport] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentRecordId, setCurrentRecordId] = useState<number | null>(null);
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<{ id: number; dream_text: string; created_at: string } | null>(null);

  // 加载用户的最新未解锁记录
  useEffect(() => {
    if (!token) return;
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (data.user?.latestUnlocked) {
          setPendingRecord(data.user.latestUnlocked);
        }
      })
      .catch(() => {});
  }, [token]);

  const handleSubmit = async (dreamText: string) => {
    setIsLoading(true);
    setError(null);
    setResult(null);
    setFullReport(null);
    setCurrentRecordId(null);
    setIsUnlocked(false);

    try {
      const response = await fetch('/api/dream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dream: dreamText }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || '解梦失败，请重试');
        return;
      }

      setResult(data.content);
      setFullReport(data.fullReport || null);
      setCurrentRecordId(data.recordId);
      setIsUnlocked(false);
    } catch {
      setError('网络错误，请检查连接后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnlocked = (fullContent: string) => {
    setResult(fullContent);
    setFullReport(fullContent);
    setIsUnlocked(true);
    setPendingRecord(null);
  };

  const handleRefreshBalance = () => {
    fetch('/api/auth/me', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        if (data.user?.latestUnlocked) {
          setPendingRecord(data.user.latestUnlocked);
        } else {
          setPendingRecord(null);
        }
      })
      .catch(() => {});
  };

  // 登录态检查
  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-4xl mb-3">🌙</div>
          <p className="text-gray-400">加载中...</p>
        </div>
      </main>
    );
  }

  if (!user || !token) {
    return (
      <main className="min-h-screen flex items-center justify-center px-4">
        <div className="bg-white/70 backdrop-blur rounded-2xl p-8 shadow-lg border border-amber-100 max-w-md w-full text-center">
          <div className="text-5xl mb-4">🌙</div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-amber-700 via-orange-600 to-red-600 bg-clip-text text-transparent mb-4">
            周公解梦
          </h1>
          {loginError ? (
            <div className="text-red-500 text-sm mb-4">登录失败，请从虾壳注册后登录</div>
          ) : (
            <p className="text-gray-500 text-sm mb-6">请通过虾壳客户端打开本应用</p>
          )}
          <a
            href="https://www.sharkai.club"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block px-6 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-medium hover:from-amber-600 hover:to-orange-600 transition-all"
          >
            前往虾壳
          </a>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <header className="pt-8 pb-2 text-center">
        <div className="text-4xl mb-2">🌙</div>
        <h1 className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-amber-700 via-orange-600 to-red-600 bg-clip-text text-transparent">
          周公解梦
        </h1>
        <div className="flex items-center justify-center gap-4 mt-2 text-sm text-gray-500">
          <a href="/" className="hover:text-amber-600">首页</a>
          <a href="/records" className="hover:text-amber-600">我的记录</a>
        </div>
      </header>

      <UserBar />

      {/* 未解锁记录提示 */}
      {pendingRecord && !result && (
        <div className="max-w-2xl mx-auto px-4 mb-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-sm text-amber-800 font-medium">🔔 您有一条未解锁的梦境报告</p>
              <p className="text-xs text-amber-600 mt-1 line-clamp-1">{pendingRecord.dream_text}</p>
            </div>
            <a href="/records" className="text-sm text-amber-600 hover:text-amber-700 font-medium">查看 →</a>
          </div>
        </div>
      )}

      {/* 装饰分隔线 */}
      <div className="flex items-center justify-center gap-3 py-3">
        <div className="w-12 h-px bg-amber-300"></div>
        <span className="text-amber-400 text-xl">✦</span>
        <div className="w-12 h-px bg-amber-300"></div>
      </div>

      <div className="px-4 pb-12 space-y-8">
        {/* 已解锁完整结果 */}
        {result && isUnlocked && <DreamResult content={result} isLoading={false} />}

        {/* 未解锁结果 */}
        {result && !isUnlocked && currentRecordId && (
          <DreamLocked
            content={result}
            fullReport={fullReport || ''}
            recordId={currentRecordId}
            balance={user.balance}
            onUnlocked={handleUnlocked}
            onRefreshBalance={handleRefreshBalance}
          />
        )}

        {/* 加载中 */}
        {isLoading && <DreamResult content={null} isLoading={true} />}

        {/* 错误提示 */}
        {error && (
          <div className="max-w-2xl mx-auto p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm text-center">
            {error}
          </div>
        )}

        {/* 输入区 */}
        <DreamInput onSubmit={handleSubmit} isLoading={isLoading} />
      </div>

      <footer className="pb-6 text-center text-xs text-gray-400">
        <p>仅供娱乐参考，不构成任何决策依据</p>
      </footer>
    </main>
  );
}

// hook：处理 URL session_key + 登录错误
function useAuthWithUrl() {
  const { user, token, loading, login } = useAuth();
  const [loginError, setLoginError] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionKey = params.get('session_key');
    if (sessionKey) {
      login(sessionKey).then(ok => {
        if (!ok) setLoginError(true);
        // 清理 URL
        const url = new URL(window.location.href);
        url.searchParams.delete('session_key');
        window.history.replaceState({}, '', url.toString());
      });
    }
  }, []);

  return { user, token, loading, loginError, setLoginError };
}
