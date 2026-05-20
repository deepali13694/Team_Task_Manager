'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  FolderPlus,
  Calendar,
  Users,
  Edit2,
  Trash2,
  FolderOpen,
  Plus,
  X,
  PlusCircle,
  FolderDot,
} from 'lucide-react';
import { useProjectStore } from '../../store/projectStore.js';
import { useAuthStore } from '../../store/authStore.js';
import { useToastStore } from '../../store/toastStore.js';
import { ProjectStatus } from '../../types/index.js';

export default function ProjectsPage() {
  const { user } = useAuthStore();
  const {
    projects,
    tasks,
    users,
    loading,
    fetchProjects,
    fetchTasks,
    fetchUsers,
    createProject,
    updateProject,
    deleteProject,
  } = useProjectStore();
  const { addToast } = useToastStore();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [members, setMembers] = useState<string[]>([]);
  const [status, setStatus] = useState<ProjectStatus>('active');

  useEffect(() => {
    fetchProjects();
    fetchTasks();
    if (user?.role === 'admin') {
      fetchUsers();
    }
  }, [fetchProjects, fetchTasks, fetchUsers, user]);

  const openCreateModal = () => {
    setEditingProject(null);
    setTitle('');
    setDescription('');
    setDueDate('');
    setMembers([]);
    setStatus('active');
    setModalOpen(true);
  };

  const openEditModal = (proj: any) => {
    setEditingProject(proj);
    setTitle(proj.title);
    setDescription(proj.description);
    
    // Format date for inputs (YYYY-MM-DD)
    const d = new Date(proj.dueDate);
    const dateStr = d.toISOString().split('T')[0];
    setDueDate(dateStr);

    setMembers(proj.members.map((m: any) => m.id || m._id));
    setStatus(proj.status);
    setModalOpen(true);
  };

  const handleMemberToggle = (userId: string) => {
    setMembers((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !description || !dueDate) {
      addToast('warning', 'Missing Fields', 'Please complete all required fields.');
      return;
    }

    try {
      if (editingProject) {
        await updateProject(editingProject._id, {
          title,
          description,
          dueDate,
          members,
          status,
        });
        addToast('success', 'Project Updated', 'Changes were saved successfully.');
      } else {
        await createProject({
          title,
          description,
          dueDate,
          members,
        });
        addToast('success', 'Project Created', 'New project board is ready.');
      }
      setModalOpen(false);
    } catch (err: any) {
      addToast('error', 'Action Failed', err.message || 'Operation failed.');
    }
  };

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (confirm('Are you absolutely sure you want to delete this project? This will permanently delete all associated tasks and columns!')) {
      try {
        await deleteProject(id);
        addToast('success', 'Project Deleted', 'Project board removed.');
      } catch (err: any) {
        addToast('error', 'Deletion Failed', err.message || 'Failed to remove project.');
      }
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Title block */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">Project Workspaces</h1>
          <p className="text-sm text-slate-400 font-medium">Manage project deliverables, collaborators, and schedules.</p>
        </div>
        
        {user?.role === 'admin' && (
          <button
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-md shadow-primary/20 transition-all select-none"
          >
            <Plus className="w-4 h-4" />
            <span>Create Project</span>
          </button>
        )}
      </div>

      {loading && projects.length === 0 ? (
        // Skeleton loader grid
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="p-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl animate-pulse space-y-4"
            >
              <div className="h-5 bg-slate-200 dark:bg-slate-800 rounded-lg w-2/3" />
              <div className="space-y-2">
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-lg" />
                <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded-lg w-5/6" />
              </div>
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded-lg w-full" />
            </div>
          ))}
        </div>
      ) : projects.length === 0 ? (
        // Empty state
        <div className="flex flex-col items-center justify-center py-20 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl text-center text-slate-400 gap-4 shadow-sm">
          <FolderDot className="w-16 h-16 opacity-30 text-primary animate-pulse" />
          <div className="space-y-1">
            <h3 className="text-lg font-bold text-slate-800 dark:text-white">No projects found</h3>
            <p className="text-sm max-w-xs leading-normal">
              {user?.role === 'admin'
                ? 'Create your first project workspace to begin drafting collaborative taskboards.'
                : 'You are not assigned to any project boards. Please request an administrator to invite you.'}
            </p>
          </div>
          {user?.role === 'admin' && (
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-sm font-bold rounded-xl shadow-md transition-all select-none"
            >
              <PlusCircle className="w-5 h-5" />
              <span>Create first workspace</span>
            </button>
          )}
        </div>
      ) : (
        // Project Grid
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map((proj) => {
            // Calculate ratios
            const projTasks = tasks.filter((t) => {
              const tProjId = typeof t.projectId === 'string' ? t.projectId : t.projectId._id;
              return tProjId === proj._id;
            });
            const comp = projTasks.filter((t) => t.status === 'completed').length;
            const ratio = projTasks.length > 0 ? Math.round((comp / projTasks.length) * 100) : 0;

            const isOverdue =
              proj.status !== 'completed' && new Date(proj.dueDate).getTime() < Date.now();

            return (
              <div
                key={proj._id}
                className="group relative bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-primary/50 dark:hover:border-primary/50 rounded-2xl shadow-sm hover:shadow-md transition-all p-5 flex flex-col justify-between gap-6"
              >
                {/* Upper block */}
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider ${
                        proj.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400'
                          : proj.status === 'on_hold'
                          ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400'
                          : 'bg-indigo-50 text-primary dark:bg-indigo-950/30 dark:text-indigo-400'
                      }`}
                    >
                      {proj.status.replace('_', ' ')}
                    </span>
                    
                    {user?.role === 'admin' && (
                      <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(proj)}
                          className="p-1 text-slate-400 hover:text-primary dark:hover:text-primary transition-colors"
                          title="Edit Project"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={(e) => handleDelete(proj._id, e)}
                          className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
                          title="Delete Project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  <Link href={`/projects/${proj._id}`} className="block">
                    <h3 className="text-lg font-bold group-hover:text-primary transition-colors leading-snug">
                      {proj.title}
                    </h3>
                  </Link>
                  <p className="text-sm text-slate-400 line-clamp-2 leading-relaxed">
                    {proj.description}
                  </p>
                </div>

                {/* Progress ratio */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400">
                    <span>Task Completion</span>
                    <span>{ratio}%</span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${ratio}%` }}
                    />
                  </div>
                </div>

                {/* Footer specs */}
                <div className="border-t border-slate-100 dark:border-slate-800/80 pt-4 flex items-center justify-between text-xs font-medium text-slate-400">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Calendar className={`w-4 h-4 ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`} />
                    <span className={isOverdue ? 'text-rose-500 font-semibold' : ''}>
                      {new Date(proj.dueDate).toLocaleDateString()}
                    </span>
                  </div>

                  {/* Team Avatars */}
                  <div className="flex items-center -space-x-2 overflow-hidden">
                    {proj.members.slice(0, 3).map((member) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={member.id || member._id}
                        src={member.avatar}
                        alt={member.name}
                        title={member.name}
                        className="w-6.5 h-6.5 rounded-full border-2 border-white dark:border-slate-900 object-cover shrink-0"
                      />
                    ))}
                    {proj.members.length > 3 && (
                      <div className="w-6.5 h-6.5 rounded-full bg-slate-100 dark:bg-slate-800 border-2 border-white dark:border-slate-900 flex items-center justify-center text-[10px] font-extrabold text-slate-500 shrink-0 select-none">
                        +{proj.members.length - 3}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CREATE/EDIT MODAL */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Overlay */}
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setModalOpen(false)} />
          
          {/* Form Card */}
          <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold tracking-tight">
                {editingProject ? 'Modify Project Workspace' : 'Launch Project Workspace'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Project Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Website Overhaul"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none transition-all placeholder:text-slate-400 text-sm font-medium"
                />
              </div>

              {/* Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Workspace Description *</label>
                <textarea
                  placeholder="Summarize the project deliverables and milestones..."
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none transition-all placeholder:text-slate-400 text-sm font-medium"
                />
              </div>

              {/* Dual parameters */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Due date */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none transition-all text-sm font-medium"
                  />
                </div>

                {/* Status (visible during edit) */}
                {editingProject && (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Status</label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                      className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none transition-all text-sm font-medium"
                    >
                      <option value="active">Active</option>
                      <option value="completed">Completed</option>
                      <option value="on_hold">On Hold</option>
                    </select>
                  </div>
                )}
              </div>

              {/* Bind Team members selector */}
              {user?.role === 'admin' && (
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Users className="w-4 h-4" />
                    <span>Assign Collaborators</span>
                  </label>
                  <div className="border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50 dark:bg-slate-950 p-3 max-h-36 overflow-y-auto space-y-2">
                    {users.length === 0 ? (
                      <p className="text-xs text-slate-400 text-center py-4">No registered collaborators found.</p>
                    ) : (
                      users.map((u) => {
                        const uid = u.id || u._id;
                        const isChecked = members.includes(uid!);

                        return (
                          <div
                            key={uid}
                            onClick={() => handleMemberToggle(uid!)}
                            className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer select-none"
                          >
                            <div className="flex items-center gap-2 text-xs font-medium">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={u.avatar} alt={u.name} className="w-6 h-6 rounded-full object-cover shrink-0 bg-slate-200" />
                              <div>
                                <p className="font-bold leading-none">{u.name}</p>
                                <p className="text-[10px] text-slate-400 leading-none mt-0.5">{u.email}</p>
                              </div>
                            </div>
                            <input
                              type="checkbox"
                              checked={isChecked}
                              readOnly
                              className="rounded border-slate-300 dark:border-slate-800 text-primary focus:ring-primary w-4 h-4 cursor-pointer"
                            />
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {/* Submit */}
              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 text-sm font-semibold select-none transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-md shadow-primary/20 transition-all select-none"
                >
                  {editingProject ? 'Save Changes' : 'Launch Workspace'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
