import type { CourseLesson, CourseModule } from '../types/course';

// Kept constant to stay synced with deployed Firestore security rules
export const COURSE_ID = 'applied-ai-engineering' as const;

export const YOUTUBE_PLAYLIST_ID = 'PLTukPelH6ee59Kt9WLEcR5Yea9uFZTuiO';
export const YOUTUBE_PLAYLIST_URL = `https://www.youtube.com/playlist?list=${YOUTUBE_PLAYLIST_ID}`;

export const HERO_IMAGE = '/src/assets/images/hero_seekho_ai_1798519462975.jpg';
export const HERO_STUDENT_IMAGE = '/src/assets/images/hero_student_cutout_1798520370009.jpg';
export const COURSE_COVER_IMAGE = '/src/assets/images/course_cover_ai_1798519462924.jpg';
export const FOUNDATIONS_IMAGE = '/src/assets/images/lesson_foundations_1798519463062.jpg';
export const STUDIO_IMAGE = '/src/assets/images/lesson_llm_studio_1798519462659.jpg';
export const RAG_CARD_IMAGE = '/src/assets/images/lesson_card_rag_1798520369168.jpg';
export const AGENTS_CARD_IMAGE = '/src/assets/images/lesson_card_agents_1798520369249.jpg';
export const INSTRUCTOR_IMAGE = '/src/assets/images/instructor_portrait_1798519463229.jpg';

const ytThumb = (videoId: string) => `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;
const ytWatch = (videoId: string) =>
  `https://www.youtube.com/watch?v=${videoId}&list=${YOUTUBE_PLAYLIST_ID}`;

export const JAZZCASH_ACCOUNT = {
  method: 'JazzCash' as const,
  number: '03117999812',
  accountName: 'Zahid Ahmed',
  amountLabel: 'PKR 2,500',
};

export const COURSE_META = {
  id: COURSE_ID,
  brand: 'SEEKHO AI',
  title: 'Complete AI Course for Beginners',
  subtitle: '12 Video Classes — From AI Basics to Creative AI Tools',
  priceLabel: 'PKR 2,500',
  priceNote: 'One-time JazzCash payment · Admin-verified portal access',
  summary:
    'One complete, beginner-friendly AI video course taught across 12 practical classes. Enroll through our form to unlock all 12 embedded video lectures covering AI basics, LLMs, Machine Learning, ChatGPT, Google Gemini, NotebookLM, presentations, AI videos, voices, animations, and songs.',
  playlistId: YOUTUBE_PLAYLIST_ID,
  playlistUrl: YOUTUBE_PLAYLIST_URL,
  totalLessons: 12,
  totalModules: 3,
  totalDurationLabel: '1h 21m',
  levelLabel: 'Beginner Friendly',
  languageLabel: 'Easy Step-by-Step Classes',
  certificateLabel: 'Completion Certificate',
  instructor: {
    name: 'Raj Photo Editing and Much More',
    role: 'YouTube AI Educator & Course Creator',
    credentials: '12-Class Complete AI Video Series',
    bio: 'Creator of this complete 12-class AI course on YouTube. Every lecture breaks down complex artificial intelligence concepts and practical tools into clear, approachable classes anyone can follow.',
    channelUrl: 'https://www.youtube.com/@RajPhotoEditingMuchMore',
    imageUrl: INSTRUCTOR_IMAGE,
  },
};

export const COURSE_MODULES: CourseModule[] = [
  {
    id: 'module-foundations',
    number: '01',
    title: 'AI & LLM Foundations',
    description:
      'Classes 1 to 4 explain what Artificial Intelligence is, how Large Language Models think, how Machine Learning algorithms learn, and how to write effective prompts.',
    totalDurationLabel: '25m 36s',
    lessons: [
      {
        id: 'class-01-what-is-ai',
        moduleId: 'module-foundations',
        number: '1.1',
        title: 'Class 1 — What is AI? How AI Works?',
        youtubeVideoId: 'yfIJDmjh0uA',
        youtubeUrl: ytWatch('yfIJDmjh0uA'),
        durationSeconds: 399,
        durationLabel: '6:39',
        summary:
          'Understand what Artificial Intelligence really is, everyday examples around you, and how modern AI systems process information step by step.',
        imageUrl: ytThumb('yfIJDmjh0uA'),
        fallbackImageUrl: COURSE_COVER_IMAGE,
        isPreview: true,
        objectives: [
          'Define Artificial Intelligence in plain, everyday terms',
          'Recognize common ways AI powers daily apps and workflows',
          'Understand the basic input, learning, and output cycle of AI',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'Which best describes Artificial Intelligence in simple terms?',
            options: [
              'Software capable of learning patterns from data to perform tasks like reasoning, recognition, or generation',
              'A physical cable that only speeds up internet connections',
              'A static PDF file that never changes',
            ],
            correctIndex: 0,
            explanation:
              'AI systems learn patterns from data so they can assist with tasks such as answering questions, recognizing images, and generating content.',
          },
        ],
        studyGuide:
          'Class 1 — What is AI? How AI Works?\nWatch Link: ' +
          ytWatch('yfIJDmjh0uA') +
          '\n\nKey Takeaway:\nAI learns patterns from examples rather than relying strictly on fixed manual rules, allowing it to assist across text, images, audio, and video.',
      },
      {
        id: 'class-02-what-is-llm',
        moduleId: 'module-foundations',
        number: '1.2',
        title: 'Class 2 — What is LLM? LLMs Explained Easy',
        youtubeVideoId: 'VMxM-1GUfSc',
        youtubeUrl: ytWatch('VMxM-1GUfSc'),
        durationSeconds: 390,
        durationLabel: '6:30',
        summary:
          'Learn what Large Language Models (LLMs) are, why tools like ChatGPT and Gemini feel conversational, and how text prediction works.',
        imageUrl: ytThumb('VMxM-1GUfSc'),
        fallbackImageUrl: FOUNDATIONS_IMAGE,
        isPreview: false,
        objectives: [
          'Explain what LLM stands for and why scale matters',
          'Understand how LLMs predict words using context',
          'See where LLMs excel and where human verification is still needed',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What does LLM stand for in Artificial Intelligence?',
            options: [
              'Local Logic Module',
              'Large Language Model',
              'Linear Learning Machine',
            ],
            correctIndex: 1,
            explanation:
              'LLM stands for Large Language Model — a neural model trained on huge amounts of text to understand and generate language.',
          },
        ],
        studyGuide:
          'Class 2 — What is LLM? LLMs Explained Easy\nWatch Link: ' +
          ytWatch('VMxM-1GUfSc') +
          '\n\nKey Takeaway:\nLLMs read your prompt context and generate responses one token at a time using learned language patterns.',
      },
      {
        id: 'class-03-machine-learning',
        moduleId: 'module-foundations',
        number: '1.3',
        title: 'Class 3 — Machine Learning & Algorithms Explained Easy',
        youtubeVideoId: 'tjOKh8oOT1s',
        youtubeUrl: ytWatch('tjOKh8oOT1s'),
        durationSeconds: 287,
        durationLabel: '4:47',
        summary:
          'A clear, beginner-friendly walkthrough of Machine Learning (ML), training data, and how algorithms improve over time.',
        imageUrl: ytThumb('tjOKh8oOT1s'),
        fallbackImageUrl: FOUNDATIONS_IMAGE,
        isPreview: false,
        objectives: [
          'Distinguish Machine Learning from traditional rule-based coding',
          'Understand the role of training data and feedback',
          'Recognize how algorithms find patterns automatically',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'How does Machine Learning improve its predictions?',
            options: [
              'By learning patterns from examples and training data',
              'By turning off the computer screen',
              'By deleting all input data before running',
            ],
            correctIndex: 0,
            explanation:
              'ML algorithms adjust their internal parameters based on patterns found in training examples.',
          },
        ],
        studyGuide:
          'Class 3 — Machine Learning & Algorithms Explained Easy\nWatch Link: ' +
          ytWatch('tjOKh8oOT1s') +
          '\n\nKey Takeaway:\nMachine Learning teaches computers to spot patterns inside data instead of hardcoding every single decision.',
      },
      {
        id: 'class-04-prompts-explained',
        moduleId: 'module-foundations',
        number: '1.4',
        title: 'Class 4 — Prompts Explained Easy',
        youtubeVideoId: 'dD-co5nPhQE',
        youtubeUrl: ytWatch('dD-co5nPhQE'),
        durationSeconds: 460,
        durationLabel: '7:40',
        summary:
          'Learn how to write clearer, more specific AI prompts so you get sharper, more useful answers on your very first try.',
        imageUrl: ytThumb('dD-co5nPhQE'),
        fallbackImageUrl: STUDIO_IMAGE,
        isPreview: false,
        objectives: [
          'Write clear instructions specifying role, context, and desired format',
          'Spot why vague prompts lead to generic answers',
          'Iterate quickly by refining follow-up prompts',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'Which prompt will generally return a better AI answer?',
            options: [
              'Tell me about marketing.',
              'Give me 5 beginner-friendly marketing ideas for a local bakery in a bulleted table.',
              'Help.',
            ],
            correctIndex: 1,
            explanation:
              'Adding clear audience, topic, quantity, and output format helps the AI give a focused, immediately useful response.',
          },
        ],
        studyGuide:
          'Class 4 — Prompts Explained Easy\nWatch Link: ' +
          ytWatch('dD-co5nPhQE') +
          '\n\nKey Takeaway:\nStrong prompts include clear context, a specific goal, constraints, and the exact output format you want.',
      },
    ],
  },
  {
    id: 'module-llm-apps',
    number: '02',
    title: 'Everyday AI Assistants & Productivity',
    description:
      'Classes 5 to 8 show you how to use ChatGPT, Google Gemini, NotebookLM, and AI presentation builders to learn and work faster.',
    totalDurationLabel: '33m 02s',
    lessons: [
      {
        id: 'class-05-chatgpt',
        moduleId: 'module-llm-apps',
        number: '2.1',
        title: 'Class 5 — ChatGPT Explained Easy',
        youtubeVideoId: 'mBDoEUA7RJY',
        youtubeUrl: ytWatch('mBDoEUA7RJY'),
        durationSeconds: 632,
        durationLabel: '10:32',
        summary:
          'Walk through practical ways to use ChatGPT for studying, writing, brainstorming, summarizing, and everyday problem solving.',
        imageUrl: ytThumb('mBDoEUA7RJY'),
        fallbackImageUrl: STUDIO_IMAGE,
        isPreview: false,
        objectives: [
          'Navigate ChatGPT comfortably for daily learning tasks',
          'Use follow-up messages to refine drafts and explanations',
          'Apply ChatGPT safely while double-checking important facts',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What is a smart habit when using ChatGPT for important work?',
            options: [
              'Ask follow-up refinements and double-check key facts before publishing',
              'Never read the output before sharing it',
              'Avoid giving any context about your goal',
            ],
            correctIndex: 0,
            explanation:
              'Refining drafts interactively and verifying factual claims keeps your work accurate and reliable.',
          },
        ],
        studyGuide:
          'Class 5 — ChatGPT Explained Easy\nWatch Link: ' +
          ytWatch('mBDoEUA7RJY') +
          '\n\nKey Takeaway:\nTreat ChatGPT as a collaborative assistant: give clear context, iterate on its replies, and verify critical facts.',
      },
      {
        id: 'class-06-google-gemini',
        moduleId: 'module-llm-apps',
        number: '2.2',
        title: 'Class 6 — Google Gemini Explained Easy',
        youtubeVideoId: 'HGdLbg552SE',
        youtubeUrl: ytWatch('HGdLbg552SE'),
        durationSeconds: 711,
        durationLabel: '11:51',
        summary:
          'Explore Google Gemini’s core features, multimodal strengths, and how to put it to work for research, writing, and daily planning.',
        imageUrl: ytThumb('HGdLbg552SE'),
        fallbackImageUrl: STUDIO_IMAGE,
        isPreview: false,
        objectives: [
          'Understand what Google Gemini can do across text and media',
          'Use Gemini efficiently for learning summaries and research help',
          'Compare when different AI assistants fit different workflows',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What makes multimodal AI assistants like Google Gemini especially helpful?',
            options: [
              'They can work across multiple formats such as text, images, and structured information',
              'They only run without any internet browser',
              'They cannot summarize documents',
            ],
            correctIndex: 0,
            explanation:
              'Multimodal capability allows learners to combine text questions with visual and document inputs.',
          },
        ],
        studyGuide:
          'Class 6 — Google Gemini Explained Easy\nWatch Link: ' +
          ytWatch('HGdLbg552SE') +
          '\n\nKey Takeaway:\nUse Google Gemini to explore topics faster, organize notes, and analyze text or visual material smoothly.',
      },
      {
        id: 'class-07-notebooklm',
        moduleId: 'module-llm-apps',
        number: '2.3',
        title: 'Class 7 — NotebookLM Explained Easy',
        youtubeVideoId: 'UBC6xixWARM',
        youtubeUrl: ytWatch('UBC6xixWARM'),
        durationSeconds: 374,
        durationLabel: '6:14',
        summary:
          'Discover how NotebookLM turns your uploaded study notes, PDFs, and sources into grounded summaries, study guides, and audio overviews.',
        imageUrl: ytThumb('UBC6xixWARM'),
        fallbackImageUrl: RAG_CARD_IMAGE,
        isPreview: false,
        objectives: [
          'Organize course sources cleanly inside NotebookLM',
          'Generate grounded answers tied directly to your uploaded notes',
          'Accelerate exam revision with automated study guides',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'Why is NotebookLM great for studying from your own PDFs or notes?',
            options: [
              'It grounds responses directly in the sources you upload',
              'It randomly ignores your uploaded files',
              'It only stores blank spreadsheets',
            ],
            correctIndex: 0,
            explanation:
              'NotebookLM focuses on your uploaded sources, keeping study summaries closely tied to the material you provide.',
          },
        ],
        studyGuide:
          'Class 7 — NotebookLM Explained Easy\nWatch Link: ' +
          ytWatch('UBC6xixWARM') +
          '\n\nKey Takeaway:\nUpload clean lecture notes or PDFs to NotebookLM to create focused Q&A sessions and structured revision guides.',
      },
      {
        id: 'class-08-presentations-ai',
        moduleId: 'module-llm-apps',
        number: '2.4',
        title: 'Class 8 — Presentations with AI Explained Easy',
        youtubeVideoId: 'Vx90blYOwwM',
        youtubeUrl: ytWatch('Vx90blYOwwM'),
        durationSeconds: 265,
        durationLabel: '4:25',
        summary:
          'Save hours creating clean slide decks by using AI tools to outline talking points, structure slides, and refine visual hierarchy.',
        imageUrl: ytThumb('Vx90blYOwwM'),
        fallbackImageUrl: FOUNDATIONS_IMAGE,
        isPreview: false,
        objectives: [
          'Turn rough notes into a clear slide-by-slide outline',
          'Keep slides scannable with concise bullet points',
          'Customize AI-generated drafts with your own voice and data',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What is the best first step when making a presentation with AI?',
            options: [
              'Paste random unedited paragraphs onto one slide',
              'Generate a clear slide outline matched to your audience and time limit',
              'Remove all headings from the deck',
            ],
            correctIndex: 1,
            explanation:
              'Starting with a structured outline keeps the presentation focused, clear, and easy to follow.',
          },
        ],
        studyGuide:
          'Class 8 — Presentations with AI Explained Easy\nWatch Link: ' +
          ytWatch('Vx90blYOwwM') +
          '\n\nKey Takeaway:\nUse AI for rapid outlining and drafting, then review clarity, visuals, and factual accuracy before presenting.',
      },
    ],
  },
  {
    id: 'module-production',
    number: '03',
    title: 'Creative AI Studio: Video, Voice & Music',
    description:
      'Classes 9 to 12 walk through generating engaging AI videos, natural AI voiceovers, cartoon animations, and original AI songs.',
    totalDurationLabel: '22m 56s',
    lessons: [
      {
        id: 'class-09-ai-videos',
        moduleId: 'module-production',
        number: '3.1',
        title: 'Class 9 — AI Videos Explained Easy',
        youtubeVideoId: 'm39NmQ2Cc-8',
        youtubeUrl: ytWatch('m39NmQ2Cc-8'),
        durationSeconds: 429,
        durationLabel: '7:09',
        summary:
          'Learn the fundamentals of generating video scenes with AI — from writing strong visual prompts to planning smooth transitions.',
        imageUrl: ytThumb('m39NmQ2Cc-8'),
        fallbackImageUrl: AGENTS_CARD_IMAGE,
        isPreview: false,
        objectives: [
          'Describe camera angle, subject, lighting, and motion clearly',
          'Combine short generated clips into a cohesive story',
          'Recognize practical tips for cleaner video output',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'Which detail improves an AI video prompt most?',
            options: [
              'Leaving the prompt completely blank',
              'Specifying subject, setting, lighting, and camera movement clearly',
              'Using only punctuation marks',
            ],
            correctIndex: 1,
            explanation:
              'Clear visual direction helps AI video models generate coherent, purposeful shots.',
          },
        ],
        studyGuide:
          'Class 9 — AI Videos Explained Easy\nWatch Link: ' +
          ytWatch('m39NmQ2Cc-8') +
          '\n\nKey Takeaway:\nPlan short clear scenes, specify lighting and camera motion, and edit clips together cleanly.',
      },
      {
        id: 'class-10-ai-voice',
        moduleId: 'module-production',
        number: '3.2',
        title: 'Class 10 — AI Voice Explained Easy',
        youtubeVideoId: '2B-9RPBAuGg',
        youtubeUrl: ytWatch('2B-9RPBAuGg'),
        durationSeconds: 457,
        durationLabel: '7:37',
        summary:
          'Create crisp, natural-sounding narration and voiceovers using AI text-to-speech workflows for videos and learning content.',
        imageUrl: ytThumb('2B-9RPBAuGg'),
        fallbackImageUrl: STUDIO_IMAGE,
        isPreview: false,
        objectives: [
          'Write scripts paced naturally for spoken narration',
          'Use punctuation to guide pauses and emphasis',
          'Use voice synthesis ethically and with proper consent',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What is an important ethical rule when using AI voice tools?',
            options: [
              'Only clone or mimic a person’s voice with explicit permission',
              'Publish deceptive audio without disclosure',
              'Ignore punctuation entirely in narration scripts',
            ],
            correctIndex: 0,
            explanation:
              'Respecting consent protects individuals and keeps creative AI work trustworthy.',
          },
        ],
        studyGuide:
          'Class 10 — AI Voice Explained Easy\nWatch Link: ' +
          ytWatch('2B-9RPBAuGg') +
          '\n\nKey Takeaway:\nShort conversational sentences and clear punctuation produce noticeably better AI voiceovers.',
      },
      {
        id: 'class-11-cartoon-animations',
        moduleId: 'module-production',
        number: '3.3',
        title: 'Class 11 — Cartoon Animations Explained Easy',
        youtubeVideoId: 'fUDg5p56wFA',
        youtubeUrl: ytWatch('fUDg5p56wFA'),
        durationSeconds: 250,
        durationLabel: '4:10',
        summary:
          'See how creators build fun cartoon animations with AI characters, consistent styling, and simple storytelling steps.',
        imageUrl: ytThumb('fUDg5p56wFA'),
        fallbackImageUrl: AGENTS_CARD_IMAGE,
        isPreview: false,
        objectives: [
          'Outline a short storyboard before generating scenes',
          'Keep character appearance consistent across shots',
          'Pair voice narration with animated scenes smoothly',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'What keeps a cartoon animation looking cohesive across multiple clips?',
            options: [
              'Using a completely random art style on every frame',
              'Maintaining a consistent character description and visual style across scenes',
              'Skipping storyboarding entirely',
            ],
            correctIndex: 1,
            explanation:
              'Consistent style cues and character descriptions make separate animated shots feel like one unified story.',
          },
        ],
        studyGuide:
          'Class 11 — Cartoon Animations Explained Easy\nWatch Link: ' +
          ytWatch('fUDg5p56wFA') +
          '\n\nKey Takeaway:\nStart with a simple storyboard and repeat consistent character descriptors in each scene prompt.',
      },
      {
        id: 'class-12-ai-songs',
        moduleId: 'module-production',
        number: '3.4',
        title: 'Class 12 — Create Songs with AI Explained Easy',
        youtubeVideoId: 'YsaIz61KlSM',
        youtubeUrl: ytWatch('YsaIz61KlSM'),
        durationSeconds: 240,
        durationLabel: '4:00',
        summary:
          'Finish the course by turning lyrics, moods, and genres into original AI-generated songs — then unlock your SEEKHO AI certificate!',
        imageUrl: ytThumb('YsaIz61KlSM'),
        fallbackImageUrl: RAG_CARD_IMAGE,
        isPreview: false,
        objectives: [
          'Describe mood, tempo, genre, and instruments clearly',
          'Structure simple verses and choruses for musical flow',
          'Complete Class 12 to earn your printable course certificate',
        ],
        slides: [],
        quiz: [
          {
            prompt: 'Which inputs help guide an AI music generator effectively?',
            options: [
              'Mood, genre, tempo, and structured lyrics (verse/chorus)',
              'Only your computer serial number',
              'Deleting the lyrics before generation',
            ],
            correctIndex: 0,
            explanation:
              'Providing musical style, mood, tempo, and song structure helps produce balanced, expressive tracks.',
          },
        ],
        studyGuide:
          'Class 12 — Create Songs with AI Explained Easy\nWatch Link: ' +
          ytWatch('YsaIz61KlSM') +
          '\n\nCongratulations on finishing all 12 classes of the Free AI Course for Beginners! Open the Certificate tab in your dashboard to print your certificate.',
      },
    ],
  },
];

export const ALL_LESSONS: CourseLesson[] = COURSE_MODULES.flatMap((m) => m.lessons);

export function getLessonById(id: string): CourseLesson | undefined {
  return ALL_LESSONS.find((lesson) => lesson.id === id);
}

export function getModuleById(id: string): CourseModule | undefined {
  return COURSE_MODULES.find((mod) => mod.id === id);
}

export function formatTime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const EXPERIENCE_LABELS: Record<string, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

export const GOAL_LABELS: Record<string, string> = {
  career_switch: 'Transition into an AI role',
  upskill_engineering: 'Upskill in current engineering job',
  build_product: 'Build and launch an AI product',
  academic_research: 'Support university study or research',
};

export const TRACK_LABELS: Record<string, string> = {
  foundations: 'AI & LLM Foundations',
  llm_apps: 'Everyday AI Assistants',
  agents_deployment: 'Creative AI Studio',
};
