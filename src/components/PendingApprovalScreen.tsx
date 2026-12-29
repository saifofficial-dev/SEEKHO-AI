import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Clock,
  CreditCard,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { COURSE_META, JAZZCASH_ACCOUNT } from '../data/courseData';
import { fetchPaymentProof, parsePaymentDetails } from '../lib/firestoreService';
import type {
  EnrollmentFormInput,
  EnrollmentRecord,
  PaymentProofRecord,
} from '../types/course';
import { BrandLogo } from './BrandLogo';
import { EnrollmentForm } from './EnrollmentForm';

interface PendingApprovalScreenProps {
  enrollment: EnrollmentRecord;
  isAdmin: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  onRefreshStatus: () => Promise<void>;
  onResubmit: (input: EnrollmentFormInput) => Promise<void>;
  onOpenAdminPanel?: () => void;
  onBackToCourse: () => void;
  onSignOut: () => Promise<void>;
}

export function PendingApprovalScreen({
  enrollment,
  isAdmin,
  isSubmitting,
  submitError,
  onRefreshStatus,
  onResubmit,
  onOpenAdminPanel,
  onBackToCourse,
  onSignOut,
}: PendingApprovalScreenProps) {
  const [receipt, setReceipt] = useState<PaymentProofRecord | null>(null);
  const [checking, setChecking] = useState(false);

  const isRejected = enrollment.status === 'rejected';
  const payment = parsePaymentDetails(enrollment.motivation);

  useEffect(() => {
    let active = true;
    void fetchPaymentProof(enrollment.userId)
      .then((proof) => {
        if (active) setReceipt(proof);
      })
      .catch(() => {
        if (active) setReceipt(null);
      });
    return () => {
      active = false;
    };
  }, [enrollment.userId, enrollment.updatedAt]);

  const handleRefresh = async () => {
    setChecking(true);
    try {
      await onRefreshStatus();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900">
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
        <div className="max-w-5xl mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToCourse}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] rounded-lg cursor-pointer"
          >
            <BrandLogo size="sm" />
          </button>

          <div className="flex items-center gap-2">
            {isAdmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#dc5220] bg-[#fff1ea] hover:bg-orange-100 border border-orange-200/80 rounded-full transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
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

      <main className="max-w-3xl mx-auto px-5 sm:px-6 py-10 space-y-6">
        {isRejected ? (
          <div className="bg-white border border-red-200 rounded-3xl p-6 sm:p-8 shadow-xs space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="inline-block text-xs font-semibold text-red-700 bg-red-50 px-2.5 py-0.5 rounded-full">
                  Verification Rejected
                </div>
                <h1 className="text-2xl font-bold text-slate-900">
                  We Could Not Verify Your Payment
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Please double-check your JazzCash transfer to{' '}
                  <span className="font-semibold text-slate-900">
                    {JAZZCASH_ACCOUNT.number} ({JAZZCASH_ACCOUNT.accountName})
                  </span>{' '}
                  and upload a clear payment screenshot with the correct Transaction ID below.
                </p>
              </div>
            </div>

            <EnrollmentForm
              initialName={enrollment.fullName}
              initialEmail={enrollment.email}
              existingEnrollment={enrollment}
              isSignedIn
              isSubmitting={isSubmitting}
              submitError={submitError}
              mode="resubmit"
              onSubmit={onResubmit}
            />
          </div>
        ) : (
          <div className="bg-white border border-orange-200/80 rounded-3xl overflow-hidden shadow-xs">
            <div className="peach-hero-bg px-6 sm:px-8 py-8 border-b border-orange-200/60 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-white text-[#f26430] border border-orange-200/80 flex items-center justify-center mx-auto shadow-xs">
                <Clock className="w-7 h-7" />
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#dc5220] bg-white border border-orange-200/80 px-3 py-1 rounded-full">
                Pending Admin Approval
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Payment Submitted for Verification
              </h1>
              <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
                Thank you, <span className="font-semibold text-slate-900">{enrollment.fullName}</span>! Your JazzCash receipt screenshot and enrollment details have been sent to the admin. Once your payment is verified and approved, your Student Portal and all 12 video classes will unlock automatically.
              </p>
            </div>

            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-1.5 text-sm">
                  <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-[#f26430]" />
                    Submitted Payment Details
                  </div>
                  <div className="font-bold text-slate-900">
                    {COURSE_META.title}
                  </div>
                  <div className="text-xs text-slate-700">
                    Method: <span className="font-semibold">JazzCash</span> ·{' '}
                    <span className="font-mono font-semibold">{JAZZCASH_ACCOUNT.amountLabel}</span>
                  </div>
                  <div className="text-xs text-slate-700">
                    Sent to: <span className="font-mono">{JAZZCASH_ACCOUNT.number}</span> ({JAZZCASH_ACCOUNT.accountName})
                  </div>
                  <div className="text-xs text-[#0fa085] font-mono font-semibold">
                    TID: {receipt?.transactionRef || payment.referenceId}
                  </div>
                </div>

                {receipt ? (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex items-center gap-3.5">
                    <img
                      src={receipt.imageData}
                      alt="Submitted JazzCash screenshot"
                      className="w-20 h-20 object-cover rounded-xl border border-slate-200 bg-white shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-500">
                        Uploaded Screenshot
                      </div>
                      <div className="text-sm font-semibold text-slate-900 truncate mt-0.5">
                        {receipt.fileName}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        Waiting for admin review
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 flex flex-col justify-center">
                    <div className="text-xs font-semibold text-slate-500">
                      Contact Number
                    </div>
                    <div className="text-sm font-mono font-semibold text-slate-900 mt-1">
                      {enrollment.phone || '—'}
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      {enrollment.email}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => void handleRefresh()}
                  disabled={checking}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-teal-300 rounded-full transition-colors cursor-pointer"
                >
                  <RefreshCw className={`w-4 h-4 ${checking ? 'animate-spin' : ''}`} />
                  <span>{checking ? 'Checking Status...' : 'Check Approval Status'}</span>
                </button>

                <button
                  type="button"
                  onClick={onBackToCourse}
                  className="px-5 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
