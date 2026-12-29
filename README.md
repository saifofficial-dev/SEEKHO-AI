# SEEKHO AI — Complete AI Course Platform

**SEEKHO AI** is a single-course online learning platform built with **React 19**, **Vite 8**, **Tailwind CSS v4**, **TypeScript**, and **Firebase (Firestore + Google Authentication)**. Students enroll in the flagship paid AI course via **JazzCash** payment with receipt screenshot verification, unlock the Student Portal once approved by an admin, track all 12 video classes, and earn a printable completion certificate.

---

## Course Details

- **Course Title:** Complete AI Course for Beginners
- **Price:** PKR 2,500 (one-time payment)
- **Payment Method:** JazzCash only — **`03117999812`** (**Zahid Ahmed**)
- **Structure:** 12 embedded video classes across 3 modules (`1h 21m` total runtime)
- **Level:** Beginner Friendly
- **Instructor:** Raj Photo Editing and Much More
- **Playlist:** [YouTube Playlist](https://www.youtube.com/playlist?list=PLTukPelH6ee59Kt9WLEcR5Yea9uFZTuiO)

### Syllabus (12 Classes)

**Module 01 — AI & LLM Foundations**
1. Class 1 — What is AI? How AI Works? (`6:39`)
2. Class 2 — What is LLM? LLMs Explained Easy (`6:30`)
3. Class 3 — Machine Learning & Algorithms Explained Easy (`4:47`)
4. Class 4 — Prompts Explained Easy (`7:40`)

**Module 02 — Everyday AI Productivity Tools**
5. Class 5 — ChatGPT Explained Easy (`10:32`)
6. Class 6 — Google Gemini Explained Easy (`11:51`)
7. Class 7 — NotebookLM Explained Easy (`6:14`)
8. Class 8 — Presentations with AI Explained Easy (`4:25`)

**Module 03 — Creative AI Media & Production**
9. Class 9 — AI Videos Explained Easy (`7:09`)
10. Class 10 — AI Voice Explained Easy (`7:37`)
11. Class 11 — Cartoon Animations Explained Easy (`4:10`)
12. Class 12 — Create Songs with AI Explained Easy (`4:00`)

---

## Key Features

### Public Course Landing Page
- Clean card-based layout in warm peach, coral-orange, and teal styling with a custom **SEEKHO AI** logo.
- Responsive sticky navbar featuring **`Login`** beside **`Buy Course`**, smooth section navigation, and a mobile dropdown menu.
- All 12 syllabus cards stay locked until the student pays, uploads their receipt, and is approved by an admin.
- Includes course highlights, 6 topic cards, instructor card, student review, FAQ accordion, and CTA cards.

### JazzCash Payment & Receipt Verification Flow
- **JazzCash-only enrollment form** displaying account **`03117999812`** (**Zahid Ahmed**) with a one-click **Copy Number** button.
- Requires student name, email, active Phone/WhatsApp number, **JazzCash Transaction ID (TID)**, and a **payment screenshot** (JPG, PNG, or WebP).
- Uploaded screenshots are compressed client-side on a canvas before saving so they stay compact and fast to load.
- Submitting creates an enrollment with `status: "pending"` and routes the student to the **Pending Approval** screen — **no portal access is granted until an admin approves the account**.
- If rejected, the student sees the **Verification Rejected** screen and can upload a corrected screenshot and TID to resubmit.

### Student Dashboard (Approved Students Only)
- Unlocked only when the student's enrollment status is `active` or `completed` (enforced both in the UI and in Firestore security rules).
- **Overview:** Completion ring, KPI stats, weekly 7-day study bar chart, and next-lesson shortcut.
- **Video Lessons:** Privacy-enhanced embedded YouTube player (`youtube-nocookie.com`) with **Mark Complete**, **Next Class**, Overview, Checkpoint Quiz, Timestamped Notes, and downloadable `.txt` Study Guides.
- **My Notes:** Searchable personal note library across all classes.
- **Certificate:** Locked with a lock icon and progress card until all **12 of 12** lectures are completed, then automatically unlocks a printable **SEEKHO AI Completion Certificate**.
- **Enrollment Profile:** Edit contact details and learning preferences without affecting approval status.

### Private Admin Panel
- **Completely hidden** from visitors and regular students — visible only when signed in with an authorized, verified Google account:
  - `noshaykhan61@gmail.com`
  - `saifurrehmanakhter@gmail.com`
- Also accessible to those verified admins via the `#admin` URL hash after signing in.
- **KPI Overview:** Pending Approval count, Confirmed Revenue (`PKR 2,500 × approved students`), Total Submissions, and Certificates Unlocked.
- **Verification Queue:** Filter tabs (`All`, `Pending`, `Approved`, `Completed`, `Rejected`) and search by name, email, phone, or JazzCash TID.
- **Receipt Review Modal:** View compressed JazzCash receipt screenshots with a full-screen zoom lightbox, then click **`Approve Account`** or **`Reject Payment`**.
- **Student Inspection:** View approved students' 12-class progress, quiz scores, watch times, and saved notes.
- **Data Export & Cleanup:** Safe CSV export (neutralizes spreadsheet formula prefixes) and two-step inline removal of enrollments including subcollections and receipts.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons
- **Backend / Database:** Firebase Firestore (Enterprise Edition)
- **Authentication:** Firebase Google Sign-In (`signInWithPopup`)
- **Security Validation:** `@firebase/eslint-plugin-security-rules` (ESLint)
- **Hosting:** Netlify ready (`netlify.toml` + `public/_redirects`)

---

## Firestore Data Model & Security

All rules live in `firestore.rules` (schema blueprint in `firebase-blueprint.json`) and follow a default-deny policy:

| Collection Path | Purpose | Access |
| :--- | :--- | :--- |
| `/enrollments/{userId}` | Student profile, payment ref, approval status (`pending`, `active`, `completed`, `rejected`), progress count | `get`: owner or verified admin · `list`: verified admin only · `create`: verified owner (`status` forced to `pending`) · `update`: admin status change, owner resubmit (`pending`/`rejected` only), owner profile update, or approved completion sync |
| `/enrollments/{userId}/paymentProof/receipt` | Compressed JazzCash receipt screenshot (JPEG/PNG/WebP data URL, max 650 KB) | `get`/`list`: owner or verified admin · `create`/`update`: verified owner (`pending`/`rejected` only) |
| `/enrollments/{userId}/lessonProgress/{lessonId}` | Per-lesson completion, watch time, and quiz score | `get`/`list`: owner or verified admin · `write`: approved student only (`status` in `active`/`completed`) |
| `/enrollments/{userId}/notes/{noteId}` | Timestamped student notes | `get`/`list`: owner or verified admin · `write`: approved student only |
| `/enrollments/{userId}/studyLogs/{dateKey}` | Daily study minutes & completed lessons | `get`/`list`: owner or verified admin · `write`: approved student only |

- **Admin enforcement:** `isAdmin()` requires `request.auth.token.email_verified == true` and an email inside the authorized allowlist (`noshaykhan61@gmail.com`, `saifurrehmanakhter@gmail.com`).
- **Rules linting:** Validate rules after any edit with:
  ```bash
  npx eslint firestore.rules
  ```

---

## Project Structure

```text
├── firebase-blueprint.json     # Firestore data schema blueprint
├── firestore.rules             # Deployed Firestore security rules
├── netlify.toml                # Netlify build, SPA redirects, and auth popup headers
├── public/
│   └── _redirects              # SPA routing fallback for Netlify deploys
├── index.html                  # Fonts and page metadata
└── src/
    ├── App.tsx                 # Auth gate, approval routing, landing/dashboard/admin views
    ├── index.css               # Tailwind v4 theme and custom peach/coral gradients
    ├── data/
    │   └── courseData.ts       # Single course metadata, JazzCash details, 12 YouTube lessons
    ├── lib/
    │   ├── firebase.ts         # Firebase initialization, admin allowlist, error helper
    │   ├── firestoreService.ts # CRUD helpers for enrollments, receipts, progress, notes, admin
    │   └── imageCompress.ts    # Client-side screenshot validation & JPEG compression
    ├── types/
    │   └── course.ts           # TypeScript interfaces and status types
    └── components/
        ├── AdminPanel.tsx            # Verification desk, screenshot lightbox, approve/reject, CSV
        ├── BrandLogo.tsx             # Custom SEEKHO AI SVG logo
        ├── CourseLanding.tsx         # Marketing page, navbar (Login + Buy), locked syllabus, modal
        ├── EnrollmentForm.tsx        # JazzCash-only payment & screenshot upload form
        ├── ErrorBoundary.tsx         # App-level error fallback
        ├── MediaImage.tsx            # Resilient image loader with fallback
        ├── PendingApprovalScreen.tsx # Waiting & rejected-resubmission screen
        ├── StudentDashboard.tsx      # Student workspace, stats, notes, locked certificate
        └── VideoLessonPlayer.tsx     # YouTube embed player, quiz, notes, study guide download
```

---

## Local Development

```bash
# Install dependencies
npm install

# Run development server (port 3000)
npm run dev

# Type-check codebase
npm run lint

# Lint Firestore security rules
npx eslint firestore.rules

# Production build (outputs to dist/)
npm run build
```

---

## Deploying to Netlify

This project is pre-configured for Netlify via `netlify.toml` and `public/_redirects`:

- **Build command:** `npm run build`
- **Publish directory:** `dist`
- **Node version:** `22`
- **Auth header:** `Cross-Origin-Opener-Policy = "same-origin-allow-popups"` is enabled so Firebase Google Sign-In popups work on the live domain.

### Important: Authorize Your Netlify Domain in Firebase
After deploying to Netlify (e.g., `your-site.netlify.app`):
1. Open the **Firebase Console** for project **`mimetic-campaign-x4flp`**.
2. Go to **Authentication → Settings → Authorized domains**.
3. Click **Add domain** and enter your live Netlify domain so Google Sign-In works properly.

*(Review your Firestore security rules in the Firebase Console before sharing the site broadly.)*
