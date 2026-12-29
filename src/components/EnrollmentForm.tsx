import React, { useState, useEffect, useRef } from 'react';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ImagePlus,
  Lock,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  COURSE_META,
  GOAL_LABELS,
  JAZZCASH_ACCOUNT,
  TRACK_LABELS,
} from '../data/courseData';
import type {
  EnrollmentFormInput,
  EnrollmentReceiptPayload,
  EnrollmentRecord,
  ExperienceLevel,
  LearningGoal,
  PreferredTrack,
} from '../types/course';
import { validateEnrollmentInput } from '../lib/firestoreService';
import { compressReceiptImage } from '../lib/imageCompress';

interface EnrollmentFormProps {
  initialEmail?: string;
  initialName?: string;
  existingEnrollment?: EnrollmentRecord | null;
  isSignedIn: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  submitSuccess?: string | null;
  mode?: 'enroll' | 'resubmit' | 'profile';
  onSubmit: (input: EnrollmentFormInput) => Promise<void>;
}

export function EnrollmentForm({
  initialEmail = '',
  initialName = '',
  existingEnrollment,
  isSignedIn,
  isSubmitting,
  submitError,
  submitSuccess,
  mode = 'enroll',
  onSubmit,
}: EnrollmentFormProps) {
  const needsPaymentProof = mode === 'resubmit' || (mode === 'enroll' && !existingEnrollment);

  const [fullName, setFullName] = useState(
    existingEnrollment?.fullName || initialName
  );
  const [email, setEmail] = useState(existingEnrollment?.email || initialEmail);
  const [phone, setPhone] = useState(existingEnrollment?.phone || '');
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel>(
    existingEnrollment?.experienceLevel || 'beginner'
  );
  const [learningGoal, setLearningGoal] = useState<LearningGoal>(
    existingEnrollment?.learningGoal || 'upskill_engineering'
  );
  const [preferredTrack, setPreferredTrack] = useState<PreferredTrack>(
    existingEnrollment?.preferredTrack || 'foundations'
  );
  const [weeklyHoursGoal, setWeeklyHoursGoal] = useState<number>(
    existingEnrollment?.weeklyHoursGoal || 6
  );
  const [transactionRef, setTransactionRef] = useState('');
  const [motivation, setMotivation] = useState(
    mode === 'profile' ? existingEnrollment?.motivation || '' : ''
  );

  const [receipt, setReceipt] = useState<EnrollmentReceiptPayload | null>(null);
  const [receiptKB, setReceiptKB] = useState<number | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [copiedNumber, setCopiedNumber] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (existingEnrollment) {
      setFullName(existingEnrollment.fullName);
      setEmail(existingEnrollment.email);
      setPhone(existingEnrollment.phone);
      setExperienceLevel(existingEnrollment.experienceLevel);
      setLearningGoal(existingEnrollment.learningGoal);
      setPreferredTrack(existingEnrollment.preferredTrack);
      setWeeklyHoursGoal(existingEnrollment.weeklyHoursGoal);
      if (mode === 'profile') {
        setMotivation(existingEnrollment.motivation);
      }
    } else {
      if (initialName && !fullName) setFullName(initialName);
      if (initialEmail && !email) setEmail(initialEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingEnrollment, initialEmail, initialName, mode]);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(JAZZCASH_ACCOUNT.number);
      setCopiedNumber(true);
      window.setTimeout(() => setCopiedNumber(false), 2000);
    } catch {
      setCopiedNumber(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLocalError(null);
    setProcessingImage(true);
    try {
      const compressed = await compressReceiptImage(file);
      setReceipt({
        transactionRef: transactionRef.trim(),
        fileName: compressed.fileName,
        imageData: compressed.imageData,
      });
      setReceiptKB(compressed.approxKB);
    } catch (err) {
      setReceipt(null);
      setReceiptKB(null);
      setLocalError(
        err instanceof Error ? err.message : 'Could not process screenshot.'
      );
    } finally {
      setProcessingImage(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (needsPaymentProof) {
      if (phone.trim().length < 7) {
        setLocalError('Please enter your active Phone / WhatsApp number.');
        return;
      }
      if (transactionRef.trim().length < 4) {
        setLocalError('Please enter your JazzCash Transaction ID (TID).');
        return;
      }
      if (!receipt) {
        setLocalError('Please upload a screenshot of your JazzCash payment receipt.');
        return;
      }
    }

    const formattedMotivation = needsPaymentProof
      ? `[Paid ${JAZZCASH_ACCOUNT.amountLabel} · JazzCash · Ref: ${transactionRef
          .trim()
          .slice(0, 40)}] ${motivation.trim()}`.slice(0, 500)
      : motivation.trim().slice(0, 500);

    const payload: EnrollmentFormInput = {
      fullName,
      email,
      phone,
      experienceLevel,
      learningGoal,
      preferredTrack,
      weeklyHoursGoal,
      motivation: formattedMotivation,
      receipt: needsPaymentProof && receipt
        ? {
            transactionRef: transactionRef.trim().slice(0, 60),
            fileName: receipt.fileName,
            imageData: receipt.imageData,
          }
        : undefined,
    };

    const validationErr = validateEnrollmentInput(payload);
    if (validationErr) {
      setLocalError(validationErr);
      return;
    }
    await onSubmit(payload);
  };

  const activeError = localError || submitError;

  return (
    <form onSubmit={handleFormSubmit} className="space-y-5" noValidate>
      {needsPaymentProof && (
        <div className="bg-[#fff1ea] border border-orange-200/80 rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-[#f26430] uppercase tracking-wide">
                Payment Method: JazzCash Only
              </div>
              <div className="text-sm font-bold text-slate-900 mt-0.5">
                {COURSE_META.title} (12 Video Classes)
              </div>
            </div>
            <div className="text-right">
              <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
                {JAZZCASH_ACCOUNT.amountLabel}
              </div>
              <div className="text-xs text-slate-600">One-time fee</div>
            </div>
          </div>

          <div className="bg-white border border-orange-200/70 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs text-slate-500">
                Send <span className="font-semibold text-slate-900">{JAZZCASH_ACCOUNT.amountLabel}</span> via JazzCash to:
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5">
                <span className="font-mono text-lg font-bold text-slate-900 tracking-wide">
                  {JAZZCASH_ACCOUNT.number}
                </span>
                <span className="text-sm font-semibold text-[#dc5220]">
                  {JAZZCASH_ACCOUNT.accountName}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyNumber()}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-[#14b89a] hover:text-white rounded-full transition-colors cursor-pointer shrink-0"
            >
              {copiedNumber ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Number</span>
                </>
              )}
            </button>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Transfer <span className="font-semibold">{JAZZCASH_ACCOUNT.amountLabel}</span> to{' '}
            <span className="font-semibold">JazzCash ({JAZZCASH_ACCOUNT.number} — {JAZZCASH_ACCOUNT.accountName})</span>, enter the Transaction ID below, and upload your payment screenshot. After admin verifies your payment, your portal unlocks automatically.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${mode}-fullName`}
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Full Name
          </label>
          <input
            id={`${mode}-fullName`}
            type="text"
            required
            maxLength={100}
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="e.g. Ayesha Khan"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
          />
        </div>

        <div>
          <label
            htmlFor={`${mode}-email`}
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Email Address
          </label>
          <input
            id={`${mode}-email`}
            type="email"
            required
            maxLength={150}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label
            htmlFor={`${mode}-phone`}
            className="block text-sm font-medium text-slate-800 mb-1.5"
          >
            Phone / WhatsApp Number
          </label>
          <input
            id={`${mode}-phone`}
            type="tel"
            required={needsPaymentProof}
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="03XX XXXXXXX"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
          />
        </div>

        {needsPaymentProof ? (
          <div>
            <label
              htmlFor={`${mode}-txn`}
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              JazzCash Transaction ID (TID)
            </label>
            <input
              id={`${mode}-txn`}
              type="text"
              required
              maxLength={40}
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. 012345678901"
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
            />
          </div>
        ) : (
          <div>
            <label
              htmlFor={`${mode}-experience`}
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Current Experience Level
            </label>
            <select
              id={`${mode}-experience`}
              value={experienceLevel}
              onChange={(e) =>
                setExperienceLevel(e.target.value as ExperienceLevel)
              }
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
            >
              <option value="beginner">Beginner — new to AI systems</option>
              <option value="intermediate">Intermediate — comfortable with tools</option>
              <option value="advanced">Advanced — building AI workflows</option>
            </select>
          </div>
        )}
      </div>

      {/* Required Payment Screenshot Upload */}
      {needsPaymentProof && (
        <div>
          <label className="block text-sm font-medium text-slate-800 mb-1.5">
            Upload JazzCash Payment Screenshot{' '}
            <span className="text-[#f26430]">*</span>
          </label>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => void handleFileSelect(e)}
            className="hidden"
          />

          {receipt ? (
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-4">
              <img
                src={receipt.imageData}
                alt="Payment screenshot preview"
                className="w-24 h-24 object-cover rounded-xl border border-slate-200 bg-white shrink-0"
              />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center gap-1.5 text-sm font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span className="truncate">{receipt.fileName}</span>
                </div>
                <p className="text-xs text-slate-600 tabular-nums">
                  Ready to send to admin for verification
                  {receiptKB ? ` · ${receiptKB} KB` : ''}
                </p>
                <div className="pt-1 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-100 rounded-full cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    Change
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setReceipt(null);
                      setReceiptKB(null);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-full cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={processingImage}
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-slate-300 hover:border-[#14b89a] hover:bg-teal-50/30 rounded-2xl p-6 text-center transition-colors cursor-pointer disabled:opacity-60"
            >
              <div className="w-11 h-11 rounded-2xl bg-[#fff1ea] text-[#f26430] flex items-center justify-center mx-auto mb-2.5">
                <ImagePlus className="w-5 h-5" />
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {processingImage
                  ? 'Compressing screenshot...'
                  : 'Click to upload JazzCash receipt screenshot'}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                JPG, PNG, or WebP · Clearly show Transaction ID &amp; {JAZZCASH_ACCOUNT.amountLabel}
              </div>
            </button>
          )}
        </div>
      )}

      {mode !== 'resubmit' && (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor={`${mode}-goal`}
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Primary Learning Goal
              </label>
              <select
                id={`${mode}-goal`}
                value={learningGoal}
                onChange={(e) => setLearningGoal(e.target.value as LearningGoal)}
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
              >
                {Object.entries(GOAL_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`${mode}-track`}
                className="block text-sm font-medium text-slate-800 mb-1.5"
              >
                Preferred Focus Area
              </label>
              <select
                id={`${mode}-track`}
                value={preferredTrack}
                onChange={(e) => setPreferredTrack(e.target.value as PreferredTrack)}
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
              >
                {Object.entries(TRACK_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor={`${mode}-hours`}
                className="text-sm font-medium text-slate-800"
              >
                Weekly Study Goal
              </label>
              <span className="font-mono text-sm font-semibold text-[#0fa085] tabular-nums">
                {weeklyHoursGoal} hrs / week
              </span>
            </div>
            <input
              id={`${mode}-hours`}
              type="range"
              min={1}
              max={40}
              step={1}
              value={weeklyHoursGoal}
              onChange={(e) => setWeeklyHoursGoal(Number(e.target.value))}
              className="w-full accent-[#14b89a] cursor-pointer"
            />
          </div>
        </>
      )}

      <div>
        <label
          htmlFor={`${mode}-motivation`}
          className="block text-sm font-medium text-slate-800 mb-1.5"
        >
          Short Note{' '}
          <span className="text-slate-400 font-normal">(optional)</span>
        </label>
        <textarea
          id={`${mode}-motivation`}
          rows={2}
          maxLength={350}
          value={motivation}
          onChange={(e) => setMotivation(e.target.value)}
          placeholder="Optional note for the admin (e.g. sender JazzCash account name)"
          className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors resize-none"
        />
      </div>

      {activeError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{activeError}</span>
        </div>
      )}

      {submitSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
          <span>{submitSuccess}</span>
        </div>
      )}

      <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <p className="text-xs text-slate-500 leading-relaxed max-w-sm flex items-start gap-1.5">
          {needsPaymentProof && (
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          )}
          <span>
            {mode === 'profile'
              ? 'Changes save directly to your student enrollment record.'
              : mode === 'resubmit'
              ? 'Your updated JazzCash screenshot will be sent to the admin for re-verification.'
              : isSignedIn
              ? 'Your form and screenshot go straight to the admin. Once approved, your portal unlocks.'
              : 'Clicking below signs you in with Google and submits your JazzCash screenshot for admin approval.'}
          </span>
        </p>

        <button
          type="submit"
          disabled={isSubmitting || processingImage}
          className="px-7 py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-teal-300 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] focus-visible:ring-offset-2"
        >
          {isSubmitting
            ? mode === 'profile'
              ? 'Saving...'
              : 'Submitting...'
            : mode === 'profile'
            ? 'Save Preferences'
            : mode === 'resubmit'
            ? 'Resubmit Payment Proof'
            : 'Submit Payment for Approval'}
        </button>
      </div>
    </form>
  );
}
