'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { adminLogin } from '@/lib/admin-api';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await adminLogin(email, password);
      if (result.success) {
        router.push('/dashboard');
      } else {
        setError(result.error || 'Invalid credentials');
      }
    } catch {
      setError('Network error. Is the backend running?');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-[420px]">
      <div className="bg-white rounded-[24px] border border-black/5 p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <div className="w-10 h-10 rounded-[12px] bg-[#223454] flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
              </svg>
            </div>
          </div>
          <h1 className="text-2xl font-bold text-[#223454] tracking-wide">CLUE</h1>
          <p className="text-[#223454]/40 text-xs font-medium tracking-[0.2em] uppercase">Admin Panel</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-[10px] bg-red-50 border border-red-200">
            <p className="text-red-600 text-sm text-center">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#223454]/70 mb-1.5">Email</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@clue.finance"
              required
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#223454]/70 mb-1.5">Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              required
              className="w-full px-4 py-3 bg-[#F8F9FA] border border-black/[0.06] rounded-[14px] text-sm text-[#223454] placeholder:text-gray-400 focus:outline-none focus:border-[#223454]/20 transition-colors"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#223454] text-white rounded-[14px] text-sm font-semibold hover:bg-[#1a2840] transition-colors disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-4 text-center">
          <Link href="/forgot-password" className="text-sm text-[#5E6651] hover:text-[#223454] transition-colors">
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}
