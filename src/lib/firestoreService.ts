import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { ALL_LESSONS, COURSE_ID, JAZZCASH_ACCOUNT } from '../data/courseData';
import type {
  EnrollmentFormInput,
  EnrollmentReceiptPayload,
  EnrollmentRecord,
  EnrollmentStatus,
  LessonNoteRecord,
  LessonProgressRecord,
  PaymentProofRecord,
  StudyLogRecord,
} from '../types/course';
import { db, handleFirestoreError, OperationType } from './firebase';

// Validation constants synced verbatim with firebase-blueprint.json
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FULL_NAME_MAX = 100;
const FULL_NAME_MIN = 2;
const EMAIL_MAX = 150;
const PHONE_MAX = 30;
const MOTIVATION_MAX = 500;
const NOTE_MAX = 1000;
const LESSON_TITLE_MAX = 120;

export function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getLast7DateKeys(): string[] {
  const keys: string[] = [];
  const base = new Date();
  for (let i = 6; i >= 0; i--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    keys.push(`${y}-${m}-${d}`);
  }
  return keys;
}

export function validateEnrollmentInput(input: EnrollmentFormInput): string | null {
  const name = input.fullName.trim();
  if (name.length < FULL_NAME_MIN || name.length > FULL_NAME_MAX) {
    return 'Please enter your full name (2 to 100 characters).';
  }
  const email = input.email.trim();
  if (email.length < 5 || email.length > EMAIL_MAX || !EMAIL_REGEX.test(email)) {
    return 'Please enter a valid email address.';
  }
  if (input.phone.trim().length > PHONE_MAX) {
    return 'Phone number must be 30 characters or fewer.';
  }
  if (
    !Number.isFinite(input.weeklyHoursGoal) ||
    input.weeklyHoursGoal < 1 ||
    input.weeklyHoursGoal > 40
  ) {
    return 'Weekly study goal must be between 1 and 40 hours.';
  }
  if (input.motivation.trim().length > MOTIVATION_MAX) {
    return 'Learning note must be 500 characters or fewer.';
  }
  return null;
}

export async function fetchEnrollment(userId: string): Promise<EnrollmentRecord | null> {
  const path = `enrollments/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'enrollments', userId));
    if (!snap.exists()) return null;
    return snap.data() as EnrollmentRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createOrUpdateEnrollment(
  userId: string,
  input: EnrollmentFormInput,
  existing: EnrollmentRecord | null
): Promise<EnrollmentRecord> {
  const validationError = validateEnrollmentInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const clean = {
    fullName: input.fullName.trim().slice(0, FULL_NAME_MAX),
    email: input.email.trim().slice(0, EMAIL_MAX),
    phone: input.phone.trim().slice(0, PHONE_MAX),
    experienceLevel: input.experienceLevel,
    learningGoal: input.learningGoal,
    preferredTrack: input.preferredTrack,
    weeklyHoursGoal: Math.min(40, Math.max(1, Math.round(input.weeklyHoursGoal))),
    motivation: input.motivation.trim().slice(0, MOTIVATION_MAX),
  };

  const path = `enrollments/${userId}`;
  try {
    const ref = doc(db, 'enrollments', userId);
    if (!existing) {
      await setDoc(ref, {
        userId,
        courseId: COURSE_ID,
        ...clean,
        status: 'pending',
        completedCount: 0,
        totalLessons: ALL_LESSONS.length,
        enrolledAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      if (input.receipt) {
        await savePaymentProof(userId, input.receipt, false);
      }
    } else if (
      input.receipt &&
      (existing.status === 'pending' || existing.status === 'rejected')
    ) {
      await updateDoc(ref, {
        ...clean,
        status: 'pending',
        updatedAt: serverTimestamp(),
      });
      const existingProof = await fetchPaymentProof(userId);
      await savePaymentProof(userId, input.receipt, Boolean(existingProof));
    } else {
      await updateDoc(ref, {
        ...clean,
        updatedAt: serverTimestamp(),
      });
    }
    const updated = await getDoc(ref);
    return updated.data() as EnrollmentRecord;
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function savePaymentProof(
  userId: string,
  receipt: EnrollmentReceiptPayload,
  existsAlready: boolean
): Promise<void> {
  const path = `enrollments/${userId}/paymentProof/receipt`;
  const cleanFileName = receipt.fileName.trim().slice(0, 120) || 'jazzcash-receipt.jpg';
  const cleanRef = receipt.transactionRef.trim().slice(0, 60);
  if (cleanRef.length < 4) {
    throw new Error('Please enter a valid JazzCash Transaction ID.');
  }
  if (!/^data:image\/(jpeg|jpg|png|webp);base64,/.test(receipt.imageData)) {
    throw new Error('Invalid payment screenshot format.');
  }
  try {
    const ref = doc(db, 'enrollments', userId, 'paymentProof', 'receipt');
    if (!existsAlready) {
      await setDoc(ref, {
        userId,
        paymentMethod: 'JazzCash',
        amountLabel: JAZZCASH_ACCOUNT.amountLabel,
        transactionRef: cleanRef,
        fileName: cleanFileName,
        imageData: receipt.imageData,
        uploadedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        paymentMethod: 'JazzCash',
        amountLabel: JAZZCASH_ACCOUNT.amountLabel,
        transactionRef: cleanRef,
        fileName: cleanFileName,
        imageData: receipt.imageData,
        uploadedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(
      error,
      existsAlready ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function fetchPaymentProof(
  userId: string
): Promise<PaymentProofRecord | null> {
  const path = `enrollments/${userId}/paymentProof/receipt`;
  try {
    const snap = await getDoc(doc(db, 'enrollments', userId, 'paymentProof', 'receipt'));
    if (!snap.exists()) return null;
    return snap.data() as PaymentProofRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function adminUpdateEnrollmentStatus(
  userId: string,
  nextStatus: EnrollmentStatus
): Promise<void> {
  const path = `enrollments/${userId}`;
  try {
    await updateDoc(doc(db, 'enrollments', userId), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchAllLessonProgress(
  userId: string
): Promise<Record<string, LessonProgressRecord>> {
  const path = `enrollments/${userId}/lessonProgress`;
  try {
    const q = query(
      collection(db, 'enrollments', userId, 'lessonProgress'),
      where('userId', '==', userId),
      limit(20)
    );
    const snap = await getDocs(q);
    const map: Record<string, LessonProgressRecord> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as LessonProgressRecord;
      map[data.lessonId] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveLessonProgress(params: {
  userId: string;
  lessonId: string;
  moduleId: string;
  durationSeconds: number;
  watchSeconds: number;
  completed?: boolean;
  quizPassed?: boolean;
  quizScore?: number;
  existing?: LessonProgressRecord;
  currentCompletedCount: number;
}): Promise<{ progress: LessonProgressRecord; newCompletedCount: number }> {
  const {
    userId,
    lessonId,
    moduleId,
    durationSeconds,
    existing,
    currentCompletedCount,
  } = params;

  const safeDuration = Math.min(7200, Math.max(60, Math.round(durationSeconds)));
  const safeWatch = Math.min(safeDuration, Math.max(0, Math.round(params.watchSeconds)));
  const nextCompleted =
    params.completed !== undefined ? params.completed : existing?.completed ?? false;
  const nextQuizPassed =
    params.quizPassed !== undefined ? params.quizPassed : existing?.quizPassed ?? false;
  const nextQuizScore =
    params.quizScore !== undefined
      ? Math.min(100, Math.max(0, Math.round(params.quizScore)))
      : existing?.quizScore ?? 0;

  const path = `enrollments/${userId}/lessonProgress/${lessonId}`;
  try {
    const ref = doc(db, 'enrollments', userId, 'lessonProgress', lessonId);
    if (!existing) {
      await setDoc(ref, {
        userId,
        lessonId,
        moduleId,
        completed: nextCompleted,
        watchSeconds: safeWatch,
        durationSeconds: safeDuration,
        quizPassed: nextQuizPassed,
        quizScore: nextQuizScore,
        updatedAt: serverTimestamp(),
      });
    } else if (
      params.quizPassed !== undefined ||
      params.quizScore !== undefined
    ) {
      await updateDoc(ref, {
        quizPassed: nextQuizPassed,
        quizScore: nextQuizScore,
        completed: nextCompleted,
        watchSeconds: safeWatch,
        updatedAt: serverTimestamp(),
      });
    } else if (params.completed !== undefined) {
      await updateDoc(ref, {
        completed: nextCompleted,
        watchSeconds: safeWatch,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        watchSeconds: safeWatch,
        updatedAt: serverTimestamp(),
      });
    }

    const wasCompleted = existing?.completed ?? false;
    let newCompletedCount = currentCompletedCount;
    if (!wasCompleted && nextCompleted) {
      newCompletedCount = Math.min(ALL_LESSONS.length, currentCompletedCount + 1);
    } else if (wasCompleted && !nextCompleted) {
      newCompletedCount = Math.max(0, currentCompletedCount - 1);
    }

    if (newCompletedCount !== currentCompletedCount) {
      const enrollPath = `enrollments/${userId}`;
      try {
        await updateDoc(doc(db, 'enrollments', userId), {
          completedCount: newCompletedCount,
          status: newCompletedCount === ALL_LESSONS.length ? 'completed' : 'active',
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, enrollPath);
      }
    }

    return {
      progress: {
        userId,
        lessonId,
        moduleId,
        completed: nextCompleted,
        watchSeconds: safeWatch,
        durationSeconds: safeDuration,
        quizPassed: nextQuizPassed,
        quizScore: nextQuizScore,
        updatedAt: new Date(),
      },
      newCompletedCount,
    };
  } catch (error) {
    handleFirestoreError(
      error,
      existing ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export async function fetchAllNotes(userId: string): Promise<LessonNoteRecord[]> {
  const path = `enrollments/${userId}/notes`;
  try {
    const q = query(
      collection(db, 'enrollments', userId, 'notes'),
      where('userId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => ({
      id: docSnap.id,
      ...(docSnap.data() as Omit<LessonNoteRecord, 'id'>),
    }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLessonNote(params: {
  userId: string;
  lessonId: string;
  lessonTitle: string;
  timestampSeconds: number;
  content: string;
}): Promise<LessonNoteRecord> {
  const cleanContent = params.content.trim().slice(0, NOTE_MAX);
  if (!cleanContent) {
    throw new Error('Note content cannot be empty.');
  }
  const cleanTitle = params.lessonTitle.trim().slice(0, LESSON_TITLE_MAX);
  const safeSeconds = Math.min(7200, Math.max(0, Math.round(params.timestampSeconds)));
  const noteId = `note_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `enrollments/${params.userId}/notes/${noteId}`;

  try {
    await setDoc(doc(db, 'enrollments', params.userId, 'notes', noteId), {
      userId: params.userId,
      lessonId: params.lessonId,
      lessonTitle: cleanTitle,
      timestampSeconds: safeSeconds,
      content: cleanContent,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      id: noteId,
      userId: params.userId,
      lessonId: params.lessonId,
      lessonTitle: cleanTitle,
      timestampSeconds: safeSeconds,
      content: cleanContent,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteLessonNote(userId: string, noteId: string): Promise<void> {
  const path = `enrollments/${userId}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, 'enrollments', userId, 'notes', noteId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchStudyLogs(
  userId: string
): Promise<Record<string, StudyLogRecord>> {
  const path = `enrollments/${userId}/studyLogs`;
  try {
    const q = query(
      collection(db, 'enrollments', userId, 'studyLogs'),
      where('userId', '==', userId),
      limit(30)
    );
    const snap = await getDocs(q);
    const map: Record<string, StudyLogRecord> = {};
    snap.forEach((docSnap) => {
      const data = docSnap.data() as StudyLogRecord;
      map[data.dateKey] = data;
    });
    return map;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function recordStudyActivity(params: {
  userId: string;
  addMinutes: number;
  addCompletedLesson: boolean;
  existingToday?: StudyLogRecord;
}): Promise<StudyLogRecord> {
  const dateKey = getTodayDateKey();
  const path = `enrollments/${params.userId}/studyLogs/${dateKey}`;
  const minutesStudied = Math.min(
    600,
    Math.max(0, Math.round((params.existingToday?.minutesStudied ?? 0) + params.addMinutes))
  );
  const lessonsCompleted = Math.min(
    12,
    Math.max(
      0,
      (params.existingToday?.lessonsCompleted ?? 0) + (params.addCompletedLesson ? 1 : 0)
    )
  );

  try {
    const ref = doc(db, 'enrollments', params.userId, 'studyLogs', dateKey);
    if (!params.existingToday) {
      await setDoc(ref, {
        userId: params.userId,
        dateKey,
        minutesStudied,
        lessonsCompleted,
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        minutesStudied,
        lessonsCompleted,
        updatedAt: serverTimestamp(),
      });
    }
    return {
      userId: params.userId,
      dateKey,
      minutesStudied,
      lessonsCompleted,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(
      error,
      params.existingToday ? OperationType.UPDATE : OperationType.CREATE,
      path
    );
  }
}

export interface ParsedPaymentInfo {
  amountLabel: string;
  method: string;
  referenceId: string;
  studentNote: string;
}

export function parsePaymentDetails(motivation: string): ParsedPaymentInfo {
  const raw = (motivation || '').trim();
  const match = raw.match(/^\[Paid\s+([^·]+?)\s*·\s*([^·]+?)\s*·\s*Ref:\s*([^\]]+)\]\s*(.*)$/s);
  if (!match) {
    return {
      amountLabel: 'PKR 2,500',
      method: 'Not specified',
      referenceId: '—',
      studentNote: raw,
    };
  }
  return {
    amountLabel: match[1].trim(),
    method: match[2].trim(),
    referenceId: match[3].trim(),
    studentNote: match[4].trim(),
  };
}

export async function fetchAllEnrollmentsForAdmin(): Promise<EnrollmentRecord[]> {
  const path = 'enrollments';
  try {
    const q = query(
      collection(db, 'enrollments'),
      where('courseId', '==', COURSE_ID),
      limit(200)
    );
    const snap = await getDocs(q);
    const list: EnrollmentRecord[] = [];
    snap.forEach((docSnap) => {
      list.push(docSnap.data() as EnrollmentRecord);
    });
    const toMillis = (val: unknown): number => {
      if (val && typeof (val as { toMillis?: () => number }).toMillis === 'function') {
        return (val as { toMillis: () => number }).toMillis();
      }
      if (val instanceof Date) return val.getTime();
      return 0;
    };
    list.sort((a, b) => toMillis(b.enrolledAt) - toMillis(a.enrolledAt));
    return list;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function deleteEnrollmentForAdmin(userId: string): Promise<void> {
  const path = `enrollments/${userId}`;
  try {
    const [progressSnap, notesSnap, logsSnap, proofSnap] = await Promise.all([
      getDocs(
        query(
          collection(db, 'enrollments', userId, 'lessonProgress'),
          where('userId', '==', userId),
          limit(50)
        )
      ),
      getDocs(
        query(
          collection(db, 'enrollments', userId, 'notes'),
          where('userId', '==', userId),
          limit(200)
        )
      ),
      getDocs(
        query(
          collection(db, 'enrollments', userId, 'studyLogs'),
          where('userId', '==', userId),
          limit(100)
        )
      ),
      getDocs(
        query(
          collection(db, 'enrollments', userId, 'paymentProof'),
          where('userId', '==', userId),
          limit(5)
        )
      ),
    ]);

    const deletes: Promise<void>[] = [];
    progressSnap.forEach((d) => deletes.push(deleteDoc(d.ref)));
    notesSnap.forEach((d) => deletes.push(deleteDoc(d.ref)));
    logsSnap.forEach((d) => deletes.push(deleteDoc(d.ref)));
    proofSnap.forEach((d) => deletes.push(deleteDoc(d.ref)));
    await Promise.all(deletes);

    await deleteDoc(doc(db, 'enrollments', userId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
