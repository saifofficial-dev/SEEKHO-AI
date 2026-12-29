import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  Eye,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  StickyNote,
  Trash2,
  Users,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import {
  ALL_LESSONS,
  COURSE_META,
  GOAL_LABELS,
  JAZZCASH_ACCOUNT,
  TRACK_LABELS,
  formatTime,
} from '../data/courseData';
import {
  adminUpdateEnrollmentStatus,
  deleteEnrollmentForAdmin,
  fetchAllEnrollmentsForAdmin,
  fetchAllLessonProgress,
  fetchAllNotes,
  fetchPaymentProof,
  parsePaymentDetails,
} from '../lib/firestoreService';
import type {
  EnrollmentRecord,
  EnrollmentStatus,
  LessonNoteRecord,
  LessonProgressRecord,
  PaymentProofRecord,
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

type AdminFilterTab = 'all' | 'pending' | 'active' | 'completed' | 'rejected';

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

function getStatusBadge(status: EnrollmentStatus) {
  switch (status) {
    case 'pending':
      return {
        label: 'Pending Approval',
        classes: 'bg-amber-50 text-amber-800 border border-amber-200',
      };
    case 'rejected':
      return {
        label: 'Rejected',
        classes: 'bg-red-50 text-red-700 border border-red-200',
      };
    case 'completed':
      return {
        label: 'Completed',
        classes: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      };
    default:
      return {
        label: 'Approved',
        classes: 'bg-teal-50 text-[#0fa085] border border-teal-200',
      };
  }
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
  const [statusFilter, setStatusFilter] = useState<AdminFilterTab>('all');

  const [selectedStudent, setSelectedStudent] = useState<EnrollmentRecord | null>(null);
  const [selectedProof, setSelectedProof] = useState<PaymentProofRecord | null>(null);
  const [studentProgress, setStudentProgress] = useState<Record<string, LessonProgressRecord>>({});
  const [studentNotes, setStudentNotes] = useState<LessonNoteRecord[]>([]);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);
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

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter(({ record, payment }) => {
      if (statusFilter !== 'all' && record.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        record.fullName.toLowerCase().includes(q) ||
        record.email.toLowerCase().includes(q) ||
        (record.phone || '').toLowerCase().includes(q) ||
        payment.referenceId.toLowerCase().includes(q)
      );
    });
  }, [enriched, searchQuery, statusFilter]);

  const stats = useMemo(() => {
    const total = enrollments.length;
    const pending = enrollments.filter((r) => r.status === 'pending').length;
    const approved = enrollments.filter(
      (r) => r.status === 'active' || r.status === 'completed'
    ).length;
    const completed = enrollments.filter((r) => r.status === 'completed').length;
    const confirmedRevenue = approved * COURSE_PRICE_PKR;
    return { total, pending, approved, completed, confirmedRevenue };
  }, [enrollments]);

  const openStudentDetails = async (record: EnrollmentRecord) => {
    setSelectedStudent(record);
    setSelectedProof(null);
    setConfirmDeleteId(null);
    setLoadingDetails(true);
    setDetailsError(null);
    setStudentProgress({});
    setStudentNotes([]);
    try {
      const [proof, prog, notes] = await Promise.all([
        fetchPaymentProof(record.userId),
        fetchAllLessonProgress(record.userId),
        fetchAllNotes(record.userId),
      ]);
      setSelectedProof(proof);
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

  const handleStatusChange = async (
    record: EnrollmentRecord,
    nextStatus: EnrollmentStatus
  ) => {
    setUpdatingStatusId(record.userId);
    setError(null);
    setDetailsError(null);
    try {
      await adminUpdateEnrollmentStatus(record.userId, nextStatus);
      setEnrollments((prev) =>
        prev.map((r) =>
          r.userId === record.userId ? { ...r, status: nextStatus } : r
        )
      );
      if (selectedStudent?.userId === record.userId) {
        setSelectedStudent((prev) =>
          prev ? { ...prev, status: nextStatus } : prev
        );
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not update approval status.';
      setError(msg);
      setDetailsError(msg);
    } finally {
      setUpdatingStatusId(null);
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
      'Payment Method',
      'Payment Amount',
      'JazzCash TID',
      'Status',
      'Lessons Completed',
      'Progress (%)',
      'Enrolled Date',
      'Note',
    ];
    const rows = filtered.map(({ record, payment, pct, dateLabel }) => [
      record.fullName,
      record.email,
      record.phone,
      'JazzCash',
      payment.amountLabel,
      payment.referenceId,
      getStatusBadge(record.status).label,
      `${record.completedCount || 0}/${ALL_LESSONS.length}`,
      pct,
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
              {COURSE_META.brand} Verification Desk
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              JazzCash Payment Approvals
            </h1>
            <p className="text-sm text-slate-600">
              Receiving Account: <span className="font-mono font-semibold text-slate-900">{JAZZCASH_ACCOUNT.number}</span> ({JAZZCASH_ACCOUNT.accountName}) · Signed in as{' '}
              <span className="font-medium text-slate-900">{adminEmail}</span>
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
          <div className="bg-white border border-amber-200/90 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-amber-800">Pending Approval</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.pending}
              </div>
              <div className="mt-1 text-xs text-slate-500">Needs screenshot check</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Confirmed Revenue</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                PKR {stats.confirmedRevenue.toLocaleString()}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {stats.approved} approved student{stats.approved === 1 ? '' : 's'}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-orange-50 text-[#f26430] flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-medium text-slate-500">Total Submissions</div>
              <div className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                {stats.total}
              </div>
              <div className="mt-1 text-xs text-slate-500">All enrollment forms</div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-[#0fa085] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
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
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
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
              placeholder="Search name, email, phone, or JazzCash TID..."
              className="w-full pl-10 pr-4 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a]"
            />
          </div>

          <div className="flex flex-wrap gap-1 bg-slate-100 p-1 rounded-xl">
            {(
              [
                { key: 'all', label: 'All' },
                { key: 'pending', label: `Pending (${stats.pending})` },
                { key: 'active', label: 'Approved' },
                { key: 'completed', label: 'Completed' },
                { key: 'rejected', label: 'Rejected' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  statusFilter === tab.key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-4 bg-red-50 border border-red-200 rounded-2xl text-sm text-red-800"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Enrollments Table / Cards */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-slate-500">
              Loading student submissions...
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                <Users className="w-6 h-6" />
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {enrollments.length === 0
                  ? 'No student submissions yet'
                  : 'No enrollments match this filter'}
              </p>
              <p className="text-xs text-slate-500">
                {enrollments.length === 0
                  ? 'When students submit their JazzCash payment and screenshot, they appear here for verification.'
                  : 'Try switching tabs or clearing your search.'}
              </p>
            </div>
          ) : (
            <>
              <div className="hidden lg:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3.5 px-5">Student</th>
                      <th className="py-3.5 px-4">Phone / WhatsApp</th>
                      <th className="py-3.5 px-4">JazzCash TID</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4">Progress</th>
                      <th className="py-3.5 px-4">Submitted</th>
                      <th className="py-3.5 px-5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {filtered.map(({ record, payment, pct, dateLabel }) => {
                      const badge = getStatusBadge(record.status);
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
                            <div className="font-mono text-xs font-semibold text-[#0fa085]">
                              {payment.referenceId}
                            </div>
                            <div className="text-xs text-slate-500">
                              JazzCash · {payment.amountLabel}
                            </div>
                          </td>
                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${badge.classes}`}
                            >
                              {badge.label}
                            </span>
                          </td>
                          <td className="py-4 px-4 min-w-[130px]">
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
                          <td className="py-4 px-4 text-xs text-slate-600 whitespace-nowrap tabular-nums">
                            {dateLabel}
                          </td>
                          <td className="py-4 px-5 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => void openStudentDetails(record)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-950 hover:bg-[#14b89a] rounded-full transition-colors cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>
                                {record.status === 'pending' ? 'Verify' : 'View'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="lg:hidden divide-y divide-slate-100">
                {filtered.map(({ record, payment, dateLabel }) => {
                  const badge = getStatusBadge(record.status);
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
                          className={`inline-flex items-center px-2.5 py-1 text-xs font-semibold rounded-full shrink-0 ${badge.classes}`}
                        >
                          {badge.label}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <div className="text-slate-400">JazzCash TID</div>
                          <div className="font-mono font-semibold text-[#0fa085] mt-0.5 truncate">
                            {payment.referenceId}
                          </div>
                        </div>
                        <div className="bg-slate-50 rounded-xl p-2.5">
                          <div className="text-slate-400">Phone</div>
                          <div className="font-mono text-slate-800 mt-0.5 truncate">
                            {record.phone || '—'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs text-slate-500">{dateLabel}</span>
                        <button
                          type="button"
                          onClick={() => void openStudentDetails(record)}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-slate-950 hover:bg-[#14b89a] rounded-full transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>
                            {record.status === 'pending' ? 'Verify Receipt' : 'View'}
                          </span>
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

      {/* Student Verification Detail Modal */}
      {selectedStudent && selectedPayment && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Verify Student Payment"
        >
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden my-auto">
            <div className="px-6 py-5 border-b border-slate-100 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-0.5 text-xs font-semibold rounded-full ${
                      getStatusBadge(selectedStudent.status).classes
                    }`}
                  >
                    {getStatusBadge(selectedStudent.status).label}
                  </span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 mt-1.5">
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
              {/* Approval Action Banner */}
              <div className="bg-[#fff1ea] border border-orange-200/80 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="text-sm text-slate-800">
                  {selectedStudent.status === 'pending'
                    ? 'Check the JazzCash screenshot below before approving portal access.'
                    : selectedStudent.status === 'rejected'
                    ? 'Payment is currently rejected. Student can resubmit or you can approve.'
                    : 'Student account is approved with full access to all 12 video classes.'}
                </div>
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {selectedStudent.status !== 'active' &&
                    selectedStudent.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={updatingStatusId === selectedStudent.userId}
                        onClick={() =>
                          void handleStatusChange(selectedStudent, 'active')
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-teal-300 rounded-full cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>
                          {updatingStatusId === selectedStudent.userId
                            ? 'Updating...'
                            : 'Approve Account'}
                        </span>
                      </button>
                    )}
                  {selectedStudent.status !== 'rejected' &&
                    selectedStudent.status !== 'completed' && (
                      <button
                        type="button"
                        disabled={updatingStatusId === selectedStudent.userId}
                        onClick={() =>
                          void handleStatusChange(selectedStudent, 'rejected')
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 disabled:opacity-60 rounded-full cursor-pointer"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Reject Payment</span>
                      </button>
                    )}
                </div>
              </div>

              {/* Payment Screenshot Card */}
              <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#f26430]" />
                    JazzCash Payment Screenshot
                  </div>
                  {selectedProof && (
                    <button
                      type="button"
                      onClick={() => setZoomedImage(selectedProof.imageData)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#0fa085] hover:underline cursor-pointer"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                      <span>Full View</span>
                    </button>
                  )}
                </div>

                {loadingDetails ? (
                  <div className="p-8 text-center text-xs text-slate-500">
                    Loading receipt screenshot...
                  </div>
                ) : selectedProof ? (
                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    <button
                      type="button"
                      onClick={() => setZoomedImage(selectedProof.imageData)}
                      className="w-full sm:w-56 h-56 rounded-xl overflow-hidden border border-slate-200 bg-white shrink-0 cursor-zoom-in"
                    >
                      <img
                        src={selectedProof.imageData}
                        alt="Student JazzCash payment screenshot"
                        className="w-full h-full object-contain"
                      />
                    </button>
                    <div className="space-y-2 text-xs text-slate-700">
                      <div>
                        <span className="text-slate-500">Method:</span>{' '}
                        <span className="font-semibold text-slate-900">JazzCash</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Amount:</span>{' '}
                        <span className="font-mono font-semibold text-slate-900">
                          {selectedProof.amountLabel}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Transaction ID:</span>{' '}
                        <span className="font-mono font-bold text-[#0fa085]">
                          {selectedProof.transactionRef}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">File:</span>{' '}
                        <span>{selectedProof.fileName}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Uploaded:</span>{' '}
                        <span>{formatDateValue(selectedProof.uploadedAt)}</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-5 bg-white border border-slate-200 rounded-xl text-xs text-slate-500">
                    No screenshot uploaded for this enrollment record.
                  </div>
                )}
              </div>

              {/* Contact & Profile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-600 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5" />
                    Contact Details
                  </div>
                  <div className="text-sm font-mono font-semibold text-slate-900">
                    {selectedStudent.phone || 'No phone provided'}
                  </div>
                  <div className="text-xs text-slate-600">
                    Submitted TID:{' '}
                    <span className="font-mono font-semibold text-slate-900">
                      {selectedPayment.referenceId}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-600">
                    Learning Profile
                  </div>
                  <div className="text-xs text-slate-700">
                    Goal: <span className="font-medium text-slate-900">{GOAL_LABELS[selectedStudent.learningGoal]}</span>
                  </div>
                  <div className="text-xs text-slate-700">
                    Track: <span className="font-medium text-slate-900">{TRACK_LABELS[selectedStudent.preferredTrack]}</span> ·{' '}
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

              {/* Lesson Progress */}
              {(selectedStudent.status === 'active' ||
                selectedStudent.status === 'completed') && (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-slate-900">
                      Lesson Progress ({selectedStudent.completedCount || 0} / {ALL_LESSONS.length})
                    </h3>
                  </div>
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
                </div>
              )}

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

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
              {confirmDeleteId === selectedStudent.userId ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-red-700">
                    Remove this student and receipt?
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

      {/* Fullscreen Screenshot Lightbox */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setZoomedImage(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Full Screenshot View"
        >
          <button
            type="button"
            onClick={() => setZoomedImage(null)}
            aria-label="Close full image"
            className="absolute top-4 right-4 p-2.5 bg-white/90 text-slate-900 rounded-full hover:bg-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={zoomedImage}
            alt="Full JazzCash payment screenshot"
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[90vh] rounded-2xl shadow-2xl object-contain bg-white"
          />
        </div>
      )}
    </div>
  );
}
