import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  LayoutDashboard,
  Lock,
  LogOut,
  Menu,
  Play,
  Printer,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  ALL_LESSONS,
  COURSE_META,
  COURSE_MODULES,
  formatTime,
  GOAL_LABELS,
  TRACK_LABELS,
  getLessonById,
} from '../data/courseData';
import { getLast7DateKeys } from '../lib/firestoreService';
import type {
  DashboardSection,
  EnrollmentFormInput,
  EnrollmentRecord,
  LessonNoteRecord,
  LessonProgressRecord,
  StudyLogRecord,
} from '../types/course';
import { BrandLogo } from './BrandLogo';
import { EnrollmentForm } from './EnrollmentForm';
import { VideoLessonPlayer } from './VideoLessonPlayer';

interface StudentDashboardProps {
  enrollment: EnrollmentRecord;
  progressMap: Record<string, LessonProgressRecord>;
  notes: LessonNoteRecord[];
  studyLogs: Record<string, StudyLogRecord>;
  activeSection: DashboardSection;
  activeLessonId: string;
  autoPlayLesson?: boolean;
  isUpdatingProfile: boolean;
  profileError: string | null;
  profileSuccess: string | null;
  onChangeSection: (section: DashboardSection) => void;
  onSelectLesson: (lessonId: string) => void;
  onSaveWatchTime: (lessonId: string, seconds: number) => void;
  onToggleComplete: (
    lessonId: string,
    completed: boolean,
    watchSeconds: number
  ) => Promise<void>;
  onSaveQuizResult: (
    lessonId: string,
    passed: boolean,
    score: number,
    watchSeconds: number
  ) => Promise<void>;
  onAddNote: (
    lessonId: string,
    lessonTitle: string,
    content: string,
    timestampSeconds: number
  ) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onUpdateProfile: (input: EnrollmentFormInput) => Promise<void>;
  onBackToCourse: () => void;
  onSignOut: () => Promise<void>;
  isAdmin?: boolean;
  onOpenAdminPanel?: () => void;
}

const NAV_ITEMS: { key: DashboardSection; label: string; icon: typeof LayoutDashboard }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutDashboard },
  { key: 'lessons', label: 'Video Lessons', icon: Play },
  { key: 'notes', label: 'My Notes', icon: StickyNote },
  { key: 'certificate', label: 'Certificate', icon: Award },
  { key: 'profile', label: 'Enrollment', icon: User },
];

export function StudentDashboard({
  enrollment,
  progressMap,
  notes,
  studyLogs,
  activeSection,
  activeLessonId,
  autoPlayLesson = false,
  isUpdatingProfile,
  profileError,
  profileSuccess,
  onChangeSection,
  onSelectLesson,
  onSaveWatchTime,
  onToggleComplete,
  onSaveQuizResult,
  onAddNote,
  onDeleteNote,
  onUpdateProfile,
  onBackToCourse,
  onSignOut,
  isAdmin = false,
  onOpenAdminPanel,
}: StudentDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [noteQuery, setNoteQuery] = useState('');
  const [lessonFilter, setLessonFilter] = useState<'all' | 'remaining' | 'completed'>('all');

  const activeLesson = useMemo(
    () => getLessonById(activeLessonId) || ALL_LESSONS[0],
    [activeLessonId]
  );

  const completedLessonsCount = useMemo(
    () => ALL_LESSONS.filter((l) => progressMap[l.id]?.completed).length,
    [progressMap]
  );

  const quizzesPassedCount = useMemo(
    () => ALL_LESSONS.filter((l) => progressMap[l.id]?.quizPassed).length,
    [progressMap]
  );

  const totalWatchMinutes = useMemo(() => {
    const secs = Object.values(progressMap).reduce(
      (sum, p) => sum + (p.watchSeconds || 0),
      0
    );
    return Math.round(secs / 60);
  }, [progressMap]);

  const completionPct = Math.round((completedLessonsCount / ALL_LESSONS.length) * 100);

  const nextLessonToWatch = useMemo(() => {
    return (
      ALL_LESSONS.find((l) => !progressMap[l.id]?.completed) || ALL_LESSONS[0]
    );
  }, [progressMap]);

  const activeLessonIndex = ALL_LESSONS.findIndex((l) => l.id === activeLesson.id);
  const nextLessonAfterActive =
    activeLessonIndex >= 0 && activeLessonIndex < ALL_LESSONS.length - 1
      ? ALL_LESSONS[activeLessonIndex + 1]
      : undefined;

  const last7Days = useMemo(() => {
    return getLast7DateKeys().map((key) => {
      const dt = new Date(`${key}T12:00:00`);
      const label = dt.toLocaleDateString('en-US', { weekday: 'short' });
      const log = studyLogs[key];
      return {
        key,
        label,
        minutes: log?.minutesStudied ?? 0,
      };
    });
  }, [studyLogs]);

  const maxMinutes = Math.max(30, ...last7Days.map((d) => d.minutes));
  const weeklyMinutesTotal = last7Days.reduce((s, d) => s + d.minutes, 0);

  const filteredNotes = useMemo(() => {
    const q = noteQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.content.toLowerCase().includes(q) ||
        n.lessonTitle.toLowerCase().includes(q)
    );
  }, [notes, noteQuery]);

  // SVG Ring Math
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - completionPct / 100);

  const enrolledDateLabel = useMemo(() => {
    const raw = enrollment.enrolledAt as { toDate?: () => Date } | Date | undefined;
    const d =
      raw && typeof (raw as { toDate?: () => Date }).toDate === 'function'
        ? (raw as { toDate: () => Date }).toDate()
        : raw instanceof Date
        ? raw
        : new Date();
    return d.toLocaleDateString('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [enrollment.enrolledAt]);

  const navigateSection = (section: DashboardSection) => {
    onChangeSection(section);
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Student Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-slate-200 flex flex-col justify-between transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } print:hidden`}
      >
        <div>
          <div className="h-16 px-6 flex items-center justify-between border-b border-slate-200">
            <button
              type="button"
              onClick={onBackToCourse}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] rounded-lg cursor-pointer"
            >
              <BrandLogo size="sm" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close navigation"
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="px-4 py-5">
            <div className="px-3 mb-3 text-xs font-medium text-slate-500">
              Student Workspace
            </div>
            <nav className="space-y-1">
              {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
                const active = activeSection === key;
                const isCertLocked =
                  key === 'certificate' &&
                  completedLessonsCount < ALL_LESSONS.length;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => navigateSection(key)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#fff1ea] text-[#dc5220]'
                        : isCertLocked
                        ? 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <span className="flex items-center gap-3 min-w-0">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{label}</span>
                    </span>
                    {isCertLocked && (
                      <Lock
                        className="w-3.5 h-3.5 shrink-0 text-slate-400"
                        aria-label="Locked"
                      />
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="mt-8 px-3 pt-6 border-t border-slate-200">
              <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                <span>Course Progress</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums">
                  {completionPct}%
                </span>
              </div>
              <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#14b89a] rounded-full transition-all duration-300"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <div className="mt-2 text-xs text-slate-500 tabular-nums">
                {completedLessonsCount} of {ALL_LESSONS.length} lessons completed
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 border-t border-slate-200 space-y-2">
          {isAdmin && onOpenAdminPanel && (
            <button
              type="button"
              onClick={onOpenAdminPanel}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm font-semibold text-[#dc5220] bg-[#fff1ea] hover:bg-orange-100 rounded-lg transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>Admin Panel</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToCourse}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 shrink-0" />
            <span>Course Overview</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-slate-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Contextual Workspace Header */}
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200 px-5 sm:px-8 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>{COURSE_META.title}</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="text-slate-900 font-medium capitalize">
                {activeSection === 'lessons' ? 'Video Lessons' : activeSection}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-sm text-slate-600 truncate max-w-[200px]">
              {enrollment.fullName}
            </span>
            {activeSection !== 'lessons' && (
              <button
                type="button"
                onClick={() => {
                  onSelectLesson(nextLessonToWatch.id);
                  onChangeSection('lessons');
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Resume Lesson
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-8 max-w-6xl w-full mx-auto">
          {/* OVERVIEW */}
          {activeSection === 'overview' && (
            <div className="space-y-8">
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                  Welcome back, {enrollment.fullName.split(' ')[0]}
                </h1>
                <p className="mt-1.5 text-sm text-slate-600">
                  Track your progress through {COURSE_META.title} · Enrolled {enrolledDateLabel}
                </p>
              </div>

              {/* Hero Resume Banner + Progress Ring */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
                  <div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      Up next · Lesson {nextLessonToWatch.number} · {nextLessonToWatch.durationLabel}
                    </div>
                    <h2 className="mt-2 text-xl sm:text-2xl font-semibold text-slate-900 tracking-tight">
                      {nextLessonToWatch.title}
                    </h2>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-2xl">
                      {nextLessonToWatch.summary}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLesson(nextLessonToWatch.id);
                        onChangeSection('lessons');
                      }}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-lg transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      {completedLessonsCount === 0
                        ? 'Start Lesson 1.1'
                        : 'Continue Lesson'}
                    </button>
                    <span className="text-xs text-slate-500">
                      Goal: {GOAL_LABELS[enrollment.learningGoal]}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 flex flex-col items-center justify-center text-center">
                  <div className="relative w-32 h-32">
                    <svg className="w-32 h-32 -rotate-90" viewBox="0 0 120 120">
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="10"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r={radius}
                        fill="none"
                        stroke={completionPct === 100 ? '#0d856f' : '#14b89a'}
                        strokeWidth="10"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={strokeDashoffset}
                        className="transition-all duration-500"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                        {completionPct}%
                      </span>
                    </div>
                  </div>
                  <div className="mt-3 text-sm font-semibold text-slate-900">
                    {completionPct === 100 ? 'Course Complete' : 'Overall Progress'}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                    {completedLessonsCount} / {ALL_LESSONS.length} lessons completed
                  </div>
                </div>
              </div>

              {/* 4-Column Flat Student Metrics Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 rounded-xl bg-white divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
                <div className="p-5">
                  <div className="text-xs text-slate-500">Lessons Done</div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {completedLessonsCount} / {ALL_LESSONS.length}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-xs text-slate-500">Checkpoints Passed</div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {quizzesPassedCount} / {ALL_LESSONS.length}
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-xs text-slate-500">Time Watched</div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {totalWatchMinutes} min
                  </div>
                </div>
                <div className="p-5">
                  <div className="text-xs text-slate-500">Weekly Target</div>
                  <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                    {enrollment.weeklyHoursGoal} hrs
                  </div>
                </div>
              </div>

              {/* Module Progress + Weekly Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
                  <h3 className="text-base font-semibold text-slate-900">
                    Module Progress
                  </h3>
                  <div className="space-y-5">
                    {COURSE_MODULES.map((mod) => {
                      const done = mod.lessons.filter(
                        (l) => progressMap[l.id]?.completed
                      ).length;
                      const pct = Math.round((done / mod.lessons.length) * 100);
                      return (
                        <div key={mod.id} className="space-y-2">
                          <div className="flex items-center justify-between gap-4">
                            <button
                              type="button"
                              onClick={() => {
                                onSelectLesson(mod.lessons[0].id);
                                onChangeSection('lessons');
                              }}
                              className="text-sm font-medium text-slate-900 hover:text-[#0fa085] text-left cursor-pointer"
                            >
                              {mod.number}. {mod.title}
                            </button>
                            <span className="font-mono text-xs text-slate-500 shrink-0 tabular-nums">
                              {done} / {mod.lessons.length} ({pct}%)
                            </span>
                          </div>
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${
                                pct === 100 ? 'bg-emerald-600' : 'bg-[#14b89a]'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        Last 7 Days
                      </h3>
                      <span className="font-mono text-xs text-slate-500 tabular-nums">
                        {weeklyMinutesTotal} min total
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      Minutes recorded from your video sessions.
                    </p>
                  </div>

                  <div className="mt-6 h-40 flex items-end justify-between gap-2">
                    {last7Days.map((day) => {
                      const heightPct =
                        day.minutes === 0
                          ? 6
                          : Math.max(12, Math.round((day.minutes / maxMinutes) * 100));
                      return (
                        <div
                          key={day.key}
                          className="flex-1 flex flex-col items-center gap-2 h-full justify-end"
                        >
                          <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                            {day.minutes > 0 ? `${day.minutes}m` : ''}
                          </span>
                          <div
                            className={`w-full rounded-t-md transition-all ${
                              day.minutes > 0 ? 'bg-[#14b89a]' : 'bg-slate-200'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                          <span className="text-[11px] text-slate-500">
                            {day.label}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* VIDEO LESSONS STUDIO */}
          {activeSection === 'lessons' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
              <div className="xl:col-span-8 min-w-0">
                <VideoLessonPlayer
                  lesson={activeLesson}
                  progress={progressMap[activeLesson.id]}
                  notes={notes}
                  isEnrolled
                  autoPlay={autoPlayLesson}
                  onSaveWatchTime={(sec) => onSaveWatchTime(activeLesson.id, sec)}
                  onToggleComplete={(completed, sec) =>
                    onToggleComplete(activeLesson.id, completed, sec)
                  }
                  onSaveQuizResult={(passed, score, sec) =>
                    onSaveQuizResult(activeLesson.id, passed, score, sec)
                  }
                  onAddNote={(content, ts) =>
                    onAddNote(activeLesson.id, activeLesson.title, content, ts)
                  }
                  onDeleteNote={onDeleteNote}
                  onNextLesson={
                    nextLessonAfterActive
                      ? () => onSelectLesson(nextLessonAfterActive.id)
                      : undefined
                  }
                />
              </div>

              {/* Curriculum Checklist Sidebar */}
              <div className="xl:col-span-4 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="p-4 border-b border-slate-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Course Lessons
                    </h2>
                    <span className="font-mono text-xs text-slate-500 tabular-nums">
                      {completedLessonsCount}/{ALL_LESSONS.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                    {(
                      [
                        ['all', 'All'],
                        ['remaining', 'To Watch'],
                        ['completed', 'Done'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setLessonFilter(key)}
                        className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          lessonFilter === key
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="max-h-[680px] overflow-y-auto divide-y divide-slate-200">
                  {COURSE_MODULES.map((mod) => {
                    const visibleLessons = mod.lessons.filter((l) => {
                      const done = Boolean(progressMap[l.id]?.completed);
                      if (lessonFilter === 'remaining') return !done;
                      if (lessonFilter === 'completed') return done;
                      return true;
                    });
                    if (visibleLessons.length === 0) return null;

                    return (
                      <div key={mod.id}>
                        <div className="px-4 py-2.5 bg-slate-50 text-xs font-semibold text-slate-600">
                          Module {mod.number} · {mod.title}
                        </div>
                        <div className="divide-y divide-slate-100">
                          {visibleLessons.map((lesson) => {
                            const isCurrent = lesson.id === activeLesson.id;
                            const done = Boolean(progressMap[lesson.id]?.completed);
                            return (
                              <button
                                key={lesson.id}
                                type="button"
                                onClick={() => onSelectLesson(lesson.id)}
                                className={`w-full text-left px-4 py-3 flex items-start gap-3 transition-colors cursor-pointer ${
                                  isCurrent ? 'bg-[#fff1ea]/80' : 'hover:bg-slate-50'
                                }`}
                              >
                                {done ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                                ) : (
                                  <Circle
                                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                                      isCurrent ? 'text-[#0fa085]' : 'text-slate-300'
                                    }`}
                                  />
                                )}
                                <div className="min-w-0 flex-1">
                                  <div
                                    className={`text-sm leading-snug ${
                                      isCurrent
                                        ? 'font-semibold text-[#dc5220]'
                                        : 'font-medium text-slate-800'
                                    }`}
                                  >
                                    {lesson.number} {lesson.title}
                                  </div>
                                  <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                                    {lesson.durationLabel}
                                    {progressMap[lesson.id]?.quizPassed &&
                                      ` · Quiz ${progressMap[lesson.id].quizScore}%`}
                                  </div>
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* NOTES */}
          {activeSection === 'notes' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                    My Study Notes
                  </h1>
                  <p className="mt-1 text-sm text-slate-600">
                    All timestamped notes saved across your video lessons.
                  </p>
                </div>

                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={noteQuery}
                    onChange={(e) => setNoteQuery(e.target.value)}
                    placeholder="Search notes or lessons..."
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a]"
                  />
                </div>
              </div>

              {filteredNotes.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                  <StickyNote className="w-7 h-7 text-slate-400 mx-auto" strokeWidth={1.5} />
                  <p className="text-sm font-medium text-slate-800">
                    {notes.length === 0
                      ? 'No study notes yet'
                      : 'No notes match your search'}
                  </p>
                  <p className="text-sm text-slate-500 max-w-md mx-auto">
                    {notes.length === 0
                      ? 'Open any video lesson and switch to the Notes tab to save timestamped takeaways.'
                      : 'Try a different keyword or clear your search filter.'}
                  </p>
                  {notes.length === 0 && (
                    <button
                      type="button"
                      onClick={() => onChangeSection('lessons')}
                      className="mt-2 px-4 py-2 text-sm font-medium text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-lg transition-colors cursor-pointer"
                    >
                      Go to Video Lessons
                    </button>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
                  {filteredNotes.map((note) => (
                    <div
                      key={note.id}
                      className="p-5 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectLesson(note.lessonId);
                              onChangeSection('lessons');
                            }}
                            className="font-medium text-[#0fa085] hover:underline cursor-pointer"
                          >
                            {note.lessonTitle}
                          </button>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatTime(note.timestampSeconds)}
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                          {note.content}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteNote(note.id)}
                        aria-label="Delete note"
                        className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* CERTIFICATE */}
          {activeSection === 'certificate' && (
            <div className="space-y-6">
              {completedLessonsCount < ALL_LESSONS.length ? (
                <div className="bg-white border border-slate-200 rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-xs space-y-5">
                  <div className="w-16 h-16 rounded-2xl bg-[#fff1ea] text-[#f26430] flex items-center justify-center mx-auto">
                    <Lock className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                      Certificate Locked
                    </h1>
                    <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                      Finish watching and complete all {ALL_LESSONS.length} video lectures to unlock your personalized SEEKHO AI certificate.
                    </p>
                  </div>

                  <div className="max-w-sm mx-auto pt-2 space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-600 tabular-nums">
                      <span>Lectures Completed</span>
                      <span className="font-mono font-semibold text-slate-900">
                        {completedLessonsCount} / {ALL_LESSONS.length} ({completionPct}%)
                      </span>
                    </div>
                    <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#14b89a] rounded-full transition-all duration-300"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                    <p className="text-xs text-slate-500 tabular-nums">
                      {ALL_LESSONS.length - completedLessonsCount} lecture
                      {ALL_LESSONS.length - completedLessonsCount === 1 ? '' : 's'} remaining to unlock
                    </p>
                  </div>

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectLesson(nextLessonToWatch.id);
                        onChangeSection('lessons');
                      }}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" />
                      <span>Continue Watching Lectures</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                        Completion Certificate Unlocked
                      </h1>
                      <p className="mt-1 text-sm text-slate-600">
                        Congratulations! You completed all {ALL_LESSONS.length} video lectures in {COURSE_META.title}.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors cursor-pointer"
                    >
                      <Printer className="w-4 h-4" />
                      Print Certificate
                    </button>
                  </div>

                  <div className="bg-white border border-slate-300 rounded-3xl p-8 sm:p-14 text-center max-w-3xl mx-auto shadow-sm">
                    <div className="flex justify-center">
                      <BrandLogo size="lg" />
                    </div>
                    <h2 className="mt-6 text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
                      Certificate of Completion
                    </h2>
                    <p className="mt-6 text-sm text-slate-500">
                      This certifies that
                    </p>
                    <div className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 pb-3 border-b border-slate-200 max-w-md mx-auto">
                      {enrollment.fullName}
                    </div>
                    <p className="mt-6 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                      has successfully completed all {ALL_LESSONS.length} video lectures in {COURSE_META.title}: {COURSE_META.subtitle}.
                    </p>

                    <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 max-w-lg mx-auto">
                      <div>
                        <div className="font-semibold text-slate-900">
                          {COURSE_META.instructor.name}
                        </div>
                        <div>Course Instructor · SEEKHO AI</div>
                      </div>
                      <div className="tabular-nums">
                        <div className="font-semibold text-slate-900">
                          Track: {TRACK_LABELS[enrollment.preferredTrack]}
                        </div>
                        <div>Awarded {new Date().toLocaleDateString('en-US')}</div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ENROLLMENT PROFILE */}
          {activeSection === 'profile' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  Enrollment Details
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Update your study goals, weekly commitment, or certificate name at any time.
                </p>
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
                <EnrollmentForm
                  existingEnrollment={enrollment}
                  isSignedIn
                  isSubmitting={isUpdatingProfile}
                  submitError={profileError}
                  submitSuccess={profileSuccess}
                  mode="profile"
                  onSubmit={onUpdateProfile}
                />
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
