# AetherPath — Phased Implementation Roadmap

This roadmap follows the strict 11-phase transformation sequence. Each phase is implemented, tested, verified against prior functionality, and documented before moving to the next.

---

## Phase 0: Complete Codebase Audit (Current Phase — Complete)
- Inspect all source files, `package.json`, `vite.config.js`, `vercel.json`, and `src/style.css`.
- Document existing features, mocked flows, broken DOM bindings, and security risks.
- Produce `docs/PROJECT_AUDIT.md`, `docs/ARCHITECTURE.md`, and `docs/IMPLEMENTATION_ROADMAP.md`.

## Phase 1: Design System & Marketing Landing Page
- Build a clean, minimal SaaS design system inspired by Apple, Linear, and Vercel (color tokens, typography scale, spacing scale, buttons, inputs, cards, modals, badges, progress bars, loading skeletons, toast notifications).
- Fix `body` overflow/viewport constraints so the marketing site scrolls naturally.
- Build the 12-section AetherPath landing page with hero headline *"Build Skills. Follow Your Path. Achieve More."*, genuine UI previews, FAQ accordion, and footer.

## Phase 2: Authenticated Application Shell & Navigation
- Refactor the workspace shell with responsive sidebar/mobile drawer, top header, breadcrumb/page title, theme toggle, notification bell, and toast system.
- Fix broken sidebar/profile avatar bindings (`#sidebar-avatar`, `.avatar-large`) and remove dead landing button handlers.
- Add client-side router supporting `/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/onboarding`, `/dashboard`, `/roadmap`, `/workspace`, `/resources`, `/coach`, `/analytics`, `/profile`, `/settings`, `/admin`.

## Phase 3: Backend Foundation, Authentication & 5-Step Onboarding
- Set up the backend API server (Vercel-compatible `/api/*` handlers + Vite dev middleware) and normalized SQL database with migrations.
- Implement real email/password registration & login (`scrypt`/`argon2` or `bcryptjs` hashing), HttpOnly session cookies, Google OAuth server verification, forgot/reset password flow, and protected routes.
- Fix the reload-logout bug (`store.logout()` on `DOMContentLoaded`).
- Build the 5-step intelligent onboarding wizard (Career Direction, Existing Knowledge, Learning Preferences, Goals, Diagnostic Assessment) with save-and-resume persistence.

## Phase 4: Verified Open-Source Resource Catalog
- Seed a structured database/catalog of verified resources from freeCodeCamp, The Odin Project, MDN Web Docs, Harvard CS50, Kaggle Learn, Google ML Crash Course, OSSU, MIT OCW, Python, Java, React, Node.js, and PostgreSQL docs.
- Build the Resource Discovery UI with search and multi-facet filters (skill, difficulty, provider, duration, type, free/paid) + broken-link reporting and graceful fallback.

## Phase 5: Skill Assessment & Skill-Gap Intelligence
- Implement career-specific diagnostic quizzes and module assessments.
- Build the Skill-Gap Engine distinguishing **self-assessed** vs. **assessment-verified** proficiency.
- Render the Skill Matrix (current proficiency, required proficiency, gap score, priority, recommended resources, assessment status).

## Phase 6: Sequential Personalized Learning Roadmaps
- Build the server-side Roadmap Generation Engine (Groq-assisted + deterministic fallback) that binds modules strictly to verified catalog resources.
- Enforce prerequisite locking with documented assessment-based override or completion rules.
- Support pace customization and roadmap adaptation without losing completed progress.

## Phase 7: Dedicated Learning Workspace & Project-Based Learning
- Create the Learning Workspace view: lesson overview, learning objectives, resource links/viewer, personal notes, bookmarks, practice tasks, module quizzes, and Next/Previous lesson navigation.
- Implement Project Submissions (GitHub repository URL, deployment URL, project description, completion evidence).

## Phase 8: Contextual Aetheria AI Learning Mentor
- Move Groq API calls to server-side `/api/ai/*` endpoints; remove all API key storage from `localStorage` and client bundles.
- Pass full learner context (profile, roadmap, completed lessons, assessment history, current stage) to Aetheria.
- Add contextual quick-action chips (*Explain this topic*, *Give me an example*, *Test my knowledge*, *Recommend another resource*, *Help me with this project*), structured JSON validation, conversation persistence, and rate limiting.

## Phase 9: Learner Dashboard, Analytics & Motivation
- Rebuild Dashboard using real database records (no fabricated metrics).
- Implement study time tracking, daily/weekly goals, learning streaks, learning calendar heatmap, achievement badges, and assessment/project history.

## Phase 10: Administrator Tools, Profile & Settings
- Build Profile & Settings management (update profile, avatar, preferences, regenerate/adapt roadmap while preserving completed progress).
- Build RBAC-protected Admin Dashboard (`/admin`) to add/edit/verify resources, review broken-link reports, manage tracks, and view platform health.

## Phase 11: Complete QA, Security Hardening, SEO & Deployment
- Add automated unit, API, auth, and integration tests.
- Add SEO metadata, Open Graph tags, `robots.txt`, `sitemap.xml`, semantic HTML & accessibility audit.
- Verify responsive layouts across mobile, tablet, and desktop; run `npm run build` and security checks.
