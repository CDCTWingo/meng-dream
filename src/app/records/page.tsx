'use client';

import { useAuth } from '@/lib/auth-context';
import { useEffect, useState } from 'react';

interface Record {
  id: number;
  dream_text: string;
  full_report: string;
  unlocked: boolean;
  created_at: string;
  unlocked_at: string | null;
}

export default function RecordsPage() {
  const { user, token, refreshUser } = useAuth();
  const [records, setRecords] = useState<Record[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [unlockingId, setUnlockingId] = useState<number | null>(null);

  const loadRecords = () => {
    if (!token) return;
    fetch('/api/records', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(r => r.json())
      .then(data => {
        setRecords(data.records || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRecords();
  }, [token]);

  const handleUnlock = async (recordId: number) => {
    if (unlockingId) return;
    setUnlockingId(recordId);
    try {
      const res = await fetch('/api/dream/unlock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ recordId }),
      });
      const data = await res.json();
      if (res.ok) {
        // 用 API 返回的完整数据更新本地记录（列表中未解锁记录的 full_report 是截断版）
        if (data.record) {
          setRecords(prev => prev.map(r => r.id === recordId ? {
            ...r,
            unlocked: true,
            full_report: data.record.full_report,
          } : r));
        } else {
          setRecords(prev => prev.map(r => r.id === recordId ? { ...r, unlocked: true } : r));
        }
        refreshUser();
      } else {
        alert(data.error || '解锁失败');
      }
    } catch {
      alert('网络错误');
    } finally {
      setUnlockingId(null);
    }
  };

  if (!user) return null;

  return (
    <main className="min-h-screen">
      <header className="pt-8 pb-4 text-center">
        <h1 className="text-2xl sm:text-3xl font-bold text-amber-800">📋 我的解梦记录</h1>
        <p className="mt-1 text-sm text-gray-500">共 {records.length} 条记录</p>
      </header>

      <div className="px-4 pb-12 space-y-4 max-w-2xl mx-auto">
        {loading ? (
          <div className="text-center py-12 text-gray-400">加载中...</div>
        ) : records.length === 0 ? (
          <div className="text-center py-12 text-gray-400">暂无解梦记录</div>
        ) : (
          records.map(record => (
            <div key={record.id} className="bg-white/70 backdrop-blur rounded-xl p-5 shadow border border-amber-100">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs text-gray-400">
                  {new Date(record.created_at).toLocaleString('zh-CN')}
                </span>
                <span className={`text-xs px-2 py-0.5 rounded-full ${record.unlocked ? 'bg-green-50 text-green-600' : 'bg-amber-50 text-amber-600'}`}>
                  {record.unlocked ? '已解锁' : '🔒 未解锁'}
                </span>
              </div>
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{record.dream_text}</p>
              {expanded === record.id ? (
                <div className="text-sm text-gray-600 whitespace-pre-wrap leading-relaxed border-t border-amber-50 pt-3">
                  {record.unlocked ? (
                    record.full_report
                  ) : (
                    <>
                      {/* 未解锁：显示第一部分 + 其余部分预览 */}
                      {(() => {
                        const parts = record.full_report.split(/(?=^#{1,3}\s)/m).filter(Boolean);
                        if (parts.length > 0) {
                          return (
                            <>
                              <div className="whitespace-pre-wrap">{parts[0]}</div>
                              {parts.slice(1).map((part, i) => (
                                <div key={i} className="mt-3 opacity-50">
                                  <div className="whitespace-pre-wrap">{part.split('\n').slice(0, 2).join('\n')}</div>
                                </div>
                              ))}
                            </>
                          );
                        }
                        return <div className="whitespace-pre-wrap opacity-50">{record.full_report}</div>;
                      })()}
                      <div className="mt-4 text-center">
                        <button
                          onClick={() => handleUnlock(record.id)}
                          disabled={unlockingId === record.id}
                          className="px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-lg text-sm font-medium hover:from-amber-600 hover:to-orange-600 disabled:opacity-50 transition-all shadow-md"
                        >
                          {unlockingId === record.id ? '解锁中...' : '🔓 解锁完整报告（1元）'}
                        </button>
                        <p className="text-xs text-gray-400 mt-1">当前余额：¥{user.balance?.toFixed(2) || '0.00'}</p>
                      </div>
                    </>
                  )}
                </div>
              ) : (
                <button
                  onClick={() => setExpanded(record.id)}
                  className="text-xs text-amber-600 hover:text-amber-700"
                >
                  展开查看 →
                </button>
              )}
            </div>
          ))
        )}
      </div>

      <div className="text-center pb-6">
        <a href="/" className="text-sm text-amber-600 hover:text-amber-700">← 返回首页</a>
      </div>
    </main>
  );
}
