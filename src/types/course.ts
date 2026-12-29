export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type LearningGoal =
  | 'career_switch'
  | 'upskill_engineering'
  | 'build_product'
  | 'academic_research';
export type PreferredTrack = 'foundations' | 'llm_apps' | 'agents_deployment';
export type EnrollmentStatus = 'pending' | 'active' | 'completed' | 'rejected';

export interface EnrollmentRecord {
  userId: string;
  courseId: 'applied-ai-engineering';
  fullName: string;
  email: string;
  phone: string;
  experienceLevel: ExperienceLevel;
  learningGoal: LearningGoal;
  preferredTrack: PreferredTrack;
  weeklyHoursGoal: number;
  motivation: string;
  status: EnrollmentStatus;
  completedCount: number;
  totalLessons: number;
  enrolledAt: unknown;
  updatedAt: unknown;
}

export interface PaymentProofRecord {
  userId: string;
  paymentMethod: 'JazzCash';
  amountLabel: string;
  transactionRef: string;
  fileName: string;
  imageData: string;
  uploadedAt: unknown;
}

export interface EnrollmentReceiptPayload {
  transactionRef: string;
  fileName: string;
  imageData: string;
}

export interface EnrollmentFormInput {
  fullName: string;
  email: string;
  phone: string;
  experienceLevel: ExperienceLevel;
  learningGoal: LearningGoal;
  preferredTrack: PreferredTrack;
  weeklyHoursGoal: number;
  motivation: string;
  receipt?: EnrollmentReceiptPayload;
}

export interface LessonProgressRecord {
  userId: string;
  lessonId: string;
  moduleId: string;
  completed: boolean;
  watchSeconds: number;
  durationSeconds: number;
  quizPassed: boolean;
  quizScore: number;
  updatedAt: unknown;
}

export interface LessonNoteRecord {
  id: string;
  userId: string;
  lessonId: string;
  lessonTitle: string;
  timestampSeconds: number;
  content: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface StudyLogRecord {
  userId: string;
  dateKey: string;
  minutesStudied: number;
  lessonsCompleted: number;
  updatedAt: unknown;
}

export interface LessonChapterSlide {
  startSecond: number;
  endSecond: number;
  title: string;
  keyPoint: string;
  visualType: 'concept' | 'diagram' | 'code' | 'formula' | 'summary';
  snippet?: string;
  bullets: string[];
  caption: string;
}

export interface LessonQuizQuestion {
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CourseLesson {
  id: string;
  moduleId: string;
  number: string;
  title: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  durationSeconds: number;
  durationLabel: string;
  summary: string;
  imageUrl: string;
  fallbackImageUrl: string;
  isPreview: boolean;
  objectives: string[];
  slides: LessonChapterSlide[];
  quiz: LessonQuizQuestion[];
  studyGuide: string;
}

export interface CourseModule {
  id: string;
  number: string;
  title: string;
  description: string;
  totalDurationLabel: string;
  lessons: CourseLesson[];
}

export type DashboardSection =
  | 'overview'
  | 'lessons'
  | 'notes'
  | 'certificate'
  | 'profile';
