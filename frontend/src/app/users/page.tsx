'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Users,
  Shield,
  Trash2,
  Mail,
  UserPlus,
  X,
  Sparkles,
  UserCheck,
  UserX,
} from 'lucide-react';
import { useProjectStore } from '../../store/projectStore.js';
import { useAuthStore } from '../../store/authStore.js';
import { useToastStore } from '../../store/toastStore.js';

export default function UsersPage() {
  const router = useRouter();
  const { user: currentUser } = useAuthStore();
  const { users, loading, fetchUsers, updateUserRole, deleteUser } = useProjectStore();
  const { addToast } = useToastStore();

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member'>('member');

  useEffect(() => {
    // Role protection redirect
    if (currentUser && currentUser.role !== 'admin') {
      addToast('error', 'Unauthorized Access', 'You must be an Admin to access Team settings.');
      router.push('/dashboard');
      return;
    }
    fetchUsers();
  }, [currentUser, fetchUsers, router, addToast]);

  const handleRoleChange = async (userId: string, currentRole: 'admin' | 'member') => {
    const targetRole = currentRole === 'admin' ? 'member' : 'admin';
    
    // Safety lock: Cannot downgrade self
    if (userId === currentUser?.id || userId === currentUser?._id) {
      addToast('warning', 'Access Restricted', 'You cannot downgrade your own privileges.');
      return;
    }

    try {
      await updateUserRole(userId, targetRole);
      addToast('success', 'Role Updated', `Changed user role to ${targetRole}.`);
    } catch (err: any) {
      addToast('error', 'Update Failed', err.message || 'Operation failed.');
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (userId === currentUser?.id || userId === currentUser?._id) {
      addToast('warning', 'Access Restricted', 'You cannot delete your own account.');
      return;
    }

    if (confirm('Are you absolutely sure you want to remove this user from the workspace?')) {
      try {
        await deleteUser(userId);
        addToast('success', 'User Evicted', 'Member removed from workspace.');
      } catch (err: any) {
        addToast('error', 'Failed', err.message || 'Operation failed.');
      }
    }
  };

  // Mock Invite/Register generator simulator
  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteName || !inviteEmail) {
      addToast('warning', 'Incomplete Form', 'Please fill in all form details.');
      return;
    }

    try {
      // Simulate inviting by hitting register API internally!
      // This is a brilliant architectural trick so that we actually create
      // the real user in our MongoDB and they can log in immediately!
      // Password for invited user is "member123" by default
      const axios = (await import('axios')).default;
      const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
      
      const response = await axios.post(`${API_URL}/auth/register`, {
        name: inviteName,
        email: inviteEmail,
        password: 'member123',
      });

      const newUser = response.data.user;

      // If they chose admin role, change it now!
      if (inviteRole === 'admin') {
        await updateUserRole(newUser.id, 'admin');
      }

      await fetchUsers(); // reload users grid
      addToast('success', 'Member Added', `${inviteName} is invited! Password: member123`);
      setInviteOpen(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('member');
    } catch (err: any) {
      addToast('error', 'Invite Failed', err.response?.data?.message || 'Failed to spawn member.');
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Team Management</h1>
          <p className="text-sm text-slate-400 font-medium">Manage permissions, workspace allocations, and member privileges.</p>
        </div>

        <button
          onClick={() => setInviteOpen(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-md shadow-primary/20 transition-all select-none"
        >
          <UserPlus className="w-4 h-4" />
          <span>Invite Member</span>
        </button>
      </div>

      {/* Main Table grid */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        
        {loading && users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <div className="w-8 h-8 rounded-lg border-4 border-t-primary border-slate-800 animate-spin" />
            <p className="text-slate-400 text-xs">Loading team roster...</p>
          </div>
        ) : users.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400 gap-3 text-center">
            <Users className="w-12 h-12 opacity-30 text-primary" />
            <h5 className="font-semibold text-sm">Roster is empty</h5>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50 dark:bg-slate-950/20 select-none">
                  <th className="py-4 px-6">Name</th>
                  <th className="py-4 px-6">Email</th>
                  <th className="py-4 px-6">Status / Role</th>
                  <th className="py-4 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm font-medium">
                {users.map((u) => {
                  const uid = u.id || u._id;
                  const isSelf = uid === currentUser?.id || uid === currentUser?._id;

                  return (
                    <tr key={uid} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10 transition-colors">
                      {/* Avatar & Name */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={u.avatar}
                            alt={u.name}
                            className="w-9 h-9 rounded-xl object-cover bg-slate-100 shrink-0 border border-slate-200 dark:border-slate-800"
                          />
                          <div>
                            <p className="font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                              <span>{u.name}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded bg-primary/10 border border-primary/20 text-[9px] font-extrabold text-primary uppercase select-none">
                                  You
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2 text-slate-400">
                          <Mail className="w-4 h-4 text-slate-500" />
                          <span>{u.email}</span>
                        </div>
                      </td>

                      {/* Role */}
                      <td className="py-4 px-6 select-none">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold capitalize border ${
                              u.role === 'admin'
                                ? 'bg-indigo-50 border-indigo-200 text-primary dark:bg-indigo-950/20 dark:border-indigo-900/40 dark:text-indigo-400'
                                : 'bg-slate-50 border-slate-200 text-slate-500 dark:bg-slate-950/20 dark:border-slate-800 dark:text-slate-400'
                            }`}
                          >
                            {u.role === 'admin' && <Shield className="w-3.5 h-3.5" />}
                            <span>{u.role}</span>
                          </span>
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-6 text-right select-none">
                        <div className="flex items-center justify-end gap-3">
                          {/* Toggle access role button */}
                          <button
                            onClick={() => handleRoleChange(uid!, u.role)}
                            disabled={isSelf}
                            className={`p-1.5 rounded-lg border transition-all text-xs font-bold flex items-center gap-1 ${
                              isSelf
                                ? 'opacity-40 cursor-not-allowed border-slate-200 text-slate-400 dark:border-slate-800'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300'
                            }`}
                            title="Toggle user authorization levels"
                          >
                            {u.role === 'admin' ? (
                              <>
                                <UserX className="w-4 h-4 text-amber-500 shrink-0" />
                                <span className="hidden sm:inline">Revoke Admin</span>
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-4 h-4 text-primary shrink-0" />
                                <span className="hidden sm:inline">Grant Admin</span>
                              </>
                            )}
                          </button>

                          {/* Delete Evict button */}
                          <button
                            onClick={() => handleDeleteUser(uid!)}
                            disabled={isSelf}
                            className={`p-2 rounded-lg border transition-all ${
                              isSelf
                                ? 'opacity-40 cursor-not-allowed border-slate-200 text-slate-400 dark:border-slate-800'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-slate-400 hover:text-rose-500'
                            }`}
                            title="Evict member from workspace"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* INVITE TEAM MEMBER FORM MODAL */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setInviteOpen(false)} />
          
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 flex flex-col gap-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                <h2 className="text-xl font-extrabold tracking-tight">Invite Workspace Member</h2>
              </div>
              <button
                onClick={() => setInviteOpen(false)}
                className="p-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleInviteSubmit} className="space-y-4">
              
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Teammate Full Name</label>
                <input
                  type="text"
                  placeholder="Jane Smith"
                  required
                  value={inviteName}
                  onChange={(e) => setInviteName(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Teammate Email Address</label>
                <input
                  type="email"
                  placeholder="jane.smith@example.com"
                  required
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">System Permission Role</label>
                <select
                  value={inviteRole}
                  onChange={(e) => setInviteRole(e.target.value as 'admin' | 'member')}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-sm font-medium"
                >
                  <option value="member">Workspace Member</option>
                  <option value="admin">System Administrator</option>
                </select>
                <span className="text-[10px] text-slate-400 font-semibold block leading-normal pt-1 bg-gradient-to-r from-indigo-500/10 to-transparent p-2 rounded-lg">
                  💡 <strong>Simulator Note:</strong> This form creates a real Mongo credentials document instantly. Teammates can log in immediately using password: <strong>member123</strong>.
                </span>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setInviteOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 text-sm font-semibold select-none transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-md shadow-primary/20 transition-all select-none"
                >
                  Confirm Invite
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
