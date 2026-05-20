'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, LogIn, Sparkles } from 'lucide-react';
import { useAuthStore } from '../../store/authStore.js';
import { useToastStore } from '../../store/toastStore.js';

export default function LoginPage() {
  const router = useRouter();
  const { login, loading } = useAuthStore();
  const { addToast } = useToastStore();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const newErrors: typeof errors = {};
    if (!email) {
      newErrors.email = 'Email address is required';
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    try {
      await login(email, password);
      addToast('success', 'Welcome back!', 'Logged in successfully.');
      router.push('/dashboard');
    } catch (err: any) {
      addToast('error', 'Login Failed', err.message || 'Check your credentials.');
    }
  };

  return (
    <div className="min-h-screen relative flex items-center justify-center bg-slate-950 p-4 overflow-hidden">
      {/* Background radial effects */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-primary/10 rounded-full blur-[120px]" />
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-indigo-500/10 rounded-full blur-[120px]" />

      {/* Main card */}
      <div className="relative w-full max-w-md bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-8 shadow-2xl flex flex-col gap-6">
        
        {/* Header Title */}
        <div className="text-center">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-gradient-to-tr from-primary to-indigo-400 flex items-center justify-center text-white shadow-lg shadow-primary/20 mb-4 select-none">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Welcome back to TaskFlow</h1>
          <p className="text-sm text-slate-400 mt-1.5 font-medium">
            Sign in to manage tasks and projects in real-time.
          </p>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          
          {/* Email input */}
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 bg-slate-950/50 border rounded-2xl text-white outline-none transition-all placeholder:text-slate-600 font-medium ${
                  errors.email ? 'border-rose-500 ring-2 ring-rose-500/10' : 'border-slate-800 focus:border-primary focus:ring-4 focus:ring-primary/10'
                }`}
              />
            </div>
            {errors.email && <p className="text-xs text-rose-400 font-semibold">{errors.email}</p>}
          </div>

          {/* Password Input */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Password</label>
            </div>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full pl-11 pr-4 py-3 bg-slate-950/50 border rounded-2xl text-white outline-none transition-all placeholder:text-slate-600 ${
                  errors.password ? 'border-rose-500 ring-2 ring-rose-500/10' : 'border-slate-800 focus:border-primary focus:ring-4 focus:ring-primary/10'
                }`}
              />
            </div>
            {errors.password && <p className="text-xs text-rose-400 font-semibold">{errors.password}</p>}
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-3.5 bg-gradient-to-tr from-primary to-indigo-500 hover:from-primary-hover hover:to-indigo-600 text-white font-bold rounded-2xl shadow-lg shadow-primary/20 hover:shadow-primary/30 hover:shadow-xl transition-all disabled:opacity-50 select-none"
          >
            {loading ? (
              <div className="w-5 h-5 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>Sign In</span>
              </>
            )}
          </button>
        </form>

        {/* Footer info link */}
        <div className="text-center text-sm font-medium text-slate-400 select-none">
          Don&apos;t have an account?{' '}
          <Link href="/register" className="text-primary hover:underline">
            Sign up for free
          </Link>
        </div>
      </div>
    </div>
  );
}
