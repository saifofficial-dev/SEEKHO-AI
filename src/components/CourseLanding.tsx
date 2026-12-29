import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  Database,
  Layers,
  Lock,
  LogIn,
  Menu,
  Minus,
  Play,
  Plus,
  ShieldCheck,
  Star,
  Video,
  X,
} from 'lucide-react';
import {
  COURSE_COVER_IMAGE,
  COURSE_META,
  COURSE_MODULES,
  HERO_STUDENT_IMAGE,
  INSTRUCTOR_IMAGE,
  RAG_CARD_IMAGE,
} from '../data/courseData';
import type {
  EnrollmentFormInput,
  EnrollmentRecord,
} from '../types/course';
import { BrandLogo } from './BrandLogo';
import { EnrollmentForm } from './EnrollmentForm';
import { MediaImage } from './MediaImage';

interface CourseLandingProps {
  userDisplayName?: string | null;
  userEmail?: string | null;
  enrollment: EnrollmentRecord | null;
  isSignedIn: boolean;
  isAdmin?: boolean;
  adminNotice?: string | null;
  isSubmitting: boolean;
  enrollError: string | null;
  onEnrollSubmit: (
    input: EnrollmentFormInput,
    targetLessonId?: string
  ) => Promise<void>;
  onOpenDashboard: () => void;
  onOpenLessonInDashboard: (lessonId: string) => void;
  onOpenAdminPanel?: () => void;
  onSignInOnly: () => Promise<void>;
}

const HIGHLIGHTS = [
  {
    icon: Video,
    title: '12 HD Video Classes',
    desc: 'Structured step-by-step embedded YouTube lectures.',
    tint: 'bg-teal-50 text-[#0fa085]',
  },
  {
    icon: Clock,
    title: '1h 21m Total Runtime',
    desc: 'Focused, crisp lessons with zero filler time.',
    tint: 'bg-orange-50 text-[#f26430]',
  },
  {
    icon: ShieldCheck,
    title: 'Lifetime Access',
    desc: 'Watch anytime from your personal student dashboard.',
    tint: 'bg-sky-50 text-sky-600',
  },
  {
    icon: Award,
    title: 'Verified Certificate',
    desc: 'Printable completion certificate after Class 12.',
    tint: 'bg-amber-50 text-amber-600',
  },
];

const TOPICS = [
  {
    number: '01',
    title: 'What is AI & ML',
    description:
      'Understand how AI works and how Machine Learning algorithms learn patterns.',
    count: 'Classes 1 & 3',
    icon: Cpu,
    tint: 'bg-orange-50 text-[#f26430]',
  },
  {
    number: '02',
    title: 'LLMs Explained Easy',
    description:
      'See what Large Language Models are and how modern chat AI generates answers.',
    count: 'Class 2',
    icon: BookOpen,
    tint: 'bg-teal-50 text-[#0fa085]',
  },
  {
    number: '03',
    title: 'Prompt Writing',
    description:
      'Write clearer prompts that unlock accurate, structured AI responses every time.',
    count: 'Class 4',
    icon: Layers,
    tint: 'bg-sky-50 text-sky-600',
  },
  {
    number: '04',
    title: 'ChatGPT & Google Gemini',
    description:
      'Use the top AI assistants for writing, research, and everyday productivity.',
    count: 'Classes 5 & 6',
    icon: Database,
    tint: 'bg-amber-50 text-amber-600',
  },
  {
    number: '05',
    title: 'NotebookLM & Slides',
    description:
      'Study smarter from your own notes and build clean presentations with AI.',
    count: 'Classes 7 & 8',
    icon: ShieldCheck,
    tint: 'bg-emerald-50 text-emerald-600',
  },
  {
    number: '06',
    title: 'AI Video, Voice & Music',
    description:
      'Create AI videos, voiceovers, cartoon animations, and original songs easily.',
    count: 'Classes 9–12',
    icon: Bot,
    tint: 'bg-rose-50 text-rose-600',
  },
];

const FAQS = [
  {
    q: 'How do I buy and unlock the course?',
    a: `Click "Buy Course (${COURSE_META.priceLabel})" or any locked class card below. Send ${COURSE_META.priceLabel} via JazzCash to 03117999812 (Zahid Ahmed), enter your Transaction ID, upload the payment screenshot, and sign in with Google. Once our admin verifies your payment, your Student Portal unlocks automatically.`,
  },
  {
    q: 'Is there only one course on SEEKHO AI?',
    a: 'Yes. SEEKHO AI offers strictly one complete paid AI course containing all 12 sequential video lectures so students stay focused and finish everything in one place.',
  },
  {
    q: 'Are videos playable before admin approval?',
    a: 'No. All 12 classes stay locked until you submit your JazzCash payment screenshot and the admin approves your account. After approval, you get full access inside your Student Dashboard.',
  },
  {
    q: 'How is my learning progress tracked?',
    a: 'Once approved, your Student Dashboard tracks completed classes, checkpoint quiz scores, saved timestamped notes, a 7-day study activity chart, and a printable completion certificate.',
  },
  {
    q: 'What payment method is accepted?',
    a: 'We accept JazzCash only. Send PKR 2,500 to 03117999812 (Account Name: Zahid Ahmed), enter your Transaction ID, and upload the payment screenshot inside the enrollment form.',
  },
  {
    q: 'Do I get a certificate after finishing?',
    a: 'Yes. After marking all 12 classes complete, your Student Dashboard unlocks a personalized, printable Certificate of Completion.',
  },
];

const NAV_LINKS = [
  { id: 'home', label: 'Home' },
  { id: 'course', label: 'Course' },
  { id: 'syllabus', label: 'Syllabus' },
  { id: 'topics', label: 'Topics' },
  { id: 'faq', label: 'FAQ' },
];

export function CourseLanding({
  userDisplayName,
  userEmail,
  enrollment,
  isSignedIn,
  isAdmin = false,
  adminNotice,
  isSubmitting,
  enrollError,
  onEnrollSubmit,
  onOpenDashboard,
  onOpenLessonInDashboard,
  onOpenAdminPanel,
  onSignInOnly,
}: CourseLandingProps) {
  const [expandedModuleId, setExpandedModuleId] = useState<string>(
    COURSE_MODULES[0].id
  );
  const [openFaqIndex, setOpenFaqIndex] = useState<number>(0);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [pendingLessonId, setPendingLessonId] = useState<string | undefined>(
    undefined
  );

  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const openBuyForm = (lessonId?: string) => {
    setMobileMenuOpen(false);
    if (enrollment) {
      if (lessonId) {
        onOpenLessonInDashboard(lessonId);
      } else {
        onOpenDashboard();
      }
      return;
    }
    setPendingLessonId(lessonId);
    setShowEnrollModal(true);
  };

  const handleModalEnrollSubmit = async (input: EnrollmentFormInput) => {
    await onEnrollSubmit(input, pendingLessonId);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] text-slate-900">
      {/* Professional Sticky Navbar with Custom Brand Logo */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_1px_12px_rgba(15,23,42,0.05)]">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 h-[72px] flex items-center justify-between gap-8">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollTo('home');
            }}
            className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#14b89a] rounded-lg"
          >
            <BrandLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollTo(link.id)}
                className="relative py-1 hover:text-slate-950 transition-colors whitespace-nowrap shrink-0 cursor-pointer group"
              >
                <span>{link.label}</span>
                <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#f26430] scale-x-0 group-hover:scale-x-100 transition-transform origin-left rounded-full" />
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-[#dc5220] bg-[#fff1ea] hover:bg-orange-100 border border-orange-200/80 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Admin</span>
              </button>
            )}
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => void onSignInOnly()}
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#0fa085]" />
                <span>Login</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openBuyForm()}
              className="hidden sm:inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-[#14b89a] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <span>
                {!enrollment
                  ? 'Buy Course'
                  : enrollment.status === 'pending'
                  ? 'Pending Approval'
                  : enrollment.status === 'rejected'
                  ? 'Resubmit Payment'
                  : 'Open Dashboard'}
              </span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu Card */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-100 bg-white px-5 py-4 space-y-2 shadow-lg">
            {NAV_LINKS.map((link) => (
              <button
                key={link.id}
                type="button"
                onClick={() => scrollTo(link.id)}
                className="block w-full text-left px-3.5 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#fff1ea] hover:text-[#dc5220] rounded-xl transition-colors cursor-pointer"
              >
                {link.label}
              </button>
            ))}
            {isAdmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenAdminPanel();
                }}
                className="mt-1 w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-[#dc5220] bg-[#fff1ea] hover:bg-orange-100 border border-orange-200/80 rounded-full transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>Open Admin Panel</span>
              </button>
            )}
            {!isSignedIn && (
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  void onSignInOnly();
                }}
                className="mt-2 w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-200 rounded-full transition-colors cursor-pointer"
              >
                <LogIn className="w-4 h-4 text-[#0fa085]" />
                <span>Login</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => openBuyForm()}
              className="mt-2 w-full py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors cursor-pointer"
            >
              {!enrollment
                ? `Buy Course — ${COURSE_META.priceLabel}`
                : enrollment.status === 'pending'
                ? 'Verification Pending'
                : enrollment.status === 'rejected'
                ? 'Resubmit Payment Proof'
                : 'Open Student Dashboard'}
            </button>
          </div>
        )}
      </header>

      {adminNotice && (
        <div
          role="alert"
          className="max-w-7xl mx-auto px-5 sm:px-6 pt-4"
        >
          <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-2xl">
            <span>{adminNotice}</span>
          </div>
        </div>
      )}

      <main id="home">
        {/* HERO — Soft Peach Wash */}
        <section className="peach-hero-bg overflow-hidden">
          <div className="max-w-7xl mx-auto px-5 sm:px-6 pt-10 pb-14 lg:pt-14 lg:pb-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-8 items-center">
              <div className="lg:col-span-6 space-y-5">
                <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1">
                  One Complete Paid AI Course
                </p>

                <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-slate-900 leading-[1.08] [text-wrap:balance]">
                  Smart Learning
                  <br />
                  Deeper &amp; More
                  <br />
                  <span className="text-[#f26430]">-Amazing</span>
                </h1>

                <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                  {COURSE_META.summary}
                </p>

                <div className="pt-2 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => openBuyForm()}
                    className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-sm"
                  >
                    <span>
                      {!enrollment
                        ? `Buy Course — ${COURSE_META.priceLabel}`
                        : enrollment.status === 'pending'
                        ? 'Check Approval Status'
                        : enrollment.status === 'rejected'
                        ? 'Resubmit Payment'
                        : 'Open Course & Play'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollTo('syllabus')}
                    className="inline-flex items-center gap-2 px-5 py-3.5 text-sm font-semibold text-slate-900 bg-white border border-slate-200 hover:border-slate-300 hover:shadow-xs rounded-full transition-all whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>View 12 Classes</span>
                  </button>
                </div>

                {!isSignedIn && (
                  <p className="pt-1 text-xs text-slate-500">
                    Already bought this course?{' '}
                    <button
                      type="button"
                      onClick={onSignInOnly}
                      className="text-[#0fa085] font-semibold hover:underline cursor-pointer"
                    >
                      Sign in to unlock your dashboard
                    </button>
                  </p>
                )}
                {isSignedIn && !enrollment && (
                  <p className="pt-1 text-xs text-slate-500">
                    Signed in as {userEmail}. Complete the enrollment form to unlock &amp; play all 12 classes.
                  </p>
                )}
              </div>

              {/* Right Column — Portrait Framed by Teal & Coral Shapes */}
              <div className="lg:col-span-6 relative flex justify-center lg:justify-end">
                <div className="relative w-full max-w-[440px] pt-4 pb-2">
                  <div
                    className="hidden sm:block absolute -right-2 top-16 w-48 h-60 rounded-3xl bg-[#14b89a] rotate-[14deg] opacity-95"
                    aria-hidden="true"
                  />
                  <div
                    className="hidden sm:block absolute right-14 top-28 w-44 h-52 rounded-3xl bg-[#f26430] -rotate-[18deg] opacity-90"
                    aria-hidden="true"
                  />

                  <div className="relative z-10 aspect-[4/5] w-full rounded-[2rem] overflow-hidden border-4 border-white shadow-xl bg-[#fff1ea]">
                    <MediaImage
                      src={HERO_STUDENT_IMAGE}
                      alt="Smiling AI student holding laptop and notebook"
                      className="w-full h-full object-cover object-top"
                      fallbackLabel="SEEKHO AI Student"
                    />
                  </div>

                  {/* Floating Price / Unlock Card */}
                  <button
                    type="button"
                    onClick={() => openBuyForm()}
                    className="relative sm:absolute sm:-left-8 sm:bottom-8 z-20 mt-4 sm:mt-0 w-full sm:w-auto text-left bg-white border border-slate-100 rounded-2xl px-4 py-3.5 shadow-lg flex items-center gap-3 hover:shadow-xl hover:-translate-y-0.5 transition-all cursor-pointer"
                  >
                    <span className="w-10 h-10 rounded-xl bg-orange-50 text-[#f26430] flex items-center justify-center shrink-0">
                      {enrollment ? (
                        <Play className="w-5 h-5 fill-[#f26430]" />
                      ) : (
                        <Lock className="w-5 h-5" />
                      )}
                    </span>
                    <div>
                      <div className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                        {enrollment ? 'Unlocked' : COURSE_META.priceLabel}
                      </div>
                      <div className="text-xs text-slate-500">
                        {enrollment
                          ? 'Click to play classes'
                          : 'Enroll to unlock 12 classes'}
                      </div>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* 4 Individual Feature Highlight Cards */}
            <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-start gap-4"
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${item.tint}`}
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.8} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900">
                        {item.title}
                      </div>
                      <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* MISSION + 3 INDIVIDUAL STAT CARDS */}
        <section className="max-w-6xl mx-auto px-5 sm:px-6 py-16 text-center">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-12 shadow-xs">
            <p className="inline-block text-xs font-semibold text-[#0fa085] tracking-wide mb-3">
              About SEEKHO AI
            </p>
            <h2 className="text-xl sm:text-2xl lg:text-[1.75rem] font-semibold text-slate-900 leading-snug max-w-3xl mx-auto [text-wrap:balance]">
              One focused paid AI course. No confusing catalog or extra upsells — enroll once and unlock all 12 video classes with full progress tracking.
            </h2>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="bg-[#fafafa] border border-slate-200/80 rounded-2xl p-6 text-center">
                <div className="text-3xl sm:text-4xl font-bold text-slate-900 font-[var(--font-display)] tabular-nums">
                  1
                </div>
                <div className="mt-1 text-sm font-medium text-slate-600">
                  Complete Paid AI Course
                </div>
              </div>
              <div className="bg-[#fafafa] border border-slate-200/80 rounded-2xl p-6 text-center">
                <div className="text-3xl sm:text-4xl font-bold text-[#f26430] font-[var(--font-display)] tabular-nums">
                  12
                </div>
                <div className="mt-1 text-sm font-medium text-slate-600">
                  Embedded Video Classes
                </div>
              </div>
              <div className="bg-[#fafafa] border border-slate-200/80 rounded-2xl p-6 text-center">
                <div className="text-3xl sm:text-4xl font-bold text-[#0fa085] font-[var(--font-display)] tabular-nums">
                  1h 21m
                </div>
                <div className="mt-1 text-sm font-medium text-slate-600">
                  Total Guided Runtime
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ONE SINGLE PAID COURSE CARD */}
        <section id="course" className="max-w-6xl mx-auto px-5 sm:px-6 py-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1 mb-2">
              Only One Course
            </p>
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
              Our Flagship AI Course
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Click the course card below to open the enrollment form. Once enrolled, all 12 classes unlock and start playing immediately.
            </p>
          </div>

          <div
            onClick={() => openBuyForm()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                openBuyForm();
              }
            }}
            className="group grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
          >
            <div className="lg:col-span-5 relative min-h-[270px] bg-slate-900 overflow-hidden">
              <MediaImage
                src={COURSE_COVER_IMAGE}
                alt={COURSE_META.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                fallbackLabel={COURSE_META.title}
              />
              <div className="absolute inset-0 bg-slate-950/35 flex items-center justify-center">
                <span className="w-16 h-16 rounded-full bg-white/95 text-[#f26430] flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                  {enrollment ? (
                    <Play className="w-7 h-7 ml-1 fill-[#f26430]" />
                  ) : (
                    <Lock className="w-6 h-6" />
                  )}
                </span>
              </div>
            </div>

            <div className="lg:col-span-7 p-6 sm:p-9 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
                  <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                  <span>{COURSE_META.levelLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>12 Video Classes</span>
                  <span aria-hidden="true">·</span>
                  <span>{COURSE_META.totalDurationLabel}</span>
                </div>

                <h3 className="mt-2.5 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight group-hover:text-[#0fa085] transition-colors">
                  {COURSE_META.title}
                </h3>
                <p className="mt-1.5 text-sm font-medium text-[#f26430]">
                  {COURSE_META.subtitle}
                </p>

                <ul className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
                  {[
                    'All 12 classes unlocked after enrollment',
                    'AI, LLMs, ML & Prompt Writing basics',
                    'ChatGPT, Google Gemini & NotebookLM',
                    'AI Video, Voice, Animations & Music',
                  ].map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-[#0fa085] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-8 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full overflow-hidden border border-slate-200 shrink-0">
                    <MediaImage
                      src={INSTRUCTOR_IMAGE}
                      alt={COURSE_META.instructor.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {COURSE_META.instructor.name}
                    </div>
                    <div className="text-xs text-slate-500">
                      Course Instructor
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono text-2xl font-bold text-[#f26430] tabular-nums">
                      {enrollment ? 'Enrolled' : COURSE_META.priceLabel}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {enrollment ? 'Full access active' : 'One-time payment'}
                    </div>
                  </div>

                  <span className="px-6 py-3 text-sm font-semibold text-white bg-[#14b89a] group-hover:bg-[#0fa085] rounded-full transition-colors whitespace-nowrap">
                    {enrollment ? 'Play Now' : 'Buy Now'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* CARD-BASED 12-CLASS SYLLABUS */}
        <section id="syllabus" className="max-w-6xl mx-auto px-5 sm:px-6 py-16">
          <div className="text-center mb-10">
            <p className="inline-block text-xs font-semibold text-[#0fa085] tracking-wide mb-2">
              Inside This Course
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Complete 12-Class Syllabus
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              {enrollment
                ? 'Your enrollment is active. Click any class card to watch it inside your dashboard.'
                : `All classes stay locked until enrollment. Click any class card to open the ${COURSE_META.priceLabel} enrollment form.`}
            </p>
          </div>

          <div className="space-y-5">
            {COURSE_MODULES.map((mod) => {
              const isOpen = expandedModuleId === mod.id;
              return (
                <div key={mod.id} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setExpandedModuleId(isOpen ? '' : mod.id)}
                    className="w-full bg-white border border-slate-200/90 rounded-2xl px-6 py-5 flex items-center justify-between gap-4 text-left shadow-xs hover:shadow-md transition-all cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#f26430] tabular-nums">
                        Module {mod.number} · {mod.lessons.length} classes ·{' '}
                        {mod.totalDurationLabel}
                      </div>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">
                        {mod.title}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 max-w-2xl">
                        {mod.description}
                      </p>
                    </div>
                    <span className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                      <ChevronDown
                        className={`w-5 h-5 text-slate-600 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </span>
                  </button>

                  {isOpen && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {mod.lessons.map((lesson) => (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => openBuyForm(lesson.id)}
                          className="group bg-white border border-slate-200/80 rounded-2xl p-4 flex items-center gap-4 text-left shadow-xs hover:shadow-md hover:border-orange-200 hover:-translate-y-0.5 transition-all cursor-pointer"
                        >
                          <div className="relative w-24 h-16 rounded-xl overflow-hidden bg-slate-200 shrink-0">
                            <MediaImage
                              src={lesson.imageUrl}
                              fallbackSrc={lesson.fallbackImageUrl}
                              alt={lesson.title}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-slate-950/45 flex items-center justify-center">
                              {enrollment ? (
                                <Play className="w-5 h-5 text-white fill-white" />
                              ) : (
                                <Lock className="w-4 h-4 text-white" />
                              )}
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-xs text-slate-500 tabular-nums">
                              Lesson {lesson.number} · {lesson.durationLabel}
                            </div>
                            <div className="mt-0.5 text-sm font-semibold text-slate-900 group-hover:text-[#0fa085] transition-colors line-clamp-1">
                              {lesson.title}
                            </div>
                            <div className="mt-1 text-xs font-semibold text-[#f26430]">
                              {enrollment ? 'Play class' : 'Buy course to unlock'}
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 3x2 TOPIC CARDS BAND */}
        <section id="topics" className="peach-band-bg py-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-6">
            <div className="text-center max-w-2xl mx-auto mb-12">
              <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1 mb-2">
                Core Topics
              </p>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
                What You Will Learn Inside This Course
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {TOPICS.map((topic) => {
                const Icon = topic.icon;
                return (
                  <div
                    key={topic.number}
                    className="bg-white border border-slate-200/70 rounded-2xl p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all flex items-start gap-4"
                  >
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${topic.tint}`}
                    >
                      <Icon className="w-6 h-6" strokeWidth={1.75} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {topic.title}
                        </h3>
                        <span className="font-mono text-xs text-slate-400 tabular-nums shrink-0">
                          {topic.number}
                        </span>
                      </div>
                      <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">
                        {topic.description}
                      </p>
                      <div className="mt-3 text-xs font-semibold text-[#f26430]">
                        {topic.count}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-10 text-center">
              <button
                type="button"
                onClick={() => openBuyForm()}
                className="px-7 py-3 text-sm font-semibold text-white bg-slate-950 hover:bg-[#14b89a] rounded-full transition-colors cursor-pointer shadow-xs"
              >
                {enrollment
                  ? 'Go to Student Dashboard'
                  : `Buy Complete Course (${COURSE_META.priceLabel})`}
              </button>
            </div>
          </div>
        </section>

        {/* INSTRUCTOR CARD */}
        <section className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
          <div className="bg-white border border-slate-200/80 rounded-3xl p-8 sm:p-12 shadow-xs">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-5 relative flex justify-center">
                <div className="relative w-full max-w-[320px]">
                  <div className="aspect-[4/5] rounded-t-full rounded-b-3xl overflow-hidden bg-[#f7ede6] border-4 border-white shadow-lg">
                    <MediaImage
                      src={INSTRUCTOR_IMAGE}
                      alt={COURSE_META.instructor.name}
                      className="w-full h-full object-cover object-top"
                      fallbackLabel={COURSE_META.instructor.name}
                    />
                  </div>

                  <div className="mt-4 sm:mt-0 sm:absolute sm:-left-6 sm:bottom-6 bg-white border border-slate-100 rounded-2xl px-4 py-3 shadow-lg">
                    <div className="text-xs text-slate-500">Total Runtime</div>
                    <div className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      1h 21m
                    </div>
                  </div>

                  <div className="hidden sm:block absolute -right-5 top-12 w-24 h-16 rounded-xl overflow-hidden border-4 border-white shadow-md">
                    <MediaImage
                      src={RAG_CARD_IMAGE}
                      alt="AI workflow visual"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1">
                  Why Us
                </p>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-tight [text-wrap:balance]">
                  Grow Real Skills With{' '}
                  <span className="text-[#f26430]">SEEKHO AI</span> &amp; Build
                  Your Future
                </h2>
                <p className="text-base text-slate-600 leading-relaxed">
                  Taught by {COURSE_META.instructor.name} ({COURSE_META.instructor.credentials}), this single complete course takes beginners step by step through practical AI tools and creative workflows.
                </p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {COURSE_META.instructor.bio}
                </p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => openBuyForm()}
                    className="px-6 py-3 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors cursor-pointer"
                  >
                    {enrollment
                      ? 'Resume Learning'
                      : `Enroll Now — ${COURSE_META.priceLabel}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STUDENT TESTIMONIAL CARD */}
        <section className="max-w-5xl mx-auto px-5 sm:px-6 py-8 text-center">
          <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1 mb-2">
            Student Feedback
          </p>
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 [text-wrap:balance]">
            Why Students Love Learning on{' '}
            <span className="text-[#f26430]">SEEKHO AI</span>
          </h2>

          <div className="mt-10 relative bg-white border border-slate-200/80 rounded-3xl px-8 py-12 sm:px-14 shadow-xs">
            <span
              className="hidden sm:block absolute -right-3 -top-3 w-8 h-8 rounded-full bg-[#14b89a]"
              aria-hidden="true"
            />
            <p className="text-lg sm:text-xl font-medium text-slate-800 leading-relaxed max-w-2xl mx-auto">
              “Having one complete AI course with a clean progress dashboard, timestamped notes, and short quizzes helped me finish every lesson instead of jumping between random tutorials.”
            </p>
            <div className="mt-8 flex flex-col items-center">
              <div className="w-12 h-12 rounded-full bg-[#f26430]/10 text-[#f26430] font-bold text-sm flex items-center justify-center">
                HR
              </div>
              <div className="mt-3 text-sm font-semibold text-slate-900">
                Hamza Raza
              </div>
              <div className="text-xs text-slate-500">
                Software Engineering Student · Cohort Learner
              </div>
            </div>
          </div>
        </section>

        {/* CARD-BASED FAQ SECTION */}
        <section id="faq" className="max-w-6xl mx-auto px-5 sm:px-6 py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-4 bg-white border border-slate-200/80 rounded-3xl p-7 shadow-xs space-y-3">
              <p className="inline-block text-xs font-semibold text-[#f26430] tracking-wide -rotate-1">
                Common Questions
              </p>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Frequently Asked Questions
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Everything you need to know about buying, unlocking, and tracking your progress through all 12 video classes.
              </p>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div
                    key={idx}
                    className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden transition-shadow hover:shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIndex(isOpen ? -1 : idx)}
                      className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left cursor-pointer group"
                    >
                      <span className="text-sm sm:text-base font-semibold text-slate-900 group-hover:text-[#0fa085] transition-colors">
                        {item.q}
                      </span>
                      <span className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center shrink-0">
                        {isOpen ? (
                          <Minus className="w-4 h-4 text-[#f26430]" />
                        ) : (
                          <Plus className="w-4 h-4 text-slate-500" />
                        )}
                      </span>
                    </button>
                    {isOpen && (
                      <p className="px-6 pb-5 text-sm text-slate-600 leading-relaxed max-w-2xl">
                        {item.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* DUAL BOTTOM CTA CARDS */}
        <section className="max-w-5xl mx-auto px-5 sm:px-6 pb-20">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Ready to Start Learning?
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Sign in to resume your classes or buy the course to unlock all 12 videos now.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200/90 rounded-3xl p-8 flex flex-col justify-between shadow-sm">
              <div>
                <h3 className="text-xl font-bold text-slate-900">
                  Already Enrolled?
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Open your student dashboard to continue watching, review saved notes, and check your completion certificate.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={enrollment ? onOpenDashboard : onSignInOnly}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-slate-800 rounded-full transition-colors cursor-pointer"
                >
                  {enrollment ? 'Open Dashboard' : 'Student Sign In'}
                </button>
              </div>
            </div>

            <div className="bg-[#14b89a] text-white rounded-3xl p-8 flex flex-col justify-between shadow-sm">
              <div>
                <h3 className="text-xl font-bold text-white">
                  Unlock All 12 Video Classes
                </h3>
                <p className="mt-2 text-sm text-teal-50 leading-relaxed">
                  Complete the {COURSE_META.priceLabel} enrollment form and watch Class 1 start playing immediately in your dashboard.
                </p>
              </div>
              <div className="mt-6">
                <button
                  type="button"
                  onClick={() => openBuyForm()}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-[#f26430] hover:bg-[#dc5220] rounded-full transition-colors cursor-pointer"
                >
                  {enrollment
                    ? 'Watch Classes Now'
                    : `Buy Course — ${COURSE_META.priceLabel}`}
                </button>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* SOFT PEACH FOOTER WITH LOGO */}
      <footer className="peach-footer-bg border-t border-orange-100">
        <div className="max-w-7xl mx-auto px-5 sm:px-6 py-14 grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 bg-white/80 border border-orange-100 rounded-2xl p-6 space-y-3">
            <BrandLogo size="md" />
            <p className="text-sm text-slate-600 leading-relaxed max-w-sm">
              One complete paid AI course with 12 embedded video classes, saved notes, and real progress tracking built strictly for students.
            </p>
          </div>

          <div className="md:col-span-3 bg-white/80 border border-orange-100 rounded-2xl p-6 space-y-3 text-sm">
            <div className="font-bold text-slate-900">Navigation</div>
            <ul className="space-y-2 text-slate-600">
              {NAV_LINKS.map((link) => (
                <li key={link.id}>
                  <button
                    type="button"
                    onClick={() => scrollTo(link.id)}
                    className="hover:text-[#f26430] cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="md:col-span-4 bg-white/80 border border-orange-100 rounded-2xl p-6 space-y-3 text-sm">
            <div className="font-bold text-slate-900">Course Modules</div>
            <ul className="space-y-2 text-slate-600">
              {COURSE_MODULES.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setExpandedModuleId(m.id);
                      scrollTo('syllabus');
                    }}
                    className="hover:text-[#f26430] text-left cursor-pointer"
                  >
                    Module {m.number}: {m.title}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="border-t border-orange-200/60">
          <div
            className={`max-w-7xl mx-auto px-6 py-5 text-xs text-slate-500 ${
              isAdmin && onOpenAdminPanel
                ? 'flex flex-col sm:flex-row items-center justify-between gap-3'
                : 'text-center'
            }`}
          >
            <span>© {new Date().getFullYear()} SEEKHO AI. All rights reserved.</span>
            {isAdmin && onOpenAdminPanel && (
              <button
                type="button"
                onClick={onOpenAdminPanel}
                className="inline-flex items-center gap-1.5 text-slate-500 hover:text-[#dc5220] font-medium transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Panel</span>
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* BUY / ENROLLMENT FORM MODAL */}
      {showEnrollModal && !enrollment && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Course Enrollment Form"
        >
          <div className="bg-white border border-slate-200 rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto p-6 sm:p-8 relative shadow-2xl">
            <div className="flex items-start justify-between gap-4 mb-6">
              <div>
                <BrandLogo size="sm" className="mb-2" />
                <h2 className="text-2xl font-bold text-slate-900">
                  Buy &amp; Enroll in {COURSE_META.title}
                </h2>
                <p className="mt-1 text-xs font-medium text-[#f26430]">
                  Pay via JazzCash, upload screenshot, and get approved for portal access.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowEnrollModal(false)}
                aria-label="Close enrollment form"
                className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-full transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <EnrollmentForm
              initialName={userDisplayName || ''}
              initialEmail={userEmail || ''}
              existingEnrollment={enrollment}
              isSignedIn={isSignedIn}
              isSubmitting={isSubmitting}
              submitError={enrollError}
              mode="enroll"
              onSubmit={handleModalEnrollSubmit}
            />
          </div>
        </div>
      )}
    </div>
  );
}
