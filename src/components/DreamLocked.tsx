'use client';

import { useState } from 'react';

interface DreamLockedProps {
  content: string;
  fullReport: string;
  recordId: number;
  balance: number;
  onUnlocked: (fullContent: string) => void;
  onRefreshBalance: () => void;
}

export default function DreamLocked({ content, fullReport, recordId, balance, onUnlocked, onRefreshBalance }: DreamLockedProps) {
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleUnlock = async () => {
    setIsUnlocking(true);
    setError(null);

    try {
      const res = await fetch('/api/dream/unlock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('meng_token')}`,
        },
        body: JSON.stringify({ recordId }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.code === 'INSUFFICIENT_BALANCE' || data.error?.includes('余额')) {
          setError('余额不足，请先在虾壳充值');
        } else if (data.error?.includes('已解锁')) {
          setError('该报告已解锁');
        } else {
          setError(data.error || '解锁失败');
        }
        return;
      }

      const fullContent = data.record?.full_report || fullReport;
      onUnlocked(fullContent);
      onRefreshBalance();
    } catch {
      setError('网络错误，请重试');
    } finally {
      setIsUnlocking(false);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="bg-white/70 backdrop-blur rounded-2xl p-6 sm:p-8 shadow-lg border border-amber-100">
        <h2 className="text-xl sm:text-2xl font-bold text-amber-800 text-center mb-6 pb-4 border-b border-amber-100">
          🌙 梦境解读
        </h2>

        {/* 已解锁的第一部分 */}
        <div className="mb-6">
          <div className="text-gray-600 leading-relaxed whitespace-pre-wrap text-sm sm:text-base">
            {content}
          </div>
        </div>

        {/* 锁定区域 */}
        <div className="border-t border-amber-100 pt-6">
          <div className="text-center mb-5">
            <p className="text-amber-800 font-semibold text-base">✨ 完整报告已生成，解锁后可以查看如下内容</p>
          </div>

          <div className="space-y-3">
            {[
              {
                icon: '🧠',
                title: '现代心理学解读',
                desc: '从潜意识、压力来源和近期情绪状态解释梦境背后的心理信号。',
              },
              {
                icon: '🔮',
                title: '运势关联',
                desc: '结合梦中意象判断近期整体趋势，提示需要把握或规避的方向。',
              },
              {
                icon: '💼',
                title: '事业感情财运',
                desc: '拆分事业、感情、财运三项影响，让用户快速看到具体落点。',
              },
              {
                icon: '💡',
                title: '调整建议',
                desc: '给出可执行的心态调整、行动建议和化解提醒。',
              },
            ].map((part, i) => (
              <div key={i} className="bg-amber-50/60 rounded-xl p-3 sm:p-4 border border-amber-100/80">
                <h3 className="text-amber-700 font-medium text-sm sm:text-base flex items-center gap-2">
                  <span>{part.icon}</span>
                  {part.title}
                </h3>
                <p className="text-gray-500 text-xs sm:text-sm mt-1">
                  {part.desc}
                </p>
              </div>
            ))}
          </div>

          {/* 解锁按钮 */}
          <div className="text-center mt-6 space-y-3">
            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}

            {balance < 1 ? (
              <div className="space-y-2">
                <p className="text-sm text-red-500">余额不足（当前：¥{balance.toFixed(2)}）</p>
                <a
                  href="https://www.sharkai.club"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block px-6 py-2.5 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-medium hover:from-amber-600 hover:to-orange-600 transition-all"
                >
                  去虾壳充值 →
                </a>
              </div>
            ) : (
              <button
                onClick={handleUnlock}
                disabled={isUnlocking}
                className="px-8 py-3 rounded-lg bg-gradient-to-r from-amber-500 to-orange-500
                  text-white font-medium shadow-md hover:shadow-lg
                  hover:from-amber-600 hover:to-orange-600
                  disabled:opacity-60 disabled:cursor-not-allowed
                  active:scale-95 transition-all duration-200"
              >
                {isUnlocking ? '解锁中...' : '💰 解锁完整报告（1元）'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
