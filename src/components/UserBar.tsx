'use client';

import { useAuth } from '@/lib/auth-context';

export default function UserBar() {
  const { user } = useAuth();

  if (!user) return null;

  return (
    <div className="flex items-center gap-3 px-4 py-2 max-w-2xl mx-auto mb-4">
      {user.avatar ? (
        <img src={user.avatar} alt="" className="w-8 h-8 rounded-full border border-amber-200" />
      ) : (
        <div className="w-8 h-8 rounded-full bg-amber-100 flex items-center justify-center text-amber-600 text-sm">
          {user.nickname?.charAt(0) || '?'}
        </div>
      )}
      <span className="text-sm text-gray-600">{user.nickname}</span>
      <div className="ml-auto flex items-center gap-1 text-sm">
        <span className="text-amber-600">💰</span>
        <span className="text-amber-700 font-medium">{user.balance?.toFixed(2) || '0.00'}元</span>
      </div>
    </div>
  );
}
