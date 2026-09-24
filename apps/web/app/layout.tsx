import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth/auth-provider';
import { MobileBlocker } from '@/components/ui/mobile-blocker';

export const metadata: Metadata = {
  title: 'LLM Watchdog — LLM API Dependency & Output Monitor',
  description: 'Real-time uptime, P95/P99 latency, rate limits, token expenditure, and schema conformance tracking for OpenAI, Anthropic, and custom LLM dependencies.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#0B0F17] text-slate-100 min-h-screen antialiased selection:bg-indigo-500/30 selection:text-indigo-200">
        <AuthProvider>
          <MobileBlocker />
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
