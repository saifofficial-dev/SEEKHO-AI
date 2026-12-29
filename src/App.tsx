import { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { AdminPanel } from './components/AdminPanel';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { CourseLanding } from './components/CourseLanding';
import { PendingApprovalScreen } from './components/PendingApprovalScreen';
import { StudentDashboard } from './components/StudentDashboard';
import { ALL_LESSONS, getLessonById } from './data/courseData';
import { auth, googleProvider, isAdminUser } from './lib/firebase';
import {
  createLessonNote,
  createOrUpdateEnrollment,
  deleteLessonNote,
  fetchAllLessonProgress,
  fetchAllNotes,
  fetchEnrollment,
  fetchStudyLogs,
  getTodayDateKey,
  recordStudyActivity,
  saveLessonProgress,
} from './lib/firestoreService';
import type {
  DashboardSection,
  EnrollmentFormInput,
  EnrollmentRecord,
  LessonNoteRecord,
  LessonProgressRecord,
  StudyLogRecord,
} from './types/course';

type AppView = 'landing' | 'dashboard' | 'pending' | 'admin';

function isApprovedEnrollment(record: EnrollmentRecord | null): boolean {
  return Boolean(
    record && (record.status === 'active' || record.status === 'completed')
  );
}

function SeekhoApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [view, setView] = useState<AppView>('landing');
  const [activeSection, setActiveSection] = useState<DashboardSection>('overview');
  const [activeLessonId, setActiveLessonId] = useState<string>(ALL_LESSONS[0].id);
  const [autoPlayLesson, setAutoPlayLesson] = useState(false);

  const [enrollment, setEnrollment] = useState<EnrollmentRecord | null>(null);
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgressRecord>>({});
  const [notes, setNotes] = useState<LessonNoteRecord[]>([]);
  const [studyLogs, setStudyLogs] = useState<Record<string, StudyLogRecord>>({});

  const [loadingStudentData, setLoadingStudentData] = useState(false);
  const [isSubmittingEnroll, setIsSubmittingEnroll] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  const userIsAdmin = isAdminUser(user);

  const loadStudentWorkspace = useCallback(async (uid: string) => {
    setLoadingStudentData(true);
    try {
      const existingEnrollment = await fetchEnrollment(uid);
      setEnrollment(existingEnrollment);
      if (isApprovedEnrollment(existingEnrollment)) {
        const [prog, studentNotes, logs] = await Promise.all([
          fetchAllLessonProgress(uid),
          fetchAllNotes(uid),
          fetchStudyLogs(uid),
        ]);
        setProgressMap(prog);
        setNotes(studentNotes);
        setStudyLogs(logs);
      } else {
        setProgressMap({});
        setNotes([]);
        setStudyLogs({});
      }
      return existingEnrollment;
    } finally {
      setLoadingStudentData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        void loadStudentWorkspace(nextUser.uid);
        if (window.location.hash === '#admin' && isAdminUser(nextUser)) {
          setView('admin');
        }
      } else {
        setEnrollment(null);
        setProgressMap({});
        setNotes([]);
        setStudyLogs({});
        setView('landing');
      }
    });
    return unsubscribe;
  }, [loadStudentWorkspace]);

  useEffect(() => {
    const handleHashChange = () => {
      if (window.location.hash === '#admin' && isAdminUser(auth.currentUser)) {
        setView('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleSignInOnly = async () => {
    setEnrollError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      const existing = await fetchEnrollment(cred.user.uid);
      setEnrollment(existing);
      if (existing && isApprovedEnrollment(existing)) {
        await loadStudentWorkspace(cred.user.uid);
        setView('dashboard');
      } else if (existing) {
        setView('pending');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (isAdminUser(cred.user)) {
        setView('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        const enrollEl = document.getElementById('enroll');
        if (enrollEl) enrollEl.scrollIntoView({ behavior: 'smooth' });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setEnrollError(msg);
      }
    }
  };

  const handleOpenAdminPanel = async () => {
    setAdminNotice(null);
    if (isAdminUser(auth.currentUser)) {
      setView('admin');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      setUser(cred.user);
      if (isAdminUser(cred.user)) {
        setView('admin');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setView('landing');
        setAdminNotice(
          'Access denied: Admin Panel is restricted to the authorized SEEKHO AI admin account.'
        );
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Sign-in cancelled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAdminNotice(msg);
      }
    }
  };

  const handleEnrollSubmit = async (
    input: EnrollmentFormInput,
    targetLessonId?: string
  ) => {
    setEnrollError(null);
    setIsSubmittingEnroll(true);
    try {
      let currentUser = auth.currentUser;
      if (!currentUser) {
        const cred = await signInWithPopup(auth, googleProvider);
        currentUser = cred.user;
        setUser(currentUser);
      }
      const existing = await fetchEnrollment(currentUser.uid);
      const saved = await createOrUpdateEnrollment(
        currentUser.uid,
        input,
        existing
      );
      setEnrollment(saved);
      if (targetLessonId) setActiveLessonId(targetLessonId);
      if (isApprovedEnrollment(saved)) {
        await loadStudentWorkspace(currentUser.uid);
        setActiveLessonId(targetLessonId || ALL_LESSONS[0].id);
        setAutoPlayLesson(true);
        setActiveSection('lessons');
        setView('dashboard');
      } else {
        setView('pending');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Enrollment failed.';
      if (!msg.includes('popup-closed-by-user')) {
        setEnrollError(msg);
      }
    } finally {
      setIsSubmittingEnroll(false);
    }
  };

  const handleRefreshApprovalStatus = async () => {
    if (!user) return;
    const updated = await loadStudentWorkspace(user.uid);
    if (isApprovedEnrollment(updated)) {
      setActiveSection('overview');
      setView('dashboard');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleResubmitPayment = async (input: EnrollmentFormInput) => {
    if (!user || !enrollment) return;
    setEnrollError(null);
    setIsSubmittingEnroll(true);
    try {
      const saved = await createOrUpdateEnrollment(user.uid, input, enrollment);
      setEnrollment(saved);
      setView('pending');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Could not resubmit payment.';
      setEnrollError(msg);
    } finally {
      setIsSubmittingEnroll(false);
    }
  };

  const handleUpdateProfile = async (input: EnrollmentFormInput) => {
    if (!user || !enrollment) return;
    setProfileError(null);
    setProfileSuccess(null);
    setIsSubmittingEnroll(true);
    try {
      const updated = await createOrUpdateEnrollment(user.uid, input, enrollment);
      setEnrollment(updated);
      setProfileSuccess('Enrollment preferences saved.');
    } catch (error) {
      setProfileError(
        error instanceof Error ? error.message : 'Could not update profile.'
      );
    } finally {
      setIsSubmittingEnroll(false);
    }
  };

  const handleSaveWatchTime = useCallback(
    async (lessonId: string, seconds: number) => {
      if (!user || !enrollment) return;
      const lesson = getLessonById(lessonId);
      if (!lesson) return;
      const existing = progressMap[lessonId];
      const deltaMinutes = Math.max(
        0,
        Math.round((seconds - (existing?.watchSeconds ?? 0)) / 60)
      );

      const { progress } = await saveLessonProgress({
        userId: user.uid,
        lessonId: lesson.id,
        moduleId: lesson.moduleId,
        durationSeconds: lesson.durationSeconds,
        watchSeconds: Math.max(seconds, existing?.watchSeconds ?? 0),
        existing,
        currentCompletedCount: enrollment.completedCount,
      });

      setProgressMap((prev) => ({ ...prev, [lesson.id]: progress }));

      if (deltaMinutes >= 1) {
        const todayKey = getTodayDateKey();
        const log = await recordStudyActivity({
          userId: user.uid,
          addMinutes: deltaMinutes,
          addCompletedLesson: false,
          existingToday: studyLogs[todayKey],
        });
        setStudyLogs((prev) => ({ ...prev, [todayKey]: log }));
      }
    },
    [user, enrollment, progressMap, studyLogs]
  );

  const handleToggleComplete = useCallback(
    async (lessonId: string, completed: boolean, watchSeconds: number) => {
      if (!user || !enrollment) return;
      const lesson = getLessonById(lessonId);
      if (!lesson) return;
      const existing = progressMap[lessonId];
      const wasCompleted = existing?.completed ?? false;

      const { progress, newCompletedCount } = await saveLessonProgress({
        userId: user.uid,
        lessonId: lesson.id,
        moduleId: lesson.moduleId,
        durationSeconds: lesson.durationSeconds,
        watchSeconds,
        completed,
        existing,
        currentCompletedCount: enrollment.completedCount,
      });

      setProgressMap((prev) => ({ ...prev, [lesson.id]: progress }));
      setEnrollment((prev) =>
        prev
          ? {
              ...prev,
              completedCount: newCompletedCount,
              status:
                newCompletedCount === ALL_LESSONS.length ? 'completed' : 'active',
            }
          : prev
      );

      if (!wasCompleted && completed) {
        const todayKey = getTodayDateKey();
        const log = await recordStudyActivity({
          userId: user.uid,
          addMinutes: Math.max(1, Math.round(lesson.durationSeconds / 60)),
          addCompletedLesson: true,
          existingToday: studyLogs[todayKey],
        });
        setStudyLogs((prev) => ({ ...prev, [todayKey]: log }));
      }
    },
    [user, enrollment, progressMap, studyLogs]
  );

  const handleSaveQuizResult = useCallback(
    async (
      lessonId: string,
      passed: boolean,
      score: number,
      watchSeconds: number
    ) => {
      if (!user || !enrollment) return;
      const lesson = getLessonById(lessonId);
      if (!lesson) return;
      const existing = progressMap[lessonId];
      const markDone = passed ? true : existing?.completed ?? false;

      const { progress, newCompletedCount } = await saveLessonProgress({
        userId: user.uid,
        lessonId: lesson.id,
        moduleId: lesson.moduleId,
        durationSeconds: lesson.durationSeconds,
        watchSeconds,
        completed: markDone,
        quizPassed: passed || (existing?.quizPassed ?? false),
        quizScore: Math.max(score, existing?.quizScore ?? 0),
        existing,
        currentCompletedCount: enrollment.completedCount,
      });

      setProgressMap((prev) => ({ ...prev, [lesson.id]: progress }));
      setEnrollment((prev) =>
        prev
          ? {
              ...prev,
              completedCount: newCompletedCount,
              status:
                newCompletedCount === ALL_LESSONS.length ? 'completed' : 'active',
            }
          : prev
      );
    },
    [user, enrollment, progressMap]
  );

  const handleAddNote = useCallback(
    async (
      lessonId: string,
      lessonTitle: string,
      content: string,
      timestampSeconds: number
    ) => {
      if (!user) return;
      const created = await createLessonNote({
        userId: user.uid,
        lessonId,
        lessonTitle,
        content,
        timestampSeconds,
      });
      setNotes((prev) => [created, ...prev]);
    },
    [user]
  );

  const handleDeleteNote = useCallback(
    async (noteId: string) => {
      if (!user) return;
      await deleteLessonNote(user.uid, noteId);
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
    },
    [user]
  );

  const handleSignOut = async () => {
    await signOut(auth);
    setView('landing');
  };

  if (!authReady || (user && loadingStudentData && !enrollment && view === 'dashboard')) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-6">
        <div className="text-center space-y-3 bg-white border border-slate-200/80 rounded-2xl px-8 py-6 shadow-xs">
          <div className="flex justify-center">
            <BrandLogo size="md" />
          </div>
          <p className="text-sm text-slate-500">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  if (view === 'admin' && user && userIsAdmin) {
    return (
      <AdminPanel
        adminEmail={user.email || ''}
        hasStudentEnrollment={isApprovedEnrollment(enrollment)}
        onBackToCourse={() => setView('landing')}
        onOpenStudentDashboard={() => {
          setActiveSection('overview');
          setView('dashboard');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSignOut={handleSignOut}
      />
    );
  }

  if (
    enrollment &&
    user &&
    (view === 'pending' || (view === 'dashboard' && !isApprovedEnrollment(enrollment)))
  ) {
    return (
      <PendingApprovalScreen
        enrollment={enrollment}
        isAdmin={userIsAdmin}
        isSubmitting={isSubmittingEnroll}
        submitError={enrollError}
        onRefreshStatus={handleRefreshApprovalStatus}
        onResubmit={handleResubmitPayment}
        onOpenAdminPanel={() => {
          void handleOpenAdminPanel();
        }}
        onBackToCourse={() => setView('landing')}
        onSignOut={handleSignOut}
      />
    );
  }

  if (view === 'dashboard' && enrollment && user && isApprovedEnrollment(enrollment)) {
    return (
      <StudentDashboard
        enrollment={enrollment}
        progressMap={progressMap}
        notes={notes}
        studyLogs={studyLogs}
        activeSection={activeSection}
        activeLessonId={activeLessonId}
        autoPlayLesson={autoPlayLesson}
        isUpdatingProfile={isSubmittingEnroll}
        profileError={profileError}
        profileSuccess={profileSuccess}
        isAdmin={userIsAdmin}
        onOpenAdminPanel={() => {
          void handleOpenAdminPanel();
        }}
        onChangeSection={(sec) => {
          setProfileSuccess(null);
          setProfileError(null);
          if (sec !== 'lessons') setAutoPlayLesson(false);
          setActiveSection(sec);
        }}
        onSelectLesson={(lessonId) => {
          setAutoPlayLesson(false);
          setActiveLessonId(lessonId);
        }}
        onSaveWatchTime={(lessonId, sec) => {
          void handleSaveWatchTime(lessonId, sec);
        }}
        onToggleComplete={handleToggleComplete}
        onSaveQuizResult={handleSaveQuizResult}
        onAddNote={handleAddNote}
        onDeleteNote={handleDeleteNote}
        onUpdateProfile={handleUpdateProfile}
        onBackToCourse={() => setView('landing')}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <CourseLanding
      userDisplayName={user?.displayName}
      userEmail={user?.email}
      enrollment={enrollment}
      isSignedIn={Boolean(user)}
      isAdmin={userIsAdmin}
      adminNotice={adminNotice}
      isSubmitting={isSubmittingEnroll}
      enrollError={enrollError}
      onEnrollSubmit={handleEnrollSubmit}
      onOpenDashboard={() => {
        if (isApprovedEnrollment(enrollment)) {
          setActiveSection('overview');
          setView('dashboard');
        } else {
          setView('pending');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenLessonInDashboard={(lessonId) => {
        if (isApprovedEnrollment(enrollment)) {
          setActiveLessonId(lessonId);
          setAutoPlayLesson(true);
          setActiveSection('lessons');
          setView('dashboard');
        } else {
          setView('pending');
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenAdminPanel={() => {
        void handleOpenAdminPanel();
      }}
      onSignInOnly={handleSignInOnly}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SeekhoApp />
    </ErrorBoundary>
  );
}
