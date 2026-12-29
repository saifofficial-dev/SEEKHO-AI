import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { formatTime, YOUTUBE_PLAYLIST_ID } from '../data/courseData';
import type {
  CourseLesson,
  LessonNoteRecord,
  LessonProgressRecord,
} from '../types/course';

interface VideoLessonPlayerProps {
  lesson: CourseLesson;
  progress?: LessonProgressRecord;
  notes: LessonNoteRecord[];
  isEnrolled: boolean;
  isPreviewMode?: boolean;
  autoPlay?: boolean;
  onSaveWatchTime: (seconds: number) => void;
  onToggleComplete: (completed: boolean, watchSeconds: number) => Promise<void>;
  onSaveQuizResult: (
    passed: boolean,
    score: number,
    watchSeconds: number
  ) => Promise<void>;
  onAddNote: (content: string, timestampSeconds: number) => Promise<void>;
  onDeleteNote: (noteId: string) => Promise<void>;
  onNextLesson?: () => void;
  onRequestEnroll?: () => void;
}

type LessonTab = 'overview' | 'quiz' | 'notes' | 'guide';

export function VideoLessonPlayer({
  lesson,
  progress,
  notes,
  isEnrolled,
  isPreviewMode = false,
  autoPlay = false,
  onSaveWatchTime,
  onToggleComplete,
  onSaveQuizResult,
  onAddNote,
  onDeleteNote,
  onNextLesson,
  onRequestEnroll,
}: VideoLessonPlayerProps) {
  const [activeTab, setActiveTab] = useState<LessonTab>('overview');
  const [savingComplete, setSavingComplete] = useState(false);

  // Quiz state
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>(
    {}
  );
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [savingQuiz, setSavingQuiz] = useState(false);

  // Note state
  const [noteInput, setNoteInput] = useState('');
  const [noteTimeMinutes, setNoteTimeMinutes] = useState('0');
  const [noteTimeSeconds, setNoteTimeSeconds] = useState('0');
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  useEffect(() => {
    setSelectedAnswers({});
    setQuizSubmitted(false);
    setNoteInput('');
    setNoteError(null);
    setNoteTimeMinutes('0');
    setNoteTimeSeconds('0');
    // Record that the student opened this lesson (minimum 1s saved only if never started)
    if (isEnrolled && !progress) {
      onSaveWatchTime(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const lessonNotes = useMemo(
    () =>
      notes
        .filter((n) => n.lessonId === lesson.id)
        .sort((a, b) => a.timestampSeconds - b.timestampSeconds),
    [notes, lesson.id]
  );

  const embedUrl = `https://www.youtube-nocookie.com/embed/${lesson.youtubeVideoId}?list=${YOUTUBE_PLAYLIST_ID}&rel=0&modestbranding=1${
    autoPlay ? '&autoplay=1' : ''
  }`;

  const handleCompleteClick = async () => {
    if (!isEnrolled) {
      onRequestEnroll?.();
      return;
    }
    setSavingComplete(true);
    try {
      const nextCompleted = !(progress?.completed ?? false);
      const savedSec = nextCompleted
        ? lesson.durationSeconds
        : progress?.watchSeconds ?? 1;
      await onToggleComplete(nextCompleted, savedSec);
    } finally {
      setSavingComplete(false);
    }
  };

  const handleQuizSubmit = async () => {
    if (lesson.quiz.length === 0) return;
    const correctCount = lesson.quiz.reduce(
      (acc, q, idx) => (selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc),
      0
    );
    const score = Math.round((correctCount / lesson.quiz.length) * 100);
    const passed = score >= 70;
    setQuizSubmitted(true);
    if (isEnrolled) {
      setSavingQuiz(true);
      try {
        await onSaveQuizResult(
          passed,
          score,
          passed ? lesson.durationSeconds : progress?.watchSeconds ?? 1
        );
      } finally {
        setSavingQuiz(false);
      }
    }
  };

  const handleNoteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isEnrolled) {
      onRequestEnroll?.();
      return;
    }
    const trimmed = noteInput.trim();
    if (!trimmed) {
      setNoteError('Write a short note before saving.');
      return;
    }
    const mins = Math.max(0, Math.min(120, parseInt(noteTimeMinutes || '0', 10) || 0));
    const secs = Math.max(0, Math.min(59, parseInt(noteTimeSeconds || '0', 10) || 0));
    const totalSec = Math.min(lesson.durationSeconds, mins * 60 + secs);

    setNoteError(null);
    setSavingNote(true);
    try {
      await onAddNote(trimmed, totalSec);
      setNoteInput('');
    } catch (err) {
      setNoteError(err instanceof Error ? err.message : 'Could not save note.');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDownloadGuide = () => {
    const blob = new Blob([lesson.studyGuide], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${lesson.id}-study-guide.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Real Embedded YouTube Video Player */}
      <div className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 shadow-sm">
        <div className="relative aspect-video w-full bg-slate-950">
          <iframe
            key={lesson.youtubeVideoId}
            src={embedUrl}
            title={lesson.title}
            className="absolute inset-0 w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      </div>

      {/* Lesson Action Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums">
            <span>Lesson {lesson.number}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.durationLabel}</span>
            <span aria-hidden="true">·</span>
            <a
              href={lesson.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-[#0fa085] font-medium hover:underline"
            >
              <span>Watch on YouTube</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            {progress?.completed && (
              <>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Completed
                </span>
              </>
            )}
          </div>
          <h1 className="mt-1.5 text-2xl font-bold text-slate-900 tracking-tight">
            {lesson.title}
          </h1>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isPreviewMode ? (
            <button
              type="button"
              onClick={handleCompleteClick}
              disabled={savingComplete}
              className={`px-4 py-2.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                progress?.completed
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  : 'bg-[#14b89a] text-white hover:bg-[#0fa085]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              {savingComplete
                ? 'Saving...'
                : progress?.completed
                ? 'Completed'
                : 'Mark Complete'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onRequestEnroll}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Enroll to Track Progress
            </button>
          )}

          {onNextLesson && (
            <button
              type="button"
              onClick={onNextLesson}
              className="px-4 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Next Class
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-full overflow-x-auto w-fit max-w-full">
        {(
          [
            ['overview', 'Overview'],
            ['quiz', `Checkpoint Quiz (${lesson.quiz.length})`],
            ['notes', `Notes (${lessonNotes.length})`],
            ['guide', 'Study Guide'],
          ] as [LessonTab, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-4 py-2 text-sm font-medium rounded-full transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === key
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="pt-1">
        {activeTab === 'overview' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                About this class
              </h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed max-w-3xl">
                {lesson.summary}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-100">
              <h4 className="text-sm font-semibold text-slate-900 mb-3">
                What you will learn
              </h4>
              <ul className="space-y-2.5 text-sm text-slate-700">
                {lesson.objectives.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#0fa085] shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {activeTab === 'quiz' && (
          <div className="space-y-6 bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Class Checkpoint Quiz
                </h3>
                <p className="text-sm text-slate-600 mt-0.5">
                  Pass this quick question to confirm the concept and mark the class complete.
                </p>
              </div>
              {progress?.quizPassed && (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald-700 tabular-nums">
                  <CheckCircle2 className="w-4 h-4" />
                  Passed ({progress.quizScore}%)
                </span>
              )}
            </div>

            <div className="space-y-6">
              {lesson.quiz.map((q, qIdx) => {
                const chosen = selectedAnswers[qIdx];
                return (
                  <div key={qIdx} className="space-y-3">
                    <p className="text-sm font-medium text-slate-900">
                      {qIdx + 1}. {q.prompt}
                    </p>
                    <div className="space-y-2">
                      {q.options.map((opt, optIdx) => {
                        const isPicked = chosen === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let style =
                          'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
                        if (quizSubmitted) {
                          if (isCorrect) {
                            style = 'border-emerald-300 bg-emerald-50 text-emerald-900';
                          } else if (isPicked && !isCorrect) {
                            style = 'border-red-300 bg-red-50 text-red-900';
                          }
                        } else if (isPicked) {
                          style = 'border-[#14b89a] bg-teal-50 text-teal-950';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            onClick={() => {
                              if (!quizSubmitted) {
                                setSelectedAnswers((prev) => ({
                                  ...prev,
                                  [qIdx]: optIdx,
                                }));
                              }
                            }}
                            className={`w-full text-left px-4 py-3 text-sm border rounded-xl transition-colors cursor-pointer ${style}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <p className="text-xs text-slate-600 leading-relaxed pt-1">
                        {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex items-center gap-3 pt-2">
              {!quizSubmitted ? (
                <button
                  type="button"
                  disabled={
                    Object.keys(selectedAnswers).length < lesson.quiz.length ||
                    savingQuiz
                  }
                  onClick={handleQuizSubmit}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-slate-300 rounded-full transition-colors cursor-pointer"
                >
                  {savingQuiz ? 'Saving Score...' : 'Check Answer'}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setQuizSubmitted(false);
                    setSelectedAnswers({});
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 bg-white hover:bg-slate-50 rounded-full transition-colors cursor-pointer"
                >
                  Try Again
                </button>
              )}
              {quizSubmitted && (
                <span className="text-sm text-slate-700 font-medium tabular-nums">
                  Score:{' '}
                  {Math.round(
                    (lesson.quiz.reduce(
                      (acc, q, idx) =>
                        selectedAnswers[idx] === q.correctIndex ? acc + 1 : acc,
                      0
                    ) /
                      lesson.quiz.length) *
                      100
                  )}
                  %
                </span>
              )}
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="space-y-5">
            <form
              onSubmit={handleNoteSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <span className="font-medium text-slate-800">
                  Save a study note for this class
                </span>
                <div className="flex items-center gap-1.5 font-mono tabular-nums">
                  <span>Timestamp</span>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    aria-label="Minute"
                    value={noteTimeMinutes}
                    onChange={(e) => setNoteTimeMinutes(e.target.value)}
                    className="w-12 px-1.5 py-1 text-center text-xs bg-slate-50 border border-slate-300 rounded-md"
                  />
                  <span>:</span>
                  <input
                    type="number"
                    min={0}
                    max={59}
                    aria-label="Second"
                    value={noteTimeSeconds}
                    onChange={(e) => setNoteTimeSeconds(e.target.value)}
                    className="w-12 px-1.5 py-1 text-center text-xs bg-slate-50 border border-slate-300 rounded-md"
                  />
                </div>
              </div>
              <textarea
                rows={3}
                maxLength={1000}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder={
                  isEnrolled
                    ? 'Write a key takeaway, prompt example, or question from the lecture...'
                    : 'Enroll in the course to save notes to your dashboard.'
                }
                className="w-full px-3.5 py-2.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-[#14b89a] resize-none"
              />
              {noteError && (
                <p className="text-xs text-red-700">{noteError}</p>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 tabular-nums">
                  {noteInput.length} / 1000
                </span>
                <button
                  type="submit"
                  disabled={savingNote}
                  className="px-5 py-2 text-sm font-semibold text-white bg-[#14b89a] hover:bg-[#0fa085] disabled:bg-teal-300 rounded-full transition-colors cursor-pointer"
                >
                  {isEnrolled
                    ? savingNote
                      ? 'Saving...'
                      : 'Save Note'
                    : 'Enroll to Save'}
                </button>
              </div>
            </form>

            {lessonNotes.length === 0 ? (
              <div className="p-6 text-center bg-white border border-slate-200 rounded-2xl text-sm text-slate-500">
                No notes saved for this class yet.
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl bg-white">
                {lessonNotes.map((note) => (
                  <div
                    key={note.id}
                    className="p-4 flex items-start justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <a
                        href={`https://www.youtube.com/watch?v=${lesson.youtubeVideoId}&t=${note.timestampSeconds}s`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-mono text-xs font-medium text-[#0fa085] hover:underline tabular-nums inline-flex items-center gap-1"
                      >
                        <span>At {formatTime(note.timestampSeconds)}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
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

        {activeTab === 'guide' && (
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Downloadable Class Notes
              </h3>
              <button
                type="button"
                onClick={handleDownloadGuide}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download Notes (.txt)
              </button>
            </div>
            <pre className="p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-700 font-mono whitespace-pre-wrap leading-relaxed">
              {lesson.studyGuide}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
