'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import Sidebar from './Sidebar.js';
import Navbar from './Navbar.js';
import ToastContainer from './ToastContainer.js';
import { useAuthStore } from '../store/authStore.js';
import { ShieldAlert } from 'lucide-react';

export default function ClientLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, token, loading, loadUser } = useAuthStore();
  
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [initFinished, setInitFinished] = useState(false);

  const isPublicRoute = pathname === '/login' || pathname === '/register';

  useEffect(() => {
    const checkAuth = async () => {
      await loadUser();
      setInitFinished(true);
    };
    checkAuth();
  }, [loadUser]);

  // Auth Protection Guard
  useEffect(() => {
    if (initFinished) {
      if (!token && !isPublicRoute) {
        router.push('/login');
      } else if (token && isPublicRoute) {
        router.push('/dashboard');
      }
    }
  }, [initFinished, token, isPublicRoute, router]);

  if (!initFinished || (loading && !user && !isPublicRoute)) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center gap-4 z-50">
        <div className="w-12 h-12 rounded-2xl border-4 border-t-primary border-slate-800 animate-spin" />
        <h3 className="text-white font-bold tracking-tight text-lg glow-text-primary">Loading TaskFlow...</h3>
      </div>
    );
  }

  // Auth Fail Safe: Not logged in and not on public route
  if (!token && !isPublicRoute) {
    return (
      <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center gap-4 z-50 text-slate-400">
        <ShieldAlert className="w-12 h-12 text-primary" />
        <p>Redirecting to sign-in...</p>
      </div>
    );
  }

  // Render public views directly (Login/Register cards)
  if (isPublicRoute) {
    return (
      <>
        {children}
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex transition-colors duration-300">
      {/* Desktop Sidebar */}
      <div className="hidden md:block">
        <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative w-64 animate-slide-in">
            <Sidebar collapsed={false} setCollapsed={() => {}} />
          </div>
        </div>
      )}

      {/* Main Workspace Frame */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ${
          collapsed ? 'md:pl-20' : 'md:pl-64'
        }`}
      >
        <Navbar onMobileMenuToggle={() => setMobileOpen(!mobileOpen)} />
        <main className="flex-1 p-4 md:p-8 overflow-y-auto">{children}</main>
      </div>

      <ToastContainer />
    </div>
  );
}
