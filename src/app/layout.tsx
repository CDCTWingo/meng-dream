import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/auth-context';
import './globals.css';

export const metadata: Metadata = {
  title: '周公解梦 - AI 智能解梦',
  description: '基于AI大模型的周公解梦，融合传统国学与现代心理学，为您深度解析梦境含义',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen bg-gradient-to-b from-amber-50 via-orange-50 to-yellow-50">
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
