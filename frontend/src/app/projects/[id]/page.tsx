'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Calendar,
  Users,
  Search,
  SlidersHorizontal,
  ChevronLeft,
  Plus,
  Trash2,
  X,
  MessageSquare,
  MessageSquarePlus,
  CheckCircle,
  Clock,
  Sparkles,
  ClipboardList,
  AlertCircle,
  FileText,
  Trash,
} from 'lucide-react';
import { useProjectStore } from '../../../store/projectStore.js';
import { useAuthStore } from '../../../store/authStore.js';
import { useToastStore } from '../../../store/toastStore.js';
import { useSocket } from '../../../hooks/useSocket.js';
import { TaskStatus, TaskPriority, Task, Comment } from '../../../types/index.js';

export default function ProjectBoard() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { user } = useAuthStore();
  const { addToast } = useToastStore();

  // Socket sync hook
  useSocket(id);

  const {
    activeProject,
    tasks,
    fetchProjectById,
    fetchTasks,
    createTask,
    updateTask,
    deleteTask,
    addComment,
    deleteComment,
  } = useProjectStore();

  const [loading, setLoading] = useState(true);

  // Search & Filter state
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('all');

  // Modal control
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // New Task form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('medium');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [taskDueDate, setTaskDueDate] = useState('');

  // Comment form state
  const [commentText, setCommentText] = useState('');

  // Drag over states
  const [dragOverColumn, setDragOverColumn] = useState<string | null>(null);

  useEffect(() => {
    const init = async () => {
      try {
        await fetchProjectById(id);
        await fetchTasks(id);
      } catch (err: any) {
        addToast('error', 'Load Failed', err.message || 'Workspace inaccessible.');
        router.push('/projects');
      } finally {
        setLoading(false);
      }
    };
    init();
  }, [id, fetchProjectById, fetchTasks, router, addToast]);

  // Keep selected task sync'd if it gets updated via sockets
  useEffect(() => {
    if (selectedTask) {
      const updated = tasks.find((t) => t._id === selectedTask._id);
      if (updated) {
        setSelectedTask(updated);
      }
    }
  }, [tasks, selectedTask]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-36 gap-3">
        <div className="w-10 h-10 rounded-xl border-4 border-t-primary border-slate-800 animate-spin" />
        <p className="text-slate-400 font-medium text-sm">Loading Project Board...</p>
      </div>
    );
  }

  if (!activeProject) return null;

  // Filter Tasks
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.description.toLowerCase().includes(search.toLowerCase());

    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

    const matchesAssignee =
      assigneeFilter === 'all' ||
      (assigneeFilter === 'me' && task.assignedTo?._id === user?.id) ||
      task.assignedTo?._id === assigneeFilter;

    return matchesSearch && matchesPriority && matchesAssignee;
  });

  const columns: { title: string; status: TaskStatus; color: string; border: string; bg: string }[] = [
    { title: 'To Do', status: 'todo', color: 'text-blue-500', border: 'border-blue-200 dark:border-blue-900/50', bg: 'bg-blue-500/10' },
    { title: 'In Progress', status: 'in_progress', color: 'text-amber-500', border: 'border-amber-200 dark:border-amber-900/50', bg: 'bg-amber-500/10' },
    { title: 'Completed', status: 'completed', color: 'text-emerald-500', border: 'border-emerald-200 dark:border-emerald-900/50', bg: 'bg-emerald-500/10' },
  ];

  // Drag & Drop Handlers
  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    e.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragOver = (e: React.DragEvent, columnStatus: string) => {
    e.preventDefault();
    setDragOverColumn(columnStatus);
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: TaskStatus) => {
    e.preventDefault();
    setDragOverColumn(null);
    const taskId = e.dataTransfer.getData('text/plain');
    if (!taskId) return;

    const task = tasks.find((t) => t._id === taskId);
    if (!task) return;

    if (task.status === targetStatus) return;

    try {
      await updateTask(taskId, { status: targetStatus });
      addToast('success', 'Task Moved', `Moved task to column "${targetStatus}"`);
    } catch (err: any) {
      addToast('error', 'Move Failed', err.message || 'Access denied.');
    }
  };

  // Form submit for task
  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle || !taskDesc || !taskAssignee || !taskDueDate) {
      addToast('warning', 'Missing Fields', 'Please complete all required fields.');
      return;
    }

    try {
      await createTask({
        title: taskTitle,
        description: taskDesc,
        assignedTo: taskAssignee,
        projectId: activeProject._id,
        priority: taskPriority,
        dueDate: taskDueDate,
      });
      addToast('success', 'Task Assigned', 'New task added to To Do board.');
      setTaskModalOpen(false);
    } catch (err: any) {
      addToast('error', 'Creation Failed', err.message || 'Operation failed.');
    }
  };

  // Add Comment submit
  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim() || !selectedTask) return;

    try {
      await addComment(selectedTask._id, commentText);
      setCommentText('');
      addToast('success', 'Comment Posted', 'Comment appended successfully.');
    } catch (err: any) {
      addToast('error', 'Post Failed', err.message || 'Failed to add comment.');
    }
  };

  // Delete Comment
  const handleDeleteComment = async (commentId: string) => {
    if (!selectedTask) return;
    try {
      await deleteComment(selectedTask._id, commentId);
      addToast('success', 'Comment Removed', 'Comment was deleted.');
    } catch (err: any) {
      addToast('error', 'Deletion Failed', err.message || 'Unauthorized.');
    }
  };

  // Delete Task
  const handleDeleteTask = async (taskId: string) => {
    if (confirm('Are you absolutely sure you want to delete this task?')) {
      try {
        await deleteTask(taskId);
        setDetailModalOpen(false);
        addToast('success', 'Task Deleted', 'Task removed successfully.');
      } catch (err: any) {
        addToast('error', 'Failed', err.message || 'Unauthorized.');
      }
    }
  };

  const getPriorityBadgeColor = (p: TaskPriority) => {
    switch (p) {
      case 'high':
        return 'bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/20 dark:border-rose-900/40 dark:text-rose-400';
      case 'medium':
        return 'bg-amber-50 border-amber-200 text-amber-600 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-400';
      default:
        return 'bg-emerald-50 border-emerald-200 text-emerald-600 dark:bg-emerald-950/20 dark:border-emerald-900/40 dark:text-emerald-400';
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header navbar switcher */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => router.push('/projects')}
          className="p-2 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-all select-none"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="text-xl md:text-2xl font-extrabold tracking-tight">{activeProject.title}</h1>
          <p className="text-xs text-slate-400 font-medium line-clamp-1 max-w-xl">{activeProject.description}</p>
        </div>
      </div>

      {/* Board parameters search and filter header */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm">
        
        {/* Search */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks by keyword..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-sm placeholder:text-slate-400 focus:border-primary transition-all font-medium"
          />
        </div>

        {/* Filters */}
        <div className="flex items-center gap-3 flex-wrap">
          
          {/* Priority filter */}
          <div className="flex items-center gap-1.5">
            <SlidersHorizontal className="w-4 h-4 text-slate-400 hidden sm:block" />
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-xs font-semibold"
            >
              <option value="all">All Priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Assignee filter */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-xs font-semibold"
          >
            <option value="all">All Assignees</option>
            <option value="me">Assigned to Me</option>
            {activeProject.members.map((m) => (
              <option key={m.id || m._id} value={m.id || m._id}>
                {m.name}
              </option>
            ))}
          </select>

          {/* Create Task button (Admin only) */}
          {user?.role === 'admin' && (
            <button
              onClick={() => {
                setTaskTitle('');
                setTaskDesc('');
                setTaskPriority('medium');
                setTaskAssignee('');
                setTaskDueDate('');
                setTaskModalOpen(true);
              }}
              className="flex items-center gap-1 px-3 py-2 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl shadow-md transition-all select-none"
            >
              <Plus className="w-4 h-4" />
              <span>Add Task</span>
            </button>
          )}
        </div>
      </div>

      {/* Kanban Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {columns.map((col) => {
          const columnTasks = filteredTasks.filter((t) => t.status === col.status);
          const isDraggingOver = dragOverColumn === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={() => setDragOverColumn(null)}
              onDrop={(e) => handleDrop(e, col.status)}
              className={`flex flex-col gap-4 p-4 rounded-2xl border transition-all min-h-[550px] ${
                isDraggingOver
                  ? 'bg-slate-100/50 dark:bg-slate-800/40 border-primary scale-[1.01]'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800'
              }`}
            >
              
              {/* Column title */}
              <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/80">
                <div className="flex items-center gap-2">
                  <span className={`text-sm font-extrabold uppercase tracking-widest ${col.color}`}>
                    {col.title}
                  </span>
                  <span className="w-5 h-5 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-xs font-extrabold text-slate-500">
                    {columnTasks.length}
                  </span>
                </div>
              </div>

              {/* Tasks List */}
              <div className="flex-1 flex flex-col gap-3 overflow-y-auto max-h-[600px] pr-1">
                {columnTasks.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16 gap-1 text-center select-none">
                    <ClipboardList className="w-8 h-8 opacity-30 mb-1" />
                    <h5 className="font-semibold text-xs">No tasks found</h5>
                    <p className="text-[10px] max-w-[150px]">Drag cards here or add task items.</p>
                  </div>
                ) : (
                  columnTasks.map((task) => {
                    const isOverdue =
                      task.status !== 'completed' &&
                      new Date(task.dueDate).getTime() < Date.now();

                    return (
                      <div
                        key={task._id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task._id)}
                        onClick={() => {
                          setSelectedTask(task);
                          setCommentText('');
                          setDetailModalOpen(true);
                        }}
                        className="p-4 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800/80 hover:border-primary/50 dark:hover:border-primary/50 rounded-xl shadow-sm hover:shadow-md cursor-grab active:cursor-grabbing transition-all select-none space-y-3"
                      >
                        {/* Status elements */}
                        <div className="flex items-center justify-between gap-3">
                          <span
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border capitalize tracking-wide ${getPriorityBadgeColor(
                              task.priority
                            )}`}
                          >
                            {task.priority} Priority
                          </span>

                          <div className="flex items-center gap-1.5 shrink-0 text-slate-400 text-[10px] font-bold">
                            <Calendar className={`w-3.5 h-3.5 ${isOverdue ? 'text-rose-500' : 'text-slate-400'}`} />
                            <span className={isOverdue ? 'text-rose-500' : ''}>
                              {new Date(task.dueDate).toLocaleDateString()}
                            </span>
                          </div>
                        </div>

                        {/* Title & Desc */}
                        <div className="space-y-1">
                          <h4 className="font-bold text-sm text-slate-800 dark:text-white line-clamp-1 leading-snug">
                            {task.title}
                          </h4>
                          <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                            {task.description}
                          </p>
                        </div>

                        {/* Card footer */}
                        <div className="border-t border-slate-100 dark:border-slate-800/80 pt-3 flex items-center justify-between gap-3">
                          
                          {/* Comments icon count */}
                          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-semibold">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{task.comments?.length || 0}</span>
                          </div>

                          {/* Assignee Avatar */}
                          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={task.assignedTo?.avatar}
                              alt={task.assignedTo?.name}
                              title={task.assignedTo?.name}
                              className="w-5.5 h-5.5 rounded-full object-cover bg-slate-100 shrink-0 border border-slate-200 dark:border-slate-800"
                            />
                            <span className="truncate max-w-[80px] hidden sm:inline">{task.assignedTo?.name.split(' ')[0]}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* CREATE TASK MODAL */}
      {taskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setTaskModalOpen(false)} />
          
          <div className="relative w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl p-6 md:p-8 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold tracking-tight">Draft Workspace Task</h2>
              <button onClick={() => setTaskModalOpen(false)} className="p-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Task Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Write registration route tests"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Task Specifications *</label>
                <textarea
                  placeholder="Draft specifications, endpoints references..."
                  required
                  rows={3}
                  value={taskDesc}
                  onChange={(e) => setTaskDesc(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none text-sm font-medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Assignee Collaborator *</label>
                <select
                  required
                  value={taskAssignee}
                  onChange={(e) => setTaskAssignee(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary rounded-xl outline-none text-sm font-medium"
                >
                  <option value="">Select teammate...</option>
                  <option value={activeProject.createdBy.id || activeProject.createdBy._id}>
                    {activeProject.createdBy.name} (Creator)
                  </option>
                  {activeProject.members.map((m) => (
                    <option key={m.id || m._id} value={m.id || m._id}>
                      {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-sm font-medium"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Due Date *</label>
                  <input
                    type="date"
                    required
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-sm font-medium"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setTaskModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-500 text-sm font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-sm font-bold shadow-md transition-all"
                >
                  Assign Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TASK DETAILS MODAL DRAWER */}
      {detailModalOpen && selectedTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-end">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setDetailModalOpen(false)} />
          
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 h-full shadow-2xl flex flex-col gap-0 max-h-screen">
            
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800/80">
              <div className="flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-primary" />
                <h2 className="text-lg font-extrabold tracking-tight">Task Details</h2>
              </div>
              <div className="flex items-center gap-3">
                {user?.role === 'admin' && (
                  <button
                    onClick={() => handleDeleteTask(selectedTask._id)}
                    className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/20 text-rose-500 transition-colors"
                    title="Remove Task"
                  >
                    <Trash className="w-4 h-4" />
                  </button>
                )}
                <button onClick={() => setDetailModalOpen(false)} className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              
              {/* Title & priority badges */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-lg text-[10px] font-bold border capitalize tracking-wider ${getPriorityBadgeColor(selectedTask.priority)}`}>
                    {selectedTask.priority} Priority
                  </span>
                  <span className="px-2.5 py-0.5 rounded-lg text-[10px] font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300 border border-slate-200 dark:border-slate-850 uppercase tracking-wider">
                    Column: {selectedTask.status.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="text-xl font-bold tracking-tight leading-snug">{selectedTask.title}</h3>
              </div>

              {/* Grid properties */}
              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-100 dark:border-slate-800/80">
                <div className="space-y-1">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">Assignee</span>
                  <div className="flex items-center gap-2 text-xs font-bold">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={selectedTask.assignedTo?.avatar} alt={selectedTask.assignedTo?.name} className="w-6.5 h-6.5 rounded-full object-cover shrink-0" />
                    <span>{selectedTask.assignedTo?.name}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest block">Due Date</span>
                  <div className="flex items-center gap-1.5 text-xs font-bold">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>{new Date(selectedTask.dueDate).toLocaleDateString()}</span>
                  </div>
                </div>
              </div>

              {/* Description specifications */}
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Description</span>
                <p className="text-sm text-slate-400 leading-relaxed font-medium whitespace-pre-line p-4 rounded-xl border border-slate-100 dark:border-slate-800/50">
                  {selectedTask.description}
                </p>
              </div>

              {/* Comments Feed Thread */}
              <div className="space-y-4">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
                  Discussion Thread ({selectedTask.comments?.length || 0})
                </span>
                
                {/* Submit new comment */}
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Write a comment, drop updates..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none text-xs font-medium focus:border-primary"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-white text-xs font-bold rounded-xl flex items-center gap-1 select-none"
                  >
                    <MessageSquarePlus className="w-4 h-4" />
                    <span>Post</span>
                  </button>
                </form>

                {/* Feed Roster */}
                <div className="space-y-3">
                  {selectedTask.comments?.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No comments logged. Begin the conversation.</p>
                  ) : (
                    selectedTask.comments.map((c) => {
                      const cid = c._id;
                      const isAuthor =
                        typeof c.user === 'string'
                          ? c.user === user?.id
                          : c.user?.id === user?.id || c.user?._id === user?.id;

                      return (
                        <div key={cid} className="flex items-start justify-between gap-4 p-3 bg-slate-50 dark:bg-slate-950/20 border border-slate-100 dark:border-slate-800/30 rounded-xl">
                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-xs font-bold">
                              <span className="text-slate-800 dark:text-white">{c.userName}</span>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {new Date(c.createdAt).toLocaleTimeString()}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 leading-normal">{c.text}</p>
                          </div>
                          {(user?.role === 'admin' || isAuthor) && (
                            <button
                              onClick={() => handleDeleteComment(cid!)}
                              className="text-slate-400 hover:text-rose-500 transition-colors p-1"
                              title="Delete Comment"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Task Activity Logs feed */}
              <div className="space-y-3">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block">Task Audit Trail</span>
                <div className="space-y-2 border border-slate-100 dark:border-slate-800/40 rounded-xl p-4 bg-slate-50/50 dark:bg-slate-950/30 max-h-36 overflow-y-auto">
                  {selectedTask.activityLogs?.length === 0 ? (
                    <p className="text-xs text-slate-400 text-center py-2">No activity audits compiled.</p>
                  ) : (
                    selectedTask.activityLogs.map((log) => (
                      <div key={log._id} className="flex items-start gap-2 text-xs leading-normal">
                        <span className="w-1.5 h-1.5 mt-1.5 rounded-full bg-primary shrink-0 glow-text-primary" />
                        <p className="text-slate-400">
                          <strong className="text-slate-700 dark:text-white">{log.userName}</strong> {log.action}{' '}
                          <span className="text-[10px] text-slate-400 italic">
                            ({new Date(log.createdAt).toLocaleDateString()})
                          </span>
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </div>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}
