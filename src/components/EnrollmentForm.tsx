import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import {
  COURSE_META,
  GOAL_LABELS,
  TRACK_LABELS,
} from '../data/courseData';
import type {
  EnrollmentFormInput,
  EnrollmentRecord,
  ExperienceLevel,
  LearningGoal,
  PreferredTrack,
} from '../types/course';
import { validateEnrollmentInput } from '../lib/firestoreService';

interface EnrollmentFormProps {
  initialEmail?: string;
  initialName?: string;
  existingEnrollment?: EnrollmentRecord | null;
  isSignedIn: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  submitSuccess?: string | null;
  mode?: 'enroll' | 'profile';
  onSubmit: (input: EnrollmentFormInput) => Promise<void>;
}

const PAYMENT_METHODS = [
  'Easypaisa',
  'JazzCash',
  'Bank Transfer',
  'Debit / Credit Card',
] as const;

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
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [transactionRef, setTransactionRef] = useState('');
  const [motivation, setMotivation] = useState(
    existingEnrollment?.motivation || ''
  );
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (existingEnrollment) {
      setFullName(existingEnrollment.fullName);
      setEmail(existingEnrollment.email);
      setPhone(existingEnrollment.phone);
      setExperienceLevel(existingEnrollment.experienceLevel);
      setLearningGoal(existingEnrollment.learningGoal);
      setPreferredTrack(existingEnrollment.preferredTrack);
      setWeeklyHoursGoal(existingEnrollment.weeklyHoursGoal);
      setMotivation(existingEnrollment.motivation);
    } else {
      if (initialName && !fullName) setFullName(initialName);
      if (initialEmail && !email) setEmail(initialEmail);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingEnrollment, initialEmail, initialName]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);

    if (mode === 'enroll' && !existingEnrollment) {
      if (phone.trim().length < 7) {
        setLocalError('Please enter your phone number for payment confirmation.');
        return;
      }
      if (transactionRef.trim().length < 4) {
        setLocalError('Please enter your payment transaction / reference ID.');
        return;
      }
    }

    const formattedMotivation =
      mode === 'enroll' && !existingEnrollment
        ? `[Paid ${COURSE_META.priceLabel} · ${paymentMethod} · Ref: ${transactionRef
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
      {mode === 'enroll' && !existingEnrollment && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-[#fff1ea] border border-orange-200/70 rounded-2xl">
          <div>
            <div className="text-xs font-semibold text-[#f26430]">
              Paid Course Enrollment
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">
              {COURSE_META.title} (12 Video Classes)
            </div>
          </div>
          <div className="text-right">
            <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              {COURSE_META.priceLabel}
            </div>
            <div className="text-xs text-slate-600">One-time access</div>
          </div>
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
            required={mode === 'enroll' && !existingEnrollment}
            maxLength={30}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+92 300 0000000"
            className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
          />
        </div>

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
      </div>

      {mode === 'enroll' && !existingEnrollment && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
          <div>
            <label
              htmlFor={`${mode}-paymentMethod`}
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Payment Method
            </label>
            <select
              id={`${mode}-paymentMethod`}
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
            >
              {PAYMENT_METHODS.map((method) => (
                <option key={method} value={method}>
                  {method}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor={`${mode}-txn`}
              className="block text-sm font-medium text-slate-800 mb-1.5"
            >
              Transaction / Reference ID
            </label>
            <input
              id={`${mode}-txn`}
              type="text"
              required
              maxLength={40}
              value={transactionRef}
              onChange={(e) => setTransactionRef(e.target.value)}
              placeholder="e.g. TXN-849201"
              className="w-full px-3.5 py-2.5 text-sm font-mono text-slate-900 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] transition-colors"
            />
          </div>
        </div>
      )}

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
        <div className="flex justify-between text-xs text-slate-500 mt-1 tabular-nums">
          <span>1 hr (Light pace)</span>
          <span>
            Estimated completion in ~{Math.max(1, Math.ceil(2 / weeklyHoursGoal))} wk
            {Math.max(1, Math.ceil(2 / weeklyHoursGoal)) > 1 ? 's' : ''}
          </span>
          <span>40 hrs (Full-time)</span>
        </div>
      </div>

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
          placeholder="What do you want to achieve with this course?"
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
          {mode === 'enroll' && !existingEnrollment && (
            <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
          )}
          <span>
            {mode === 'profile'
              ? 'Changes save directly to your private student enrollment record.'
              : isSignedIn
              ? 'Submitting immediately unlocks all 12 video classes and starts playback.'
              : 'Clicking below signs you in with Google, saves your enrollment, and unlocks the course immediately.'}
          </span>
        </p>

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-7 py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-teal-300 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] focus-visible:ring-offset-2"
        >
          {isSubmitting
            ? mode === 'profile'
              ? 'Saving...'
              : 'Unlocking Course...'
            : mode === 'profile'
            ? 'Save Preferences'
            : existingEnrollment
            ? 'Update Enrollment'
            : isSignedIn
            ? `Complete Enrollment & Play`
            : `Buy & Enroll (${COURSE_META.priceLabel})`}
        </button>
      </div>
    </form>
  );
}
