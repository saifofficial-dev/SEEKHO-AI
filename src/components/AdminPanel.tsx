import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  CreditCard,
  Download,
  Eye,
  LayoutDashboard,
  LogOut,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import {
  ALL_LESSONS,
  COURSE_META,
  GOAL_LABELS,
  TRACK_LABELS,
  formatTime,
} from '../data/courseData';
import {
  deleteEnrollmentForAdmin,
  fetchAllEnrollmentsForAdmin,
  fetchAllLessonProgress,
  fetchAllNotes,
  parsePaymentDetails,
} from '../lib/firestoreService';
import type {
  EnrollmentRecord,
  LessonNoteRecord,
  LessonProgressRecord,
} from '../types/course';
import { BrandLogo } from './BrandLogo';

interface AdminPanelProps {
  adminEmail: string;
  hasStudentEnrollment: boolean;
  onBackToCourse: () => void;
  onOpenStudentDashboard: () => void;
  onSignOut: () => Promise<void>;
}

const COURSE_PRICE_PKR = 2500;

function formatDateValue(raw: unknown): string {
  if (!raw) return '—';
  const asTimestamp = raw as { toDate?: () => Date };
  const date =
    typeof asTimestamp.toDate === 'function'
      ? asTimestamp.toDate()
      : raw instanceof Date
      ? raw
      : null;
  if (!date || Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function escapeCsvCell(value: unknown): string {
  let str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function AdminPanel({
  adminEmail,
  hasStudentEnrollment,
  onBackToCourse,
  onOpenStudentDashboard,
  onSignOut,
}: AdminPanelProps) {
  const [enrollments, setEnrollments] = useState<EnrollmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'completed'>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');

  const [selectedStudent, setSelectedStudent] = useState<EnrollmentRecord | null>(null);
  const [studentProgress, setStudentProgress] = useState<Record<string, LessonProgressRecord>>({});
  const [studentNotes, setStudentNotes] = useState<LessonNoteRecord[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadEnrollments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllEnrollmentsForAdmin();
      setEnrollments(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not load student enrollments.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  const enriched = useMemo(() => {
    return enrollments.map((record) => ({
      record,
      payment: parsePaymentDetails(record.motivation),
      pct: Math.round(
        (Math.min(ALL_LESSONS.length, record.completedCount || 0) /
          ALL_LESSONS.length) *
          100
      ),
      dateLabel: formatDateValue(record.enrolledAt),
    }));
  }, [enrollments]);

  const paymentMethods = useMemo(() => {
    const methods = new Set<string>();
    enriched.forEach((e) => {
      if (e.payment.method && e.payment.method !== 'Not specified') {
        methods.add(e.payment.method);
      }
    });
    return Array.from(methods).sort();
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ record, payment }) => {
      if (statusFilter === 'completed' && record.completedCount < ALL_LESSONS.length) {
        return false;
      }
      if (statusFilter === 'active' && record.completedCount >= ALL_LESSONS.length) {
        return false;
      }
      if (paymentFilter !== 'all' && payment.method !== paymentFilter) {
        return false;
      }
      if (!q) return true;
      return (
        record.fullName.toLowerCase().includes(q) ||
        record.email.toLowerCase().includes(q) ||
        (record.phone || '').toLowerCase().includes(q) ||
        payment.referenceId.toLowerCase().includes(q) ||
        payment.method.toLowerCase().includes(q)
      );
    });
  }, [enriched, searchQuery, statusFilter, paymentFilter]);

  const stats = useMemo(() => {
    const total = enrollments.length;
    const completed = enrollments.filter(
      (r) => (r.completedCount || 0) >= ALL_LESSONS.length
    ).length;
    const avgPct =
      total === 0
        ? 0
        : Math.round(
            enrollments.reduce(
              (sum, r) =>
                sum +
                (Math.min(ALL_LESSONS.length, r.completedCount || 0) /
                  ALL_LESSONS.length) *
                  100,
              0
            ) / total
          );
    const revenue = total * COURSE_PRICE_PKR;
    return { total, completed, avgPct, revenue };
  }, [enrollments]);

  const openStudentDetails = async (record: EnrollmentRecord) => {
    setSelectedStudent(record);
    setConfirmDeleteId(null);
    setLoadingDetails(true);
    setDetailsError(null);
    setStudentProgress({});
    setStudentNotes([]);
    try {
      const [prog, notes] = await Promise.all([
        fetchAllLessonProgress(record.userId),
        fetchAllNotes(record.userId),
      ]);
      setStudentProgress(prog);
      setStudentNotes(notes);
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : 'Could not load student details.'
      );
    } finally {
      setLoadingDetails(false);
    }
  };

  const handleDeleteStudent = async (userId: string) => {
    setDeletingId(userId);
    setDetailsError(null);
    try {
      await deleteEnrollmentForAdmin(userId);
      setEnrollments((prev) => prev.filter((r) => r.userId !== userId));
      setSelectedStudent(null);
      setConfirmDeleteId(null);
    } catch (err) {
      setDetailsError(
        err instanceof Error ? err.message : 'Could not remove enrollment.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Full Name',
      'Email',
      'Phone / WhatsApp',
      'Payment Amount',
      'Payment Method',
      'Transaction / Ref ID',
      'Lessons Completed',
      'Progress (%)',
      'Status',
      'Enrolled Date',
      'Note',
    ];
    const rows = filtered.map(({ record, payment, pct, dateLabel }) => [
      record.fullName,
      record.email,
      record.phone,
      payment.amountLabel,
      payment.method,
      payment.referenceId,
      `${record.completedCount || 0}/${ALL_LESSONS.length}`,
      pct,
      record.completedCount >= ALL_LESSONS.length ? 'Completed' : 'Active',
      dateLabel,
      payment.studentNote,
    ]);
    const csv = [
      headers.map(escapeCsvCell).join(','),
      ...rows.map((r) => r.map(escapeCsvCell).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'seekho-ai-enrollments.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const selectedPayment = selectedStudent
    ? parsePaymentDetails(selectedStudent.motivation)
    : null;

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onBackToCourse}
              className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] rounded-lg cursor-pointer shrink-0"
            >
              <BrandLogo size="sm" />
            </button>
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-[#dc5220] bg-[#fff1ea] border border-orange-200/80 px-2.5 py-1 rounded-full whitespace-nowrap">
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin Panel
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void loadEnrollments()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {hasStudentEnrollment && (
              <button
                type="button"
                onClick={onOpenStudentDashboard}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Student View</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToCourse}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Course Site</span>
            </button>
            <button
              type="button"
              onClick={() => void onSignOut()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-full transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 sm:px-6 py-8 space-y-6">
        {/* Heading Banner Card */}
        <div className="peach-hero-bg border border-orange-200/70 rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-[#f26430] uppercase tracking-wider">
              {COURSE_META.brand} Management
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Student Enrollments &amp; Payments
            </h1>
            <p className="text-sm text-slate-600">
              Signed in as <span className="font-medium text-slate-900">{adminEmail}</span> · Showing live records for{' '}
              <span className="font-medium text-slate-900">{COURSE_META.title}</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filtered.length === 0}
            className="inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-slate-950 hover:bg-[#14b89a] disabled:bg-slate-300 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV ({filtered.length})</span>
          </button>
        </div>

        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Students</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.total}
              </div>
              <div className="mt-1 text-xs text-slate-500">Enrolled accounts</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0fa085] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Recorded Revenue</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                PKR {stats.revenue.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {COURSE_META.priceLabel} per enrollment
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#f26430] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Certificates Unlocked</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.completed}
              </div>
              <div className="mt-1 text-xs text-slate-500">Finished all 12 classes</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Average Progress</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.avgPct}%
              </div>
              <div className="mt-1 text-xs text-slate-500">Across all students</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>

        {/* Search & Filters Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, phone, or Ref ID..."
              className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex bg-slate-100 p-1 rounded-xl">
              {(['all', 'active', 'completed'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer capitalize ${
                    statusFilter === tab
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'completed' ? 'Completed' : tab === 'active' ? 'In Progress' : 'All'}
                </button>
              ))}
            </div>

            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              aria-label="Filter by payment method"
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a]"
            >
              <option value="all">All Payment Methods</option>
              {paymentMethods.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Enrollments List Card */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading enrolled students...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {enrollments.length === 0
                  ? 'No student enrollments yet'
                  : 'No enrollments match your filter'}
              </p>
              <p className="text-xs text-slate-500">
                {enrollments.length === 0
                  ? 'When students fill out the course enrollment form, their records appear here automatically.'
                  : 'Try clearing your search or switching the status filter.'}
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-5">Student</th>
                      <th className="py-3.5 px-4">Phone / WhatsApp</th>
                      <th className="py-3.5 px-4">Payment Details</th>
                      <th className="py-3.5 px-4">Progress</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Enrolled</th>
                      <th className="py-3.5 px-5 text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filtered.map(({ record, payment, pct, dateLabel }) => {
                      const done = (record.completedCount || 0) >= ALL_LESSONS.length;
                      return (
                        <tr
                          key={record.userId}
                          className="hover:bg-slate-50/80 transition-colors"
                        >
                          <td className="py-4 px-5">
                            <div className="font-semibold text-slate-900">
                              {record.fullName}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">
                              {record.email}
                            </div>
                          </td>
                          <td className="py-4 px-4 font-mono text-xs text-slate-700 tabular-nums">
                            {record.phone || '—'}
                          </td>
                          <td className="py-4 px-4">
                            <div className="text-xs font-semibold text-slate-800">
                              {payment.method}{' '}
                              <span className="text-slate-400 font-normal">
                                ({payment.amountLabel})
                              </span>
                            </div>
                            <div className="font-mono text-xs text-[#0fa085] mt-0.5">
                              Ref: {payment.referenceId}
                            </div>
                          </td>
                          <td className="py-4 px-4 min-w-[150px]">
                            <div className="flex items-center justify-between text-xs mb-1 tabular-nums">
                              <span className="text-slate-600">
                                {record.completedCount || 0}/{ALL_LESSONS.length}
                              </span>
                              <span className="font-mono font-semibold text-slate-900">
                                {pct}%
                              </span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#14b89a] rounded-full"
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${
                                done
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-[#fff1ea] text-[#dc5220]'
                              }`}
                            >
                              {done ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" />
                                  Completed
                                </>
                              ) : (
                                'In Progress'
                              )}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {dateLabel}
                          </td>
                          <td className="py-4 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => void openStudentDetails(record)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-[#14b89a] hover:text-white rounded-full transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="lg:hidden divide-y divide-slate-100">
                {filtered.map(({ record, payment, pct, dateLabel }) => {
                  const done = (record.completedCount || 0) >= ALL_LESSONS.length;
                  return (
                    <div key={record.userId} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 truncate">
                            {record.fullName}
                          </div>
                          <div className="text-xs text-slate-500 truncate">
                            {record.email}
                          </div>
                        </div>
                        <span
                          className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full shrink-0 ${
                            done
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#fff1ea] text-[#dc5220]'
                          }`}
                        >
                          {done ? 'Completed' : 'In Progress'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <div className="text-slate-400">Payment</div>
                          <div className="font-semibold text-slate-800 mt-0.5">
                            {payment.method}
                          </div>
                          <div className="font-mono text-[#0fa085] mt-0.5 truncate">
                            {payment.referenceId}
                          </div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <div className="text-slate-400">Phone</div>
                          <div className="font-mono text-slate-800 mt-0.5 truncate">
                            {record.phone || '—'}
                          </div>
                          <div className="text-slate-500 mt-0.5">{dateLabel}</div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex-1">
                          <div className="flex justify-between text-xs mb-1 tabular-nums">
                            <span className="text-slate-500">
                              {record.completedCount || 0}/{ALL_LESSONS.length} lessons
                            </span>
                            <span className="font-mono font-semibold text-slate-900">
                              {pct}%
                            </span>
                          </div>
                          <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#14b89a] rounded-full"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void openStudentDetails(record)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-950 hover:bg-[#14b89a] rounded-full transition-colors cursor-pointer shrink-0"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </main>

      {/* Student Detail Modal */}
      {selectedStudent && selectedPayment && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Student Enrollment Details"
        >
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden my-auto">
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-[#f26430]">
                  Student Enrollment Record
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                  {selectedStudent.fullName}
                </h2>
                <p className="text-sm text-slate-500">{selectedStudent.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setConfirmDeleteId(null);
                }}
                aria-label="Close details"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6">
              {/* Payment & Contact Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-[#fff1ea] border border-orange-200/70 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-[#f26430] flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5" />
                    Payment Information
                  </div>
                  <div className="text-lg font-bold font-mono text-slate-900">
                    {selectedPayment.amountLabel}
                  </div>
                  <div className="text-xs text-slate-700">
                    Method: <span className="font-semibold">{selectedPayment.method}</span>
                  </div>
                  <div className="text-xs text-slate-700 font-mono">
                    Ref ID: <span className="font-semibold">{selectedPayment.referenceId}</span>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    Contact &amp; Learning Profile
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-900">
                    {selectedStudent.phone || 'No phone provided'}
                  </div>
                  <div className="text-xs text-slate-600">
                    Goal: <span className="text-slate-900 font-medium">{GOAL_LABELS[selectedStudent.learningGoal]}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    Track: <span className="text-slate-900 font-medium">{TRACK_LABELS[selectedStudent.preferredTrack]}</span> ·{' '}
                    {selectedStudent.weeklyHoursGoal} hrs/wk
                  </div>
                </div>
              </div>

              {selectedPayment.studentNote && (
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4">
                  <div className="text-xs font-semibold text-slate-500 mb-1">
                    Student Note
                  </div>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">
                    {selectedPayment.studentNote}
                  </p>
                </div>
              )}

              {detailsError && (
                <div className="flex items-start gap-2 p-3.5 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
                  <span>{detailsError}</span>
                </div>
              )}

              {/* Lesson Progress Breakdown */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h3 className="text-sm font-bold text-slate-900">
                    Lesson Progress ({selectedStudent.completedCount || 0} / {ALL_LESSONS.length})
                  </h3>
                  <span className="text-xs font-mono text-slate-500">
                    Enrolled {formatDateValue(selectedStudent.enrolledAt)}
                  </span>
                </div>

                {loadingDetails ? (
                  <div className="p-6 text-center text-xs text-slate-500 bg-slate-50 rounded-2xl">
                    Loading lesson progress and notes...
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {ALL_LESSONS.map((lesson) => {
                      const p = studentProgress[lesson.id];
                      const done = Boolean(p?.completed);
                      return (
                        <div
                          key={lesson.id}
                          className={`p-3 rounded-xl border text-xs flex items-start justify-between gap-2 ${
                            done
                              ? 'bg-emerald-50/70 border-emerald-200'
                              : 'bg-white border-slate-200/80'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">
                              {lesson.title}
                            </div>
                            <div className="text-slate-500 mt-0.5 tabular-nums">
                              Watch: {formatTime(p?.watchSeconds || 0)}
                              {p?.quizScore ? ` · Quiz: ${p.quizScore}%` : ''}
                            </div>
                          </div>
                          {done ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          ) : (
                            <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0 mt-0.5" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Saved Notes Preview */}
              {!loadingDetails && studentNotes.length > 0 && (
                <div>
                  <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-1.5">
                    <StickyNote className="w-4 h-4 text-[#f26430]" />
                    Saved Notes ({studentNotes.length})
                  </h3>
                  <div className="space-y-2">
                    {studentNotes.slice(0, 6).map((note) => (
                      <div
                        key={note.id}
                        className="p-3 bg-slate-50 border border-slate-200/80 rounded-xl text-xs"
                      >
                        <div className="flex justify-between text-slate-500 mb-1">
                          <span className="font-medium text-slate-700 truncate">
                            {note.lessonTitle}
                          </span>
                          <span className="font-mono shrink-0 ml-2">
                            {formatTime(note.timestampSeconds)}
                          </span>
                        </div>
                        <p className="text-slate-700">{note.content}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer Actions with inline 2-step delete confirmation */}
            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {confirmDeleteId === selectedStudent.userId ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-red-700">
                    Remove this student and all progress?
                  </span>
                  <button
                    type="button"
                    disabled={deletingId === selectedStudent.userId}
                    onClick={() => void handleDeleteStudent(selectedStudent.userId)}
                    className="px-3.5 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:bg-red-300 rounded-full cursor-pointer"
                  >
                    {deletingId === selectedStudent.userId ? 'Removing...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(null)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-full cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(selectedStudent.userId)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-full transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove Enrollment</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setSelectedStudent(null);
                  setConfirmDeleteId(null);
                }}
                className="px-5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-full cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
